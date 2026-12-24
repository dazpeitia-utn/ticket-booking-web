import { OrderStatusBadge, type Order, type OrderConnection } from '@/entities/order';
import { formatTime, texts } from '@/shared/i18n';

import { ConnectionLabel } from './connection-label';

type OrderSummaryProps = { order: Order; connection: OrderConnection };

export function OrderSummary({ order, connection }: OrderSummaryProps) {
  return (
    <div className="flex max-w-2xl flex-col gap-6 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>{texts.order.title}</h1>
        <ConnectionLabel connection={connection} />
      </div>
      <div className="rounded-lg border bg-card">
        <div role="status" className="flex flex-col gap-3 p-6">
          <OrderStatusBadge status={order.status} className="text-2xl" />
          <p>{texts.order.status[order.status].description}</p>
          {order.reason && (
            <p>
              {texts.order.reason}: {texts.order.reasons[order.reason] ?? order.reason}
            </p>
          )}
        </div>
        <StatusDetail order={order} />
        <dl className="grid gap-x-6 gap-y-1 border-t border-dashed p-6 text-sm sm:grid-cols-[auto_1fr]">
          <dt className="text-muted-foreground">{texts.order.orderId}</dt>
          <dd className="break-all">{order.order_id}</dd>
          <dt className="text-muted-foreground">{texts.order.updatedAt}</dt>
          <dd>{formatTime(order.updated_at)}</dd>
        </dl>
      </div>
    </div>
  );
}

function StatusDetail({ order }: { order: Order }) {
  if (order.status === 'QUEUED') {
    return (
      <p className="px-6 pb-6 text-lg font-semibold">
        {order.queue_position == null
          ? texts.order.queueUnknown
          : texts.order.queuePosition(order.queue_position)}
      </p>
    );
  }
  if (order.status === 'PENDING_PAYMENT' && order.expires_at) {
    return (
      <div className="px-6 pb-6">
        <p className="text-lg font-semibold">
          {texts.order.heldUntil(formatTime(order.expires_at))}
        </p>
        <p className="text-muted-foreground">{texts.order.paymentComingSoon}</p>
      </div>
    );
  }
  return null;
}
