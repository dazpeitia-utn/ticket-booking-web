import { cn } from 'cn';
import { CircleCheck, CircleHelp, CircleX, ExternalLink } from 'lucide-react';
import { Link } from 'react-router';

import { env, routes } from '@/shared/config';
import { formatTime, texts } from '@/shared/i18n';
import { PageTitle } from '@/shared/ui';

import { useReadiness } from '../api/use-readiness';

const SERVICES = ['postgres', 'redis', 'kafka'];

const looks = {
  up: { icon: CircleCheck, label: texts.operator.up, className: 'text-positive' },
  down: { icon: CircleX, label: texts.operator.down, className: 'text-destructive' },
  unknown: { icon: CircleHelp, label: texts.operator.unknown, className: 'text-caution' },
};

export function OperatorPage() {
  const { data, error, isPending, dataUpdatedAt } = useReadiness();
  // An old answer says nothing about now.
  const services = error ? undefined : data?.services;
  const names = [...new Set([...SERVICES, ...Object.keys(services ?? {})])];
  const summary = error
    ? texts.operator.unreachable
    : data?.ready
      ? texts.operator.ready
      : texts.operator.notReady;

  return (
    <div className="flex flex-col gap-6 py-6">
      <PageTitle>{texts.nav.operator}</PageTitle>
      <h1>{texts.nav.operator}</h1>
      <p role="status" className="text-lg font-semibold">
        {isPending ? texts.app.loading : summary}
      </p>
      <ul className="grid gap-4 sm:grid-cols-3">
        {names.map((name) => {
          const isUp = services?.[name];
          const {
            icon: Icon,
            label,
            className,
          } = looks[isUp === undefined ? 'unknown' : isUp ? 'up' : 'down'];
          return (
            <li key={name} className="rounded-lg border bg-card p-5">
              <h2>{texts.operator.services[name] ?? name}</h2>
              <p className={cn('flex items-center gap-2 font-semibold', className)}>
                <Icon aria-hidden className="size-5" />
                {label}
              </p>
            </li>
          );
        })}
      </ul>
      {dataUpdatedAt > 0 && (
        <p className="text-sm text-muted-foreground">
          {texts.operator.checkedAt(formatTime(new Date(dataUpdatedAt).toISOString()))}
        </p>
      )}
      <h2>{texts.operator.workTitle}</h2>
      <ul className="flex flex-col gap-3">
        <LinkItem description={texts.operator.deadLetters}>
          <Link to={routes.deadLetters} className={linkClass}>
            {texts.nav.deadLetters}
          </Link>
        </LinkItem>
        <LinkItem description={texts.operator.reviews}>
          <Link to={routes.paymentReviews} className={linkClass}>
            {texts.nav.paymentReviews}
          </Link>
        </LinkItem>
      </ul>
      <h2>{texts.operator.toolsTitle}</h2>
      <ul className="flex flex-col gap-3">
        {[
          { href: env.prometheusUrl, name: 'Prometheus', description: texts.operator.prometheus },
          { href: env.kafkaUiUrl, name: 'Kafka UI', description: texts.operator.kafkaUi },
          { href: `${env.apiUrl}/docs`, name: 'Swagger UI', description: texts.operator.swagger },
        ].map(({ href, name, description }) => (
          <LinkItem key={name} description={description}>
            <a href={href} target="_blank" rel="noreferrer" className={linkClass}>
              {name}
              <ExternalLink aria-hidden className="size-4" />
              <span className="sr-only">{texts.operator.newTab}</span>
            </a>
          </LinkItem>
        ))}
      </ul>
    </div>
  );
}

const linkClass =
  'inline-flex items-center gap-1.5 font-semibold text-primary underline underline-offset-4';

function LinkItem({ children, description }: { children: React.ReactNode; description: string }) {
  return (
    <li>
      {children}
      <span className="block text-muted-foreground">{description}</span>
    </li>
  );
}
