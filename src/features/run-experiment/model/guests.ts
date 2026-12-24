import { hasErrorCode } from '@/shared/api';
import { sleep } from '@/shared/lib';

/** What a browser sends to one address at the same time, so a limit wastes few requests. */
const BATCH_SIZE = 6;
const DEFAULT_WAIT_SECONDS = 60;

export type GuestProgress = { ready: number; retryAt: number | null };

type CreateGuestsOptions = {
  count: number;
  create: () => Promise<{ access_token: string }>;
  onProgress: (progress: GuestProgress) => void;
  signal: AbortSignal;
};

/**
 * Returns the token of a new guest for each person. When the backend limits them, it waits as long as
 * it asks and continues. Rejects with any other error, or when the signal aborts.
 */
export async function createGuests({
  count,
  create,
  onProgress,
  signal,
}: CreateGuestsOptions): Promise<string[]> {
  const tokens: string[] = [];
  while (tokens.length < count) {
    signal.throwIfAborted();
    const size = Math.min(BATCH_SIZE, count - tokens.length);
    const results = await Promise.allSettled(Array.from({ length: size }, () => create()));
    let waitSeconds = 0;
    for (const result of results) {
      if (result.status === 'fulfilled') {
        tokens.push(result.value.access_token);
      } else if (hasErrorCode(result.reason, 'rate_limited')) {
        waitSeconds = Math.max(
          waitSeconds,
          result.reason.retryAfterSeconds ?? DEFAULT_WAIT_SECONDS,
          1,
        );
      } else {
        throw result.reason;
      }
    }
    const waitMs = waitSeconds * 1_000;
    onProgress({ ready: tokens.length, retryAt: waitMs > 0 ? Date.now() + waitMs : null });
    if (waitMs > 0) await sleep(waitMs, signal);
  }
  return tokens;
}
