/**
 * Phase 10 F01 — dependency and lockfile pins (AC-F01-11; REQ-F01-14;
 * DR-121 A/B/D, DR-123 C).
 *
 * `ical.js` is a **test-only** root devDependency: exactly one new name in the
 * root `devDependencies`, exactly one new root importer entry in
 * `pnpm-lock.yaml`. No other manifest or importer changes, root `scripts` stay
 * byte-identical, no runtime dependency appears anywhere (no tz library, no
 * calendar library), and no production source imports `ical.js`.
 *
 * Deterministic, read-only, no network.
 * Run: node --test --test-concurrency=1 tests/phase-10/f01-ics-builder/*.test.mjs
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');

const rootPkg = readJson('package.json');
const lock = readFileSync(path.join(repoRoot, 'pnpm-lock.yaml'), 'utf8');

/** Root scripts fixed by plan.md — unchanged by Phase 10 (DR-121 B). */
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

/** Root devDependencies after F01: the five Phase 01 names, `typescript-eslint`, and `ical.js`. */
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

/** The exact dependency sets of every other manifest — unchanged by Phase 10. */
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

/** Runtime libraries that would break DR-121 A (no tz library, no calendar/Google library). */
const FORBIDDEN_EVERYWHERE = [
  'luxon',
  'date-fns',
  'date-fns-tz',
  '@js-joda/core',
  '@js-joda/timezone',
  'moment',
  'moment-timezone',
  'timezone-support',
  'tzdata',
  'node-ical',
  'rrule',
  'ics',
  'calendar-link',
  'googleapis',
  'google-auth-library',
];

const ICAL_IMPORT =
  /(?:from\s+|import\s*\(\s*|require\s*\(\s*)['"]ical\.js['"]|^\s*import\s+['"]ical\.js['"]/m;

function readJson(relativePath) {
  return JSON.parse(readFileSync(path.join(repoRoot, relativePath), 'utf8'));
}

function readText(absolutePath) {
  return readFileSync(absolutePath, 'utf8');
}

function sortedKeys(object) {
  return Object.keys(object ?? {}).sort();
}

function listFiles(dir, prefix = '', skip = new Set()) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (skip.has(entry.name)) {
      return [];
    }
    const relative = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    return entry.isDirectory() ? listFiles(path.join(dir, entry.name), relative, skip) : [relative];
  });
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

describe('REQ-F01-14 — root devDependencies gain exactly ical.js and nothing else', () => {
  it('adds only ical.js (2.x) to the root devDependencies', () => {
    assert.deepEqual(sortedKeys(rootPkg.devDependencies), ROOT_DEV_DEPENDENCIES);
    assert.equal(ROOT_DEV_DEPENDENCIES.length, 7);
    assert.match(rootPkg.devDependencies['ical.js'], /^\^?2(\.\d+)*$/);

    assert.equal(rootPkg.dependencies, undefined);
    assert.equal(rootPkg.peerDependencies, undefined);
    assert.equal(rootPkg.optionalDependencies, undefined);
  });

  it('keeps the root scripts, identity fields and engines unchanged', () => {
    assert.deepEqual(rootPkg.scripts, ROOT_SCRIPTS);
    assert.equal(rootPkg.name, 'coach-app');
    assert.equal(rootPkg.version, '0.0.0');
    assert.equal(rootPkg.private, true);
    assert.equal(rootPkg.type, 'module');
    assert.equal(rootPkg.packageManager, 'pnpm@10.18.0');
    assert.deepEqual(rootPkg.engines, { node: '>=20' });
  });

  it('declares ical.js in no other manifest and no tz or calendar library anywhere', () => {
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
      assert.equal(sortedKeys(pkg.dependencies).includes('ical.js'), false);
      assert.equal(sortedKeys(pkg.devDependencies).includes('ical.js'), false);

      const allNames = [
        ...sortedKeys(pkg.dependencies),
        ...sortedKeys(pkg.devDependencies),
        ...sortedKeys(pkg.optionalDependencies),
      ];
      for (const forbidden of FORBIDDEN_EVERYWHERE) {
        assert.equal(
          allNames.includes(forbidden),
          false,
          `${name} declares forbidden ${forbidden}`,
        );
      }
    }

    const rootNames = [
      ...sortedKeys(rootPkg.dependencies),
      ...sortedKeys(rootPkg.devDependencies),
      ...sortedKeys(rootPkg.optionalDependencies),
    ];
    for (const forbidden of FORBIDDEN_EVERYWHERE) {
      assert.equal(rootNames.includes(forbidden), false, `root declares forbidden ${forbidden}`);
    }
  });
});

