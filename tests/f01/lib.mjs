import { spawnSync } from 'node:child_process';
import { cpSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/** Repository root (this file lives in tests/f01/). */
export const REPO_ROOT = join(import.meta.dirname, '..', '..');

/** Package directory and expected package name, per the F01 interface contract. */
export const PACKAGES = [
  ['shared', '@coach/shared'],
  ['fitness', '@coach/fitness'],
  ['planner', '@coach/planner'],
  ['coach-engine', '@coach/coach-engine'],
  ['agent', '@coach/agent'],
  ['storage', '@coach/storage'],
];

/** Root scripts fixed by plan.md section "Root scripts (exact names)". */
export const ROOT_SCRIPTS = {
  dev: 'pnpm -r --parallel --if-present run dev',
  'dev:web': 'pnpm --filter @coach/web dev',
  'dev:api': 'pnpm --filter @coach/api dev',
  build: 'pnpm -r --if-present run build',
  test: 'vitest run',
  lint: 'eslint .',
  typecheck: 'pnpm -r run typecheck',
  'format:check': 'prettier --check .',
  'deploy:api': 'pnpm --filter @coach/api deploy',
  'deploy:web': 'pnpm --filter @coach/web deploy',
  'test:e2e': 'node scripts/test-e2e-placeholder.mjs',
};

/**
 * Dependencies permitted by docs/reports/decisions.md DR-06 for Phase 1.
 *
 * Phase 10 F01 QA-only re-pin (DR-121 D / DR-123 C, pre-authorized, exact and
 * additive): the one new name is `ical.js`, a root **test-only** devDependency
 * (2.x) imported by the Phase 10 acceptance suites only. The list stays exact —
 * no name outside DR-06 + DR-121 is permitted, and no assertion was removed.
 */
export const DR06_ROOT_DEV = [
  'typescript',
  'eslint',
  '@eslint/js',
  'typescript-eslint',
  'prettier',
  'vitest',
  '@vitest/coverage-v8',
  'ical.js',
];

/**
 * DR-09 amendment to the DR-06 `apps/web` allowlist
 * (`docs/reports/decisions.md`):
 *   - DR-09A: `@types/react` and `@types/react-dom` (dev only, react@19 ships
 *     no type declarations);
 *   - DR-09B: `wrangler` (dev only, same range as `apps/api`, for the
 *     owner-only `deploy:web` script).
 * QA adaptation for backlog `B-01-07` (scoping only): those three names are
 * added to the `apps/web` allowlist below. The guard stays a per-importer
 * membership check — no assertion is removed, no name outside DR-06 + DR-09 is
 * permitted, `packages/*` importers must still be empty, and `zod` stays the
 * only F04 runtime addition.
 */
export const DR09_APP_DEPS = {
  web: ['@types/react', '@types/react-dom', 'wrangler'],
};

/**
 * DR-14 amendment to the DR-06 `packages/*` allowlist (`docs/reports/decisions.md`):
 * `packages/shared` may declare `zod` (runtime only, the same range `apps/web`
 * declares); the other five packages stay dependency-free in Phase 2.
 *
 * QA adaptation for F01 (DR-14 item 2, scoping-only): the per-importer
 * membership check stays — no name outside this map is permitted, in
 * `package.json` or in the lockfile importer blocks — and the `packages/*`
 * arm of the allowlist test now resolves through this map instead of
 * hard-coding "every package importer is empty".
 *
 * Phase 04 F01 QA-only adaptation (DR-49 §C item 1, card §"Allowed Files",
 * pre-authorized, scoping-only, additive): `packages/planner` declares its two
 * internal workspace links (`@coach/shared`, `@coach/fitness`, both
 * `workspace:*`, no external package, no `zod`). The allowlist map stays a
 * per-importer membership check — no name outside it is permitted.
 */
export const DR14_PACKAGE_DEPS = {
  shared: ['zod'],
  planner: ['@coach/shared', '@coach/fitness'],
  // Phase 08 QA-only re-pin (DR-96 / DR-98, exact and additive, the one
  // cross-phase pass under B-08-02): `packages/coach-engine` becomes a real
  // package and lists exactly its two internal workspace links — no external
  // package, no zod, no dev/peer/optional dependency. The two-name allowlist is
  // consolidated here from the local map F01 kept in workspace-contract.test.mjs
  // because `tests/f01/lib.mjs` was not in F01's pre-authorized pin list; the
  // membership check and both lockfile arms keep the exact same allowed set.
  'coach-engine': ['@coach/shared', '@coach/fitness'],
  // Phase 05 F01 QA-only adaptation (DR-65 item 6 / DR-69 B, pre-authorized,
  // scoping-only, additive, exact): `packages/storage` trades its
  // dependency-free posture (DR-16) for exactly the two DR-65 approvals —
  // `dexie` (runtime, 4.x) and `fake-indexeddb` (dev-only, 6.x). The map stays a
  // per-importer membership check and the runtime/dev split is pinned exactly
  // below (`DR69_PACKAGE_IMPORTER_SHAPE`); the other four package importers are
  // still required to be exactly `{}`.
  storage: ['dexie', 'fake-indexeddb'],
};

/**
 * DR-69 B / DR-65 item 6 (Phase 05 F01, QA-only, pre-authorized, exact): the
 * per-package lockfile importer *shape* for the one package that may declare a
 * runtime and a dev dependency. Every section listed here is matched as an
 * exact name set, so an extra, missing or misplaced dependency still fails; a
 * package without an entry keeps the original "no devDependencies /
 * no optionalDependencies" assertions unchanged.
 */
export const DR69_PACKAGE_IMPORTER_SHAPE = {
  'packages/storage': {
    dependencies: ['dexie'],
    devDependencies: ['fake-indexeddb'],
  },
};

/**
 * DR-74 §A (Phase 06 F01, QA-only re-pin, pre-authorized by DR-76 item 2, exact
 * and additive): the four names `apps/web` may declare in Phase 6 — the two
 * internal workspace links (`workspace:*`, not external dependencies) and the
 * two MIT parser libraries DR-74 approves for the FIT/GPX/TCX import.
 *
 * The map above stays a per-importer membership check: nothing was deleted, no
 * name outside DR-06 + DR-09 + DR-74 is permitted, and the `packages/*` arms are
 * untouched. `dexie` is still forbidden as a *declared* `apps/web` dependency
 * (`tests/f04/dependency-contract.test.mjs`); the sanctioned path is the
 * `@coach/storage` link and its transitive copy.
 */
export const DR74_APP_DEPS_WEB = [
  '@coach/shared',
  '@coach/storage',
  'fit-file-parser',
  'fast-xml-parser',
  // Phase 09 F01 QA-only re-pin (DR-108 A / DR-111 C, pre-authorized, exact and
  // additive): `apps/web` gains exactly the three internal workspace links the
  // Phase 09 cards consume (`@coach/fitness`, `@coach/planner`,
  // `@coach/coach-engine`), each `workspace:*`, no external package. The
  // membership check is unchanged — no name outside this list is permitted.
  '@coach/fitness',
  '@coach/planner',
  '@coach/coach-engine',
];

/** DR-06 per-app dependency allowlist (runtime + dev combined), amended by DR-09. */
export const DR06_APP_DEPS = {
  api: ['hono', 'wrangler', '@cloudflare/workers-types', 'vitest'],
  web: [
    'react',
    'react-dom',
    'react-router-dom',
    'zod',
    'motion',
    'vite',
    '@vitejs/plugin-react',
    'typescript',
    'tailwindcss',
    '@tailwindcss/vite',
    'vite-plugin-pwa',
    '@testing-library/react',
    'jsdom',
    'vitest',
    ...DR09_APP_DEPS.web,
    // Phase 06 F01 QA-only re-pin (DR-74 §D / DR-76 item 2, pre-authorized,
    // additive and exact): `apps/web` gains the two internal workspace links and
    // the two approved parser libraries (DR-74 §A items 1-3). The membership
    // check is unchanged — no name outside this list is permitted, no assertion
    // was removed, and the lockfile/resolved-copy pins stay in place.
    ...DR74_APP_DEPS_WEB,
  ],
};

export function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

export function readText(path) {
  return readFileSync(path, 'utf8');
}

/** Run a command synchronously and return its exit status plus merged output. */
export function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    encoding: 'utf8',
    timeout: 300_000,
    ...options,
  });

  return {
    status: result.status,
    output: `${result.stdout ?? ''}${result.stderr ?? ''}`,
  };
}

/** Run a pnpm command from the given working directory. */
export function pnpm(cwd, args) {
  return run('pnpm', args, { cwd });
}

const COPY_EXCLUDES = new Set([
  'node_modules',
  '.git',
  '.openidea',
  '.commandcode',
  'memory-bank',
  'dist',
  'coverage',
  '.wrangler',
]);

/** Copy the working tree (minus local-only/VCS directories) into target. */
export function copyTree(source, target) {
  cpSync(source, target, {
    recursive: true,
    filter: (src) => {
      const rel = relative(source, src);
      if (rel === '') {
        return true;
      }
      return rel.split(sep).every((segment) => !COPY_EXCLUDES.has(segment));
    },
  });
}
