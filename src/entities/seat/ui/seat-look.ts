import { Check, Clock, Star, X, type LucideIcon } from 'lucide-react';

import { texts } from '@/shared/i18n';

import type { SeatStatus } from '../model/seats';

export type SeatLook = SeatStatus | 'SELECTED' | 'OWN';

/** Each look has its own icon and border, so that color is never the only difference. */
export const seatLooks: Record<
  SeatLook,
  { label: string; icon: LucideIcon | null; className: string }
> = {
  AVAILABLE: {
    label: texts.seats.available,
    icon: null,
    className: 'border-primary bg-card text-primary border-2 font-semibold',
  },
  SELECTED: {
    label: texts.seats.selected,
    icon: Check,
    className: 'border-primary bg-primary text-primary-foreground border-2 font-semibold',
  },
  OWN: {
    label: texts.seats.own,
    icon: Star,
    className: 'border-positive bg-positive border-2 font-semibold text-white',
  },
  HELD: {
    label: texts.seats.held,
    icon: Clock,
    className: 'border-caution text-caution border-2 border-dashed bg-amber-50',
  },
  SOLD: {
    label: texts.seats.sold,
    icon: X,
    className: 'text-muted-foreground bg-border border border-transparent',
  },
};
