import { act, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';

import { startSession, useSessionStore } from '@/entities/session';
import {
  EVENT,
  EVENT_ID,
  makeDeadLetter,
  makeReview,
  makeSeats,
  makeSession,
  ORDER_ID,
} from '@tests/fixtures';
import { renderApp } from '@tests/render-app';
import { answerWithError, API, server } from '@tests/server';

const enter = (role: 'ORGANIZER' | 'OPERATOR') =>
  startSession(makeSession({ user_id: 'staff', role }));
const refresh = () => act(() => vi.advanceTimersByTimeAsync(5_100));

describe('organizer', () => {
  async function fillForm(answer: () => Response) {
    let sent: unknown;
    let token: string | null = null;
    server.use(
      http.post(`${API}/v1/admin/events`, async ({ request }) => {
        sent = await request.json();
        token = request.headers.get('Authorization');
        return answer();
      }),
    );
    enter('ORGANIZER');
    const app = renderApp('/organizer');
    await app.user.type(await screen.findByLabelText('Nombre'), 'Ópera');
    await app.user.type(screen.getByLabelText('Fecha y hora'), '2099-03-01T21:00');
    return { ...app, request: () => ({ sent, token }) };
  }

  test('creates an event and opens its sales', async () => {
    const { user, router, request } = await fillForm(() =>
      HttpResponse.json(EVENT, { status: 201 }),
    );
    const rows = screen.getByLabelText('Filas');
    await user.clear(rows);
    expect(screen.getByText(/Completá las filas/)).toBeVisible();
    await user.type(rows, '3');
    expect(screen.getByText(/30 asientos, de A-01 a C-10/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Crear evento' }));
    expect(await screen.findByRole('heading', { name: EVENT.name })).toBeVisible();
    expect(router.state.location.pathname).toBe(`/organizer/events/${EVENT_ID}`);
    expect(request()).toEqual({
      token: 'Bearer token-of-staff',
      sent: {
        name: 'Ópera',
        starts_at: new Date(2099, 2, 1, 21).toISOString(),
        rows: 3,
        seats_per_row: 10,
        price_cents: 1_000_000,
      },
    });
  });

  test('warns that the event may exist when the answer is lost', async () => {
    const { user } = await fillForm(() => HttpResponse.error());
    await user.click(screen.getByRole('button', { name: 'Crear evento' }));
    expect(await screen.findByText(/Puede que el evento se haya creado/)).toBeVisible();
  });

  test('a session that the backend ends asks to log in again', async () => {
    const { user } = await fillForm(() => answerWithError(401, 'unauthorized'));
    await user.click(screen.getByRole('button', { name: 'Crear evento' }));
    expect(await screen.findByText(/Tu sesión terminó/)).toBeVisible();
    expect(screen.getByLabelText('Contraseña')).toBeVisible();
    expect(useSessionStore.getState().session).toBeNull();
  });

  test('shows occupancy and revenue, and keeps them when the backend stops', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    server.use(
      http.get(`${API}/v1/events/${EVENT_ID}/seats`, () =>
        HttpResponse.json(
          makeSeats({
            'A-01': { status: 'SOLD', version: 2 },
            'B-01': { status: 'HELD', version: 1 },
          }),
        ),
      ),
    );
    enter('ORGANIZER');
    renderApp(`/organizer/events/${EVENT_ID}`);
    expect(await screen.findByText('1 de 4 vendidos')).toBeVisible();
    expect(screen.getByText('Si se vende todo').nextSibling).toHaveTextContent(/\$\s200,00/);
    expect(screen.getByText('Vendido').nextSibling).toHaveTextContent(/\$\s50,00/);
    const rowA = screen.getByRole('row', { name: /^A/ });
    expect(
      within(rowA)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['1', '0', '1']);

    server.use(http.get(`${API}/v1/events/${EVENT_ID}/seats`, () => HttpResponse.error()));
    await refresh();
    await refresh();
    expect(await screen.findByText(/No podemos actualizar las ventas/)).toBeVisible();
    expect(screen.getByText('1 de 4 vendidos')).toBeVisible();
  });
});

describe('system status', () => {
  test('shows a service that is down, and does not guess without an answer', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    enter('OPERATOR');
    server.use(
      http.get(`${API}/ready`, () =>
        HttpResponse.json(
          { ready: false, services: { postgres: true, redis: false, kafka: true } },
          { status: 503 },
        ),
      ),
    );
    renderApp('/operator');
    expect(await screen.findByText(/Hay servicios caídos/)).toBeVisible();
    expect(screen.getAllByText('Funciona')).toHaveLength(2);
    expect(screen.getByText('Caído')).toBeVisible();
    expect(screen.getByRole('link', { name: /Swagger UI/ })).toHaveAttribute('href', `${API}/docs`);

    server.use(http.get(`${API}/ready`, () => HttpResponse.error()));
    await refresh();
    expect(await screen.findByText(/El servidor no responde/)).toBeVisible();
    expect(screen.getAllByText('Sin datos')).toHaveLength(3);
  });
});

describe('failed messages', () => {
  function serveDeadLetters(answer: () => Response) {
    const calls: string[] = [];
    let pending = [makeDeadLetter()];
    server.use(
      http.get(`${API}/v1/admin/dead-letters`, ({ request }) => {
        const status = new URL(request.url).searchParams.get('status');
        return HttpResponse.json(
          status === 'PENDING'
            ? pending
            : [makeDeadLetter({ status: 'DISCARDED', payload: '<img src=x onerror=alert(1)>' })],
        );
      }),
      http.post(`${API}/v1/admin/dead-letters/:id/:action`, ({ params }) => {
        calls.push(`${String(params.action)} ${String(params.id)}`);
        const response = answer();
        if (response.status !== 503) pending = [];
        return response;
      }),
    );
    enter('OPERATOR');
    return calls;
  }
  const done = () => new HttpResponse(null, { status: 204 });

  test('shows the details, and explains the effect before discarding', async () => {
    const calls = serveDeadLetters(done);
    const { user } = renderApp('/operator/dead-letters');
    expect(await screen.findByText('ticket.payment.requested')).toBeVisible();
    expect(screen.getByText('Offset').nextSibling).toHaveTextContent('41');

    await user.click(screen.getByRole('button', { name: 'Descartar' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(dialog).toHaveTextContent(/No cambia el pedido ni libera el asiento/);
    await user.click(within(dialog).getByRole('button', { name: 'Volver' }));
    expect(calls).toEqual([]);
    expect(screen.getByRole('button', { name: 'Descartar' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Descartar' }));
    await user.click(await screen.findByRole('button', { name: 'Descartar mensaje' }));
    expect(calls).toEqual(['discard dead-1']);
    expect(await screen.findByText(/Descartamos el mensaje/)).toHaveFocus();
    expect(await screen.findByText('No hay mensajes pendientes.')).toBeVisible();
  });

  test('refreshes the list when somebody else was faster', async () => {
    const calls = serveDeadLetters(() => answerWithError(409, 'dead_letter_already_handled'));
    const { user } = renderApp('/operator/dead-letters');
    await user.click(await screen.findByRole('button', { name: 'Reenviar' }));
    await user.click(await screen.findByRole('button', { name: 'Reenviar mensaje' }));
    expect(await screen.findByText(/Alguien ya había resuelto este mensaje/)).toBeVisible();
    expect(await screen.findByText('No hay mensajes pendientes.')).toBeVisible();
    expect(calls).toEqual(['replay dead-1']);
  });

  test('keeps the dialog open after a temporary failure', async () => {
    serveDeadLetters(() => answerWithError(503, 'service_unavailable'));
    const { user } = renderApp('/operator/dead-letters');
    await user.click(await screen.findByRole('button', { name: 'Reenviar' }));
    await user.click(await screen.findByRole('button', { name: 'Reenviar mensaje' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('El servicio no está disponible');
    expect(screen.getByRole('button', { name: 'Reenviar mensaje' })).toBeEnabled();
  });

  test('filters by status, and shows HTML in a message as text', async () => {
    serveDeadLetters(done);
    const { user, router, container } = renderApp('/operator/dead-letters');
    await user.click(await screen.findByRole('link', { name: 'Descartados' }));
    expect(await screen.findByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Reenviar' })).not.toBeInTheDocument();
    expect(router.state.location.search).toBe('?status=DISCARDED');
  });
});

describe('payments in review', () => {
  function serveReviews(answer: (body: string) => Response) {
    const calls: string[] = [];
    let reviews = [makeReview()];
    server.use(
      http.get(`${API}/v1/admin/payment-reviews`, () => HttpResponse.json(reviews)),
      http.post(
        `${API}/v1/admin/payment-reviews/${ORDER_ID}/:action`,
        async ({ params, request }) => {
          const body = await request.text();
          calls.push(`${String(params.action)} ${body}`);
          const response = answer(body);
          if (!body.includes('used')) reviews = [];
          return response;
        },
      ),
    );
    enter('OPERATOR');
    return calls;
  }

  test('confirms with the reference of the charge', async () => {
    const calls = serveReviews((body) =>
      body.includes('used')
        ? answerWithError(409, 'gateway_ref_used')
        : HttpResponse.json(makeReview().order),
    );
    const { user } = renderApp('/operator/payment-reviews');
    expect(await screen.findByText('payment-1')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Confirmar el pago' }));
    const submit = await screen.findByRole('button', { name: 'Confirmar y vender' });
    await user.click(submit);
    expect(await screen.findByText('Escribí la referencia del cobro.')).toBeVisible();
    expect(calls).toEqual([]);

    const reference = screen.getByLabelText('Referencia del cobro');
    await user.type(reference, 'used');
    await user.click(submit);
    expect(await screen.findByText(/Otro pago ya tiene esa referencia/)).toBeVisible();

    await user.clear(reference);
    await user.type(reference, ' ch_1 {Enter}');
    expect(await screen.findByText(/El asiento quedó vendido/)).toHaveFocus();
    expect(calls.at(-1)).toBe('confirm {"gateway_ref":"ch_1"}');
    expect(await screen.findByText('No hay pagos en revisión.')).toBeVisible();
  });

  test('cancels only after a warning', async () => {
    const calls = serveReviews(() => HttpResponse.json(makeReview().order));
    const { user } = renderApp('/operator/payment-reviews');
    await user.click(await screen.findByRole('button', { name: 'Cancelar el pedido' }));
    expect(await screen.findByRole('alertdialog')).toHaveTextContent(/no se puede deshacer/);
    await user.click(screen.getByRole('button', { name: 'Cancelar y liberar' }));
    expect(await screen.findByText(/El asiento quedó libre/)).toBeVisible();
    expect(calls).toEqual(['cancel ']);
  });

  test('explains when the order is no longer in review', async () => {
    serveReviews(() => answerWithError(409, 'invalid_state'));
    const { user } = renderApp('/operator/payment-reviews');
    await user.click(await screen.findByRole('button', { name: 'Cancelar el pedido' }));
    await user.click(await screen.findByRole('button', { name: 'Cancelar y liberar' }));
    expect(await screen.findByText(/ya no está en revisión/)).toBeVisible();
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
  });
});
