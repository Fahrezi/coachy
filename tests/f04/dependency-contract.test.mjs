/**
 * F04 — Dependency contract (REQ-F04-7): `zod` added to `apps/web`
 * dependencies inside the DR-06 allowlist as amended by DR-09, and nothing
 * else (no TanStack Query, no Dexie, no HTTP client library).
 *
 * Phase 02 QA adaptation (backlog `B-02-06`, DR-14 / DR-26 B — QA-only,
 * scoping-only, no assertion lowered): the `packages/*` arm of the lockfile
 * importer check is now per-package. `packages/shared` must declare exactly
 * `zod` (the same range and the same resolved version as `apps/web`); the other
 * five package importers stay exactly `{}`, any newly added package importer is
 * still required empty, and the `apps/web`/`apps/api` branches, the
 * `FORBIDDEN` list and every other test in the file are unchanged.
 *
 * Phase 05 F01 QA adaptation (DR-65 item 6 / DR-69 B — QA-only, pre-authorized,
 * exact, scoping-only, no assertion deleted or lowered): `packages/storage`
 * becomes the fifth package importer with dependencies and is pinned to exactly
 * `{ dependencies: [dexie], devDependencies: [fake-indexeddb] }` in both the
 * manifest and lockfile arms. `FORBIDDEN`, both `apps/*` arms and the remaining
 * four `packages/*` importers are byte-identical.
 *
 * Run: node --test tests/f04/*.test.mjs
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';
import { readJson, readText, repoRoot, webDir } from './helpers.mjs';

const webPkg = readJson(path.join(webDir, 'package.json'));
const rootPkg = readJson(path.join(repoRoot, 'package.json'));
const apiPkg = readJson(path.join(repoRoot, 'apps/api/package.json'));

/**
 * DR-06 `apps/web` runtime allowlist (zod arrives here in F04).
 *
 * Phase 06 F01 QA-only re-pin (DR-74 §D / DR-76 item 2, pre-authorized, additive
 * and exact, nothing lowered): `apps/web` gains the two internal workspace links
 * (`@coach/shared`, `@coach/storage`) and the two MIT parser libraries
 * (`fit-file-parser`, `fast-xml-parser`) as runtime dependencies — before → after
 * `[react, react-dom, react-router-dom, zod]` → the six-plus-four list below.
 * `FORBIDDEN` stays byte-identical (the bite control below re-pins it), the
 * per-importer structure is unchanged, both `apps/*` branches are unchanged and
 * the resolved-copy assertions stay exactly as they were.
 */
const WEB_RUNTIME_SET = [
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

const ALLOWED_RUNTIME = [...WEB_RUNTIME_SET];
const REQUIRED_RUNTIME = [...WEB_RUNTIME_SET];

/** DR-06 `apps/web` dev allowlist as amended by DR-09. */
const ALLOWED_DEV = [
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
];

/** Libraries explicitly out of scope for Phase 1 (DR-06). */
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
];

/**
 * DR-14 (Phase 02) / DR-26 B: `packages/shared` may declare exactly `zod` (the
 * same range `apps/web` declares, so pnpm resolves one copy). Every other
 * `packages/*` importer stays exactly `{}`, and any newly added package
 * importer is still required empty by default.
 *
 * Phase 04 F01 QA-only adaptation (DR-49 §C item 4, pre-authorized,
 * scoping-only, additive): `packages/planner` may list exactly its two
 * internal workspace links. The per-importer membership check, the
 * `apps/web`/`apps/api` branches and the `FORBIDDEN` list stay byte-identical.
 */
const PACKAGE_IMPORTER_DEPS = {
  'packages/shared': ['zod'],
  'packages/planner': ['@coach/shared', '@coach/fitness'],
  // Phase 08 F01 QA-only re-pin (DR-96 / DR-98, pre-authorized, exact and
  // additive): `packages/coach-engine` becomes a real package with exactly its
  // two internal workspace links — no external package, no zod, no dev/peer/
  // optional dependency. Every other importer arm stays byte-identical.
  'packages/coach-engine': ['@coach/shared', '@coach/fitness'],
};

/**
 * DR-65 item 1/2 + DR-69 B (Phase 05 F01, QA-only, pre-authorized, exact and
 * scoping-only): `packages/storage` stops being dependency-free and declares
 * exactly the two approved packages — `dexie` (runtime, 4.x) and
 * `fake-indexeddb` (dev-only, 6.x) — so both arms that used to require "nothing
 * anywhere" now pin it positively instead of removing an assertion: the
 * `FORBIDDEN` list and the `apps/*` arms stay byte-identical, and the exact
 * per-section name sets below are stricter than the membership check they
 * replace (an extra, a missing or a section-swapped dependency still fails).
 */
