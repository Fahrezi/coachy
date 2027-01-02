/**
 * Phase 11 F01 — dependency, manifest and lockfile pins (AC-F01-11; REQ-F01-1;
 * DR-130 A/B, DR-133 C).
 *
 * F01 adds no dependency, no workspace package and no manifest/tsconfig/exports
 * change: `@coach/shared` keeps its exact DR-14 dependency (`zod`), its exports
 * map stays `{ ".": "./src/index.ts" }`, its tsconfig still includes `src` only,
 * the root scripts and every workspace manifest stay byte-identical in their
 * declared dependency sets, and `pnpm-lock.yaml` gains no importer or package.
 *
 * Deterministic, read-only, no network.
 * Run: node --test --test-concurrency=1 tests/phase-11/f01-demo-data-generator/*.test.mjs
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');

const rootPkg = readJson('package.json');
const lock = readText('pnpm-lock.yaml');

/** Root scripts fixed by the plan — unchanged by Phase 11 (DR-130 A). */
const ROOT_SCRIPTS = {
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

/** Root devDependencies after Phase 10 — unchanged by Phase 11 (DR-130 A). */
const ROOT_DEV_DEPENDENCIES = [
  '@eslint/js',
  'eslint',
  'ical.js',
  'prettier',
  'typescript',
  'typescript-eslint',
  'vitest',
];

const WORKSPACE_SCRIPTS = { typecheck: 'tsc --noEmit' };

/** The exact dependency sets of every workspace manifest — unchanged by Phase 11. */
const MANIFESTS = {
  'apps/web': {
    dependencies: [
      '@coach/coach-engine',
      '@coach/fitness',
      '@coach/planner',
      '@coach/shared',
      '@coach/storage',
      'fast-xml-parser',
      'fit-file-parser',
      'motion',
      'react',
      'react-dom',
      'react-router-dom',
      'zod',
    ],
    devDependencies: [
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
    ],
    scripts: {
      build: 'vite build',
      deploy: 'wrangler pages deploy dist',
      dev: 'vite',
      preview: 'vite preview',
      typecheck: 'tsc --noEmit',
    },
  },
  'apps/api': {
    dependencies: ['hono'],
    devDependencies: ['@cloudflare/workers-types', 'vitest', 'wrangler'],
    scripts: {
      deploy: 'wrangler deploy',
      dev: 'wrangler dev --port 8787',
      typecheck: 'tsc --noEmit',
    },
  },
  'packages/agent': { dependencies: [], devDependencies: [], scripts: WORKSPACE_SCRIPTS },
  'packages/coach-engine': {
    dependencies: ['@coach/fitness', '@coach/shared'],
    devDependencies: [],
    scripts: WORKSPACE_SCRIPTS,
  },
  'packages/fitness': { dependencies: [], devDependencies: [], scripts: WORKSPACE_SCRIPTS },
  'packages/planner': {
    dependencies: ['@coach/fitness', '@coach/shared'],
    devDependencies: [],
    scripts: WORKSPACE_SCRIPTS,
  },
  'packages/shared': {
    dependencies: ['zod'],
    devDependencies: [],
    scripts: WORKSPACE_SCRIPTS,
  },
  'packages/storage': {
    dependencies: ['dexie'],
    devDependencies: ['fake-indexeddb'],
    scripts: WORKSPACE_SCRIPTS,
  },
};

/** The exact workspace package directories — no `packages/demo` (DR-130 B). */
const PACKAGE_DIRS = ['agent', 'coach-engine', 'fitness', 'planner', 'shared', 'storage'];

function readJson(relativePath) {
  return JSON.parse(readFileSync(path.join(repoRoot, relativePath), 'utf8'));
}

function readText(relativePath) {
  return readFileSync(path.join(repoRoot, relativePath), 'utf8');
}

function sortedKeys(object) {
  return Object.keys(object ?? {}).sort();
}

function importersSection() {
  return lock.split('\nimporters:\n')[1]?.split('\npackages:\n')[0] ?? '';
}

function importerBlock(name) {
  const lines = importersSection().split('\n');
  const start = lines.findIndex((line) => line === `  ${name}:` || line === `  ${name}: {}`);
  assert.notEqual(start, -1, `expected a ${name} importer block`);
  if (lines[start].endsWith(': {}')) {
    return lines[start];
  }
  let end = start + 1;
  while (end < lines.length && !/^ {2}\S/.test(lines[end])) {
    end += 1;
  }
  return lines.slice(start, end).join('\n');
}

function sectionNames(block, section) {
  const match = new RegExp(`^ {4}${section}:$((?:\\n {6}[^\\n]*)*)`, 'm').exec(block);
  if (match === null) {
    return null;
  }
  return [...match[1].matchAll(/^ {6}'?([@\w./-]+)'?:$/gm)].map((entry) => entry[1]).sort();
}

describe('DR-130 A — root manifest and scripts stay unchanged', () => {
  it('keeps the root scripts, identity fields and devDependencies unchanged with no dependencies', () => {
    assert.deepEqual(rootPkg.scripts, ROOT_SCRIPTS);
    assert.deepEqual(sortedKeys(rootPkg.devDependencies), ROOT_DEV_DEPENDENCIES);
    assert.equal(rootPkg.dependencies, undefined);
    assert.equal(rootPkg.peerDependencies, undefined);
    assert.equal(rootPkg.optionalDependencies, undefined);
    assert.equal(rootPkg.name, 'coach-app');
    assert.equal(rootPkg.version, '0.0.0');
    assert.equal(rootPkg.private, true);
    assert.equal(rootPkg.type, 'module');
    assert.equal(rootPkg.packageManager, 'pnpm@10.18.0');
    assert.deepEqual(rootPkg.engines, { node: '>=20' });
  });
});

describe('DR-130 A — every workspace manifest keeps its exact dependency set', () => {
  it('declares no new dependency in any apps/* or packages/* manifest', () => {
    for (const [name, expected] of Object.entries(MANIFESTS)) {
      const pkg = readJson(`${name}/package.json`);
      assert.deepEqual(
        sortedKeys(pkg.dependencies),
        [...expected.dependencies].sort(),
        `${name} dependencies changed`,
      );
      assert.deepEqual(
        sortedKeys(pkg.devDependencies),
        [...expected.devDependencies].sort(),
        `${name} devDependencies changed`,
      );
      assert.deepEqual(pkg.scripts, expected.scripts, `${name} scripts changed`);
      assert.equal(pkg.peerDependencies, undefined, `${name} peerDependencies`);
      assert.equal(pkg.optionalDependencies, undefined, `${name} optionalDependencies`);

      const allNames = [
        ...sortedKeys(pkg.dependencies),
        ...sortedKeys(pkg.devDependencies),
        ...sortedKeys(pkg.optionalDependencies),
      ];
      assert.equal(allNames.includes('@coach/demo'), false, `${name} declares @coach/demo`);
      assert.equal(allNames.includes('demo'), false, `${name} declares demo`);
    }
  });
});

describe('DR-130 B — @coach/shared keeps its exact manifest, exports map and tsconfig', () => {
  it('keeps zod as the only dependency, the single exports entry and the src-only tsconfig', () => {
    const pkg = readJson('packages/shared/package.json');
    assert.equal(pkg.name, '@coach/shared');
    assert.equal(pkg.version, '0.0.0');
    assert.equal(pkg.private, true);
    assert.equal(pkg.type, 'module');
    assert.deepEqual(pkg.dependencies, { zod: '^4.6.7' });
    assert.equal(pkg.devDependencies, undefined);
    assert.equal(pkg.peerDependencies, undefined);
    assert.equal(pkg.optionalDependencies, undefined);
    assert.deepEqual(pkg.exports, { '.': './src/index.ts' });
    assert.deepEqual(pkg.scripts, WORKSPACE_SCRIPTS);

    const tsconfig = readJson('packages/shared/tsconfig.json');
    assert.equal(tsconfig.extends, '../../tsconfig.base.json');
    assert.deepEqual(tsconfig.compilerOptions, { noEmit: true });
    assert.deepEqual(tsconfig.include, ['src']);
  });

  it('keeps the workspace package list and pnpm-workspace patterns unchanged (no packages/demo)', () => {
    assert.deepEqual(
      readdirSync(path.join(repoRoot, 'packages'), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort(),
      PACKAGE_DIRS,
    );
    const workspace = readText('pnpm-workspace.yaml')
      .split('\n')
      .map((line) => line.replace(/^\s*-\s*/, '').trim())
      .filter((line) => line.length > 0 && !line.endsWith(':'));
    assert.deepEqual(workspace.sort(), ['apps/*', 'packages/*']);
  });
});

describe('DR-130 A — pnpm-lock.yaml gains no importer or dependency', () => {
  it('keeps the root and packages/shared importer blocks exact and mentions no demo package', () => {
    const rootBlock = importerBlock('.');
    assert.deepEqual(sectionNames(rootBlock, 'devDependencies'), ROOT_DEV_DEPENDENCIES);
    assert.equal(/^ {4}dependencies:/m.test(rootBlock), false);

    const sharedBlock = importerBlock('packages/shared');
    assert.deepEqual(sectionNames(sharedBlock, 'dependencies'), ['zod']);
    assert.equal(sectionNames(sharedBlock, 'devDependencies'), null);
    assert.match(sharedBlock, /^ {6}zod:\n {8}specifier: \^4\.6\.7\n {8}version: 4\.6\.7$/m);

    for (const [name, expected] of Object.entries(MANIFESTS)) {
      const block = importerBlock(name);
      assert.deepEqual(
        sectionNames(block, 'dependencies') ?? [],
        [...expected.dependencies].sort(),
        `${name} lockfile dependencies`,
      );
      assert.deepEqual(
        sectionNames(block, 'devDependencies') ?? [],
        [...expected.devDependencies].sort(),
        `${name} lockfile devDependencies`,
      );
    }

    assert.equal(lock.includes('@coach/demo'), false, 'lockfile must not mention @coach/demo');
    assert.equal(lock.includes('packages/demo'), false, 'lockfile must not mention packages/demo');
  });
});

describe('guard bite control — the manifest and lockfile scans are not a no-op', () => {
  it('detects planted dependency names and importer sections', () => {
    assert.deepEqual(sortedKeys({ b: 1, a: 2 }), ['a', 'b']);
    assert.equal(ROOT_DEV_DEPENDENCIES.includes('ical.js'), true);
    assert.equal(MANIFESTS['packages/shared'].dependencies.includes('zod'), true);
    assert.equal(MANIFESTS['packages/shared'].dependencies.includes('dexie'), false);

    const planted =
      '  packages/shared:\n    dependencies:\n      zod:\n        specifier: ^4.6.7\n        version: 4.6.7\n';
    assert.deepEqual(sectionNames(planted, 'dependencies'), ['zod']);
    assert.equal(sectionNames(planted, 'devDependencies'), null);
  });
});
