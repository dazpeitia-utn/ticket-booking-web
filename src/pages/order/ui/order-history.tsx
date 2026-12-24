import { useState } from 'react';

import type { Order } from '@/entities/order';
import { formatTime, texts } from '@/shared/i18n';

/** The backend does not keep a history, so this only shows what this tab received. */
export function OrderHistory({ order }: { order: Order }) {
  const [changes, setChanges] = useState([order]);
  if (changes.at(-1)?.version !== order.version) setChanges([...changes, order]);

  return (
    <section className="flex flex-col gap-2 text-sm">
      <h2 className="text-base">{texts.order.history}</h2>
      <ol className="flex flex-col gap-1">
        {changes.map(({ version, status, updated_at }) => (
          <li key={version} className="flex gap-4">
            <time dateTime={updated_at} className="text-muted-foreground tabular-nums">
              {formatTime(updated_at)}
            </time>
            {texts.order.status[status].label}
          </li>
        ))}
      </ol>
    </section>
  );
}
