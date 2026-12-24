import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * QA-owned Vitest runner for the Phase 11 acceptance suites (DR-133 A).
 *
 * The root `vitest.config.ts`, root `test` script and the 11-script inventory
 * stay untouched: this config only runs `tests/phase-11/**` TypeScript
 * acceptance tests, isolated from the Phase 02-10 runners and the root app
 * projects.
 *
 * Imports:
 * - QA imports the demo generator through the `@coach/shared` barrel alias and
 *   the rule helpers through `@coach/coach-engine` / `@coach/fitness`; every
 *   workspace specifier is aliased to the one workspace source barrel and
 *   `zod` to the one `packages/shared` copy, so a deep import cannot silently
 *   load a second copy.
 * - React, React DOM, the router and Testing Library are aliased to the one
 *   `apps/web` copy so a component tree can never see two React instances.
 *
 * The global environment stays `node`; jsdom suites opt in per file with a
 * `@vitest-environment jsdom` docblock, exactly like Phase 06/07/09. No test
 * runs outside jsdom DOM semantics for components; no Playwright (DR-109).
 *
 * Determinism: fixed fixtures, injected `now`, no network, no host clock, no
 * unseeded randomness.
 *
 * Run: pnpm vitest run --config tests/phase-11/vitest.config.ts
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
      '@coach/fitness': fileURLToPath(
        new URL('../../packages/fitness/src/index.ts', import.meta.url),
      ),
      '@coach/planner': fileURLToPath(
        new URL('../../packages/planner/src/index.ts', import.meta.url),
      ),
      '@coach/coach-engine': fileURLToPath(
        new URL('../../packages/coach-engine/src/index.ts', import.meta.url),
      ),
      zod: fileURLToPath(new URL('../../packages/shared/node_modules/zod', import.meta.url)),
      react: fileURLToPath(new URL('../../apps/web/node_modules/react', import.meta.url)),
      'react-dom': fileURLToPath(new URL('../../apps/web/node_modules/react-dom', import.meta.url)),
      'react-router-dom': fileURLToPath(
        new URL('../../apps/web/node_modules/react-router-dom', import.meta.url),
      ),
      'react-router': fileURLToPath(
        new URL('../../apps/web/node_modules/react-router', import.meta.url),
      ),
      '@testing-library/react': fileURLToPath(
        new URL('../../apps/web/node_modules/@testing-library/react', import.meta.url),
      ),
    },
  },
  // QA `.tsx` suites author JSX outside any app tsconfig, so the transform is
  // pinned here to match `apps/web`'s `"jsx": "react-jsx"`.
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'node',
    include: ['f*/**/*.test.ts', 'f*/**/*.test.tsx'],
    env: { NODE_ENV: 'test' },
    testTimeout: 20_000,
  },
});
