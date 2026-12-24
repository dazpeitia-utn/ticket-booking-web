import type { Order } from '@/entities/order';
import { ApiError, hasErrorCode, isTemporary } from '@/shared/api';
import { backoffDelay, sleep } from '@/shared/lib';

/** Repeats after a lost answer or a `503`. */
export const MAX_RETRIES = 3;
/** Waits after a `429`. Each one lasts what the backend asks for. */
export const MAX_RATE_LIMIT_WAITS = 2;
const DEFAULT_RATE_LIMIT_SECONDS = 10;

export type BookingProgress =
  | { step: 'sending' }
  | { step: 'retrying'; attempt: number }
  | { step: 'rate-limited'; retryAt: number };

type SubmitBookingOptions = {
  /** Every call must use the same idempotency key. */
  send: () => Promise<Order>;
  onProgress: (progress: BookingProgress) => void;
  signal: AbortSignal;
  random?: () => number;
};

/** Sends a booking and decides which failures are worth repeating. Rejects with the last one. */
export async function submitBooking({
  send,
  onProgress,
  signal,
  random = Math.random,
}: SubmitBookingOptions): Promise<Order> {
  let retries = 0;
  let rateLimitWaits = 0;
  let isUncertain = false;

  for (;;) {
    onProgress(retries === 0 ? { step: 'sending' } : { step: 'retrying', attempt: retries });
    try {
      return await send();
    } catch (error) {
      if (signal.aborted) throw error;
      if (isTemporary(error) && retries < MAX_RETRIES) {
        isUncertain = true;
        onProgress({ step: 'retrying', attempt: retries + 1 });
        await sleep(backoffDelay(retries, { random }), signal);
        retries += 1;
      } else if (hasErrorCode(error, 'seat_unavailable') && isUncertain) {
        // The seat can be locked by our own request, whose answer was lost.
        isUncertain = false;
        await sleep(1_000, signal);
      } else if (hasErrorCode(error, 'rate_limited') && rateLimitWaits < MAX_RATE_LIMIT_WAITS) {
        rateLimitWaits += 1;
        const waitMs = (error.retryAfterSeconds ?? DEFAULT_RATE_LIMIT_SECONDS) * 1_000;
        onProgress({ step: 'rate-limited', retryAt: Date.now() + waitMs });
        await sleep(waitMs, signal);
      } else {
        throw error;
      }
      signal.throwIfAborted();
    }
  }
}

/**
 * Whether the purchase ended without an order, so the next one needs a new key. A session that ended
 * is not an answer: the same user can log in and continue.
 */
export function isDefinite(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    !isTemporary(error) &&
    !hasErrorCode(error, 'rate_limited', 'unauthorized')
  );
}
