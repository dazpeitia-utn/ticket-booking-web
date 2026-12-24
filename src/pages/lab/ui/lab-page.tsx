import { useState } from 'react';

import { useEvents } from '@/entities/event';
import {
  ExperimentForm,
  ExperimentReport,
  EXPERIMENTS,
  useExperiment,
  type Experiment,
} from '@/features/run-experiment';
import { describeError, texts } from '@/shared/i18n';
import { Button, PageMessage, PageTitle } from '@/shared/ui';

export function LabPage() {
  const { data: events, error, refetch } = useEvents();
  const [experiment, setExperiment] = useState<Experiment>('one-seat');
  const { state, isRunning, start } = useExperiment();
  // The report belongs to the experiment that ran, not to the one selected now.
  const [reported, setReported] = useState<Experiment>();

  if (!events) {
    return error ? (
      <PageMessage title={texts.lab.title} description={describeError(error)}>
        <Button onClick={() => void refetch()}>{texts.app.retry}</Button>
      </PageMessage>
    ) : (
      <p role="status" className="py-8">
        {texts.app.loading}
      </p>
    );
  }
  if (events.length === 0) {
    return <PageMessage title={texts.lab.title} description={texts.lab.noEvents} />;
  }

  return (
    <div className="flex flex-col gap-6 py-6">
      <PageTitle>{texts.lab.title}</PageTitle>
      <h1>{texts.lab.title}</h1>
      <p className="max-w-3xl text-muted-foreground">
        {texts.lab.intro} {texts.lab.guestsNote}
      </p>
      <fieldset disabled={isRunning} className="flex flex-col gap-3">
        <legend className="mb-3 text-xl font-semibold">{texts.lab.experiments}</legend>
        <div className="grid gap-3 md:grid-cols-3">
          {EXPERIMENTS.map((kind) => (
            <label
              key={kind}
              className="grid cursor-pointer grid-cols-[auto_1fr] content-start gap-x-3 rounded-lg border-2 bg-card p-4 has-checked:border-primary has-disabled:cursor-default"
            >
              <input
                type="radio"
                name="experiment"
                className="mt-1 size-4 shrink-0 accent-primary"
                checked={experiment === kind}
                onChange={() => setExperiment(kind)}
              />
              <span className="font-semibold">{texts.lab.kinds[kind].title}</span>
              <span className="col-start-2 text-sm text-muted-foreground">
                {texts.lab.kinds[kind].expected}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <ExperimentForm
        key={experiment}
        experiment={experiment}
        events={events}
        isRunning={isRunning}
        onStart={(options) => {
          setReported(experiment);
          start(options);
        }}
      />
      {state && reported && (
        <div className="flex max-w-3xl flex-col gap-3">
          <h2>{texts.lab.kinds[reported].title}</h2>
          <ExperimentReport state={state} />
        </div>
      )}
    </div>
  );
}
