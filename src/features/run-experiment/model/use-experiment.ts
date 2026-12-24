import { useEffect, useRef, useState } from 'react';

import { planRequests } from './plan';
import { runExperiment, type RunState } from './run';

type StartOptions = Parameters<typeof planRequests>[0] & { payWinner: boolean };

export function useExperiment() {
  const [state, setState] = useState<RunState | null>(null);
  const lifetime = useRef<AbortController>(null);
  useEffect(() => () => lifetime.current?.abort(), []);

  function start({ payWinner, ...plan }: StartOptions) {
    lifetime.current?.abort();
    const controller = new AbortController();
    lifetime.current = controller;
    void runExperiment({
      experiment: plan.experiment,
      requests: planRequests(plan),
      payWinner,
      onChange: setState,
      signal: controller.signal,
    });
  }

  return { state, isRunning: state !== null && state.phase !== 'done', start };
}
