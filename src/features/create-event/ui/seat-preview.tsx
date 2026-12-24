import { useId } from 'react';

import { formatPrice, texts } from '@/shared/i18n';

import type { previewSeats } from '../model/event-form';

/** One pattern draws up to 2,574 seats without one element for each. */
export function SeatPreview({ preview }: { preview: ReturnType<typeof previewSeats> }) {
  const patternId = useId();
  if (!preview) return <p className="text-muted-foreground">{texts.createEvent.previewEmpty}</p>;
  const { rows, seatsPerRow, total, firstLabel, lastLabel, revenueCents } = preview;
  return (
    <div className="flex flex-col gap-4">
      <svg
        aria-hidden
        viewBox={`0 0 ${seatsPerRow * 10} ${rows * 10}`}
        className="max-h-72 w-full"
        preserveAspectRatio="xMinYMin meet"
      >
        <pattern id={patternId} width="10" height="10" patternUnits="userSpaceOnUse">
          <rect x="1" y="1" width="8" height="8" rx="2" className="fill-primary" />
        </pattern>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
      <p>
        {texts.createEvent.previewSeats(total, firstLabel, lastLabel)}
        {revenueCents !== null && (
          <span className="block">
            {texts.createEvent.previewRevenue(formatPrice(revenueCents))}
          </span>
        )}
      </p>
    </div>
  );
}
