import { defineConfig, devices } from '@playwright/test';

/** Drives the production build against the local Supabase stack: `npx supabase start && npm run build && npm run test:e2e`. */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  // The 3D pages are drawn without a graphics chip here. GitHub's machine is too slow for four at a time.
  workers: process.env.CI ? 2 : 4,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: 'http://127.0.0.1:3000', trace: 'retain-on-failure', ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
  webServer: {
    command: 'npm start', url: 'http://127.0.0.1:3000/api/health', reuseExistingServer: !process.env.CI,
    env: { HOSTNAME: '127.0.0.1', PORT: '3000', COUNT_BOTS: '1' },
  },
});
