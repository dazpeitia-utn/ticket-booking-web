import { useQuery } from '@tanstack/react-query';

import { api, unwrap } from '@/shared/api';

import type { DeadLetterStatus } from '../model/dead-letter';

/** The most that the backend returns. It has no pages. */
export const MAX_DEAD_LETTERS = 500;

export const deadLetterKeys = {
  all: ['dead-letters'] as const,
  list: (status: DeadLetterStatus) => ['dead-letters', status] as const,
};

/** The failed messages with this status, oldest first. */
export function useDeadLetters(adminKey: string, status: DeadLetterStatus) {
  return useQuery({
    // Without the key: it must not end up in the cache.
    queryKey: deadLetterKeys.list(status),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/v1/admin/dead-letters', {
          params: { query: { status, limit: MAX_DEAD_LETTERS } },
          headers: { 'X-Admin-Key': adminKey },
          signal,
        }),
      ),
    refetchInterval: 5_000,
  });
}

export async function resolveDeadLetter(
  adminKey: string,
  id: string,
  action: 'replay' | 'discard',
): Promise<void> {
  await unwrap(
    api.POST(`/v1/admin/dead-letters/{dead_letter_id}/${action}`, {
      params: { path: { dead_letter_id: id } },
      headers: { 'X-Admin-Key': adminKey },
    }),
  );
}