const STORAGE_MANIFEST = {
  dependencies: ['dexie'],
  devDependencies: ['fake-indexeddb'],
};

function installedVersion(packageName) {
  return readJson(path.join(webDir, 'node_modules', packageName, 'package.json')).version;
}

function majorOf(version) {
  return Number(String(version).split('.')[0]);
}

describe('REQ-F04-7 apps/web dependency allowlist (DR-06 + DR-09 + zod)', () => {
  const runtimeDeps = Object.keys(webPkg.dependencies ?? {}).sort();
  const devDeps = Object.keys(webPkg.devDependencies ?? {}).sort();

  it('zod is a runtime dependency of apps/web', () => {
    assert.equal(
      typeof webPkg.dependencies?.zod,
      'string',
      `zod must be declared in apps/web dependencies, got ${JSON.stringify(webPkg.dependencies)}`,
    );
    assert.match(
      String(webPkg.dependencies.zod),
      /^\^?\d+\.\d+\.\d+$/,
      `zod needs a registry semver range, got "${webPkg.dependencies.zod}"`,
    );
    assert.equal(
      webPkg.devDependencies?.zod,
      undefined,
      'zod must not be duplicated as a devDependency',
    );
  });

  it('the installed zod version satisfies the declared range', () => {
    const declared = String(webPkg.dependencies.zod);
    const installed = installedVersion('zod');
    assert.equal(
      majorOf(installed),
      majorOf(declared.replace(/^[^\d]*/, '')),
      `installed zod ${installed} does not match the declared range ${declared}`,
    );
  });

  it('runtime dependencies stay inside the DR-06 allowlist and are all present', () => {
    for (const required of REQUIRED_RUNTIME) {
      assert.ok(runtimeDeps.includes(required), `missing runtime dependency ${required}`);
    }
    for (const dependency of runtimeDeps) {
      assert.ok(
        ALLOWED_RUNTIME.includes(dependency),
        `runtime dependency "${dependency}" is outside the DR-06/DR-09 allowlist`,
      );
    }
  });

  it('dev dependencies stay inside the DR-06 + DR-09 allowlist', () => {
    for (const dependency of devDeps) {
      assert.ok(
        ALLOWED_DEV.includes(dependency),
        `devDependency "${dependency}" is outside the DR-06/DR-09 allowlist`,
      );
    }
  });

  it('no query library, Dexie, HTTP client or Playwright was added anywhere', () => {
    const manifests = [
      'package.json',
      'apps/web/package.json',
      'apps/api/package.json',
      'packages/shared/package.json',
      'packages/fitness/package.json',
      'packages/planner/package.json',
      'packages/coach-engine/package.json',
      'packages/agent/package.json',
      'packages/storage/package.json',
    ];

    // Bite control: the FORBIDDEN list is the DR-06 list, byte-identical, and it
    // still names Dexie — the Phase 05 allowance below is a scoped positive pin,
    // not a deletion of the guard.
    assert.deepEqual(FORBIDDEN, [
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
    ]);

    for (const manifest of manifests) {
      const pkg = readJson(path.join(repoRoot, manifest));

      // DR-65 item 1/2 (Phase 05 F01, QA-only, exact): only `packages/storage`
      // may declare the two approved packages, and only in these sections — no
      // peer/optional dependency, nothing else added.
      if (manifest === 'packages/storage/package.json') {
        assert.deepEqual(Object.keys(pkg.dependencies ?? {}).sort(), [
          ...STORAGE_MANIFEST.dependencies,
        ]);
        assert.deepEqual(Object.keys(pkg.devDependencies ?? {}).sort(), [
          ...STORAGE_MANIFEST.devDependencies,
        ]);
        assert.equal(pkg.peerDependencies, undefined, 'no peerDependencies in packages/storage');
        assert.equal(
          pkg.optionalDependencies,
          undefined,
          'no optionalDependencies in packages/storage',
        );
        assert.match(String(pkg.dependencies.dexie), /^\^?4\.\d+\.\d+$/, 'dexie stays 4.x (DR-65)');
        assert.match(
          String(pkg.devDependencies['fake-indexeddb']),
          /^\^?6\.\d+\.\d+$/,
          'fake-indexeddb stays 6.x (DR-65)',
        );
      }

      const declared = [
        ...Object.keys(pkg.dependencies ?? {}),
        ...Object.keys(pkg.devDependencies ?? {}),
      ];
      for (const dependency of declared) {
        // The one scoped exception: `dexie` is exactly what the storage pin
        // above authorises (runtime section only); every other manifest is
        // checked by the untouched FORBIDDEN list and the TanStack arm below.
        if (manifest === 'packages/storage/package.json' && dependency === 'dexie') {
          continue;
        }
        assert.equal(
          FORBIDDEN.includes(dependency),
          false,
          `${manifest} adds forbidden dependency "${dependency}"`,
        );
        assert.equal(
          dependency.startsWith('@tanstack/'),
          false,
          `${manifest} adds a TanStack dependency "${dependency}"`,
        );
      }
    }
  });

  it('lockfile importers stay per-importer and inside the allowlist', () => {
    const lock = readText(path.join(repoRoot, 'pnpm-lock.yaml'));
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
      if (current && line.startsWith('    ')) {
        blocks.set(current, `${blocks.get(current)}\n${line}`);
      }
    }
    assert.ok(blocks.size > 0, 'expected to parse lockfile importers');

    for (const [importer, block] of blocks.entries()) {
      if (importer.startsWith('packages/')) {
        // DR-65 item 1/2 / DR-69 B (Phase 05 F01, QA-only, exact): the one
        // importer that may hold a runtime *and* a dev dependency is pinned per
        // section, so a dev dependency cannot leak into a runtime section, into
        // another package, or become a peer/optional dependency.
        if (importer === 'packages/storage') {
          assert.match(
            block.trim().split('\n')[0],
            /^packages\/storage:$/,
            'lockfile importer packages/storage must list its dependencies, not be empty',
          );
          const sectionNames = (header) => {
            const match = new RegExp(`^ {4}${header}:$((?:\\n {6}[^\\n]*)*)`, 'm').exec(block);
            if (match === null) {
              return null;
            }
            return [...match[1].matchAll(/^ {6}'?([@\w./-]+)'?:$/gm)]
              .map((entry) => entry[1])
              .sort();
          };
          assert.deepEqual(
            sectionNames('dependencies'),
            [...STORAGE_MANIFEST.dependencies].sort(),
            'lockfile importer packages/storage dependencies',
          );
          assert.deepEqual(
            sectionNames('devDependencies'),
            [...STORAGE_MANIFEST.devDependencies].sort(),
            'lockfile importer packages/storage devDependencies',
          );
          assert.equal(
            /^ {4}optionalDependencies:/m.test(block),
            false,
            'lockfile importer packages/storage must declare no optionalDependencies',
          );
          continue;
        }

        // Phase 08 F01 QA-only re-pin (DR-96 / DR-98, pre-authorized, exact):
        // the coach-engine importer lists exactly its two `link:` workspace
        // dependencies, in `dependencies` only, with no dev/optional/external.
        if (importer === 'packages/coach-engine') {
          assert.match(
            block.trim().split('\n')[0],
            /^packages\/coach-engine:$/,
            'lockfile importer packages/coach-engine must list its dependencies, not be empty',
          );
          assert.equal(
            /^ {4}devDependencies:/m.test(block),
            false,
            'lockfile importer packages/coach-engine must declare no devDependencies',
          );
          assert.equal(
            /^ {4}optionalDependencies:/m.test(block),
            false,
            'lockfile importer packages/coach-engine must declare no optionalDependencies',
          );
          assert.match(block, /^ {4}dependencies:$/m);
          assert.deepEqual(
            [...block.matchAll(/^ {6}'?([@\w./-]+)'?:$/gm)].map((match) => match[1]).sort(),
            [...PACKAGE_IMPORTER_DEPS['packages/coach-engine']].sort(),
            'lockfile importer packages/coach-engine must declare exactly its two workspace links',
          );
          for (const [name, target] of [
            ['@coach/fitness', 'link:../fitness'],
            ['@coach/shared', 'link:../shared'],
          ]) {
            assert.match(
              block,
              new RegExp(
                `^ {6}'?${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}'?:\\n {8}specifier: workspace:\\*\\n {8}version: ${target.replace('.', '\\.')}$`,
                'm',
              ),
              `lockfile importer packages/coach-engine must resolve ${name} to ${target}`,
            );
          }
          continue;
        }

        const allowed = PACKAGE_IMPORTER_DEPS[importer] ?? [];
        if (allowed.length === 0) {
          assert.equal(
            block.trim(),
            `${importer}: {}`,
            `lockfile importer ${importer} must be empty`,
          );
          continue;
        }

        // DR-26 B (QA-only adaptation of backlog B-02-06, scoping-only, no
        // assertion lowered): DR-14 allows `zod` in `packages/shared` only, so
        // that importer is checked per-package — exactly its allowlisted names,
        // in `dependencies`, with no dev/optional dependencies. Every other
        // `packages/*` importer is still required to be exactly `{}` above, and
        // the per-importer structure and membership checks are unchanged.
        assert.match(
          block.trim().split('\n')[0],
          new RegExp(`^${importer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:$`),
          `lockfile importer ${importer} must list its dependencies, not be empty`,
        );
        assert.equal(
          /^ {4}devDependencies:/m.test(block),
          false,
          `lockfile importer ${importer} must declare no devDependencies`,
        );
        assert.equal(
          /^ {4}optionalDependencies:/m.test(block),
          false,
          `lockfile importer ${importer} must declare no optionalDependencies`,
        );
        const packageDeps = [...block.matchAll(/^ {6}'?([@\w./-]+)'?:$/gm)].map(
          (match) => match[1],
        );
        assert.deepEqual(
          packageDeps.sort(),
          [...allowed].sort(),
          `lockfile importer ${importer} must declare exactly its DR-14 dependencies`,
        );
        continue;
      }
      const declared = [...block.matchAll(/^ {6}'?([@\w./-]+)'?:$/gm)]
        .map((match) => match[1])
        .filter((name) => !['devDependencies', 'dependencies'].includes(name));
      if (declared.length === 0) continue;

      if (importer === 'apps/web') {
        for (const name of declared) {
          assert.ok(
            [...ALLOWED_RUNTIME, ...ALLOWED_DEV].includes(name),
            `lockfile dependency ${name} in apps/web not allowlisted`,
          );
        }
        assert.ok(declared.includes('zod'), 'the apps/web lockfile importer must resolve zod');
      }
      if (importer === 'apps/api') {
        for (const name of declared) {
          assert.ok(
            ['hono', 'wrangler', '@cloudflare/workers-types', 'vitest'].includes(name),
            `lockfile dependency ${name} in apps/api not allowlisted`,
          );
        }
      }
    }
  });

  it('packages/storage resolves exactly one dexie 4.x and one fake-indexeddb 6.x (DR-65)', () => {
    const lock = readText(path.join(repoRoot, 'pnpm-lock.yaml'));
    const resolvedSection = (lock.split('\npackages:\n')[1] ?? '').split('\n\nsnapshots:\n')[0];

    assert.deepEqual(
      [...resolvedSection.matchAll(/^ {2}dexie@([^\s:]+):/gm)].map((match) => match[1]),
      ['4.4.7'],
      'exactly one resolved dexie copy, on the DR-65 4.x line',
    );
    assert.deepEqual(
      [...resolvedSection.matchAll(/^ {2}fake-indexeddb@([^\s:]+):/gm)].map((match) => match[1]),
      ['6.2.9'],
      'exactly one resolved fake-indexeddb copy, on the DR-65 6.x line',
    );
  });

  it('packages/shared resolves exactly one zod: the same version as apps/web (DR-14)', () => {
    const lock = readText(path.join(repoRoot, 'pnpm-lock.yaml'));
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
      if (current && line.startsWith('    ')) {
        blocks.set(current, `${blocks.get(current)}\n${line}`);
      }
    }

    const zodBlock = (importer) => {
      const block = blocks.get(importer);
      assert.ok(block, `expected a lockfile importer for ${importer}`);
      const match = block.match(/^ {6}zod:\n {8}specifier: (.+)\n {8}version: (.+)$/m);
      assert.ok(match, `lockfile importer ${importer} must resolve zod`);
      return { specifier: match[1].trim(), version: match[2].trim() };
    };

    const sharedZod = zodBlock('packages/shared');
    const webZod = zodBlock('apps/web');
    assert.equal(sharedZod.specifier, '^4.6.7', 'packages/shared zod range');
    assert.equal(sharedZod.specifier, webZod.specifier, 'same zod range as apps/web');
    assert.equal(
      sharedZod.version,
      webZod.version,
      'one resolved zod version across the workspace',
    );
  });

  it('root scripts and other manifests are untouched by F04', () => {
    assert.equal(rootPkg.scripts.test, 'vitest run');
    assert.equal(rootPkg.scripts.typecheck, 'pnpm -r run typecheck');
    assert.equal(rootPkg.scripts.build, 'pnpm -r --if-present run build');
    assert.deepEqual(Object.keys(apiPkg.dependencies ?? {}), ['hono']);
    assert.equal(apiPkg.devDependencies?.wrangler, webPkg.devDependencies?.wrangler);
    assert.equal(webPkg.scripts.deploy, 'wrangler pages deploy dist');
    assert.equal(webPkg.scripts.typecheck, 'tsc --noEmit');
  });
});
