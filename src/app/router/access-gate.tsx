import { Navigate, Outlet } from 'react-router';

import { checkAccess, logOut, useSession, type Area } from '@/entities/session';
import { homeOf, useReturnPath } from '@/features/authenticate';
import { LogInPage } from '@/pages/log-in';
import { texts } from '@/shared/i18n';
import { Button, PageMessage } from '@/shared/ui';

/** Shows its routes, or what is missing to see them. The address stays the same. */
export function AccessGate({ area }: { area: Area }) {
  const access = checkAccess(useSession(), area);
  if (access === 'needs-session') return <LogInPage />;
  if (access === 'wrong-role') {
    return (
      <PageMessage
        title={texts.access.wrongRoleTitle}
        description={texts.access.wrongRole(texts.areas[area])}
      >
        <Button onClick={logOut}>{texts.access.useAnother}</Button>
      </PageMessage>
    );
  }
  return <Outlet />;
}

/** The pages to log in. With a session, they lead to where the user was going. */
export function EntryGate() {
  const session = useSession();
  const returnPath = useReturnPath();
  if (session) return <Navigate replace to={returnPath ?? homeOf(session.user.role)} />;
  return <Outlet />;
}
