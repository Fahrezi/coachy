/**
 * F01 — DR-22 guards: the generated Vite cache is ignored by git, ESLint and
 * Prettier, with scoped ignores only (REQ-F01-12, AC-F01-15..AC-F01-18).
 *
 * Three parts:
 *   1. one-added-line diff of `.gitignore`, `eslint.config.js` and
 *      `.prettierignore` against their Phase 01 baseline, plus an unchanged
 *      11-script root inventory;
 *   2. probe-based scope proof in a throwaway copy under the OS temp dir (never
 *      inside the repository): a lint/format violation inside a `.vite/`
 *      directory is ignored by both tools, while the identical violation under
 *      `packages/shared/src/` (and dotfiles / `.min.js` names) is still reported;
 *   3. environment check: working-tree-aware. When `apps/web/.vite/` exists
 *      (working tree) it is still present, untouched and untracked; when it is
 *      absent (a clean clone can never contain the untracked, git-ignored
 *      cache) the guard asserts instead that no cache file is tracked. In both
 *      states the cache path is ignored by `.gitignore` (probed with a
 *      path-existence-independent form), while the nine Phase 01 ignore
 *      patterns still match.
 *
 * Read-only with respect to the repository; the probe copy lives in
 * `os.tmpdir()` and is removed afterwards.
 *
 * Run: node --test tests/phase-02/f01-*\/*.test.mjs
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { after, before, describe, it } from 'node:test';

import { ESLint } from 'eslint';
import * as prettier from 'prettier';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const PRETTIER_BIN = join(REPO_ROOT, 'node_modules', 'prettier', 'bin', 'prettier.cjs');

function readText(path) {
  return readFileSync(path, 'utf8');
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { encoding: 'utf8', timeout: 120_000, ...options });
  return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` };
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

// ---------------------------------------------------------------------------
// Phase 01 baselines (byte-exact, from the last Phase 01 commit)
// ---------------------------------------------------------------------------

const GITIGNORE_BASELINE = `node_modules/
dist/
coverage/
.wrangler/
.env
.env.*
.dev.vars
*.local
.DS_Store
`;

const PRETTIERIGNORE_BASELINE = `docs/
memory-bank/
.commandcode/
.openidea/
*.md
pnpm-lock.yaml
dist/
.wrangler/
coverage/
`;

const ESLINT_CONFIG_BASELINE = `import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/.wrangler/**',
      '**/coverage/**',
      '**/node_modules/**',
      'docs/**',
      'memory-bank/**',
      '.commandcode/**',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
);
`;

const ROOT_SCRIPTS = {
  dev: 'pnpm -r --parallel --if-present run dev',
  'dev:web': 'pnpm --filter @coach/web dev',
  'dev:api': 'pnpm --filter @coach/api dev',
  build: 'pnpm -r --if-present run build',
  test: 'vitest run',
  lint: 'eslint .',
  typecheck: 'pnpm -r run typecheck',
  'format:check': 'prettier --check .',
  'deploy:api': 'pnpm --filter @coach/api deploy',
  'deploy:web': 'pnpm --filter @coach/web deploy',
  'test:e2e': 'node scripts/test-e2e-placeholder.mjs',
};

/**
 * Assert `current` is `baseline` with exactly one line added (nothing deleted,
 * reordered or edited). Returns the inserted line for the caller to pin.
 */
function assertSingleAddedLine(current, baseline, label) {
  const currentLines = current.split('\n');
  const baselineLines = baseline.split('\n');

  assert.equal(
    currentLines.length,
    baselineLines.length + 1,
    `${label}: expected exactly one added line (baseline ${baselineLines.length} lines, current ${currentLines.length})`,
  );

  const matches = [];
  for (let index = 0; index < currentLines.length; index += 1) {
    const without = currentLines.filter((_, position) => position !== index);
    const identical =
      without.length === baselineLines.length &&
      without.every((line, position) => line === baselineLines[position]);
    if (identical) matches.push(index);
  }

  assert.equal(
    matches.length,
    1,
    `${label}: the single change must be one inserted line with every other line byte-identical`,
  );
  return currentLines[matches[0]];
}

