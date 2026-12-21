import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * QA-owned Vitest runner for the Phase 05 acceptance suites (DR-69 A).
 *
 * The root `vitest.config.ts`, the root `test` script and the 11-script
 * inventory stay untouched: this config only runs `tests/phase-05/**`
 * TypeScript acceptance tests, isolated from the root, Phase 02 and Phase 04
 * runners (`DR-35 C`, DR-69 C).
 *
 * `dexie` (runtime) and `fake-indexeddb` (dev) are declared in
 * `packages/storage` only (DR-65) and pnpm's isolated `node_modules` layout
 * does not hoist them to the root, so both bare specifiers are aliased to the
 * single workspace copy the package under test resolves — the same technique
 * the Phase 02 runner uses for `zod`. Nothing is added to the root manifest.
 *
 * Run: pnpm vitest run --config tests/phase-05/vitest.config.ts
 */
const projectRoot = fileURLToPath(new URL('.', import.meta.url));
const storageNodeModules = join(projectRoot, '..', '..', 'packages', 'storage', 'node_modules');

export default defineConfig({
  root: projectRoot,
  resolve: {
    alias: {
      dexie: join(storageNodeModules, 'dexie'),
      'fake-indexeddb': join(storageNodeModules, 'fake-indexeddb'),
    },
  },
  test: {
    environment: 'node',
    include: ['f*/**/*.test.ts'],
    env: { NODE_ENV: 'test' },
    // Every test opens a fresh `IDBFactory` and some seed 500 rows (card
    // §Required Test Coverage); the 5 s default is tight under concurrent load
    // (the `B-02-22` observation).
    testTimeout: 20_000,
  },
});
