import { Link } from 'react-router';

import type { Seat } from '@/entities/seat';
import { hasErrorCode } from '@/shared/api';
import { routes } from '@/shared/config';
import { describeError, formatPrice, texts } from '@/shared/i18n';
import { useCountdown } from '@/shared/lib';
import { Button } from '@/shared/ui';

import type { BookingProgress } from '../model/submit-booking';
import { useBookSeat } from '../model/use-book-seat';

type BookingPanelProps = {
  userId: string;
  eventId: string;
  seat: Seat | undefined;
  /** The order that stops this user from buying again. */
  activeOrderId: string | undefined;
};

export function BookingPanel({ userId, eventId, seat, activeOrderId }: BookingPanelProps) {
  const { isPending, progress, error, unanswered, book, retry, forget } = useBookSeat(
    userId,
    eventId,
  );

  if (unanswered) {
    return (
      <Panel>
        <h2>{texts.booking.unansweredTitle(unanswered.seatLabel)}</h2>
        <p role="alert">{texts.booking.unanswered}</p>
        <div className="flex flex-wrap gap-3">
          <Button onClick={retry}>{texts.booking.repeat}</Button>
          <Button variant="outline" onClick={forget}>
            {texts.booking.forget}
          </Button>
        </div>
      </Panel>
    );
  }

  // After an unfinished purchase, because repeating it opens the right order.
  if (activeOrderId && !isPending) {
    return (
      <Panel>
        <h2>{texts.booking.activeTitle}</h2>
        <p>{texts.booking.active}</p>
        <Button asChild>
          <Link to={routes.order(activeOrderId)}>{texts.booking.openActive}</Link>
        </Button>
      </Panel>
    );
  }

  const isAvailable = seat?.status === 'AVAILABLE';
  return (
    <Panel>
      <h2>{texts.booking.title}</h2>
      {seat ? (
        <p className="flex justify-between gap-4 text-lg">
          <span className="font-semibold">{texts.booking.seat(seat.label)}</span>
          <span>{formatPrice(seat.price_cents)}</span>
        </p>
      ) : (
        <p className="text-muted-foreground">{texts.booking.choose}</p>
      )}
      {seat && (
        <Button size="lg" disabled={isPending || !isAvailable} onClick={() => book(seat)}>
          {isPending ? texts.booking.sending : texts.booking.submit(seat.label)}
        </Button>
      )}
      <div role="status" className="text-sm text-muted-foreground">
        {isPending ? <Progress progress={progress} /> : seat && isAvailable && texts.booking.note}
      </div>
      <div role="alert" className="text-destructive">
        {!isPending &&
          (error
            ? describeBookingError(error)
            : seat && !isAvailable && texts.booking.seatTaken(seat.label))}
      </div>
    </Panel>
  );
}

/** Takes the place of the panel for a visitor. */
export function LogInToBook({ returnPath }: { returnPath: string }) {
  return (
    <Panel>
      <h2>{texts.booking.title}</h2>
      <p>{texts.booking.logIn}</p>
      <Button asChild size="lg">
        <Link to={routes.logIn} state={{ from: returnPath }}>
          {texts.nav.logIn}
        </Link>
      </Button>
    </Panel>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <section className="sticky bottom-0 flex flex-col gap-3 rounded-lg border bg-card p-5 shadow-lg lg:top-4 lg:bottom-auto lg:shadow-none">
      {children}
    </section>
  );
}

function Progress({ progress }: { progress: BookingProgress }) {
  if (progress.step === 'rate-limited') return <RateLimitCountdown retryAt={progress.retryAt} />;
  return progress.step === 'retrying' ? texts.booking.retrying(progress.attempt) : null;
}

function RateLimitCountdown({ retryAt }: { retryAt: number }) {
  return texts.booking.rateLimited(useCountdown(retryAt));
}

function describeBookingError(error: unknown): string {
  if (hasErrorCode(error, 'seat_unavailable')) return texts.booking.seatLost;
  if (hasErrorCode(error, 'rate_limited')) return texts.booking.rateLimitedError;
  if (hasErrorCode(error, 'idempotency_key_reused')) return texts.booking.keyReused;
  return describeError(error);
}
