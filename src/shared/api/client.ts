import createClient from 'openapi-fetch';

import { env } from '@/shared/config';

import { ConnectionError, toApiError } from './errors';
import type { components, paths } from './schema.gen';

export type Schemas = components['schemas'];

const TIMEOUT_MS = 10_000;

/** Typed client for JSON endpoints. The live stream uses `openStream`, which has no timeout. */
export const api = createClient<paths>({
  baseUrl: env.apiUrl,
  fetch: (request) =>
    send(request, AbortSignal.any([request.signal, AbortSignal.timeout(TIMEOUT_MS)])),
});

async function send(request: Request, signal: AbortSignal): Promise<Response> {
  try {
    return await fetch(request, { signal });
  } catch (error) {
    if (request.signal.aborted) throw error; // The caller left. It is not a failure.
    throw new ConnectionError('The backend did not answer', { cause: error });
  }
}

type Result<T> = { data?: T; error?: unknown; response: Response };

/** Returns the body of a good answer and throws an `ApiError` for the rest. */
export async function unwrap<T>(request: Promise<Result<T>>): Promise<T> {
  const { data, error, response } = await request;
  if (!response.ok) throw toApiError(response, error);
  return data as T;
}

export async function openStream(
  path: string,
  headers: Record<string, string>,
  signal: AbortSignal,
): Promise<ReadableStream<Uint8Array>> {
  const response = await send(
    new Request(`${env.apiUrl}${path}`, {
      headers: { Accept: 'text/event-stream', ...headers },
      signal,
    }),
    signal,
  );
  if (!response.ok) throw toApiError(response, await response.json().catch(() => null));
  if (!response.body) throw new ConnectionError('The stream has no body');
  return response.body;
}
