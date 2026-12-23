import { ApiError } from '@/shared/api';
import { backoffDelay, sleep } from '@/shared/lib';

import { mergeOrder } from './merge-order';
import { isFinal, type Order, type OrderStatus } from './order';
import type { Visibility } from './visibility';

/** The backend writes a comment every 15 seconds, so 45 without a byte means a dead connection. */
export const SILENCE_MS = 45_000;
/** A stream that lasted this long worked, so the next failure starts counting again. */
export const STABLE_STREAM_MS = 10_000;
/** Reconnections before the fallback to polling. */
export const MAX_RECONNECTIONS = 4;
/** While polling, how often to try the stream again. */
export const STREAM_RETRY_MS = 30_000;

export type OrderConnection =
  | 'connecting'
  | 'live'
  | 'reconnecting'
  | 'polling'
  | 'offline' // Neither the stream nor the polling get an answer.
  | 'paused' // The tab is hidden.
  | 'closed';

export type StreamHandlers = {
  signal: AbortSignal;
  onOrder: (order: Order) => void;
  onActivity: () => void;
};

export type FollowOrderOptions = {
  initial: Order;
  /** Resolves when the server closes the stream. */
  stream: (handlers: StreamHandlers) => Promise<void>;
  poll: (signal: AbortSignal) => Promise<Order>;
  onOrder: (order: Order) => void;
  onConnection: (connection: OrderConnection) => void;
  /** The backend no longer knows the order. */
  onLost: () => void;
  visibility: Visibility;
  random?: () => number;
};

export function pollInterval(connection: OrderConnection, status: OrderStatus): number | null {
  if (connection === 'closed') return null;
  if (connection === 'paused') return 15_000;
  if (connection === 'polling' || connection === 'offline') return 3_000;
  // The stream never sends the queue position.
  return status === 'QUEUED' ? 2_000 : null;
}

/**
 * Follows an order until its status is final, with one stream at most. Returns a function that
 * stops it. See the state diagram in docs/architecture.md.
 */
export function followOrder({
  initial,
  stream,
  poll,
  onOrder,
  onConnection,
  onLost,
  visibility,
  random = Math.random,
}: FollowOrderOptions): () => void {
  const lifetime = new AbortController();
  let visibilityChange = new AbortController();
  let latest = initial;
  let connection: OrderConnection | null = null;
  let pollTimer: ReturnType<typeof setTimeout> | undefined;
  let scheduledInterval: number | null = null;
  let isPolling = false;

  const isOver = () => lifetime.signal.aborted;
  const untilInterrupted = () => AbortSignal.any([lifetime.signal, visibilityChange.signal]);

  function setConnection(next: OrderConnection) {
    if (isOver() || next === connection) return;
    connection = next;
    onConnection(next);
    schedulePoll();
  }

  function stop() {
    lifetime.abort();
    clearTimeout(pollTimer);
    unsubscribe();
  }

  function finish() {
    setConnection('closed');
    stop();
  }

  function lose() {
    if (isOver()) return;
    finish();
    onLost();
  }

  function receive(order: Order) {
    if (isOver()) return;
    latest = mergeOrder(latest, order);
    onOrder(order);
    if (isFinal(latest.status)) finish();
    else schedulePoll();
  }

  function schedulePoll() {
    if (isPolling || isOver() || connection === null) return;
    const interval = pollInterval(connection, latest.status);
    if (interval === scheduledInterval) return;
    clearTimeout(pollTimer);
    scheduledInterval = interval;
    if (interval !== null) pollTimer = setTimeout(() => void runPoll(), interval);
  }

  async function runPoll() {
    isPolling = true;
    scheduledInterval = null;
    try {
      receive(await poll(lifetime.signal));
      if (connection === 'offline') setConnection('polling');
    } catch (error) {
      if (isNotFound(error)) lose();
      else if (connection === 'polling') setConnection('offline');
    } finally {
      isPolling = false;
      schedulePoll();
    }
  }

  async function runStream(): Promise<'closed' | 'lost'> {
    const silence = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onActivity = () => {
      clearTimeout(timer);
      timer = setTimeout(() => silence.abort(), SILENCE_MS);
    };
    onActivity();
    try {
      await stream({
        signal: AbortSignal.any([untilInterrupted(), silence.signal]),
        onActivity,
        onOrder: (order) => {
          setConnection('live');
          receive(order);
        },
      });
      return 'closed';
    } catch (error) {
      return isNotFound(error) ? 'lost' : 'closed';
    } finally {
      clearTimeout(timer);
    }
  }

  async function keepStreaming() {
    let failures = 0;
    while (!isOver()) {
      if (visibility.isHidden()) {
        // Browsers allow about 6 connections per host, shared by every tab.
        setConnection('paused');
        failures = 0;
        await untilAborted(untilInterrupted());
        continue;
      }
      if (failures === 0) setConnection('connecting');
      const startedAt = Date.now();
      const result = await runStream();
      if (result === 'lost') {
        lose();
        return;
      }
      if (visibility.isHidden()) continue;
      failures = Date.now() - startedAt >= STABLE_STREAM_MS ? 1 : failures + 1;
      if (failures <= MAX_RECONNECTIONS) {
        setConnection('reconnecting');
        await sleep(backoffDelay(failures - 1, { random }), untilInterrupted());
      } else {
        if (connection !== 'offline') setConnection('polling');
        await sleep(STREAM_RETRY_MS, untilInterrupted());
      }
    }
  }

  const unsubscribe = visibility.subscribe(() => {
    const previous = visibilityChange;
    visibilityChange = new AbortController();
    previous.abort();
  });
  void keepStreaming();
  return stop;
}

function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

function untilAborted(signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) resolve();
    else signal.addEventListener('abort', () => resolve(), { once: true });
  });
}
