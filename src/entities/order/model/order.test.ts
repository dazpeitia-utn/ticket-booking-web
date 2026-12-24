import { expect, test } from 'vitest';

import { makeOrder } from '@tests/fixtures';

import { isActive, isFinal, orderSchema, type OrderStatus } from './order';

test.each<[OrderStatus, boolean]>([
  ['QUEUED', false],
  ['PENDING_PAYMENT', false],
  ['PAYMENT_PROCESSING', false],
  ['PAYMENT_REVIEW', false],
  ['CONFIRMED', true],
  ['REJECTED', true],
  ['PAYMENT_FAILED', true],
  ['EXPIRED', true],
])('%s is final: %s', (status, expected) => {
  expect(isFinal(status)).toBe(expected);
});

test('a confirmed order still blocks another one', () => {
  expect(isActive('CONFIRMED')).toBe(true);
  expect(isActive('PAYMENT_REVIEW')).toBe(true);
  expect(isActive('EXPIRED')).toBe(false);
});

test('accepts an order from the stream, with or without a queue position', () => {
  const { queue_position, ...withoutPosition } = makeOrder();
  expect(orderSchema.parse(withoutPosition)).toEqual(makeOrder());
  expect(orderSchema.parse(makeOrder({ queue_position: 2 })).queue_position).toBe(2);
});

test('rejects a status that the app does not know', () => {
  expect(orderSchema.safeParse({ ...makeOrder(), status: 'PAID' }).success).toBe(false);
});
