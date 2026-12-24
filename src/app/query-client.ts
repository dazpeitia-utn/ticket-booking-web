import { QueryClient } from '@tanstack/react-query';

import { isTemporary } from '@/shared/api';

export function createQueryClient() {
  return new QueryClient({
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
