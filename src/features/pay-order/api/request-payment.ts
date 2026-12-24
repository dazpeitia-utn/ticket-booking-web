import type { Order } from '@/entities/order';
import { api, unwrap, type Schemas } from '@/shared/api';

export type PaymentScenario = Schemas['PaymentScenario'];

export function requestPayment(
  userId: string,
  orderId: string,
  scenario: PaymentScenario | null,
): Promise<Order> {
  return unwrap(
    api.POST('/v1/orders/{order_id}/payment', {
      params: { path: { order_id: orderId }, header: { 'X-User-Id': userId } },
      ...(scenario && { body: { scenario } }),
    }),
  );
}
