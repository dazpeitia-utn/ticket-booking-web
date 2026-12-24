import { QueryClient } from '@tanstack/react-query';

import { isTemporary } from '@/shared/api';

import { forgetUserData } from './forget-user-data';

export function createQueryClient() {
  const queryClient = new QueryClient({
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
  forgetUserData(queryClient);
  return queryClient;
}
