import { useId, useState } from 'react';

import { cancelReview, confirmReview } from '@/entities/order';
import { hasErrorCode } from '@/shared/api';
import { describeError, texts } from '@/shared/i18n';
import { ConfirmDialog, Input, Label } from '@/shared/ui';

import { useResolveReview } from '../model/use-resolve-review';

type ReviewActionsProps = {
  adminKey: string;
  orderId: string;
  /** Receives what happened, because this order leaves the list. */
  onResolved: (message: string) => void;
};

export function ReviewActions(props: ReviewActionsProps) {
  return (
    <div className="flex flex-wrap gap-3">
      <ConfirmReview {...props} />
      <CancelReview {...props} />
    </div>
  );
}

function ConfirmReview({ adminKey, orderId, onResolved }: ReviewActionsProps) {
  const inputId = useId();
  const [gatewayRef, setGatewayRef] = useState('');
  const [isMissing, setIsMissing] = useState(false);
  const labels = texts.reviews.confirm;
  const { run, isPending, error, reset } = useResolveReview(
    (reference: string) => confirmReview(adminKey, orderId, reference),
    labels.done,
    onResolved,
  );

  function describe() {
    if (isMissing) return labels.referenceRequired;
    if (!error) return null;
    return hasErrorCode(error, 'gateway_ref_used') ? labels.referenceUsed : describeError(error);
  }

  return (
    <ConfirmDialog
      trigger={labels.trigger}
      title={labels.title}
      description={labels.effect}
      confirmLabel={isPending ? texts.confirm.working : labels.confirm}
      cancelLabel={texts.confirm.cancel}
      isPending={isPending}
      error={describe()}
      onConfirm={async () => {
        const reference = gatewayRef.trim();
        setIsMissing(reference === '');
        return reference !== '' && (await run(reference));
      }}
      onOpen={() => {
        reset();
        setIsMissing(false);
        setGatewayRef('');
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={inputId}>{labels.reference}</Label>
        <Input
          id={inputId}
          value={gatewayRef}
          maxLength={200}
          autoComplete="off"
          aria-invalid={isMissing}
          onChange={({ target }) => setGatewayRef(target.value)}
        />
      </div>
    </ConfirmDialog>
  );
}

function CancelReview({ adminKey, orderId, onResolved }: ReviewActionsProps) {
  const labels = texts.reviews.cancel;
  const { run, isPending, error, reset } = useResolveReview(
    () => cancelReview(adminKey, orderId),
    labels.done,
    onResolved,
  );
  return (
    <ConfirmDialog
      trigger={labels.trigger}
      variant="destructive"
      title={labels.title}
      description={labels.effect}
      confirmLabel={isPending ? texts.confirm.working : labels.confirm}
      cancelLabel={texts.confirm.cancel}
      isPending={isPending}
      error={error && describeError(error)}
      onConfirm={() => run(undefined)}
      onOpen={reset}
    />
  );
}
