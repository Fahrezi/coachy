import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * QA-owned Vitest runner for the Phase 06 acceptance suites (DR-76 item 1).
 *
 * The root `vitest.config.ts`, the root `test` script and the 11-script
 * inventory stay untouched: this config only runs `tests/phase-06/**`
 * TypeScript acceptance tests, isolated from the root, Phase 02, Phase 04 and
 * Phase 05 runners (DR-35 C, DR-69 C, DR-76 item 1).
 *
 * Imports:
 * - QA imports the F01 modules under test by relative path
 *   (`apps/web/src/import/**`, `apps/web/src/storage/localDb.ts`).
 * - Those modules import `@coach/shared` and `@coach/storage`. `packages/storage`
 *   has no `exports` key before F01, so both workspace specifiers are aliased to
 *   the single workspace source barrel; the manifest `exports` key itself is
 *   covered by the F01 manifest guard, not by this runner.
 * - `zod` is not a root dependency (DR-14 keeps it in `packages/shared` and
 *   `apps/web` only), so it is aliased to the one workspace copy — the same
 *   technique the Phase 02 runner uses.
 *
 * Determinism: `environment: 'node'`, `NODE_ENV=test`, no network, no
 * IndexedDB and no Worker (DR-74 §C); every clock, byte source and timezone is
 * injected by the test.
 *
 * Run: pnpm vitest run --config tests/phase-06/vitest.config.ts
 */
const projectRoot = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  root: projectRoot,
  resolve: {
    alias: {
      '@coach/shared': fileURLToPath(
        new URL('../../packages/shared/src/index.ts', import.meta.url),
      ),
      '@coach/storage': fileURLToPath(
        new URL('../../packages/storage/src/index.ts', import.meta.url),
      ),
      zod: fileURLToPath(new URL('../../packages/shared/node_modules/zod', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['f*/**/*.test.ts'],
    env: { NODE_ENV: 'test' },
    // A 1 MiB hashing vector and the F01 fixture matrix run comfortably under
    // the default timeout; the headroom follows the `B-02-22` / `B-05-08`
    // precedent DR-76 item 1 names.
    testTimeout: 20_000,
  },
});
