import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright e2e config. Boots the real Angular dev server and drives the game
 * end-to-end in Chromium. (Vitest owns unit + render tests; Playwright owns e2e.)
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'html',
  use: {
    baseURL: 'http://localhost:4321',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // Dedicated port so e2e never collides with another local dev server on 4200.
    command: 'npm start -- --port 4321',
    url: 'http://localhost:4321',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
