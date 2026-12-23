import { api, openStream, readSse, unwrap } from '@/shared/api';

import type { StreamHandlers } from '../model/follow-order';
import { orderSchema, type Order } from '../model/order';

export const orderKeys = {
  detail: (userId: string, orderId: string) => ['orders', userId, orderId] as const,
};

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
