import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/browser',
  workers: 1,
  timeout: 30000,
  use: {
    baseURL: 'http://127.0.0.1:4894',
    viewport: { width: 1440, height: 1000 },
    launchOptions: process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : {},
  },
  webServer: {
    command: 'vite --config tests/browser/vite.config.ts',
    url: 'http://127.0.0.1:4894',
    reuseExistingServer: false,
  },
});
