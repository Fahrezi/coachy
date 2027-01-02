/**
 * F05 — Dependency contract (REQ-F05-9, DR-06).
 *
 * The only new dependency is `vite-plugin-pwa`, declared as a devDependency of
 * `apps/web`. No `workbox-*` package may be declared directly in any
 * `package.json`, and the runtime allowlist is unchanged from F04.
 *
 * Run: node --test tests/f05/*.test.mjs
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';
import { readJson, readText, repoRoot, webDir } from './helpers.mjs';

const webPkg = readJson(path.join(webDir, 'package.json'));
const rootPkg = readJson(path.join(repoRoot, 'package.json'));
const apiPkg = readJson(path.join(repoRoot, 'apps/api/package.json'));

const MANIFESTS = [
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

/**
 * Phase 06 QA-only re-pin (pre-authorized, DR-74 §A / DR-76 item 2, exact and
 * additive): the activity-import phase adds the two internal workspace links and
 * the two MIT parser libraries. Nothing is removed or loosened — every previous
 * name stays, and all four additions stay on the allowlist only as runtime
 * dependencies, so `vite-plugin-pwa` remains dev-only.
 */
const DR74_RUNTIME = [
  '@coach/shared',
  '@coach/storage',
  'fast-xml-parser',
  'fit-file-parser',
  'motion',
  // Phase 09 F01 QA-only re-pin (DR-108 A / DR-111 C, pre-authorized, exact and
  // additive): the three Phase 09 internal workspace links, no external package.
  '@coach/fitness',
  '@coach/planner',
  '@coach/coach-engine',
];

/** DR-06 runtime allowlist for apps/web (zod arrives in F04; DR-74 adds four names). */
const ALLOWED_RUNTIME = ['react', 'react-dom', 'react-router-dom', 'zod', ...DR74_RUNTIME];

/** DR-06 + DR-09 dev allowlist for apps/web (vite-plugin-pwa is DR-06). */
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

function installedVersion(packageName) {
  return readJson(path.join(webDir, 'node_modules', packageName, 'package.json')).version;
}

function majorOf(version) {
  return Number(
    String(version)
      .replace(/^[^\d]*/, '')
      .split('.')[0],
  );
}

describe('REQ-F05-9 vite-plugin-pwa is the only new dependency (dev only)', () => {
  const runtimeDeps = Object.keys(webPkg.dependencies ?? {}).sort();
  const devDeps = Object.keys(webPkg.devDependencies ?? {}).sort();

  it('apps/web declares vite-plugin-pwa as a devDependency with a semver range', () => {
    assert.equal(
      typeof webPkg.devDependencies?.['vite-plugin-pwa'],
      'string',
      `vite-plugin-pwa must be a devDependency, devDependencies: ${devDeps.join(', ')}`,
    );
    assert.match(
      String(webPkg.devDependencies['vite-plugin-pwa']),
      /^\^\d+\.\d+\.\d+$/,
      `vite-plugin-pwa needs a caret semver range, got "${webPkg.devDependencies['vite-plugin-pwa']}"`,
    );
    assert.equal(
      webPkg.dependencies?.['vite-plugin-pwa'],
      undefined,
      'vite-plugin-pwa must not be a runtime dependency',
    );
  });

  it('the installed vite-plugin-pwa version matches the declared range', () => {
    const declared = String(webPkg.devDependencies['vite-plugin-pwa']);
    const installed = installedVersion('vite-plugin-pwa');
    assert.equal(
      majorOf(installed),
      majorOf(declared),
      `installed vite-plugin-pwa ${installed} does not match declared ${declared}`,
    );
  });

  it('runtime dependencies stay on the DR-06 allowlist (no PWA runtime dependency)', () => {
    for (const dependency of runtimeDeps) {
      assert.ok(
        ALLOWED_RUNTIME.includes(dependency),
        `runtime dependency "${dependency}" is outside the DR-06 allowlist`,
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

  it('no workbox-* package is declared directly in any package.json', () => {
    for (const manifest of MANIFESTS) {
      const pkg = readJson(path.join(repoRoot, manifest));
      const declared = [
        ...Object.keys(pkg.dependencies ?? {}),
        ...Object.keys(pkg.devDependencies ?? {}),
        ...Object.keys(pkg.peerDependencies ?? {}),
        ...Object.keys(pkg.optionalDependencies ?? {}),
      ];
      for (const dependency of declared) {
        assert.equal(
          /^(workbox-|@workbox\/)/.test(dependency),
          false,
          `${manifest} declares Workbox package "${dependency}" directly (REQ-F05-9)`,
        );
      }
    }
  });

  it('vite-plugin-pwa is not declared by any other workspace package', () => {
    for (const manifest of MANIFESTS.filter((entry) => entry !== 'apps/web/package.json')) {
      const pkg = readJson(path.join(repoRoot, manifest));
      const declared = [
        ...Object.keys(pkg.dependencies ?? {}),
        ...Object.keys(pkg.devDependencies ?? {}),
      ];
      assert.equal(
        declared.includes('vite-plugin-pwa'),
        false,
        `${manifest} must not declare vite-plugin-pwa`,
      );
    }
  });

  it('the lockfile resolves vite-plugin-pwa once, only for the apps/web importer', () => {
    const lock = readText(path.join(repoRoot, 'pnpm-lock.yaml'));
    const importers = lock.split('\nimporters:\n')[1]?.split('\npackages:\n')[0] ?? '';
    assert.ok(importers.length > 0, 'expected a pnpm lockfile importers section');

    const webImporter =
      importers.split(/\n {2}(?=\S)/).find((block) => block.startsWith('apps/web:')) ?? '';
    assert.match(
      webImporter,
      /vite-plugin-pwa:\s*\n\s*specifier: \^\d+\.\d+\.\d+/,
      'the apps/web lockfile importer must resolve vite-plugin-pwa',
    );

    const packagesSection = lock.slice(lock.indexOf('\npackages:\n'));
    const resolved = [
      ...new Set(
        [...packagesSection.matchAll(/^\s{2}'?vite-plugin-pwa@([^:'\s(]+)'?:/gm)].map(
          (match) => match[1],
        ),
      ),
    ];
    assert.equal(
      resolved.length,
      1,
      `lockfile must resolve exactly one vite-plugin-pwa version, got ${resolved.join(', ')}`,
    );
  });

  it('root scripts and the F02/F04 manifests are untouched by F05', () => {
    assert.equal(rootPkg.scripts.test, 'vitest run');
    assert.equal(rootPkg.scripts.build, 'pnpm -r --if-present run build');
    assert.deepEqual(Object.keys(apiPkg.dependencies ?? {}), ['hono']);
    assert.equal(webPkg.scripts.deploy, 'wrangler pages deploy dist');
    assert.equal(webPkg.scripts.build, 'vite build');
    assert.equal(webPkg.scripts.typecheck, 'tsc --noEmit');
  });
});
