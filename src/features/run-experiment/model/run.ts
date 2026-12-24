import {
  bookSeat,
  getOrder,
  isFinal,
  payOrder,
  type BookingRequest,
  type Order,
} from '@/entities/order';
import { getSeats, type Seat } from '@/entities/seat';
import { ApiError } from '@/shared/api';
import { sleep } from '@/shared/lib';

import { holdsSeat, judge, type Attempted, type Verdict } from './judge';
import type { Experiment } from './plan';

const POLL_MS = 1_000;
/** A run waits this long for each step. An order under heavy load can stay longer in the queue. */
const MAX_POLLS = 60;
/** The seat map reaches Redis a moment after the order. */
const MAX_SEAT_CHECKS = 5;

export type RunState = {
  phase: 'sending' | 'waiting' | 'paying' | 'checking' | 'done';
  total: number;
  attempts: Attempted[];
  orders: Order[];
  seats: Seat[];
  verdict: Verdict | null;
};

type RunOptions = {
  experiment: Experiment;
  requests: BookingRequest[];
  payWinner: boolean;
  onChange: (state: RunState) => void;
  signal: AbortSignal;
};

/** Sends real bookings and follows them by polling: one stream for each would block the browser. */
export async function runExperiment({
  experiment,
  requests,
  payWinner,
  onChange,
  signal,
}: RunOptions): Promise<void> {
  let state: RunState = {
    phase: 'sending',
    total: requests.length,
    attempts: [],
    orders: [],
    seats: [],
    verdict: null,
  };
  const update = (changes: Partial<RunState>) => {
    state = { ...state, ...changes };
    if (!signal.aborted) onChange(state);
  };
  update({});

  // No retries: each answer is a result.
  await Promise.all(
    requests.map(async (request) => {
      const attempt = await attemptBooking(request);
      update({ attempts: [...state.attempts, attempt] });
    }),
  );

  const owners = new Map<string, string>();
  for (const attempt of state.attempts) {
    if (attempt.accepted) owners.set(attempt.orderId, attempt.request.userId);
  }

  /** Reads the orders again until none of them waits. An order that fails to load keeps waiting. */
  async function pollUntil(isSettled: (order: Order) => boolean) {
    for (let poll = 0; poll < MAX_POLLS && !signal.aborted; poll += 1) {
      const known = new Map(state.orders.map((order) => [order.order_id, order]));
      const pending = Array.from(owners).filter(([orderId]) => {
        const order = known.get(orderId);
        return !order || !isSettled(order);
      });
      if (pending.length === 0) return;
      if (poll > 0) await sleep(POLL_MS, signal);
      const read = await Promise.allSettled(
        pending.map(([orderId, userId]) => getOrder(userId, orderId, signal)),
      );
      for (const result of read) {
        if (result.status === 'fulfilled') known.set(result.value.order_id, result.value);
      }
      update({ orders: Array.from(known.values()) });
    }
  }

  update({ phase: 'waiting' });
  await pollUntil(({ status }) => status !== 'QUEUED');

  const winner = state.orders.find(holdsSeat);
  if (payWinner && winner && !signal.aborted) {
    update({ phase: 'paying' });
    const userId = owners.get(winner.order_id);
    // If it fails, the order shows its real status.
    if (userId) await payOrder(userId, winner.order_id).catch(() => undefined);
    await pollUntil(
      ({ order_id, status }) =>
        order_id !== winner.order_id || isFinal(status) || status === 'PAYMENT_REVIEW',
    );
  }

  update({ phase: 'checking' });
  const eventId = requests[0]?.eventId;
  const seatIds = new Set(requests.map(({ seatId }) => seatId));
  for (let check = 0; eventId && check < MAX_SEAT_CHECKS && !signal.aborted; check += 1) {
    if (check > 0) await sleep(POLL_MS, signal);
    const seats = await getSeats(eventId, signal).catch(() => []);
    update({ seats: seats.filter(({ seat_id }) => seatIds.has(seat_id)) });
    if (judge(experiment, state.attempts, state.orders, state.seats).finding !== 'seat-mismatch') {
      break;
    }
  }
  update({
    phase: 'done',
    verdict: judge(experiment, state.attempts, state.orders, state.seats),
  });
}

async function attemptBooking(request: BookingRequest): Promise<Attempted> {
  try {
    const order = await bookSeat(request);
    return { request, accepted: true, orderId: order.order_id };
  } catch (error) {
    return { request, accepted: false, code: error instanceof ApiError ? error.code : null };
  }
}
