import { expect, test } from 'vitest';

import { makeOrder, makeSummary } from '@tests/fixtures';

import { mergeOrder, mergeSummaries } from './merge-order';

test('takes the first order', () => {
  const order = makeOrder();
  expect(mergeOrder(undefined, order)).toBe(order);
});

test('takes a newer version, and drops the queue position with it', () => {
  const next = makeOrder({ version: 1, status: 'PENDING_PAYMENT' });
  expect(mergeOrder(makeOrder({ queue_position: 4 }), next)).toBe(next);
});

test('ignores an older version', () => {
  const current = makeOrder({ version: 2, status: 'PAYMENT_PROCESSING' });
  expect(mergeOrder(current, makeOrder({ version: 1, status: 'PENDING_PAYMENT' }))).toBe(current);
});

test('keeps the queue position when an equal version does not have it', () => {
  const current = makeOrder({ queue_position: 7 });
  expect(mergeOrder(current, makeOrder({ queue_position: null })).queue_position).toBe(7);
  const { queue_position, ...withoutPosition } = makeOrder();
  expect(mergeOrder(current, withoutPosition).queue_position).toBe(7);
  expect(mergeOrder(withoutPosition, withoutPosition).queue_position).toBeNull();
});

test('moves forward in the queue with an equal version', () => {
  const merged = mergeOrder(makeOrder({ queue_position: 7 }), makeOrder({ queue_position: 3 }));
  expect(merged.queue_position).toBe(3);
});

test('never mixes two orders', () => {
  const other = makeOrder({ order_id: 'other', version: 0 });
  expect(mergeOrder(makeOrder({ version: 5, queue_position: 1 }), other)).toBe(other);
});

test('no order of the list goes back to an older version', () => {
  const confirmed = makeSummary({ version: 3, status: 'CONFIRMED' });
  const old = makeSummary({ version: 2, status: 'PAYMENT_PROCESSING' });
  const other = makeSummary({ order_id: 'other' });
  expect(mergeSummaries([confirmed], [other, old])).toEqual([other, confirmed]);
  expect(mergeSummaries(undefined, [old])).toEqual([old]);
});
