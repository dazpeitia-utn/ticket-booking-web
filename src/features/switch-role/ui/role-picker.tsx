import { useNavigate } from 'react-router';

import { BUYERS } from '@/entities/session';
import { texts } from '@/shared/i18n';
import { Button } from '@/shared/ui';

import { enterAs, homeOf, type Identity } from '../model/identity';

export function RolePicker() {
  const navigate = useNavigate();

  function choose(identity: Identity) {
    enterAs(identity);
    void navigate(homeOf(identity.role));
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <section className="flex flex-col gap-4 rounded-lg border bg-card p-6">
        <div>
          <h2>{texts.home.buyersTitle}</h2>
          <p className="text-muted-foreground">{texts.home.buyersDescription}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {BUYERS.map((buyer) => (
            <Button
              key={buyer}
              size="lg"
              aria-label={texts.home.enterAs(texts.buyers[buyer])}
              onClick={() => choose({ role: 'buyer', buyer })}
            >
              {texts.buyers[buyer]}
            </Button>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">{texts.home.twoTabs}</p>
      </section>
      <section className="flex flex-col gap-4 rounded-lg border bg-card p-6">
        <div>
          <h2>{texts.home.staffTitle}</h2>
          <p className="text-muted-foreground">{texts.home.staffDescription}</p>
        </div>
        <ul className="flex flex-col gap-4">
          {(['organizer', 'operator'] as const).map((role) => (
            <li key={role} className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <Button
                size="lg"
                variant="outline"
                aria-label={texts.home.enterAs(texts.roles[role])}
                onClick={() => choose({ role })}
              >
                {texts.roles[role]}
              </Button>
              <span className="text-sm text-muted-foreground">
                {texts.home[`${role}Description`]}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
