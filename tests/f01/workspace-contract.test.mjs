/**
 * F01 — Workspace and root tooling: static contract tests.
 *
 * Covers REQ-F01-1 .. REQ-F01-10 and the static part of AC-F01-2..AC-F01-10.
 * Deterministic: fixed file paths, no network, no clock, no randomness.
 *
 * Run: node --test tests/f01/*.test.mjs
 */
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { ESLint } from 'eslint';
import * as prettier from 'prettier';

import {
  DR06_APP_DEPS,
  DR06_ROOT_DEV,
  DR14_PACKAGE_DEPS,
  DR69_PACKAGE_IMPORTER_SHAPE,
  PACKAGES,
  REPO_ROOT,
  ROOT_SCRIPTS,
  readJson,
  readText,
  run,
} from './lib.mjs';

/**
 * Every file under `packages/shared/src`, relative to it, sorted — recursive
 * so the F02 `date/` and `units/` subdirectories are covered (DR-14 item 3,
 * "extended per feature").
 */
function listSharedSrcFiles(pkgDir) {
  const srcDir = join(pkgDir, 'src');
  const walk = (dir, prefix) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const relativePath = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
      return entry.isDirectory() ? walk(join(dir, entry.name), relativePath) : [relativePath];
    });

  return walk(srcDir, '').sort();
}

// Phase 08 QA-only re-pin (DR-96 / DR-98, exact and additive, the one
// cross-phase pass under B-08-02): `packages/coach-engine` becomes a real
// package and lists exactly its two internal workspace links — no external
// package, no zod, no dev/peer/optional dependency. Its two-name entry now
// lives in `DR14_PACKAGE_DEPS` (`tests/f01/lib.mjs`) beside the other package
// allowlists; every importer arm still resolves through that exact map and no
// other arm changed.

describe('REQ-F01-1 workspace declaration', () => {
  it('declares apps/* and packages/* in pnpm-workspace.yaml', () => {
    const text = readText(join(REPO_ROOT, 'pnpm-workspace.yaml'));
    const patterns = text
      .split('\n')
      .map((line) => line.replace(/^\s*-\s*/, '').trim())
      .filter((line) => line.length > 0 && !line.endsWith(':'));

    assert.deepStrictEqual(patterns.sort(), ['apps/*', 'packages/*']);
  });
});

describe('REQ-F01-2 root package.json', () => {
  const root = readJson(join(REPO_ROOT, 'package.json'));

  it('is private, ESM, pins pnpm and requires Node >= 20', () => {
    assert.equal(root.private, true);
    assert.equal(root.type, 'module');
    assert.match(String(root.packageManager), /^pnpm@\d+\.\d+\.\d+$/);
    assert.equal(root.engines?.node, '>=20');
    assert.equal(root.dependencies, undefined);
  });

  it('defines exactly the contracted root scripts', () => {
    assert.deepStrictEqual(
      Object.keys(root.scripts ?? {}).sort(),
      Object.keys(ROOT_SCRIPTS).sort(),
    );
    for (const [name, body] of Object.entries(ROOT_SCRIPTS)) {
      assert.equal(root.scripts[name], body, `script ${name} body`);
    }
  });
});

describe('REQ-F01-3 tsconfig.base.json', () => {
  const base = readJson(join(REPO_ROOT, 'tsconfig.base.json'));

  it('sets the strict toolchain options required by the card', () => {
    const expected = {
      target: 'ES2022',
      module: 'ESNext',
      moduleResolution: 'Bundler',
      jsx: 'react-jsx',
      strict: true,
      noUnusedLocals: true,
      noUnusedParameters: true,
      noFallthroughCasesInSwitch: true,
      forceConsistentCasingInFileNames: true,
      isolatedModules: true,
      skipLibCheck: true,
      noEmit: true,
    };

    for (const [key, value] of Object.entries(expected)) {
      assert.deepStrictEqual(base.compilerOptions?.[key], value, `compilerOptions.${key}`);
    }
  });
});

describe('REQ-F01-4 eslint flat config', () => {
  it('ignores dist, .wrangler, coverage, node_modules, docs, memory-bank, .commandcode', async () => {
    const eslint = new ESLint({ cwd: REPO_ROOT });
    const mustIgnore = [
      'dist/bundle.js',
      'packages/shared/dist/index.js',
      '.wrangler/tmp/worker.js',
      'coverage/lcov-report/index.js',
      'node_modules/some-pkg/index.js',
      'docs/reports/phase-01/plan.md',
      'memory-bank/activeContext.md',
      '.commandcode/agents/qa.md',
    ];

    for (const relPath of mustIgnore) {
      assert.equal(await eslint.isPathIgnored(relPath), true, `expected ignored: ${relPath}`);
    }

    assert.equal(
      await eslint.isPathIgnored('packages/shared/src/index.ts'),
      false,
      'package source must not be ignored',
    );
    assert.equal(await eslint.isPathIgnored('eslint.config.js'), false);
  });

  it('sets @typescript-eslint/no-explicit-any to error for TypeScript sources', async () => {
    const eslint = new ESLint({ cwd: REPO_ROOT });
    const config = await eslint.calculateConfigForFile('packages/shared/src/index.ts');
    const severity = config?.rules?.['@typescript-eslint/no-explicit-any'];
    const normalized = Array.isArray(severity) ? severity[0] : severity;

    assert.ok(
      normalized === 'error' || normalized === 2,
      `expected error severity, got ${JSON.stringify(severity)}`,
    );
  });
});

describe('REQ-F01-5 prettier and editorconfig', () => {
  const ignoreLines = readText(join(REPO_ROOT, '.prettierignore'))
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'));

  it('.prettierignore covers every required entry', () => {
    for (const required of [
      'docs/',
      'memory-bank/',
      '.commandcode/',
      '*.md',
      'pnpm-lock.yaml',
      'dist/',
      '.wrangler/',
      'coverage/',
    ]) {
      assert.ok(ignoreLines.includes(required), `.prettierignore must include ${required}`);
    }
  });

  it('.prettierrc.json configures formatting rules', () => {
    const config = readJson(join(REPO_ROOT, '.prettierrc.json'));
    for (const key of ['singleQuote', 'semi', 'printWidth', 'trailingComma']) {
      assert.ok(key in config, `.prettierrc.json missing ${key}`);
    }
  });

  it('prettier ignores docs, markdown and the lockfile but formats sources', async () => {
    const ignorePath = join(REPO_ROOT, '.prettierignore');
    const info = (relPath) =>
      prettier.getFileInfo(join(REPO_ROOT, relPath), { ignorePath, withNodeModules: false });

    assert.equal((await info('docs/reports/phase-01/plan.md')).ignored, true);
    assert.equal((await info('memory-bank/activeContext.md')).ignored, true);
    assert.equal((await info('.commandcode/agents/qa.md')).ignored, true);
    assert.equal((await info('pnpm-lock.yaml')).ignored, true);
    assert.equal((await info('README.md')).ignored, true);

    const source = await info('packages/shared/src/index.ts');
    assert.equal(source.ignored, false);
    assert.equal(source.inferredParser, 'typescript');
  });

  it('.editorconfig exists with root = true and a 2-space LF section', () => {
    const text = readText(join(REPO_ROOT, '.editorconfig'));
    assert.match(text, /^root\s*=\s*true$/m);
    assert.match(text, /^indent_style\s*=\s*space$/m);
    assert.match(text, /^indent_size\s*=\s*2$/m);
    assert.match(text, /^end_of_line\s*=\s*lf$/m);
    assert.match(text, /^insert_final_newline\s*=\s*true$/m);
  });
});

describe('REQ-F01-6 root vitest config', () => {
  const text = readText(join(REPO_ROOT, 'vitest.config.ts'));

  it('uses node environment and discovers packages/* and apps/* as projects', () => {
    assert.match(text, /environment:\s*'node'/);
    assert.match(text, /collectProjectDirs\('packages'\)/);
    assert.match(text, /collectProjectDirs\('apps'\)/);
    assert.match(text, /projects:/);
  });
});

