import { describe, expect, test } from 'vitest';

import {
  ApiError,
  ConnectionError,
  hasErrorCode,
  isTemporary,
  parseRetryAfter,
  toApiError,
} from './errors';

const answer = (status: number, headers: Record<string, string> = {}) => ({
  status,
  headers: new Headers(headers),
});

describe('toApiError', () => {
  test('keeps the code, the message and the invalid fields', () => {
    const details = [{ field: 'body.rows', message: 'Field required' }];
    const error = toApiError(answer(422), { code: 'invalid_request', message: 'invalid', details });
    expect(error).toMatchObject({
      name: 'ApiError',
      status: 422,
      code: 'invalid_request',
      message: 'invalid',
      details,
      retryAfterSeconds: null,
    });
  });

  test('accepts a body without details', () => {
    expect(toApiError(answer(409), { code: 'invalid_state', message: 'no' }).details).toEqual([]);
  });

  test('reads how long to wait', () => {
    const error = toApiError(answer(429, { 'Retry-After': '7' }), {
      code: 'rate_limited',
      message: 'slow down',
    });
    expect(error.retryAfterSeconds).toBe(7);
  });

  test.each([null, '<html>Bad gateway</html>', { ready: false }])(
    'survives a body that is not an API error: %j',
    (body) => {
      expect(toApiError(answer(502), body)).toMatchObject({
        status: 502,
        code: 'unknown',
        message: 'HTTP 502',
        details: [],
      });
    },
  );
});

test.each([
  ['3', 3],
  ['120', 120],
  ['0', 0],
  [null, null],
  ['', null],
  ['-1', null],
  ['1.5', null],
  ['3s', null],
  ['Wed, 23 Dec 2026 21:00:00 GMT', null],
])('parseRetryAfter(%j) is %j', (header, expected) => {
  expect(parseRetryAfter(header)).toBe(expected);
});

test('hasErrorCode accepts any of the codes, only for API errors', () => {
  const error = toApiError(answer(409), { code: 'seat_unavailable', message: '' });
  expect(hasErrorCode(error, 'invalid_state', 'seat_unavailable')).toBe(true);
  expect(hasErrorCode(error, 'invalid_state')).toBe(false);
  expect(
    hasErrorCode(Object.assign(new Error(), { code: 'seat_unavailable' }), 'seat_unavailable'),
  ).toBe(false);
});

test('only server failures and lost connections are temporary', () => {
  const withStatus = (status: number) =>
    new ApiError({ status, code: '', message: '', details: [], retryAfterSeconds: null });
  expect(isTemporary(new ConnectionError())).toBe(true);
  expect(isTemporary(withStatus(500))).toBe(true);
  expect(isTemporary(withStatus(503))).toBe(true);
  expect(isTemporary(withStatus(499))).toBe(false);
  expect(isTemporary(new Error('bug'))).toBe(false);
  expect(new ConnectionError().name).toBe('ConnectionError');
});
