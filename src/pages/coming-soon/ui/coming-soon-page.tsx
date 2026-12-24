import { texts } from '@/shared/i18n';
import { PageMessage } from '@/shared/ui';

export function ComingSoonPage({ screen }: { screen: string }) {
  return (
    <PageMessage
      title={texts.comingSoon.title(screen)}
      description={texts.comingSoon.description}
    />
  );
}