describe('REQ-F01-7 placeholder packages', () => {
  // DR-14 item 3: the placeholder assertions retire per package, one feature at
  // a time. F01 retires them for `packages/shared` (replaced by the positive
  // pinning block below); F10 retires them for `packages/storage` (its own
  // positive pinning block further down, card §"Test-Only Requirements");
  // Phase 03 F01 retires them for `packages/fitness` (the
  // `packages/fitness — positive pinning (Phase 03 F01)` block below, authorized
  // by that card's §"Test-Only Requirements" and DR-39); Phase 04 F01 retires
  // them for `packages/planner` (the `packages/planner — positive pinning
  // (Phase 04 F01)` block below, authorized by the F01 card §"QA-only" and
  // DR-49 §C item 2); Phase 08 F01 retires them for `packages/coach-engine`
  // (the `packages/coach-engine — positive pinning (Phase 08 F01)` block below,
  // authorized by DR-96 / DR-98 and the F01 card). The last remaining
  // placeholder (`agent`) keeps the exact Phase 01 placeholder assertions.
  const PLACEHOLDER_PACKAGES = PACKAGES.filter(
    ([dir]) =>
      dir !== 'shared' &&
      dir !== 'storage' &&
      dir !== 'fitness' &&
      dir !== 'planner' &&
      dir !== 'coach-engine',
  );

  for (const [dir, name] of PLACEHOLDER_PACKAGES) {
    describe(`packages/${dir}`, () => {
      const pkgDir = join(REPO_ROOT, 'packages', dir);
      const pkg = readJson(join(pkgDir, 'package.json'));

      it('package.json matches the interface contract', () => {
        assert.equal(pkg.name, name);
        assert.equal(pkg.private, true);
        assert.equal(pkg.type, 'module');
        assert.equal(pkg.scripts?.typecheck, 'tsc --noEmit');
        assert.equal(pkg.dependencies, undefined);
        assert.equal(pkg.devDependencies, undefined);
      });

      it('tsconfig.json extends the base config with noEmit', () => {
        const tsconfig = readJson(join(pkgDir, 'tsconfig.json'));
        assert.equal(tsconfig.extends, '../../tsconfig.base.json');
        assert.equal(tsconfig.compilerOptions?.noEmit, true);
        assert.ok(Array.isArray(tsconfig.include) && tsconfig.include.includes('src'));
      });

      it('src/index.ts exports only PACKAGE_NAME and imports nothing', () => {
        const source = readText(join(pkgDir, 'src', 'index.ts'));
        assert.equal(source, `export const PACKAGE_NAME = '${name}';\n`);
        assert.equal(/^\s*import\s/m.test(source), false, 'no cross-package imports allowed');
      });

      it('colocated test asserts PACKAGE_NAME', () => {
        const testSource = readText(join(pkgDir, 'src', 'index.test.ts'));
        assert.match(testSource, /PACKAGE_NAME/);
        assert.match(testSource, new RegExp(name));
        assert.match(testSource, /expect\(/);
      });

      it('src contains exactly index.ts and index.test.ts', () => {
        assert.deepStrictEqual(readdirSync(join(pkgDir, 'src')).sort(), [
          'index.test.ts',
          'index.ts',
        ]);
      });
    });
  }

  // Phase 03 F01 (card §"Test-Only Requirements", DR-39): the `packages/fitness`
  // placeholder assertions retire and are replaced by this positive pinning
  // block — scoping-only, one package, nothing deleted without a stricter
  // replacement. The exact `src` set is extended 6 -> 8 -> 10 -> 12 -> 14 -> 16
  // by Phase 03 F02…F06 (each card names this file). The dependency guards
  // above keep requiring `packages/fitness` to be dependency-free (DR-37).
  describe('packages/fitness — positive pinning (Phase 03 F01)', () => {
    const pkgDir = join(REPO_ROOT, 'packages', 'fitness');
    const pkg = readJson(join(pkgDir, 'package.json'));

    it('package.json keeps the interface contract and stays dependency-free', () => {
      assert.equal(pkg.name, '@coach/fitness');
      assert.equal(pkg.private, true);
      assert.equal(pkg.type, 'module');
      assert.equal(pkg.scripts?.typecheck, 'tsc --noEmit');
      assert.equal(pkg.dependencies, undefined, 'packages/fitness must stay dependency-free');
      assert.equal(pkg.devDependencies, undefined, 'packages/fitness must stay dependency-free');
      assert.equal(pkg.peerDependencies, undefined, 'packages/fitness must stay dependency-free');
      assert.equal(
        pkg.optionalDependencies,
        undefined,
        'packages/fitness must stay dependency-free',
      );
    });

    it('tsconfig.json extends the base config with noEmit', () => {
      const tsconfig = readJson(join(pkgDir, 'tsconfig.json'));
      assert.equal(tsconfig.extends, '../../tsconfig.base.json');
      assert.equal(tsconfig.compilerOptions?.noEmit, true);
      assert.ok(Array.isArray(tsconfig.include) && tsconfig.include.includes('src'));
    });

    it('src/index.ts is a public barrel of relative re-exports only', () => {
      const source = readText(join(pkgDir, 'src', 'index.ts'));
      const lines = source
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0 && !line.startsWith('//'));

      assert.ok(lines.length > 0, 'the barrel must re-export the package modules');
      for (const line of lines) {
        // F03 additive extension (DR-42 D, card §"Test-Only Requirements"):
        // the card mandates `export type { TrainingPaces } from './paces';`, so
        // the relative-re-export pattern admits an optional `type` qualifier.
        // Every other barrel rule is unchanged.
        assert.match(
          line,
          /^export\s+(?:\*(?:\s+as\s+\w+)?|(?:type\s+)?\{[^}]*\})\s+from\s+['"]\.\/[\w./-]+['"];?$/,
          `index.ts must only re-export relative modules, found: ${line}`,
        );
      }
      assert.equal(/PACKAGE_NAME/.test(source), false, 'PACKAGE_NAME must be retired');
      assert.equal(/^\s*import\s/m.test(source), false, 'the barrel must not import anything');
      assert.equal(
        /from\s+['"](?:zod|@coach\/|node:)/m.test(source),
        false,
        'the barrel must not import another package or a node builtin',
      );
    });

    it('index.test.ts exists as the barrel test', () => {
      const testSource = readText(join(pkgDir, 'src', 'index.test.ts'));
      assert.match(testSource, /from '\.\/index'/, 'index.test.ts must test the barrel');
      assert.match(testSource, /expect\(/);
      assert.match(testSource, /vdotFromResult/, 'the barrel test must cover the F01 surface');
      // Positive pin: if the retired symbol is still named, its absence is
      // asserted (the packages/shared and packages/storage precedent).
      if (/PACKAGE_NAME/.test(testSource)) {
        assert.match(
          testSource,
          /toBe\(false\)/,
          'the barrel test must assert the symbol is absent',
        );
      }
    });

    // F03 extension (card §"QA-owned only" / DR-42 D, additive only, no
    // assertion lowered): the exact `src` set gains `paces.ts` and its
    // colocated `paces.test.ts` — 8 -> 10 files, still exact.
    //
    // F04 extension (card §"Test-Only Requirements" / DR-42 D, additive only,
    // no assertion lowered): the exact `src` set gains `baseline.ts` and its
    // colocated `baseline.test.ts` — 10 -> 12 files, still exact.
    //
    // F05 extension (F05 card / DR-42 D / DR-44 B, additive only, no assertion
    // lowered): the exact `src` set gains `feasibility.ts` and its colocated
    // `feasibility.test.ts` — 12 -> 14 files, still exact.
    //
    // F06 extension (F06 card §"QA-owned only" / DR-42 D / DR-45 B, additive
    // only, no assertion lowered): the exact `src` set gains `volume.ts` and
    // its colocated `volume.test.ts` — 14 -> 16 files, still exact (the Phase 3
    // layout is complete).
    it('src contains exactly the sixteen F06 files (Phase 3 layout complete)', () => {
      const entries = readdirSync(join(pkgDir, 'src'), { withFileTypes: true });
      assert.deepStrictEqual(
        entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name),
        [],
        'packages/fitness/src must stay flat at F06',
      );
      assert.deepStrictEqual(readdirSync(join(pkgDir, 'src')).sort(), [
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
      ]);
    });

    it('no module in src imports another workspace package, a node builtin or a Phase 2 dependency', () => {
      const files = readdirSync(join(pkgDir, 'src')).filter((name) => name.endsWith('.ts'));
      assert.ok(
        files.length >= 6,
        `expected the F01 modules and colocated tests, found ${files.length}`,
      );
      for (const file of files) {
        const source = readText(join(pkgDir, 'src', file));
        for (const forbidden of ['@coach/', 'node:', 'zod', 'dexie']) {
          assert.equal(
            new RegExp(`from\\s+['"]${forbidden.replace('/', '\\/')}`).test(source),
            false,
            `${file} must not import ${forbidden}`,
          );
        }
      }
    });
  });

  // Phase 04 F01 (card §"Allowed Files" QA-only / DR-49 §C item 2): the
  // `packages/planner` placeholder assertions retire and are replaced by this
  // positive pinning block — scoping-only, one package, nothing deleted without
  // a stricter replacement. The exact `src` set starts at 4 files and is
  // extended additively by each later Phase 4 feature (DR-51 B): 4 -> 8 -> 10
  // -> 12 -> 13 -> 17. The dependency guards above keep `packages/planner` to
  // its two internal workspace links only (DR-49 A: no zod, no external).
  describe('packages/planner — positive pinning (Phase 04 F01)', () => {
    const pkgDir = join(REPO_ROOT, 'packages', 'planner');
    const pkg = readJson(join(pkgDir, 'package.json'));

    it('package.json keeps the interface contract and declares exactly the two workspace links', () => {
      assert.equal(pkg.name, '@coach/planner');
      assert.equal(pkg.version, '0.0.0');
      assert.equal(pkg.private, true);
      assert.equal(pkg.type, 'module');
      assert.equal(pkg.scripts?.typecheck, 'tsc --noEmit');
      assert.deepStrictEqual(pkg.scripts, { typecheck: 'tsc --noEmit' });
      assert.deepStrictEqual(Object.keys(pkg).sort(), [
        'dependencies',
        'name',
        'private',
        'scripts',
        'type',
        'version',
      ]);
      assert.deepStrictEqual(pkg.dependencies, {
        '@coach/shared': 'workspace:*',
        '@coach/fitness': 'workspace:*',
      });
      assert.equal(
        pkg.devDependencies,
        undefined,
        'packages/planner must declare no devDependencies',
      );
      assert.equal(
        pkg.peerDependencies,
        undefined,
        'packages/planner must declare no peerDependencies',
      );
      assert.equal(
        pkg.optionalDependencies,
        undefined,
        'packages/planner must declare no optionalDependencies',
      );
      assert.equal('zod' in (pkg.dependencies ?? {}), false, 'no zod declaration in the planner');
    });

    it('tsconfig.json extends the base config with noEmit', () => {
      const tsconfig = readJson(join(pkgDir, 'tsconfig.json'));
      assert.equal(tsconfig.extends, '../../tsconfig.base.json');
      assert.equal(tsconfig.compilerOptions?.noEmit, true);
      assert.ok(Array.isArray(tsconfig.include) && tsconfig.include.includes('src'));
    });

    it('src/index.ts is a public barrel of relative re-exports only', () => {
      const source = readText(join(pkgDir, 'src', 'index.ts'));
      const lines = source
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0 && !line.startsWith('//'));

      assert.ok(lines.length > 0, 'the barrel must re-export the package modules');
      for (const line of lines) {
        assert.match(
          line,
          /^export\s+(?:\*(?:\s+as\s+\w+)?|(?:type\s+)?\{[^}]*\})\s+from\s+['"]\.\/[\w./-]+['"];?$/,
          `index.ts must only re-export relative modules, found: ${line}`,
        );
      }
      assert.ok(
        /['"]\.\/config['"]/.test(source),
        'the planner barrel must re-export ./config at F01',
      );
      assert.match(source, /PLANNER_LIMITS/, 'the barrel must re-export PLANNER_LIMITS');
      assert.equal(/PACKAGE_NAME/.test(source), false, 'PACKAGE_NAME must be retired');
      assert.equal(/^\s*import\s/m.test(source), false, 'the barrel must not import anything');
      assert.equal(
        /from\s+['"](?:zod|@coach\/|node:)/m.test(source),
        false,
        'the barrel must not import another package or a node builtin',
      );
    });

    it('index.test.ts exists as the barrel test', () => {
      const testSource = readText(join(pkgDir, 'src', 'index.test.ts'));
      assert.match(testSource, /from '\.\/index'/, 'index.test.ts must test the barrel');
      assert.match(testSource, /expect\(/);
      assert.match(testSource, /PLANNER_LIMITS/, 'the barrel test must cover PLANNER_LIMITS');
      assert.match(testSource, /PACKAGE_NAME/, 'the barrel test must pin the retired symbol');
      assert.match(testSource, /toBe\(false\)/, 'the barrel test must assert the symbol is absent');
    });

    // F01 pin: the exact flat `src` set (4 files). Each later Phase 4 feature
    // extends it additively (DR-51 B: 4 -> 8 -> 10 -> 12 -> 13 -> 17).
    //
    // F02 extension (F02 card §"Allowed Files" QA-only / DR-51 B, additive and
    // exact-set only, nothing removed or lowered): the exact `src` set gains
    // `expression.test.ts`, `expression.ts`, `pace-token.test.ts` and
    // `pace-token.ts` — 4 -> 8 files, still exact `deepStrictEqual`.
    //
    // F03 extension (F03 card §"Allowed Files" QA-only / DR-51 B / DR-55,
    // additive and exact-set only, nothing removed or lowered): the exact `src`
    // set gains `parse-template.test.ts` and `parse-template.ts` — 8 -> 10
    // files, still exact `deepStrictEqual`.
    //
    // F04 extension (F04 card §"Allowed Files" QA-only + DR-55 standing rule,
    // additive and exact-set only, nothing removed or lowered): the exact `src`
    // set gains `generate-plan.test.ts` and `generate-plan.ts` — 10 -> 12
    // files, still exact `deepStrictEqual`.
    //
    // F05 extension (F05 card §"Allowed Files" QA-only / DR-51 + DR-55,
    // additive and exact-set only, nothing removed or lowered): the exact `src`
    // set gains `builtin-template.test.ts` — 12 -> 13 files, still exact
    // `deepStrictEqual`. That file is the card's single `node:fs` read seam
    // (DR-60 A); it adds no module and no runtime export.
    //
    // F06 extension (F06 card §"Allowed Files" QA-only / DR-51 B + DR-55,
    // additive and exact-set only, nothing removed or lowered): the exact `src`
    // set gains `diff{,.test}.ts` and `rebaseline{,.test}.ts` — 13 -> 17 files,
    // still exact `deepStrictEqual`.
    // Phase 10 F01 extension (DR-121 D / DR-123 C, pre-authorized, exact and
    // additive, nothing removed or widened): the exact `src` set gains
    // `ics.test.ts` and `ics.ts` — 17 -> 19 files, still exact `deepStrictEqual`.
    it('src contains exactly the nineteen F06 + F01 files', () => {
      const entries = readdirSync(join(pkgDir, 'src'), { withFileTypes: true });
      assert.deepStrictEqual(
        entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name),
        [],
        'packages/planner/src must stay flat at F06 + F01',
      );
      assert.deepStrictEqual(readdirSync(join(pkgDir, 'src')).sort(), [
        'builtin-template.test.ts',
        'config.test.ts',
        'config.ts',
        'diff.test.ts',
        'diff.ts',
        'expression.test.ts',
        'expression.ts',
        'generate-plan.test.ts',
        'generate-plan.ts',
        'ics.test.ts',
        'ics.ts',
        'index.test.ts',
        'index.ts',
        'pace-token.test.ts',
        'pace-token.ts',
        'parse-template.test.ts',
        'parse-template.ts',
        'rebaseline.test.ts',
        'rebaseline.ts',
      ]);
    });

    // DR-60 A (QA-only, scoped, EXACT; DR-55 conditions (1)-(5) hold): the card's
    // single read seam `builtin-template.test.ts` may import exactly `node:fs`.
    // No wildcard, no `node:*`, no `node:fs/promises`, no second `node:`
    // specifier and no other exempt file; `zod` / `dexie` / `hono` still apply to
    // it, and the positive pin below keeps the allowance from decaying into an
    // unused hole.
    const NODE_FS_SEAM_FILE = 'builtin-template.test.ts';
    const NODE_FS_SEAM_SPECIFIER = 'node:fs';
    const isNodeFsSeam = (file, specifier) =>
      file === NODE_FS_SEAM_FILE && specifier === NODE_FS_SEAM_SPECIFIER;

    it('no module in src imports zod, a node builtin or a package outside the workspace links', () => {
      const files = readdirSync(join(pkgDir, 'src')).filter((name) => name.endsWith('.ts'));
      assert.ok(
        files.length >= 8,
        `expected the F01 + F02 files and colocated tests, found ${files.length}`,
      );

      // DR-60 A (2): the allowance is positive-pinned and exact.
      const seamSource = readText(join(pkgDir, 'src', NODE_FS_SEAM_FILE));
      assert.equal(
        new RegExp(`from\\s+['"]${NODE_FS_SEAM_SPECIFIER}['"]`).test(seamSource),
        true,
        `${NODE_FS_SEAM_FILE} must import ${NODE_FS_SEAM_SPECIFIER} (DR-60 A positive pin)`,
      );
      const seamNodeSpecifiers = [...seamSource.matchAll(/\bfrom\s+['"](node:[^'"]+)['"]/g)].map(
        (match) => match[1],
      );
      assert.deepStrictEqual(
        [...new Set(seamNodeSpecifiers)].sort(),
        [NODE_FS_SEAM_SPECIFIER],
        `${NODE_FS_SEAM_FILE} may import exactly ${NODE_FS_SEAM_SPECIFIER}`,
      );

      for (const file of files) {
        const source = readText(join(pkgDir, 'src', file));
        for (const forbidden of ['node:', 'zod', 'dexie', 'hono']) {
          if (file === NODE_FS_SEAM_FILE && forbidden === 'node:') continue;
          assert.equal(
            new RegExp(`from\\s+['"]${forbidden.replace('/', '\\/')}`).test(source),
            false,
            `${file} must not import ${forbidden}`,
          );
        }
        for (const match of source.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)) {
          const specifier = match[1];
          if (specifier.startsWith('./') || specifier.startsWith('../')) continue;
          if (file.endsWith('.test.ts') && specifier === 'vitest') continue;
          if (isNodeFsSeam(file, specifier)) continue;
          assert.ok(
            ['@coach/shared', '@coach/fitness'].includes(specifier),
            `${file} imports ${specifier} outside the planner allowlist`,
          );
        }
      }
    });
  });

  // Phase 08 F01 (DR-96 / DR-98, pre-authorized, exact and additive): the
  // `packages/coach-engine` placeholder assertions retire and are replaced by
  // this positive pinning block — manifest with the two workspace links +
  // `exports`, tsconfig, relative barrel, the delivered `src` file set and the
  // exact per-file import allowlist (no node builtin / zod / external import
  // beyond the two workspace links). Nothing was deleted without a stricter
  // replacement; `agent` keeps the placeholder assertions above.
  describe('packages/coach-engine — positive pinning (Phase 08 F01)', () => {
    const pkgDir = join(REPO_ROOT, 'packages', 'coach-engine');
    const pkg = readJson(join(pkgDir, 'package.json'));

    it('package.json declares exactly the two workspace links and the exports entry', () => {
      assert.equal(pkg.name, '@coach/coach-engine');
      assert.equal(pkg.version, '0.0.0');
      assert.equal(pkg.private, true);
      assert.equal(pkg.type, 'module');
      assert.deepStrictEqual(pkg.scripts, { typecheck: 'tsc --noEmit' });
      assert.deepStrictEqual(Object.keys(pkg).sort(), [
        'dependencies',
        'exports',
        'name',
        'private',
        'scripts',
        'type',
        'version',
      ]);
      assert.deepStrictEqual(pkg.exports, { '.': './src/index.ts' });
      assert.deepStrictEqual(pkg.dependencies, {
        '@coach/shared': 'workspace:*',
        '@coach/fitness': 'workspace:*',
      });
      assert.deepStrictEqual(
        Object.keys(pkg.dependencies).sort(),
        [...DR14_PACKAGE_DEPS['coach-engine']].sort(),
      );
      assert.equal(pkg.devDependencies, undefined, 'no devDependencies allowed (DR-96)');
      assert.equal(pkg.peerDependencies, undefined, 'no peerDependencies allowed (DR-96)');
      assert.equal(pkg.optionalDependencies, undefined, 'no optionalDependencies allowed (DR-96)');
    });

    it('tsconfig.json extends the base config with noEmit and includes src', () => {
      const tsconfig = readJson(join(pkgDir, 'tsconfig.json'));
      assert.deepStrictEqual(tsconfig, {
        extends: '../../tsconfig.base.json',
        compilerOptions: { noEmit: true },
        include: ['src'],
      });
    });

    it('src/index.ts is a relative barrel only — no imports, no default, no PACKAGE_NAME', () => {
      const source = readText(join(pkgDir, 'src', 'index.ts'));
      const statements = source
        .split(';')
        .map((statement) => statement.replace(/\s+/g, ' ').trim())
        .filter((statement) => statement.length > 0 && !statement.startsWith('//'));

      assert.ok(statements.length > 0, 'the barrel must re-export the package modules');
      for (const statement of statements) {
        assert.match(
          statement,
          /^export\s+(?:type\s+)?(?:\*(?:\s+as\s+\w+)?|\{[^}]*\})\s+from\s+['"]\.\/[\w./-]+['"]$/,
          `index.ts must only re-export relative modules, found: ${statement}`,
        );
      }
      for (const module of [
        'adjustment-apply',
        'adjustment-propose',
        'adjustment-validate',
        'config',
        'types',
      ]) {
        assert.ok(
          new RegExp(`['"]\\./${module}['"]`).test(source),
          `the coach-engine barrel must re-export ./${module}`,
        );
      }
      assert.equal(/^\s*export\s+default\s/m.test(source), false, 'no default export allowed');
      assert.equal(/^\s*import\s/m.test(source), false, 'the barrel must not import anything');
      assert.equal(/PACKAGE_NAME/.test(source), false, 'PACKAGE_NAME must be retired');
      assert.equal(
        /export\s+(?!type\b)[^;]*\bfrom\s+['"]\.\/types['"]/.test(source),
        false,
        'types must be re-exported type-only',
      );
    });

    it('index.test.ts is the barrel test and no PACKAGE_NAME remains', () => {
      const testSource = readText(join(pkgDir, 'src', 'index.test.ts'));
      assert.match(testSource, /from '\.\/index'/);
      assert.match(testSource, /expect\(/);
      assert.equal(/PACKAGE_NAME/.test(testSource), false, 'PACKAGE_NAME must be retired');
    });

    // Phase 08 F02 QA pin extension (F02 card §"Pre-authorized QA Pins" / DR-96 /
    // DR-98, additive and exact, nothing removed or lowered): the coach-engine `src`
    // tree gains the flat `rules/` directory holding the 14 rule pairs and the optional
    // `rule-helpers{,.test}.ts` from F02 — the top-level flat file set stays exactly the
    // 11 F01 files, and the rules directory is pinned as an exact file set. F03 grows
    // this same arm additively (F03 card §"Pre-authorized QA Pins"): the flat set gains
    // `readiness{,.test}.ts` (13 files) and the rules directory gains the 8 R15-R22
    // rule pairs plus `strength-helpers{,.test}.ts` (48 files). F04 grows the same arm
    // additively (F04 card §"Pre-authorized QA Pins"): the flat set gains
    // `evaluate{,.test}.ts` (15 files) and the rules directory gains
    // `registry{,.test}.ts` (50 files). Nothing removed or lowered.
    it('src holds the F01 + F03 + F04 flat file set (15 files) plus the exact rules directory (50 files)', () => {
      const entries = readdirSync(join(pkgDir, 'src'), { withFileTypes: true });
      assert.deepStrictEqual(
        entries
          .filter((entry) => entry.isDirectory())
          .map((entry) => entry.name)
          .sort(),
        ['rules'],
        'packages/coach-engine/src may add only the src/rules directory (F02)',
      );
      assert.deepStrictEqual(
        entries
          .filter((entry) => entry.isFile())
          .map((entry) => entry.name)
          .sort(),
        [
          'adjustment-apply.test.ts',
          'adjustment-apply.ts',
          'adjustment-propose.test.ts',
          'adjustment-propose.ts',
          'adjustment-validate.test.ts',
          'adjustment-validate.ts',
          'config.test.ts',
          'config.ts',
          'evaluate.test.ts',
          'evaluate.ts',
          'index.test.ts',
          'index.ts',
          'readiness.test.ts',
          'readiness.ts',
          'types.ts',
        ],
      );

      const ruleEntries = readdirSync(join(pkgDir, 'src', 'rules'), { withFileTypes: true });
      assert.deepStrictEqual(
        ruleEntries.filter((entry) => entry.isDirectory()).map((entry) => entry.name),
        [],
        'packages/coach-engine/src/rules must stay flat',
      );
      assert.deepStrictEqual(
        ruleEntries
          .filter((entry) => entry.isFile())
          .map((entry) => entry.name)
          .sort(),
        [
          'r01-volume-jump.test.ts',
          'r01-volume-jump.ts',
          'r02-missed-quality.test.ts',
          'r02-missed-quality.ts',
          'r03-missed-long.test.ts',
          'r03-missed-long.ts',
          'r04-easy-hr-high.test.ts',
          'r04-easy-hr-high.ts',
          'r05-quality-too-slow.test.ts',
          'r05-quality-too-slow.ts',
          'r06-easy-too-fast.test.ts',
          'r06-easy-too-fast.ts',
          'r07-high-rpe.test.ts',
          'r07-high-rpe.ts',
          'r08-pain.test.ts',
          'r08-pain.ts',
          'r09-fueling-reminder.test.ts',
          'r09-fueling-reminder.ts',
          'r10-strength-conflict.test.ts',
          'r10-strength-conflict.ts',
          'r11-readiness-check.test.ts',
          'r11-readiness-check.ts',
          'r12-easy-trend.test.ts',
          'r12-easy-trend.ts',
          'r13-back-to-back.test.ts',
          'r13-back-to-back.ts',
          'r14-stale-fitness.test.ts',
          'r14-stale-fitness.ts',
          'r15-pain-escalation.test.ts',
          'r15-pain-escalation.ts',
          'r16-challenge-pattern.test.ts',
          'r16-challenge-pattern.ts',
          'r17-skip-pattern.test.ts',
          'r17-skip-pattern.ts',
          'r18-strength-progress.test.ts',
          'r18-strength-progress.ts',
          'r19-strength-add-set.test.ts',
          'r19-strength-add-set.ts',
          'r20-strength-overreach.test.ts',
          'r20-strength-overreach.ts',
          'r21-strength-to-run-conflict.test.ts',
          'r21-strength-to-run-conflict.ts',
          'r22-low-feel-streak.test.ts',
          'r22-low-feel-streak.ts',
          'registry.test.ts',
          'registry.ts',
          'rule-helpers.test.ts',
          'rule-helpers.ts',
          'strength-helpers.test.ts',
          'strength-helpers.ts',
        ],
      );
    });

    // Exact per-file import allowlist (DR-96): production modules import only
    // relative modules plus the two workspace links; colocated tests may also
    // import `vitest`. A node builtin, zod, another workspace package or any
    // third-party package fails.
    const COACH_ENGINE_IMPORT_ALLOWLIST = {
      'adjustment-apply.ts': ['@coach/shared'],
      'adjustment-apply.test.ts': ['@coach/fitness', '@coach/shared', 'vitest'],
      'adjustment-propose.ts': [],
      'adjustment-propose.test.ts': ['@coach/fitness', '@coach/shared', 'vitest'],
      'adjustment-validate.ts': ['@coach/shared'],
      'adjustment-validate.test.ts': ['@coach/fitness', '@coach/shared', 'vitest'],
      'config.ts': ['@coach/shared'],
      'config.test.ts': ['@coach/shared', 'vitest'],
      'evaluate.ts': ['@coach/shared'],
      'evaluate.test.ts': ['@coach/fitness', '@coach/shared', 'vitest'],
      'index.ts': [],
      'index.test.ts': ['vitest'],
      'readiness.ts': ['@coach/shared'],
      'readiness.test.ts': ['@coach/fitness', '@coach/shared', 'vitest'],
      'types.ts': ['@coach/fitness', '@coach/shared'],
    };

    it('no module in src imports outside the exact DR-96 allowlist', () => {
      const files = readdirSync(join(pkgDir, 'src')).filter((name) => name.endsWith('.ts'));
      assert.deepStrictEqual([...files].sort(), Object.keys(COACH_ENGINE_IMPORT_ALLOWLIST).sort());

      for (const file of files) {
        const source = readText(join(pkgDir, 'src', file));
        const specifiers = [
          ...source.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g),
          ...source.matchAll(/\bimport\s+['"]([^'"]+)['"]/g),
        ].map((match) => match[1]);
        const external = [
          ...new Set(
            specifiers.filter((spec) => !spec.startsWith('./') && !spec.startsWith('../')),
          ),
        ];
        assert.deepStrictEqual(
          external.sort(),
          [...COACH_ENGINE_IMPORT_ALLOWLIST[file]].sort(),
          `${file} must import exactly its allowlisted packages`,
        );
        for (const forbidden of ['node:', 'zod', 'dexie', 'hono']) {
          assert.equal(
            new RegExp(`from\\s+['"]${forbidden.replace('/', '\\/')}`).test(source),
            false,
            `${file} must not import ${forbidden}`,
          );
        }
        assert.equal(/\brequire\s*\(/.test(source), false, `${file} must not use require()`);
        assert.equal(
          /\bimport\s*\(\s*['"]/.test(source),
          false,
          `${file} must not use dynamic import()`,
        );
      }
    });
  });

  // DR-14 items 2-3 (F01, scoping-only, PM-confirmed in DR-14): the
  // `packages/shared` placeholder assertions are retired and replaced by
  // positive pinning of the real barrel, the F01 src layout and the single
  // DR-14 dependency. No assertion was dropped without a stricter replacement.
  describe('packages/shared — DR-14 positive pinning (F01)', () => {
    const pkgDir = join(REPO_ROOT, 'packages', 'shared');
    const pkg = readJson(join(pkgDir, 'package.json'));

    it('package.json keeps the interface contract and declares only the DR-14 zod dependency', () => {
      assert.equal(pkg.name, '@coach/shared');
      assert.equal(pkg.private, true);
      assert.equal(pkg.type, 'module');
      assert.equal(pkg.scripts?.typecheck, 'tsc --noEmit');
      assert.equal(pkg.devDependencies, undefined);

      const declared = Object.keys(pkg.dependencies ?? {});
      assert.ok(declared.length > 0, 'packages/shared must declare its zod dependency');
      for (const name of declared) {
        assert.ok(
          DR14_PACKAGE_DEPS.shared.includes(name),
          `packages/shared: ${name} not on the DR-14 allowlist`,
        );
      }
      assert.deepStrictEqual(declared, ['zod']);
      assert.equal(
        pkg.dependencies.zod,
        readJson(join(REPO_ROOT, 'apps', 'web', 'package.json')).dependencies.zod,
        'packages/shared must declare the same zod range as apps/web',
      );
    });

    it('tsconfig.json extends the base config with noEmit', () => {
      const tsconfig = readJson(join(pkgDir, 'tsconfig.json'));
      assert.equal(tsconfig.extends, '../../tsconfig.base.json');
      assert.equal(tsconfig.compilerOptions?.noEmit, true);
      assert.ok(Array.isArray(tsconfig.include) && tsconfig.include.includes('src'));
    });

    it('src/index.ts is a public barrel of relative re-exports only', () => {
      const source = readText(join(pkgDir, 'src', 'index.ts'));
      const lines = source
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0 && !line.startsWith('//'));

      assert.ok(lines.length > 0, 'the barrel must re-export the package modules');
      for (const line of lines) {
        assert.match(
          line,
          /^export\s+(?:\*(?:\s+as\s+\w+)?|\{[^}]*\})\s+from\s+['"]\.\/[\w./-]+['"];?$/,
          `index.ts must only re-export relative modules, found: ${line}`,
        );
      }
      assert.equal(/PACKAGE_NAME/.test(source), false, 'PACKAGE_NAME must be retired');
      assert.equal(/^\s*import\s/m.test(source), false, 'the barrel must not import anything');
    });

    it('index.test.ts exists as the barrel test', () => {
      const testSource = readText(join(pkgDir, 'src', 'index.test.ts'));
      assert.match(testSource, /from '\.\/index'/, 'index.test.ts must test the barrel');
      assert.match(testSource, /expect\(/);
      // Positive pin: the barrel test still names the retired symbol and asserts it is absent.
      assert.match(testSource, /PACKAGE_NAME/, 'the barrel test must pin the retired symbol');
      assert.match(testSource, /toBe\(false\)/, 'the barrel test must assert the symbol is absent');
    });

    // F02 extension (DR-14 item 3, scoping-only, no assertion lowered): the
    // F01 pin listed the flat F01 file set; F02 adds the `date/` and `units/`
    // subdirectories from the Phase 02 plan layout. The pin is now recursive
    // and still exact — every top-level entry and every file below it must be
    // one of the listed paths, so a stray file or a renamed module still fails.
    //
    // F03 extension (DR-14 item 3 / DR-24 A pattern, scoping-only, no assertion
    // lowered): the F03 card's "QA-owned only" section authorizes extending this
    // pin with `domain/{goal,profile,settings}.ts` plus their colocated tests.
    //
    // F04 extension (DR-14 item 3 / DR-24 A / DR-25 A pattern, scoping-only, no
    // assertion lowered): the F04 card's "QA-owned only" section authorizes
    // extending this pin with `domain/{activity,strength}.ts` plus their
    // colocated tests. The pin stays an exact, recursive set — now 29 files.
    //
    // F05 extension (DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A pattern,
    // scoping-only, no assertion lowered): the F05 card's "QA-owned only"
    // section authorizes extending this pin with `domain/{template,plan}.ts`
    // plus their colocated tests — 29 -> 33 files.
    //
    // F06 extension (DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A / DR-27 A
    // pattern, scoping-only, no assertion lowered): the F06 card's "QA-owned
    // only" section authorizes extending this pin with
    // `domain/{advice,adjustment,agent}.ts` plus their colocated tests —
    // 33 -> 39 files. The pin stays an exact, recursive set; any extra,
    // renamed or missing file still fails.
    //
    // F07 extension (DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A / DR-27 A /
    // DR-28 A pattern, scoping-only, no assertion lowered): the F07 card's
    // "QA-owned only" section authorizes extending this pin with
    // `review/{enums,translation.en}.ts` plus their colocated tests —
    // 39 -> 43 files. The pin stays an exact, recursive set; any extra,
    // renamed or missing file still fails.
    //
    // F08 extension (DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A / DR-27 A /
    // DR-28 A / DR-29 A pattern, scoping-only, no assertion lowered): the F08
    // card's "QA-owned only" section authorizes extending this pin with
    // `review/{config,pain,late}.ts` plus their colocated tests — 43 -> 49
    // files. The pin stays an exact, recursive set; any extra, renamed or
    // missing file still fails.
    //
    // F09 extension (DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A / DR-27 A /
    // DR-28 A / DR-29 A / DR-30 A / DR-31 D / DR-32 C pattern, scoping-only, no
    // assertion lowered): the F09 card's "QA-owned only" section authorizes
    // extending this pin with `review/schemas.ts` plus its colocated
    // `review/schemas.test.ts` — 49 -> 51 files. The pin stays an exact,
    // recursive set; any extra, renamed or missing file still fails.
    //
    // Phase 11 F01 extension (F01 card §"Pins" / DR-133 C, pre-authorized,
    // exact and additive, nothing removed or lowered): the exact recursive set
    // gains the flat `demo/` directory with its six files (`index.ts`,
    // `prng.ts`, `generator.ts` plus one colocated `*.test.ts` each) —
    // 51 -> 57 files, still an exact `deepStrictEqual`.
    it('src contains only .ts files in the Phase 02 plan layout (F01 + F02 + F03 + F04 + F05 + F06 + F07 + F08 + F09 + Phase 11 F01 set, extended per feature)', () => {
      assert.deepStrictEqual(readdirSync(join(pkgDir, 'src')).sort(), [
        'date',
        'demo',
        'domain',
        'index.test.ts',
        'index.ts',
        'primitives.test.ts',
        'primitives.ts',
        'records.test.ts',
        'records.ts',
        'review',
        'text.test.ts',
        'text.ts',
        'ulid.test.ts',
        'ulid.ts',
        'units',
      ]);

      assert.deepStrictEqual(listSharedSrcFiles(pkgDir), [
        'date/local-date.test.ts',
        'date/local-date.ts',
        'date/week.test.ts',
        'date/week.ts',
        'demo/generator.test.ts',
        'demo/generator.ts',
        'demo/index.test.ts',
        'demo/index.ts',
        'demo/prng.test.ts',
        'demo/prng.ts',
        'domain/activity.test.ts',
        'domain/activity.ts',
        'domain/adjustment.test.ts',
        'domain/adjustment.ts',
        'domain/advice.test.ts',
        'domain/advice.ts',
        'domain/agent.test.ts',
        'domain/agent.ts',
        'domain/goal.test.ts',
        'domain/goal.ts',
        'domain/plan.test.ts',
        'domain/plan.ts',
        'domain/profile.test.ts',
        'domain/profile.ts',
        'domain/settings.test.ts',
        'domain/settings.ts',
        'domain/strength.test.ts',
        'domain/strength.ts',
        'domain/template.test.ts',
        'domain/template.ts',
        'index.test.ts',
        'index.ts',
        'primitives.test.ts',
        'primitives.ts',
        'records.test.ts',
        'records.ts',
        'review/config.test.ts',
        'review/config.ts',
        'review/enums.test.ts',
        'review/enums.ts',
        'review/late.test.ts',
        'review/late.ts',
        'review/pain.test.ts',
        'review/pain.ts',
        'review/schemas.test.ts',
        'review/schemas.ts',
        'review/translation.en.test.ts',
        'review/translation.en.ts',
        'text.test.ts',
        'text.ts',
        'ulid.test.ts',
        'ulid.ts',
        'units/barrel.test.ts',
        'units/duration.test.ts',
        'units/duration.ts',
        'units/pace.test.ts',
        'units/pace.ts',
      ]);
    });

    it('no module in src imports another workspace package or a node builtin', () => {
      // F02 extension: the walk is recursive so the new `date/` and `units/`
      // modules get the same guard as the flat F01 modules (the F01 flat
      // `readdirSync` list would have thrown EISDIR on the new directories).
      // F03 extension: the floor follows the exact 25-file set above (19 -> 25).
      // F04 extension: the floor follows the exact 29-file set above (25 -> 29).
      // F05 extension: the floor follows the exact 33-file set above (29 -> 33).
      // F06 extension: the floor follows the exact 39-file set above (33 -> 39).
      // F07 extension: the floor follows the exact 43-file set above (39 -> 43).
      // F08 extension: the floor follows the exact 49-file set above (43 -> 49).
      // F09 extension: the floor follows the exact 51-file set above (49 -> 51).
      // Phase 11 F01 extension (DR-133 C, pre-authorized, exact and additive):
      // the floor follows the exact 57-file set above (51 -> 57).
      const files = listSharedSrcFiles(pkgDir);
      assert.ok(
        files.length >= 57,
        `expected the F01 + F02 + F03 + F04 + F05 + F06 + F07 + F08 + F09 + Phase 11 F01 modules, found ${files.length}`,
      );
      for (const file of files) {
        const source = readText(join(pkgDir, 'src', file));
        assert.equal(
          /from\s+['"]@coach\//.test(source),
          false,
          `${file} must not import another workspace package`,
        );
        assert.equal(
          /from\s+['"]node:/.test(source),
          false,
          `${file} must not import a node builtin`,
        );
      }
    });
  });

  // DR-14 item 3 + the F10 card's §"Test-Only Requirements" (scoping-only,
  // PM-confirmed in DR-14): the `packages/storage` placeholder assertions retire
  // the same way `packages/shared`'s did — the manifest/tsconfig contract stays,
  // and `src/index.ts` plus the `src` file set are re-pinned positively: a
  // barrel of relative re-exports (no `PACKAGE_NAME`, no cross-package import),
  // the Phase 02 plan layout in `packages/storage/src` and `index.test.ts` as
  // the barrel test. The dependency guards above keep requiring
  // `packages/storage` to be dependency-free (DR-16). No assertion is dropped
  // without a stricter replacement.
  describe('packages/storage — DR-14 positive pinning (F10)', () => {
    const pkgDir = join(REPO_ROOT, 'packages', 'storage');
    const pkg = readJson(join(pkgDir, 'package.json'));

    // Phase 05 F01 QA-only adaptation (DR-65 item 6 / DR-69 B, pre-authorized,
    // scoping-only, additive, exact): the DR-16 "stays dependency-free" arm
    // retires in favour of positively pinning the two DR-65 approvals — exactly
    // `dexie` (runtime, 4.x) and `fake-indexeddb` (dev-only, 6.x) — with no
    // peer/optional dependency and no other manifest key. Every other package
    // keeps the dependency-free guards above and in `DR14_PACKAGE_DEPS`.
    //
    // Phase 06 F01 QA-only re-pin (DR-74 §A item 4 / DR-74 §D / DR-76 item 2,
    // pre-authorized, additive and exact, nothing lowered): the manifest key set
    // gains the one additive `exports` key — before → after
    // `[dependencies, devDependencies, name, private, scripts, type, version]`
    // → `[dependencies, devDependencies, exports, name, private, scripts, type,
    // version]` — plus a positive pin of its exact value, because `apps/web`
    // cannot resolve `@coach/storage` under `moduleResolution: Bundler` without
    // it (DR-49 B precedent). The dependency allowlist stays exactly
    // `dexie` + `fake-indexeddb`.
    it('package.json keeps the interface contract, the two DR-65 deps and the F01 exports key', () => {
      assert.equal(pkg.name, '@coach/storage');
      assert.equal(pkg.version, '0.0.0');
      assert.equal(pkg.private, true);
      assert.equal(pkg.type, 'module');
      assert.equal(pkg.scripts?.typecheck, 'tsc --noEmit');
      assert.deepStrictEqual(pkg.scripts, { typecheck: 'tsc --noEmit' });
      assert.deepStrictEqual(Object.keys(pkg).sort(), [
        'dependencies',
        'devDependencies',
        'exports',
        'name',
        'private',
        'scripts',
        'type',
        'version',
      ]);
      assert.deepStrictEqual(pkg.exports, { '.': './src/index.ts' });
      assert.deepStrictEqual(Object.keys(pkg.dependencies ?? {}), ['dexie']);
      assert.match(
        String(pkg.dependencies.dexie),
        /^\^?4\.\d+\.\d+$/,
        `dexie must stay on the DR-65 4.x line, got "${pkg.dependencies.dexie}"`,
      );
      assert.deepStrictEqual(Object.keys(pkg.devDependencies ?? {}), ['fake-indexeddb']);
      assert.match(
        String(pkg.devDependencies['fake-indexeddb']),
        /^\^?6\.\d+\.\d+$/,
        `fake-indexeddb must stay on the DR-65 6.x line, got "${pkg.devDependencies['fake-indexeddb']}"`,
      );
      assert.equal(pkg.peerDependencies, undefined, 'no peerDependencies allowed (DR-65 item 2)');
      assert.equal(
        pkg.optionalDependencies,
        undefined,
        'no optionalDependencies allowed (DR-65 item 2)',
      );
    });

    it('tsconfig.json extends the base config and adds exactly lib ES2022 + DOM (DR-65 item 5)', () => {
      const tsconfig = readJson(join(pkgDir, 'tsconfig.json'));
      assert.equal(tsconfig.extends, '../../tsconfig.base.json');
      assert.equal(tsconfig.compilerOptions?.noEmit, true);
      assert.ok(Array.isArray(tsconfig.include) && tsconfig.include.includes('src'));
      // Exact whole-file pin: the card allows exactly one added line.
      assert.deepStrictEqual(tsconfig, {
        extends: '../../tsconfig.base.json',
        compilerOptions: { lib: ['ES2022', 'DOM'], noEmit: true },
        include: ['src'],
      });
    });

    it('src/index.ts is a public barrel of relative re-exports only', () => {
      const source = readText(join(pkgDir, 'src', 'index.ts'));
      const lines = source
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0 && !line.startsWith('//'));

      assert.ok(lines.length > 0, 'the barrel must re-export the package modules');
      for (const line of lines) {
        assert.match(
          line,
          /^export\s+(?:\*(?:\s+as\s+\w+)?|\{[^}]*\})\s+from\s+['"]\.\/[\w./-]+['"];?$/,
          `index.ts must only re-export relative modules, found: ${line}`,
        );
      }

      // Positive pin: every module is re-exported by the barrel (F10's three,
      // the three F01 additions and F03's `file-export`).
      for (const module of [
        'types',
        'adapter',
        'merge',
        'schema',
        'migrations',
        'local-adapter',
        'file-export',
      ]) {
        assert.ok(
          new RegExp(`['"]\\./${module}['"]`).test(source),
          `the storage barrel must re-export ./${module}`,
        );
      }
      assert.equal(/PACKAGE_NAME/.test(source), false, 'PACKAGE_NAME must be retired');
      assert.equal(/^\s*import\s/m.test(source), false, 'the barrel must not import anything');
    });

    it('index.test.ts exists as the barrel test', () => {
      const testSource = readText(join(pkgDir, 'src', 'index.test.ts'));
      assert.match(testSource, /from '\.\/index'/, 'index.test.ts must test the barrel');
      assert.match(testSource, /expect\(/);
      // Positive pin: the barrel test still names the retired symbol and asserts it is absent.
      assert.match(testSource, /PACKAGE_NAME/, 'the barrel test must pin the retired symbol');
      assert.match(testSource, /toBe\(false\)/, 'the barrel test must assert the symbol is absent');
    });

    // F01 extension (F01 card §"Interface Contract" / DR-69 B, additive and
    // exact-set only, nothing removed or lowered): the exact `src` set gains
    // `schema{,.test}.ts`, `migrations{,.test}.ts` and
    // `local-adapter{,.test}.ts` — 8 -> 14 files, still exact
    // `deepStrictEqual`. F02 keeps it at 14; F03 (file-export) extends it to 16.
    it('src contains only the F03 .ts layout: eight modules + colocated tests, flat (16 files)', () => {
      const entries = readdirSync(join(pkgDir, 'src'), { withFileTypes: true });
      assert.deepStrictEqual(
        entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name),
        [],
        'packages/storage/src must stay flat',
      );
      assert.deepStrictEqual(readdirSync(join(pkgDir, 'src')).sort(), [
        'adapter.test.ts',
        'adapter.ts',
        'file-export.test.ts',
        'file-export.ts',
        'index.test.ts',
        'index.ts',
        'local-adapter.test.ts',
        'local-adapter.ts',
        'merge.test.ts',
        'merge.ts',
        'migrations.test.ts',
        'migrations.ts',
        'schema.test.ts',
        'schema.ts',
        'types.test.ts',
        'types.ts',
      ]);
    });

    /**
     * DR-69 B / DR-65 item 6 (Phase 05 F01, QA-only, pre-authorized, exact): the
     * DR-16 "imports nothing outside the package" arm retires into a positive,
     * per-module import allowlist. Each entry is an exact set — a new import, a
     * wider specifier (`node:*`, `dexie-react-hooks`, `@coach/*`, `zod`) or a
     * production module reaching for `fake-indexeddb` still fails.
     */
    const STORAGE_IMPORT_ALLOWLIST = {
      'adapter.ts': [],
      'index.ts': [],
      'merge.ts': [],
      'types.ts': [],
      // F03 (DR-69 B, QA-only, pre-authorized, exact): the FileExport module takes
      // a `Dexie` handle (`exportAll(db: Dexie, …)`, card §Interface Contract), so
      // it imports the Dexie type and nothing else.
      'file-export.ts': ['dexie'],
      'local-adapter.ts': ['dexie'],
      'migrations.ts': ['dexie'],
      'schema.ts': ['dexie'],
      'adapter.test.ts': ['vitest'],
      'merge.test.ts': ['vitest'],
      'types.test.ts': ['vitest'],
      'index.test.ts': ['fake-indexeddb', 'vitest'],
      'local-adapter.test.ts': ['fake-indexeddb', 'vitest'],
      // F03 (DR-69 B, QA-only, pre-authorized, exact): the FileExport tests build a
      // real Dexie handle over a fresh `IDBFactory`. Still an exact set — any
      // further import still fails.
      'file-export.test.ts': ['dexie', 'fake-indexeddb', 'vitest'],
      // F02 (DR-69 B, QA-only, pre-authorized, exact): the v1→v2 upgrade test
      // opens a genuine version-1 database, which needs `fake-indexeddb` here too.
      // Still an exact set — any further import still fails.
      'migrations.test.ts': ['dexie', 'fake-indexeddb', 'vitest'],
      'schema.test.ts': ['dexie', 'fake-indexeddb', 'vitest'],
    };

    it('no module in src imports outside the exact DR-65 allowlist (DR-69 B)', () => {
      const files = readdirSync(join(pkgDir, 'src')).filter((name) => name.endsWith('.ts'));

      assert.deepStrictEqual([...files].sort(), Object.keys(STORAGE_IMPORT_ALLOWLIST).sort());

      const specifiersOf = (file) =>
        [
          ...readText(join(pkgDir, 'src', file)).matchAll(/\bfrom\s+['"]([^'"]+)['"]/g),
          ...readText(join(pkgDir, 'src', file)).matchAll(/\bimport\s+['"]([^'"]+)['"]/g),
        ].map((match) => match[1]);

      for (const file of files) {
        const source = readText(join(pkgDir, 'src', file));
        const external = [...new Set(specifiersOf(file).filter((spec) => !spec.startsWith('.')))];
        assert.deepStrictEqual(
          external.sort(),
          [...STORAGE_IMPORT_ALLOWLIST[file]].sort(),
          `${file} must import exactly its allowlisted packages`,
        );
        // Unchanged arms: no workspace package, no node builtin, no zod.
        for (const forbidden of ['@coach/', 'node:', 'zod']) {
          assert.equal(
            new RegExp(`from\\s+['"]${forbidden.replace('/', '\\/')}`).test(source),
            false,
            `${file} must not import ${forbidden}`,
          );
        }
        // DR-65 item 1: no other dexie-* package; and no require()/dynamic import.
        assert.equal(/from\s+['"]dexie-/i.test(source), false, `${file}: no other dexie-* package`);
        assert.equal(/\brequire\s*\(/.test(source), false, `${file} must not use require()`);
        // F02 (DR-69 B, QA-only, pre-authorized, exact): the v1→v2 upgrade suite
        // proves the registry guard through real module isolation
        // (`vi.resetModules` + `vi.doMock('./migrations')` + `await import('./schema')`),
        // which no static import can express. The exemption is an exact specifier
        // set for one file: every other dynamic import — a bare package, `node:*`,
        // `@coach/*`, an absolute path or any other relative module — still fails.
        const ALLOWED_DYNAMIC_IMPORTS = {
          'migrations.test.ts': ['./schema'],
          'schema.test.ts': ['./schema'],
        };
        const dynamicSpecifiers = [
          ...new Set(
            [...source.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]/g)].map((match) => match[1]),
          ),
        ].sort();
        assert.deepStrictEqual(
          dynamicSpecifiers,
          [...(ALLOWED_DYNAMIC_IMPORTS[file] ?? [])].sort(),
          `${file}: dynamic import outside the allowlist`,
        );
      }

      // Positive pins (DR-55 bite control): the allowance cannot decay into an
      // unused hole — Dexie is imported by exactly the four production modules
      // (F03 adds `file-export.ts`) plus their colocated tests, and
      // `fake-indexeddb` only by colocated tests (DR-65 item 2).
      const importersOf = (specifier) =>
        files
          .filter((file) =>
            new RegExp(`from\\s+['"]${specifier}['"]`).test(readText(join(pkgDir, 'src', file))),
          )
          .sort();
      const dexieImporters = importersOf('dexie');
      assert.deepStrictEqual(
        dexieImporters.filter((file) => !file.endsWith('.test.ts')),
        ['file-export.ts', 'local-adapter.ts', 'migrations.ts', 'schema.ts'],
      );
      assert.deepStrictEqual(dexieImporters, [
        'file-export.test.ts',
        'file-export.ts',
        'local-adapter.ts',
        'migrations.test.ts',
        'migrations.ts',
        'schema.test.ts',
        'schema.ts',
      ]);
      const fakeIndexedDbImporters = importersOf('fake-indexeddb');
      // F03 (DR-69 B, QA-only, pre-authorized, exact): the FileExport suite builds a
      // real Dexie handle over a fresh `IDBFactory`, so it joins the test-only list.
      assert.deepStrictEqual(fakeIndexedDbImporters, [
        'file-export.test.ts',
        'index.test.ts',
        'local-adapter.test.ts',
        'migrations.test.ts',
        'schema.test.ts',
      ]);
      for (const file of fakeIndexedDbImporters) {
        assert.ok(file.endsWith('.test.ts'), `${file} must be a colocated test (DR-65 item 2)`);
      }
    });
  });

  it('packages/ contains exactly the six contracted packages', () => {
    const dirs = readdirSync(join(REPO_ROOT, 'packages'), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();

    assert.deepStrictEqual(dirs, PACKAGES.map(([dir]) => dir).sort());
  });
});

describe('REQ-F01-8 db/migrations README', () => {
  const readme = readText(join(REPO_ROOT, 'db', 'migrations', 'README.md'));

  it('records the three-table rule', () => {
    for (const table of ['users', 'sessions', 'public_templates']) {
      assert.match(readme, new RegExp(`\`${table}\``), `README must name the ${table} table`);
    }
  });

  it('states that Phase 1 contains no SQL migrations', () => {
    assert.match(readme, /Phase 1 contains no SQL migrations/i);
  });

  it('contains no .sql files (AC-F01-7)', () => {
    const sql = run('find', [join(REPO_ROOT, 'db'), '-name', '*.sql', '-type', 'f']);
    assert.equal(sql.output.trim(), '', `unexpected SQL files: ${sql.output}`);
  });
});

describe('REQ-F01-9 .gitignore', () => {
  it('lists every required entry', () => {
    const lines = readText(join(REPO_ROOT, '.gitignore'))
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    for (const required of [
      'node_modules/',
      'dist/',
      'coverage/',
      '.wrangler/',
      '.env',
      '.env.*',
      '.dev.vars',
      '*.local',
      '.DS_Store',
    ]) {
      assert.ok(lines.includes(required), `.gitignore must include ${required}`);
    }
  });

  it('git really ignores secrets, build output and wrangler state (AC-F01-9)', () => {
    const mustIgnore = [
      'node_modules/x',
      'dist/x',
      'coverage/x',
      '.wrangler/x',
      '.env',
      '.env.local',
      '.env.production',
      '.dev.vars',
      'foo.local',
      '.DS_Store',
    ];

    for (const probe of mustIgnore) {
      const result = run('git', ['check-ignore', '-q', probe], { cwd: REPO_ROOT });
      assert.equal(result.status, 0, `expected git to ignore ${probe}`);
    }

    const tracked = run('git', ['check-ignore', '-q', 'packages/shared/src/index.ts'], {
      cwd: REPO_ROOT,
    });
    assert.notEqual(tracked.status, 0, 'package source must not be git-ignored');
  });
});

describe('REQ-F01-10 DR-06 dependency allowlist (AC-F01-8)', () => {
  it('root devDependencies stay inside the DR-06 allowlist', () => {
    const root = readJson(join(REPO_ROOT, 'package.json'));
    const names = Object.keys(root.devDependencies ?? {});

    for (const name of names) {
      assert.ok(DR06_ROOT_DEV.includes(name), `${name} is not on the DR-06 root allowlist`);
    }
  });

  it('every package.json in the workspace only names allowlisted dependencies', () => {
    const manifests = ['package.json', ...PACKAGES.map(([dir]) => `packages/${dir}/package.json`)];
    const appsDir = join(REPO_ROOT, 'apps');
    const appNames = readdirSync(appsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
    const appManifests = appNames.map((name) => `apps/${name}/package.json`);

    for (const manifest of [...manifests, ...appManifests]) {
      const pkg = readJson(join(REPO_ROOT, manifest));
      const declared = [
        ...Object.keys(pkg.dependencies ?? {}),
        ...Object.keys(pkg.devDependencies ?? {}),
      ];

      if (manifest === 'package.json') {
        for (const name of declared) {
          assert.ok(DR06_ROOT_DEV.includes(name), `${manifest}: ${name} not allowlisted`);
        }
      } else if (manifest.startsWith('apps/')) {
        const appName = manifest.split('/')[1];
        const allowed = DR06_APP_DEPS[appName];
        assert.ok(allowed, `apps/${appName} is not a contracted app`);
        for (const name of declared) {
          assert.ok(
            allowed.includes(name),
            `${manifest}: ${name} not allowlisted for apps/${appName}`,
          );
        }
      } else {
        const dir = manifest.split('/')[1];
        const allowed = DR14_PACKAGE_DEPS[dir] ?? [];
        for (const name of declared) {
          assert.ok(
            allowed.includes(name),
            `${manifest}: ${name} not allowlisted for packages/${dir}`,
          );
        }
        if (allowed.length === 0) {
          assert.deepStrictEqual(declared, [], `${manifest} must not declare dependencies`);
        }
      }
    }
  });

  it('the lockfile imports nothing beyond the allowlist', () => {
    const lock = readText(join(REPO_ROOT, 'pnpm-lock.yaml'));
    const importersSection = lock.split('\nimporters:\n')[1]?.split('\npackages:\n')[0] ?? '';

    // Split the importers block into `importerPath -> block` pairs (2-space indented keys).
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

    // DR-65 item 1/2 positive pin: exactly one resolved copy of each new
    // dependency, on the approved lines.
    const resolvedSection = (lock.split('\npackages:\n')[1] ?? '').split('\n\nsnapshots:\n')[0];
    assert.deepStrictEqual(
      [...resolvedSection.matchAll(/^ {2}dexie@([^\s:]+):/gm)].map((match) => match[1]),
      ['4.4.7'],
      'exactly one resolved dexie 4.x copy (DR-65 item 1)',
    );
    assert.deepStrictEqual(
      [...resolvedSection.matchAll(/^ {2}fake-indexeddb@([^\s:]+):/gm)].map((match) => match[1]),
      ['6.2.9'],
      'exactly one resolved fake-indexeddb 6.x copy (DR-65 item 2)',
    );

    for (const [importer, block] of blocks.entries()) {
      if (importer.startsWith('packages/')) {
        const dir = importer.split('/')[1];
        const allowed = DR14_PACKAGE_DEPS[dir] ?? [];

        if (allowed.length === 0) {
          assert.equal(
            block.trim(),
            `${importer}: {}`,
            `lockfile importer ${importer} must be empty`,
          );
          continue;
        }

        // DR-14 item 2: the `packages/shared` importer may list only its
        // allowlisted dependency (zod), in `dependencies`, with no devDependencies.
        //
        // Phase 05 F01 QA-only adaptation (DR-69 B / DR-65 item 6,
        // pre-authorized, exact): the one importer that may carry a runtime *and*
        // a dev dependency is pinned per section instead — exact name sets, no
        // optionalDependencies — so a dev dependency cannot leak into another
        // package and a runtime dependency cannot be smuggled in as dev.
        const shape = DR69_PACKAGE_IMPORTER_SHAPE[importer];
        if (shape) {
          const sectionNames = (header) => {
            const match = new RegExp(`^ {4}${header}:$((?:\\n {6}[^\\n]*)*)`, 'm').exec(block);
            if (match === null) {
              return null;
            }
            return [...match[1].matchAll(/^ {6}'?([@\w./-]+)'?:$/gm)]
              .map((entry) => entry[1])
              .sort();
          };

          assert.deepStrictEqual(
            sectionNames('dependencies'),
            [...shape.dependencies].sort(),
            `lockfile importer ${importer} dependencies`,
          );
          const expectedDev = [...(shape.devDependencies ?? [])].sort();
          assert.deepStrictEqual(
            sectionNames('devDependencies'),
            expectedDev.length > 0 ? expectedDev : null,
            `lockfile importer ${importer} devDependencies`,
          );
          assert.equal(
            /^ {4}optionalDependencies:/m.test(block),
            false,
            `lockfile importer ${importer} must declare no optionalDependencies`,
          );
          for (const name of [...shape.dependencies, ...(shape.devDependencies ?? [])]) {
            assert.ok(
              allowed.includes(name),
              `lockfile dependency ${name} in ${importer} not allowlisted`,
            );
          }
          continue;
        }

        const declared = [...block.matchAll(/^ {6}'?([@\w./-]+)'?:$/gm)]
          .map((match) => match[1])
          .filter(
            (name) => !['devDependencies', 'dependencies', 'optionalDependencies'].includes(name),
          );
        assert.ok(declared.length > 0, `expected dependencies for importer ${importer}`);
        for (const name of declared) {
          assert.ok(
            allowed.includes(name),
            `lockfile dependency ${name} in ${importer} not allowlisted`,
          );
        }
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
        continue;
      }

      const declared = [...block.matchAll(/^ {6}'?([@\w./-]+)'?:$/gm)]
        .map((match) => match[1])
        .filter(
          (name) => !['devDependencies', 'dependencies', 'optionalDependencies'].includes(name),
        );
      assert.ok(declared.length > 0, `expected dependencies for importer ${importer}`);

      let allowed;
      if (importer === '.') {
        allowed = DR06_ROOT_DEV;
      } else if (importer.startsWith('apps/')) {
        const appName = importer.split('/')[1];
        allowed = DR06_APP_DEPS[appName];
        assert.ok(allowed, `lockfile importer ${importer} is not a contracted app`);
      } else {
        assert.fail(`unexpected lockfile importer: ${importer}`);
      }

      for (const name of declared) {
        assert.ok(
          allowed.includes(name),
          `lockfile dependency ${name} in ${importer} not allowlisted`,
        );
      }
    }

    for (const [dir] of PACKAGES) {
      const allowed = DR14_PACKAGE_DEPS[dir] ?? [];
      if (allowed.length === 0) {
        assert.match(
          importersSection,
          new RegExp(`packages/${dir}: \\{\\}`),
          `lockfile importer packages/${dir} must be empty`,
        );
        continue;
      }

      assert.doesNotMatch(
        importersSection,
        new RegExp(`packages/${dir}: \\{\\}`),
        `lockfile importer packages/${dir} must list its ${allowed.join(', ')} dependency`,
      );
      for (const name of allowed) {
        // Phase 04 F01 (DR-49 §C item 1): workspace links are scoped package
        // names (`@coach/shared`), which pnpm quotes in the lockfile, so the
        // exact membership pin accepts the optional quotes while still
        // requiring the exact allowlisted name at the dependency key position.
        const exactKey = new RegExp(
          `^ {6}'?${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}'?:\\s*$`,
          'm',
        );
        assert.ok(
          exactKey.test(blocks.get(`packages/${dir}`) ?? ''),
          `lockfile importer packages/${dir} must list ${name}`,
        );
      }
    }
  });
});

describe('B-01-01 / DR-20 — every workspace project declares a typecheck script (F01)', () => {
  const appDirs = readdirSync(join(REPO_ROOT, 'apps'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  const workspaceManifests = [
    ...PACKAGES.map(([dir]) => `packages/${dir}/package.json`),
    ...appDirs.map((app) => `apps/${app}/package.json`),
  ];

  it('every manifest under apps/* and packages/* declares scripts.typecheck === "tsc --noEmit"', () => {
    assert.ok(appDirs.length > 0, 'expected apps/* manifests to check');
    for (const manifest of workspaceManifests) {
      const pkg = readJson(join(REPO_ROOT, manifest));
      assert.equal(
        pkg.scripts?.typecheck,
        'tsc --noEmit',
        `${manifest} must declare scripts.typecheck === 'tsc --noEmit' (pnpm -r run typecheck skips it silently otherwise)`,
      );
    }
  });

  it('the typecheck script exists on every manifest as a non-empty string (no other value accepted)', () => {
    for (const manifest of workspaceManifests) {
      const pkg = readJson(join(REPO_ROOT, manifest));
      assert.equal(typeof pkg.scripts?.typecheck, 'string', `${manifest} typecheck type`);
      assert.equal(
        pkg.scripts.typecheck.trim(),
        'tsc --noEmit',
        `${manifest} typecheck body (no flags or wrappers)`,
      );
    }
  });

  it('the root typecheck script stays exactly "pnpm -r run typecheck" (DR-20: no root script change)', () => {
    const root = readJson(join(REPO_ROOT, 'package.json'));
    assert.equal(root.scripts.typecheck, 'pnpm -r run typecheck');
    assert.deepStrictEqual(root.scripts, ROOT_SCRIPTS);
  });
});

describe('security: no secrets in F01 deliverables', () => {
  it('root configs, packages and db README contain no secret-like content', () => {
    const files = [
      'package.json',
      'pnpm-workspace.yaml',
      'tsconfig.base.json',
      'eslint.config.js',
      '.prettierrc.json',
      '.prettierignore',
      '.editorconfig',
      'vitest.config.ts',
      '.gitignore',
      'db/migrations/README.md',
      ...PACKAGES.flatMap(([dir]) => [
        `packages/${dir}/package.json`,
        `packages/${dir}/tsconfig.json`,
        `packages/${dir}/src/index.ts`,
        `packages/${dir}/src/index.test.ts`,
      ]),
    ];

    const secretPattern =
      /(API_KEY|SECRET|PASSWORD|PASSWD|AUTH_TOKEN|BEGIN [A-Z ]*PRIVATE KEY)|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;

    for (const file of files) {
      const text = readText(join(REPO_ROOT, file));
      assert.equal(secretPattern.test(text), false, `${file} looks like it contains a secret`);
    }
  });
});
