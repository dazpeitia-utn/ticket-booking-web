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

/** An answer of the backend to a login. Guests have no email. */
export function makeSession(
  user: Partial<Schemas['AccountResponse']> = {},
): Schemas['SessionResponse'] {
  const account = {
    user_id: 'user-ana',
    email: 'ana@example.com',
    role: 'BUYER',
    ...user,
  } as const;
  return {
    access_token: `token-of-${account.user_id}`,
    token_type: 'bearer',
    expires_at: '2026-12-23T22:00:00Z',
    user: account,
  };
}

export function makeError(code: string): Schemas['ErrorResponse'] {
  return { code, message: `backend text for ${code}`, details: [] };
}

export const EVENT_ID = makeOrder().event_id;
export const EVENT = {
  event_id: EVENT_ID,
  name: 'Festival de Verano',
  starts_at: '2027-01-22T23:00:00Z',
} satisfies Schemas['EventResponse'];

/** `A-01`, `A-02`, `B-01` and `B-02`, all available. */
export function makeSeats(
  changes: Record<string, Partial<Schemas['SeatResponse']>> = {},
): Schemas['SeatResponse'][] {
  return ['A-01', 'A-02', 'B-01', 'B-02'].map((label) => ({
    seat_id: label === 'A-01' ? makeOrder().seat_id : `seat-${label}`,
    label,
    price_cents: 5_000,
    status: 'AVAILABLE',
    version: 0,
    ...changes[label],
  }));
}

export function makeSummary(
  order: Partial<Schemas['OrderResponse']> = {},
): Schemas['OrderSummaryResponse'] {
  return {
    order: makeOrder(order),
    event_name: EVENT.name,
    event_starts_at: EVENT.starts_at,
    seat_label: 'A-01',
    amount_cents: 5_000,
    idempotency_key: 'key-1',
    created_at: '2026-12-23T21:00:00Z',
  };
}

export function makeDeadLetter(
  changes: Partial<Schemas['DeadLetterResponse']> = {},
): Schemas['DeadLetterResponse'] {
  return {
    id: 'dead-1',
    status: 'PENDING',
    created_at: '2026-12-23T21:00:00Z',
    message_id: null,
    topic: 'ticket.payment.requested',
    partition: 2,
    offset: 41,
    retry_count: 3,
    error_type: 'GatewayTimeoutError',
    error_message: 'simulated timeout',
    payload: '{"order_id":"1"}',
    ...changes,
  };
}

export function makeReview(): Schemas['PaymentReviewResponse'] {
  return {
    order: makeOrder({ status: 'PAYMENT_REVIEW', version: 4, reason: 'GatewayTimeoutError' }),
    user_id: 'user-1',
    payment_id: 'payment-1',
    amount_cents: 5_000,
    event_name: EVENT.name,
    seat_label: 'A-01',
  };
}