describe('AC-F01-15 — one-added-line config diff against Phase 01', () => {
  it('.gitignore adds exactly `.vite/` and keeps the nine Phase 01 entries', () => {
    const current = readText(join(REPO_ROOT, '.gitignore'));
    const added = assertSingleAddedLine(current, GITIGNORE_BASELINE, '.gitignore');

    assert.equal(added, '.vite/', '.gitignore must add the unprefixed `.vite/` line');
    const entries = current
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
      '.vite/',
    ]) {
      assert.ok(entries.includes(required), `.gitignore must include ${required}`);
    }
  });

  it('.prettierignore adds exactly `.vite/` and keeps every Phase 01 entry', () => {
    const current = readText(join(REPO_ROOT, '.prettierignore'));
    const added = assertSingleAddedLine(current, PRETTIERIGNORE_BASELINE, '.prettierignore');

    assert.equal(added, '.vite/', '.prettierignore must add `.vite/`');
    const entries = current
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
    for (const required of [
      'docs/',
      'memory-bank/',
      '.commandcode/',
      '.openidea/',
      '*.md',
      'pnpm-lock.yaml',
      'dist/',
      '.wrangler/',
      'coverage/',
      '.vite/',
    ]) {
      assert.ok(entries.includes(required), `.prettierignore must include ${required}`);
    }
  });

  it("eslint.config.js adds exactly `'**/.vite/**'` to ignores and keeps the rule set", () => {
    const current = readText(join(REPO_ROOT, 'eslint.config.js'));
    const added = assertSingleAddedLine(current, ESLINT_CONFIG_BASELINE, 'eslint.config.js');

    assert.equal(
      added.trim(),
      "'**/.vite/**',",
      'eslint.config.js must add the .vite ignore entry',
    );
    assert.match(current, /'@typescript-eslint\/no-explicit-any':\s*'error'/);
    assert.match(current, /js\.configs\.recommended/);
    assert.match(current, /tseslint\.configs\.recommended/);
    assert.equal(
      /ignores/.test(current) && current.includes("'**/.vite/**'"),
      true,
      'the new entry must live in the flat-config ignores array',
    );
  });

  it('the 11 root scripts are unchanged (lint / format:check / typecheck bodies pinned)', () => {
    const root = JSON.parse(readText(join(REPO_ROOT, 'package.json')));
    assert.deepStrictEqual(root.scripts, ROOT_SCRIPTS);
    assert.equal(root.dependencies, undefined);
  });
});

// ---------------------------------------------------------------------------
// AC-F01-17 — scoped ignores proven by probes in a throwaway copy
// ---------------------------------------------------------------------------

const UNFORMATTED_LINT_VIOLATION = 'var unused_probe = "double" ;\ndebugger;\n';
const TEMP_FILES = [
  'package.json',
  'eslint.config.js',
  '.prettierignore',
  '.prettierrc.json',
  'tsconfig.base.json',
  '.gitignore',
  '.editorconfig',
];

