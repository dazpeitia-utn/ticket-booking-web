import { act, screen, waitFor, within } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { startSession } from '@/entities/session';
import {
  EVENT,
  EVENT_ID,
  makeOrder,
  makeSeats,
  makeSession,
  makeSummary,
  ORDER_ID,
} from '@tests/fixtures';
import { renderApp } from '@tests/render-app';
import { answerWithError, API, server, serveOrder } from '@tests/server';

const eventPage = `/events/${EVENT_ID}`;
const seat = (name: RegExp) => screen.findByRole('button', { name });

beforeEach(() => startSession(makeSession()));

/** Answers each booking with the next response, and records the keys. */
function serveBookings(...answers: (() => Response)[]) {
  const keys: (string | null)[] = [];
  server.use(
    http.post(`${API}/v1/bookings`, ({ request }) => {
      keys.push(request.headers.get('Idempotency-Key'));
      return (answers.length > 1 ? answers.shift()! : answers[0]!)();
    }),
  );
  return keys;
}
const accepted = () => HttpResponse.json(makeOrder(), { status: 202 });

function serveSeats(initial: ReturnType<typeof makeSeats>) {
  const backend = { seats: initial, requests: 0 };
  server.use(
    http.get(`${API}/v1/events/${EVENT_ID}/seats`, () => {
      backend.requests += 1;
      return HttpResponse.json(backend.seats);
    }),
  );
  return backend;
}

describe('events', () => {
  test('shows availability and finds events by name', async () => {
    server.use(
      http.get(`${API}/v1/events`, () =>
        HttpResponse.json([EVENT, { ...EVENT, event_id: 'other', name: 'Ópera' }]),
      ),
      http.get(`${API}/v1/events/other/seats`, () => answerWithError(503, 'service_unavailable')),
    );
    const { user } = renderApp('/events');
    expect(await screen.findByText('4 de 4 asientos disponibles')).toBeVisible();
    expect(await screen.findByText('No pudimos consultar los asientos.')).toBeVisible();
    await user.type(screen.getByLabelText('Buscar por nombre'), 'opera');
    expect(screen.queryByRole('link', { name: EVENT.name })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ópera' })).toBeVisible();
    await user.type(screen.getByLabelText('Buscar por nombre'), 'x');
    expect(screen.getByText('Ningún evento se llama "operax".')).toBeVisible();
  });
});

describe('seat map', () => {
  test('works with the keyboard and has one tab stop', async () => {
    const { user } = renderApp(eventPage);
    (await seat(/A-01/)).focus();
    await user.keyboard('{ArrowDown}{ArrowRight}');
    expect(await seat(/B-02/)).toHaveFocus();
    expect(
      screen.getAllByRole('gridcell').filter((cell) => cell.querySelector('[tabindex="0"]')),
    ).toHaveLength(1);
    await user.keyboard('{Enter}');
    expect(await seat(/Asiento B-02, elegido/)).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Reservar B-02' })).toBeEnabled();
  });

  test('shows what other people do, and does not sell a seat that they took', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const backend = serveSeats(makeSeats());
    const { user } = renderApp(eventPage);
    await user.click(await seat(/A-01/));
    backend.seats = makeSeats({
      'A-01': { status: 'HELD', version: 1 },
      'B-01': { status: 'SOLD', version: 2 },
    });
    await act(() => vi.advanceTimersByTimeAsync(2_600));
    expect(await seat(/Asiento A-01, reservado/)).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('Cambios de otras personas: 1 reservado, 1 vendido.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Reservar A-01' })).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent('El asiento A-01 ya no está disponible');
    // Selecting a taken seat does nothing.
    await user.click(await seat(/B-01/));
    expect(screen.queryByRole('button', { name: 'Reservar B-01' })).not.toBeInTheDocument();
  });

  test('keeps the last map and says so when the backend stops answering', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderApp(eventPage);
    await seat(/A-01/);
    server.use(http.get(`${API}/v1/events/${EVENT_ID}/seats`, () => HttpResponse.error()));
    await act(() => vi.advanceTimersByTimeAsync(3_000));
    expect(await screen.findByText(/No podemos actualizar el mapa/)).toBeVisible();
    expect(await seat(/A-01/)).toBeVisible();
  });

  test('an unknown event has its own message', async () => {
    server.use(
      http.get(`${API}/v1/events/nope`, () => answerWithError(422, 'invalid_request')),
      http.get(`${API}/v1/events/nope/seats`, () => answerWithError(422, 'invalid_request')),
    );
    renderApp('/events/nope');
    expect(await screen.findByText('No encontramos este evento')).toBeVisible();
  });

  test('a user with an active order goes to it instead of buying again', async () => {
    server.use(
      http.get(`${API}/v1/orders`, () =>
        HttpResponse.json([makeSummary({ status: 'CONFIRMED', version: 3 })]),
      ),
    );
    serveSeats(makeSeats({ 'A-01': { status: 'SOLD', version: 2 } }));
    renderApp(eventPage);
    expect(await screen.findByRole('link', { name: 'Ver mi pedido' })).toHaveAttribute(
      'href',
      `/orders/${ORDER_ID}`,
    );
    expect(await seat(/Asiento A-01, tuyo/)).toBeVisible();
  });
});

