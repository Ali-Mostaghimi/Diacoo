import { defineConfig, devices } from '@playwright/test'

/**
 * Browser tests against a running Diacoo (the Docker image with PostgreSQL).
 * Start it with `docker compose up -d` from the repository root, then run
 * `npm run test:e2e`. E2E_BASE_URL points them at another address.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:8686',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // A locally installed Chrome works too: E2E_BROWSER_CHANNEL=chrome.
    channel: process.env.E2E_BROWSER_CHANNEL || undefined,
  },
  projects: [{ name: 'mobile-chrome', use: { ...devices['Pixel 7'] } }],
})
