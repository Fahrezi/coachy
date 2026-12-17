import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * QA-owned Vitest runner for Phase 03 acceptance suites (DR-21 / DR-39).
 *
 * The root `vitest.config.ts`, the root `test` script and the 11-script
 * inventory are untouched: this config only runs `tests/phase-03/**`
 * TypeScript acceptance tests, and it runs isolated from `pnpm build` and the
 * Phase 01/02 suites (DR-35 C).
 *
 * `packages/fitness` is dependency-free (DR-37), so no alias is needed: the
 * suites import the modules under test by relative path.
 *
 * Run: pnpm vitest run --config tests/phase-03/vitest.config.ts
 */
const projectRoot = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  root: projectRoot,
  test: {
    environment: 'node',
    include: ['f*/**/*.test.ts'],
    env: { NODE_ENV: 'test' },
  },
});
