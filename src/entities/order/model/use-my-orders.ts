import { useQuery, useQueryClient } from '@tanstack/react-query';

import { listOrders, orderKeys } from '../api/order-api';
import { mergeSummaries } from './merge-order';
import { isFinal, type OrderSummary } from './order';

/**
 * The orders of the user of the session, newest first. Nothing without one. The backend adds an order when it leaves the queue. The list
 * refreshes while an order can still change.
 */
export function useMyOrders(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: orderKeys.list(userId ?? ''),
    queryFn: async ({ queryKey, signal }) =>
      mergeSummaries(queryClient.getQueryData<OrderSummary[]>(queryKey), await listOrders(signal)),
    enabled: userId !== undefined,
    refetchInterval: ({ state }) =>
      state.data?.some(({ order }) => !isFinal(order.status)) ? 5_000 : false,
  });
}
