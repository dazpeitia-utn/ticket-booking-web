import { useState } from 'react';

import { createGuest } from '@/entities/session';
import { hasErrorCode } from '@/shared/api';
import { describeError, texts } from '@/shared/i18n';
import { Button } from '@/shared/ui';

import { useGuestAccess } from '../model/guest-access';
import { useEntry } from '../model/use-entry';
import { WaitMessage } from './wait-message';

/** Enters without an account. It goes away once the backend says that it takes no guests. */
export function GuestEntry() {
  const isClosed = useGuestAccess((access) => access.isClosed);
  const { enter, secondsLeft, isPending, isBlocked } = useEntry();
  const [message, setMessage] = useState<string>();

  if (isClosed) return <p role="status">{texts.entry.guestsClosed}</p>;

  async function enterAsGuest() {
    setMessage(undefined);
    const error = await enter(createGuest);
    if (hasErrorCode(error, 'demo_mode_disabled')) useGuestAccess.setState({ isClosed: true });
    else if (error !== undefined) setMessage(describeError(error));
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button size="lg" variant="outline" disabled={isBlocked} onClick={() => void enterAsGuest()}>
        {isPending ? texts.entry.sending : texts.entry.guest}
      </Button>
      <p className="text-sm text-muted-foreground">{texts.entry.guestHelp}</p>
      {message && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}
      <WaitMessage secondsLeft={secondsLeft} />
    </div>
  );
}
