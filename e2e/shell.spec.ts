import { expect, test } from '@playwright/test';

test('a buyer enters with the keyboard, and the identity survives a reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Entrar como Bruno' }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/events');
  await page.reload();
  await expect(page.getByRole('banner')).toContainText('Bruno');
});

test('each tab has its own identity', async ({ context }) => {
  const [first, second] = [await context.newPage(), await context.newPage()];
  await first.goto('/');
  await first.getByRole('button', { name: 'Entrar como Ana' }).click();
  await second.goto('/');
  await second.getByRole('button', { name: 'Entrar como Carla' }).click();
  await first.reload();
  await expect(first.getByRole('banner')).toContainText('Ana');
  await expect(second.getByRole('banner')).toContainText('Carla');
});

for (const path of ['/', '/about', '/operator/dead-letters']) {
  test(`${path} fits the width of the screen`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