describe('booking', () => {
  test('books a seat and opens its order', async () => {
    serveOrder(makeOrder({ queue_position: 2 }));
    const keys = serveBookings(accepted);
    const { user, router } = renderApp(eventPage);
    await user.click(await seat(/A-01/));
    await user.click(screen.getByRole('button', { name: 'Reservar A-01' }));
    expect(await screen.findByRole('heading', { name: 'Tu pedido' })).toBeVisible();
    expect(router.state.location.pathname).toBe(`/orders/${ORDER_ID}`);
    expect(keys).toHaveLength(1);
    expect(localStorage.getItem('ticketing.attempts')).toBe('[]');
  });

  test('a lost seat explains it, refreshes the map and uses a new key next time', async () => {
    const backend = serveSeats(makeSeats());
    const keys = serveBookings(() => answerWithError(409, 'seat_unavailable'));
    const { user } = renderApp(eventPage);
    await user.click(await seat(/A-01/));
    const before = backend.requests;
    await user.click(screen.getByRole('button', { name: 'Reservar A-01' }));
    expect(await screen.findByText(/Otra persona se quedó con ese asiento/)).toBeVisible();
    await waitFor(() => expect(backend.requests).toBeGreaterThan(before));
    await user.click(screen.getByRole('button', { name: 'Reservar A-01' }));
    await waitFor(() => expect(keys).toHaveLength(2));
    expect(keys[0]).not.toBe(keys[1]);
  });

  test('shows how long to wait after too many requests, and then continues', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    serveOrder(makeOrder());
    const keys = serveBookings(
      () => answerWithError(429, 'rate_limited', { 'Retry-After': '5' }),
      accepted,
    );
    const { user } = renderApp(eventPage);
    await user.click(await seat(/A-01/));
    await user.click(screen.getByRole('button', { name: 'Reservar A-01' }));
    expect(await screen.findByText(/Volvemos a intentar en 5 s/)).toBeVisible();
    await act(() => vi.advanceTimersByTimeAsync(2_000));
    expect(screen.getByText(/Volvemos a intentar en 3 s/)).toBeVisible();
    await act(() => vi.advanceTimersByTimeAsync(3_500));
    expect(await screen.findByRole('heading', { name: 'Tu pedido' })).toBeVisible();
    expect(keys[0]).toBe(keys[1]);
  });

  test('without an answer, it repeats with the same key and then lets the user decide', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    serveOrder(makeOrder());
    const lost = () => HttpResponse.error();
    const keys = serveBookings(lost, lost, lost, lost, accepted);
    const { user } = renderApp(eventPage);
    await user.click(await seat(/A-01/));
    await user.click(screen.getByRole('button', { name: 'Reservar A-01' }));
    expect(await screen.findByText(/Reintento 1 de 3/)).toBeVisible();
    await act(() => vi.advanceTimersByTimeAsync(12_000));
    expect(await screen.findByText('No sabemos si se reservó el asiento A-01')).toBeVisible();
    expect(keys).toHaveLength(4);
    await user.click(screen.getByRole('button', { name: 'Repetir el pedido' }));
    expect(await screen.findByRole('heading', { name: 'Tu pedido' })).toBeVisible();
    expect(new Set(keys).size).toBe(1);
  });

  test.each([
    ['a recent purchase continues alone, even if its order is already in the list', 5_000, true],
    ['an old one waits for the user', 10 * 60_000, false],
  ])('after a reload, %s', async (_, age, continues) => {
    serveOrder(makeOrder());
    const keys: (string | null)[] = [];
    server.use(
      http.post(`${API}/v1/bookings`, async ({ request }) => {
        keys.push(request.headers.get('Idempotency-Key'));
        await delay(100); // The list of orders arrives first.
        return accepted();
      }),
    );
    localStorage.setItem(
      'ticketing.attempts',
      JSON.stringify([
        {
          idempotencyKey: 'saved-key',
          userId: makeSession().user.user_id,
          eventId: EVENT_ID,
          seatId: makeOrder().seat_id,
          seatLabel: 'A-01',
          createdAt: Date.now() - age,
        },
      ]),
    );
    if (continues) {
      server.use(
        http.get(`${API}/v1/orders`, () =>
          HttpResponse.json([makeSummary({ status: 'PENDING_PAYMENT', version: 1 })]),
        ),
      );
    }
    const { user } = renderApp(eventPage);
    if (!continues) {
      await user.click(await screen.findByRole('button', { name: 'Repetir el pedido' }));
    }
    expect(await screen.findByRole('heading', { name: 'Tu pedido' })).toBeVisible();
    expect(keys).toEqual(['saved-key']);
  });
});

