import { expect, test } from 'vitest';

import { BUYERS, getBuyerId } from './buyers';
import { emptySession, forgetAdminKey, setAdminKey, useSession } from './session-store';

const SESSION = 'ticketing.session';

test('gives each buyer their own id and keeps it', () => {
  const ids = BUYERS.map(getBuyerId);
  expect(new Set(ids).size).toBe(BUYERS.length);
  expect(BUYERS.map(getBuyerId)).toEqual(ids);
});

test.each(['not json', '{}', '{"ana":"1","bruno":"2","carla":"3"}'])(
  'replaces damaged ids: %s',
  (stored) => {
    localStorage.setItem('ticketing.buyers', stored);
    expect(getBuyerId('ana')).toMatch(/^[0-9a-f-]{36}$/);
    expect(getBuyerId('ana')).toBe(getBuyerId('ana'));
  },
);

test('keeps the admin key in this tab only, until the user forgets it', () => {
  setAdminKey('secret');
  expect(sessionStorage.getItem(SESSION)).toContain('secret');
  expect(JSON.stringify(localStorage)).not.toContain('secret');
  forgetAdminKey();
  expect(sessionStorage.getItem(SESSION)).not.toContain('secret');
});

test('restores a saved session and ignores a damaged one', async () => {
  const session = { role: 'buyer', buyer: 'carla', adminKey: null };
  sessionStorage.setItem(SESSION, JSON.stringify({ state: session, version: 0 }));
  await useSession.persist.rehydrate();
  expect(useSession.getState()).toEqual(session);

  useSession.setState(emptySession);
  sessionStorage.setItem(SESSION, JSON.stringify({ state: { role: 'root' }, version: 0 }));
  await useSession.persist.rehydrate();
  expect(useSession.getState()).toEqual(emptySession);
});
