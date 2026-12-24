import { cn } from 'cn';
import { Link, NavLink } from 'react-router';

import { forgetAdminKey, useSession, type Role } from '@/entities/session';
import { env, routes } from '@/shared/config';
import { texts } from '@/shared/i18n';
import { Button } from '@/shared/ui';

const links: Record<Role, { to: string; label: string }[]> = {
  buyer: [
    { to: routes.events, label: texts.nav.events },
    { to: routes.tickets, label: texts.nav.tickets },
  ],
  organizer: [{ to: routes.organizer, label: texts.nav.organizer }],
  operator: [
    { to: routes.operator, label: texts.nav.operator },
    { to: routes.deadLetters, label: texts.nav.deadLetters },
    { to: routes.paymentReviews, label: texts.nav.paymentReviews },
  ],
};

export function AppHeader() {
  const { role, buyer, adminKey } = useSession();
  const visibleLinks = [
    ...(role ? links[role] : []),
    ...(env.isLabEnabled ? [{ to: routes.lab, label: texts.nav.lab }] : []),
    { to: routes.about, label: texts.nav.about },
  ];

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
        {role && (
          <div className="ml-auto flex items-center gap-3">
            <span className="font-semibold">
              {role === 'buyer' ? texts.buyers[buyer] : texts.roles[role]}
            </span>
            {adminKey && (
              <Button size="sm" variant="outline" onClick={forgetAdminKey}>
                {texts.access.forgetKey}
              </Button>
            )}
            <Button asChild size="sm" variant="outline">
              <Link to={routes.home}>{texts.nav.changeRole}</Link>
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
