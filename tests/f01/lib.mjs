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

/** Dependencies permitted by docs/reports/decisions.md DR-06 for Phase 1. */
export const DR06_ROOT_DEV = [
  'typescript',
  'eslint',
  '@eslint/js',
  'typescript-eslint',
  'prettier',
  'vitest',
  '@vitest/coverage-v8',
];

/** DR-06 per-app dependency allowlist (runtime + dev combined). */
export const DR06_APP_DEPS = {
  api: ['hono', 'wrangler', '@cloudflare/workers-types', 'vitest'],
  web: [
    'react',
    'react-dom',
    'react-router-dom',
    'zod',
    'vite',
    '@vitejs/plugin-react',
    'typescript',
    'tailwindcss',
    '@tailwindcss/vite',
    'vite-plugin-pwa',
    '@testing-library/react',
    'jsdom',
    'vitest',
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
