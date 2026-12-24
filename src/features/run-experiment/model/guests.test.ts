import { beforeEach, expect, test, vi } from 'vitest';

import { ApiError } from '@/shared/api';

import { createGuests, type GuestProgress } from './guests';

const failure = (code: string, retryAfterSeconds: number | null = null) =>
  new ApiError({ status: 429, code, message: '', details: [], retryAfterSeconds });

/** Answers each call with the next error, or with a new guest. */
function setUp(count: number, errors: (Error | null)[] = []) {
  let calls = 0;
  let open = 0;
  let mostOpen = 0;
  const progress: GuestProgress[] = [];
  const controller = new AbortController();
  const tokens = createGuests({
    count,
    create: async () => {
      const call = calls++;
      open += 1;
      mostOpen = Math.max(mostOpen, open);
      await Promise.resolve();
      open -= 1;
      const error = errors[call];
      if (error) throw error;
      return { access_token: `guest-${call}` };
    },
    onProgress: (each) => progress.push(each),
    signal: controller.signal,
  });
  tokens.catch(() => undefined);
  return { tokens, progress, controller, calls: () => calls, mostOpen: () => mostOpen };
}

beforeEach(() => void vi.useFakeTimers({ now: 0 }));

test('creates one guest for each person, six at a time', async () => {
  const run = setUp(8);
  const tokens = await run.tokens;
  expect(new Set(tokens).size).toBe(8);
  expect(run.calls()).toBe(8);
  expect(run.mostOpen()).toBe(6);
  expect(run.progress).toEqual([
    { ready: 6, retryAt: null },
    { ready: 8, retryAt: null },
  ]);
});

test('waits for the longest time that the backend asks, and creates the missing ones', async () => {
  const run = setUp(4, [null, failure('rate_limited', 5), failure('rate_limited', 9), null]);
  await vi.advanceTimersByTimeAsync(8_999);
  expect(run.progress).toEqual([{ ready: 2, retryAt: 9_000 }]);
  expect(run.calls()).toBe(4);
  await vi.advanceTimersByTimeAsync(1);
  await expect(run.tokens).resolves.toEqual(['guest-0', 'guest-3', 'guest-4', 'guest-5']);
  expect(run.progress.at(-1)).toEqual({ ready: 4, retryAt: null });
});

test.each([
  ['a minute when the backend does not say how long', null, 60_000],
  ['a second at least', 0, 1_000],
])('waits %s', async (_, retryAfter, expected) => {
  const run = setUp(1, [failure('rate_limited', retryAfter)]);
  await vi.advanceTimersByTimeAsync(0);
  expect(run.progress).toEqual([{ ready: 0, retryAt: expected }]);
  await vi.advanceTimersByTimeAsync(expected - 1);
  expect(run.calls()).toBe(1);
  await vi.advanceTimersByTimeAsync(1);
  await expect(run.tokens).resolves.toHaveLength(1);
});

test('stops at any other error', async () => {
  const closed = failure('demo_mode_disabled');
  const run = setUp(8, [null, closed]);
  await expect(run.tokens).rejects.toBe(closed);
  expect(run.calls()).toBe(6);
});

test('stops waiting when the user leaves', async () => {
  const run = setUp(1, [failure('rate_limited', 30)]);
  await vi.advanceTimersByTimeAsync(1_000);
  run.controller.abort();
  await expect(run.tokens).rejects.toThrow();
  expect(run.calls()).toBe(1);
});
