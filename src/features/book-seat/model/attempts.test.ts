import { expect, test, vi } from 'vitest';

import { endAttempt, findAttempt, isRecent, startAttempt } from './attempts';

const purchase = { userId: 'ana', eventId: 'event', seatId: 'seat-1', seatLabel: 'A-01' };

test('saves the attempt, and keeps its key for the same seat', () => {
  const attempt = startAttempt(purchase);
  expect(attempt).toMatchObject(purchase);
  expect(attempt.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/);
  expect(findAttempt('ana', 'event')).toEqual(attempt);
  expect(startAttempt(purchase)).toEqual(attempt);
});

test('uses a new key for another seat, and after the attempt ends', () => {
  const first = startAttempt(purchase);
  const second = startAttempt({ ...purchase, seatId: 'seat-2' });
  expect(second.idempotencyKey).not.toBe(first.idempotencyKey);
  expect(findAttempt('ana', 'event')).toEqual(second);
  endAttempt(second);
  expect(findAttempt('ana', 'event')).toBeUndefined();
  expect(startAttempt({ ...purchase, seatId: 'seat-2' }).idempotencyKey).not.toBe(
    second.idempotencyKey,
  );
});

test('keeps the attempts of other users and events', () => {
  const mine = startAttempt(purchase);
  const other = startAttempt({ ...purchase, userId: 'bruno' });
  const elsewhere = startAttempt({ ...purchase, eventId: 'other' });
  endAttempt(mine);
  expect(findAttempt('ana', 'event')).toBeUndefined();
  expect(findAttempt('bruno', 'event')).toEqual(other);
  expect(findAttempt('ana', 'other')).toEqual(elsewhere);
});

test('is recent for two minutes', () => {
  vi.useFakeTimers();
  const attempt = startAttempt(purchase);
  vi.advanceTimersByTime(119_999);
  expect(isRecent(attempt)).toBe(true);
  vi.advanceTimersByTime(1);
  expect(isRecent(attempt)).toBe(false);
});

test.each(['not json', '{}', '[{"userId":"ana"}]'])('ignores damaged data: %s', (stored) => {
  localStorage.setItem('ticketing.attempts', stored);
  expect(findAttempt('ana', 'event')).toBeUndefined();
  expect(startAttempt(purchase)).toEqual(findAttempt('ana', 'event'));
});
