import { defineConfig } from '@playwright/test';
const baseURL = 'http://localhost:5197';
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.e2e.ts',
  use: { baseURL, channel: 'chrome' },
  webServer: {
    command: 'npm run preview -- --host localhost --port 5197 --strictPort',
    url: baseURL,
    timeout: 60000,
  },
});
