import { ApiError, ConnectionError } from '@/shared/api';

import { texts } from './es-ar';

export function describeError(error: unknown): string {
  if (error instanceof ConnectionError) return texts.errors.noConnection;
  if (error instanceof ApiError) {
    return error.status === 503
      ? texts.errors.unavailable
      : (texts.errors.codes[error.code] ?? texts.errors.unexpected(error.code));
  }
  return texts.errors.unexpected('app');
}
