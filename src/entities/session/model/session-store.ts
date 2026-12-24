import { z } from 'zod';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { setCredentials, type Schemas } from '@/shared/api';

const sessionSchema = z.object({
  accessToken: z.string().min(1),
  expiresAt: z.string(),
  user: z.object({
    id: z.string(),
    /** Guests have none. */
    email: z.string().nullable(),
    role: z.enum(['BUYER', 'ORGANIZER', 'OPERATOR']),
  }),
});

export type Session = z.infer<typeof sessionSchema>;
export type Role = Schemas['UserRole'];

type SessionState = {
  session: Session | null;
  /** The backend ended the last session, so the user should know why they have to log in. */
  hasExpired: boolean;
};

export const loggedOut: SessionState = { session: null, hasExpired: false };

/**
 * It lives in `sessionStorage`, so the token goes away with the tab, and two tabs can compete for a
 * seat as different users.
 */
export const useSessionStore = create<SessionState>()(
  persist(() => loggedOut, {
    name: 'ticketing.session',
    storage: createJSONStorage(() => sessionStorage),
    partialize: ({ session }) => ({ session }),
    merge: (stored, current) => {
      const parsed = z.object({ session: sessionSchema }).safeParse(stored);
      return parsed.success ? { ...current, session: parsed.data.session } : current;
    },
  }),
);

export function useSession(): Session | null {
  return useSessionStore(({ session }) => session);
}

/** For pages that need a session. It is empty only while a page that lost its session goes away. */
export function useUserId(): string {
  return useSession()?.user.id ?? '';
}

export function startSession({ access_token, expires_at, user }: Schemas['SessionResponse']) {
  useSessionStore.setState({
    session: {
      accessToken: access_token,
      expiresAt: expires_at,
      user: { id: user.user_id, email: user.email, role: user.role },
    },
    hasExpired: false,
  });
}

/** The backend keeps no sessions, so forgetting the token is enough. */
export function logOut() {
  useSessionStore.setState(loggedOut);
}

setCredentials({
  getToken: () => useSessionStore.getState().session?.accessToken ?? null,
  onRejected: () => useSessionStore.setState({ session: null, hasExpired: true }),
});
