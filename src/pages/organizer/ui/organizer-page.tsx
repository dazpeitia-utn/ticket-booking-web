import { Link, useNavigate } from 'react-router';

import { MAX_EVENTS, useEvents } from '@/entities/event';
import { useAdminKey } from '@/entities/session';
import { CreateEventForm } from '@/features/create-event';
import { routes } from '@/shared/config';
import { describeError, formatDateTime, texts } from '@/shared/i18n';
import { PageTitle } from '@/shared/ui';

export function OrganizerPage() {
  const adminKey = useAdminKey();
  const navigate = useNavigate();
  const { data: events, error } = useEvents();

  return (
    <div className="flex flex-col gap-6 py-6">
      <PageTitle>{texts.nav.organizer}</PageTitle>
      <h1>{texts.nav.organizer}</h1>
      <h2>{texts.createEvent.title}</h2>
      <CreateEventForm
        adminKey={adminKey}
        onCreated={(event) => void navigate(routes.eventSales(event.event_id))}
      />
      <h2>{texts.sales.eventsTitle}</h2>
      {events ? (
        <ul className="divide-y rounded-lg border bg-card">
          {events.map((event) => (
            <li
              key={event.event_id}
              className="flex flex-wrap items-baseline justify-between gap-x-4 px-5 py-3"
            >
              <Link
                to={routes.eventSales(event.event_id)}
                className="font-semibold text-primary underline underline-offset-4"
              >
                {event.name}
              </Link>
              <span className="text-sm text-muted-foreground">
                {formatDateTime(event.starts_at)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p role="status">{error ? describeError(error) : texts.app.loading}</p>
      )}
      {events?.length === 0 && <p>{texts.sales.noEvents}</p>}
      {events && events.length >= MAX_EVENTS && (
        <p className="text-sm text-muted-foreground">{texts.sales.limited(MAX_EVENTS)}</p>
      )}
    </div>
  );
}
