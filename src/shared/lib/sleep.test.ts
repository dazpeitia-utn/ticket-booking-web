import { expect, test, vi } from 'vitest';

import { sleep } from './sleep';

test('waits for the whole time', async () => {
  vi.useFakeTimers();
  const onDone = vi.fn();
  void sleep(1_000, new AbortController().signal).then(onDone);
  await vi.advanceTimersByTimeAsync(999);
  expect(onDone).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(onDone).toHaveBeenCalledOnce();
});

test('ends early when the signal aborts, and leaves no timer behind', async () => {
  vi.useFakeTimers();
  const controller = new AbortController();
  const waiting = sleep(60_000, controller.signal);
  controller.abort();
  await waiting;
  expect(vi.getTimerCount()).toBe(0);
  await sleep(60_000, controller.signal);
  expect(vi.getTimerCount()).toBe(0);
});
