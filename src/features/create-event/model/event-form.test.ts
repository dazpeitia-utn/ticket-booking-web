import { expect, test } from 'vitest';

import { eventFormSchema, previewSeats, toNewEvent, type EventForm } from './event-form';

const form: EventForm = {
  name: ' Festival ',
  startsAt: '2099-03-01T21:00',
  rows: 5,
  seatsPerRow: 10,
  price: 19.99,
};
/** The message of each invalid field. */
const errorsOf = (changes: Partial<EventForm>) =>
  eventFormSchema.safeParse({ ...form, ...changes }).error?.issues.map(({ message }) => message);

test('turns the form into what the backend expects', () => {
  expect(toNewEvent(eventFormSchema.parse(form))).toEqual({
    name: 'Festival',
    starts_at: new Date(2099, 2, 1, 21).toISOString(),
    rows: 5,
    seats_per_row: 10,
    price_cents: 1_999,
  });
});

test.each<Partial<EventForm>>([
  { rows: 1, seatsPerRow: 1, price: 0 },
  { rows: 26, seatsPerRow: 99, price: 1_000_000, name: 'x'.repeat(200) },
])('accepts the limits: %o', (changes) => {
  expect(errorsOf(changes)).toBeUndefined();
});

test.each<[Partial<EventForm>, string]>([
  [{ name: '  ' }, 'Escribí el nombre.'],
  [{ name: 'x'.repeat(201) }, 'El nombre puede tener hasta 200 caracteres.'],
  [{ startsAt: '' }, 'Elegí la fecha y la hora.'],
  [{ startsAt: '2020-01-01T10:00' }, 'Elegí una fecha futura.'],
  [{ rows: 0 }, 'Escribí un número entero entre 1 y 26.'],
  [{ rows: 27 }, 'Escribí un número entero entre 1 y 26.'],
  [{ rows: 1.5 }, 'Escribí un número entero entre 1 y 26.'],
  [{ rows: NaN }, 'Escribí un número entero entre 1 y 26.'],
  [{ seatsPerRow: 100 }, 'Escribí un número entero entre 1 y 99.'],
  [{ price: -1 }, 'Escribí un precio entre 0 y 1.000.000.'],
  [{ price: 1_000_001 }, 'Escribí un precio entre 0 y 1.000.000.'],
  [{ price: NaN }, 'Escribí un precio entre 0 y 1.000.000.'],
])('explains what is wrong with %o', (changes, message) => {
  expect(errorsOf(changes)).toContain(message);
});

test('previews the seats and the most that they can sell', () => {
  expect(previewSeats(form)).toEqual({
    rows: 5,
    seatsPerRow: 10,
    total: 50,
    firstLabel: 'A-01',
    lastLabel: 'E-10',
    revenueCents: 99_950,
  });
  expect(previewSeats({ ...form, rows: 26, seatsPerRow: 9 })?.lastLabel).toBe('Z-09');
  expect(previewSeats({ ...form, price: NaN })?.revenueCents).toBeNull();
  expect(previewSeats({ ...form, rows: 0 })).toBeNull();
});
