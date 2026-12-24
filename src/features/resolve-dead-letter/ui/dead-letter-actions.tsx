import { useMutation, useQueryClient } from '@tanstack/react-query';

import { deadLetterKeys, resolveDeadLetter } from '@/entities/dead-letter';
import { hasErrorCode } from '@/shared/api';
import { describeError, texts } from '@/shared/i18n';
import { ConfirmDialog } from '@/shared/ui';

type DeadLetterActionsProps = {
  adminKey: string;
  deadLetterId: string;
  /** Receives what happened, because this message leaves the list. */
  onResolved: (message: string) => void;
};

export function DeadLetterActions(props: DeadLetterActionsProps) {
  return (
    <div className="flex flex-wrap gap-3">
      <Action action="replay" {...props} />
      <Action action="discard" {...props} />
    </div>
  );
}

function Action({
  action,
  adminKey,
  deadLetterId,
  onResolved,
}: DeadLetterActionsProps & { action: 'replay' | 'discard' }) {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending, error, reset } = useMutation({
    mutationFn: () => resolveDeadLetter(adminKey, deadLetterId, action),
    // Also after an error: another operator may have been faster, or the answer was lost.
    onSettled: () => void queryClient.invalidateQueries({ queryKey: deadLetterKeys.all }),
  });
  const labels = texts.deadLetters[action];

  async function confirm() {
    try {
      await mutateAsync();
      onResolved(labels.done);
      return true;
    } catch (cause) {
      if (!hasErrorCode(cause, 'dead_letter_already_handled', 'dead_letter_not_found'))
        return false;
      onResolved(texts.deadLetters.alreadyHandled);
      return true;
    }
  }

  return (
    <ConfirmDialog
      trigger={labels.trigger}
      title={labels.title}
      description={labels.effect}
      confirmLabel={isPending ? texts.confirm.working : labels.confirm}
      cancelLabel={texts.confirm.cancel}
      isPending={isPending}
      error={error && describeError(error)}
      onConfirm={confirm}
      onOpen={reset}
    />
  );
}
