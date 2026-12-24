import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { makeError } from '@tests/fixtures';
import { API, server } from '@tests/server';

import { api, bearer, openStream, setCredentials, unwrap, userApi } from './client';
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
  await expect(openStream('/v1/stream', signal)).rejects.toMatchObject({
    code: 'order_not_found',
  });
  await expect(openStream('/v1/proxy', signal)).rejects.toMatchObject({
    code: 'unknown',
    status: 502,
  });
});

describe('token', () => {
  const onRejected = vi.fn();
  let token: string | null = 'mine';
  const getMe = (headers = {}) => unwrap(userApi.GET('/v1/auth/me', { headers }));

  /** Records the tokens that arrive, and answers with this error. */
  function serve(status: number, code: string) {
    const received: (string | null)[] = [];
    const answer = ({ request }: { request: Request }) => {
      received.push(request.headers.get('Authorization'));
      return HttpResponse.json(makeError(code), { status });
    };
    server.use(
      http.get(`${API}/v1/events`, answer),
      http.get(`${API}/v1/auth/me`, answer),
      http.get(`${API}/v1/stream`, answer),
    );
    token = 'mine';
    setCredentials({ getToken: () => token, onRejected });
    return received;
  }

  afterEach(() => {
    onRejected.mockReset();
    setCredentials({ getToken: () => null, onRejected: () => undefined });
  });

  test('goes to the endpoints that need it, and not to the public ones', async () => {
    const received = serve(503, 'service_unavailable');
    await Promise.allSettled([listEvents()]);
    await Promise.allSettled([getMe()]);
    await Promise.allSettled([openStream('/v1/stream', new AbortController().signal)]);
    await Promise.allSettled([getMe(bearer('other'))]);
    token = null;
    await Promise.allSettled([getMe()]);
    expect(received).toEqual([null, 'Bearer mine', 'Bearer mine', 'Bearer other', null]);
    expect(onRejected).not.toHaveBeenCalled();
  });

  test('is reported once the backend rejects it, also in a stream', async () => {
    serve(401, 'unauthorized');
    await expect(getMe()).rejects.toMatchObject({ code: 'unauthorized' });
    expect(onRejected).toHaveBeenCalledTimes(1);
    await expect(openStream('/v1/stream', new AbortController().signal)).rejects.toMatchObject({
      code: 'unauthorized',
    });
    expect(onRejected).toHaveBeenCalledTimes(2);
  });

  test('is kept after another error, or when another token fails', async () => {
    serve(401, 'unauthorized');
    await expect(getMe(bearer('guest'))).rejects.toBeInstanceOf(ApiError);
    const late = getMe();
    token = 'newer';
    await expect(late).rejects.toBeInstanceOf(ApiError);
    serve(403, 'forbidden');
    await expect(getMe()).rejects.toMatchObject({ code: 'forbidden' });
    serve(401, 'from_a_proxy');
    await expect(getMe()).rejects.toBeInstanceOf(ApiError);
    expect(onRejected).not.toHaveBeenCalled();
  });
});
