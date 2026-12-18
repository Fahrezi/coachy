/**
 * F03 QA acceptance — AC-F03-8 package contract for `packages/fitness` at F03.
 *
 * Pins: the exact ten-file `src` set (F01/F02 eight + paces.ts and its
 * colocated test), flat layout, no dependency of any kind, unchanged manifest
 * and tsconfig, the barrel re-exporting ./paces alongside the earlier modules
 * (value + type, relative only), the developer-owned `index.test.ts` pinning
 * the added `trainingPaces` name in its exact four-name array, the
 * `tsc --strict` type probe for `TrainingPaces` through the barrel (with its
 * negative control), and dependency-freedom (every specifier relative; vitest
 * only in test files).
 *
 * Run: node --test tests/phase-03/f03-training-paces/*.test.mjs
 * Deterministic: fixed paths, local files, no network.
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
const F03_SRC_FILES = [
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

describe('AC-F03-8 — package.json stays unchanged and dependency-free', () => {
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

describe('AC-F03-8 — tsconfig.json is unchanged', () => {
  const tsconfig = readJson(join(PKG_DIR, 'tsconfig.json'));

  it('extends the base config with noEmit and includes src', () => {
    assert.deepStrictEqual(tsconfig, {
      extends: '../../tsconfig.base.json',
      compilerOptions: { noEmit: true },
      include: ['src'],
    });
  });
});

describe('AC-F03-8 — src contains exactly the sixteen F03 + F04 + F05 + F06 files, flat', () => {
  it('has no subdirectory and exactly the contracted file set', () => {
    const entries = readdirSync(SRC_DIR, { withFileTypes: true });

    assert.deepStrictEqual(
      entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name),
      [],
      'packages/fitness/src must stay flat at F06',
    );
    assert.deepStrictEqual(readdirSync(SRC_DIR).sort(), F03_SRC_FILES);
    assert.deepStrictEqual(listSrcFiles(), F03_SRC_FILES);
    assert.equal(F03_SRC_FILES.length, 16);
  });

  it('includes the colocated paces test', () => {
    const source = readText(join(SRC_DIR, 'paces.test.ts'));
    assert.match(source, /from '\.\/paces'/, 'must import the module under test');
    assert.match(source, /trainingPaces/);
    assert.match(source, /expect\(/);
  });
});

describe('AC-F03-8 — src/index.ts is a barrel of relative re-exports including ./paces', () => {
  const source = readText(join(SRC_DIR, 'index.ts'));
  const lines = source
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('//'));

  it('only re-exports relative modules (value and type re-exports)', () => {
    assert.ok(lines.length > 0, 'the barrel must re-export the package modules');
    for (const line of lines) {
      assert.match(
        line,
        /^export\s+(?:\*(?:\s+as\s+\w+)?|(?:type\s+)?\{[^}]*\})\s+from\s+['"]\.\/[\w./-]+['"];?$/,
        `index.ts must only re-export relative modules, found: ${line}`,
      );
    }
  });

  it('re-exports ./config, ./vdot, ./equivalent-time and ./paces', () => {
    for (const module of ['config', 'vdot', 'equivalent-time', 'paces']) {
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

describe('AC-F03-8 / DR-41 A — index.test.ts pins the four-name runtime surface', () => {
  const source = readText(join(SRC_DIR, 'index.test.ts'));

  it('exists, tests the barrel and names the added F03 export', () => {
    assert.match(source, /from '\.\/index'/);
    assert.match(source, /expect\(/);
    assert.match(source, /trainingPaces/, 'the barrel test must pin the F03 export');
  });

  it('pins all four contract names in the exact runtime-surface array', () => {
    for (const name of ['FITNESS_CONFIG', 'equivalentTime', 'trainingPaces', 'vdotFromResult']) {
      assert.match(source, new RegExp(`['"]${name}['"]`), `index.test.ts must pin ${name}`);
    }
    assert.equal(
      /toEqual\(\s*\[[^\]]*FITNESS_CONFIG[^\]]*equivalentTime[^\]]*trainingPaces[^\]]*vdotFromResult/s.test(
        source,
      ),
      true,
      'index.test.ts must keep the exact four-name toEqual set',
    );
  });

  it('keeps the type export erased at runtime (no TrainingPaces value pin)', () => {
    assert.equal(
      /toEqual\(\s*\[[^\]]*TrainingPaces/s.test(source),
      false,
      'TrainingPaces is a type and must not appear in the runtime-surface array',
    );
  });
});

describe('AC-F03-8 — no module imports another package, a node builtin or a dependency', () => {
  const files = listSrcFiles();

  it('scans every module under src', () => {
    assert.ok(files.length >= 10, `expected the F03 set, found ${files.length}`);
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

describe('AC-F03-8 / REQ-F03-7 — the TrainingPaces type and trainingPaces value are reachable from the barrel', () => {
  const probe = join(HERE, 'fixtures', 'f03-type-probe.ts');
  const negative = join(HERE, 'fixtures', 'f03-type-negative-probe.ts');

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

  it('accepts `import { trainingPaces }` and `import type { TrainingPaces }` from the barrel', () => {
    const result = compile(probe);
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;

    assert.equal(result.status, 0, `F03 type probe failed to typecheck: ${output}`);
    assert.equal(/error TS/.test(output), false, output);
  });

  it('rejects a string argument, so the probe above is not vacuous (negative control)', () => {
    const result = compile(negative);
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;

    assert.notEqual(result.status, 0, 'the negative probe must fail to typecheck');
    assert.match(output, /error TS/);
  });
});

describe('AC-F03-8 — the lockfile importer stays empty', () => {
  it('pnpm-lock.yaml keeps packages/fitness as an empty importer', () => {
    const lock = readText(join(REPO_ROOT, 'pnpm-lock.yaml'));
    const importers = lock.split('\nimporters:\n')[1]?.split('\npackages:\n')[0] ?? '';

    assert.ok(importers.length > 0, 'expected to parse the lockfile importers');
    assert.match(importers, /packages\/fitness: \{\}/);
  });
});
