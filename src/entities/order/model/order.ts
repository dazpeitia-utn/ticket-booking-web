import { z } from 'zod';

import type { Schemas } from '@/shared/api';

export type Order = Schemas['OrderResponse'];
export type OrderSummary = Schemas['OrderSummaryResponse'];
export type PaymentScenario = Schemas['PaymentScenario'];
export type OrderStatus = Schemas['OrderStatus'];

const FINAL_STATUSES: ReadonlySet<OrderStatus> = new Set<OrderStatus>([
  'CONFIRMED',
  'REJECTED',
  'PAYMENT_FAILED',
  'EXPIRED',
]);

export function isFinal(status: OrderStatus): boolean {
  return FINAL_STATUSES.has(status);
}

/** An active order blocks another one for the same event. A confirmed one still counts. */
export function isActive(status: OrderStatus): boolean {
  return status === 'CONFIRMED' || !isFinal(status);
}

/** The API schema describes the stream as plain text, so its messages are checked here. */
export const orderSchema = z.object({
  order_id: z.string(),
  event_id: z.string(),
  seat_id: z.string(),
  status: z.enum([
    'QUEUED',
    'REJECTED',
    'PENDING_PAYMENT',
    'PAYMENT_PROCESSING',
    'PAYMENT_REVIEW',
    'CONFIRMED',
    'PAYMENT_FAILED',
    'EXPIRED',
  ]),
  reason: z.string().nullable(),
  expires_at: z.string().nullable(),
  updated_at: z.string(),
  version: z.number().int(),
  queue_position: z
    .number()
    .int()
    .nullish()
    .transform((position) => position ?? null),
}) satisfies z.ZodType<Order>;
