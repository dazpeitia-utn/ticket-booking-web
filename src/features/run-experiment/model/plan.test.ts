import { expect, test } from 'vitest';

import { COUNTS, countPeople, planRequests, seatsNeeded } from './plan';

const base = { count: 5, eventId: 'event', seatIds: ['seat-1', 'seat-2'] };
const distinct = (values: string[]) => new Set(values).size;

test('many people ask for one seat', () => {
  const requests = planRequests({ ...base, experiment: 'one-seat' });
  expect(requests).toHaveLength(5);
  expect(requests.map(({ person }) => person)).toEqual([0, 1, 2, 3, 4]);
  expect(countPeople(requests)).toBe(5);
  expect(distinct(requests.map(({ idempotencyKey }) => idempotencyKey))).toBe(5);
  expect(requests.every(({ seatId, eventId }) => seatId === 'seat-1' && eventId === 'event')).toBe(
    true,
  );
});

test('one person repeats the same request', () => {
  const requests = planRequests({ ...base, experiment: 'one-key' });
  expect(requests).toHaveLength(5);
  expect(distinct(requests.map((request) => JSON.stringify(request)))).toBe(1);
  expect(countPeople(requests)).toBe(1);
});

test('one person asks for two seats with two keys', () => {
  const [first, second, ...rest] = planRequests({ ...base, experiment: 'two-seats' });
  expect(rest).toEqual([]);
  expect([first?.seatId, second?.seatId]).toEqual(['seat-1', 'seat-2']);
  expect([first?.person, second?.person]).toEqual([0, 0]);
  expect(first?.idempotencyKey).not.toBe(second?.idempotencyKey);
});

test('sends nothing without the seats it needs', () => {
  expect(planRequests({ ...base, experiment: 'one-seat', seatIds: [] })).toEqual([]);
  expect(planRequests({ ...base, experiment: 'two-seats', seatIds: ['seat-1'] })).toEqual([]);
  expect(seatsNeeded('two-seats')).toBe(2);
  expect(seatsNeeded('one-seat')).toBe(1);
  expect(seatsNeeded('one-key')).toBe(1);
});

test('stays within the limits of the backend and of the lab', () => {
  expect(COUNTS['one-key'].max).toBeLessThan(20);
  expect(COUNTS['one-seat'].max).toBe(100);
});
