import type { QueryClient } from '@tanstack/react-query';

import { eventKeys } from '@/entities/event';
import { seatKeys } from '@/entities/seat';
import { useSessionStore } from '@/entities/session';

const PUBLIC_KEYS: unknown[] = [eventKeys.all[0], seatKeys.all[0]];

/** Removes from the cache what a user could see as soon as the user changes. */
export function forgetUserData(queryClient: QueryClient): () => void {
  return useSessionStore.subscribe(({ session }, previous) => {
    if (session?.user.id === previous.session?.user.id) return;
    queryClient.removeQueries({
      predicate: ({ queryKey }) => !PUBLIC_KEYS.includes(queryKey[0]),
    });
  });
}
