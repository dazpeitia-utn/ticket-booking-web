import { useLocation } from 'react-router';
import { z } from 'zod';

import type { Role } from '@/entities/session';
import { routes } from '@/shared/config';

const homes: Record<Role, string> = {
  BUYER: routes.events,
  ORGANIZER: routes.organizer,
  OPERATOR: routes.operator,
};

export function homeOf(role: Role): string {
  return homes[role];
}

const stateSchema = z.object({ from: z.string() });
const ENTRY_PATHS: string[] = [routes.logIn, routes.signUp];

/**
 * Where to go after logging in. It travels in the state of the history and not in the address, so a
 * link from outside cannot choose it.
 */
export function useReturnPath(): string | undefined {
  const location = useLocation();
  const { pathname, search } = location;
  // A page that needs a session shows the form in its own address.
  if (!ENTRY_PATHS.includes(pathname)) return `${pathname}${search}`;
  return stateSchema.safeParse(location.state).data?.from;
}
