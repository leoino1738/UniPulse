import { defineConfig, devices } from '@playwright/test'

// E2E runs against the full stack from docker-compose.e2e.yml (frontend on 3100,
// AI stubbed, MinIO storage). Bring the stack up before running:
//   docker compose -p unipulse-e2e -f docker-compose.e2e.yml up -d --build
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.ts',
  // Flows share one backend DB, so run serially; each test registers a unique user.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  timeout: 30_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3100',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
