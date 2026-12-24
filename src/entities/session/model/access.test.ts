import { expect, test } from 'vitest';

import { checkAccess } from './access';

test('stops another role, even with the key', () => {
  expect(checkAccess({ role: null, adminKey: null }, { role: 'buyer' })).toBe('wrong-role');
  expect(
    checkAccess({ role: 'organizer', adminKey: 'k' }, { role: 'operator', needsAdminKey: true }),
  ).toBe('wrong-role');
});

test('asks for the key only where it is needed', () => {
  const session = { role: 'operator', adminKey: null } as const;
  expect(checkAccess(session, { role: 'operator' })).toBe('allowed');
  expect(checkAccess(session, { role: 'operator', needsAdminKey: true })).toBe('needs-key');
  expect(
    checkAccess({ ...session, adminKey: 'k' }, { role: 'operator', needsAdminKey: true }),
  ).toBe('allowed');
});
