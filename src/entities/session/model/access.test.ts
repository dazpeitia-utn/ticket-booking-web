import { expect, test } from 'vitest';

import { makeSession } from '@tests/fixtures';

import { canEnter, checkAccess, type Area } from './access';
import { startSession, useSessionStore, type Role } from './session-store';

test.each<[Role, Area[]]>([
  ['BUYER', ['buyer']],
  ['ORGANIZER', ['buyer', 'organizer']],
  ['OPERATOR', ['buyer', 'organizer', 'operator']],
])('%s can enter %s', (role, allowed) => {
  const areas: Area[] = ['buyer', 'organizer', 'operator'];
  expect(areas.filter((area) => canEnter(role, area))).toEqual(allowed);
});

test('tells a missing session from a role that is not enough', () => {
  expect(checkAccess(null, 'buyer')).toBe('needs-session');
  startSession(makeSession());
  const { session } = useSessionStore.getState();
  expect(checkAccess(session, 'buyer')).toBe('allowed');
  expect(checkAccess(session, 'operator')).toBe('wrong-role');
});
