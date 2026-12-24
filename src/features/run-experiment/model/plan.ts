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

/** A booking, and the number of the person who sends it. */
export type PlannedRequest = BookingRequest & { person: number };

type Plan = { experiment: Experiment; count: number; eventId: string; seatIds: string[] };

/** Every run uses new people, so it never touches the orders of the user. */
export function planRequests({ experiment, count, eventId, seatIds }: Plan): PlannedRequest[] {
  if (seatIds.length < seatsNeeded(experiment)) return [];
  const request = (seatId: string, person = 0): PlannedRequest => ({
    person,
    idempotencyKey: crypto.randomUUID(),
    eventId,
    seatId,
  });
  const [first = ''] = seatIds;

  switch (experiment) {
    case 'one-seat':
      return Array.from({ length: count }, (_, person) => request(first, person));
    case 'one-key':
      return Array<PlannedRequest>(count).fill(request(first));
    case 'two-seats':
      return seatIds.slice(0, 2).map((seatId) => request(seatId));
  }
}

export function countPeople(requests: PlannedRequest[]): number {
  return new Set(requests.map(({ person }) => person)).size;
}
