/**
 * Phase 04 F01 QA acceptance — manifests, additive `exports` keys, workspace
 * links and lockfile importer (REQ-F01-1, REQ-F01-2, REQ-F01-3, AC-F01-2,
 * AC-F01-3, AC-F01-6, AC-F01-8, DR-49 A/B).
 *
 * Written from the feature card and DR-49 before reading the implementation.
 * Read-only and deterministic.
 */
import { existsSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { PLANNER_DIR, REPO_ROOT, parseLockfileImporters, readJson, readText } from './helpers';

const plannerPkg = readJson<Record<string, unknown>>(join(PLANNER_DIR, 'package.json'));
const sharedPkg = readJson<Record<string, unknown>>(
  join(REPO_ROOT, 'packages/shared/package.json'),
);
const fitnessPkg = readJson<Record<string, unknown>>(
  join(REPO_ROOT, 'packages/fitness/package.json'),
);
const lockText = readText(join(REPO_ROOT, 'pnpm-lock.yaml'));
const importers = parseLockfileImporters(lockText);

const PLANNER_DEPS = {
  '@coach/shared': 'workspace:*',
  '@coach/fitness': 'workspace:*',
};

describe('AC-F01-2 / REQ-F01-1 — packages/planner declares exactly the two workspace links', () => {
  it('keeps the contracted manifest identity and the single typecheck script', () => {
    expect(plannerPkg.name).toBe('@coach/planner');
    expect(plannerPkg.version).toBe('0.0.0');
    expect(plannerPkg.private).toBe(true);
    expect(plannerPkg.type).toBe('module');
    expect(plannerPkg.scripts).toEqual({ typecheck: 'tsc --noEmit' });
  });

  it('declares exactly the two runtime workspace dependencies and no other field', () => {
    expect(plannerPkg.dependencies).toEqual(PLANNER_DEPS);
    expect(Object.keys(plannerPkg).sort()).toEqual([
      'dependencies',
      'name',
      'private',
      'scripts',
      'type',
      'version',
    ]);
  });

  it('declares no devDependencies, peerDependencies or optionalDependencies', () => {
    expect(plannerPkg.devDependencies).toBeUndefined();
    expect(plannerPkg.peerDependencies).toBeUndefined();
    expect(plannerPkg.optionalDependencies).toBeUndefined();
  });

  it('declares no zod and no external package anywhere in the manifest', () => {
    const manifestText = readText(join(PLANNER_DIR, 'package.json'));
    expect(/\bzod\b/.test(manifestText)).toBe(false);
    for (const value of Object.values(plannerPkg.dependencies as Record<string, string>)) {
      expect(value).toBe('workspace:*');
    }
    for (const key of [
      'devDependencies',
      'peerDependencies',
      'optionalDependencies',
      'bundledDependencies',
    ]) {
      expect(key in plannerPkg, `planner manifest must not declare ${key}`).toBe(false);
    }
  });
});

describe('AC-F01-3 / REQ-F01-2 — shared and fitness gain only the additive exports key', () => {
  const EXPECTED_EXPORTS = { '.': './src/index.ts' };

  it('packages/shared/package.json has exactly the Phase 02 keys plus exports', () => {
    expect(Object.keys(sharedPkg).sort()).toEqual([
      'dependencies',
      'exports',
      'name',
      'private',
      'scripts',
      'type',
      'version',
    ]);
    expect(sharedPkg.name).toBe('@coach/shared');
    expect(sharedPkg.version).toBe('0.0.0');
    expect(sharedPkg.private).toBe(true);
    expect(sharedPkg.type).toBe('module');
    expect(sharedPkg.scripts).toEqual({ typecheck: 'tsc --noEmit' });
    expect(sharedPkg.dependencies).toEqual({ zod: '^4.6.7' });
    expect(sharedPkg.exports).toEqual(EXPECTED_EXPORTS);
    expect('main' in sharedPkg).toBe(false);
    expect('types' in sharedPkg).toBe(false);
  });

  it('packages/fitness/package.json has exactly the Phase 03 keys plus exports', () => {
    expect(Object.keys(fitnessPkg).sort()).toEqual([
      'exports',
      'name',
      'private',
      'scripts',
      'type',
      'version',
    ]);
    expect(fitnessPkg.name).toBe('@coach/fitness');
    expect(fitnessPkg.version).toBe('0.0.0');
    expect(fitnessPkg.private).toBe(true);
    expect(fitnessPkg.type).toBe('module');
    expect(fitnessPkg.scripts).toEqual({ typecheck: 'tsc --noEmit' });
    expect(fitnessPkg.exports).toEqual(EXPECTED_EXPORTS);
    expect('dependencies' in fitnessPkg).toBe(false);
    expect('main' in fitnessPkg).toBe(false);
    expect('types' in fitnessPkg).toBe(false);
  });

  it('the exports target file exists in both packages and is the source barrel', () => {
    expect(existsSync(join(REPO_ROOT, 'packages/shared/src/index.ts'))).toBe(true);
    expect(existsSync(join(REPO_ROOT, 'packages/fitness/src/index.ts'))).toBe(true);
    for (const pkg of ['shared', 'fitness']) {
      const manifest = readJson<{ exports?: Record<string, string> }>(
        join(REPO_ROOT, `packages/${pkg}/package.json`),
      );
      for (const target of Object.values(manifest.exports ?? {})) {
        expect(existsSync(join(REPO_ROOT, `packages/${pkg}`, target))).toBe(true);
      }
    }
  });

  it('no paths mapping was added to tsconfig.base.json (DR-49 B)', () => {
    const base = readJson<{ compilerOptions?: Record<string, unknown> }>(
      join(REPO_ROOT, 'tsconfig.base.json'),
    );
    expect(base.compilerOptions?.paths).toBeUndefined();
    expect(base.compilerOptions?.baseUrl).toBeUndefined();
  });
});

describe('AC-F01-2 / REQ-F01-3 — pnpm-lock.yaml planner importer lists only the two links', () => {
  it('the packages/planner importer is not empty and declares exactly the two workspace links', () => {
    const importer = importers.get('packages/planner');
    expect(importer).toBeDefined();
    expect(importer?.empty).toBe(false);
    expect(importer?.groups).toEqual(['dependencies']);
    expect(importer?.devDependencies).toEqual({});
    expect(importer?.optionalDependencies).toEqual({});
    expect(importer?.dependencies).toEqual({
      '@coach/shared': { specifier: 'workspace:*', version: 'link:../shared' },
      '@coach/fitness': { specifier: 'workspace:*', version: 'link:../fitness' },
    });
  });

  it('both link entries point at existing workspace packages', () => {
    const importer = importers.get('packages/planner');
    for (const [name, dep] of Object.entries(importer?.dependencies ?? {})) {
      expect(dep.version).toMatch(/^link:\.\.\//);
      const target = join(PLANNER_DIR, String(dep.version).replace(/^link:/, ''));
      expect(realpathSync(target), `${name} link target`).toBe(
        realpathSync(join(REPO_ROOT, 'packages', name.replace(/^@coach\//, ''))),
      );
    }
  });

  it('keeps the other package importers unchanged: fitness empty, shared only zod', () => {
    expect(importers.get('packages/fitness')?.empty).toBe(true);
    expect(importers.get('packages/shared')?.dependencies).toEqual({
      zod: { specifier: '^4.6.7', version: '4.6.7' },
    });
  });

  it('installed workspace links in packages/planner/node_modules resolve to the two sources', () => {
    const sharedLink = join(PLANNER_DIR, 'node_modules', '@coach', 'shared');
    const fitnessLink = join(PLANNER_DIR, 'node_modules', '@coach', 'fitness');
    expect(existsSync(sharedLink)).toBe(true);
    expect(existsSync(fitnessLink)).toBe(true);
    expect(realpathSync(sharedLink)).toBe(realpathSync(join(REPO_ROOT, 'packages/shared')));
    expect(realpathSync(fitnessLink)).toBe(realpathSync(join(REPO_ROOT, 'packages/fitness')));
  });
});
