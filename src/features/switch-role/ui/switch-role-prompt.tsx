import { BUYERS, type Role } from '@/entities/session';
import { texts } from '@/shared/i18n';
import { Button, PageMessage } from '@/shared/ui';

import { enterAs, type Identity } from '../model/identity';

/** Shown in place of a page that belongs to another role. Switching keeps the address. */
export function SwitchRolePrompt({ role }: { role: Role }) {
  const options: Identity[] =
    role === 'buyer' ? BUYERS.map((buyer) => ({ role: 'buyer', buyer })) : [{ role }];

  return (
    <PageMessage
      title={texts.access.wrongRoleTitle}
      description={texts.access.wrongRole(texts.roles[role])}
    >
      <div className="flex flex-wrap gap-3">
        {options.map((identity) => {
          const name =
            identity.role === 'buyer' ? texts.buyers[identity.buyer] : texts.roles[identity.role];
          return (
            <Button key={name} onClick={() => enterAs(identity)}>
              {texts.access.switchTo(name)}
            </Button>
          );
        })}
      </div>
    </PageMessage>
  );
}
