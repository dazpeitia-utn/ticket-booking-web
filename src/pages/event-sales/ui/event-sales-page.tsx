import { useParams } from 'react-router';

import { useEvent } from '@/entities/event';
import { countSeats, groupByRow, summarizeSales, useSeatMap } from '@/entities/seat';
import { hasErrorCode } from '@/shared/api';
import { describeError, formatDateTime, formatPrice, formatTime, texts } from '@/shared/i18n';
import { PageMessage, PageTitle, QueryState } from '@/shared/ui';

export function EventSalesPage() {
  const { eventId } = useParams();
  const { data: event } = useEvent(eventId);
  const {
    data: seats,
    error,
    refetch,
    dataUpdatedAt,
  } = useSeatMap(eventId, { refreshEveryMs: 5_000 });

  if (hasErrorCode(error, 'event_not_found', 'invalid_request')) {
    return <PageMessage title={texts.seats.notFoundTitle} description={texts.seats.notFound} />;
  }
  if (!seats || !event) {
    return (
      <QueryState
        title={texts.sales.title}
        error={error && describeError(error)}
        loadingLabel={texts.app.loading}
        retryLabel={texts.app.retry}
        onRetry={() => void refetch()}
      />
    );
  }

  const { count, total, soldCents, heldCents, totalCents } = summarizeSales(seats);
  const share = (amount: number) => `${(amount / total) * 100}%`;
  return (
    <div className="flex flex-col gap-6 py-6">
      <PageTitle>{event.name}</PageTitle>
      <div>
        <h1>{event.name}</h1>
        <p className="text-muted-foreground">{formatDateTime(event.starts_at)}</p>
      </div>
      {error && (
        <p role="alert" className="font-semibold text-caution">
          {texts.sales.stale(formatTime(new Date(dataUpdatedAt).toISOString()))}
        </p>
      )}
      <section className="flex flex-col gap-4 rounded-lg border bg-card p-6">
        <h2>{texts.sales.occupancy}</h2>
        <p className="text-3xl font-semibold tabular-nums">
          {texts.sales.soldOf(count.SOLD, total)}
        </p>
        <div aria-hidden className="flex h-4 overflow-hidden rounded-full bg-secondary">
          <div className="bg-primary" style={{ width: share(count.SOLD) }} />
          <div className="bg-caution" style={{ width: share(count.HELD) }} />
        </div>
        <p>{texts.seats.count(count.AVAILABLE, count.HELD, count.SOLD)}</p>
      </section>
      <section className="flex flex-col gap-4 rounded-lg border bg-card p-6">
        <h2>{texts.sales.revenue}</h2>
        <dl className="grid gap-4 sm:grid-cols-3">
          {[
            [texts.sales.sold, soldCents] as const,
            [texts.sales.held, heldCents] as const,
            [texts.sales.soldOut, totalCents] as const,
          ].map(([label, cents]) => (
            <div key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-2xl font-semibold tabular-nums">{formatPrice(cents)}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-muted-foreground">{texts.sales.revenueNote}</p>
      </section>
      <section className="flex flex-col gap-4 rounded-lg border bg-card p-6">
        <h2>{texts.sales.byRow}</h2>
        <table className="w-full text-right tabular-nums">
          <thead className="text-sm text-muted-foreground">
            <tr>
              <th scope="col" className="py-1.5 text-left font-medium">
                {texts.sales.row}
              </th>
              <th scope="col" className="font-medium">
                {texts.sales.available}
              </th>
              <th scope="col" className="font-medium">
                {texts.sales.heldSeats}
              </th>
              <th scope="col" className="font-medium">
                {texts.sales.soldSeats}
              </th>
            </tr>
          </thead>
          <tbody>
            {groupByRow(seats).map(({ row, seats: rowSeats }) => {
              const rowCount = countSeats(rowSeats);
              return (
                <tr key={row} className="border-t">
                  <th scope="row" className="py-1.5 text-left font-semibold">
                    {row}
                  </th>
                  <td>{rowCount.AVAILABLE}</td>
                  <td>{rowCount.HELD}</td>
                  <td>{rowCount.SOLD}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
