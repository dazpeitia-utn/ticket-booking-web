import type { Schemas } from '@/shared/api';

export type Seat = Schemas['SeatResponse'];
export type SeatStatus = Schemas['SeatStatus'];
export type SeatCount = Record<SeatStatus, number>;

/** Takes the new map, but keeps every seat that is already newer on screen. */
export function mergeSeats(current: Seat[] | undefined, incoming: Seat[]): Seat[] {
  const known = new Map(current?.map((seat) => [seat.seat_id, seat]));
  return incoming.map((seat) => {
    const previous = known.get(seat.seat_id);
    return previous && previous.version >= seat.version ? previous : seat;
  });
}

export function countSeats(seats: Seat[]): SeatCount {
  const count: SeatCount = { AVAILABLE: 0, HELD: 0, SOLD: 0 };
  for (const { status } of seats) count[status] += 1;
  return count;
}

/** The backend has no sales report, so this adds up the prices of the seat map. */
export function summarizeSales(seats: Seat[]) {
  const cents: SeatCount = { AVAILABLE: 0, HELD: 0, SOLD: 0 };
  for (const { status, price_cents } of seats) cents[status] += price_cents;
  return {
    count: countSeats(seats),
    total: seats.length,
    soldCents: cents.SOLD,
    heldCents: cents.HELD,
    totalCents: cents.AVAILABLE + cents.HELD + cents.SOLD,
  };
}

/** Counts the seats that moved to each status, except the one of this user. */
export function countChanges(
  before: Seat[],
  after: Seat[],
  ownSeatId: string | undefined,
): SeatCount {
  const statuses = new Map(before.map((seat) => [seat.seat_id, seat.status]));
  return countSeats(
    after.filter(({ seat_id, status }) => {
      const previous = statuses.get(seat_id);
      return previous !== undefined && previous !== status && seat_id !== ownSeatId;
    }),
  );
}

/** Groups the seats by the letter of their label, such as `A-01`. They arrive sorted. */
export function groupByRow(seats: Seat[]): { row: string; seats: Seat[] }[] {
  const rows = Map.groupBy(seats, ({ label }) => label.split('-')[0] ?? label);
  return Array.from(rows, ([row, rowSeats]) => ({ row, seats: rowSeats }));
}
