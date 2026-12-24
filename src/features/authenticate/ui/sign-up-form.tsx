import { z } from 'zod';

import { signUp } from '@/entities/session';
import { hasErrorCode } from '@/shared/api';
import { texts } from '@/shared/i18n';

import { CredentialsForm } from './credentials-form';

const MIN = 10;
const MAX = 128;
const password = z
  .string()
  .min(MIN, texts.entry.passwordLength(MIN, MAX))
  .max(MAX, texts.entry.passwordLength(MIN, MAX));

export function SignUpForm() {
  return (
    <CredentialsForm
      password={password}
      passwordHelp={texts.entry.passwordHelp(MIN)}
      passwordAutoComplete="new-password"
      submitLabel={texts.entry.signUp}
      send={signUp}
      explain={(error) => {
        if (hasErrorCode(error, 'email_taken')) {
          return { field: 'email', message: texts.entry.emailTaken };
        }
        // The form already checked the password.
        return hasErrorCode(error, 'invalid_request')
          ? { field: 'email', message: texts.entry.emailInvalid }
          : undefined;
      }}
    />
  );
}
