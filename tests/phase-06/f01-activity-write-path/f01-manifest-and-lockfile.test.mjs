/**
 * F01 — manifest and lockfile foundation (AC-F01-9; REQ-F01-9, REQ-F01-10, DR-74).
 *
 * Contract under test: `apps/web` gains exactly `@coach/shared` and
 * `@coach/storage` as `workspace:*` links plus `fit-file-parser` and
 * `fast-xml-parser` as runtime dependencies; `packages/storage` gains exactly the
 * one additive `"exports": { ".": "./src/index.ts" }` key; nothing else in any
 * manifest, root script or `packages/storage/src` changes; the lockfile carries
 * the workspace links as `link:` and exactly one resolved copy of each parser
 * library (DR-74 §A, DR-76 item 5).
 *
 * Run: node --test tests/phase-06/f01-activity-write-path/*.test.mjs
 */
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { REPO_ROOT, ROOT_SCRIPTS, readJson, readText } from '../../f01/lib.mjs';

const webManifest = readJson(join(REPO_ROOT, 'apps', 'web', 'package.json'));
const storageManifest = readJson(join(REPO_ROOT, 'packages', 'storage', 'package.json'));
const rootManifest = readJson(join(REPO_ROOT, 'package.json'));
const lockText = readText(join(REPO_ROOT, 'pnpm-lock.yaml'));

/** The four names REQ-F01-9 authorises, and only those. */
const APPROVED_ADDITIONS = [
  '@coach/shared',
  '@coach/storage',
  'fit-file-parser',
  'fast-xml-parser',
  'motion',
  // Phase 09 F01 QA-only re-pin (DR-108 A / DR-111 C, pre-authorized, exact and
  // additive): the three Phase 09 internal workspace links, no external package.
  '@coach/fitness',
  '@coach/planner',
  '@coach/coach-engine',
];

/**
 * The two internal workspace links (DR-74 §A item 3). pnpm resolves a
 * `workspace:*` specifier to the target directory relative to the importer, so
 * `apps/web` links two levels up: `link:../../packages/<name>`.
 */
const WORKSPACE_LINKS = {
  '@coach/shared': 'link:../../packages/shared',
  '@coach/storage': 'link:../../packages/storage',
  '@coach/fitness': 'link:../../packages/fitness',
  '@coach/planner': 'link:../../packages/planner',
  '@coach/coach-engine': 'link:../../packages/coach-engine',
};

/** `apps/web` runtime dependencies before F01 (`zod` arrived in Phase 04 F04). */
const WEB_RUNTIME_BEFORE_F01 = ['react', 'react-dom', 'react-router-dom', 'zod'];

