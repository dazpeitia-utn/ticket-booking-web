import { useState } from 'react';
import { Link } from 'react-router';

import { MAX_REVIEWS, usePaymentReviews, type PaymentReview } from '@/entities/order';
import { useAdminKey } from '@/entities/session';
import { ReviewActions } from '@/features/resolve-payment-review';
import { routes } from '@/shared/config';
import { describeError, formatDateTime, formatPrice, texts } from '@/shared/i18n';
import { Notice, PageTitle, QueryState } from '@/shared/ui';

export function PaymentReviewsPage() {
  const adminKey = useAdminKey();
  const { data: reviews, error, refetch } = usePaymentReviews(adminKey);
  const [notice, setNotice] = useState<{ id: string; text: string }>();

  if (!reviews) {
    return (
      <QueryState
        title={texts.nav.paymentReviews}
        error={error && describeError(error)}
        loadingLabel={texts.app.loading}
        retryLabel={texts.app.retry}
        onRetry={() => void refetch()}
      />
    );
  }
  return (
    <div className="flex max-w-3xl flex-col gap-5 py-6">
      <PageTitle>{texts.nav.paymentReviews}</PageTitle>
      <h1>{texts.nav.paymentReviews}</h1>
      <p className="text-muted-foreground">
        {texts.reviews.intro}{' '}
        <Link to={routes.deadLetters} className="text-primary underline underline-offset-4">
          {texts.reviews.replayLink}
        </Link>
      </p>
      {notice && <Notice key={notice.id}>{notice.text}</Notice>}
      {error && (
        <p role="alert" className="font-semibold text-caution">
          {describeError(error)}
        </p>
      )}
      {reviews.length === 0 && <p role="status">{texts.reviews.empty}</p>}
      <ul className="flex flex-col gap-4">
        {reviews.map((review) => (
          <ReviewCard
            key={review.order.order_id}
            review={review}
            adminKey={adminKey}
            onResolved={(text) => setNotice({ id: review.order.order_id, text })}
          />
        ))}
      </ul>
      {reviews.length >= MAX_REVIEWS && (
        <p className="text-sm text-muted-foreground">{texts.reviews.limited(MAX_REVIEWS)}</p>
      )}
    </div>
  );
}

type ReviewCardProps = {
  review: PaymentReview;
  adminKey: string;
  onResolved: (message: string) => void;
};

function ReviewCard({ review, adminKey, onResolved }: ReviewCardProps) {
  const { order } = review;
  const details = [
    [texts.reviews.since, formatDateTime(order.updated_at)],
    [texts.reviews.lastError, order.reason ?? texts.reviews.noError],
    [texts.reviews.paymentId, review.payment_id],
    [texts.order.orderId, order.order_id],
    [texts.reviews.userId, review.user_id],
  ] as const;
  return (
    <li className="flex flex-col gap-4 rounded-lg border bg-card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2>{review.event_name}</h2>
        <p className="font-semibold">
          {texts.booking.seat(review.seat_label)}, {formatPrice(review.amount_cents)}
        </p>
      </div>
      <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
        {details.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="break-all">{value}</dd>
          </div>
        ))}
      </dl>
      <ReviewActions adminKey={adminKey} orderId={order.order_id} onResolved={onResolved} />
    </li>
  );
}
