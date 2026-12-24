import { api, unwrap, userApi, type Schemas } from '@/shared/api';

import { useSessionStore } from '../model/session-store';

export type NewSession = Schemas['SessionResponse'];
export type Credentials = Schemas['LogInRequest'];

/** Always creates a buyer. Only the operators of the backend can give other roles. */
export function signUp(credentials: Credentials): Promise<NewSession> {
  return unwrap(api.POST('/v1/auth/signup', { body: credentials }));
}

export function logIn(credentials: Credentials): Promise<NewSession> {
  return unwrap(api.POST('/v1/auth/login', { body: credentials }));
}

/** A new buyer without an account. Only in the demo mode of the backend. */
export function createGuest(): Promise<NewSession> {
  return unwrap(api.POST('/v1/auth/guest'));
}

/**
 * Asks whether the saved token still works. If it does not, the client ends the session. Any other
 * failure changes nothing.
 */
export async function checkSession(): Promise<void> {
  if (!useSessionStore.getState().session) return;
  await unwrap(userApi.GET('/v1/auth/me')).catch(() => undefined);
}
