import { env } from '@/shared/config';

const LOCALE = 'es-AR';

const timeFormat = new Intl.DateTimeFormat(LOCALE, { timeStyle: 'medium', hourCycle: 'h23' });
const dateTimeFormat = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'short',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const priceFormat = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: env.currency });

export function formatTime(isoDate: string): string {
  return timeFormat.format(new Date(isoDate));
}

export function formatDateTime(isoDate: string): string {
  return dateTimeFormat.format(new Date(isoDate));
}

export function formatPrice(cents: number): string {
  return priceFormat.format(cents / 100);
}

/** Minutes and seconds, such as `1:05`. */
export function formatCountdown(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
