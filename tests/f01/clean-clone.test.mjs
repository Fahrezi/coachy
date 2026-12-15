/**
 * F01 — Workspace and root tooling: clean-copy command contract.
 *
 * Copies the working tree (minus node_modules/.git/local tool dirs) to a temp
 * directory and re-runs every root command plus negative/failure-mode checks
 * there, so the real repository is never mutated.
 *
 * Run: node --test tests/f01/*.test.mjs
 */
import assert from 'node:assert/strict';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

import { PACKAGES, REPO_ROOT, copyTree, pnpm } from './lib.mjs';

describe('F01 clean-copy command contract', () => {
  let workDir;
  let lockBefore;
  let install;

  before(() => {
    workDir = mkdtempSync(join(tmpdir(), 'f01-clean-'));
    copyTree(REPO_ROOT, workDir);
    lockBefore = readFileSync(join(workDir, 'pnpm-lock.yaml'), 'utf8');
    install = pnpm(workDir, ['install', '--frozen-lockfile']);
  });

  after(() => {
    rmSync(workDir, { recursive: true, force: true });
  });

  it('AC-F01-1: pnpm install --frozen-lockfile succeeds from a clean copy', () => {
    assert.equal(install.status, 0, install.output);
    assert.equal(existsSync(join(workDir, 'node_modules')), true, 'node_modules was not created');
    assert.equal(
      readFileSync(join(workDir, 'pnpm-lock.yaml'), 'utf8'),
      lockBefore,
      'install must not rewrite the committed lockfile',
    );
  });

  it('AC-F01-2: pnpm lint exits 0', () => {
    const result = pnpm(workDir, ['lint']);
    assert.equal(result.status, 0, result.output);
  });

  it('AC-F01-3: pnpm typecheck exits 0 and checks all six packages', () => {
    const result = pnpm(workDir, ['typecheck']);
    assert.equal(result.status, 0, result.output);

    for (const [dir] of PACKAGES) {
      assert.match(
        result.output,
        new RegExp(`packages/${dir} typecheck: Done`),
        `typecheck did not report packages/${dir}`,
      );
    }

    const doneCount = (result.output.match(/typecheck: Done/g) ?? []).length;
    assert.equal(doneCount, PACKAGES.length, 'expected exactly one typecheck run per package');
  });

  it('AC-F01-4: pnpm test runs one test file per placeholder package', () => {
    const result = pnpm(workDir, ['test']);
    assert.equal(result.status, 0, result.output);
    assert.match(result.output, /Test Files\s+6 passed \(6\)/);
    assert.match(result.output, /Tests\s+6 passed \(6\)/);

    for (const [dir] of PACKAGES) {
      assert.match(result.output, new RegExp(`\\|packages/${dir}\\|`), `missing project ${dir}`);
    }
  });

  it('AC-F01-5: pnpm format:check exits 0', () => {
    const result = pnpm(workDir, ['format:check']);
    assert.equal(result.status, 0, result.output);
    assert.match(result.output, /All matched files use Prettier code style/);
  });

  it('AC-F01-5: format:check ignores markdown under docs/ (does not touch it)', () => {
    const probe = join(workDir, 'docs', 'negative-format-probe.md');
    writeFileSync(probe, '# Probe\n\n\n*   badly   formatted   markdown\n');

    const fileCheck = pnpm(workDir, ['exec', 'prettier', '--check', probe]);
    const projectCheck = pnpm(workDir, ['format:check']);
    rmSync(probe, { force: true });

    assert.equal(fileCheck.status, 0, `docs markdown must be ignored: ${fileCheck.output}`);
    assert.equal(projectCheck.status, 0, `format:check must ignore docs/: ${projectCheck.output}`);
  });

  it('pnpm build exits 0 (no package defines build yet — not build evidence)', () => {
    const result = pnpm(workDir, ['build']);
    assert.equal(result.status, 0, result.output);
    assert.equal(
      existsSync(join(workDir, 'packages', 'shared', 'dist')),
      false,
      'no build output is expected at F01',
    );
  });

  it('AC-F01-2 negative: lint rejects an explicit any', () => {
    const probe = join(workDir, 'packages', 'shared', 'src', 'negative-lint.ts');
    writeFileSync(probe, 'export const bad: any = 1;\n');

    const result = pnpm(workDir, ['lint']);
    rmSync(probe, { force: true });

    assert.notEqual(result.status, 0, 'lint must fail on an explicit any');
    assert.match(result.output, /no-explicit-any/);
  });

  it('AC-F01-3 negative: typecheck rejects a type error', () => {
    const probe = join(workDir, 'packages', 'shared', 'src', 'negative-type.ts');
    writeFileSync(probe, 'export const bad: number = "not a number";\n');

    const result = pnpm(workDir, ['typecheck']);
    rmSync(probe, { force: true });

    assert.notEqual(result.status, 0, 'typecheck must fail on a type error');
    assert.match(result.output, /TS2322/);
  });

  it('format:check negative: an unformatted source file fails the check', () => {
    const probe = join(workDir, 'packages', 'shared', 'src', 'negative-format.ts');
    writeFileSync(probe, 'export const bad = "double quotes";\n');

    const result = pnpm(workDir, ['format:check']);
    rmSync(probe, { force: true });

    assert.notEqual(result.status, 0, 'format:check must fail on unformatted source');
    assert.match(result.output, /negative-format\.ts/);
  });

  it('REQ-F01-6: vitest picks up a new apps/* project automatically', () => {
    const probeDir = join(workDir, 'apps', 'probe');
    const probeFile = join(probeDir, 'src', 'probe.test.ts');
    mkdirSync(join(probeDir, 'src'), { recursive: true });
    writeFileSync(
      probeFile,
      [
        "import { describe, expect, it } from 'vitest';",
        '',
        "describe('apps probe', () => {",
        "  it('runs from apps/*', () => {",
        '    expect(1).toBe(1);',
        '  });',
        '});',
        '',
      ].join('\n'),
    );

    const result = pnpm(workDir, ['test']);
    rmSync(join(workDir, 'apps'), { recursive: true, force: true });

    assert.equal(result.status, 0, result.output);
    assert.match(result.output, /apps\/probe/);
    assert.match(result.output, /Test Files\s+7 passed \(7\)/);
  });

  it('AC-F01-4 boundary: vitest fails when no workspace project exists', () => {
    const packagesDir = join(workDir, 'packages');
    const hiddenDir = join(workDir, 'packages-hidden');
    renameSync(packagesDir, hiddenDir);

    const result = pnpm(workDir, ['test']);
    renameSync(hiddenDir, packagesDir);

    assert.notEqual(result.status, 0, 'a workspace with zero projects must not pass silently');
    assert.match(result.output, /No projects|No test files|Startup Error/i);
  });

  it('AC-F01-1: --frozen-lockfile fails when package.json drifts from the lockfile', () => {
    const manifestPath = join(workDir, 'package.json');
    const original = readFileSync(manifestPath, 'utf8');
    const manifest = JSON.parse(original);
    manifest.devDependencies = { ...manifest.devDependencies, 'left-pad': '^1.3.0' };
    writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

    const result = pnpm(workDir, ['install', '--frozen-lockfile']);
    writeFileSync(manifestPath, original);

    assert.notEqual(result.status, 0, 'install must fail when the lockfile is out of date');
    assert.match(result.output, /frozen-lockfile|OUTDATED_LOCKFILE|not up to date/i);
  });
});
