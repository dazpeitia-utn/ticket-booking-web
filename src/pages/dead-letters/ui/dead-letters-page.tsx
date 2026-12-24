import { cn } from 'cn';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';

import {
  DEAD_LETTER_STATUSES,
  MAX_DEAD_LETTERS,
  useDeadLetters,
  type DeadLetterStatus,
} from '@/entities/dead-letter';
import { useAdminKey } from '@/entities/session';
import { DeadLetterActions } from '@/features/resolve-dead-letter';
import { routes } from '@/shared/config';
import { describeError, texts } from '@/shared/i18n';
import { Notice, PageTitle, QueryState } from '@/shared/ui';

import { DeadLetterCard } from './dead-letter-card';

export function DeadLettersPage() {
  const adminKey = useAdminKey();
  const [params] = useSearchParams();
  const status =
    DEAD_LETTER_STATUSES.find((each) => each === params.get('status')) ?? ('PENDING' as const);
  const { data: deadLetters, error, refetch } = useDeadLetters(adminKey, status);
  const [notice, setNotice] = useState<{ id: string; text: string }>();

  return (
    <div className="flex max-w-3xl flex-col gap-5 py-6">
      <PageTitle>{texts.nav.deadLetters}</PageTitle>
      <h1>{texts.nav.deadLetters}</h1>
      <p className="text-muted-foreground">
        {texts.deadLetters.intro}{' '}
        <Link to={routes.paymentReviews} className="text-primary underline underline-offset-4">
          {texts.nav.paymentReviews}
        </Link>
      </p>
      <nav aria-label={texts.deadLetters.filter} className="flex flex-wrap gap-2">
        {DEAD_LETTER_STATUSES.map((each) => (
          <FilterLink key={each} status={each} isCurrent={each === status} />
        ))}
      </nav>
      {notice && <Notice key={notice.id}>{notice.text}</Notice>}
      {deadLetters ? (
        <>
          {error && (
            <p role="alert" className="font-semibold text-caution">
              {describeError(error)}
            </p>
          )}
          {deadLetters.length === 0 && <p role="status">{texts.deadLetters.empty[status]}</p>}
          <ul className="flex flex-col gap-4">
            {deadLetters.map((deadLetter) => (
              <DeadLetterCard key={deadLetter.id} deadLetter={deadLetter}>
                {deadLetter.status === 'PENDING' && (
                  <DeadLetterActions
                    adminKey={adminKey}
                    deadLetterId={deadLetter.id}
                    onResolved={(text) => setNotice({ id: deadLetter.id, text })}
                  />
                )}
              </DeadLetterCard>
            ))}
          </ul>
          {deadLetters.length >= MAX_DEAD_LETTERS && (
            <p className="text-sm text-muted-foreground">
              {texts.deadLetters.limited(MAX_DEAD_LETTERS)}
            </p>
          )}
        </>
      ) : (
        <QueryState
          title={texts.nav.deadLetters}
          error={error && describeError(error)}
          loadingLabel={texts.app.loading}
          retryLabel={texts.app.retry}
          onRetry={() => void refetch()}
        />
      )}
    </div>
  );
}

function FilterLink({ status, isCurrent }: { status: DeadLetterStatus; isCurrent: boolean }) {
  return (
    <Link
      to={{ search: `?status=${status}` }}
      replace
      aria-current={isCurrent ? 'page' : undefined}
      className={cn(
        'rounded-md border-2 px-4 py-1.5 font-semibold',
        isCurrent ? 'border-primary bg-primary text-primary-foreground' : 'bg-card',
      )}
    >
      {texts.deadLetters.statuses[status]}
    </Link>
  );
}
