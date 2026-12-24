import { useMemo, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';

import { texts } from '@/shared/i18n';

import { moveFocus, type SeatPosition } from '../model/move-focus';
import { groupByRow, type Seat } from '../model/seats';
import { SeatCell } from './seat-cell';
import type { SeatLook } from './seat-look';

type SeatMapProps = {
  seats: Seat[];
  selectedSeatId: string | undefined;
  ownSeatId: string | undefined;
  onSelect: (seat: Seat) => void;
};

/** A grid with one tab stop. Arrows, Home and End move between seats. */
export function SeatMap({ seats, selectedSeatId, ownSeatId, onSelect }: SeatMapProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [tabStop, setTabStop] = useState<SeatPosition>({ row: 0, column: 0 });
  const rows = useMemo(() => groupByRow(seats), [seats]);

  function lookOf(seat: Seat): SeatLook {
    // After an order ends, its seat goes back to the others.
    if (seat.seat_id === ownSeatId && seat.status !== 'AVAILABLE') return 'OWN';
    if (seat.seat_id === selectedSeatId && seat.status === 'AVAILABLE') return 'SELECTED';
    return seat.status;
  }

  function handleKeyDown(event: KeyboardEvent) {
    const target = moveFocus(
      tabStop,
      event.key,
      event.ctrlKey || event.metaKey,
      rows.map((row) => row.seats.length),
    );
    if (!target) return;
    event.preventDefault();
    gridRef.current
      ?.querySelector<HTMLElement>(`[data-row="${target.row}"][data-column="${target.column}"]`)
      ?.focus();
  }

  function handleFocus({ target }: FocusEvent<HTMLElement>) {
    const { row, column } = target.dataset;
    if (row !== undefined && column !== undefined) {
      setTabStop({ row: Number(row), column: Number(column) });
    }
  }

  return (
    <div className="overflow-x-auto rounded-lg border bg-card p-4">
      <div
        ref={gridRef}
        role="grid"
        tabIndex={-1}
        aria-label={texts.seats.map}
        className="flex w-max flex-col gap-1.5"
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
      >
        {rows.map(({ row, seats: rowSeats }, rowIndex) => (
          <div key={row} role="row" className="flex items-center gap-1.5">
            <div
              role="rowheader"
              className="sticky left-0 z-1 w-7 bg-card text-center text-sm font-semibold"
            >
              {row}
            </div>
            {rowSeats.map((seat, column) => (
              <SeatCell
                key={seat.seat_id}
                seat={seat}
                row={rowIndex}
                column={column}
                look={lookOf(seat)}
                isTabStop={tabStop.row === rowIndex && tabStop.column === column}
                onSelect={onSelect}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
