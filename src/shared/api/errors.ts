import { z } from 'zod';

/** Codes documented by the backend. Its schema types them as text, so new ones can appear. */
export type KnownErrorCode =
  | 'unauthorized'
  | 'invalid_credentials'
  | 'forbidden'
  | 'email_taken'
  | 'demo_mode_disabled'
  | 'event_not_found'
  | 'seat_not_found'
  | 'order_not_found'
  | 'dead_letter_not_found'
  | 'seat_unavailable'
  | 'idempotency_key_reused'
  | 'invalid_state'
  | 'gateway_ref_used'
  | 'reservation_expired'
  | 'dead_letter_already_handled'
  | 'invalid_request'
  | 'rate_limited'
  | 'service_unavailable';

const errorBodySchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.array(z.object({ field: z.string(), message: z.string() })).default([]),
});

export type ErrorDetail = z.infer<typeof errorBodySchema>['details'][number];

type ApiErrorFields = {
  status: number;
  code: string;
  message: string;
  details: ErrorDetail[];
  retryAfterSeconds: number | null;
};

/** The backend answered with an error. Decide by `code`, never by `message`. */
export class ApiError extends Error {
  override readonly name = 'ApiError';
  readonly status: number;
  readonly code: string;
  readonly details: ErrorDetail[];
  readonly retryAfterSeconds: number | null;

  constructor({ status, code, message, details, retryAfterSeconds }: ApiErrorFields) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

/** No answer arrived, so the result of the request is unknown. */
export class ConnectionError extends Error {
  override readonly name = 'ConnectionError';
}

export function parseRetryAfter(header: string | null): number | null {
  return header !== null && /^\d+$/.test(header) ? Number(header) : null;
}

export function toApiError(response: Pick<Response, 'status' | 'headers'>, body: unknown) {
  const parsed = errorBodySchema.safeParse(body);
  return new ApiError({
    status: response.status,
    retryAfterSeconds: parseRetryAfter(response.headers.get('Retry-After')),
    // A proxy in the middle can answer with its own page.
    ...(parsed.success
      ? parsed.data
      : { code: 'unknown', message: `HTTP ${response.status}`, details: [] }),
  });
}

export function hasErrorCode(error: unknown, ...codes: KnownErrorCode[]): error is ApiError {
  return error instanceof ApiError && (codes as string[]).includes(error.code);
}

/** Whether the same request can work later without changing it. */
export function isTemporary(error: unknown): boolean {
  return error instanceof ConnectionError || (error instanceof ApiError && error.status >= 500);
}
