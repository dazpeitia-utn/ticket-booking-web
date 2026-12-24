import { useMutation, useQueryClient } from '@tanstack/react-query';

import { paymentReviewKeys } from '@/entities/order';
import { hasErrorCode } from '@/shared/api';
import { texts } from '@/shared/i18n';

/** Runs an action on an order in review. `run` returns whether there is nothing left to do. */
export function useResolveReview<T>(
  resolve: (input: T) => Promise<void>,
  done: string,
  onResolved: (message: string) => void,
) {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending, error, reset } = useMutation({
    mutationFn: resolve,
    onSettled: () => void queryClient.invalidateQueries({ queryKey: paymentReviewKeys.all }),
  });

  async function run(input: T): Promise<boolean> {
    try {
      await mutateAsync(input);
      onResolved(done);
      return true;
    } catch (cause) {
      // A replay or another operator changed the order first.
      if (!hasErrorCode(cause, 'invalid_state', 'order_not_found')) return false;
      onResolved(texts.reviews.notInReview);
      return true;
    }
  }

  return { run, isPending, error, reset };
}
