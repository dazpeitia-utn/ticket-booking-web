import { isActive, type BookingRequest, type Order } from '@/entities/order';
import type { Seat } from '@/entities/seat';

import type { Experiment } from './plan';

/** What happened to one request. `code` is the error, or null when no answer arrived. */
export type Attempted = { request: BookingRequest } & (
  { accepted: true; orderId: string } | { accepted: false; code: string | null }
);

export type Finding =
  | 'one-winner'
  | 'same-order'
  | 'one-active-order'
  | 'sold-twice'
  | 'different-orders'
  | 'two-active-orders'
  | 'no-winner'
  | 'incomplete'
  | 'seat-mismatch';

export type Verdict = { result: 'passed' | 'failed' | 'inconclusive'; finding: Finding };

/** An order that has the seat. A queued one is active, but has nothing yet. */
export function holdsSeat(order: Order): boolean {
  return order.status !== 'QUEUED' && isActive(order.status);
}

const passed = (finding: Finding): Verdict => ({ result: 'passed', finding });
const failed = (finding: Finding): Verdict => ({ result: 'failed', finding });
const inconclusive = (finding: Finding): Verdict => ({ result: 'inconclusive', finding });

/**
 * Looks for broken promises first: they count even if some answers are missing. It only says that
 * the backend passed when it has every piece of evidence.
 */
export function judge(
  experiment: Experiment,
  attempts: Attempted[],
  orders: Order[],
  seats: Seat[],
): Verdict {
  const holders = orders.filter(holdsSeat);
  if (new Set(holders.map(({ seat_id }) => seat_id)).size < holders.length) {
    return failed('sold-twice');
  }
  const orderIds = new Set(attempts.flatMap((each) => (each.accepted ? [each.orderId] : [])));
  if (experiment === 'one-key' && orderIds.size > 1) return failed('different-orders');
  if (experiment === 'two-seats' && holders.length > 1) return failed('two-active-orders');

  const isComplete =
    attempts.every((attempt) => attempt.accepted || attempt.code === 'seat_unavailable') &&
    // Every accepted order was read, and left the queue.
    orders.filter(({ status }) => status !== 'QUEUED').length === orderIds.size;
  if (!isComplete) return inconclusive('incomplete');

  const [winner] = holders;
  if (!winner) return inconclusive('no-winner');
  const seat = seats.find(({ seat_id }) => seat_id === winner.seat_id);
  if (!seat || seat.status === 'AVAILABLE') return inconclusive('seat-mismatch');

  switch (experiment) {
    case 'one-seat':
      return passed('one-winner');
    case 'one-key':
      return attempts.every(({ accepted }) => accepted)
        ? passed('same-order')
        : inconclusive('incomplete');
    case 'two-seats':
      return orders.some(({ reason }) => reason === 'ACTIVE_ORDER_EXISTS')
        ? passed('one-active-order')
        : inconclusive('incomplete');
  }
}

/** Counts equal texts, the most common first. */
export function tally(keys: string[]): [key: string, count: number][] {
  const groups = Map.groupBy(keys, (key) => key);
  return Array.from(groups, ([key, items]): [string, number] => [key, items.length]).sort(
    ([, a], [, b]) => b - a,
  );
}
