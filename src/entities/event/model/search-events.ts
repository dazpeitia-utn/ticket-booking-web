import type { TicketedEvent } from '../api/event-api';

/** Finds events by name. Case and accents do not matter. */
export function searchEvents(events: TicketedEvent[], text: string): TicketedEvent[] {
  const wanted = normalize(text);
  return events.filter(({ name }) => normalize(name).includes(wanted));
}

function normalize(text: string): string {
  return text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
}
