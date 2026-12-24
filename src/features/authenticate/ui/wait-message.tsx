import { formatCountdown, texts } from '@/shared/i18n';

/** Only the first sentence is read aloud. Every second would be too much. */
export function WaitMessage({ secondsLeft }: { secondsLeft: number }) {
  if (secondsLeft === 0) return null;
  return (
    <p className="text-sm text-destructive">
      <span role="alert">{texts.entry.tooMany}</span>{' '}
      {texts.entry.tryAgainIn(formatCountdown(secondsLeft))}
    </p>
  );
}
