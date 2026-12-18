/**
 * F01 QA acceptance — AC-F01-8 package contract for `packages/fitness`.
 *
 * Covers the manifest and tsconfig contract, the retired `PACKAGE_NAME`, the
 * barrel shape, the exact F01 `src` file set, dependency-freedom (no workspace
 * link, no node builtin, no Phase 2 dependency, empty lockfile importer) and
 * the REQ-F01-2 / DR-37 widened-type contract, compiled with `tsc --strict`.
 *
 * Run: node --test tests/phase-03/f01-package-skeleton-and-vdot/*.test.mjs
 * Deterministic: fixed paths, local files, no network.
 *
 * POINT-IN-TIME PIN: the exact sixteen-file `src` set is the F01 + F02 + F03 +
 * F04 + F05 + F06 set (REQ-F01-8 / AC-F01-8 extended additively 6 -> 8 for F02
 * per DR-41 B, 8 -> 10 for F03 per the F03 card / DR-42 D, 10 -> 12 for F04 per
 * the F04 card / DR-42 D, 12 -> 14 for F05 per the F05 card / DR-42 D and
 * 14 -> 16 for F06 per the F06 card / DR-42 D / DR-45 B).
 * Later Phase 3 cards add modules; the card that adds them extends this pin
 * (DR-39 pattern), exactly like the durable `tests/f01` guard.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const HERE = import.meta.dirname;
const REPO_ROOT = join(HERE, '..', '..', '..');
const PKG_DIR = join(REPO_ROOT, 'packages', 'fitness');
const SRC_DIR = join(PKG_DIR, 'src');
const TSC = join(REPO_ROOT, 'node_modules', '.bin', 'tsc');

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const readText = (path) => readFileSync(path, 'utf8');

/** The F01 + F02 + F03 + F04 + F05 + F06 `src` set: `index.ts` + `index.test.ts` + two files per module. */
const F01_SRC_FILES = [
  'baseline.test.ts',
  'baseline.ts',
  'config.test.ts',
  'config.ts',
  'equivalent-time.test.ts',
  'equivalent-time.ts',
  'feasibility.test.ts',
  'feasibility.ts',
  'index.test.ts',
  'index.ts',
  'paces.test.ts',
  'paces.ts',
  'vdot.test.ts',
  'vdot.ts',
  'volume.test.ts',
  'volume.ts',
];

function listSrcFiles() {
  const walk = (dir, prefix) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const relativePath = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
      return entry.isDirectory() ? walk(join(dir, entry.name), relativePath) : [relativePath];
    });

  return walk(SRC_DIR, '').sort();
}

/** Import/export specifiers of a module, both static and dynamic forms. */
function importSpecifiers(source) {
  const specifiers = [];
  for (const match of source.matchAll(/(?:from|import)\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    specifiers.push(match[1]);
  }
  for (const match of source.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)) {
    specifiers.push(match[1]);
  }

  return specifiers;
}

describe('AC-F01-8 — package.json is unchanged and dependency-free (REQ-F01-1)', () => {
  const pkg = readJson(join(PKG_DIR, 'package.json'));

  it('keeps the contracted manifest fields', () => {
    assert.equal(pkg.name, '@coach/fitness');
    assert.equal(pkg.private, true);
    assert.equal(pkg.type, 'module');
  });

  it('keeps exactly the typecheck script and no other script', () => {
    assert.deepStrictEqual(pkg.scripts, { typecheck: 'tsc --noEmit' });
  });

  it('declares no dependency of any kind (DR-37)', () => {
    for (const field of [
      'dependencies',
      'devDependencies',
      'peerDependencies',
      'optionalDependencies',
    ]) {
      assert.equal(pkg[field], undefined, `package.json must not declare ${field}`);
    }
  });
});

describe('AC-F01-8 — tsconfig.json is unchanged', () => {
  const tsconfig = readJson(join(PKG_DIR, 'tsconfig.json'));

  it('extends the base config with noEmit and includes src', () => {
    assert.deepStrictEqual(tsconfig, {
      extends: '../../tsconfig.base.json',
      compilerOptions: { noEmit: true },
      include: ['src'],
    });
  });
});