/** `apps/web` dev dependencies as Phase 01-05 left them (DR-06 + DR-09). */
const WEB_DEV_BEFORE_F01 = [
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

/** `apps/web` scripts: F01 changes no script. */
const WEB_SCRIPTS = {
  dev: 'vite',
  build: 'vite build',
  preview: 'vite preview',
  deploy: 'wrangler pages deploy dist',
  typecheck: 'tsc --noEmit',
};

/** `packages/storage` manifest keys after the one additive `exports` key. */
const STORAGE_MANIFEST_KEYS = [
  'dependencies',
  'devDependencies',
  'exports',
  'name',
  'private',
  'scripts',
  'type',
  'version',
];

/** The sixteen `packages/storage/src` files Phase 05 left (REQ-F01-10: unchanged). */
const STORAGE_SRC_FILE_COUNT = 16;

/** The `apps/web` lockfile importer blocks, keyed by importer path. */
function parseImporters(lock) {
  const importersSection = lock.split('\nimporters:\n')[1]?.split('\npackages:\n')[0] ?? '';
  const blocks = new Map();
  let current = null;

  for (const line of importersSection.split('\n')) {
    const header = line.match(/^ {2}(\S+):(?:\s*\{\})?\s*$/);
    if (header) {
      current = header[1];
      blocks.set(current, line);
      continue;
    }

    if (current !== null && line.startsWith('    ')) {
      blocks.set(current, `${blocks.get(current)}\n${line}`);
    }
  }

  return blocks;
}

/** The dependency names of one importer section, sorted, or `null` when absent. */
function sectionNames(block, header) {
  const match = new RegExp(`^ {4}${header}:$((?:\\n {6}[^\\n]*)*)`, 'm').exec(block);
  if (match === null) {
    return null;
  }

  return [...match[1].matchAll(/^ {6}'?([@\w./-]+)'?:$/gm)].map((entry) => entry[1]).sort();
}

/** One `specifier`/`version` pair of an importer dependency, or `null` when absent. */
function entryOf(block, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(
    `^ {6}'?${escaped}'?:\\n {8}specifier: (.+)\\n {8}version: (.+)$`,
    'm',
  ).exec(block);

  return match === null ? null : { specifier: match[1].trim(), version: match[2].trim() };
}

/** Every resolved version of `name` in the lockfile `packages:` section. */
function resolvedVersions(name) {
  const resolvedSection = (lockText.split('\npackages:\n')[1] ?? '').split('\n\nsnapshots:\n')[0];
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  return [...resolvedSection.matchAll(new RegExp(`^ {2}${escaped}@([^\\s:]+):`, 'gm'))].map(
    (match) => match[1],
  );
}

describe('AC-F01-9 — apps/web declares exactly the approved additions', () => {
  it('adds the two workspace links and the two parser libraries as runtime dependencies', () => {
    const declared = Object.keys(webManifest.dependencies ?? {}).sort();

    assert.deepStrictEqual(
      declared,
      [...WEB_RUNTIME_BEFORE_F01, ...APPROVED_ADDITIONS].sort(),
      'apps/web dependencies must be the pre-F01 set plus the four approved names',
    );

    for (const [name, version] of Object.entries(WORKSPACE_LINKS)) {
      assert.equal(
        webManifest.dependencies[name],
        'workspace:*',
        `${name} must be a workspace:* link (DR-74 §A item 3)`,
      );
      assert.ok(version.startsWith('link:'), `${name} resolves as a workspace link`);
    }

    assert.match(
      String(webManifest.dependencies['fit-file-parser']),
      /^[\^~]?3\.\d+\.\d+$/,
      'fit-file-parser must stay on the DR-74 3.x line',
    );
    assert.match(
      String(webManifest.dependencies['fast-xml-parser']),
      /^[\^~]?\d+\.\d+\.\d+$/,
      'fast-xml-parser needs a registry semver range',
    );

    // Dexie stays forbidden as a *declared* apps/web dependency (DR-74 §D):
    // the sanctioned path is the @coach/storage link and its transitive copy.
    assert.equal(
      Object.hasOwn(webManifest.dependencies, 'dexie'),
      false,
      'dexie must not be declared by apps/web',
    );
  });

  it('leaves apps/web devDependencies and scripts untouched', () => {
    assert.deepStrictEqual(
      Object.keys(webManifest.devDependencies ?? {}).sort(),
      WEB_DEV_BEFORE_F01,
      'no devDependency may be added, removed or renamed by F01',
    );

    for (const [name, body] of Object.entries(WEB_SCRIPTS)) {
      assert.equal(webManifest.scripts?.[name], body, `apps/web script ${name}`);
    }
    assert.deepStrictEqual(
      Object.keys(webManifest.scripts ?? {}).sort(),
      Object.keys(WEB_SCRIPTS).sort(),
      'apps/web must not gain or lose a script',
    );
  });
});

describe('AC-F01-9 — packages/storage gains exactly the exports key', () => {
  it('keeps the manifest key set, dependency set and script set exact', () => {
    assert.deepStrictEqual(
      Object.keys(storageManifest).sort(),
      STORAGE_MANIFEST_KEYS,
      'the additive exports key is the only manifest change (DR-74 §A item 4)',
    );
    assert.deepStrictEqual(storageManifest.exports, { '.': './src/index.ts' });
    assert.deepStrictEqual(storageManifest.scripts, { typecheck: 'tsc --noEmit' });
    assert.deepStrictEqual(Object.keys(storageManifest.dependencies ?? {}), ['dexie']);
    assert.match(String(storageManifest.dependencies.dexie), /^\^?4\.\d+\.\d+$/);
    assert.deepStrictEqual(Object.keys(storageManifest.devDependencies ?? {}), ['fake-indexeddb']);
    assert.match(String(storageManifest.devDependencies['fake-indexeddb']), /^\^?6\.\d+\.\d+$/);
    assert.equal(storageManifest.peerDependencies, undefined);
    assert.equal(storageManifest.optionalDependencies, undefined);
  });

  it('leaves packages/storage/src untouched (no module, schema or collection change)', () => {
    const files = readdirSync(join(REPO_ROOT, 'packages', 'storage', 'src'));

    assert.equal(
      files.length,
      STORAGE_SRC_FILE_COUNT,
      `packages/storage/src must stay at ${STORAGE_SRC_FILE_COUNT} files (REQ-F01-10), found ${files
        .sort()
        .join(', ')}`,
    );
  });
});

describe('AC-F01-9 — nothing else in the workspace changes', () => {
  it('keeps the root scripts, root dependency posture and workspace pattern exact', () => {
    assert.deepStrictEqual(
      rootManifest.scripts,
      ROOT_SCRIPTS,
      'no root script changes (REQ-F01-10)',
    );
    assert.equal(rootManifest.dependencies, undefined, 'the root manifest declares no dependency');
    assert.equal(rootManifest.devDependencies?.zod, undefined);
    assert.equal(rootManifest.devDependencies?.['fit-file-parser'], undefined);
    assert.equal(rootManifest.devDependencies?.['fast-xml-parser'], undefined);

    const workspace = readText(join(REPO_ROOT, 'pnpm-workspace.yaml'));
    assert.match(workspace, /^\s*-\s*apps\/\*\s*$/m);
    assert.match(workspace, /^\s*-\s*packages\/\*\s*$/m);
  });
});

describe('AC-F01-9 — the lockfile carries the approved additions', () => {
  const blocks = parseImporters(lockText);

  it('lists the four names in the apps/web importer, links as link: and one copy of each parser', () => {
    const block = blocks.get('apps/web');
    assert.ok(block, 'the lockfile must contain an apps/web importer');

    assert.deepStrictEqual(
      sectionNames(block, 'dependencies'),
      [...WEB_RUNTIME_BEFORE_F01, ...APPROVED_ADDITIONS].sort(),
      'apps/web lockfile dependencies',
    );
    assert.deepStrictEqual(
      sectionNames(block, 'devDependencies'),
      WEB_DEV_BEFORE_F01,
      'apps/web lockfile devDependencies',
    );

    for (const [name, version] of Object.entries(WORKSPACE_LINKS)) {
      assert.deepStrictEqual(
        entryOf(block, name),
        { specifier: 'workspace:*', version },
        `${name} must resolve as a workspace link`,
      );
    }

    const fit = entryOf(block, 'fit-file-parser');
    const xml = entryOf(block, 'fast-xml-parser');
    assert.ok(fit, 'fit-file-parser must be resolved in the apps/web importer');
    assert.ok(xml, 'fast-xml-parser must be resolved in the apps/web importer');
    assert.match(fit.specifier, /^[\^~]?3\.\d+\.\d+$/, 'fit-file-parser specifier stays on 3.x');
    assert.match(fit.version, /^3\.\d+\.\d+/, 'fit-file-parser resolves on the 3.x line');
    assert.match(xml.specifier, /^[\^~]?\d+\.\d+\.\d+$/, 'fast-xml-parser needs a semver range');

    assert.deepStrictEqual(
      resolvedVersions('fit-file-parser').length,
      1,
      'exactly one resolved fit-file-parser copy',
    );
    assert.match(resolvedVersions('fit-file-parser')[0], /^3\./, 'fit-file-parser resolves on 3.x');
    assert.deepStrictEqual(
      resolvedVersions('fast-xml-parser').length,
      1,
      'exactly one resolved fast-xml-parser copy',
    );
    assert.match(
      resolvedVersions('fast-xml-parser')[0],
      /^\d+\./,
      'fast-xml-parser resolves a major',
    );
  });

  it('leaves the packages/storage importer at exactly dexie + fake-indexeddb', () => {
    const block = blocks.get('packages/storage');
    assert.ok(block, 'the lockfile must contain a packages/storage importer');

    assert.deepStrictEqual(sectionNames(block, 'dependencies'), ['dexie']);
    assert.deepStrictEqual(sectionNames(block, 'devDependencies'), ['fake-indexeddb']);
    assert.equal(
      /^ {4}optionalDependencies:/m.test(block),
      false,
      'packages/storage must declare no optionalDependencies',
    );
  });
});
