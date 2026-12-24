import { useQuery, useQueryClient } from '@tanstack/react-query';

import { api, unwrap } from '@/shared/api';

import { mergeSeats, type Seat } from '../model/seats';

export const seatKeys = {
  all: ['seats'] as const,
  map: (eventId: string | undefined) => ['seats', eventId] as const,
};

export function getSeats(eventId: string, signal: AbortSignal): Promise<Seat[]> {
  return unwrap(
    api.GET('/v1/events/{event_id}/seats', { params: { path: { event_id: eventId } }, signal }),
  );
}

type SeatMapOptions = {
  /** There is no live stream for seats. It stops while the tab is hidden. */
  refreshEveryMs?: number;
  enabled?: boolean;
};

export function useSeatMap(
  eventId: string | undefined,
  { refreshEveryMs, enabled = true }: SeatMapOptions = {},
) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: seatKeys.map(eventId),
    queryFn: async ({ queryKey, signal }) => {
      const seats = await getSeats(eventId ?? '', signal);
      return mergeSeats(queryClient.getQueryData<Seat[]>(queryKey), seats);
    },
    enabled: enabled && eventId !== undefined,
    refetchInterval: refreshEveryMs ?? false,
  });
}
