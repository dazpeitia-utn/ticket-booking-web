import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  forbidOnly: true,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: 'http://localhost:5173', trace: 'retain-on-failure', locale: 'es-AR' },
  projects: [
    { name: 'desktop', testIgnore: 'backend/**', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', testIgnore: 'backend/**', use: { ...devices['Pixel 7'] } },
    {
      // Real purchases. They need the backend and its admin key.
      name: 'backend',
      testMatch: 'backend/**/*.spec.ts',
      // Every test creates its own event, so they can run at the same time.
      fullyParallel: true,
      timeout: 60_000,
      expect: { timeout: 15_000 },
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'pnpm build && pnpm preview',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
});
