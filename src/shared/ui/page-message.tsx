import type { ReactNode } from 'react';

import { PageTitle } from './page-title';

type PageMessageProps = { title: string; description: string; children?: ReactNode };

/** A whole-page state, such as an error or a missing page. */
export function PageMessage({ title, description, children }: PageMessageProps) {
  return (
    <section className="flex max-w-xl flex-col items-start gap-4 py-8">
      <PageTitle>{title}</PageTitle>
      <h1>{title}</h1>
      <p className="text-muted-foreground">{description}</p>
      {children}
    </section>
  );
}