describe('AC-F01-8 — src/index.ts is a barrel of relative re-exports (REQ-F01-5)', () => {
  const source = readText(join(SRC_DIR, 'index.ts'));
  const lines = source
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('//'));

  it('only re-exports relative modules', () => {
    assert.ok(lines.length > 0, 'the barrel must re-export the package modules');
    for (const line of lines) {
      // F03 additive extension (DR-42 D / F03 card §"QA-owned only"): the card
      // mandates `export type { TrainingPaces } from './paces';`, so the
      // relative-re-export pattern admits an optional `type` qualifier.
      assert.match(
        line,
        /^export\s+(?:\*(?:\s+as\s+\w+)?|(?:type\s+)?\{[^}]*\})\s+from\s+['"]\.\/[\w./-]+['"];?$/,
        `index.ts must only re-export relative modules, found: ${line}`,
      );
    }
  });

  it('re-exports both F01 modules', () => {
    for (const module of ['config', 'vdot']) {
      assert.ok(
        new RegExp(`['"]\\./${module}['"]`).test(source),
        `the barrel must re-export ./${module}`,
      );
    }
  });

  it('retires PACKAGE_NAME and imports nothing', () => {
    assert.equal(/PACKAGE_NAME/.test(source), false, 'PACKAGE_NAME must be retired');
    assert.equal(/^\s*import\s/m.test(source), false, 'the barrel must not import anything');
    assert.equal(/from\s+['"](?:zod|@coach\/|node:)/m.test(source), false, 'no external import');
  });
});

describe('AC-F01-8 — src/index.test.ts exists as the barrel test (REQ-F01-8)', () => {
  const path = join(SRC_DIR, 'index.test.ts');
  const source = existsSync(path) ? readText(path) : '';

  it('exists and tests the barrel', () => {
    assert.ok(existsSync(path), 'src/index.test.ts must exist');
    assert.match(source, /from '\.\/index'/, 'index.test.ts must import the barrel');
    assert.match(source, /expect\(/);
  });

  it('pins both F01 exports', () => {
    assert.match(source, /FITNESS_CONFIG/);
    assert.match(source, /vdotFromResult/);
  });

  it('no longer asserts that PACKAGE_NAME exists', () => {
    assert.equal(
      /PACKAGE_NAME\s*[:=]\s*['"]/.test(source),
      false,
      'index.test.ts must not assert a PACKAGE_NAME value',
    );
    if (/PACKAGE_NAME/.test(source)) {
      assert.match(source, /toBe\(false\)/, 'a PACKAGE_NAME mention must pin its absence');
    }
  });
});

describe('AC-F01-8 — src contains exactly the sixteen F01 + F02 + F03 + F04 + F05 + F06 files', () => {
  it('has no subdirectory and exactly the contracted file set', () => {
    const entries = readdirSync(SRC_DIR, { withFileTypes: true });
    assert.deepStrictEqual(
      entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name),
      [],
      'packages/fitness/src must stay flat (F01 + F02 + F03 + F04 + F05 + F06)',
    );
    assert.deepStrictEqual(readdirSync(SRC_DIR).sort(), F01_SRC_FILES);
    assert.deepStrictEqual(listSrcFiles(), F01_SRC_FILES);
  });
});

describe('AC-F01-8 — no module imports another package, a node builtin or a dependency', () => {
  const files = listSrcFiles();

  it('scans every module under src', () => {
    assert.ok(files.length >= 6, `expected the F01 set, found ${files.length}`);
  });

  it('every specifier is relative (only vitest is allowed in test files)', () => {
    for (const file of files) {
      for (const specifier of importSpecifiers(readText(join(SRC_DIR, file)))) {
        if (/\.test\.ts$/.test(file) && specifier === 'vitest') {
          continue;
        }
        assert.match(
          specifier,
          /^\.{1,2}\//,
          `${file} imports "${specifier}"; packages/fitness must stay dependency-free`,
        );
      }
    }
  });

  it('names no node builtin, workspace package or Phase 2 dependency', () => {
    for (const file of files) {
      const source = readText(join(SRC_DIR, file));
      for (const forbidden of ['node:', '@coach/', 'zod', 'dexie', 'hono']) {
        assert.equal(
          new RegExp(`from\\s+['"]${forbidden.replace('/', '\\/')}`).test(source),
          false,
          `${file} must not import ${forbidden}`,
        );
      }
    }
  });
});

describe('AC-F01-8 / DR-37 — the lockfile importer stays empty', () => {
  it('pnpm-lock.yaml keeps packages/fitness as an empty importer', () => {
    const lock = readText(join(REPO_ROOT, 'pnpm-lock.yaml'));
    const importers = lock.split('\nimporters:\n')[1]?.split('\npackages:\n')[0] ?? '';

    assert.ok(importers.length > 0, 'expected to parse the lockfile importers');
    assert.match(importers, /packages\/fitness: \{\}/);
  });
});

describe('REQ-F01-2 / DR-37 — the config types are widened (tsc --strict probe)', () => {
  const probe = join(HERE, 'fixtures', 'widened-config-probe.ts');
  const negative = join(HERE, 'fixtures', 'negative-type-probe.ts');

  const compile = (file) =>
    spawnSync(
      TSC,
      [
        '--noEmit',
        '--pretty',
        'false',
        '--strict',
        '--skipLibCheck',
        '--target',
        'ES2022',
        '--module',
        'ESNext',
        '--moduleResolution',
        'Bundler',
        file,
      ],
      { encoding: 'utf8', cwd: REPO_ROOT },
    );

  it('has a local TypeScript compiler available', () => {
    assert.ok(existsSync(TSC), `expected ${TSC}`);
  });

  it('accepts a modified config (`{ ...FITNESS_CONFIG, ambitiousMaxRate: 0.2 }`)', () => {
    const result = compile(probe);
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;

    assert.equal(result.status, 0, `widened-type probe failed to typecheck: ${output}`);
    assert.equal(/error TS/.test(output), false, output);
  });

  it('rejects a string rate, so the probe above is not vacuous (negative control)', () => {
    const result = compile(negative);
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;

    assert.notEqual(result.status, 0, 'the negative probe must fail to typecheck');
    assert.match(output, /error TS/);
  });
});
