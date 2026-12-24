import { Button } from './button';
import { PageMessage } from './page-message';

type QueryStateProps = {
  title: string;
  /** Null while the first answer is on its way. */
  error: string | null;
  loadingLabel: string;
  retryLabel: string;
  onRetry: () => void;
};

/** The whole page while there is nothing to show yet. */
export function QueryState({ title, error, loadingLabel, retryLabel, onRetry }: QueryStateProps) {
  return error === null ? (
    <p role="status" className="py-8">
      {loadingLabel}
    </p>
  ) : (
    <PageMessage title={title} description={error}>
      <Button onClick={onRetry}>{retryLabel}</Button>
    </PageMessage>
  );
}
