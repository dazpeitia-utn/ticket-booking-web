import { useQuery, useQueryClient } from '@tanstack/react-query';

import { unwrap, userApi, type Schemas } from '@/shared/api';

import { mergeSummaries } from '../model/merge-order';

export type PaymentReview = Schemas['PaymentReviewResponse'];

/** The most that the backend returns. It has no pages. */
export const MAX_REVIEWS = 500;

export const paymentReviewKeys = { all: ['payment-reviews'] as const };

/** The orders whose charge has an unknown result. Those that wait the longest go first. */
export function usePaymentReviews() {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: paymentReviewKeys.all,
    queryFn: async ({ queryKey, signal }) =>
      mergeSummaries(
        queryClient.getQueryData<PaymentReview[]>(queryKey),
        await unwrap(
          userApi.GET('/v1/admin/payment-reviews', {
            params: { query: { limit: MAX_REVIEWS } },
            signal,
          }),
        ),
      ),
    refetchInterval: 5_000,
  });
}

/** Sells the seat, because the gateway has the charge. */
export async function confirmReview(orderId: string, gatewayRef: string) {
  await unwrap(
    userApi.POST('/v1/admin/payment-reviews/{order_id}/confirm', {
      params: { path: { order_id: orderId } },
      body: { gateway_ref: gatewayRef },
    }),
  );
}

/** Releases the seat, because there is no charge. */
export async function cancelReview(orderId: string) {
  await unwrap(
    userApi.POST('/v1/admin/payment-reviews/{order_id}/cancel', {
      params: { path: { order_id: orderId } },
    }),
  );
}
