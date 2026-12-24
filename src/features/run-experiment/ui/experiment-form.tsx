import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';

import type { TicketedEvent } from '@/entities/event';
import { useSeatMap } from '@/entities/seat';
import { texts } from '@/shared/i18n';
import { Button, Input, Label } from '@/shared/ui';

import { COUNTS, seatsNeeded, type Experiment } from '../model/plan';
import type { useExperiment } from '../model/use-experiment';

type ExperimentFormProps = {
  experiment: Experiment;
  events: TicketedEvent[];
  isRunning: boolean;
  onStart: ReturnType<typeof useExperiment>['start'];
};

const selectClass = 'h-9 rounded-md border border-input bg-card px-2';

export function ExperimentForm({ experiment, events, isRunning, onStart }: ExperimentFormProps) {
  const { min, max, initial } = COUNTS[experiment];
  const invalidCount = texts.lab.countInvalid(min, max);
  const { register, control, handleSubmit, formState } = useForm({
    resolver: zodResolver(
      z.object({
        eventId: z.string(),
        seatId: z.string(),
        count: z
          .number(invalidCount)
          .int(invalidCount)
          .min(min, invalidCount)
          .max(max, invalidCount),
        payWinner: z.boolean(),
      }),
    ),
    defaultValues: {
      eventId: events[0]?.event_id ?? '',
      seatId: '',
      count: initial,
      payWinner: false,
    },
  });
  const [eventId, seatId] = useWatch({ control, name: ['eventId', 'seatId'] });
  const { data: seats } = useSeatMap(eventId, { refreshEveryMs: 2_500 });
  const available = seats?.filter(({ status }) => status === 'AVAILABLE') ?? [];
  // The chosen seat goes away after a run, or when someone takes it.
  const chosen = available.find((seat) => seat.seat_id === seatId) ?? available[0];
  const hasEnoughSeats = available.length >= seatsNeeded(experiment);
  const countError = formState.errors.count?.message;

  const submit = handleSubmit((values) => {
    if (!chosen) return;
    const others = available.filter((seat) => seat !== chosen);
    onStart({
      experiment,
      count: values.count,
      eventId: values.eventId,
      seatIds: [chosen, ...others].slice(0, seatsNeeded(experiment)).map((seat) => seat.seat_id),
      payWinner: values.payWinner,
    });
  });

  return (
    <form noValidate className="flex flex-col gap-4" onSubmit={(event) => void submit(event)}>
      <fieldset disabled={isRunning} className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="lab-event">{texts.lab.event}</Label>
          <select id="lab-event" className={selectClass} {...register('eventId')}>
            {events.map((event) => (
              <option key={event.event_id} value={event.event_id}>
                {event.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="lab-seat">{texts.lab.seat}</Label>
          <select
            id="lab-seat"
            className={selectClass}
            {...register('seatId')}
            value={chosen?.seat_id ?? ''}
          >
            {available.map((seat) => (
              <option key={seat.seat_id} value={seat.seat_id}>
                {seat.label}
              </option>
            ))}
          </select>
        </div>
        {min < max && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="lab-count">{texts.lab.kinds[experiment].count}</Label>
            <Input
              id="lab-count"
              type="number"
              min={min}
              max={max}
              className="bg-card"
              aria-invalid={countError !== undefined}
              aria-describedby="lab-count-help"
              {...register('count', { valueAsNumber: true })}
            />
            <p
              id="lab-count-help"
              className={countError ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}
            >
              {countError ?? texts.lab.countHelp(min, max)}
            </p>
          </div>
        )}
        <div className="flex items-start gap-2 sm:col-span-3">
          <input
            id="lab-pay"
            type="checkbox"
            className="mt-0.5 size-5 accent-primary"
            aria-describedby="lab-pay-help"
            {...register('payWinner')}
          />
          <div>
            <Label htmlFor="lab-pay">{texts.lab.pay}</Label>
            <p id="lab-pay-help" className="text-sm text-muted-foreground">
              {texts.lab.payHelp}
            </p>
          </div>
        </div>
      </fieldset>
      {seats && !hasEnoughSeats && !isRunning && (
        <p role="alert" className="text-destructive">
          {texts.lab.noSeats}
        </p>
      )}
      <Button
        type="submit"
        size="lg"
        className="self-start"
        disabled={isRunning || !hasEnoughSeats}
      >
        {isRunning ? texts.lab.running : texts.lab.run}
      </Button>
    </form>
  );
}
