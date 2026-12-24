import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { GuestEntry, useReturnPath } from '@/features/authenticate';
import { texts } from '@/shared/i18n';
import { PageTitle } from '@/shared/ui';

type EntryPageProps = {
  title: string;
  notice?: string | undefined;
  /** The other way to enter with an account. */
  other: { question: string; label: string; to: string };
  children: ReactNode;
};

export function EntryPage({ title, notice, other, children }: EntryPageProps) {
  const from = useReturnPath();
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-6">
      <PageTitle>{title}</PageTitle>
      <h1>{title}</h1>
      {notice && (
        <p role="status" className="font-semibold">
          {notice}
        </p>
      )}
      <div className="flex flex-col gap-5 rounded-lg border bg-card p-6">
        {children}
        <p>
          {other.question}{' '}
          <Link
            to={other.to}
            state={{ from }}
            className="text-primary underline underline-offset-4"
          >
            {other.label}
          </Link>
        </p>
      </div>
      <section className="flex flex-col gap-3">
        <h2>{texts.entry.guestTitle}</h2>
        <GuestEntry />
      </section>
    </div>
  );
}
