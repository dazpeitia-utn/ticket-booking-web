import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router';

import { useEvent } from '@/entities/event';
import { isActive, useMyOrders } from '@/entities/order';
import { countSeats, SeatLegend, SeatMap, useSeatMap, type Seat } from '@/entities/seat';
import { useSession } from '@/entities/session';
import { BookingPanel, LogInToBook } from '@/features/book-seat';
import { hasErrorCode } from '@/shared/api';
import { routes } from '@/shared/config';
import { describeError, formatDateTime, formatTime, texts } from '@/shared/i18n';
import { Button, PageMessage, PageTitle } from '@/shared/ui';

import { SeatChanges } from './seat-changes';

const REFRESH_MS = 2_500;

export function EventSeatsPage() {
  const { eventId = '' } = useParams();
  const userId = useSession()?.user.id;
  const [selectedSeatId, setSelectedSeatId] = useState<string>();
  // Stable, because every seat receives it.
  const selectSeat = useCallback((seat: Seat) => setSelectedSeatId(seat.seat_id), []);
  const { data: event } = useEvent(eventId);
  const { data: orders } = useMyOrders(userId);
  const {
    data: seats,
    error,
    refetch,
    dataUpdatedAt,
  } = useSeatMap(eventId, { refreshEveryMs: REFRESH_MS });

  if (!seats) {
    if (hasErrorCode(error, 'event_not_found', 'invalid_request')) {
      return (
        <PageMessage title={texts.seats.notFoundTitle} description={texts.seats.notFound}>
          <Button asChild>
            <Link to={routes.events}>{texts.tickets.emptyAction}</Link>
          </Button>
        </PageMessage>
      );
    }
    return error ? (
      <PageMessage title={texts.seats.title} description={describeError(error)}>
        <Button onClick={() => void refetch()}>{texts.app.retry}</Button>
      </PageMessage>
    ) : (
      <p role="status" className="py-8">
        {texts.app.loading}
      </p>
    );
  }

  const activeOrder = orders?.find(
    ({ order }) => order.event_id === eventId && isActive(order.status),
  )?.order;
  const count = countSeats(seats);

  return (
    <div className="flex flex-col gap-5 py-6">
      <PageTitle>{event?.name ?? texts.seats.title}</PageTitle>
      <div>
        <h1>{event?.name ?? texts.seats.title}</h1>
        {event && <p className="text-muted-foreground">{formatDateTime(event.starts_at)}</p>}
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <SeatLegend />
          <p className="text-sm">{texts.seats.count(count.AVAILABLE, count.HELD, count.SOLD)}</p>
          {error && (
            <p role="alert" className="font-semibold text-caution">
              {texts.seats.stale(formatTime(new Date(dataUpdatedAt).toISOString()))}
            </p>
          )}
          <SeatMap
            seats={seats}
            selectedSeatId={selectedSeatId}
            ownSeatId={activeOrder?.seat_id}
            onSelect={selectSeat}
          />
          <SeatChanges seats={seats} ownSeatId={activeOrder?.seat_id} />
          <p className="hidden text-sm text-muted-foreground lg:block">{texts.seats.help}</p>
        </div>
        {userId ? (
          <BookingPanel
            userId={userId}
            eventId={eventId}
            seat={seats.find((seat) => seat.seat_id === selectedSeatId)}
            activeOrderId={activeOrder?.order_id}
          />
        ) : (
          <LogInToBook returnPath={routes.event(eventId)} />
        )}
      </div>
    </div>
  );
}
