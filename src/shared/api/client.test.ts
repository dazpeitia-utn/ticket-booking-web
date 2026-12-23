import { http, HttpResponse } from 'msw';
import { expect, test } from 'vitest';

import { makeError } from '@tests/fixtures';
import { API, server } from '@tests/server';

import { api, openStream, unwrap } from './client';
import { ApiError, ConnectionError } from './errors';

const listEvents = (signal?: AbortSignal) =>
  unwrap(api.GET('/v1/events', signal ? { signal } : {}));

test('returns the body of a good answer', async () => {
  server.use(http.get(`${API}/v1/events`, () => HttpResponse.json([])));
  await expect(listEvents()).resolves.toEqual([]);
});

test('throws the error of the backend, with the time to wait', async () => {
  server.use(
    http.get(`${API}/v1/events`, () =>
      HttpResponse.json(makeError('rate_limited'), {
        status: 429,
        headers: { 'Retry-After': '4' },
      }),
    ),
  );
  const error = await listEvents().catch((cause: unknown) => cause);
  expect(error).toBeInstanceOf(ApiError);
  expect(error).toMatchObject({ status: 429, code: 'rate_limited', retryAfterSeconds: 4 });
});

test('tells a lost connection from an error of the backend', async () => {
  server.use(http.get(`${API}/v1/events`, () => HttpResponse.error()));
  await expect(listEvents()).rejects.toBeInstanceOf(ConnectionError);
});

test('does not report a request that the app cancelled as a lost connection', async () => {
  server.use(http.get(`${API}/v1/events`, () => HttpResponse.json([])));
  await expect(listEvents(AbortSignal.abort())).rejects.not.toBeInstanceOf(ConnectionError);
});

test('throws the error of a stream that does not open', async () => {
  server.use(
    http.get(`${API}/v1/stream`, () =>
      HttpResponse.json(makeError('order_not_found'), { status: 404 }),
    ),
    http.get(`${API}/v1/proxy`, () => HttpResponse.text('Bad gateway', { status: 502 })),
  );
  const { signal } = new AbortController();
  await expect(openStream('/v1/stream', {}, signal)).rejects.toMatchObject({
    code: 'order_not_found',
  });
  await expect(openStream('/v1/proxy', {}, signal)).rejects.toMatchObject({
    code: 'unknown',
    status: 502,
  });
});
