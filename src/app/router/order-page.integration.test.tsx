import { act, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';

import { getBuyerId, useSession } from '@/entities/session';
import { makeOrder, ORDER_ID } from '@tests/fixtures';
import { renderApp } from '@tests/render-app';
import { serveOrder } from '@tests/server';

const address = `/orders/${ORDER_ID}`;
const held = makeOrder({
  status: 'PENDING_PAYMENT',
  version: 1,
  expires_at: '2026-12-23T21:02:00Z',
});

beforeEach(() => useSession.setState({ role: 'buyer', buyer: 'ana' }));

/** The status is also in the history, so this looks at the region that is read aloud. */
async function expectStatus(label: string) {
  await waitFor(() => expect(screen.getAllByRole('status')[0]).toHaveTextContent(label));
}

function setVisibility(state: DocumentVisibilityState) {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
  act(() => void document.dispatchEvent(new Event('visibilitychange')));
}

test('follows an order from the queue to the ticket', async () => {
  const backend = serveOrder(makeOrder({ queue_position: 4 }));
  renderApp(address);
  expect(await screen.findByText('Tu lugar en la fila: 4')).toBeVisible();
  // The first message of the stream has no position. It must not erase the known one.
  expect(await screen.findByText('En vivo')).toBeVisible();
  expect(screen.getByText('Tu lugar en la fila: 4')).toBeVisible();
  expect([...backend.userIds]).toEqual([getBuyerId('ana')]);

  act(() => backend.push(held));
  await expectStatus('Falta pagar');
  act(() => backend.push(makeOrder({ status: 'PAYMENT_PROCESSING', version: 2 })));
  await expectStatus('Procesando el pago');
  act(() => backend.push(held)); // Late and old.
  act(() => backend.push(makeOrder({ status: 'CONFIRMED', version: 3 })));
  await expectStatus('Confirmado');
  expect(screen.getByRole('status')).toHaveTextContent('La entrada es tuya.');
  expect(screen.getByText('Estado final')).toBeVisible();
  expect(backend.streamRequests).toBe(1);
});

test('an order under review never offers to pay', async () => {
  serveOrder(makeOrder({ status: 'PAYMENT_REVIEW', version: 3, reason: 'GatewayTimeoutError' }));
  renderApp(address);
  await expectStatus('Pago en revisión');
  expect(screen.getByText('Motivo: GatewayTimeoutError')).toBeVisible();
  expect(screen.queryByRole('button', { name: /pagar/i })).not.toBeInTheDocument();
});

test('a rejected order explains why and opens no stream', async () => {
  const backend = serveOrder(
    makeOrder({ status: 'REJECTED', version: 1, reason: 'ACTIVE_ORDER_EXISTS' }),
  );
  renderApp(address);
  expect(await screen.findByText(/Ya tenés un pedido activo/)).toBeVisible();
  expect(backend.streamRequests).toBe(0);
});

test('reconnects after the stream closes early', async () => {
  const backend = serveOrder(held);
  renderApp(address);
  await screen.findByText('En vivo');
  act(() => backend.closeStreams());
  expect(await screen.findByText('Reconectando…')).toBeVisible();
  expect(await screen.findByText('En vivo', undefined, { timeout: 2_000 })).toBeVisible();
  expect(backend.streamRequests).toBe(2);
});

test('falls back to polling when the stream does not work', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const backend = serveOrder(held);
  backend.streamStatus = 503;
  renderApp(address);
  await expectStatus('Falta pagar');
  await act(() => vi.advanceTimersByTimeAsync(20_000));
  expect(screen.getByText('Actualizando cada 3 segundos')).toBeVisible();
  backend.order = makeOrder({ status: 'EXPIRED', version: 2 });
  await act(() => vi.advanceTimersByTimeAsync(3_500));
  await expectStatus('Vencido');
});

test('a hidden tab gives its connection back', async () => {
  const backend = serveOrder(held);
  renderApp(address);
  await screen.findByText('En vivo');
  setVisibility('hidden');
  expect(await screen.findByText('En pausa')).toBeVisible();
  await waitFor(() => expect(backend.openStreams()).toBe(0));
  setVisibility('visible');
  expect(await screen.findByText('En vivo')).toBeVisible();
  expect(backend.streamRequests).toBe(2);
});

test('leaving the page closes the stream', async () => {
  const backend = serveOrder(held);
  const { unmount } = renderApp(address);
  await screen.findByText('En vivo');
  unmount();
  await waitFor(() => expect(backend.openStreams()).toBe(0));
});

test('an order of someone else is not found', async () => {
  serveOrder(held).pollStatus = 404;
  renderApp(address);
  expect(await screen.findByText(/No existe, o no es de Ana/)).toBeVisible();
});

test('shows an error that can be retried', async () => {
  const backend = serveOrder(held);
  backend.pollStatus = 503;
  const { user } = renderApp(address);
  const retry = await screen.findByRole('button', { name: 'Reintentar' });
  expect(backend.pollRequests).toBe(3);
  backend.pollStatus = 200;
  await user.click(retry);
  await expectStatus('Falta pagar');
});
