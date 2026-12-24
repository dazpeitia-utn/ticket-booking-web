import { act, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, test, vi } from 'vitest';

import { startSession, useSessionStore } from '@/entities/session';
import type { Schemas } from '@/shared/api';
import { EVENT_ID, makeOrder, makeSeats, makeSession } from '@tests/fixtures';
import { renderApp } from '@tests/render-app';
import { answerWithError, API, server } from '@tests/server';

type Sent = { token: string | null; key: string; seatId: string };

/** A small backend that accepts every booking and decides when an order is first read. */
function serveLab(
  decide: (order: Schemas['OrderResponse'], sent: Sent) => Schemas['OrderResponse'],
) {
  const sent: Sent[] = [];
  const orders = new Map<string, Schemas['OrderResponse']>();
  let seats = makeSeats();
  server.use(
    http.get(`${API}/v1/events/${EVENT_ID}/seats`, () => HttpResponse.json(seats)),
    http.post(`${API}/v1/bookings`, async ({ request }) => {
      const { seat_id } = (await request.json()) as { seat_id: string };
      const booking = {
        token: request.headers.get('Authorization'),
        key: request.headers.get('Idempotency-Key') ?? '',
        seatId: seat_id,
      };
      sent.push(booking);
      const order = orders.get(booking.key) ?? makeOrder({ order_id: booking.key, seat_id });
      orders.set(booking.key, order);
      return HttpResponse.json(order, { status: 202 });
    }),
    http.get(`${API}/v1/orders/:orderId`, ({ params, request }) => {
      const booking = sent.find(({ key }) => key === params.orderId);
      const order = orders.get(String(params.orderId));
      // Like the backend, an order only exists for its owner.
      if (!order || booking?.token !== request.headers.get('Authorization'))
        return answerWithError(404, 'order_not_found');
      const decided = order.status === 'QUEUED' ? decide(order, booking) : order;
      orders.set(booking.key, decided);
      if (decided.status === 'PENDING_PAYMENT') {
        seats = seats.map((seat) =>
          seat.seat_id === decided.seat_id ? { ...seat, status: 'HELD', version: 1 } : seat,
        );
      }
      return HttpResponse.json(decided);
    }),
    http.post(`${API}/v1/orders/:orderId/payment`, ({ params }) => {
      const id = String(params.orderId);
      const paid = { ...orders.get(id)!, status: 'CONFIRMED' as const, version: 3 };
      orders.set(id, paid);
      seats = seats.map((seat) =>
        seat.seat_id === paid.seat_id ? { ...seat, status: 'SOLD', version: 2 } : seat,
      );
      return HttpResponse.json({ ...paid, status: 'PAYMENT_PROCESSING', version: 2 });
    }),
  );
  return sent;
}

const win = (order: Schemas['OrderResponse']) => ({
  ...order,
  status: 'PENDING_PAYMENT' as const,
  version: 1,
});
const lose = (order: Schemas['OrderResponse'], reason: string) => ({
  ...order,
  status: 'REJECTED' as const,
  version: 1,
  reason,
});
const start = () => screen.findByRole('button', { name: 'Empezar' });

/** The start button waits for the seat map. */
async function openLab() {
  const app = renderApp('/lab');
  await screen.findByRole('option', { name: 'A-01' });
  return app;
}

beforeEach(() => void vi.useFakeTimers({ shouldAdvanceTime: true }));

test('many people ask for one seat, one wins and pays', async () => {
  let winner: string | undefined;
  const sent = serveLab((order, { key }) =>
    (winner ??= key) === key ? win(order) : lose(order, 'SEAT_UNAVAILABLE'),
  );
  const { user } = await openLab();
  const count = screen.getByLabelText('Cantidad de personas');
  await user.clear(count);
  await user.type(count, '101');
  await user.click(await start());
  expect(await screen.findByText('Escribí un número entero entre 2 y 100.')).toBeVisible();
  expect(sent).toHaveLength(0);

  await user.clear(count);
  await user.type(count, '8');
  await user.click(screen.getByLabelText('Pagar el pedido que gane'));
  await user.click(await start());
  await act(() => vi.advanceTimersByTimeAsync(4_000));
  expect(await screen.findByText('Se cumplió')).toBeVisible();
  expect(screen.getByText('Asiento A-01: vendido')).toBeVisible();
  expect(screen.getByText('Hay 8 pedidos distintos.')).toBeVisible();
  expect(new Set(sent.map(({ token }) => token)).size).toBe(8);
});

