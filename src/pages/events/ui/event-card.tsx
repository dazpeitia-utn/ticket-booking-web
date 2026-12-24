import { Link } from 'react-router';

import type { TicketedEvent } from '@/entities/event';
import { countSeats, useSeatMap } from '@/entities/seat';
import { routes } from '@/shared/config';
import { formatDateTime, formatPrice, texts } from '@/shared/i18n';
import { useIsVisible } from '@/shared/lib';

export function EventCard({ event }: { event: TicketedEvent }) {
  const [ref, isVisible] = useIsVisible<HTMLLIElement>();
  // Availability needs the whole seat map, so only the cards on screen ask for it.
  const { data: seats, isError } = useSeatMap(event.event_id, {
    enabled: isVisible,
    refreshEveryMs: 30_000,
  });
  const price = seats?.[0]?.price_cents;

  return (
    <li
      ref={ref}
      className="relative flex flex-col gap-2 rounded-lg border bg-card p-5 focus-within:border-primary hover:border-primary"
    >
      <h2>
        <Link to={routes.event(event.event_id)} className="after:absolute after:inset-0">
          {event.name}
        </Link>
      </h2>
      <p className="text-muted-foreground">{formatDateTime(event.starts_at)}</p>
      <p className="mt-auto flex flex-wrap justify-between gap-x-4 border-t border-dashed pt-3">
        <span>
          {seats
            ? texts.events.availability(countSeats(seats).AVAILABLE, seats.length)
            : isError
              ? texts.events.availabilityError
              : texts.events.availabilityLoading}
        </span>
        {price !== undefined && <span className="font-semibold">{formatPrice(price)}</span>}
      </p>
    </li>
  );
}
