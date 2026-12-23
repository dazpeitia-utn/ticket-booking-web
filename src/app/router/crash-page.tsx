import { texts } from '@/shared/i18n';
import { Button, PageMessage } from '@/shared/ui';

/** Replaces the page when rendering fails. */
export function CrashPage() {
  return (
    <main className="mx-auto max-w-6xl px-4">
      <PageMessage title={texts.errors.crashTitle} description={texts.errors.crashDescription}>
        <Button onClick={() => window.location.reload()}>{texts.errors.reload}</Button>
      </PageMessage>
    </main>
  );
}
