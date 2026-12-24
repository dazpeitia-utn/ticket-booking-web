import { useQuery } from '@tanstack/react-query';

import { api, unwrap, type Schemas } from '@/shared/api';

export type TicketedEvent = Schemas['EventResponse'];
export type NewEvent = Schemas['CreateEventRequest'];

export const eventKeys = { all: ['events'] as const };

/** The most that the backend returns. It has no pages. */
export const MAX_EVENTS = 100;

export function useEvents() {
  return useQuery({
    queryKey: eventKeys.all,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/v1/events', { params: { query: { limit: MAX_EVENTS } }, signal })),
  });
}

export function useEvent(eventId: string | undefined) {
  return useQuery({
    queryKey: [...eventKeys.all, eventId],
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/v1/events/{event_id}', {
          params: { path: { event_id: eventId ?? '' } },
          signal,
        }),
      ),
    enabled: eventId !== undefined,
    // Events cannot be edited.
    staleTime: Infinity,
  });
}

/** It has no idempotency key, so repeating it after a lost answer can create the event twice. */
export function createEvent(adminKey: string, event: NewEvent): Promise<TicketedEvent> {
  return unwrap(
    api.POST('/v1/admin/events', { headers: { 'X-Admin-Key': adminKey }, body: event }),
  );
}
