const LOCALE = 'es-AR';

const timeFormat = new Intl.DateTimeFormat(LOCALE, { timeStyle: 'medium', hourCycle: 'h23' });

export function formatTime(isoDate: string): string {
  return timeFormat.format(new Date(isoDate));
}
