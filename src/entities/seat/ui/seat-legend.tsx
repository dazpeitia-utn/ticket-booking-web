import { cn } from 'cn';

import { seatLooks } from './seat-look';

export function SeatLegend() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
      {Object.entries(seatLooks).map(([look, { label, icon: Icon, className }]) => (
        <li key={look} className="flex items-center gap-2">
          <span
            aria-hidden
            className={cn('flex size-6 items-center justify-center rounded-sm', className)}
          >
            {Icon && <Icon className="size-3.5" />}
          </span>
          {label}
        </li>
      ))}
    </ul>
  );
}
