/**
 * F01 — Workspace manifest, dependency and lockfile guards (AC-F01-1,
 * REQ-F01-1, AC-F01-1, DR-14).
 *
 * Pins the DR-14 amendment precisely:
 *   - `packages/shared/package.json` declares exactly `dependencies.zod` at the
 *     same range `apps/web` declares, and nothing else changed;
 *   - the lockfile importer for `packages/shared` lists only `zod`, resolving
 *     to the same single version as `apps/web`;
 *   - the other five packages stay dependency-free in manifest and lockfile.
 *
 * Read-only, deterministic, no network. Run: node --test tests/phase-02/f01-*\/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readlinkSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');

// Phase 05 F02 (DR-65 item 6 / DR-69 B, QA-only, pre-authorized, exact): `packages/storage`
// leaves the dependency-free list — DR-65 approves exactly `dexie` (runtime) +
// `fake-indexeddb` (dev) — and is pinned positively below instead of being dropped.
// Phase 08 F01 (DR-96 / DR-98, QA-only, pre-authorized, exact): `packages/coach-engine`
// leaves the dependency-free list and declares exactly its two internal workspace links,
// pinned positively below; the `agent` and `fitness` arms stay byte-identical.
const DEPENDENCY_FREE_PACKAGES = ['agent', 'fitness'];

/** DR-96: the two workspace links `packages/coach-engine` may declare. */
const COACH_ENGINE_DEPS = ['@coach/shared', '@coach/fitness'];

/**
 * Phase 04 F01 QA-only adaptation (DR-49 §C item 3, pre-authorized,
 * scoping-only, additive): `packages/planner` leaves the dependency-free list
 * (four remain) and declares exactly its two internal workspace links. Nothing
 * else changes: no external package, no zod in the planner, no dev/optional
 * field, and the per-manifest allowlist stays a membership check.
 */
const PLANNER_DEPS = ['@coach/shared', '@coach/fitness'];

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function readText(path) {
  return readFileSync(path, 'utf8');
}

/**
 * Parse the `importers:` block of `pnpm-lock.yaml` into
 * `Map<importerPath, { empty: boolean, dependencies: {name: {specifier, version}}, devDependencies: ... }>`.
 */
