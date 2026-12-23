import { beforeEach, describe, expect, test, vi } from 'vitest';

import { ApiError } from '@/shared/api';
import { makeOrder } from '@tests/fixtures';

import {
  followOrder,
  pollInterval,
  SILENCE_MS,
  STABLE_STREAM_MS,
  STREAM_RETRY_MS,
  type FollowOrderOptions,
  type OrderConnection,
  type StreamHandlers,
} from './follow-order';
import type { Order } from './order';

const notFound = () =>
  new ApiError({
    status: 404,
    code: 'order_not_found',
    message: '',
    details: [],
    retryAfterSeconds: null,
  });
const held = makeOrder({ status: 'PENDING_PAYMENT', version: 1 });
const confirmed = makeOrder({ status: 'CONFIRMED', version: 3 });

beforeEach(() => void vi.useFakeTimers());

/** Follows an order with a stream that the test opens, breaks and closes by hand. */
function start(initial: Order, options: Partial<FollowOrderOptions> = {}) {
  const connections: OrderConnection[] = [];
  const attempts: (StreamHandlers & { close: () => void; fail: (error?: Error) => void })[] = [];
  let hidden = false;
  let notify: () => void = () => undefined;
  const unsubscribe = vi.fn();
  const poll = vi.fn<FollowOrderOptions['poll']>().mockResolvedValue(initial);
  const onOrder = vi.fn();
  const onLost = vi.fn();
  const stop = followOrder({
    initial,
    poll,
    onOrder,
    onLost,
    onConnection: (connection) => connections.push(connection),
    random: () => 0.5,
    stream: (handlers) =>
      new Promise((close, fail) => {
        attempts.push({ ...handlers, close, fail: (error = new Error('broken')) => fail(error) });
        handlers.signal.addEventListener('abort', () => fail(new Error('aborted')));
      }),
    visibility: {
      isHidden: () => hidden,
      subscribe: (onChange) => {
        notify = onChange;
        return unsubscribe;
      },
    },
    ...options,
  });
  return {
    connections,
    attempts,
    poll,
    onOrder,
    onLost,
    stop,
    unsubscribe,
    last: () => attempts.at(-1)!,
    async setHidden(value: boolean) {
      hidden = value;
      notify();
      await vi.advanceTimersByTimeAsync(0);
    },
  };
}

const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

/** Breaks the stream until the app gives up on it. */
async function exhaustReconnections(follower: ReturnType<typeof start>) {
  for (const wait of [1_000, 2_000, 4_000, 8_000]) {
    follower.last().fail();
    await pass(wait);
  }
  follower.last().fail();
  await pass(0);
}

