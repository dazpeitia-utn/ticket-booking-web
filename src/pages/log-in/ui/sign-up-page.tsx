import { SignUpForm } from '@/features/authenticate';
import { routes } from '@/shared/config';
import { texts } from '@/shared/i18n';

import { EntryPage } from './entry-page';

export function SignUpPage() {
  return (
    <EntryPage
      title={texts.entry.signUp}
      other={{ question: texts.entry.hasAccount, label: texts.entry.logIn, to: routes.logIn }}
    >
      <SignUpForm />
    </EntryPage>
  );
}
