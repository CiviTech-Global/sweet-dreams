import { defineConfig } from '@playwright/test';
/** Runs the production build with its own throwaway database. Build first: npm run build && npm run e2e */
const port = Number(process.env.E2E_PORT ?? 3200),
  base = `http://localhost:${port}`;
export default defineConfig({
  testDir: 'e2e',
  outputDir: `test-results/e2e-${port}`,
  timeout: 45_000,
  workers: Number(process.env.E2E_WORKERS ?? 4),
  fullyParallel: true,
  reporter: [['line']],
  use: {
    baseURL: base,
    channel: 'chrome',
    viewport: { width: 1280, height: 860 },
    extraHTTPHeaders: { origin: base },
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [
    { name: 'open', testMatch: /open\.setup\.ts/ },
    { name: 'shop', testMatch: /\.spec\.ts/, testIgnore: /preview/, dependencies: ['open'] },
  ],
  webServer: {
    command: `npx next start -p ${port}`,
    url: `${base}/api/health`,
    timeout: 60_000,
    env: {
      SITE_URL: base,
      ALLOW_EMBEDDED_DB: 'true',
      DATABASE_URL: 'memory',
      DATA_DIR: `test-results/data-${port}`,
      ADMIN_EMAIL: 'owner@example.com',
      ADMIN_PASSWORD: 'test only password',
      STRIPE_SECRET_KEY: 'sk_test_not_real',
      STRIPE_WEBHOOK_SECRET: 'whsec_not_real',
      SMTP_URL: '',
    },
  },
});
