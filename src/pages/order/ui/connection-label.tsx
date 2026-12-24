import { CircleDot, Flag, Pause, Radio, RefreshCw, WifiOff, type LucideIcon } from 'lucide-react';

import type { OrderConnection } from '@/entities/order';
import { texts } from '@/shared/i18n';

const icons: Record<OrderConnection, LucideIcon> = {
  connecting: CircleDot,
  live: Radio,
  reconnecting: RefreshCw,
  polling: RefreshCw,
  offline: WifiOff,
  paused: Pause,
  closed: Flag,
};

export function ConnectionLabel({ connection }: { connection: OrderConnection }) {
  const Icon = icons[connection];
  return (
    <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
      <Icon aria-hidden className="size-4 shrink-0" />
      {texts.order.connection[connection]}
    </span>
  );
}
