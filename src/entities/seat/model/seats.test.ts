import { expect, test } from 'vitest';

import { makeSeats } from '@tests/fixtures';

import { countChanges, countSeats, groupByRow, mergeSeats, summarizeSales } from './seats';

test('takes the first map', () => {
  expect(mergeSeats(undefined, makeSeats())).toEqual(makeSeats());
});

test('compares versions seat by seat', () => {
  const current = makeSeats({
    'A-01': { version: 2, status: 'SOLD' },
    'A-02': { version: 1, status: 'HELD' },
  });
  const incoming = makeSeats({
    'A-01': { version: 1, status: 'HELD' }, // Old.
    'A-02': { version: 2, status: 'AVAILABLE' }, // New.
  });
  const merged = mergeSeats(current, incoming);
  expect(merged.map(({ status }) => status)).toEqual([
    'SOLD',
    'AVAILABLE',
    'AVAILABLE',
    'AVAILABLE',
  ]);
  // The same object tells React that the seat did not change.
  expect(merged[2]).toBe(current[2]);
});

test('counts the seats by status', () => {
  const seats = makeSeats({ 'A-01': { status: 'SOLD' }, 'B-01': { status: 'HELD' } });
  expect(countSeats(seats)).toEqual({ AVAILABLE: 2, HELD: 1, SOLD: 1 });
});

test('counts the changes of other people only', () => {
  const before = makeSeats({ 'B-02': { status: 'HELD' } });
  const after = makeSeats({
    'A-01': { status: 'HELD' },
    'A-02': { status: 'HELD' },
    'B-01': { version: 2 }, // Taken and released between two polls.
  });
  const own = before[0]!.seat_id;
  expect(countChanges(before, after, own)).toEqual({ AVAILABLE: 1, HELD: 1, SOLD: 0 });
  expect(countChanges(before, after, undefined)).toEqual({ AVAILABLE: 1, HELD: 2, SOLD: 0 });
  expect(countChanges([], after, undefined)).toEqual({ AVAILABLE: 0, HELD: 0, SOLD: 0 });
});

test('groups the seats by row', () => {
  const rows = groupByRow(makeSeats());
  expect(rows.map(({ row, seats }) => [row, seats.map(({ label }) => label)])).toEqual([
    ['A', ['A-01', 'A-02']],
    ['B', ['B-01', 'B-02']],
  ]);
});

test('adds up the prices by status', () => {
  const seats = makeSeats({
    'A-01': { status: 'SOLD', price_cents: 7_000 },
    'A-02': { status: 'HELD', price_cents: 1_000 },
  });
  expect(summarizeSales(seats)).toEqual({
    count: { AVAILABLE: 2, HELD: 1, SOLD: 1 },
    total: 4,
    soldCents: 7_000,
    heldCents: 1_000,
    totalCents: 18_000,
  });
});