describe('AC-F01-17 — .vite probes ignored, source probes still checked', () => {
  let tmp;
  let eslint;

  before(() => {
    tmp = mkdtempSync(join(tmpdir(), 'f01-vite-ignore-'));
    for (const file of TEMP_FILES) {
      cpSync(join(REPO_ROOT, file), join(tmp, file));
    }
    symlinkSync(join(REPO_ROOT, 'node_modules'), join(tmp, 'node_modules'), 'dir');
    for (const dir of [
      'apps/web/.vite/deps',
      'apps/web/src',
      'packages/shared/src',
      'packages/shared/.vite',
      '.vite',
    ]) {
      mkdirSync(join(tmp, dir), { recursive: true });
    }
    eslint = new ESLint({ cwd: tmp });
  });

  after(() => {
    rmSync(tmp, { recursive: true, force: true });
  });

  it('eslint ignores a file inside .vite and still reports the identical violation in source', async () => {
    const viteProbe = 'apps/web/.vite/deps/probe.js';
    const nestedViteProbe = 'packages/shared/.vite/probe.js';
    const sourceProbe = 'packages/shared/src/probe.js';
    writeFileSync(join(tmp, viteProbe), UNFORMATTED_LINT_VIOLATION);
    writeFileSync(join(tmp, nestedViteProbe), UNFORMATTED_LINT_VIOLATION);
    writeFileSync(join(tmp, sourceProbe), UNFORMATTED_LINT_VIOLATION);

    assert.equal(await eslint.isPathIgnored(viteProbe), true, `${viteProbe} must be ignored`);
    assert.equal(
      await eslint.isPathIgnored(nestedViteProbe),
      true,
      `${nestedViteProbe} must be ignored`,
    );
    assert.equal(await eslint.isPathIgnored(sourceProbe), false, `${sourceProbe} must be linted`);

    const ignoredResults = await eslint.lintFiles([viteProbe]);
    assert.equal(
      ignoredResults.reduce((total, result) => total + result.errorCount, 0),
      0,
      'an ignored .vite probe must produce no lint errors',
    );

    const sourceResults = await eslint.lintFiles([sourceProbe]);
    assert.equal(sourceResults.length, 1);
    assert.ok(
      sourceResults[0].errorCount > 0,
      'the same violation under packages/shared/src must be reported',
    );
    const ruleIds = sourceResults[0].messages.map((message) => message.ruleId);
    assert.ok(
      ruleIds.includes('no-unused-vars') || ruleIds.includes('no-debugger'),
      `expected js recommended rules to fire, got ${JSON.stringify(ruleIds)}`,
    );
  });

  it('eslint still reports no-explicit-any in a TypeScript source file under packages/shared/src', async () => {
    const tsProbe = 'packages/shared/src/probe-types.ts';
    writeFileSync(join(tmp, tsProbe), 'export const bad: any = 1;\n');

    const [result] = await eslint.lintFiles([tsProbe]);
    assert.ok(result, 'expected a lint result for the TypeScript probe');
    assert.ok(result.errorCount > 0, 'explicit any must still be an error');
    assert.ok(
      result.messages.some((message) => message.ruleId === '@typescript-eslint/no-explicit-any'),
      JSON.stringify(result.messages),
    );
  });

  it('eslint does not widen the ignore to dotfiles or generated-looking source names', async () => {
    for (const probe of [
      'packages/shared/src/.hidden-probe.js',
      'packages/shared/src/probe.min.js',
    ]) {
      writeFileSync(join(tmp, probe), UNFORMATTED_LINT_VIOLATION);
      assert.equal(await eslint.isPathIgnored(probe), false, `${probe} must not be ignored`);
      const [result] = await eslint.lintFiles([probe]);
      assert.ok(result.errorCount > 0, `${probe} must still be reported`);
    }
  });

  it('prettier ignores files inside .vite and does not ignore source files', async () => {
    const ignorePath = join(tmp, '.prettierignore');
    const viteProbe = 'apps/web/.vite/deps/probe.js';
    const rootViteProbe = '.vite/probe.js';
    const sourceProbe = 'packages/shared/src/probe.js';
    const tsProbe = 'packages/shared/src/probe-types.ts';
    writeFileSync(join(tmp, viteProbe), UNFORMATTED_LINT_VIOLATION);
    writeFileSync(join(tmp, rootViteProbe), UNFORMATTED_LINT_VIOLATION);
    writeFileSync(join(tmp, sourceProbe), UNFORMATTED_LINT_VIOLATION);
    writeFileSync(join(tmp, tsProbe), 'export const bad: any = 1;\n');

    const info = (relPath) =>
      prettier.getFileInfo(join(tmp, relPath), { ignorePath, withNodeModules: false });

    assert.equal((await info(viteProbe)).ignored, true, `${viteProbe} must be prettier-ignored`);
    assert.equal(
      (await info(rootViteProbe)).ignored,
      true,
      'the unprefixed `.vite/` entry must also cover a root-level cache',
    );

    const sourceInfo = await info(sourceProbe);
    assert.equal(sourceInfo.ignored, false, `${sourceProbe} must not be prettier-ignored`);
    assert.equal(sourceInfo.inferredParser, 'babel');

    const tsInfo = await info(tsProbe);
    assert.equal(tsInfo.ignored, false, `${tsProbe} must not be prettier-ignored`);
    assert.equal(tsInfo.inferredParser, 'typescript');

    // The probe content really is unformatted, so the ignore is what silences it.
    assert.equal(
      await prettier.check(UNFORMATTED_LINT_VIOLATION, { filepath: join(tmp, sourceProbe) }),
      false,
      'probe content must be unformatted for this guard to mean anything',
    );
  });

  it('prettier does not widen the ignore to dotfiles or .min.js source names', async () => {
    const ignorePath = join(tmp, '.prettierignore');
    for (const probe of [
      'packages/shared/src/.hidden-probe.js',
      'packages/shared/src/probe.min.js',
    ]) {
      writeFileSync(join(tmp, probe), UNFORMATTED_LINT_VIOLATION);
      const fileInfo = await prettier.getFileInfo(join(tmp, probe), {
        ignorePath,
        withNodeModules: false,
      });
      assert.equal(fileInfo.ignored, false, `${probe} must not be prettier-ignored`);
    }
  });

  it('prettier --check passes with only .vite violations and fails when a source violation exists', () => {
    const cleanDirs = [
      'packages/shared/src/probe.js',
      'packages/shared/src/probe-types.ts',
      'packages/shared/src/.hidden-probe.js',
      'packages/shared/src/probe.min.js',
      'packages/shared/.vite/probe.js',
    ];
    for (const probe of cleanDirs) rmSync(join(tmp, probe), { force: true });

    // Only the .vite probes (and `.vite/probe.js`) remain unformatted.
    const ignoredOnly = run(process.execPath, [PRETTIER_BIN, '--check', '.'], { cwd: tmp });
    assert.equal(
      ignoredOnly.status,
      0,
      `prettier --check must pass when only .vite files are unformatted:\n${ignoredOnly.output}`,
    );
    assert.equal(/\.vite/.test(ignoredOnly.output), false, ignoredOnly.output);

    // Add the same violation under packages/shared/src: now it must fail and name it.
    writeFileSync(join(tmp, 'packages/shared/src/probe.js'), UNFORMATTED_LINT_VIOLATION);
    const withSource = run(process.execPath, [PRETTIER_BIN, '--check', '.'], { cwd: tmp });
    assert.notEqual(withSource.status, 0, 'prettier --check must fail on unformatted source');
    assert.match(withSource.output, /packages\/shared\/src\/probe\.js/);
    assert.equal(/apps\/web\/\.vite/.test(withSource.output), false, withSource.output);
  });
});

