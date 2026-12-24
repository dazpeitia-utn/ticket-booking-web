import { zodResolver } from '@hookform/resolvers/zod';
import type { ComponentProps } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import type { Credentials, NewSession } from '@/entities/session';
import { describeError, texts } from '@/shared/i18n';
import { Button, Input, Label } from '@/shared/ui';

import { useEntry } from '../model/use-entry';
import { WaitMessage } from './wait-message';

type Failure = { field: 'email' | 'password'; message: string };

type CredentialsFormProps = {
  /** Rules for the password. They differ between a new one and an existing one. */
  password: z.ZodString;
  passwordHelp?: string;
  passwordAutoComplete: 'current-password' | 'new-password';
  submitLabel: string;
  send: (credentials: Credentials) => Promise<NewSession>;
  /** Tells which field to fix. Undefined for errors that do not depend on them. */
  explain: (error: unknown) => Failure | undefined;
};

export function CredentialsForm({
  password,
  passwordHelp,
  passwordAutoComplete,
  submitLabel,
  send,
  explain,
}: CredentialsFormProps) {
  const { enter, secondsLeft, isPending, isBlocked } = useEntry();
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(
      z.object({ email: z.string().trim().pipe(z.email(texts.entry.emailInvalid)), password }),
    ),
    defaultValues: { email: '', password: '' },
  });
  const { errors } = formState;

  const submit = handleSubmit(async (credentials) => {
    const error = await enter(() => send(credentials));
    if (error === undefined) return;
    const failure = explain(error);
    if (failure) setError(failure.field, { message: failure.message }, { shouldFocus: true });
    else setError('root', { message: describeError(error) });
  });

  return (
    <form
      noValidate
      className="flex w-full flex-col gap-4"
      onSubmit={(event) => void submit(event)}
    >
      <Field
        label={texts.entry.email}
        error={errors.email?.message}
        type="email"
        autoComplete="username"
        {...register('email')}
      />
      <Field
        label={texts.entry.password}
        help={passwordHelp}
        error={errors.password?.message}
        type="password"
        autoComplete={passwordAutoComplete}
        {...register('password')}
      />
      {errors.root && (
        <p role="alert" className="text-sm text-destructive">
          {errors.root.message}
        </p>
      )}
      <WaitMessage secondsLeft={secondsLeft} />
      <Button type="submit" size="lg" className="self-start" disabled={isBlocked}>
        {isPending ? texts.entry.sending : submitLabel}
      </Button>
    </form>
  );
}

type FieldProps = Omit<ComponentProps<typeof Input>, 'id'> & {
  name: string;
  label: string;
  help?: string | undefined;
  error: string | undefined;
};

function Field({ label, help, error, name, ...input }: FieldProps) {
  const id = `entry-${name}`;
  const message = error ?? help;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={name}
        aria-invalid={error !== undefined}
        aria-describedby={message ? `${id}-help` : undefined}
        {...input}
      />
      {message && (
        <p
          id={`${id}-help`}
          className={error ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}
        >
          {message}
        </p>
      )}
    </div>
  );
}
