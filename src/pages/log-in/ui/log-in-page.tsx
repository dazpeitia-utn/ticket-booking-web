import { useSessionStore } from '@/entities/session';
import { LogInForm } from '@/features/authenticate';
import { routes } from '@/shared/config';
import { texts } from '@/shared/i18n';

import { EntryPage } from './entry-page';

export function LogInPage() {
  const hasExpired = useSessionStore((state) => state.hasExpired);
  return (
    <EntryPage
      title={texts.entry.logInTitle}
      notice={hasExpired ? texts.entry.expired : undefined}
      other={{
        question: texts.entry.noAccount,
        label: texts.entry.signUp,
        to: routes.signUp,
      }}
    >
      <LogInForm />
    </EntryPage>
  );
}
