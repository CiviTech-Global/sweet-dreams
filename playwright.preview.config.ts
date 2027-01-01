import { defineConfig } from '@playwright/test';
/** Checks the static preview. Build it first: npm run preview:build. PREVIEW_URL tests a published copy instead. */
const live = process.env.PREVIEW_URL;
export default defineConfig({
  testDir: 'e2e/preview',
  outputDir: 'test-results/preview',
  timeout: live ? 90_000 : 45_000,
  workers: 4,
  fullyParallel: true,
  reporter: [['line']],
  use: {
    baseURL: live ?? 'http://localhost:3300/sweet-dreams/',
    channel: 'chrome',
    viewport: { width: 1280, height: 860 },
    contextOptions: { reducedMotion: 'reduce' },
  },
  ...(live ? {} : { webServer: { command: 'node e2e/preview/serve.mjs', url: 'http://localhost:3300/sweet-dreams/' } }),
});
