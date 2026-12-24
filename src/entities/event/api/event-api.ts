import { useQuery } from '@tanstack/react-query';

import { api, unwrap, type Schemas } from '@/shared/api';

export type TicketedEvent = Schemas['EventResponse'];

/** The most that the backend returns. It has no pages. */
export const MAX_EVENTS = 100;

export function useEvents() {
  return useQuery({
    queryKey: ['events'],
    queryFn: ({ signal }) =>
      unwrap(api.GET('/v1/events', { params: { query: { limit: MAX_EVENTS } }, signal })),
  });
}

export function useEvent(eventId: string | undefined) {
  return useQuery({
    queryKey: ['events', eventId],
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
