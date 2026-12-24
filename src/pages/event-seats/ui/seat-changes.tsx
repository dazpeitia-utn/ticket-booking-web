import { useState } from 'react';

import { countChanges, type Seat } from '@/entities/seat';
import { texts } from '@/shared/i18n';

type SeatChangesProps = { seats: Seat[]; ownSeatId: string | undefined };

/** One sentence for each refresh with changes, instead of one for each seat. */
export function SeatChanges({ seats, ownSeatId }: SeatChangesProps) {
  const [previous, setPrevious] = useState(seats);
  const [message, setMessage] = useState('');

  if (previous !== seats) {
    setPrevious(seats);
    const changes = countChanges(previous, seats, ownSeatId);
    if (Object.values(changes).some(Boolean)) setMessage(texts.seats.changes(changes));
  }

  return (
    <p role="status" className="min-h-5 text-sm">
      {message}
    </p>
  );
}
