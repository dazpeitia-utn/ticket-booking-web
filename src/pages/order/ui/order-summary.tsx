import { useEvent } from '@/entities/event';
import { OrderStatusBadge, type Order, type OrderConnection } from '@/entities/order';
import { useSeatMap } from '@/entities/seat';
import { PaymentPanel } from '@/features/pay-order';
import { formatDateTime, formatPrice, formatTime, texts } from '@/shared/i18n';
import { PageTitle } from '@/shared/ui';

import { ConnectionLabel } from './connection-label';
import { NextStep } from './next-step';
import { OrderHistory } from './order-history';

type OrderSummaryProps = { userId: string; order: Order; connection: OrderConnection };

export function OrderSummary({ userId, order, connection }: OrderSummaryProps) {
  const { data: event } = useEvent(order.event_id);
  const { data: seats } = useSeatMap(order.event_id);
  const seat = seats?.find(({ seat_id }) => seat_id === order.seat_id);
  const { label, description } = texts.order.status[order.status];

  return (
    <div className="flex max-w-2xl flex-col gap-6 py-6">
      {/* People often wait in another tab, where only the title is visible. */}
      <PageTitle>{label}</PageTitle>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>{texts.order.title}</h1>
        <ConnectionLabel connection={connection} />
      </div>
      <div className="rounded-lg border bg-card">
        <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-dashed p-6">
          <div>
            <h2>{event?.name ?? texts.app.loading}</h2>
            {event && <p className="text-muted-foreground">{formatDateTime(event.starts_at)}</p>}
          </div>
          {seat && (
            <p className="sm:text-right">
              <span className="block text-xl font-semibold">{texts.booking.seat(seat.label)}</span>
              {formatPrice(seat.price_cents)}
            </p>
          )}
        </div>
        <div role="status" className="flex flex-col gap-3 p-6">
          <OrderStatusBadge status={order.status} className="text-2xl" />
          <p>{description}</p>
          {order.reason && (
            <p>
              {texts.order.reason}: {texts.order.reasons[order.reason] ?? order.reason}
            </p>
          )}
        </div>
        {order.status === 'QUEUED' && (
          <p className="px-6 pb-6 text-lg font-semibold">
            {order.queue_position == null
              ? texts.order.queueUnknown
              : texts.order.queuePosition(order.queue_position)}
          </p>
        )}
        {order.status === 'PENDING_PAYMENT' && order.expires_at && (
          <PaymentPanel
            userId={userId}
            orderId={order.order_id}
            expiresAt={order.expires_at}
            priceCents={seat?.price_cents}
          />
        )}
        <NextStep userId={userId} order={order} />
        <dl className="grid gap-x-6 gap-y-1 border-t border-dashed p-6 text-sm sm:grid-cols-[auto_1fr]">
          <dt className="text-muted-foreground">{texts.order.orderId}</dt>
          <dd className="break-all">{order.order_id}</dd>
          <dt className="text-muted-foreground">{texts.order.updatedAt}</dt>
          <dd>{formatTime(order.updated_at)}</dd>
        </dl>
      </div>
      <OrderHistory key={order.order_id} order={order} />
    </div>
  );
}
