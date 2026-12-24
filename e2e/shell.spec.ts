import { expect, test, type Page } from '@playwright/test';

/** There is no backend here, so this answers a login by itself. */
async function serveLogin(page: Page) {
  await page.route('**/v1/auth/*', async (route) => {
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'content-type, authorization',
    };
    const request = route.request();
    if (request.method() !== 'POST') return route.fulfill({ status: 503, headers });
    const { email } = request.postDataJSON() as { email: string };
    return route.fulfill({
      headers,
      json: {
        access_token: `token-of-${email}`,
        token_type: 'bearer',
        expires_at: '2099-01-01T00:00:00Z',
        user: { user_id: email, email, role: 'BUYER' },
      },
    });
  });
}

/** Only with the keyboard. */
async function logIn(page: Page, email: string) {
  await serveLogin(page);
  await page.goto('/login');
  await page.getByLabel('Email').focus();
  await page.keyboard.type(email);
  await page.keyboard.press('Tab');
  await page.keyboard.type('a long password');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/events');
}

test('a buyer logs in with the keyboard, and the session survives a reload', async ({ page }) => {
  await logIn(page, 'bruno@example.com');
  await page.reload();
  await expect(page.getByRole('banner')).toContainText('bruno@example.com');
});

test('each tab has its own session', async ({ context }) => {
  const [first, second] = [await context.newPage(), await context.newPage()];
  await logIn(first, 'ana@example.com');
  await logIn(second, 'carla@example.com');
  await first.reload();
  await expect(first.getByRole('banner')).toContainText('ana@example.com');
  await expect(second.getByRole('banner')).toContainText('carla@example.com');
});

for (const path of ['/', '/about', '/login', '/signup', '/operator/dead-letters']) {
  test(`${path} fits the width of the screen`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test('a long email fits the header', async ({ page }) => {
  await logIn(page, `${'a-very-long-name-'.repeat(4)}@example.com`);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
