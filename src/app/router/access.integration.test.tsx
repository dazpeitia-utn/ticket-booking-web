import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { expect, test } from 'vitest';

import { useSession } from '@/entities/session';
import { renderApp } from '@tests/render-app';
import { ADMIN_KEY, API, server } from '@tests/server';

test('a person can enter as a buyer and change role', async () => {
  const { user, router } = renderApp('/');
  await user.click(screen.getByRole('button', { name: 'Entrar como Bruno' }));
  expect(await screen.findByRole('heading', { name: 'Eventos' })).toBeVisible();
  expect(router.state.location.pathname).toBe('/events');
  expect(screen.getByRole('link', { name: 'Mis entradas' })).toBeVisible();
  expect(useSession.getState()).toMatchObject({ role: 'buyer', buyer: 'bruno' });

  await user.click(screen.getByRole('link', { name: 'Cambiar rol' }));
  await user.click(screen.getByRole('button', { name: 'Entrar como Operación' }));
  expect(await screen.findByRole('heading', { name: 'Estado del sistema' })).toBeVisible();
  expect(router.state.location.pathname).toBe('/operator');
  expect(screen.queryByRole('link', { name: 'Mis entradas' })).not.toBeInTheDocument();
});

test('a page of another role offers to switch, and keeps the address', async () => {
  useSession.setState({ role: 'organizer' });
  const { user, router } = renderApp('/tickets');
  expect(
    await screen.findByRole('heading', { name: 'Esta pantalla es de otro rol' }),
  ).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Seguir como Carla' }));
  expect(router.state.location.pathname).toBe('/tickets');
  expect(await screen.findByRole('heading', { name: 'Mis entradas' })).toBeVisible();
});

test('an admin page asks for the key, rejects a wrong one and lets the user forget it', async () => {
  useSession.setState({ role: 'operator' });
  const { user } = renderApp('/operator/dead-letters');
  const submit = await screen.findByRole('button', { name: 'Continuar' });

  await user.click(submit);
  expect(await screen.findByText('Escribí la clave.')).toBeVisible();

  await user.type(screen.getByLabelText('Clave'), 'wrong');
  await user.click(submit);
  expect(await screen.findByText('La clave no es correcta.')).toBeVisible();
  expect(screen.getByLabelText('Clave')).toHaveFocus();
  expect(useSession.getState().adminKey).toBeNull();

  await user.clear(screen.getByLabelText('Clave'));
  await user.type(screen.getByLabelText('Clave'), ADMIN_KEY);
  await user.click(submit);
  expect(await screen.findByRole('heading', { name: /Mensajes fallidos/ })).toBeVisible();

  await user.click(screen.getByRole('button', { name: 'Olvidar clave' }));
  expect(screen.getByLabelText('Clave')).toHaveValue('');
});

test('a key that could not be checked is not reported as wrong', async () => {
  server.use(http.get(`${API}/v1/admin/dead-letters`, () => HttpResponse.error()));
  useSession.setState({ role: 'organizer' });
  const { user } = renderApp('/organizer');
  await user.type(await screen.findByLabelText('Clave'), ADMIN_KEY);
  await user.click(screen.getByRole('button', { name: 'Continuar' }));
  expect(await screen.findByText(/No pudimos conectarnos/)).toBeVisible();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled());
});

test('an unknown address has its own page', () => {
  renderApp('/nope');
  expect(screen.getByRole('heading', { name: 'No encontramos esta página' })).toBeVisible();
});
