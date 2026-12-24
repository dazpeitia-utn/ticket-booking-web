import { z } from 'zod';

const STORAGE_KEY = 'ticketing.attempts';
/** A reload within this time continues the purchase alone. After it, the user decides. */
const RESUME_MS = 2 * 60_000;

const attemptSchema = z.object({
  idempotencyKey: z.string(),
  userId: z.string(),
  eventId: z.string(),
  seatId: z.string(),
  seatLabel: z.string(),
  createdAt: z.number(),
});

/** A purchase that was sent, or is about to be, and has no answer yet. */
export type Attempt = z.infer<typeof attemptSchema>;
type NewAttempt = Pick<Attempt, 'userId' | 'eventId' | 'seatId' | 'seatLabel'>;

/**
 * Saves the attempt before it is sent, so that a reload repeats it with the same key. An attempt for
 * the same seat keeps its key. Another seat is another purchase.
 */
export function startAttempt(purchase: NewAttempt): Attempt {
  const pending = findAttempt(purchase.userId, purchase.eventId);
  if (pending?.seatId === purchase.seatId) return pending;
  const attempt = {
    ...purchase,
    idempotencyKey: crypto.randomUUID(),
    createdAt: Date.now(),
  };
  write([...readOthers(purchase), attempt]);
  return attempt;
}

export function findAttempt(userId: string, eventId: string): Attempt | undefined {
  return read().find((attempt) => attempt.userId === userId && attempt.eventId === eventId);
}

/** Call it once the backend gave a definite answer. */
export function endAttempt(attempt: Pick<Attempt, 'userId' | 'eventId'>) {
  write(readOthers(attempt));
}

export function isRecent(attempt: Attempt): boolean {
  return Date.now() - attempt.createdAt < RESUME_MS;
}

function readOthers({ userId, eventId }: Pick<Attempt, 'userId' | 'eventId'>): Attempt[] {
  return read().filter((attempt) => attempt.userId !== userId || attempt.eventId !== eventId);
}

function read(): Attempt[] {
  try {
    return z.array(attemptSchema).parse(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]'));
  } catch {
    return [];
  }
}

function write(attempts: Attempt[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(attempts));
}
