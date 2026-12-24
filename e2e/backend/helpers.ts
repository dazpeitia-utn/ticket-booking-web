import { randomUUID } from 'node:crypto';

import { expect, type Browser, type Page } from '@playwright/test';

import type { components } from '../../src/shared/api/schema.gen';

type Schemas = components['schemas'];

const API_URL = process.env.E2E_API_URL ?? 'http://localhost:8000';

export function getAdminKey(): string {
  const key = process.env.E2E_ADMIN_KEY;
  if (!key) throw new Error('Set E2E_ADMIN_KEY to the admin key of the backend');
  return key;
}

/** An event with 2 rows of 5 seats, at $ 1.000,00 each. */
export async function createEvent(name: string): Promise<Schemas['EventResponse']> {
  const response = await fetch(`${API_URL}/v1/admin/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Admin-Key': getAdminKey() },
    body: JSON.stringify({
      name: `E2E ${name} ${randomUUID().slice(0, 8)}`,
      starts_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1_000).toISOString(),
      rows: 2,
      seats_per_row: 5,
      price_cents: 100_000,
    } satisfies Schemas['CreateEventRequest']),
  });
  if (!response.ok) throw new Error(`No event: ${response.status} ${await response.text()}`);
  return (await response.json()) as Schemas['EventResponse'];
}

/** Each browser context creates its own user ids, so tests never share buyers. */
export async function enterAs(browser: Browser, name: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto('/');
  await page.getByRole('button', { name: `Entrar como ${name}` }).click();
  return page;
}

export async function typeAdminKey(page: Page) {
  await page.getByLabel('Clave').fill(getAdminKey());
  await page.getByRole('button', { name: 'Continuar' }).click();
}

export async function chooseSeat(page: Page, eventId: string, label: string) {
  await page.goto(`/events/${eventId}`);
  await page.getByRole('button', { name: new RegExp(`^Asiento ${label}, disponible`) }).click();
  await expect(page.getByRole('button', { name: `Reservar ${label}` })).toBeEnabled();
}

export async function bookSeat(page: Page, eventId: string, label: string) {
  await chooseSeat(page, eventId, label);
  await page.getByRole('button', { name: `Reservar ${label}` }).click();
  await expect(page.getByRole('timer')).toBeVisible();
}

export async function pay(page: Page, scenario: Schemas['PaymentScenario']) {
  await page.getByLabel(/Elegir el resultado/).selectOption(scenario);
  await page.getByRole('button', { name: /^Pagar/ }).click();
}

/** The status of the order on its page. The region that is read aloud has it first. */
export function orderStatus(page: Page) {
  return page.getByRole('status').first();
}
