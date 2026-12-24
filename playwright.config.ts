import { defineConfig, devices } from '@playwright/test';

const port = 4273;
const url = `http://localhost:${String(port)}`;
const isCI = !!process.env['CI'];
// PW_CHANNEL=chrome uses the installed Chrome instead of downloading Playwright's Chromium.
const channel = process.env['PW_CHANNEL'];

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: url, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], ...(channel && { channel }) } },
  ],
  webServer: {
    // The production build, because that is what gets deployed.
    command: `pnpm start --configuration production --port ${String(port)} --live-reload=false`,
    url,
    // Another app could be using the port. Better to fail at the start than to test it.
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
