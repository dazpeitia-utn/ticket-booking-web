import { cn } from 'cn';
import { memo, useState } from 'react';

import { formatPrice, texts } from '@/shared/i18n';

import type { Seat } from '../model/seats';
import { seatLooks, type SeatLook } from './seat-look';

type SeatCellProps = {
  seat: Seat;
  row: number;
  column: number;
  look: SeatLook;
  isTabStop: boolean;
  onSelect: (seat: Seat) => void;
};

/** Memoized: an event can have 2,574 seats, and most of them do not change between two polls. */
export const SeatCell = memo(function SeatCell({
  seat,
  row,
  column,
  look,
  isTabStop,
  onSelect,
}: SeatCellProps) {
  const [firstVersion] = useState(seat.version);
  const { label, icon: Icon, className } = seatLooks[look];
  const canSelect = seat.status === 'AVAILABLE';

  return (
    <div role="gridcell" aria-selected={look === 'SELECTED'}>
      <button
        type="button"
        data-row={row}
        data-column={column}
        tabIndex={isTabStop ? 0 : -1}
        // It keeps the focus when someone else takes the seat, unlike `disabled`.
        aria-disabled={!canSelect}
        aria-label={texts.seats.seatLabel(seat.label, label, formatPrice(seat.price_cents))}
        className={cn(
          // The purchase panel sticks to the bottom of small screens. The focus stays above it.
          'relative flex size-10 scroll-mb-64 flex-col items-center justify-center rounded-md text-xs leading-none lg:scroll-mb-0',
          canSelect ? 'cursor-pointer hover:bg-accent' : 'cursor-not-allowed',
          className,
          look === 'SELECTED' && 'hover:bg-primary/90',
        )}
        onClick={() => {
          if (canSelect) onSelect(seat);
        }}
      >
        {/* A new key restarts the flash with every change. */}
        <span
          key={seat.version}
          aria-hidden
          className={cn(
            'absolute inset-0 rounded-md',
            seat.version !== firstVersion && 'animate-seat-change',
          )}
        />
        {Icon && <Icon aria-hidden className="mb-0.5 size-3.5" />}
        {seat.label.split('-')[1]}
      </button>
    </div>
  );
});
