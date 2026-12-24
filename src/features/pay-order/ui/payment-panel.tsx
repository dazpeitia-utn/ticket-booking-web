import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { getOrder, saveOrder } from '@/entities/order';
import { hasErrorCode } from '@/shared/api';
import { describeError, formatCountdown, formatPrice, texts } from '@/shared/i18n';
import { Button, Label } from '@/shared/ui';

import type { PaymentScenario } from '../api/request-payment';
import { useCountdown } from '../model/use-countdown';
import { usePayOrder } from '../model/use-pay-order';

/** Seconds that are read aloud. Every second would be too much. */
const ANNOUNCED = [60, 30, 10];

type PaymentPanelProps = {
  userId: string;
  orderId: string;
  expiresAt: string;
  priceCents: number | undefined;
};

export function PaymentPanel({ userId, orderId, expiresAt, priceCents }: PaymentPanelProps) {
  const queryClient = useQueryClient();
  const secondsLeft = useCountdown(expiresAt);
  const [scenario, setScenario] = useState<PaymentScenario | ''>('');
  const { mutate, isPending, error } = usePayOrder(userId, orderId);

  // The clock of this device can be wrong, so at zero only the backend knows. When the order
  // expires, its new status removes this panel.
  const isOver = secondsLeft === 0;
  const check = useQuery({
    queryKey: ['payment-deadline', orderId],
    queryFn: async ({ signal }) => {
      const order = await getOrder(userId, orderId, signal);
      saveOrder(queryClient, userId, order);
      return order.status;
    },
    enabled: isOver,
    refetchInterval: 2_000,
    gcTime: 0,
  });
  const isStillValid = check.data === 'PENDING_PAYMENT';
  const announced = ANNOUNCED.findLast((seconds) => secondsLeft <= seconds);

  return (
    <div className="flex flex-col gap-4 px-6 pb-6">
      {isOver ? (
        <p role="status">{isStillValid ? texts.payment.lastChance : texts.payment.checking}</p>
      ) : (
        <p>
          {texts.payment.timeLeft}{' '}
          <span role="timer" className="block text-4xl font-bold tabular-nums">
            {formatCountdown(secondsLeft)}
          </span>
        </p>
      )}
      <p role="status" className="sr-only">
        {!isOver && announced !== undefined && texts.payment.announce(announced)}
      </p>
      <Button
        size="lg"
        className="h-12 text-base"
        disabled={isPending || (isOver && !isStillValid)}
        onClick={() => mutate(scenario || null)}
      >
        {isPending
          ? texts.payment.sending
          : priceCents === undefined
            ? texts.payment.submitWithoutPrice
            : texts.payment.submit(formatPrice(priceCents))}
      </Button>
      {error && (
        <p role="alert" className="text-destructive">
          {hasErrorCode(error, 'demo_mode_disabled')
            ? texts.payment.demoDisabled
            : describeError(error)}
        </p>
      )}
      <div className="flex flex-col gap-1.5 rounded-md border border-dashed p-3 text-sm">
        <Label htmlFor="payment-scenario">{texts.payment.demoTitle}</Label>
        <select
          id="payment-scenario"
          className="h-9 rounded-md border border-input bg-card px-2"
          value={scenario}
          aria-describedby="payment-scenario-help"
          onChange={(event) => setScenario(event.target.value as PaymentScenario | '')}
        >
          {Object.entries(texts.payment.scenarios).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <p id="payment-scenario-help" className="text-muted-foreground">
          {texts.payment.demoHelp}
        </p>
      </div>
    </div>
  );
}
