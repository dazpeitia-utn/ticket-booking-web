import { Link } from 'react-router';

import { useMyOrders } from '@/entities/order';
import { useSession, useUserId } from '@/entities/session';
import { routes } from '@/shared/config';
import { describeError, formatTime, texts } from '@/shared/i18n';
import { Button, PageMessage, PageTitle } from '@/shared/ui';

import { TicketCard } from './ticket-card';

export function TicketsPage() {
  const userId = useUserId();
  const session = useSession();
  const { data: orders, error, refetch } = useMyOrders(userId);

  if (!orders) {
    return error ? (
      <PageMessage title={texts.tickets.title} description={describeError(error)}>
        <Button onClick={() => void refetch()}>{texts.app.retry}</Button>
      </PageMessage>
    ) : (
      <p role="status" className="py-8">
        {texts.app.loading}
      </p>
    );
  }
  if (orders.length === 0) {
    return (
      <PageMessage
        title={texts.tickets.title}
        description={`${texts.tickets.empty} ${texts.tickets.queueNote}`}
      >
        <Button asChild>
          <Link to={routes.events}>{texts.tickets.emptyAction}</Link>
        </Button>
      </PageMessage>
    );
  }
  return (
    <div className="flex max-w-3xl flex-col gap-5 py-6">
      <PageTitle>{texts.tickets.title}</PageTitle>
      <h1>{texts.tickets.title}</h1>
      {session?.user.email === null && (
        <p>{texts.tickets.guestNote(formatTime(session.expiresAt))}</p>
      )}
      {error && (
        <p role="alert" className="font-semibold text-caution">
          {describeError(error)}
        </p>
      )}
      <ul className="flex flex-col gap-4">
        {orders.map((summary) => (
          <TicketCard key={summary.order.order_id} summary={summary} />
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">
        {texts.tickets.queueNote} {orders.length >= 100 && texts.tickets.limited}
      </p>
    </div>
  );
}
