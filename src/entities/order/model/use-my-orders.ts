import { useQuery, useQueryClient } from '@tanstack/react-query';

import { listOrders, orderKeys } from '../api/order-api';
import { mergeSummaries } from './merge-order';
import { isFinal, type OrderSummary } from './order';

/**
 * The orders of a user, newest first. The backend adds an order when it leaves the queue. The list
 * refreshes while an order can still change.
 */
export function useMyOrders(userId: string) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: orderKeys.list(userId),
    queryFn: async ({ queryKey, signal }) =>
      mergeSummaries(
        queryClient.getQueryData<OrderSummary[]>(queryKey),
        await listOrders(userId, signal),
      ),
    refetchInterval: ({ state }) =>
      state.data?.some(({ order }) => !isFinal(order.status)) ? 5_000 : false,
  });
}
