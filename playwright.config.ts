import { defineConfig } from '@playwright/test';

const produccion = 'npm run preview -- --host 127.0.0.1 --port 4321 --strictPort';
// `astro preview` sirve el `outDir` de la configuración, que depende de MATINOTAS_VERIFICACION.
const verificacion = 'npx astro preview --ignore-lock --host 127.0.0.1 --port 4322 --strictPort';

// `npm run test:e2e` compila `dist/` y `dist-verificacion/` antes (script `pretest:e2e`).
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
  webServer: [
    { command: produccion, url: 'http://127.0.0.1:4321' },
    {
      command: verificacion,
      url: 'http://127.0.0.1:4322/verificacion/',
      env: { MATINOTAS_VERIFICACION: '1' },
    },
  ],
});
