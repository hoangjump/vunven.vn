import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright config — visual regression testing placeholder.
 *
 * Future use: screenshot comparison across 4 breakpoints (375/768/1280/1600)
 * for representative pages from each bucket (A–E).
 *
 * To run: npx playwright test
 * To update baselines: npx playwright test --update-snapshots
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3001',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'mobile',
      use: { ...devices['iPhone 14'] },
    },
    {
      name: 'tablet',
      use: { viewport: { width: 768, height: 1024 } },
    },
    {
      name: 'desktop',
      use: { viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'wide',
      use: { viewport: { width: 1600, height: 900 } },
    },
  ],
});
