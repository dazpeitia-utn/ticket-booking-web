import { randomUUID } from 'node:crypto';

import { expect, test, type Page } from '@playwright/test';

import {
  bookSeat,
  chooseSeat,
  createEvent,
  enterAsGuest,
  orderStatus,
  pay,
  STORAGE_KEY,
} from './helpers';

test('two buyers ask for the same seat, and only one gets it', async ({ browser }) => {
  const [event, ana, bruno] = await Promise.all([
    createEvent('race'),
    enterAsGuest(browser),
    enterAsGuest(browser),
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
  const [event, page] = await Promise.all([createEvent('recovery'), enterAsGuest(browser)]);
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

test('a new account buys, and finds its ticket after logging in again', async ({ browser }) => {
  const event = await createEvent('account');
  const page = await (await browser.newContext()).newPage();
  const email = `e2e-${randomUUID()}@example.com`;
  const password = randomUUID();
  const fill = async (submit: string) => {
    const main = page.getByRole('main');
    await main.getByLabel('Email').fill(email);
    await main.getByLabel('Contraseña').fill(password);
    await main.getByRole('button', { name: submit, exact: true }).click();
  };

  // A visitor sees the seats, and returns to them after signing up.
  await page.goto(`/events/${event.event_id}`);
  await page.getByRole('main').getByRole('link', { name: 'Entrar' }).click();
  await page.getByRole('link', { name: 'Crear cuenta' }).click();
  await fill('Crear cuenta');
  await expect(page.getByRole('banner')).toContainText(email);
  await bookSeat(page, event.event_id, 'A-01');
  await pay(page, 'APPROVED');
  await expect(orderStatus(page)).toContainText('Confirmado');

  await page.getByRole('button', { name: 'Salir' }).click();
  await page.goto('/tickets');
  await fill('Entrar');
  await expect(page.getByRole('listitem').filter({ hasText: event.name })).toContainText('A-01');
});

test('a session that the backend does not accept asks to log in again', async ({ browser }) => {
  const page = await enterAsGuest(browser);
  await page.evaluate((key) => {
    const saved = sessionStorage.getItem(key) ?? '';
    sessionStorage.setItem(key, saved.replace(/"accessToken":"[^"]*"/, '"accessToken":"broken"'));
  }, STORAGE_KEY);
  await page.goto('/tickets');
  await expect(page.getByText(/Tu sesión terminó/)).toBeVisible();
  await expect(page).toHaveURL('/tickets');
});

test('a declined payment releases the seat', async ({ browser }) => {
  const [event, page] = await Promise.all([createEvent('declined'), enterAsGuest(browser)]);
  await bookSeat(page, event.event_id, 'B-01');
  await pay(page, 'DECLINED');
  await expect(orderStatus(page)).toContainText('Pago rechazado');
  await page.getByRole('link', { name: 'Elegir otro asiento' }).click();
  await expect(page.getByRole('button', { name: /^Asiento B-01, disponible/ })).toBeVisible();
});
