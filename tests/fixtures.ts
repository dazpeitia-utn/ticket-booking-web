import type { Schemas } from '@/shared/api';

export const ORDER_ID = 'e3a1b7c4-92d5-4f60-a8e2-4c6b1d9f7053';

export function makeOrder(
  changes: Partial<Schemas['OrderResponse']> = {},
): Schemas['OrderResponse'] {
  return {
    order_id: ORDER_ID,
    event_id: '0d7f4c1e-8a53-4b36-9f0e-2f1c7d5b8a10',
    seat_id: '5b1e2c9a-3f47-4d18-8c6b-7a9d0e4f2b31',
    status: 'QUEUED',
    reason: null,
    expires_at: null,
    updated_at: '2026-12-23T21:00:00Z',
    version: 0,
    queue_position: null,
    ...changes,
  };
}

export function makeError(code: string): Schemas['ErrorResponse'] {
  return { code, message: `backend text for ${code}`, details: [] };
}
