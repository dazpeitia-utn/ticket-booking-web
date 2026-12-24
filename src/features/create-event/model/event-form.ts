import { z } from 'zod';

import type { NewEvent } from '@/entities/event';
import { texts } from '@/shared/i18n';

/** The limits of the backend. */
export const LIMITS = { name: 200, rows: 26, seatsPerRow: 99, price: 1_000_000 };

const whole = (max: number) => {
  const message = texts.createEvent.between(1, max);
  return z.number(message).int(message).min(1, message).max(max, message);
};

export const eventFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, texts.createEvent.nameRequired)
    .max(LIMITS.name, texts.createEvent.nameTooLong(LIMITS.name)),
  // The field has no time zone, so it means the one of this device.
  startsAt: z
    .string()
    .min(1, texts.createEvent.dateRequired)
    .refine((value) => new Date(value).getTime() > Date.now(), texts.createEvent.dateInThePast),
  rows: whole(LIMITS.rows),
  seatsPerRow: whole(LIMITS.seatsPerRow),
  price: z
    .number(texts.createEvent.priceInvalid)
    .min(0, texts.createEvent.priceInvalid)
    .max(LIMITS.price, texts.createEvent.priceInvalid),
});

export type EventForm = z.infer<typeof eventFormSchema>;

export function toNewEvent({ name, startsAt, rows, seatsPerRow, price }: EventForm): NewEvent {
  return {
    name,
    starts_at: new Date(startsAt).toISOString(),
    rows,
    seats_per_row: seatsPerRow,
    price_cents: toCents(price),
  };
}

type Preview = {
  rows: number;
  seatsPerRow: number;
  total: number;
  firstLabel: string;
  lastLabel: string;
  revenueCents: number | null;
};

/** What the event will have, or null while the numbers are not valid. */
export function previewSeats(form: {
  rows: number;
  seatsPerRow: number;
  price: number;
}): Preview | null {
  const seats = eventFormSchema.pick({ rows: true, seatsPerRow: true }).safeParse(form);
  if (!seats.success) return null;
  const { rows, seatsPerRow } = seats.data;
  const price = eventFormSchema.shape.price.safeParse(form.price);
  const total = rows * seatsPerRow;
  return {
    rows,
    seatsPerRow,
    total,
    firstLabel: 'A-01',
    lastLabel: `${String.fromCharCode(64 + rows)}-${String(seatsPerRow).padStart(2, '0')}`,
    revenueCents: price.success ? toCents(price.data) * total : null,
  };
}

/** Rounded, because 19.99 * 100 is not exactly 1999. */
function toCents(price: number): number {
  return Math.round(price * 100);
}
