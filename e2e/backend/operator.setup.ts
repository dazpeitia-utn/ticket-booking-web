import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import { expect, test } from '@playwright/test';

import { OPERATOR_FILE, STORAGE_KEY } from './helpers';

test('an operator logs in', async ({ page }) => {
  const email = process.env.E2E_OPERATOR_EMAIL ?? 'operator@example.com';
  const password = process.env.E2E_OPERATOR_PASSWORD;
  if (!password) throw new Error('Set E2E_OPERATOR_PASSWORD to the password of the operator');

  await page.goto('/operator');
  const main = page.getByRole('main');
  await main.getByLabel('Email').fill(email);
  await main.getByLabel('Contraseña').fill(password);
  await main.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Estado del sistema' })).toBeVisible();

  const session = await page.evaluate((key) => sessionStorage.getItem(key), STORAGE_KEY);
  await mkdir(dirname(OPERATOR_FILE), { recursive: true });
  await writeFile(OPERATOR_FILE, session ?? '', { mode: 0o600 });
});
