import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * QA-owned Vitest runner for Phase 02 acceptance suites (DR-21).
 *
 * The root `vitest.config.ts`, the root `test` script and the 11-script
 * inventory are untouched: this config only runs `tests/phase-02/**`
 * TypeScript acceptance tests.
 *
 * `zod` is not a root dependency (DR-14 allows it in `packages/shared` and
 * `apps/web` only). The suite imports the single workspace copy through the
 * `packages/shared` link, so the tests exercise the exact same module instance
 * the package under test resolves, with no new dependency.
 *
 * Run: pnpm vitest run --config tests/phase-02/vitest.config.ts
 */
const projectRoot = fileURLToPath(new URL('.', import.meta.url));
const sharedZod = fileURLToPath(new URL('../../packages/shared/node_modules/zod', import.meta.url));

export default defineConfig({
  root: projectRoot,
  resolve: {
    alias: {
      zod: sharedZod,
    },
  },
  test: {
    environment: 'node',
    include: ['f*/**/*.test.ts'],
    env: { NODE_ENV: 'test' },
  },
});
