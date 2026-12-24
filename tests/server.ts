import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

import type { Schemas } from '@/shared/api';

import { EVENT, EVENT_ID, makeError, makeSeats, makeSession } from './fixtures';

export const API = 'http://localhost:8000';

export const server = setupServer(
  http.post(`${API}/v1/auth/guest`, () =>
    HttpResponse.json(makeSession({ user_id: crypto.randomUUID(), email: null }), { status: 201 }),
  ),
  http.get(`${API}/v1/admin/dead-letters`, ({ request }) => forUser(request, [])),
  http.get(`${API}/ready`, () =>
    HttpResponse.json({ ready: true, services: { postgres: true, redis: true, kafka: true } }),
  ),
  http.get(`${API}/v1/events`, () => HttpResponse.json([EVENT])),
  http.get(`${API}/v1/events/${EVENT_ID}`, () => HttpResponse.json(EVENT)),
  http.get(`${API}/v1/events/${EVENT_ID}/seats`, () => HttpResponse.json(makeSeats())),
  http.get(`${API}/v1/orders`, ({ request }) => forUser(request, [])),
);

function forUser(request: Request, body: unknown[]) {
  return request.headers.has('Authorization')
    ? HttpResponse.json(body)
    : answerWithError(401, 'unauthorized');
}

export function answerWithError(status: number, code: string, headers: HeadersInit = {}) {
  return HttpResponse.json(makeError(code), { status, headers });
}

const failureCodes: Record<number, string> = { 401: 'unauthorized', 404: 'order_not_found' };

/** A backend with one order. The test changes it and pushes changes to the open streams. */
export function serveOrder(initial: Schemas['OrderResponse']) {
  const encoder = new TextEncoder();
  const open = new Set<ReadableStreamDefaultController<Uint8Array>>();
  const backend = {
    order: initial,
    streamStatus: 200,
    pollStatus: 200,
    streamRequests: 0,
    pollRequests: 0,
    tokens: new Set<string | null>(),
    openStreams: () => open.size,
    push(order: Schemas['OrderResponse']) {
      backend.order = order;
      // Like the backend, the stream has no queue position.
      const data = JSON.stringify({ ...order, queue_position: null });
      const message = `id: ${order.version}\nevent: order\ndata: ${data}\n\n`;
      for (const controller of open) controller.enqueue(encoder.encode(message));
    },
    closeStreams() {
      for (const controller of open) controller.close();
      open.clear();
    },
  };
  const path = `${API}/v1/orders/${initial.order_id}`;
  const failure = (status: number) =>
    HttpResponse.json(makeError(failureCodes[status] ?? 'service_unavailable'), {
      status,
    });

  server.use(
    http.get(path, ({ request }) => {
      backend.pollRequests += 1;
      backend.tokens.add(request.headers.get('Authorization'));
      return backend.pollStatus === 200
        ? HttpResponse.json(backend.order)
        : failure(backend.pollStatus);
    }),
    http.get(`${path}/stream`, ({ request }) => {
      backend.streamRequests += 1;
      backend.tokens.add(request.headers.get('Authorization'));
      if (backend.streamStatus !== 200) return failure(backend.streamStatus);
      let own: ReadableStreamDefaultController<Uint8Array>;
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          own = controller;
          open.add(controller);
          request.signal.addEventListener('abort', () => open.delete(controller));
          const data = JSON.stringify({ ...backend.order, queue_position: null });
          controller.enqueue(encoder.encode(`id: 0\nevent: order\ndata: ${data}\n\n`));
        },
        cancel: () => void open.delete(own),
      });
      return new HttpResponse(body, { headers: { 'Content-Type': 'text/event-stream' } });
    }),
  );
  return backend;
}
