import { defineConfig } from '@playwright/test';

const preview = 'npm run preview -- --host 127.0.0.1 --port 4321 --strictPort';

export default defineConfig({
  testDir: './tests/e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4321',
    browserName: 'chromium',
    trace: 'retain-on-failure',
  },
  webServer: {
    // En CI el build corre en un paso propio antes de las pruebas.
    command: process.env.CI ? preview : `npm run build && ${preview}`,
    url: 'http://127.0.0.1:4321',
  },
});
