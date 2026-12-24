import { useSearchParams } from 'react-router';

import { MAX_EVENTS, searchEvents, useEvents } from '@/entities/event';
import { describeError, texts } from '@/shared/i18n';
import { Button, Input, Label, PageMessage, PageTitle } from '@/shared/ui';

import { EventCard } from './event-card';

export function EventsPage() {
  const { data: events, error, refetch } = useEvents();
  // In the address, so that going back from an event keeps the search.
  const [params, setParams] = useSearchParams();
  const search = params.get('q') ?? '';

  if (!events) {
    return error ? (
      <PageMessage title={texts.events.title} description={describeError(error)}>
        <Button onClick={() => void refetch()}>{texts.app.retry}</Button>
      </PageMessage>
    ) : (
      <p role="status" className="py-8">
        {texts.app.loading}
      </p>
    );
  }

  const found = searchEvents(events, search);
  return (
    <div className="flex flex-col gap-6 py-6">
      <PageTitle>{texts.events.title}</PageTitle>
      <h1>{texts.events.title}</h1>
      <div className="flex max-w-sm flex-col gap-1.5">
        <Label htmlFor="event-search">{texts.events.search}</Label>
        <Input
          id="event-search"
          type="search"
          className="bg-card"
          value={search}
          onChange={({ target }) =>
            setParams(target.value ? { q: target.value } : {}, { replace: true })
          }
        />
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {found.map((event) => (
          <EventCard key={event.event_id} event={event} />
        ))}
      </ul>
      <p role="status" className="text-muted-foreground">
        {events.length === 0
          ? texts.events.empty
          : found.length === 0 && texts.events.noResults(search)}
      </p>
      {events.length >= MAX_EVENTS && (
        <p className="text-sm text-muted-foreground">{texts.events.limited(MAX_EVENTS)}</p>
      )}
    </div>
  );
}
