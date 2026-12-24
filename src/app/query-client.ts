import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

import { forgetAdminKey } from '@/entities/session';
import { hasErrorCode, isTemporary } from '@/shared/api';

/** The key stopped working, so the page asks for it again. */
function handleError(error: unknown) {
  if (hasErrorCode(error, 'unauthorized')) forgetAdminKey();
}

export function createQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({ onError: handleError }),
    mutationCache: new MutationCache({ onError: handleError }),
    defaultOptions: {
      queries: {
        // `navigator.onLine` says nothing about a backend on this machine.
        networkMode: 'always',
        retry: (failures, error) => failures < 2 && isTemporary(error),
        refetchOnWindowFocus: false,
      },
      mutations: { networkMode: 'always' },
    },
  });
}
