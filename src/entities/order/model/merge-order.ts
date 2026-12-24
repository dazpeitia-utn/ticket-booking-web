import type { Order, OrderSummary } from './order';

/**
 * Orders arrive from the stream, the polling and the payment, in any order. The highest version
 * wins. The stream never sends the queue position, so an equal version keeps the known one.
 */
export function mergeOrder(current: Order | undefined, incoming: Order): Order {
  if (current?.order_id !== incoming.order_id || incoming.version > current.version) {
    return incoming;
  }
  if (incoming.version < current.version) return current;
  return { ...incoming, queue_position: incoming.queue_position ?? current.queue_position ?? null };
}

/** Takes the new list, but no order goes back to an older version. */
export function mergeSummaries(
  current: OrderSummary[] | undefined,
  incoming: OrderSummary[],
): OrderSummary[] {
  const known = new Map(current?.map(({ order }) => [order.order_id, order]));
  return incoming.map((summary) => ({
    ...summary,
    order: mergeOrder(known.get(summary.order.order_id), summary.order),
  }));
}
