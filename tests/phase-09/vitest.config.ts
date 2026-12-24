import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * QA-owned Vitest runner for the Phase 09 acceptance suites (DR-111).
 *
 * The root `vitest.config.ts`, root `test` script and the root script inventory
 * stay untouched: this config only runs `tests/phase-09/**` TypeScript
 * acceptance tests, isolated from the phase 02-08 runners and the root app
 * projects.
 *
 * Imports:
 * - QA imports the F01 modules under test by relative path
 *   (`apps/web/src/app/**`, `ui/**`, routes and components).
 * - Those modules import the internal workspace packages by their public
 *   barrel names, so every workspace specifier is aliased to the one source
 *   barrel (`@coach/shared`, `@coach/storage`, `@coach/fitness`,
 *   `@coach/planner`, `@coach/coach-engine`). A deep import would therefore
 *   fail to resolve rather than silently load a second copy.
 * - `zod` is aliased to the one workspace copy, and React, React DOM, the
 *   router and Testing Library are aliased to the one `apps/web` copy so a
 *   component tree can never see two React instances.
 *
 * The global environment stays `node`; jsdom suites opt in per file with a
 * `@vitest-environment jsdom` docblock, exactly like Phase 06/07. No test runs
 * outside jsdom DOM semantics for components; no Playwright (DR-109).
 *
 * Run: pnpm vitest run --config tests/phase-09/vitest.config.ts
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
