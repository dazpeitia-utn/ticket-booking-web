import createClient from 'openapi-fetch';

import { env } from '@/shared/config';

import { ConnectionError, hasErrorCode, toApiError } from './errors';
import type { components, paths } from './schema.gen';

export type Schemas = components['schemas'];

const TIMEOUT_MS = 10_000;

type Credentials = {
  getToken: () => string | null;
  /** The backend does not accept the current token any more. */
  onRejected: () => void;
};

let credentials: Credentials = { getToken: () => null, onRejected: () => undefined };

/** Tells the client who the user is. This layer cannot read the session by itself. */
export function setCredentials(next: Credentials) {
  credentials = next;
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

/** Typed client for public endpoints. It never sends the token. */
export const api = createClient<paths>({
  baseUrl: env.apiUrl,
  fetch: (request) => send(request, withTimeout(request)),
});

/**
 * The same for endpoints that need a user. It adds the token of the session, unless the request
 * brings another one.
 */
export const userApi = createClient<paths>({
  baseUrl: env.apiUrl,
  fetch: (request) => sendAsUser(request, withTimeout(request)),
});

function withTimeout(request: Request): AbortSignal {
  return AbortSignal.any([request.signal, AbortSignal.timeout(TIMEOUT_MS)]);
}

async function send(request: Request, signal: AbortSignal): Promise<Response> {
  try {
    return await fetch(request, { signal });
  } catch (error) {
    if (request.signal.aborted) throw error; // The caller left. It is not a failure.
    throw new ConnectionError('The backend did not answer', { cause: error });
  }
}

async function sendAsUser(request: Request, signal: AbortSignal): Promise<Response> {
  const token = credentials.getToken();
  if (token !== null && !request.headers.has('Authorization')) {
    request.headers.set('Authorization', bearer(token).Authorization);
  }
  const response = await send(request, signal);
  if (response.status === 401) {
    const error = toApiError(response, await readJson(response.clone()));
    // A late answer to an old token says nothing about the session of now.
    const current = credentials.getToken();
    const isCurrent =
      current !== null && request.headers.get('Authorization') === bearer(current).Authorization;
    if (isCurrent && hasErrorCode(error, 'unauthorized')) credentials.onRejected();
  }
  return response;
}

function readJson(response: Response): Promise<unknown> {
  return response.json().catch(() => null);
}

type Result<T> = { data?: T; error?: unknown; response: Response };

/** Returns the body of a good answer and throws an `ApiError` for the rest. */
export async function unwrap<T>(request: Promise<Result<T>>): Promise<T> {
  const { data, error, response } = await request;
  if (!response.ok) throw toApiError(response, error);
  return data as T;
}

/** Opens a live stream as the user. It has no timeout. */
export async function openStream(
  path: string,
  signal: AbortSignal,
): Promise<ReadableStream<Uint8Array>> {
  const response = await sendAsUser(
    new Request(`${env.apiUrl}${path}`, { headers: { Accept: 'text/event-stream' }, signal }),
    signal,
  );
  if (!response.ok) throw toApiError(response, await readJson(response));
  if (!response.body) throw new ConnectionError('The stream has no body');
  return response.body;
}
