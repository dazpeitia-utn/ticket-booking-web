import type { Schemas } from '@/shared/api';

export type DeadLetter = Schemas['DeadLetterResponse'];
export type DeadLetterStatus = Schemas['DeadLetterStatus'];

export const DEAD_LETTER_STATUSES = [
  'PENDING',
  'REPLAYED',
  'DISCARDED',
] as const satisfies DeadLetterStatus[];

/** The payload can be anything: a message may be here because nobody could read it. */
export function formatPayload(payload: string): string {
  try {
    return JSON.stringify(JSON.parse(payload), null, 2);
  } catch {
    return payload;
  }
}
