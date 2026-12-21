/**
 * Phase 04 F01 QA acceptance — failure-mode guard bite (Required Test Coverage
 * "failure modes: a forbidden dependency field or a stale lockfile fails closed").
 *
 * Copies the working tree (minus heavy node_modules, with workspace
 * node_modules links) into an OS temp directory and mutates the COPY ONLY to
 * prove the durable guards fail closed:
 *   - tests/f01/workspace-contract.test.mjs (planner positive pinning)
 *   - tests/f04/dependency-contract.test.mjs (planner lockfile importer)
 *   - tests/phase-02/f01.../f01-workspace-manifest.test.mjs (shared manifest keys)
 * The repository itself is never modified. Deterministic, no network.
 */
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { REPO_ROOT, readJson, runNodeTest } from './helpers';

const EXCLUDED = new Set(['node_modules', '.openidea', 'dist', 'coverage', '.wrangler']);

const F01_GUARD = 'tests/f01/workspace-contract.test.mjs';
const F04_GUARD = 'tests/f04/dependency-contract.test.mjs';
const PHASE02_GUARD = 'tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs';

let workDir = '';
const originalFiles = new Map<string, string>();

function writeTemp(relPath: string, content: string) {
  const target = join(workDir, relPath);
  if (!originalFiles.has(relPath)) {
    originalFiles.set(relPath, readFileSync(target, 'utf8'));
  }
  writeFileSync(target, content);
}

function restoreTemp() {
  for (const [relPath, content] of originalFiles) {
    writeFileSync(join(workDir, relPath), content);
  }
  originalFiles.clear();
  const extra = join(workDir, 'packages/planner/src/extra.ts');
  if (existsSync(extra)) rmSync(extra, { force: true });
}

beforeAll(() => {
  workDir = mkdtempSync(join(tmpdir(), 'qa-f01-guard-bite-'));
  cpSync(REPO_ROOT, workDir, {
    recursive: true,
    filter: (source) => {
      const rel = relative(REPO_ROOT, source);
      if (rel === '') return true;
      return rel.split(sep).every((segment) => !EXCLUDED.has(segment));
    },
  });

  // Link installed dependencies so the guards imported by node resolve
  // (`eslint`, `prettier`) and the on-disk zod copy checks still hold. The root
  // `node_modules` is a real directory of per-entry symlinks (not a single
  // symlink) so `git check-ignore node_modules/x` in the copied repo still
  // evaluates the .gitignore rule instead of hitting "beyond a symbolic link".
  mkdirSync(join(workDir, 'node_modules'), { recursive: true });
  for (const entry of readdirSync(join(REPO_ROOT, 'node_modules'))) {
    symlinkSync(
      join(REPO_ROOT, 'node_modules', entry),
      join(workDir, 'node_modules', entry),
      'dir',
    );
  }
  const projects = readdirSync(join(workDir, 'packages')).map((name) => `packages/${name}`);
  const appsDir = join(workDir, 'apps');
  if (existsSync(appsDir)) {
    for (const app of readdirSync(appsDir)) projects.push(`apps/${app}`);
  }
  for (const project of projects) {
    const sourceModules = join(REPO_ROOT, project, 'node_modules');
    const targetModules = join(workDir, project, 'node_modules');
    if (existsSync(sourceModules) && !existsSync(targetModules)) {
      symlinkSync(sourceModules, targetModules, 'dir');
    }
  }
}, 60_000);

afterAll(() => {
  if (workDir) rmSync(workDir, { recursive: true, force: true });
});

