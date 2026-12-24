import { describe, expect, test } from 'vitest';

import { makeOrder, makeSeats } from '@tests/fixtures';

import { holdsSeat, judge, tally, type Attempted } from './judge';

const [first, second] = makeSeats({ 'A-01': { status: 'HELD', version: 1 } });
const seats = [second!, first!]; // The free seat goes first, so the order of the map matters.
const request = { userId: 'u', eventId: 'e', seatId: first!.seat_id, idempotencyKey: 'k' };
const accepted = (orderId: string): Attempted => ({ request, accepted: true, orderId });
const refused = (code: string | null): Attempted => ({ request, accepted: false, code });
const won = makeOrder({ order_id: 'won', status: 'PENDING_PAYMENT', version: 1 });
const rejected = makeOrder({ order_id: 'lost', status: 'REJECTED', version: 1 });

describe('many people, one seat', () => {
  const attempts = [accepted('won'), accepted('lost'), refused('seat_unavailable')];

  test('passes with one winner', () => {
    expect(judge('one-seat', attempts, [won, rejected], seats)).toEqual({
      result: 'passed',
      finding: 'one-winner',
    });
  });

  test('fails if two orders have the seat, even with answers missing', () => {
    const other = makeOrder({ order_id: 'lost', status: 'CONFIRMED', version: 3 });
    expect(judge('one-seat', [...attempts, refused(null)], [won, other], seats)).toEqual({
      result: 'failed',
      finding: 'sold-twice',
    });
  });

  test.each([
    ['an answer is missing', [...attempts, refused(null)], [won, rejected]],
    ['a request was limited', [...attempts, refused('rate_limited')], [won, rejected]],
    ['an order is still in the queue', attempts, [won, makeOrder({ order_id: 'lost' })]],
    ['an accepted order was never read', attempts, [won]],
  ])('does not say that it passed when %s', (_, given, orders) => {
    expect(judge('one-seat', given, orders, seats)).toEqual({
      result: 'inconclusive',
      finding: 'incomplete',
    });
  });

  test('says when nobody won', () => {
    expect(judge('one-seat', [accepted('lost')], [rejected], seats)).toEqual({
      result: 'inconclusive',
      finding: 'no-winner',
    });
  });

  test.each([
    ['is still free', makeSeats()],
    ['is missing', []],
  ])('needs the seat map to agree: the seat %s', (_, map) => {
    expect(judge('one-seat', attempts, [won, rejected], map)).toEqual({
      result: 'inconclusive',
      finding: 'seat-mismatch',
    });
  });
});

describe('one person repeats a request', () => {
  test('passes when every answer has the same order', () => {
    expect(judge('one-key', [accepted('won'), accepted('won')], [won], seats)).toEqual({
      result: 'passed',
      finding: 'same-order',
    });
  });

  test('fails with two orders, even if one could not be read', () => {
    expect(judge('one-key', [accepted('won'), accepted('lost')], [won], seats)).toEqual({
      result: 'failed',
      finding: 'different-orders',
    });
  });

  test('a refused repetition proves nothing', () => {
    const attempts = [accepted('won'), refused('seat_unavailable')];
    expect(judge('one-key', attempts, [won], seats)).toEqual({
      result: 'inconclusive',
      finding: 'incomplete',
    });
  });
});

describe('one person, two seats', () => {
  const attempts = [accepted('won'), accepted('lost')];

  test('passes when the second order is rejected for the first', () => {
    const second = { ...rejected, reason: 'ACTIVE_ORDER_EXISTS' };
    expect(judge('two-seats', attempts, [won, second], seats)).toEqual({
      result: 'passed',
      finding: 'one-active-order',
    });
  });

  test('another reason proves nothing', () => {
    expect(judge('two-seats', attempts, [won, rejected], seats)).toEqual({
      result: 'inconclusive',
      finding: 'incomplete',
    });
  });

  test('fails when the person has both seats', () => {
    const other = { ...won, order_id: 'lost', seat_id: second!.seat_id };
    expect(judge('two-seats', attempts, [won, other], seats)).toEqual({
      result: 'failed',
      finding: 'two-active-orders',
    });
    // Different people can have different seats.
    expect(judge('one-seat', attempts, [won, other], seats).result).toBe('passed');
  });
});

test('a queued or finished order has no seat', () => {
  expect(holdsSeat(makeOrder())).toBe(false);
  expect(holdsSeat(rejected)).toBe(false);
  expect(holdsSeat(won)).toBe(true);
});

test('counts equal texts, the most common first', () => {
  expect(tally(['a', 'b', 'b'])).toEqual([
    ['b', 2],
    ['a', 1],
  ]);
});
