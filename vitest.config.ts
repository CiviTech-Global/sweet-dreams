import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({
  resolve: { alias: { '@': here('./src'), 'server-only': here('./test/empty.ts') } },
  test: {
    include: ['test/**/*.test.ts'],
    testTimeout: 30_000,
    hookTimeout: 60_000,
    maxWorkers: 4,
    env: {
      DATABASE_URL: 'memory',
      ADMIN_EMAIL: 'owner@example.com',
      ADMIN_PASSWORD: 'test only password',
      DATA_DIR: 'test-results/data',
    },
  },
});