describe('payment', () => {
  const held = (secondsLeft: number) =>
    makeOrder({
      status: 'PENDING_PAYMENT',
      version: 1,
      expires_at: new Date(Date.now() + secondsLeft * 1_000).toISOString(),
    });
  const servePayment = (answer: (body: string) => Response) =>
    server.use(
      http.post(`${API}/v1/orders/${ORDER_ID}/payment`, async ({ request }) =>
        answer(await request.text()),
      ),
    );
  const processing = makeOrder({ status: 'PAYMENT_PROCESSING', version: 2 });

  test('pays and shows the history of the order', async () => {
    const backend = serveOrder(held(90));
    let body = 'not sent';
    servePayment((text) => {
      body = text;
      return HttpResponse.json(processing, { status: 202 });
    });
    const { user } = renderApp(`/orders/${ORDER_ID}`);
    expect(await screen.findByRole('timer')).toHaveTextContent(/^1:(30|29)$/);
    await user.click(await screen.findByRole('button', { name: /^Pagar \$\s50,00$/ }));
    expect(await screen.findByText('Estamos cobrando', { exact: false })).toBeVisible();
    expect(body).toBe('');
    expect(screen.queryByRole('button', { name: /Pagar/ })).not.toBeInTheDocument();
    act(() => backend.push(makeOrder({ status: 'CONFIRMED', version: 3 })));
    expect(await screen.findByRole('link', { name: 'Ver mis entradas' })).toBeVisible();
    const history = screen.getAllByRole('list').at(-1)!;
    expect(
      within(history)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual([
      expect.stringContaining('Falta pagar'),
      expect.stringContaining('Procesando el pago'),
      expect.stringContaining('Confirmado'),
    ]);
  });

  test('sends the result chosen for the demo, and explains when it is not allowed', async () => {
    serveOrder(held(90));
    let body = '';
    servePayment((text) => {
      body = text;
      return answerWithError(403, 'demo_mode_disabled');
    });
    const { user } = renderApp(`/orders/${ORDER_ID}`);
    await user.selectOptions(await screen.findByLabelText(/Elegir el resultado/), 'Rechazado');
    await user.click(screen.getByRole('button', { name: /^Pagar/ }));
    expect(await screen.findByText(/no permite elegir el resultado/)).toBeVisible();
    expect(JSON.parse(body)).toEqual({ scenario: 'DECLINED' });
  });

  test('paying twice shows the order instead of an error', async () => {
    const backend = serveOrder(held(90));
    servePayment(() => {
      backend.order = processing;
      return answerWithError(409, 'invalid_state');
    });
    const { user } = renderApp(`/orders/${ORDER_ID}`);
    await user.click(await screen.findByRole('button', { name: /^Pagar/ }));
    expect(await screen.findByText('Estamos cobrando', { exact: false })).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('at zero, it asks the backend instead of assuming that the order expired', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const backend = serveOrder(held(-5)); // The clock of this device is ahead.
    renderApp(`/orders/${ORDER_ID}`);
    expect(await screen.findByText(/tu pedido sigue vigente/)).toBeVisible();
    expect(screen.getByRole('button', { name: /^Pagar/ })).toBeEnabled();
    expect(screen.queryByText('Vencido')).not.toBeInTheDocument();
    backend.order = makeOrder({ status: 'EXPIRED', version: 2 });
    await act(() => vi.advanceTimersByTimeAsync(2_100));
    expect(await screen.findByRole('link', { name: 'Elegir otro asiento' })).toHaveAttribute(
      'href',
      eventPage,
    );
  });

  test('a second order leads to the active one', async () => {
    serveOrder(makeOrder({ status: 'REJECTED', version: 1, reason: 'ACTIVE_ORDER_EXISTS' }));
    server.use(
      http.get(`${API}/v1/orders`, () =>
        HttpResponse.json([makeSummary({ order_id: 'first', status: 'CONFIRMED', version: 3 })]),
      ),
    );
    renderApp(`/orders/${ORDER_ID}`);
    expect(await screen.findByRole('link', { name: 'Ver el pedido que ya tenés' })).toHaveAttribute(
      'href',
      '/orders/first',
    );
  });
});

describe('my tickets', () => {
  test('lists the orders with their ids and keys', async () => {
    server.use(
      http.get(`${API}/v1/orders`, () =>
        HttpResponse.json([makeSummary({ status: 'CONFIRMED', version: 3 })]),
      ),
    );
    const { user } = renderApp('/tickets');
    expect(await screen.findByText('Confirmado')).toBeVisible();
    await user.click(screen.getByText('Datos técnicos'));
    expect(screen.getByText(ORDER_ID)).toBeInTheDocument();
    expect(screen.getByText('key-1')).toBeInTheDocument();
  });

  test('tells a guest when the access ends', async () => {
    startSession(makeSession({ email: null }));
    server.use(http.get(`${API}/v1/orders`, () => HttpResponse.json([makeSummary()])));
    renderApp('/tickets');
    expect(await screen.findByText(/perdés el acceso a estos pedidos/)).toBeVisible();
  });

  test('has an empty state', async () => {
    renderApp('/tickets');
    expect(await screen.findByText(/Todavía no compraste nada/)).toBeVisible();
  });
});
