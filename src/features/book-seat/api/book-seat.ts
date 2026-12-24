import type { Order } from '@/entities/order';
import { api, unwrap } from '@/shared/api';

import type { Attempt } from '../model/attempts';

export function bookSeat({ idempotencyKey, userId, eventId, seatId }: Attempt): Promise<Order> {
  return unwrap(
    api.POST('/v1/bookings', {
      params: { header: { 'X-User-Id': userId, 'Idempotency-Key': idempotencyKey } },
      body: { event_id: eventId, seat_id: seatId },
    }),
  );
}