describe('live stream', () => {
  test('reports the orders and stops at a final status', async () => {
    const follower = start(held);
    expect(follower.connections).toEqual(['connecting']);
    follower.last().onOrder(held);
    follower.last().onOrder(confirmed);
    expect(follower.onOrder.mock.calls).toEqual([[held], [confirmed]]);
    expect(follower.connections).toEqual(['connecting', 'live', 'closed']);
    expect(follower.last().signal.aborted).toBe(true);
    expect(follower.unsubscribe).toHaveBeenCalledOnce();
    await pass(120_000);
    expect(follower.attempts).toHaveLength(1);
    expect(follower.poll).not.toHaveBeenCalled();
    expect(follower.onLost).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  test('does not stop for an old message with a final status', () => {
    const follower = start(makeOrder({ status: 'PAYMENT_REVIEW', version: 4 }));
    follower.last().onOrder(confirmed);
    expect(follower.connections).toEqual(['connecting', 'live']);
  });

  test('never has two streams open, and closes the last one when the page goes away', async () => {
    const follower = start(held);
    follower.last().fail();
    await pass(1_000);
    expect(follower.attempts.map(({ signal }) => signal.aborted)).toEqual([false, false]);
    expect(follower.attempts).toHaveLength(2);
    follower.stop();
    expect(follower.last().signal.aborted).toBe(true);
    follower.last().onOrder(confirmed);
    await pass(120_000);
    expect(follower.onOrder).not.toHaveBeenCalled();
    expect(follower.attempts).toHaveLength(2);
    expect(follower.connections).toEqual(['connecting', 'reconnecting']);
    expect(vi.getTimerCount()).toBe(0);
  });

  test('replaces a connection that goes silent, and comments keep it alive', async () => {
    const follower = start(held);
    follower.last().onOrder(held);
    await pass(SILENCE_MS - 1);
    follower.last().onActivity();
    await pass(SILENCE_MS - 1);
    expect(follower.last().signal.aborted).toBe(false);
    await pass(1);
    expect(follower.last().signal.aborted).toBe(true);
    expect(follower.connections.at(-1)).toBe('reconnecting');
    await pass(1_000);
    expect(follower.attempts).toHaveLength(2);
  });
});

test('replaces a connection that never sends a byte', async () => {
  const follower = start(held);
  await pass(SILENCE_MS - 1);
  expect(follower.last().signal.aborted).toBe(false);
  await pass(1);
  expect(follower.last().signal.aborted).toBe(true);
});

describe('queue position', () => {
  test('polls every 2 seconds only while the order is queued', async () => {
    const queued = makeOrder({ queue_position: 5 });
    const follower = start(queued);
    follower.last().onOrder(makeOrder());
    await pass(1_999);
    expect(follower.poll).not.toHaveBeenCalled();
    await pass(1);
    expect(follower.poll).toHaveBeenCalledTimes(1);
    expect(follower.onOrder).toHaveBeenLastCalledWith(queued);
    await pass(2_000);
    expect(follower.poll).toHaveBeenCalledTimes(2);
    follower.last().onOrder(held);
    await pass(10_000);
    expect(follower.poll).toHaveBeenCalledTimes(2);
  });

  test('frequent messages do not delay the next poll', async () => {
    const follower = start(makeOrder());
    follower.last().onOrder(makeOrder());
    await pass(1_500);
    follower.last().onOrder(makeOrder());
    await pass(500);
    expect(follower.poll).toHaveBeenCalledOnce();
  });

  test('sends one request at a time', async () => {
    const poll = vi.fn(() => new Promise<Order>(() => undefined));
    const follower = start(makeOrder(), { poll });
    await pass(2_000);
    follower.last().onOrder(makeOrder());
    await pass(20_000);
    expect(poll).toHaveBeenCalledOnce();
  });

  test('a failed poll does not hide a stream that works', async () => {
    const poll = vi.fn().mockRejectedValue(new Error('broken'));
    const follower = start(makeOrder(), { poll });
    follower.last().onOrder(makeOrder());
    await pass(4_000);
    expect(poll).toHaveBeenCalledTimes(2);
    expect(follower.connections).toEqual(['connecting', 'live']);
  });
});

describe('fallback', () => {
  test('waits longer before each reconnection, then polls every 3 seconds', async () => {
    const follower = start(held);
    for (const [index, wait] of [1_000, 2_000, 4_000, 8_000].entries()) {
      follower.last().fail();
      await pass(wait - 1);
      expect(follower.attempts).toHaveLength(index + 1);
      await pass(1);
      expect(follower.attempts).toHaveLength(index + 2);
    }
    expect(follower.connections).toEqual(['connecting', 'reconnecting']);
    expect(follower.poll).not.toHaveBeenCalled();
    follower.last().close();
    await pass(0);
    expect(follower.connections.at(-1)).toBe('polling');
    await pass(3_000);
    expect(follower.poll).toHaveBeenCalledTimes(1);
    await pass(3_000);
    expect(follower.poll).toHaveBeenCalledTimes(2);
  });

  test('tries the stream again while polling, and goes back to it', async () => {
    const follower = start(held);
    await exhaustReconnections(follower);
    await pass(STREAM_RETRY_MS - 1);
    expect(follower.attempts).toHaveLength(5);
    await pass(1);
    expect(follower.attempts).toHaveLength(6);
    expect(follower.connections.at(-1)).toBe('polling');
    follower.last().onOrder(held);
    expect(follower.connections.at(-1)).toBe('live');
    const polls = follower.poll.mock.calls.length;
    await pass(9_000);
    expect(follower.poll).toHaveBeenCalledTimes(polls);
  });

  test('shows that it is offline when the polling fails too, until it works again', async () => {
    const poll = vi.fn().mockRejectedValueOnce(new Error('broken')).mockResolvedValue(held);
    const follower = start(held, { poll });
    await exhaustReconnections(follower);
    await pass(3_000);
    expect(follower.connections.at(-1)).toBe('offline');
    await pass(3_000);
    expect(follower.connections.at(-1)).toBe('polling');
  });

  test('stays offline when another try of the stream fails', async () => {
    const poll = vi.fn().mockRejectedValue(new Error('broken'));
    const follower = start(held, { poll });
    await exhaustReconnections(follower);
    await pass(STREAM_RETRY_MS);
    follower.last().fail();
    await pass(0);
    expect(follower.connections.slice(-2)).toEqual(['polling', 'offline']);
  });

  test('a stream that lasted starts counting failures again', async () => {
    const follower = start(held);
    follower.last().fail();
    await pass(1_000);
    await pass(STABLE_STREAM_MS);
    follower.last().close();
    await pass(1_000);
    expect(follower.attempts).toHaveLength(3);
    await pass(STABLE_STREAM_MS - 1);
    follower.last().close();
    await pass(1_999);
    expect(follower.attempts).toHaveLength(3);
    await pass(1);
    expect(follower.attempts).toHaveLength(4);
  });
});

describe('lost order', () => {
  test('stops when the stream says that the order does not exist', async () => {
    const follower = start(held);
    follower.last().fail(notFound());
    await pass(60_000);
    expect(follower.onLost).toHaveBeenCalledOnce();
    expect(follower.connections).toEqual(['connecting', 'closed']);
    expect(follower.attempts).toHaveLength(1);
  });

  test('stops when the polling says so', async () => {
    const follower = start(makeOrder(), { poll: vi.fn().mockRejectedValue(notFound()) });
    await pass(2_000);
    expect(follower.onLost).toHaveBeenCalledOnce();
    expect(follower.last().signal.aborted).toBe(true);
    await pass(60_000);
    expect(follower.onLost).toHaveBeenCalledOnce();
  });

  test('another error of the backend is not a lost order', async () => {
    const unavailable = new ApiError({
      status: 503,
      code: 'service_unavailable',
      message: '',
      details: [],
      retryAfterSeconds: null,
    });
    const follower = start(held);
    follower.last().fail(unavailable);
    await pass(1_000);
    expect(follower.onLost).not.toHaveBeenCalled();
    expect(follower.attempts).toHaveLength(2);
  });
});

describe('hidden tab', () => {
  test('closes the stream and polls slowly, then reconnects at once', async () => {
    const follower = start(held);
    follower.last().onOrder(held);
    await follower.setHidden(true);
    expect(follower.last().signal.aborted).toBe(true);
    expect(follower.connections.at(-1)).toBe('paused');
    await pass(14_999);
    expect(follower.poll).not.toHaveBeenCalled();
    await pass(1);
    expect(follower.poll).toHaveBeenCalledOnce();
    expect(follower.attempts).toHaveLength(1);
    await follower.setHidden(false);
    expect(follower.attempts).toHaveLength(2);
    expect(follower.connections.at(-1)).toBe('connecting');
  });

  test('forgets earlier failures', async () => {
    const follower = start(held);
    await exhaustReconnections(follower);
    await follower.setHidden(true);
    await follower.setHidden(false);
    follower.last().fail();
    await pass(0);
    expect(follower.connections.at(-1)).toBe('reconnecting');
    await pass(1_000);
    expect(follower.attempts).toHaveLength(7);
  });

  test('stops at a final status found while hidden', async () => {
    const follower = start(held, { poll: vi.fn().mockResolvedValue(confirmed) });
    await follower.setHidden(true);
    await pass(15_000);
    expect(follower.connections.at(-1)).toBe('closed');
    await follower.setHidden(false);
    expect(follower.attempts).toHaveLength(1);
  });
});

test('pollInterval depends on the connection first', () => {
  expect(pollInterval('live', 'QUEUED')).toBe(2_000);
  expect(pollInterval('reconnecting', 'QUEUED')).toBe(2_000);
  expect(pollInterval('live', 'PENDING_PAYMENT')).toBeNull();
  expect(pollInterval('polling', 'QUEUED')).toBe(3_000);
  expect(pollInterval('offline', 'PENDING_PAYMENT')).toBe(3_000);
  expect(pollInterval('paused', 'QUEUED')).toBe(15_000);
  expect(pollInterval('closed', 'QUEUED')).toBeNull();
});
