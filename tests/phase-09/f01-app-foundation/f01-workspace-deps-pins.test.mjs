/**
 * Phase 09 F01 — workspace dependency and lockfile pins (AC-F01-1, AC-F01-12;
 * REQ-F01-1; DR-108 A/C, DR-111 C).
 *
 * Exact, additive pins: `apps/web` declares exactly its previous dependency set
 * plus the three internal `workspace:*` links (`@coach/fitness`,
 * `@coach/planner`, `@coach/coach-engine`), no external package, and the
 * `pnpm-lock.yaml` apps/web importer resolves those five workspace links to
 * `link:../../packages/<name>`. No TanStack Query, chart, i18n, date or
 * Playwright package appears anywhere.
 *
 * Run: node --test --test-concurrency=1 tests/phase-09/f01-app-foundation/*.test.mjs
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const webPkg = JSON.parse(readFileSync(path.join(repoRoot, 'apps', 'web', 'package.json'), 'utf8'));
const rootPkg = JSON.parse(readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
const lock = readFileSync(path.join(repoRoot, 'pnpm-lock.yaml'), 'utf8');

const WEB_DEPENDENCIES = [
  '@coach/coach-engine',
  '@coach/fitness',
  '@coach/planner',
  '@coach/shared',
  '@coach/storage',
  '@radix-ui/react-dialog',
  '@radix-ui/react-label',
  '@radix-ui/react-popover',
  '@radix-ui/react-progress',
  '@radix-ui/react-radio-group',
  '@radix-ui/react-scroll-area',
  '@radix-ui/react-select',
  '@radix-ui/react-separator',
  '@radix-ui/react-slot',
  '@radix-ui/react-switch',
  '@radix-ui/react-tabs',
  '@radix-ui/react-tooltip',
  'class-variance-authority',
  'clsx',
  'fast-xml-parser',
  'fit-file-parser',
  'lucide-react',
  'motion',
  'react',
  'react-dom',
  'react-router-dom',
  'tailwind-merge',
  'zod',
];

const WEB_DEV_DEPENDENCIES = [
  '@tailwindcss/vite',
  '@testing-library/react',
  '@types/react',
  '@types/react-dom',
  '@vitejs/plugin-react',
  'jsdom',
  'tailwindcss',
  'vite',
  'vite-plugin-pwa',
  'vitest',
  'wrangler',
];

const WORKSPACE_LINKS = {
  '@coach/coach-engine': 'link:../../packages/coach-engine',
  '@coach/fitness': 'link:../../packages/fitness',
  '@coach/planner': 'link:../../packages/planner',
  '@coach/shared': 'link:../../packages/shared',
  '@coach/storage': 'link:../../packages/storage',
};

const FORBIDDEN = [
  '@tanstack/react-query',
  '@tanstack/query-core',
  'react-query',
  'swr',
  'dexie',
  'axios',
  'ky',
  'node-fetch',
  'playwright',
  '@playwright/test',
  '@testing-library/user-event',
  'recharts',
  'chart.js',
  'd3',
  'i18next',
  'react-i18next',
  'date-fns',
  'luxon',
  'moment',
];

function importersSection() {
  return lock.split('\nimporters:\n')[1]?.split('\npackages:\n')[0] ?? '';
}

function importerBlock(name) {
  const lines = importersSection().split('\n');
  const start = lines.findIndex((line) => line === `  ${name}:`);
  assert.notEqual(start, -1, `expected a ${name} importer block`);
  let end = start + 1;
  while (end < lines.length && !/^ {2}\S/.test(lines[end])) {
    end += 1;
  }
  return lines.slice(start, end).join('\n');
}

function sectionNames(block, section) {
  const match = new RegExp(`^ {4}${section}:$((?:\\n {6}[^\\n]*)*)`, 'm').exec(block);
  if (match === null) return null;
  return [...match[1].matchAll(/^ {6}'?([@\w./-]+)'?:$/gm)].map((entry) => entry[1]).sort();
}

describe('AC-F01-1 — apps/web declares exactly the three new workspace links and no external package', () => {
  it('pins the exact runtime dependency set with the three workspace:* links', () => {
    assert.deepEqual(Object.keys(webPkg.dependencies).sort(), WEB_DEPENDENCIES);
    for (const name of ['@coach/fitness', '@coach/planner', '@coach/coach-engine']) {
      assert.equal(webPkg.dependencies[name], 'workspace:*', `${name} must be workspace:*`);
    }
    assert.equal(Object.hasOwn(webPkg.dependencies, 'dexie'), false);
  });

  it('leaves every devDependency and the apps/web scripts unchanged', () => {
    assert.deepEqual(Object.keys(webPkg.devDependencies).sort(), WEB_DEV_DEPENDENCIES);
    assert.deepEqual(webPkg.scripts, {
      build: 'vite build',
      deploy: 'wrangler pages deploy dist',
      dev: 'vite',
      preview: 'vite preview',
      typecheck: 'tsc --noEmit',
    });
    assert.equal(webPkg.peerDependencies, undefined);
    assert.equal(webPkg.optionalDependencies, undefined);
  });

  it('pins the root scripts unchanged', () => {
    assert.deepEqual(rootPkg.scripts, {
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
    });
  });
});

describe('AC-F01-1 — the lockfile apps/web importer matches the manifest exactly', () => {
  it('resolves exactly the runtime/dev name sets from the apps/web importer', () => {
    const block = importerBlock('apps/web');
    assert.deepEqual(sectionNames(block, 'dependencies'), WEB_DEPENDENCIES);
    assert.deepEqual(sectionNames(block, 'devDependencies'), WEB_DEV_DEPENDENCIES);
    assert.equal(/^ {4}optionalDependencies:/m.test(block), false);
  });

  it('resolves the five workspace links as workspace:* → link:../../packages/<name>', () => {
    const block = importerBlock('apps/web');
    for (const [name, target] of Object.entries(WORKSPACE_LINKS)) {
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = new RegExp(
        `^ {6}'?${escaped}'?:\\n {8}specifier: workspace:\\*\\n {8}version: ${target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
        'm',
      );
      assert.match(block, pattern, `${name} must resolve to ${target}`);
    }
  });
});

describe('AC-F01-1/DR-108 — no forbidden runtime dependency anywhere', () => {
  it('declares no TanStack, chart, i18n, date, Playwright or user-event package', () => {
    const manifests = [
      path.join(repoRoot, 'package.json'),
      path.join(repoRoot, 'apps', 'web', 'package.json'),
      path.join(repoRoot, 'apps', 'api', 'package.json'),
      ...readdirSync(path.join(repoRoot, 'packages'), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => path.join(repoRoot, 'packages', entry.name, 'package.json')),
    ];
    for (const manifest of manifests) {
      const pkg = JSON.parse(readFileSync(manifest, 'utf8'));
      const names = [
        ...Object.keys(pkg.dependencies ?? {}),
        ...Object.keys(pkg.devDependencies ?? {}),
        ...Object.keys(pkg.optionalDependencies ?? {}),
      ];
      for (const forbidden of FORBIDDEN) {
        if (manifest.includes(`packages${path.sep}storage${path.sep}`) && forbidden === 'dexie') {
          continue;
        }
        assert.equal(
          names.includes(forbidden),
          false,
          `${path.relative(repoRoot, manifest)} declares forbidden ${forbidden}`,
        );
      }
    }
  });

  it('keeps apps/web free of dexie (the only path is the @coach/storage link)', () => {
    assert.equal(Object.hasOwn(webPkg.dependencies ?? {}, 'dexie'), false);
    assert.equal(Object.hasOwn(webPkg.devDependencies ?? {}, 'dexie'), false);
  });
});
