import { expect, test, type Page } from '@playwright/test';

import { bookSeat, chooseSeat, createEvent, enterAs, orderStatus, pay } from './helpers';

test('two buyers ask for the same seat, and only one gets it', async ({ browser }) => {
  const [event, ana, bruno] = await Promise.all([
    createEvent('race'),
    enterAs(browser, 'Ana'),
    enterAs(browser, 'Bruno'),
  ]);
  const buyers = [ana, bruno];
  await Promise.all(buyers.map((page) => chooseSeat(page, event.event_id, 'A-01')));
  await Promise.all(
    buyers.map((page) => page.getByRole('button', { name: 'Reservar A-01' }).click()),
  );

  // The API can refuse the second booking at once, or its order can be rejected later.
  const hasWon = (page: Page) =>
    Promise.any([
      expect(page.getByRole('timer'))
        .toBeVisible()
        .then(() => true),
      expect(page.getByText(/Otra persona se quedó con ese asiento/))
        .toBeVisible()
        .then(() => false),
      expect(orderStatus(page))
        .toContainText('Rechazado')
        .then(() => false),
    ]);
  const results = await Promise.all(buyers.map(hasWon));
  expect(results.toSorted()).toEqual([false, true]);

  const [winner, loser] = results[0] ? [ana, bruno] : [bruno, ana];
  if (loser.url().includes('/orders/')) await loser.goto(`/events/${event.event_id}`);
  await expect(loser.getByRole('button', { name: /^Asiento A-01, reservado/ })).toBeVisible();

  await pay(winner, 'APPROVED');
  await expect(orderStatus(winner)).toContainText('Confirmado');
  // Without reloading.
  await expect(loser.getByRole('button', { name: /^Asiento A-01, vendido/ })).toBeVisible();
  await winner.goto('/tickets');
  await expect(winner.getByRole('listitem').filter({ hasText: event.name })).toContainText('A-01');
});

test('a purchase survives a lost answer and a reload, with one key', async ({ browser }) => {
  const [event, page] = await Promise.all([createEvent('recovery'), enterAs(browser, 'Carla')]);
  await chooseSeat(page, event.event_id, 'A-02');

  const keys: (string | undefined)[] = [];
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().endsWith('/v1/bookings')) {
      keys.push(request.headers()['idempotency-key']);
    }
  });
  // The backend receives the booking, but the page never hears back.
  await page.route('**/v1/bookings', async (route) => {
    if (route.request().method() === 'POST') await route.fetch();
    await route.abort();
  });
  await page.getByRole('button', { name: 'Reservar A-02' }).click();
  await expect(page.getByText(/Reintento 1 de 3/)).toBeVisible();
  await page.unroute('**/v1/bookings');
  await page.reload();

  await expect(page.getByRole('timer')).toBeVisible();
  expect(keys.length).toBeGreaterThan(1);
  expect(new Set(keys).size).toBe(1);

  // The checkout also survives a reload.
  const address = page.url();
  await page.reload();
  await expect(page.getByRole('timer')).toBeVisible();
  expect(page.url()).toBe(address);
  await page.goto('/tickets');
  await expect(page.getByRole('listitem').filter({ hasText: event.name })).toHaveCount(1);
});

test('a declined payment releases the seat', async ({ browser }) => {
  const [event, page] = await Promise.all([createEvent('declined'), enterAs(browser, 'Ana')]);
  await bookSeat(page, event.event_id, 'B-01');
  await pay(page, 'DECLINED');
  await expect(orderStatus(page)).toContainText('Pago rechazado');
  await page.getByRole('link', { name: 'Elegir otro asiento' }).click();
  await expect(page.getByRole('button', { name: /^Asiento B-01, disponible/ })).toBeVisible();
});
