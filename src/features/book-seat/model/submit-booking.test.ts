import { beforeEach, expect, test, vi } from 'vitest';

import { ApiError, ConnectionError } from '@/shared/api';
import { makeOrder } from '@tests/fixtures';

import { isDefinite, submitBooking, type BookingProgress } from './submit-booking';

const failure = (status: number, code: string, retryAfterSeconds: number | null = null) =>
  new ApiError({ status, code, message: '', details: [], retryAfterSeconds });
const unavailable = failure(503, 'service_unavailable');
const seatTaken = failure(409, 'seat_unavailable');
const order = makeOrder();

beforeEach(() => void vi.useFakeTimers());

function submit(...answers: (Error | typeof order)[]) {
  const controller = new AbortController();
  const progress: BookingProgress[] = [];
  const send = vi.fn(() => {
    const answer = answers.length > 1 ? answers.shift()! : answers[0]!;
    return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer);
  });
  const settled = vi.fn();
  submitBooking({
    send,
    onProgress: (step) => progress.push(step),
    signal: controller.signal,
    random: () => 0.5,
  }).then(settled, settled);
  return { controller, progress, send, settled };
}

const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

test('sends once when it works', async () => {
  const { send, settled, progress } = submit(order);
  await pass(0);
  expect(settled).toHaveBeenCalledWith(order);
  expect(send).toHaveBeenCalledOnce();
  expect(progress).toEqual([{ step: 'sending' }]);
});

test('repeats three times, with longer waits, and then gives up', async () => {
  const { send, settled, progress } = submit(unavailable);
  await pass(999);
  expect(send).toHaveBeenCalledTimes(1);
  await pass(1);
  expect(send).toHaveBeenCalledTimes(2);
  await pass(2_000);
  expect(send).toHaveBeenCalledTimes(3);
  await pass(3_999);
  expect(settled).not.toHaveBeenCalled();
  await pass(1);
  expect(send).toHaveBeenCalledTimes(4);
  expect(settled).toHaveBeenCalledWith(unavailable);
  expect(progress.at(-1)).toEqual({ step: 'retrying', attempt: 3 });
  expect(progress[1]).toEqual({ step: 'retrying', attempt: 1 });
});

test('recovers from a lost answer', async () => {
  const { settled } = submit(new ConnectionError(), order);
  await pass(1_000);
  expect(settled).toHaveBeenCalledWith(order);
});

test('a taken seat is final at the first answer', async () => {
  const { send, settled } = submit(seatTaken);
  await pass(60_000);
  expect(send).toHaveBeenCalledOnce();
  expect(settled).toHaveBeenCalledWith(seatTaken);
});

test('after a lost answer, a taken seat is checked once more', async () => {
  const won = submit(new ConnectionError(), seatTaken, order);
  await pass(1_999);
  expect(won.send).toHaveBeenCalledTimes(2);
  await pass(1);
  expect(won.settled).toHaveBeenCalledWith(order);

  const lost = submit(new ConnectionError(), seatTaken);
  await pass(60_000);
  expect(lost.send).toHaveBeenCalledTimes(3);
  expect(lost.settled).toHaveBeenCalledWith(seatTaken);
});

test('waits for as long as the backend asks, twice at most', async () => {
  const now = Date.now();
  const limited = failure(429, 'rate_limited', 7);
  const { send, settled, progress } = submit(limited);
  await pass(0);
  expect(progress.at(-1)).toEqual({ step: 'rate-limited', retryAt: now + 7_000 });
  await pass(6_999);
  expect(send).toHaveBeenCalledTimes(1);
  await pass(1);
  expect(send).toHaveBeenCalledTimes(2);
  await pass(7_000);
  expect(send).toHaveBeenCalledTimes(3);
  expect(settled).toHaveBeenCalledWith(limited);
});

test('waits 10 seconds when the backend does not say how long', async () => {
  const { send } = submit(failure(429, 'rate_limited'), order);
  await pass(9_999);
  expect(send).toHaveBeenCalledTimes(1);
  await pass(1);
  expect(send).toHaveBeenCalledTimes(2);
});

test('sends nothing else after the page goes away', async () => {
  const { controller, send, settled } = submit(unavailable);
  await pass(500);
  controller.abort();
  await pass(60_000);
  expect(send).toHaveBeenCalledOnce();
  expect(settled).toHaveBeenCalledOnce();

  const early = submit(unavailable);
  early.controller.abort();
  await pass(60_000);
  expect(early.settled).toHaveBeenCalledWith(unavailable);
  expect(early.progress).toEqual([{ step: 'sending' }]);
});

test('only a clear answer ends the attempt', () => {
  expect(isDefinite(seatTaken)).toBe(true);
  expect(isDefinite(unavailable)).toBe(false);
  expect(isDefinite(new ConnectionError())).toBe(false);
  expect(isDefinite(failure(429, 'rate_limited'))).toBe(false);
  expect(isDefinite(failure(401, 'unauthorized'))).toBe(false);
  expect(isDefinite(new Error('bug'))).toBe(false);
});
