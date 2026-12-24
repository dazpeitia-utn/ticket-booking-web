import { defineConfig, devices } from '@playwright/test';

// The backend accepts pages from ports 5173 and 3000.
const baseURL = process.env.E2E_WEB_URL ?? 'http://localhost:5173';

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  forbidOnly: true,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL, trace: 'retain-on-failure', locale: 'es-AR' },
  projects: [
    { name: 'desktop', testIgnore: 'backend/**', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', testIgnore: 'backend/**', use: { ...devices['Pixel 7'] } },
    {
      // The backend allows few logins for each account, so every test shares this one.
      name: 'operator',
      testMatch: 'backend/operator.setup.ts',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      // Real purchases. They need the backend and its operator.
      name: 'backend',
      dependencies: ['operator'],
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
    url: baseURL,
    reuseExistingServer: true,
  },
});
