import type { QueryClient } from '@tanstack/react-query';

import { api, openStream, readSse, unwrap } from '@/shared/api';

import type { StreamHandlers } from '../model/follow-order';
import { mergeOrder } from '../model/merge-order';
import { orderSchema, type Order, type OrderSummary, type PaymentScenario } from '../model/order';

export const orderKeys = {
  list: (userId: string) => ['orders', userId] as const,
  detail: (userId: string, orderId: string) => ['orders', userId, orderId] as const,
};

/** The only way to write an order in the cache. */
export function saveOrder(queryClient: QueryClient, userId: string, order: Order) {
  queryClient.setQueryData<Order>(orderKeys.detail(userId, order.order_id), (current) =>
    mergeOrder(current, order),
  );
}

export function listOrders(userId: string, signal: AbortSignal): Promise<OrderSummary[]> {
  return unwrap(
    api.GET('/v1/orders', {
      params: { query: { limit: 100 }, header: { 'X-User-Id': userId } },
      signal,
    }),
  );
}

export function getOrder(userId: string, orderId: string, signal: AbortSignal): Promise<Order> {
  return unwrap(
    api.GET('/v1/orders/{order_id}', {
      params: { path: { order_id: orderId }, header: { 'X-User-Id': userId } },
      signal,
    }),
  );
}

export type BookingRequest = {
  userId: string;
  eventId: string;
  seatId: string;
  /** The same key always gets the same order. */
  idempotencyKey: string;
};

export function bookSeat({
  userId,
  eventId,
  seatId,
  idempotencyKey,
}: BookingRequest): Promise<Order> {
  return unwrap(
    api.POST('/v1/bookings', {
      params: { header: { 'X-User-Id': userId, 'Idempotency-Key': idempotencyKey } },
      body: { event_id: eventId, seat_id: seatId },
    }),
  );
}

export function payOrder(
  userId: string,
  orderId: string,
  scenario: PaymentScenario | null = null,
): Promise<Order> {
  return unwrap(
    api.POST('/v1/orders/{order_id}/payment', {
      params: { path: { order_id: orderId }, header: { 'X-User-Id': userId } },
      ...(scenario && { body: { scenario } }),
    }),
  );
}

export async function streamOrder(
  userId: string,
  orderId: string,
  { signal, onOrder, onActivity }: StreamHandlers,
): Promise<void> {
  const path = `/v1/orders/${encodeURIComponent(orderId)}/stream`;
  const body = await openStream(path, { 'X-User-Id': userId }, signal);
  await readSse(body, {
    onActivity,
    onMessage: ({ event, data }) => {
      if (event === 'order') onOrder(orderSchema.parse(JSON.parse(data)));
    },
  });
}