function parseImporters(lockText) {
  const section = lockText.split('\nimporters:\n')[1]?.split('\npackages:\n')[0] ?? '';
  const importers = new Map();
  let importer = null;
  let group = null;
  let dep = null;

  for (const line of section.split('\n')) {
    if (line.trim().length === 0) continue;

    const header = line.match(/^ {2}(\S+):(.*)$/);
    if (header) {
      importer = {
        empty: header[2].includes('{}'),
        groups: [],
        dependencies: {},
        devDependencies: {},
      };
      importers.set(header[1], importer);
      group = null;
      dep = null;
      continue;
    }
    if (!importer) continue;

    const groupMatch = line.match(/^ {4}(\w+):$/);
    if (groupMatch) {
      group = groupMatch[1];
      importer.groups.push(group);
      dep = null;
      continue;
    }

    const depMatch = line.match(/^ {6}'?([@\w./-]+)'?:$/);
    if (depMatch && group) {
      dep = depMatch[1];
      importer[group][dep] = {};
      continue;
    }

    const valueMatch = line.match(/^ {8}(specifier|version): (.+)$/);
    if (valueMatch && group && dep) {
      importer[group][dep][valueMatch[1]] = valueMatch[2].replace(/^['"]|['"]$/g, '');
    }
  }

  return importers;
}

const sharedManifest = readJson(join(REPO_ROOT, 'packages/shared/package.json'));
const webManifest = readJson(join(REPO_ROOT, 'apps/web/package.json'));
const rootManifest = readJson(join(REPO_ROOT, 'package.json'));
const lockText = readText(join(REPO_ROOT, 'pnpm-lock.yaml'));
const importers = parseImporters(lockText);

describe('AC-F01-1 — packages/shared/package.json declares only zod', () => {
  it('adds exactly one dependency: zod at the same range apps/web declares', () => {
    assert.deepStrictEqual(sharedManifest.dependencies, { zod: '^4.6.7' });
    assert.equal(
      sharedManifest.dependencies.zod,
      webManifest.dependencies?.zod,
      'packages/shared must declare the same zod range as apps/web (single-copy assumption)',
    );
    assert.equal(sharedManifest.devDependencies, undefined, 'no devDependencies allowed');
    assert.equal(sharedManifest.peerDependencies, undefined);
    assert.equal(sharedManifest.optionalDependencies, undefined);
  });

  it('changes no other package.json field (Phase 01 shape preserved)', () => {
    // Phase 04 F01 (DR-49 §C item 3): the additive `exports` key is the only
    // manifest addition; the key list stays exact.
    assert.deepStrictEqual(Object.keys(sharedManifest).sort(), [
      'dependencies',
      'exports',
      'name',
      'private',
      'scripts',
      'type',
      'version',
    ]);
    assert.deepStrictEqual(sharedManifest.exports, { '.': './src/index.ts' });
    assert.equal(sharedManifest.name, '@coach/shared');
    assert.equal(sharedManifest.version, '0.0.0');
    assert.equal(sharedManifest.private, true);
    assert.equal(sharedManifest.type, 'module');
    assert.deepStrictEqual(sharedManifest.scripts, { typecheck: 'tsc --noEmit' });
  });

  it('root package.json declares no runtime dependency and no zod', () => {
    assert.equal(rootManifest.dependencies, undefined);
    assert.equal('zod' in (rootManifest.devDependencies ?? {}), false);
  });

  it('no dependency outside the DR-06/DR-09/DR-14 allowlists was added anywhere', () => {
    const rootAllow = [
      'typescript',
      'eslint',
      '@eslint/js',
      'typescript-eslint',
      'prettier',
      'vitest',
      '@vitest/coverage-v8',
      // Phase 10 F01 QA re-pin (DR-125 B, exact and additive): `ical.js` is a
      // root test-only devDependency (DR-121 B/D); no other dependency is added.
      'ical.js',
    ];
    const packageAllow = {
      shared: ['zod'],
      planner: PLANNER_DEPS,
      // DR-96 (Phase 08 F01): the two workspace links coach-engine may declare.
      'coach-engine': COACH_ENGINE_DEPS,
      // DR-65: the only two packages `packages/storage` may declare.
      storage: ['dexie', 'fake-indexeddb'],
    };
    const appAllow = {
      api: ['hono', 'wrangler', '@cloudflare/workers-types', 'vitest'],
      web: [
        'react',
        'react-dom',
        'react-router-dom',
        'zod',
        // Phase 06 QA-only re-pin (pre-authorized, DR-74 §A / DR-76 item 2,
        // exact and additive, `B-06-03`): the activity-import phase adds the two
        // internal workspace links and the two MIT parser libraries. Nothing is
        // removed and the per-manifest check stays a membership allowlist.
        '@coach/shared',
        '@coach/storage',
        // Phase 09 F01 QA-only re-pin (DR-108 A / DR-111 C, pre-authorized, exact
        // and additive): the three Phase 09 workspace links declared by apps/web.
        '@coach/fitness',
        '@coach/planner',
        '@coach/coach-engine',
        'fast-xml-parser',
        'fit-file-parser',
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
        '@types/react',
        '@types/react-dom',
        'wrangler',
      ],
    };

    const manifests = [
      ['package.json', rootAllow],
      ...['api', 'web'].map((app) => [`apps/${app}/package.json`, appAllow[app]]),
      ...['shared', 'planner', 'coach-engine', ...DEPENDENCY_FREE_PACKAGES].map((pkg) => [
        `packages/${pkg}/package.json`,
        packageAllow[pkg] ?? [],
      ]),
    ];

    for (const [manifestPath, allowed] of manifests) {
      const manifest = readJson(join(REPO_ROOT, manifestPath));
      const declared = [
        ...Object.keys(manifest.dependencies ?? {}),
        ...Object.keys(manifest.devDependencies ?? {}),
      ];
      for (const name of declared) {
        assert.ok(allowed.includes(name), `${manifestPath}: ${name} is outside the allowlist`);
      }
    }
  });
});

describe('AC-F01-1 — lockfile importer for packages/shared', () => {
  it('lists only zod, at specifier ^4.6.7, and no devDependencies', () => {
    const importer = importers.get('packages/shared');
    assert.ok(importer, 'lockfile must contain a packages/shared importer');
    assert.equal(importer.empty, false);
    assert.deepStrictEqual(importer.groups, ['dependencies']);
    assert.deepStrictEqual(Object.keys(importer.dependencies), ['zod']);
    assert.equal(importer.dependencies.zod.specifier, '^4.6.7');
    assert.deepStrictEqual(importer.devDependencies, {});
  });

  it('resolves zod to the same single version as apps/web', () => {
    const sharedZod = importers.get('packages/shared')?.dependencies.zod;
    const webZod = importers.get('apps/web')?.dependencies.zod;
    assert.ok(sharedZod && webZod, 'both importers must declare zod');
    assert.equal(
      sharedZod.version,
      webZod.version,
      'one resolved zod version across the workspace',
    );
    assert.equal(sharedZod.version, '4.6.7');
  });

  it('the remaining dependency-free packages have empty lockfile importers', () => {
    for (const name of DEPENDENCY_FREE_PACKAGES) {
      const importer = importers.get(`packages/${name}`);
      assert.ok(importer, `lockfile must contain a packages/${name} importer`);
      assert.equal(importer.empty, true, `lockfile importer packages/${name} must stay {}`);
      assert.deepStrictEqual(importer.groups, []);
    }
  });

  it('the packages/coach-engine manifest declares exactly its two workspace links (DR-96)', () => {
    const manifest = readJson(join(REPO_ROOT, 'packages/coach-engine/package.json'));
    assert.equal(manifest.name, '@coach/coach-engine');
    assert.equal(manifest.private, true);
    assert.equal(manifest.type, 'module');
    assert.deepStrictEqual(manifest.dependencies, {
      '@coach/shared': 'workspace:*',
      '@coach/fitness': 'workspace:*',
    });
    assert.deepStrictEqual(
      Object.keys(manifest.dependencies).sort(),
      [...COACH_ENGINE_DEPS].sort(),
    );
    assert.deepStrictEqual(manifest.exports, { '.': './src/index.ts' });
    assert.equal(manifest.devDependencies, undefined, 'no devDependencies allowed (DR-96)');
    assert.equal(manifest.peerDependencies, undefined, 'no peerDependencies allowed (DR-96)');
    assert.equal(
      manifest.optionalDependencies,
      undefined,
      'no optionalDependencies allowed (DR-96)',
    );
  });

  it('the packages/coach-engine lockfile importer lists exactly its two linked workspace packages', () => {
    const importer = importers.get('packages/coach-engine');
    assert.ok(importer, 'lockfile must contain a packages/coach-engine importer');
    assert.equal(importer.empty, false);
    assert.deepStrictEqual(importer.groups, ['dependencies']);
    assert.deepStrictEqual(
      Object.keys(importer.dependencies).sort(),
      [...COACH_ENGINE_DEPS].sort(),
    );
    assert.deepStrictEqual(importer.dependencies['@coach/shared'], {
      specifier: 'workspace:*',
      version: 'link:../shared',
    });
    assert.deepStrictEqual(importer.dependencies['@coach/fitness'], {
      specifier: 'workspace:*',
      version: 'link:../fitness',
    });
    assert.deepStrictEqual(importer.devDependencies, {});
  });

  it('the packages/storage importer lists exactly dexie (4.x) and fake-indexeddb (6.x)', () => {
    // Phase 05 F02 (DR-65 item 1/2 + DR-69 B, QA-only, pre-authorized, exact):
    // the empty-importer arm is retired for `packages/storage` by positive
    // pinning — exactly the two approved packages, in the approved sections, with
    // the specifiers the resolved 4.x/6.x line requires and no peer/optional field.
    const importer = importers.get('packages/storage');
    assert.ok(importer, 'lockfile must contain a packages/storage importer');
    assert.equal(importer.empty, false);
    assert.deepStrictEqual(importer.groups, ['dependencies', 'devDependencies']);
    assert.deepStrictEqual(Object.keys(importer.dependencies), ['dexie']);
    assert.deepStrictEqual(Object.keys(importer.devDependencies), ['fake-indexeddb']);
    assert.equal(importer.dependencies.dexie.specifier, '^4.4.7');
    assert.match(importer.dependencies.dexie.version, /^4\.\d+\.\d+/);
    assert.equal(importer.devDependencies['fake-indexeddb'].specifier, '^6.2.9');
    assert.match(importer.devDependencies['fake-indexeddb'].version, /^6\.\d+\.\d+/);
  });

  it('the packages/planner importer lists exactly its two linked workspace packages', () => {
    // Phase 04 F01 (DR-49 §C item 3, additive positive pin, no assertion
    // lowered): the planner importer is non-empty and lists exactly the two
    // `link:` workspace links, with no devDependencies and no external package.
    const importer = importers.get('packages/planner');
    assert.ok(importer, 'lockfile must contain a packages/planner importer');
    assert.equal(importer.empty, false);
    assert.deepStrictEqual(importer.groups, ['dependencies']);
    assert.deepStrictEqual(Object.keys(importer.dependencies).sort(), [...PLANNER_DEPS].sort());
    assert.deepStrictEqual(importer.dependencies['@coach/shared'], {
      specifier: 'workspace:*',
      version: 'link:../shared',
    });
    assert.deepStrictEqual(importer.dependencies['@coach/fitness'], {
      specifier: 'workspace:*',
      version: 'link:../fitness',
    });
    assert.deepStrictEqual(importer.devDependencies, {});
  });

  it('no unexpected importer appeared in the lockfile', () => {
    assert.deepStrictEqual([...importers.keys()].sort(), [
      '.',
      'apps/api',
      'apps/web',
      'packages/agent',
      'packages/coach-engine',
      'packages/fitness',
      'packages/planner',
      'packages/shared',
      'packages/storage',
    ]);
  });
});

describe('AC-F01-1 — one resolved copy of zod on disk', () => {
  it('packages/shared/node_modules/zod points at the same store copy apps/web uses', () => {
    const sharedLink = join(REPO_ROOT, 'packages/shared/node_modules/zod');
    const webLink = join(REPO_ROOT, 'apps/web/node_modules/zod');
    assert.equal(existsSync(sharedLink), true, 'packages/shared must have zod installed');
    assert.equal(existsSync(webLink), true, 'apps/web must have zod installed');
    assert.equal(realpathSync(sharedLink), realpathSync(webLink), 'zod must resolve to one copy');
    assert.match(readlinkSync(sharedLink), /zod@4\.6\.7/);

    const installed = readJson(join(sharedLink, 'package.json'));
    assert.equal(installed.version, '4.6.7');
    assert.equal(installed.license, 'MIT');
  });
});
