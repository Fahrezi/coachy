import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * QA-owned Vitest runner for the Phase 08 acceptance suites (DR-98).
 *
 * The root `vitest.config.ts`, root `test` script and the 11-script inventory
 * stay untouched: this config only runs `tests/phase-08/**` TypeScript
 * acceptance tests, isolated from the Phase 02/04/05/06/07 runners.
 *
 * Imports:
 * - QA imports `packages/coach-engine/src/**` by relative path; the engine's
 *   `@coach/shared` / `@coach/fitness` imports are aliased to the single
 *   workspace source barrels and `zod` to the one `packages/shared` copy.
 *
 * Determinism: fixed fixtures, injected `now`, no network, no clock, no
 * unseeded randomness.
 *
 * Run: pnpm vitest run --config tests/phase-08/vitest.config.ts
 */
const projectRoot = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  root: projectRoot,
  resolve: {
    alias: {
      '@coach/shared': fileURLToPath(
        new URL('../../packages/shared/src/index.ts', import.meta.url),
      ),
      '@coach/fitness': fileURLToPath(
        new URL('../../packages/fitness/src/index.ts', import.meta.url),
      ),
      zod: fileURLToPath(new URL('../../packages/shared/node_modules/zod', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['f*/**/*.test.ts'],
    env: { NODE_ENV: 'test' },
    testTimeout: 20_000,
  },
});
