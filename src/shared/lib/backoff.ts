type BackoffOptions = {
  baseMs?: number;
  maxMs?: number;
  random?: () => number;
};

/**
 * Doubles the wait with every attempt, starting at 0. The random part, up to 25% either way, stops
 * many clients from coming back at the same instant.
 */
export function backoffDelay(
  attempt: number,
  { baseMs = 1_000, maxMs = 8_000, random = Math.random }: BackoffOptions = {},
): number {
  const wait = Math.min(maxMs, baseMs * 2 ** attempt);
  return Math.round(wait * (0.75 + random() * 0.5));
}
