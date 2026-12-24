import type { QueryClient } from '@tanstack/react-query';

import { bearer, openStream, readSse, unwrap, userApi } from '@/shared/api';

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

/** The backend takes the user from the token. */
export function listOrders(signal: AbortSignal): Promise<OrderSummary[]> {
  return unwrap(userApi.GET('/v1/orders', { params: { query: { limit: 100 } }, signal }));
}

/** The Concurrency Lab acts as other users, so it brings their tokens. */
const actAs = (accessToken: string | undefined) => (accessToken ? bearer(accessToken) : {});

export function getOrder(
  orderId: string,
  signal: AbortSignal,
  accessToken?: string,
): Promise<Order> {
  return unwrap(
    userApi.GET('/v1/orders/{order_id}', {
      params: { path: { order_id: orderId } },
      headers: actAs(accessToken),
      signal,
    }),
  );
}

export type BookingRequest = {
  eventId: string;
  seatId: string;
  /** The same key always gets the same order. */
  idempotencyKey: string;
};

export function bookSeat(
  { eventId, seatId, idempotencyKey }: BookingRequest,
  accessToken?: string,
): Promise<Order> {
  return unwrap(
    userApi.POST('/v1/bookings', {
      params: { header: { 'Idempotency-Key': idempotencyKey } },
      headers: actAs(accessToken),
      body: { event_id: eventId, seat_id: seatId },
    }),
  );
}

export function payOrder(
  orderId: string,
  scenario: PaymentScenario | null = null,
  accessToken?: string,
): Promise<Order> {
  return unwrap(
    userApi.POST('/v1/orders/{order_id}/payment', {
      params: { path: { order_id: orderId } },
      headers: actAs(accessToken),
      ...(scenario && { body: { scenario } }),
    }),
  );
}

export async function streamOrder(
  orderId: string,
  { signal, onOrder, onActivity }: StreamHandlers,
): Promise<void> {
  const path = `/v1/orders/${encodeURIComponent(orderId)}/stream`;
  const body = await openStream(path, signal);
  await readSse(body, {
    onActivity,
    onMessage: ({ event, data }) => {
      if (event === 'order') onOrder(orderSchema.parse(JSON.parse(data)));
    },
  });
}