describe('REQ-F01-14 — the lockfile gains only the root ical.js entry', () => {
  it('lists exactly the seven root devDependencies including ical.js 2.x', () => {
    const block = importerBlock('.');
    assert.deepEqual(sectionNames(block, 'devDependencies'), ROOT_DEV_DEPENDENCIES);
    assert.equal(/^ {4}dependencies:/m.test(block), false, 'root importer has no dependencies');
    assert.equal(/^ {4}optionalDependencies:/m.test(block), false);
    assert.match(block, /^ {6}ical\.js:\n {8}specifier: \^?2(\.\d+)*\n {8}version: 2\.\d+\.\d+$/m);
  });

  it('leaves every workspace importer unchanged and free of ical.js', () => {
    for (const [name, expected] of Object.entries(MANIFESTS)) {
      const block = importerBlock(name);
      const dependencies = sectionNames(block, 'dependencies') ?? [];
      const devDependencies = sectionNames(block, 'devDependencies') ?? [];

      assert.deepEqual(dependencies, [...expected.dependencies].sort(), `${name} importer deps`);
      assert.deepEqual(
        devDependencies,
        [...expected.devDependencies].sort(),
        `${name} importer devDeps`,
      );
      assert.equal(
        dependencies.includes('ical.js'),
        false,
        `${name} importer must not add ical.js`,
      );
      assert.equal(
        devDependencies.includes('ical.js'),
        false,
        `${name} importer must not add ical.js`,
      );
    }

    // Only the root importer mentions ical.js at all.
    const mentioned = importersSection()
      .split('\n')
      .filter((line) => line.includes('ical.js'));
    assert.equal(mentioned.length, 1, 'ical.js must appear in the root importer only');
  });
});

describe('REQ-F01-11/REQ-F01-14 — production source never imports ical.js', () => {
  it('keeps ical.js out of every apps/*/src and packages/*/src production module', () => {
    const skip = new Set(['node_modules', '.vite', '.vite-temp', 'dist', 'coverage']);
    const roots = [
      ...readdirSync(path.join(repoRoot, 'apps'), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => path.join('apps', entry.name, 'src')),
      ...readdirSync(path.join(repoRoot, 'packages'), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => path.join('packages', entry.name, 'src')),
    ];

    let scanned = 0;
    for (const root of roots) {
      let files;
      try {
        files = listFiles(path.join(repoRoot, root), '', skip);
      } catch {
        continue;
      }
      for (const file of files) {
        if (!/\.(?:ts|tsx|mts|js|mjs)$/.test(file)) {
          continue;
        }
        scanned += 1;
        const source = readText(path.join(repoRoot, root, file));
        assert.equal(ICAL_IMPORT.test(source), false, `${root}/${file} imports ical.js`);
      }
    }
    assert.equal(scanned > 50, true, 'expected to scan the production source tree');
  });

  it('imports ical.js only from the Phase 10 acceptance suites under tests/phase-10', () => {
    const skip = new Set(['node_modules', '.vite', '.vite-temp']);
    const files = listFiles(path.join(repoRoot, 'tests'), '', skip).filter((file) =>
      /\.(?:ts|tsx|mjs)$/.test(file),
    );

    const importers = [];
    for (const file of files) {
      const relative = `tests/${file}`;
      if (relative === 'tests/phase-10/f01-ics-builder/f01-deps-pins.test.mjs') {
        continue;
      }
      const source = readText(path.join(repoRoot, 'tests', file));
      if (ICAL_IMPORT.test(source)) {
        importers.push(relative);
      }
    }

    assert.equal(importers.length > 0, true, 'expected the Phase 10 parser suites to import it');
    for (const importer of importers) {
      assert.equal(
        importer.startsWith('tests/phase-10/'),
        true,
        `${importer} imports ical.js outside tests/phase-10`,
      );
    }
  });
});

describe('guard bite control — the dependency scan is not a no-op', () => {
  it('detects planted imports and planted dependency names', () => {
    assert.equal(ICAL_IMPORT.test("import ICAL from 'ical.js';"), true);
    assert.equal(ICAL_IMPORT.test("const ical = await import('ical.js');"), true);
    assert.equal(ICAL_IMPORT.test("const ical = require('ical.js');"), true);
    assert.equal(ICAL_IMPORT.test("import type { PlanIcsInput } from '@coach/planner';"), false);
    assert.equal(ICAL_IMPORT.test("const name = 'ical.js is test-only';"), false);

    assert.deepEqual(sortedKeys({ b: 1, a: 2 }), ['a', 'b']);
    assert.equal(FORBIDDEN_EVERYWHERE.includes('luxon'), true);
    assert.equal(ROOT_DEV_DEPENDENCIES.includes('ical.js'), true);
  });
});
