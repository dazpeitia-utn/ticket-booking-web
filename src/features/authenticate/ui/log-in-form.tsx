import { z } from 'zod';

import { logIn } from '@/entities/session';
import { hasErrorCode } from '@/shared/api';
import { texts } from '@/shared/i18n';

import { CredentialsForm } from './credentials-form';

const password = z.string().min(1, texts.entry.passwordRequired);

export function LogInForm() {
  return (
    <CredentialsForm
      password={password}
      passwordAutoComplete="current-password"
      submitLabel={texts.entry.logIn}
      send={logIn}
      explain={(error) =>
        // The backend does not say which one is wrong, and neither does the app.
        hasErrorCode(error, 'invalid_credentials', 'invalid_request')
          ? { field: 'password', message: texts.entry.invalidCredentials }
          : undefined
      }
    />
  );
}
