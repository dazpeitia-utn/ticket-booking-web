import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ComponentProps } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import { createEvent, eventKeys, type NewEvent, type TicketedEvent } from '@/entities/event';
import { isTemporary } from '@/shared/api';
import { describeError, texts } from '@/shared/i18n';
import { Button, Input, Label } from '@/shared/ui';

import { eventFormSchema, LIMITS, previewSeats, toNewEvent } from '../model/event-form';
import { SeatPreview } from './seat-preview';

type CreateEventFormProps = { adminKey: string; onCreated: (event: TicketedEvent) => void };

export function CreateEventForm({ adminKey, onCreated }: CreateEventFormProps) {
  const queryClient = useQueryClient();
  const { mutate, isPending, error } = useMutation({
    mutationFn: (event: NewEvent) => createEvent(adminKey, event),
    onSuccess: onCreated,
    // Also after an error: without an answer, the event may exist.
    onSettled: () => void queryClient.invalidateQueries({ queryKey: eventKeys.all }),
  });
  const { register, control, handleSubmit, formState } = useForm({
    resolver: zodResolver(eventFormSchema),
    defaultValues: { name: '', startsAt: '', rows: 5, seatsPerRow: 10, price: 10_000 },
  });
  const [rows, seatsPerRow, price] = useWatch({ control, name: ['rows', 'seatsPerRow', 'price'] });
  const { errors } = formState;
  const submit = handleSubmit((form) => mutate(toNewEvent(form)));

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <form
        noValidate
        className="flex flex-col gap-4 rounded-lg border bg-card p-6"
        onSubmit={(event) => void submit(event)}
      >
        <Field
          label={texts.createEvent.name}
          error={errors.name?.message}
          maxLength={LIMITS.name}
          autoComplete="off"
          {...register('name')}
        />
        <Field
          label={texts.createEvent.startsAt}
          help={texts.createEvent.startsAtHelp}
          error={errors.startsAt?.message}
          type="datetime-local"
          {...register('startsAt')}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label={texts.createEvent.rows}
            error={errors.rows?.message}
            type="number"
            min={1}
            max={LIMITS.rows}
            {...register('rows', { valueAsNumber: true })}
          />
          <Field
            label={texts.createEvent.seatsPerRow}
            error={errors.seatsPerRow?.message}
            type="number"
            min={1}
            max={LIMITS.seatsPerRow}
            {...register('seatsPerRow', { valueAsNumber: true })}
          />
        </div>
        <Field
          label={texts.createEvent.price}
          help={texts.createEvent.priceHelp}
          error={errors.price?.message}
          type="number"
          min={0}
          max={LIMITS.price}
          step="0.01"
          {...register('price', { valueAsNumber: true })}
        />
        {error && (
          <p role="alert" className="text-destructive">
            {describeError(error)} {isTemporary(error) && texts.createEvent.mayExist}
          </p>
        )}
        <Button type="submit" size="lg" className="self-start" disabled={isPending}>
          {isPending ? texts.createEvent.creating : texts.createEvent.submit}
        </Button>
      </form>
      <section className="flex flex-col gap-4 rounded-lg border bg-card p-6">
        <h3 className="font-semibold">{texts.createEvent.preview}</h3>
        <SeatPreview preview={previewSeats({ rows, seatsPerRow, price })} />
      </section>
    </div>
  );
}

type FieldProps = Omit<ComponentProps<typeof Input>, 'id'> & {
  name: string;
  label: string;
  help?: string;
  error: string | undefined;
};

function Field({ label, help, error, name, ...input }: FieldProps) {
  const id = `event-${name}`;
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