// ---------------------------------------------------------------------------
// AC-F01-18 — the cache is still present and git-ignored
// ---------------------------------------------------------------------------

describe('AC-F01-18 — apps/web/.vite present, untracked and ignored', () => {
  const cacheDir = join(REPO_ROOT, 'apps', 'web', '.vite');
  // The cache is an untracked, git-ignored local directory: it exists in the
  // working tree but can never exist in a fresh clone. The presence assertions
  // run only when it is present; the clean-clone branch asserts the real
  // invariant that no cache file is tracked. The branch taken is visible in the
  // test name and the diagnostic line.
  const cachePresent = existsSync(cacheDir);

  it(
    cachePresent
      ? 'the cache directory is still present and non-empty (working-tree branch: apps/web/.vite present, not deleted by any agent)'
      : 'the cache directory is absent in a clean clone (clean-clone branch: git ls-files apps/web/.vite is empty)',
    (t) => {
      t.diagnostic(
        `AC-F01-18 cache branch: ${cachePresent ? 'present (working tree)' : 'absent (clean clone)'}`,
      );

      if (cachePresent) {
        assert.equal(existsSync(cacheDir), true, 'apps/web/.vite must not be deleted');
        assert.equal(statSync(cacheDir).isDirectory(), true);

        const files = walk(cacheDir).map((file) => file.slice(cacheDir.length + 1));
        assert.ok(files.length > 0, 'the cache must still hold its generated files');
        assert.ok(
          files.includes(join('deps', '_metadata.json')),
          'deps/_metadata.json must be intact',
        );
        assert.ok(
          files.some((file) => file.endsWith('.js')),
          'the generated dependency bundles must still be present',
        );
      } else {
        assert.equal(
          existsSync(cacheDir),
          false,
          'clean-clone branch: apps/web/.vite is absent (an untracked, git-ignored cache cannot exist in a clone)',
        );
        const tracked = run('git', ['ls-files', 'apps/web/.vite'], { cwd: REPO_ROOT });
        assert.equal(
          tracked.output.trim(),
          '',
          `clean-clone branch: no cache file may be tracked when apps/web/.vite is absent: ${tracked.output}`,
        );
      }
    },
  );

  it('the cache is not tracked by git and does not appear in git status', () => {
    const tracked = run('git', ['ls-files', 'apps/web/.vite'], { cwd: REPO_ROOT });
    assert.equal(tracked.output.trim(), '', `no cache file may be tracked: ${tracked.output}`);

    const status = run('git', ['status', '--porcelain'], { cwd: REPO_ROOT });
    assert.equal(status.status, 0, status.output);
    assert.equal(
      /\.vite/.test(status.output),
      false,
      `git status must not list the cache:\n${status.output}`,
    );
  });

  it('git check-ignore matches apps/web/.vite/ through the `.vite/` .gitignore line', () => {
    // Trailing-slash directory form keeps the directory probe
    // path-existence-independent: a bare `apps/web/.vite` is treated as a file
    // and a directory-only pattern does not match it in a clean clone, while
    // `apps/web/.vite/` matches in both a clone and the working tree. The
    // nested-child and root-level `.vite/` probes stay covered.
    for (const probe of ['apps/web/.vite/', 'apps/web/.vite/deps/zod.js', '.vite/x']) {
      const result = run('git', ['check-ignore', '-v', probe], { cwd: REPO_ROOT });
      assert.equal(result.status, 0, `git must ignore ${probe}: ${result.output}`);
      assert.match(result.output, /^\.gitignore:\d+:\.vite\//m, result.output);
    }
  });

  it('the nine Phase 01 gitignore patterns still match, and source does not', () => {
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

    const source = run('git', ['check-ignore', '-q', 'packages/shared/src/index.ts'], {
      cwd: REPO_ROOT,
    });
    assert.notEqual(source.status, 0, 'package source must not be git-ignored');

    const openidea = run('git', ['check-ignore', '-q', '.openidea'], { cwd: REPO_ROOT });
    assert.notEqual(openidea.status, 0, '.openidea must stay out of .gitignore (DR-22)');
  });
});
