import { cn } from 'cn';
import {
  CircleCheck,
  CircleHelp,
  CircleX,
  CreditCard,
  Hourglass,
  TimerOff,
  Users,
  type LucideIcon,
} from 'lucide-react';

import { texts } from '@/shared/i18n';

import type { OrderStatus } from '../model/order';

const looks: Record<OrderStatus, { icon: LucideIcon; className: string }> = {
  QUEUED: { icon: Users, className: 'text-primary' },
  REJECTED: { icon: CircleX, className: 'text-destructive' },
  PENDING_PAYMENT: { icon: Hourglass, className: 'text-caution' },
  PAYMENT_PROCESSING: { icon: CreditCard, className: 'text-primary' },
  PAYMENT_REVIEW: { icon: CircleHelp, className: 'text-caution' },
  CONFIRMED: { icon: CircleCheck, className: 'text-positive' },
  PAYMENT_FAILED: { icon: CircleX, className: 'text-destructive' },
  EXPIRED: { icon: TimerOff, className: 'text-muted-foreground' },
};

type OrderStatusBadgeProps = { status: OrderStatus; className?: string };

export function OrderStatusBadge({ status, className }: OrderStatusBadgeProps) {
  const { icon: Icon, className: color } = looks[status];
  return (
    <span className={cn('inline-flex items-center gap-2 font-semibold', color, className)}>
      <Icon aria-hidden className="size-[1.2em] shrink-0" />
      {texts.order.status[status].label}
    </span>
  );
}
