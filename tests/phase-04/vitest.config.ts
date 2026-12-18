import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * QA-owned Vitest runner for Phase 04 acceptance suites (DR-51 A).
 *
 * The root `vitest.config.ts`, the root `test` script and the 11-script
 * inventory stay untouched: this config only runs `tests/phase-04/**`
 * TypeScript acceptance tests, isolated from the root and Phase 02 runners.
 * QA imports `packages/planner/src/**` by relative path, so no alias is needed
 * (the planner's own `@coach/shared` / `@coach/fitness` imports resolve
 * through its workspace links).
 *
 * Run: pnpm vitest run --config tests/phase-04/vitest.config.ts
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
