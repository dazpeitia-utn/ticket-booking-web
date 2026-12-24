import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { api, unwrap } from '@/shared/api';

const readinessSchema = z.object({
  ready: z.boolean(),
  services: z.record(z.string(), z.boolean()),
});

/** With a service down, the backend answers `503` with the same body, so it is not an error. */
export function useReadiness() {
  return useQuery({
    queryKey: ['readiness'],
    queryFn: async ({ signal }) => {
      const result = await api.GET('/ready', { signal });
      const body = readinessSchema.safeParse(result.data ?? result.error);
      return body.success ? body.data : unwrap(Promise.resolve(result));
    },
    // The next check comes soon, so a failure shows at once.
    retry: false,
    refetchInterval: 5_000,
  });
}
