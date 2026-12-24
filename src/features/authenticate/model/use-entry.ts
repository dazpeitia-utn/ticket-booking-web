import { useState } from 'react';

import { startSession, type NewSession } from '@/entities/session';
import { hasErrorCode } from '@/shared/api';
import { useCountdown } from '@/shared/lib';

const DEFAULT_WAIT_SECONDS = 60;

/** Starts a session, and waits as long as the backend asks after too many attempts. */
export function useEntry() {
  const [isPending, setIsPending] = useState(false);
  const [retryAt, setRetryAt] = useState(0);
  const secondsLeft = useCountdown(retryAt);

  /**
   * Resolves to the error, if there is one that the caller has to explain. It is not a mutation of
   * TanStack Query because that would keep the password in its cache.
   */
  async function enter(request: () => Promise<NewSession>): Promise<unknown> {
    setIsPending(true);
    try {
      startSession(await request());
    } catch (error) {
      if (!hasErrorCode(error, 'rate_limited')) return error;
      setRetryAt(Date.now() + (error.retryAfterSeconds ?? DEFAULT_WAIT_SECONDS) * 1_000);
    } finally {
      setIsPending(false);
    }
    return undefined;
  }

  return { enter, secondsLeft, isPending, isBlocked: isPending || secondsLeft > 0 };
}
