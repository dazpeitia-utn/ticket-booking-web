import type { Role, Session } from './session-store';

export type AccessRule = { role: Role; needsAdminKey?: boolean };
export type Access = 'allowed' | 'wrong-role' | 'needs-key';

/** Guides the demo only. The backend trusts the user id, so this is not a security control. */
export function checkAccess(
  session: Pick<Session, 'role' | 'adminKey'>,
  { role, needsAdminKey = false }: AccessRule,
): Access {
  if (session.role !== role) return 'wrong-role';
  if (needsAdminKey && !session.adminKey) return 'needs-key';
  return 'allowed';
}
