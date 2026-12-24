import { useParams } from 'react-router';

import { useLiveOrder } from '@/entities/order';
import { getBuyerId, useSession } from '@/entities/session';
import { hasErrorCode } from '@/shared/api';
import { describeError, texts } from '@/shared/i18n';
import { Button, PageMessage } from '@/shared/ui';

import { OrderSummary } from './order-summary';

export function OrderPage() {
  const { orderId = '' } = useParams();
  const buyer = useSession((session) => session.buyer);
  const userId = getBuyerId(buyer);
  const { data: order, error, refetch, connection } = useLiveOrder(userId, orderId);

  if (order) return <OrderSummary userId={userId} order={order} connection={connection} />;
  // An address that is not a UUID gets `invalid_request`.
  if (hasErrorCode(error, 'order_not_found', 'invalid_request')) {
    return (
      <PageMessage
        title={texts.order.notFoundTitle}
        description={texts.order.notFound(texts.buyers[buyer])}
      />
    );
  }
  if (error) {
    return (
      <PageMessage title={texts.order.title} description={describeError(error)}>
        <Button onClick={() => void refetch()}>{texts.app.retry}</Button>
      </PageMessage>
    );
  }
  return (
    <p role="status" className="py-8">
      {texts.app.loading}
    </p>
  );
}
