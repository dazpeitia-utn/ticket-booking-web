import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';

import { expect, type Browser, type Page } from '@playwright/test';

import type { components } from '../../src/shared/api/schema.gen';

type Schemas = components['schemas'];

const API_URL = process.env.E2E_API_URL ?? 'http://localhost:8000';

/** Where the setup leaves the session of the operator. Git ignores this folder. */
export const OPERATOR_FILE = 'test-results/operator-session.json';
export const STORAGE_KEY = 'ticketing.session';

async function getOperatorToken(): Promise<string> {
  const saved = JSON.parse(await readFile(OPERATOR_FILE, 'utf8')) as {
    state: { session: { accessToken: string } };
  };
  return saved.state.session.accessToken;
}

/** An event with 2 rows of 5 seats, at $ 1.000,00 each. */
export async function createEvent(name: string): Promise<Schemas['EventResponse']> {
  const response = await fetch(`${API_URL}/v1/admin/events`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await getOperatorToken()}`,
    },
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

/** A new buyer in a new browser, so tests never share one. */
export async function enterAsGuest(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto('/');
  await page.getByRole('button', { name: 'Entrar como invitado' }).click();
  await expect(page.getByRole('banner')).toContainText('Invitado');
  return page;
}

/** A new browser with the session that the setup saved. */
export async function openAsOperator(browser: Browser, path: string): Promise<Page> {
  const session = await readFile(OPERATOR_FILE, 'utf8');
  const page = await (await browser.newContext()).newPage();
  await page.addInitScript(([key, value]) => sessionStorage.setItem(key, value), [
    STORAGE_KEY,
    session,
  ] as const);
  await page.goto(path);
  return page;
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
