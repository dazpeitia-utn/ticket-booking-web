import { AlertDialog } from 'radix-ui';
import { useRef, useState, type ComponentProps, type ReactNode } from 'react';

import { Button } from './button';

type ConfirmDialogProps = {
  trigger: string;
  variant?: ComponentProps<typeof Button>['variant'];
  title: string;
  /** What the action really does. */
  description: string;
  children?: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  isPending: boolean;
  error: string | null;
  /** Returns whether the work is over, so the dialog can close. */
  onConfirm: () => Promise<boolean>;
  onOpen?: () => void;
};

/** Stays open while the action runs, and shows why it failed. */
export function ConfirmDialog({
  trigger,
  variant = 'outline',
  title,
  description,
  children,
  confirmLabel,
  cancelLabel,
  isPending,
  error,
  onConfirm,
  onOpen,
}: ConfirmDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const isDone = useRef(false);

  async function confirm() {
    if (isPending || !(await onConfirm())) return;
    isDone.current = true;
    setIsOpen(false);
  }

  return (
    <AlertDialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (isPending) return;
        isDone.current = false;
        if (open) onOpen?.();
        setIsOpen(open);
      }}
    >
      <AlertDialog.Trigger asChild>
        <Button variant={variant}>{trigger}</Button>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-20 bg-foreground/50" />
        <AlertDialog.Content
          className="fixed top-1/2 left-1/2 z-20 max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg -translate-1/2 overflow-y-auto rounded-lg border bg-card p-6"
          // After the action, the button that opened the dialog goes away with its item.
          onCloseAutoFocus={(event) => {
            if (isDone.current) event.preventDefault();
          }}
        >
          <form
            noValidate
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              void confirm();
            }}
          >
            <AlertDialog.Title className="text-xl font-semibold">{title}</AlertDialog.Title>
            <AlertDialog.Description>{description}</AlertDialog.Description>
            {children}
            <p role="alert" className="text-destructive empty:hidden">
              {error}
            </p>
            <div className="flex flex-wrap justify-end gap-3">
              <AlertDialog.Cancel asChild>
                <Button variant="outline" disabled={isPending}>
                  {cancelLabel}
                </Button>
              </AlertDialog.Cancel>
              <Button
                type="submit"
                variant={variant === 'destructive' ? 'destructive' : 'default'}
                disabled={isPending}
              >
                {confirmLabel}
              </Button>
            </div>
          </form>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
