import { Link } from 'react-router';

import { routes } from '@/shared/config';
import { texts } from '@/shared/i18n';
import { Button, PageMessage } from '@/shared/ui';

export function NotFoundPage() {
  return (
    <PageMessage title={texts.notFound.title} description={texts.notFound.description}>
      <Button asChild>
        <Link to={routes.home}>{texts.app.backHome}</Link>
      </Button>
    </PageMessage>
  );
}
