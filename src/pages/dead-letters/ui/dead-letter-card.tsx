import type { ReactNode } from 'react';

import { formatPayload, type DeadLetter } from '@/entities/dead-letter';
import { formatDateTime, texts } from '@/shared/i18n';

type DeadLetterCardProps = { deadLetter: DeadLetter; children: ReactNode };

export function DeadLetterCard({ deadLetter, children }: DeadLetterCardProps) {
  const details = [
    [texts.deadLetters.partition, deadLetter.partition],
    [texts.deadLetters.offset, deadLetter.offset],
    [texts.deadLetters.retries, deadLetter.retry_count],
    [texts.deadLetters.createdAt, formatDateTime(deadLetter.created_at)],
    [texts.deadLetters.messageId, deadLetter.message_id ?? texts.deadLetters.noMessageId],
  ] as const;
  return (
    <li className="flex flex-col gap-4 rounded-lg border bg-card p-5">
      <div>
        <h2 className="break-all">{deadLetter.topic}</h2>
        <p className="break-words">
          <span className="font-semibold">{deadLetter.error_type}</span>: {deadLetter.error_message}
        </p>
      </div>
      <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
        {details.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="break-all">{value}</dd>
          </div>
        ))}
      </dl>
      <details className="border-t border-dashed pt-3 text-sm">
        <summary className="cursor-pointer">{texts.deadLetters.payload}</summary>
        {/* React writes it as text, so a message cannot add HTML to the page. */}
        <pre className="mt-2 max-h-80 overflow-y-auto rounded-md bg-secondary p-3 break-all whitespace-pre-wrap">
          {formatPayload(deadLetter.payload)}
        </pre>
      </details>
      {children}
    </li>
  );
}
