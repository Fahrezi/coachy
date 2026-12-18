/**
 * F04 QA acceptance — AC-F04-8 package contract for `packages/fitness` at F04.
 *
 * Pins: the exact twelve-file `src` set (F01/F02/F03 ten + `baseline.ts` and
 * its colocated test), flat layout, no dependency of any kind, unchanged
 * manifest and tsconfig, the barrel re-exporting `./baseline` (two values + the
 * three types, relative only), the developer-owned `index.test.ts` pinning the
 * added names in its exact six-name array, the `tsc --strict` type probe for
 * `RunResultLike`/`BaselineConfidence`/`BaselineVdot` through the barrel (with
 * its negative control), and dependency-freedom.
 *
 * Run: node --test tests/phase-03/f04-baseline-vdot/*.test.mjs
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

/** The F01 + F02 + F03 + F04 + F05 + F06 `src` set — sixteen files, still exact. */
const F04_SRC_FILES = [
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

const RUNTIME_SURFACE = [
  'FITNESS_CONFIG',
  'equivalentTime',
  'feasibility',
  'selectBaselineVdot',
  'smoothVdot',
  'trainingPaces',
  'vdotFromResult',
  'volumeReadiness',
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

function compile(file) {
  return spawnSync(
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
}

describe('AC-F04-8 — package.json stays unchanged and dependency-free', () => {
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

describe('AC-F04-8 — tsconfig.json is unchanged', () => {
  const tsconfig = readJson(join(PKG_DIR, 'tsconfig.json'));

  it('extends the base config with noEmit and includes src', () => {
    assert.deepStrictEqual(tsconfig, {
      extends: '../../tsconfig.base.json',
      compilerOptions: { noEmit: true },
      include: ['src'],
    });
  });
});

describe('AC-F04-8 — src contains exactly the sixteen F04 + F05 + F06 files, flat', () => {
  it('has no subdirectory and exactly the contracted file set', () => {
    const entries = readdirSync(SRC_DIR, { withFileTypes: true });

    assert.deepStrictEqual(
      entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name),
      [],
      'packages/fitness/src must stay flat at F06',
    );
    assert.deepStrictEqual(readdirSync(SRC_DIR).sort(), F04_SRC_FILES);
    assert.deepStrictEqual(listSrcFiles(), F04_SRC_FILES);
    assert.equal(F04_SRC_FILES.length, 16);
  });

  it('includes the colocated baseline test', () => {
    const source = readText(join(SRC_DIR, 'baseline.test.ts'));

    assert.match(source, /from '\.\/baseline'/, 'must import the module under test');
    assert.match(source, /selectBaselineVdot/);
    assert.match(source, /smoothVdot/);
    assert.match(source, /expect\(/);
  });
});

describe('AC-F04-8 / REQ-F04-6 — src/index.ts re-exports ./baseline (values and types)', () => {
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

  it('re-exports both runtime names from ./baseline', () => {
    const valueLines = lines.filter(
      (line) => !line.startsWith('export type') && /from ['"]\.\/baseline['"]/.test(line),
    );

    assert.equal(valueLines.length, 1, 'expected exactly one value re-export of ./baseline');
    assert.match(valueLines[0], /\bselectBaselineVdot\b/);
    assert.match(valueLines[0], /\bsmoothVdot\b/);
  });

  it('re-exports the three F04 types from ./baseline', () => {
    const typeLines = lines.filter(
      (line) => line.startsWith('export type') && /from ['"]\.\/baseline['"]/.test(line),
    );

    assert.equal(typeLines.length, 1, 'expected exactly one type re-export of ./baseline');
    for (const name of ['BaselineConfidence', 'BaselineVdot', 'RunResultLike']) {
      assert.match(typeLines[0], new RegExp(`\\b${name}\\b`), `the type line must name ${name}`);
    }
  });

  it('re-exports every earlier module alongside ./baseline', () => {
    for (const module of ['config', 'vdot', 'equivalent-time', 'paces', 'baseline']) {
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

describe('AC-F04-8 / DR-41 A — index.test.ts pins the eight-name runtime surface', () => {
  const source = readText(join(SRC_DIR, 'index.test.ts'));
  const arrayMatches = [...source.matchAll(/toEqual\(\s*\[([\s\S]*?)\]\s*\)/g)];
  const pinnedArrays = arrayMatches.map((match) =>
    [...match[1].matchAll(/['"]([A-Za-z_$][\w$]*)['"]/g)].map((entry) => entry[1]).sort(),
  );

  it('exists, tests the barrel and names the added F04 exports', () => {
    assert.match(source, /from '\.\/index'/);
    assert.match(source, /expect\(/);
    assert.match(source, /selectBaselineVdot/, 'the barrel test must pin selectBaselineVdot');
    assert.match(source, /smoothVdot/, 'the barrel test must pin smoothVdot');
  });

  it('keeps an exact eight-name toEqual set', () => {
    assert.ok(
      pinnedArrays.some((names) => JSON.stringify(names) === JSON.stringify(RUNTIME_SURFACE)),
      `expected an exact eight-name toEqual set, found ${JSON.stringify(pinnedArrays)}`,
    );
  });

  it('does not name an erased F04 type in the runtime-surface array', () => {
    for (const names of pinnedArrays) {
      for (const erased of ['RunResultLike', 'BaselineConfidence', 'BaselineVdot']) {
        assert.equal(names.includes(erased), false, `${erased} must stay erased at runtime`);
      }
    }
  });
});

describe('AC-F04-8 — no module imports another package, a node builtin or a dependency', () => {
  const files = listSrcFiles();

  it('scans every module under src', () => {
    assert.ok(files.length >= 12, `expected the F04 set, found ${files.length}`);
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

describe('AC-F04-8 — the lockfile importer stays empty', () => {
  it('pnpm-lock.yaml keeps packages/fitness as an empty importer', () => {
    const lock = readText(join(REPO_ROOT, 'pnpm-lock.yaml'));
    const importers = lock.split('\nimporters:\n')[1]?.split('\npackages:\n')[0] ?? '';

    assert.ok(importers.length > 0, 'expected to parse the lockfile importers');
    assert.match(importers, /packages\/fitness: \{\}/);
  });
});

describe('REQ-F04-1 / REQ-F04-6 — the F04 types and functions are reachable from the barrel', () => {
  const probe = join(HERE, 'fixtures', 'f04-type-probe.ts');
  const negative = join(HERE, 'fixtures', 'f04-type-negative-probe.ts');

  it('has a local TypeScript compiler available', () => {
    assert.ok(existsSync(TSC), `expected ${TSC}`);
  });

  it('accepts the value and type imports from the barrel', () => {
    const result = compile(probe);
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;

    assert.equal(result.status, 0, `F04 type probe failed to typecheck: ${output}`);
    assert.equal(/error TS/.test(output), false, output);
  });

  it('rejects a wrong union member and a string argument (negative control)', () => {
    const result = compile(negative);
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;

    assert.notEqual(result.status, 0, 'the negative probe must fail to typecheck');
    assert.match(output, /error TS/);
  });
});
