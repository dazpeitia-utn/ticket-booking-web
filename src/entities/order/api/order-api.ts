import type { QueryClient } from '@tanstack/react-query';

import { api, openStream, readSse, unwrap } from '@/shared/api';

import type { StreamHandlers } from '../model/follow-order';
import { mergeOrder } from '../model/merge-order';
import { orderSchema, type Order, type OrderSummary } from '../model/order';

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
