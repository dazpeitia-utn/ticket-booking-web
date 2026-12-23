import { useSession, type Buyer, type Role } from '@/entities/session';
import { routes } from '@/shared/config';

export type Identity = { role: 'buyer'; buyer: Buyer } | { role: Exclude<Role, 'buyer'> };

const homes: Record<Role, string> = {
  buyer: routes.events,
  organizer: routes.organizer,
  operator: routes.operator,
};

export function homeOf(role: Role): string {
  return homes[role];
}

export function enterAs(identity: Identity) {
  useSession.setState(identity);
}
