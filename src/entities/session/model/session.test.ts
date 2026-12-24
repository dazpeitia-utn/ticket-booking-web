import { http, HttpResponse } from 'msw';
import { expect, test } from 'vitest';

import { makeSession } from '@tests/fixtures';
import { answerWithError, API, server } from '@tests/server';

import { checkSession } from '../api/session-api';
import { loggedOut, logOut, startSession, useSessionStore } from './session-store';

const STORAGE_KEY = 'ticketing.session';
const session = () => useSessionStore.getState().session;

test('keeps the token in this tab only, until the user leaves', () => {
  startSession(makeSession());
  expect(session()).toEqual({
    accessToken: 'token-of-user-ana',
    expiresAt: '2026-12-23T22:00:00Z',
    user: { id: 'user-ana', email: 'ana@example.com', role: 'BUYER' },
  });
  expect(sessionStorage.getItem(STORAGE_KEY)).toContain('token-of-user-ana');
  expect(JSON.stringify(localStorage)).not.toContain('token-of-user-ana');
  logOut();
  expect(session()).toBeNull();
  expect(sessionStorage.getItem(STORAGE_KEY)).not.toContain('token-of-user-ana');
});

test('restores a saved session, and ignores a damaged or old one', async () => {
  startSession(makeSession({ role: 'OPERATOR' }));
  const saved = sessionStorage.getItem(STORAGE_KEY) ?? '';
  const expected = session();
  useSessionStore.setState(loggedOut);
  sessionStorage.setItem(STORAGE_KEY, saved);
  await useSessionStore.persist.rehydrate();
  expect(session()).toEqual(expected);

  for (const damaged of [
    saved.replace('OPERATOR', 'ROOT'),
    '{"state":{"role":"operator","buyer":"ana","adminKey":"k"},"version":0}',
  ]) {
    useSessionStore.setState(loggedOut);
    sessionStorage.setItem(STORAGE_KEY, damaged);
    await useSessionStore.persist.rehydrate();
    expect(session()).toBeNull();
  }
});

test('checks a saved token, and only the backend can end the session', async () => {
  let requests = 0;
  const serve = (answer: () => Response) =>
    server.use(
      http.get(`${API}/v1/auth/me`, () => {
        requests += 1;
        return answer();
      }),
    );
  await checkSession(); // Nothing to check.
  expect(requests).toBe(0);

  startSession(makeSession());
  serve(() => HttpResponse.error());
  await checkSession();
  serve(() => answerWithError(503, 'service_unavailable'));
  await checkSession();
  expect(session()).not.toBeNull();
  expect(useSessionStore.getState().hasExpired).toBe(false);

  serve(() => answerWithError(401, 'unauthorized'));
  await checkSession();
  expect(requests).toBe(3);
  expect(useSessionStore.getState()).toEqual({ session: null, hasExpired: true });
});
