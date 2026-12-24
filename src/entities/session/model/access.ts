import type { Role, Session } from './session-store';

/** A part of the app. The backend checks the same rules in every request. */
export type Area = 'buyer' | 'organizer' | 'operator';
export type Access = 'allowed' | 'needs-session' | 'wrong-role';

const ROLES: Record<Area, readonly Role[]> = {
  buyer: ['BUYER', 'ORGANIZER', 'OPERATOR'],
  organizer: ['ORGANIZER', 'OPERATOR'],
  operator: ['OPERATOR'],
};

export function canEnter(role: Role, area: Area): boolean {
  return ROLES[area].includes(role);
}

/** Decides which screen to show. It protects nothing: the backend does. */
export function checkAccess(session: Session | null, area: Area): Access {
  if (!session) return 'needs-session';
  return canEnter(session.user.role, area) ? 'allowed' : 'wrong-role';
}
