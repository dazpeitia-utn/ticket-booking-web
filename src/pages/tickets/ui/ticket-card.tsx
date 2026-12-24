import { Link } from 'react-router';

import { OrderStatusBadge, type OrderSummary } from '@/entities/order';
import { routes } from '@/shared/config';
import { formatDateTime, formatPrice, texts } from '@/shared/i18n';

export function TicketCard({ summary }: { summary: OrderSummary }) {
  const { order } = summary;
  return (
    <li className="flex flex-col gap-3 rounded-lg border bg-card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2>{summary.event_name}</h2>
        <OrderStatusBadge status={order.status} />
      </div>
      <p>
        {texts.booking.seat(summary.seat_label)}, {formatPrice(summary.amount_cents)}
        <span className="block text-muted-foreground">
          {formatDateTime(summary.event_starts_at)}
        </span>
      </p>
      <Link
        to={routes.order(order.order_id)}
        aria-label={`${texts.tickets.open}: ${summary.event_name}, ${summary.seat_label}`}
        className="self-start font-semibold text-primary underline underline-offset-4"
      >
        {texts.tickets.open}
      </Link>
      <details className="border-t border-dashed pt-3 text-sm">
        <summary className="cursor-pointer">{texts.tickets.technical}</summary>
        <dl className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-[auto_1fr]">
          <dt className="text-muted-foreground">{texts.order.orderId}</dt>
          <dd className="break-all">{order.order_id}</dd>
          <dt className="text-muted-foreground">{texts.tickets.idempotencyKey}</dt>
          <dd className="break-all">{summary.idempotency_key}</dd>
          <dt className="text-muted-foreground">{texts.tickets.createdAt}</dt>
          <dd>{formatDateTime(summary.created_at)}</dd>
        </dl>
      </details>
    </li>
  );
}