test('a repeated request gets one order', async () => {
  const sent = serveLab(win);
  const { user } = await openLab();
  await user.click(screen.getByRole('radio', { name: /repite el mismo pedido/ }));
  await user.click(await start());
  await act(() => vi.advanceTimersByTimeAsync(3_000));
  expect(await screen.findByText('Todos los envíos recibieron el mismo pedido.')).toBeVisible();
  expect(sent).toHaveLength(15);
  expect(new Set(sent.map(({ key }) => key)).size).toBe(1);
  expect(new Set(sent.map(({ token }) => token)).size).toBe(1);
  expect(screen.getByText('Hay 1 pedido distinto.')).toBeVisible();
});

test('one person gets only one of two seats', async () => {
  let winner: string | undefined;
  serveLab((order, { key }) =>
    (winner ??= key) === key ? win(order) : lose(order, 'ACTIVE_ORDER_EXISTS'),
  );
  const { user } = await openLab();
  await user.click(screen.getByRole('radio', { name: /dos asientos/ }));
  await user.click(await start());
  await act(() => vi.advanceTimersByTimeAsync(3_000));
  expect(await screen.findByText('Se cumplió')).toBeVisible();
});

test('says so when the backend sells a seat twice', async () => {
  serveLab(win);
  const { user } = await openLab();
  await user.click(await start());
  await act(() => vi.advanceTimersByTimeAsync(3_000));
  expect(await screen.findByText('No se cumplió')).toBeVisible();
  expect(screen.getByText('Más de un pedido tiene el mismo asiento.')).toBeVisible();
});

test('does not claim a result when the backend does not answer', async () => {
  server.use(http.post(`${API}/v1/bookings`, () => HttpResponse.error()));
  const { user } = await openLab();
  await user.click(await start());
  await act(() => vi.advanceTimersByTimeAsync(3_000));
  expect(await screen.findByText('No se puede asegurar')).toBeVisible();
  expect(screen.getByText('Sin respuesta')).toBeVisible();
});

test('waits when the backend limits the guests, and then continues', async () => {
  const sent = serveLab((order) => lose(order, 'SEAT_UNAVAILABLE'));
  let created = 0;
  server.use(
    http.post(`${API}/v1/auth/guest`, () => {
      created += 1;
      return created === 3
        ? answerWithError(429, 'rate_limited', { 'Retry-After': '30' })
        : undefined;
    }),
  );
  const { user } = await openLab();
  const count = screen.getByLabelText('Cantidad de personas');
  await user.clear(count);
  await user.type(count, '4');
  await user.click(await start());
  expect(await screen.findByText('Personas listas: 3 de 4')).toBeVisible();
  expect(screen.getByText(/Seguimos en 0:(31|30|29)/)).toBeVisible();
  expect(sent).toHaveLength(0);
  await act(() => vi.advanceTimersByTimeAsync(33_000));
  expect(await screen.findByText('Hay 4 pedidos distintos.')).toBeVisible();
  expect(sent).toHaveLength(4);
});

test('explains that it needs guests, and leaves the session of the user alone', async () => {
  startSession(makeSession());
  server.use(http.post(`${API}/v1/auth/guest`, () => answerWithError(403, 'demo_mode_disabled')));
  const { user } = await openLab();
  await user.click(await start());
  expect(await screen.findByRole('alert')).toHaveTextContent(/no acepta invitados/);
  expect(await start()).toBeEnabled();
  expect(useSessionStore.getState().session?.user.id).toBe('user-ana');
});

test('needs a free seat', async () => {
  const sold = { status: 'SOLD', version: 2 } as const;
  server.use(
    http.get(`${API}/v1/events/${EVENT_ID}/seats`, () =>
      HttpResponse.json(makeSeats({ 'A-01': sold, 'A-02': sold, 'B-01': sold, 'B-02': sold })),
    ),
  );
  renderApp('/lab');
  expect(await screen.findByText(/no tiene asientos libres suficientes/)).toBeVisible();
  expect(await start()).toBeDisabled();
});

test.each([
  ['true', true],
  ['false', false],
])('with VITE_ENABLE_LAB=%s, the lab exists: %s', async (value, exists) => {
  vi.stubEnv('VITE_ENABLE_LAB', value);
  vi.resetModules();
  const { routeTree } = await import('./route-tree');
  vi.unstubAllEnvs();
  expect(routeTree[0]?.children?.some(({ path }) => path === '/lab')).toBe(exists);
});
