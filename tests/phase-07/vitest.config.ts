import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * QA-owned Vitest runner for the Phase 07 acceptance suites (DR-88).
 *
 * The root `vitest.config.ts`, the root `test` script and the eleven-script
 * inventory stay untouched: this config only runs `tests/phase-07/**`
 * TypeScript acceptance tests, isolated from the root, Phase 02, Phase 04,
 * Phase 05 and Phase 06 runners (DR-35 C, DR-69 C, DR-76 item 1, DR-88).
 *
 * Imports:
 * - QA imports the F01 modules under test by relative path
 *   (`apps/web/src/reviews/**`).
 * - Those modules import `@coach/shared` and `@coach/storage`; both workspace
 *   specifiers are aliased to the single workspace source barrels.
 * - `zod` stays a `packages/shared` / `apps/web` dependency (DR-14), so it is
 *   aliased to the one workspace copy.
 * - The jsdom suites (`f01-*.acceptance.test.tsx`) also need React, React DOM,
 *   Testing Library and `react-router-dom` (the Home review card links into
 *   `/reviews`), none of which is a root dependency. They are aliased to the one
 *   `apps/web` copy so a component tree can never see two React instances; the
 *   aliases are directories so `react/jsx-runtime` and `react-dom/client` stay on
 *   that same copy.
 *
 * Determinism (DR-85, DR-88, card §Required Test Coverage): the clock, the
 * timezone and the store are injected by every test; there is no network, no
 * IndexedDB, no Worker, no real health data and no unseeded randomness. The
 * global environment stays `node`; a component suite opts into jsdom per file
 * with a `@vitest-environment jsdom` docblock, exactly like Phase 06.
 *
 * Run: pnpm vitest run --config tests/phase-07/vitest.config.ts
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
  // The QA `.tsx` suites author JSX from `tests/phase-07/**`, where no tsconfig
  // applies, so the transform is pinned here instead of inherited from the app.
  // It matches `apps/web`'s `"jsx": "react-jsx"`.
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'node',
    include: ['f*/**/*.test.ts', 'f*/**/*.test.tsx'],
    env: { NODE_ENV: 'test' },
    // The window matrix and the render suites settle in microtasks; the headroom
    // follows the `B-02-22` / `B-05-08` / DR-76 item 1 precedent.
    testTimeout: 20_000,
  },
});
