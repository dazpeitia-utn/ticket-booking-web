import { cn } from 'cn';
import { Link, NavLink, useNavigate } from 'react-router';

import { canEnter, logOut, useSession, type Area } from '@/entities/session';
import { env, routes } from '@/shared/config';
import { texts } from '@/shared/i18n';
import { Button } from '@/shared/ui';

const links: { to: string; label: string; area?: Area }[] = [
  { to: routes.events, label: texts.nav.events },
  { to: routes.tickets, label: texts.nav.tickets, area: 'buyer' },
  { to: routes.organizer, label: texts.nav.organizer, area: 'organizer' },
  { to: routes.operator, label: texts.nav.operator, area: 'operator' },
  { to: routes.deadLetters, label: texts.nav.deadLetters, area: 'operator' },
  { to: routes.paymentReviews, label: texts.nav.paymentReviews, area: 'operator' },
  ...(env.isLabEnabled ? [{ to: routes.lab, label: texts.nav.lab }] : []),
  { to: routes.about, label: texts.nav.about },
];

export function AppHeader() {
  const user = useSession()?.user;
  const navigate = useNavigate();
  const visibleLinks = links.filter(
    ({ area }) => area === undefined || (user && canEnter(user.role, area)),
  );

  return (
    <header className="border-b bg-card">
      <p className="bg-foreground px-4 py-1.5 text-center text-sm text-background">
        {texts.app.demoNotice}
      </p>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link to={routes.home} className="text-lg font-bold">
          {texts.app.name}
        </Link>
        <nav aria-label={texts.nav.label}>
          <ul className="flex flex-wrap gap-x-5">
            {visibleLinks.map(({ to, label }) => (
              <li key={to}>
                <NavLink
                  end
                  to={to}
                  className={({ isActive }) =>
                    cn(
                      'inline-block border-b-2 border-transparent py-1.5 hover:border-current',
                      isActive && 'border-primary font-semibold text-primary',
                    )
                  }
                >
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-3">
          {user ? (
            <>
              <p className="min-w-0 text-right leading-tight">
                <span className="block truncate font-semibold">
                  {user.email ?? texts.entry.guestName}
                </span>
                {user.role !== 'BUYER' && (
                  <span className="text-sm text-muted-foreground">{texts.roles[user.role]}</span>
                )}
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  logOut();
                  void navigate(routes.home);
                }}
              >
                {texts.nav.logOut}
              </Button>
            </>
          ) : (
            <Button asChild size="sm" variant="outline">
              <Link to={routes.logIn}>{texts.nav.logIn}</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