describe('F01 guard bite — a forbidden dependency field fails closed', () => {
  it('baselines are green in the unmutated copy', () => {
    const f01 = runNodeTest(workDir, F01_GUARD);
    expect(f01.status, f01.output).toBe(0);
    const f04 = runNodeTest(workDir, F04_GUARD);
    expect(f04.status, f04.output).toBe(0);
    const phase02 = runNodeTest(workDir, PHASE02_GUARD);
    expect(phase02.status, phase02.output).toBe(0);
    restoreTemp();
  }, 60_000);

  it('a zod devDependency on packages/planner fails the f01 with-fitness manifest pin', () => {
    const manifestPath = join(workDir, 'packages/planner/package.json');
    const manifest = readJson<Record<string, unknown>>(manifestPath);
    writeTemp(
      'packages/planner/package.json',
      `${JSON.stringify({ ...manifest, devDependencies: { zod: '^4.6.7' } }, null, 2)}\n`,
    );

    const result = runNodeTest(workDir, F01_GUARD);
    restoreTemp();

    expect(result.status).not.toBe(0);
    expect(result.output).toMatch(/not ok/);
  }, 60_000);

  it('an extra dependency on packages/planner fails the f01 allowlist arm', () => {
    const manifestPath = join(workDir, 'packages/planner/package.json');
    const manifest = readJson<{ dependencies: Record<string, string> }>(manifestPath);
    writeTemp(
      'packages/planner/package.json',
      `${JSON.stringify(
        { ...manifest, dependencies: { ...manifest.dependencies, zod: '^4.6.7' } },
        null,
        2,
      )}\n`,
    );

    const result = runNodeTest(workDir, F01_GUARD);
    restoreTemp();

    expect(result.status).not.toBe(0);
    expect(result.output).toMatch(/not ok/);
  }, 60_000);

  it('an extra src file in packages/planner fails the exact seventeen-file pin', () => {
    writeFileSync(join(workDir, 'packages/planner/src/extra.ts'), 'export const extra = 1;\n');
    const result = runNodeTest(workDir, F01_GUARD);
    restoreTemp();

    expect(result.status).not.toBe(0);
    expect(result.output).toMatch(/not ok/);
  }, 60_000);

  it('a resurrected PACKAGE_NAME in the planner barrel fails the f01 barrel pin', () => {
    const barrelPath = join(workDir, 'packages/planner/src/index.ts');
    writeTemp(
      'packages/planner/src/index.ts',
      `${readFileSync(barrelPath, 'utf8')}\nexport const PACKAGE_NAME = '@coach/planner';\n`,
    );
    const result = runNodeTest(workDir, F01_GUARD);
    restoreTemp();

    expect(result.status).not.toBe(0);
    expect(result.output).toMatch(/not ok/);
  }, 60_000);

  it('dropping the shared exports key fails the phase-02 manifest key pin', () => {
    const sharedPath = join(workDir, 'packages/shared/package.json');
    const shared = readJson<Record<string, unknown>>(sharedPath);
    const withoutExports = { ...shared };
    delete withoutExports.exports;
    writeTemp('packages/shared/package.json', `${JSON.stringify(withoutExports, null, 2)}\n`);

    const result = runNodeTest(workDir, PHASE02_GUARD);
    restoreTemp();

    expect(result.status).not.toBe(0);
    expect(result.output).toMatch(/not ok/);
  }, 60_000);

  it('an external dependency in the planner lockfile importer fails the f04 importer pin', () => {
    const lockPath = join(workDir, 'pnpm-lock.yaml');
    const lock = readFileSync(lockPath, 'utf8');
    const marker = ['  packages/planner:', '    dependencies:', "      '@coach/fitness':"].join(
      '\n',
    );
    expect(lock.includes(marker)).toBe(true);
    const mutated = lock.replace(
      marker,
      [
        '  packages/planner:',
        '    dependencies:',
        '      lodash:',
        '        specifier: ^4.17.21',
        '        version: 4.17.21',
        "      '@coach/fitness':",
      ].join('\n'),
    );
    writeTemp('pnpm-lock.yaml', mutated);

    const result = runNodeTest(workDir, F04_GUARD);
    restoreTemp();

    expect(result.status).not.toBe(0);
    expect(result.output).toMatch(/not ok/);
  }, 60_000);

  it('a stale lockfile (planner package.json drifts) fails pnpm install --frozen-lockfile', () => {
    // Minimal fresh workspace copy: pnpm validates the lockfile against the
    // manifests before touching node_modules (no modules link needed).
    const staleDir = mkdtempSync(join(tmpdir(), 'qa-f01-stale-lock-'));
    try {
      for (const file of ['package.json', 'pnpm-workspace.yaml', 'pnpm-lock.yaml']) {
        cpSync(join(REPO_ROOT, file), join(staleDir, file));
      }
      for (const project of ['apps/api', 'apps/web']) {
        mkdirSync(join(staleDir, project), { recursive: true });
        cpSync(join(REPO_ROOT, project, 'package.json'), join(staleDir, project, 'package.json'));
      }
      for (const name of readdirSync(join(REPO_ROOT, 'packages'))) {
        mkdirSync(join(staleDir, 'packages', name), { recursive: true });
        cpSync(
          join(REPO_ROOT, 'packages', name, 'package.json'),
          join(staleDir, 'packages', name, 'package.json'),
        );
      }
      const manifestPath = join(staleDir, 'packages/planner/package.json');
      const manifest = readJson<{ dependencies: Record<string, string> }>(manifestPath);
      writeFileSync(
        manifestPath,
        `${JSON.stringify(
          {
            ...manifest,
            dependencies: { ...manifest.dependencies, '@coach/agent': 'workspace:*' },
          },
          null,
          2,
        )}\n`,
      );

      const result = spawnSync('pnpm', ['install', '--frozen-lockfile'], {
        cwd: staleDir,
        encoding: 'utf8',
        timeout: 120_000,
        env: { ...process.env, CI: 'true' },
      });

      expect(result.status).not.toBe(0);
      expect(`${result.stdout ?? ''}${result.stderr ?? ''}`).toMatch(
        /ERR_PNPM_OUTDATED_LOCKFILE|frozen-lockfile/,
      );
    } finally {
      rmSync(staleDir, { recursive: true, force: true });
    }
  }, 120_000);
});
