import { z } from 'zod';

export const BUYERS = ['ana', 'bruno', 'carla'] as const;
export type Buyer = (typeof BUYERS)[number];

const STORAGE_KEY = 'ticketing.buyers';
const idsSchema = z.record(z.enum(BUYERS), z.uuid());

/**
 * The backend accepts any UUID as a user. Each browser creates its own, so two people who try the
 * demo do not share orders. Tabs share them.
 */
export function getBuyerId(buyer: Buyer): string {
  const stored = idsSchema.safeParse(readJson(localStorage.getItem(STORAGE_KEY)));
  if (stored.success) return stored.data[buyer];
  const ids = {
    ana: crypto.randomUUID(),
    bruno: crypto.randomUUID(),
    carla: crypto.randomUUID(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  return ids[buyer];
}

function readJson(text: string | null): unknown {
  try {
    return JSON.parse(text ?? 'null');
  } catch {
    return null;
  }
}
