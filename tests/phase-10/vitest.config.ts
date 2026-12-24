import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * QA-owned Vitest runner for the Phase 10 acceptance suites (DR-123 A).
 *
 * The root `vitest.config.ts`, root `test` script and the 11-script inventory
 * stay untouched: this config only runs `tests/phase-10/**` TypeScript
 * acceptance tests, isolated from the Phase 02-09 runners and the root app
 * projects.
 *
 * Imports:
 * - QA imports `packages/planner/src/**` by relative path or through the
 *   `@coach/planner` barrel alias; the planner's `@coach/shared` /
 *   `@coach/fitness` imports are aliased to the one workspace source barrel and
 *   `zod` to the one `packages/shared` copy, so a deep import cannot silently
 *   load a second copy.
 * - `ical.js` (root devDependency, test-only, DR-121 B) is resolved from the
 *   repository-root `node_modules` by its bare specifier. It is imported by the
 *   QA acceptance suites only and by no production file.
 *
 * Determinism: fixed fixtures, injected `now`, no network, no host clock, no
 * unseeded randomness. No Playwright (DR-109 holds).
 *
 * Run: pnpm vitest run --config tests/phase-10/vitest.config.ts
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
      '@coach/planner': fileURLToPath(
        new URL('../../packages/planner/src/index.ts', import.meta.url),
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
