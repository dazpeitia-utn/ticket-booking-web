import { randomUUID } from 'node:crypto';

import { expect, test, type Page } from '@playwright/test';

import { bookSeat, createEvent, enterAs, orderStatus, pay, typeAdminKey } from './helpers';

test('an organizer creates an event and sees its revenue grow', async ({ browser }) => {
  const [organizer, buyer] = await Promise.all([
    enterAs(browser, 'Organización'),
    enterAs(browser, 'Ana'),
  ]);
  await typeAdminKey(organizer);
  const name = `E2E revenue ${randomUUID().slice(0, 8)}`;
  await organizer.getByLabel('Nombre').fill(name);
  await organizer.getByLabel('Fecha y hora').fill('2099-03-01T21:00');
  await organizer.getByLabel('Filas').fill('2');
  await organizer.getByLabel('Asientos por fila').fill('3');
  await organizer.getByLabel('Precio de cada asiento').fill('1500.50');
  await expect(organizer.getByText('6 asientos, de A-01 a B-03.')).toBeVisible();
  await organizer.getByRole('button', { name: 'Crear evento' }).click();

  await expect(organizer.getByRole('heading', { name })).toBeVisible();
  const amount = (label: string) =>
    organizer.getByText(label, { exact: true }).locator('xpath=following-sibling::dd');
  await expect(amount('Si se vende todo')).toHaveText(/9\.003,00/);

  const eventId = new URL(organizer.url()).pathname.split('/').at(-1) ?? '';
  await bookSeat(buyer, eventId, 'A-01');
  await expect(amount('Reservado, sin confirmar')).toHaveText(/1\.500,50/);
  await pay(buyer, 'APPROVED');
  await expect(orderStatus(buyer)).toContainText('Confirmado');
  await expect(amount('Vendido')).toHaveText(/1\.500,50/);
  await expect(organizer.getByText('1 de 6 vendidos')).toBeVisible();
});

test.describe('a charge without a clear result', () => {
  // The backend retries for about 40 seconds before giving up.
  test.setTimeout(120_000);

  /** The item of this order. Other failures of the backend can be in the same list. */
  const itemOf = (page: Page, orderId: string) =>
    page.getByRole('main').getByRole('listitem').filter({ hasText: orderId });

  async function payWithoutAnswer(buyer: Page, title: string) {
    const event = await createEvent(title);
    await bookSeat(buyer, event.event_id, 'A-01');
    await pay(buyer, 'TIMEOUT');
    await expect(orderStatus(buyer)).toContainText('Pago en revisión', { timeout: 80_000 });
    await expect(buyer.getByRole('button', { name: /^Pagar/ })).toHaveCount(0);
    return new URL(buyer.url()).pathname.split('/').at(-1) ?? '';
  }

  async function openAsOperator(operator: Page, screen: string) {
    await operator.getByRole('banner').getByRole('link', { name: screen }).click();
    await typeAdminKey(operator);
  }

  test('an operator replays its message, and the buyer sees the ticket', async ({ browser }) => {
    const [buyer, operator] = await Promise.all([
      enterAs(browser, 'Bruno'),
      enterAs(browser, 'Operación'),
    ]);
    const orderId = await payWithoutAnswer(buyer, 'replay');
    await openAsOperator(operator, 'Mensajes fallidos');
    const item = itemOf(operator, orderId);
    await item.getByText('Contenido del mensaje').click();
    await expect(item.getByText(`"order_id": "${orderId}"`)).toBeVisible();
    await item.getByRole('button', { name: 'Reenviar' }).click();
    await operator.getByRole('button', { name: 'Reenviar mensaje' }).click();
    await expect(operator.getByText(/Reenviamos el mensaje/)).toBeFocused();
    await expect(item).toHaveCount(0);
    // Live, on the page that the buyer left open.
    await expect(orderStatus(buyer)).toContainText('Confirmado');
  });

  test('an operator discards its message and cancels the order', async ({ browser }) => {
    const [buyer, operator] = await Promise.all([
      enterAs(browser, 'Carla'),
      enterAs(browser, 'Operación'),
    ]);
    const orderId = await payWithoutAnswer(buyer, 'cancel');
    await openAsOperator(operator, 'Mensajes fallidos');
    await itemOf(operator, orderId).getByRole('button', { name: 'Descartar' }).click();
    await operator.getByRole('button', { name: 'Descartar mensaje' }).click();
    await expect(itemOf(operator, orderId)).toHaveCount(0);
    // Discarding changes nothing for the buyer.
    await expect(orderStatus(buyer)).toContainText('Pago en revisión');

    await operator.getByRole('banner').getByRole('link', { name: 'Pagos en revisión' }).click();
    await itemOf(operator, orderId).getByRole('button', { name: 'Cancelar el pedido' }).click();
    await operator.getByRole('button', { name: 'Cancelar y liberar' }).click();
    await expect(operator.getByText(/El asiento quedó libre/)).toBeFocused();
    await expect(orderStatus(buyer)).toContainText('Operación canceló el pedido');
  });
});
