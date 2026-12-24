import { cn } from 'cn';
import { CircleCheck, CircleHelp, CircleX, type LucideIcon } from 'lucide-react';

import type { Order } from '@/entities/order';
import { hasErrorCode } from '@/shared/api';
import { describeError, formatCountdown, texts } from '@/shared/i18n';
import { useCountdown } from '@/shared/lib';

import { tally, type Attempted, type Verdict } from '../model/judge';
import type { RunState } from '../model/run';

const verdictLooks: Record<Verdict['result'], { icon: LucideIcon; className: string }> = {
  passed: { icon: CircleCheck, className: 'text-positive' },
  failed: { icon: CircleX, className: 'text-destructive' },
  inconclusive: { icon: CircleHelp, className: 'text-caution' },
};

const seatStatuses = {
  AVAILABLE: texts.seats.available,
  HELD: texts.seats.held,
  SOLD: texts.seats.sold,
};

export function ExperimentReport({ state }: { state: RunState }) {
  const { phase, total, attempts, orders, seats, verdict, failure } = state;
  if (failure !== null) {
    return (
      <section role="alert" className="rounded-lg border bg-card p-6">
        <p className="text-xl font-semibold">{texts.lab.failed}</p>
        <p>
          {hasErrorCode(failure, 'demo_mode_disabled')
            ? texts.lab.guestsClosed
            : describeError(failure)}
        </p>
      </section>
    );
  }
  if (phase === 'entering') return <Entering state={state} />;
  return (
    <section className="flex flex-col gap-6 rounded-lg border bg-card p-6">
      <div role="status">
        {verdict ? (
          <VerdictMessage verdict={verdict} />
        ) : (
          <p className="font-semibold">
            {phase === 'sending'
              ? texts.lab.phases.sending(attempts.length, total)
              : phase !== 'done' && texts.lab.phases[phase]}
          </p>
        )}
      </div>
      <Tally title={texts.lab.responses} labels={attempts.map(describeAttempt)} total={total} />
      {orders.length > 0 && (
        <div className="flex flex-col gap-3">
          <Tally
            title={texts.lab.outcomes}
            labels={orders.map(describeOrder)}
            total={orders.length}
          />
          <p className="text-sm">{texts.lab.distinctOrders(orders.length)}</p>
        </div>
      )}
      {phase === 'done' && (
        <ul className="border-t border-dashed pt-4 text-sm">
          {seats.map(({ seat_id, label, status }) => (
            <li key={seat_id}>{texts.lab.seatStatus(label, seatStatuses[status])}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Entering({ state: { people, guests } }: { state: RunState }) {
  const secondsLeft = useCountdown(guests.retryAt ?? 0);
  return (
    <section className="rounded-lg border bg-card p-6">
      <p role="status" className="font-semibold">
        {texts.lab.phases.entering(guests.ready, people)}
      </p>
      {secondsLeft > 0 && <p>{texts.lab.phases.guestLimit(formatCountdown(secondsLeft))}</p>}
    </section>
  );
}

function VerdictMessage({ verdict: { result, finding } }: { verdict: Verdict }) {
  const { icon: Icon, className } = verdictLooks[result];
  return (
    <>
      <p className={cn('flex items-center gap-2 text-2xl font-semibold', className)}>
        <Icon aria-hidden className="size-7 shrink-0" />
        {texts.lab.verdicts[result]}
      </p>
      <p>{texts.lab.explanations[finding]}</p>
    </>
  );
}

function Tally({ title, labels, total }: { title: string; labels: string[]; total: number }) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="font-semibold">{title}</h3>
      <dl className="flex flex-col gap-2 text-sm">
        {tally(labels).map(([label, count]) => (
          <div key={label} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
            <dt>{label}</dt>
            <dd className="font-semibold tabular-nums">{count}</dd>
            <div aria-hidden className="col-span-2 h-2 rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${(count / total) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </dl>
    </div>
  );
}

function describeAttempt(attempt: Attempted): string {
  if (attempt.accepted) return texts.lab.accepted;
  if (attempt.code === null) return texts.lab.noAnswer;
  return texts.lab.codes[attempt.code] ?? attempt.code;
}

function describeOrder({ status, reason }: Order): string {
  const { label } = texts.order.status[status];
  return reason ? `${label}: ${texts.order.reasons[reason] ?? reason}` : label;
}
