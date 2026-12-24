import { Link } from 'react-router';

import { isActive, isFinal, useMyOrders, type Order } from '@/entities/order';
import { routes } from '@/shared/config';
import { texts } from '@/shared/i18n';
import { Button } from '@/shared/ui';

/** What to do after a final status. */
export function NextStep({ userId, order }: { userId: string; order: Order }) {
  if (!isFinal(order.status)) return null;
  return (
    <div className="flex flex-wrap gap-3 px-6 pb-6">
      {order.status === 'CONFIRMED' ? (
        <Button asChild>
          <Link to={routes.tickets}>{texts.order.seeTickets}</Link>
        </Button>
      ) : order.reason === 'ACTIVE_ORDER_EXISTS' ? (
        <OtherOrderLink userId={userId} eventId={order.event_id} />
      ) : (
        <Button asChild>
          <Link to={routes.event(order.event_id)}>{texts.order.chooseAnother}</Link>
        </Button>
      )}
    </div>
  );
}

function OtherOrderLink({ userId, eventId }: { userId: string; eventId: string }) {
  const { data: orders } = useMyOrders(userId);
  const other = orders?.find(({ order }) => order.event_id === eventId && isActive(order.status));
  return (
    <Button asChild>
      <Link to={other ? routes.order(other.order.order_id) : routes.tickets}>
        {other ? texts.order.otherOrder : texts.order.seeTickets}
      </Link>
    </Button>
  );
}
