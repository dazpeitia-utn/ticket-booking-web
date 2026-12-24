import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { setAdminKey } from '@/entities/session';
import { hasErrorCode } from '@/shared/api';
import { describeError, texts } from '@/shared/i18n';
import { Button, Input, Label, PageMessage } from '@/shared/ui';

import { verifyAdminKey } from '../api/verify-admin-key';

const formSchema = z.object({
  adminKey: z
    .string()
    .trim()
    .min(1, texts.access.keyRequired)
    // Browsers refuse to send other characters in a header.
    .regex(/^[\x20-\x7e]*$/, texts.access.keyInvalidCharacters),
});

export function AdminKeyForm() {
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: { adminKey: '' },
  });
  const error = formState.errors.adminKey?.message;

  const submit = handleSubmit(async ({ adminKey }) => {
    try {
      await verifyAdminKey(adminKey);
      setAdminKey(adminKey);
    } catch (cause) {
      const message = hasErrorCode(cause, 'unauthorized')
        ? texts.access.keyRejected
        : describeError(cause);
      setError('adminKey', { message }, { shouldFocus: true });
    }
  });

  return (
    <PageMessage title={texts.access.keyTitle} description={texts.access.keyDescription}>
      <form
        className="flex w-full flex-col gap-2"
        noValidate
        onSubmit={(event) => void submit(event)}
      >
        <Label htmlFor="admin-key">{texts.access.keyLabel}</Label>
        <div className="flex gap-3">
          <Input
            id="admin-key"
            type="password"
            autoComplete="off"
            aria-invalid={error !== undefined}
            aria-describedby="admin-key-error"
            {...register('adminKey')}
          />
          <Button type="submit" disabled={formState.isSubmitting}>
            {formState.isSubmitting ? texts.access.keyChecking : texts.access.keySubmit}
          </Button>
        </div>
        <p id="admin-key-error" role="alert" className="text-sm text-destructive">
          {error}
        </p>
      </form>
    </PageMessage>
  );
}
