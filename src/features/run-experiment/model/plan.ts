import type { BookingRequest } from '@/entities/order';

export const EXPERIMENTS = ['one-seat', 'one-key', 'two-seats'] as const;
export type Experiment = (typeof EXPERIMENTS)[number];

/** How many requests each experiment accepts. The backend limits a user to 20 in 10 seconds,
 * so one user stays below that. */
export const COUNTS: Record<Experiment, { min: number; max: number; initial: number }> = {
  'one-seat': { min: 2, max: 100, initial: 30 },
  'one-key': { min: 2, max: 19, initial: 15 },
  'two-seats': { min: 2, max: 2, initial: 2 },
};

export function seatsNeeded(experiment: Experiment): number {
  return experiment === 'two-seats' ? 2 : 1;
}

type Plan = { experiment: Experiment; count: number; eventId: string; seatIds: string[] };

/** Every run uses new users, so it never touches the orders of the demo buyers. */
export function planRequests({ experiment, count, eventId, seatIds }: Plan): BookingRequest[] {
  if (seatIds.length < seatsNeeded(experiment)) return [];
  const request = (seatId: string): BookingRequest => ({
    userId: crypto.randomUUID(),
    idempotencyKey: crypto.randomUUID(),
    eventId,
    seatId,
  });
  const [first = ''] = seatIds;

  switch (experiment) {
    case 'one-seat':
      return Array.from({ length: count }, () => request(first));
    case 'one-key':
      return Array<BookingRequest>(count).fill(request(first));
    case 'two-seats': {
      const { userId } = request(first);
      return seatIds.slice(0, 2).map((seatId) => ({ ...request(seatId), userId }));
    }
  }
}
