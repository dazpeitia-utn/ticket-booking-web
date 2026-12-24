import { expect, test } from 'vitest';

import { backoffDelay } from './backoff';

const middle = () => 0.5;

test('doubles the wait with every attempt up to the maximum', () => {
  const waits = [0, 1, 2, 3, 4, 10].map((attempt) => backoffDelay(attempt, { random: middle }));
  expect(waits).toEqual([1_000, 2_000, 4_000, 8_000, 8_000, 8_000]);
});

test('spreads the wait up to 25% either way', () => {
  expect(backoffDelay(1, { random: () => 0 })).toBe(1_500);
  expect(backoffDelay(1, { random: () => 1 })).toBe(2_500);
});

test('accepts other limits', () => {
  expect(backoffDelay(3, { baseMs: 10, maxMs: 50, random: middle })).toBe(50);
  expect(backoffDelay(1, { baseMs: 10, maxMs: 50, random: middle })).toBe(20);
});

test('uses a random wait by default', () => {
  const wait = backoffDelay(0);
  expect(wait).toBeGreaterThanOrEqual(750);
  expect(wait).toBeLessThanOrEqual(1_250);
});
