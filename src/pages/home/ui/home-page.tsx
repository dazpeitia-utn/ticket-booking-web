import { Link } from 'react-router';

import { canEnter, useSession } from '@/entities/session';
import { GuestEntry } from '@/features/authenticate';
import { routes } from '@/shared/config';
import { texts } from '@/shared/i18n';
import { Button, PageTitle } from '@/shared/ui';

export function HomePage() {
  const session = useSession();
  return (
    <div className="flex flex-col gap-8 py-6">
      <PageTitle>{texts.home.title}</PageTitle>
      <div className="flex max-w-2xl flex-col items-start gap-3">
        <h1 className="text-4xl md:text-5xl">{texts.home.title}</h1>
        <p className="text-lg text-muted-foreground">{texts.home.intro}</p>
        <Button asChild size="lg" className="mt-2">
          <Link to={routes.events}>{texts.home.events}</Link>
        </Button>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <section className="flex flex-col gap-4 rounded-lg border bg-card p-6">
          <h2>{texts.home.buyersTitle}</h2>
          {session ? (
            <>
              <p>{texts.home.enteredAs(session.user.email ?? texts.entry.guestName)}</p>
              <Button asChild size="lg" variant="outline" className="self-start">
                <Link to={routes.tickets}>{texts.nav.tickets}</Link>
              </Button>
            </>
          ) : (
            <>
              <EntryLinks />
              <GuestEntry />
            </>
          )}
          <p className="text-sm text-muted-foreground">{texts.home.twoTabs}</p>
        </section>
        <section className="flex flex-col gap-4 rounded-lg border bg-card p-6">
          <h2>{texts.home.staffTitle}</h2>
          <p className="text-muted-foreground">{texts.home.staffDescription}</p>
          <ul className="flex flex-col gap-3">
            {(['organizer', 'operator'] as const).map((area) => (
              <li key={area}>
                {session && canEnter(session.user.role, area) ? (
                  <Link
                    to={routes[area]}
                    className="font-semibold text-primary underline underline-offset-4"
                  >
                    {texts.areas[area]}
                  </Link>
                ) : (
                  <span className="font-semibold">{texts.areas[area]}</span>
                )}
                : {texts.home[`${area}Description`]}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function EntryLinks() {
  return (
    <div className="flex flex-wrap gap-3">
      <Button asChild size="lg">
        <Link to={routes.signUp}>{texts.entry.signUp}</Link>
      </Button>
      <Button asChild size="lg" variant="outline">
        <Link to={routes.logIn}>{texts.entry.logIn}</Link>
      </Button>
    </div>
  );
}
