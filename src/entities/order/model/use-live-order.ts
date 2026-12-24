import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { getOrder, orderKeys, streamOrder } from '../api/order-api';
import { followOrder, type OrderConnection } from './follow-order';
import { mergeOrder } from './merge-order';
import { isFinal, type Order } from './order';
import { documentVisibility } from './visibility';

/** Loads an order and keeps it up to date until its status is final. */
export function useLiveOrder(userId: string, orderId: string) {
  const queryClient = useQueryClient();
  const [connection, setConnection] = useState<OrderConnection>('connecting');

  const query = useQuery({
    queryKey: orderKeys.detail(userId, orderId),
    queryFn: async ({ queryKey, signal }) => {
      const order = await getOrder(userId, orderId, signal);
      // The stream may have written a newer version while this request was on its way.
      return mergeOrder(queryClient.getQueryData<Order>(queryKey), order);
    },
    staleTime: Infinity,
  });

  const isFollowing = query.data !== undefined && !isFinal(query.data.status);

  useEffect(() => {
    const queryKey = orderKeys.detail(userId, orderId);
    const initial = queryClient.getQueryData<Order>(queryKey);
    if (!isFollowing || !initial) return;
    return followOrder({
      initial,
      stream: (handlers) => streamOrder(userId, orderId, handlers),
      poll: (signal) => getOrder(userId, orderId, signal),
      onOrder: (order) =>
        queryClient.setQueryData<Order>(queryKey, (current) => mergeOrder(current, order)),
      onConnection: setConnection,
      onLost: () => void queryClient.resetQueries({ queryKey }),
      visibility: documentVisibility,
    });
  }, [isFollowing, orderId, queryClient, userId]);

  return { ...query, connection: isFollowing ? connection : 'closed' } as const;
}
