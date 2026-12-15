/**
 * F04 — Dependency contract (REQ-F04-7): `zod` added to `apps/web`
 * dependencies inside the DR-06 allowlist as amended by DR-09, and nothing
 * else (no TanStack Query, no Dexie, no HTTP client library).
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

/** DR-06 `apps/web` runtime allowlist (zod arrives here in F04). */
const ALLOWED_RUNTIME = ['react', 'react-dom', 'react-router-dom', 'zod'];
const REQUIRED_RUNTIME = ['react', 'react-dom', 'react-router-dom', 'zod'];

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
    for (const manifest of manifests) {
      const pkg = readJson(path.join(repoRoot, manifest));
      const declared = [
        ...Object.keys(pkg.dependencies ?? {}),
        ...Object.keys(pkg.devDependencies ?? {}),
      ];
      for (const dependency of declared) {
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
        assert.equal(
          block.trim(),
          `${importer}: {}`,
          `lockfile importer ${importer} must be empty`,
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
