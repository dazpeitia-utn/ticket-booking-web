import { act, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { startSession, useSessionStore } from '@/entities/session';
import {
  EVENT_ID,
  makeDeadLetter,
  makeOrder,
  makeSession,
  makeSummary,
  ORDER_ID,
} from '@tests/fixtures';
import { renderApp } from '@tests/render-app';
import { answerWithError, API, server, serveOrder } from '@tests/server';

const header = () => within(screen.getByRole('banner'));
const session = () => useSessionStore.getState().session;

/** Answers a login or a sign up, and records what the app sent. */
function serveEntry(path: 'login' | 'signup', answer: () => Response) {
  const sent: unknown[] = [];
  server.use(
    http.post(`${API}/v1/auth/${path}`, async ({ request }) => {
      sent.push(await request.json());
      return answer();
    }),
  );
  return sent;
}

type User = ReturnType<typeof renderApp>['user'];
async function fill(user: User, email: string, password: string, submit: string) {
  const main = within(await screen.findByRole('main'));
  await user.clear(main.getByLabelText('Email'));
  await user.type(main.getByLabelText('Email'), email);
  await user.clear(main.getByLabelText('Contraseña'));
  await user.type(main.getByLabelText('Contraseña'), password);
  await user.click(main.getByRole('button', { name: submit }));
}

describe('log in', () => {
  test('leads each role to its screens, and leaving forgets the token', async () => {
    const sent = serveEntry('login', () =>
      HttpResponse.json(makeSession({ email: 'org@example.com', role: 'ORGANIZER' })),
    );
    const { user, router } = renderApp('/');
    await user.click(header().getByRole('link', { name: 'Entrar' }));
    await fill(user, ' org@example.com ', 'a long password', 'Entrar');
    expect(await screen.findByRole('heading', { name: 'Crear un evento' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/organizer');
    expect(sent).toEqual([{ email: 'org@example.com', password: 'a long password' }]);
    expect(header().getByText('org@example.com')).toBeVisible();
    expect(header().getByRole('link', { name: 'Mis entradas' })).toBeVisible();
    expect(header().queryByRole('link', { name: 'Mensajes fallidos' })).not.toBeInTheDocument();

    await user.click(header().getByRole('button', { name: 'Salir' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(session()).toBeNull();
    expect(header().queryByRole('link', { name: 'Mis entradas' })).not.toBeInTheDocument();
  });

  test('explains what is wrong, without saying which field', async () => {
    const sent = serveEntry('login', () => answerWithError(401, 'invalid_credentials'));
    const { user } = renderApp('/login');
    await fill(user, 'ana', 'x', 'Entrar');
    expect(await screen.findByText(/Escribí un email válido/)).toBeVisible();
    expect(sent).toHaveLength(0);

    await fill(user, 'ana@example.com', 'x', 'Entrar');
    expect(await screen.findByText('El email o la contraseña no son correctos.')).toBeVisible();
    expect(screen.getByLabelText('Contraseña')).toHaveFocus();
    // It is not the end of a session.
    expect(screen.queryByText(/Tu sesión terminó/)).not.toBeInTheDocument();

    server.use(http.post(`${API}/v1/auth/login`, () => HttpResponse.error()));
    await user.click(within(screen.getByRole('main')).getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText(/No pudimos conectarnos/)).toBeVisible();
  });

  test('waits as long as the backend asks', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    serveEntry('login', () => answerWithError(429, 'rate_limited', { 'Retry-After': '90' }));
    const { user } = renderApp('/login');
    await fill(user, 'ana@example.com', 'x', 'Entrar');
    expect(await screen.findByText(/Probá de nuevo en 1:(31|30|29)/)).toBeVisible();
    const submit = within(screen.getByRole('main')).getByRole('button', { name: 'Entrar' });
    expect(submit).toBeDisabled();
    await act(() => vi.advanceTimersByTimeAsync(91_000));
    expect(submit).toBeEnabled();
    expect(screen.queryByText(/Hubo demasiados intentos/)).not.toBeInTheDocument();
  });
});

test('signs up, after checking the password and the email', async () => {
  const sent = serveEntry('signup', () => answerWithError(409, 'email_taken'));
  const { user, router } = renderApp('/signup');
  await fill(user, 'ana@example.com', 'too short', 'Crear cuenta');
  expect(await screen.findByText(/entre 10 y 128 caracteres/)).toBeVisible();
  expect(sent).toHaveLength(0);

  await fill(user, 'ana@example.com', 'long enough', 'Crear cuenta');
  expect(await screen.findByText(/Ese email ya tiene una cuenta/)).toBeVisible();
  expect(screen.getByLabelText('Email')).toHaveFocus();

  serveEntry('signup', () => HttpResponse.json(makeSession(), { status: 201 }));
  await fill(user, 'ana@example.com', 'long enough', 'Crear cuenta');
  expect(await screen.findByRole('heading', { name: 'Eventos' })).toBeVisible();
  expect(router.state.location.pathname).toBe('/events');
});

describe('guests', () => {
  test('a visitor sees the seats, enters as a guest and returns to them', async () => {
    const { user, router } = renderApp(`/events/${EVENT_ID}`);
    expect(await screen.findByRole('button', { name: /A-01/ })).toBeVisible();
    await user.click(within(screen.getByRole('main')).getByRole('link', { name: 'Entrar' }));
    // The way back survives a change of form.
    await user.click(screen.getByRole('link', { name: 'Crear cuenta' }));
    await user.click(screen.getByRole('button', { name: 'Entrar como invitado' }));
    expect(await screen.findByRole('heading', { name: 'Tu compra' })).toBeVisible();
    expect(router.state.location.pathname).toBe(`/events/${EVENT_ID}`);
    expect(header().getByText('Invitado')).toBeVisible();
  });

  test('the button goes away when the backend takes no guests', async () => {
    server.use(http.post(`${API}/v1/auth/guest`, () => answerWithError(403, 'demo_mode_disabled')));
    const { user } = renderApp('/');
    await user.click(screen.getByRole('button', { name: 'Entrar como invitado' }));
    expect(await screen.findByText(/no acepta invitados/)).toBeVisible();
    await user.click(header().getByRole('link', { name: 'Entrar' }));
    expect(screen.queryByRole('button', { name: 'Entrar como invitado' })).not.toBeInTheDocument();
  });
});

describe('a page that needs a session', () => {
  test('asks for it in its own address', async () => {
    serveEntry('login', () => HttpResponse.json(makeSession()));
    const { user, router } = renderApp('/tickets?x=1');
    await fill(user, 'ana@example.com', 'a long password', 'Entrar');
    expect(await screen.findByRole('heading', { name: 'Mis entradas' })).toBeVisible();
    expect(router.state.location).toMatchObject({ pathname: '/tickets', search: '?x=1' });
  });

  test('tells a role that is not enough, and offers another account', async () => {
    startSession(makeSession({ role: 'ORGANIZER' }));
    const { user, router } = renderApp('/operator/dead-letters');
    expect(await screen.findByText('Necesitás una cuenta con el rol Operación.')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Entrar con otra cuenta' }));
    expect(await screen.findByLabelText('Contraseña')).toBeVisible();
    expect(router.state.location.pathname).toBe('/operator/dead-letters');
  });

  test('asks again when the token expires, and the order continues after', async () => {
    startSession(makeSession());
    const backend = serveOrder(makeOrder({ status: 'PAYMENT_PROCESSING', version: 2 }));
    serveEntry('login', () => HttpResponse.json(makeSession()));
    const { user } = renderApp(`/orders/${ORDER_ID}`);
    await screen.findByText('En vivo');
    backend.streamStatus = 401;
    backend.pollStatus = 401;
    act(() => backend.closeStreams());
    expect(await screen.findByText(/Tu sesión terminó/, {}, { timeout: 3_000 })).toBeVisible();
    backend.streamStatus = 200;
    backend.pollStatus = 200;
    await fill(user, 'ana@example.com', 'a long password', 'Entrar');
    expect(await screen.findByText('En vivo')).toBeVisible();
  });
});

describe('changing user', () => {
  beforeEach(() => startSession(makeSession({ role: 'OPERATOR' })));

  test('shows nothing of the last one', async () => {
    server.use(
      http.get(`${API}/v1/admin/dead-letters`, () => HttpResponse.json([makeDeadLetter()])),
    );
    const { user, router } = renderApp('/operator/dead-letters');
    expect(await screen.findByText('ticket.payment.requested')).toBeVisible();
    await user.click(header().getByRole('button', { name: 'Salir' }));

    server.use(http.get(`${API}/v1/admin/dead-letters`, () => new Promise<never>(() => undefined)));
    act(() => startSession(makeSession({ user_id: 'other', role: 'OPERATOR' })));
    await act(() => router.navigate('/operator/dead-letters'));
    expect(await screen.findByText('Cargando…')).toBeVisible();
    expect(screen.queryByText('ticket.payment.requested')).not.toBeInTheDocument();
  });
});

test('a purchase that the end of the session cut short continues after logging in', async () => {
  startSession(makeSession());
  serveOrder(makeOrder());
  serveEntry('login', () => HttpResponse.json(makeSession()));
  const keys: (string | null)[] = [];
  server.use(
    http.get(`${API}/v1/orders`, () => HttpResponse.json([makeSummary({ status: 'EXPIRED' })])),
    http.post(`${API}/v1/bookings`, ({ request }) => {
      keys.push(request.headers.get('Idempotency-Key'));
      return keys.length === 1
        ? answerWithError(401, 'unauthorized')
        : HttpResponse.json(makeOrder(), { status: 202 });
    }),
  );
  const { user } = renderApp(`/events/${EVENT_ID}`);
  await user.click(await screen.findByRole('button', { name: /A-01/ }));
  await user.click(screen.getByRole('button', { name: 'Reservar A-01' }));
  await user.click(await within(screen.getByRole('main')).findByRole('link', { name: 'Entrar' }));
  expect(screen.getByText(/Tu sesión terminó/)).toBeVisible();
  await fill(user, 'ana@example.com', 'a long password', 'Entrar');
  expect(await screen.findByRole('heading', { name: 'Tu pedido' })).toBeVisible();
  expect(keys).toHaveLength(2);
  expect(keys[0]).toBe(keys[1]);
});

test('an unknown address has its own page', () => {
  renderApp('/nope');
  expect(screen.getByRole('heading', { name: 'No encontramos esta página' })).toBeVisible();
});
