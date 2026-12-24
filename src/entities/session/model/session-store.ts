import { z } from 'zod';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { BUYERS } from './buyers';

const sessionSchema = z.object({
  role: z.enum(['buyer', 'organizer', 'operator']).nullable(),
  buyer: z.enum(BUYERS),
  adminKey: z.string().min(1).nullable(),
});

export type Session = z.infer<typeof sessionSchema>;
export type Role = NonNullable<Session['role']>;

export const emptySession: Session = { role: null, buyer: 'ana', adminKey: null };

/**
 * It lives in `sessionStorage`, so each tab has its own identity and two tabs can compete for a
 * seat. The admin key goes away when the tab closes.
 */
export const useSession = create<Session>()(
  persist(() => emptySession, {
    name: 'ticketing.session',
    storage: createJSONStorage(() => sessionStorage),
    merge: (stored, current) => {
      const parsed = sessionSchema.safeParse(stored);
      return parsed.success ? parsed.data : current;
    },
  }),
);

/** Empty only for a moment, when the user forgets the key and the form takes the place of the page. */
export function useAdminKey(): string {
  return useSession((session) => session.adminKey) ?? '';
}

export function setAdminKey(adminKey: string) {
  useSession.setState({ adminKey });
}

export function forgetAdminKey() {
  useSession.setState({ adminKey: null });
}
