import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getOrder, saveOrder } from '@/entities/order';
import { hasErrorCode } from '@/shared/api';

import { requestPayment, type PaymentScenario } from '../api/request-payment';

export function usePayOrder(userId: string, orderId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (scenario: PaymentScenario | null) => {
      try {
        saveOrder(queryClient, userId, await requestPayment(userId, orderId, scenario));
      } catch (error) {
        // Another tab may have paid, the time may be over, or the answer was lost. The order knows.
        await getOrder(userId, orderId, AbortSignal.timeout(10_000)).then(
          (order) => saveOrder(queryClient, userId, order),
          () => undefined,
        );
        if (!hasErrorCode(error, 'invalid_state', 'reservation_expired')) throw error;
      }
    },
  });
}
