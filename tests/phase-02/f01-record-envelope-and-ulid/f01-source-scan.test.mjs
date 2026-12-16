/**
 * F01 — Source-scan guards for `packages/shared/src/**`
 * (REQ-F01-10, REQ-F01-11, AC-F01-4, AC-F01-11, DR-23).
 *
 * Pure-package invariants: no clock, no unseeded randomness, no crypto, no
 * console, no network, no storage, no `any`, no `.passthrough()`, no
 * `zod/mini`; imports are `zod` or relative modules only; the barrel is
 * re-exports of relative modules only; `PACKAGE_NAME` and `recordBaseFields`
 * are absent; no skipped/focused colocated tests.
 *
 * Read-only, deterministic. Run: node --test tests/phase-02/f01-*\/*.test.mjs
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const SHARED_SRC = join(REPO_ROOT, 'packages', 'shared', 'src');

function walk(dir) {
  return readdirSync(dir)
    .sort()
    .flatMap((entry) => {
      const full = join(dir, entry);
      return statSync(full).isDirectory() ? walk(full) : [full];
    });
}

/** Remove block and line comments so prose can never trip a code guard. */
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
}

const allFiles = walk(SHARED_SRC);
const nonTestFiles = allFiles.filter((file) => !/\.test\.ts$/.test(file));
const testFiles = allFiles.filter((file) => /\.test\.ts$/.test(file));

const sources = nonTestFiles.map((file) => ({
  file,
  rel: relative(REPO_ROOT, file),
  raw: readFileSync(file, 'utf8'),
  code: stripComments(readFileSync(file, 'utf8')),
}));

describe('REQ-F01-11 — packages/shared/src file types', () => {
  it('contains only .ts files (no .js/.tsx/.json in src)', () => {
    for (const file of allFiles) {
      assert.match(file, /\.ts$/, `${relative(REPO_ROOT, file)} is not a TypeScript file`);
    }
  });

  it('has at least the five F01 modules and their colocated tests', () => {
    const rels = nonTestFiles.map((file) => relative(SHARED_SRC, file)).sort();
    for (const expected of ['index.ts', 'primitives.ts', 'records.ts', 'text.ts', 'ulid.ts']) {
      assert.ok(rels.includes(expected), `missing module ${expected}`);
    }
    assert.ok(testFiles.length >= 5, 'expected colocated *.test.ts files');
  });
});

describe('AC-F01-4 — no clock, randomness or crypto in non-test sources', () => {
  const forbidden = [
    [/\bDate\.now\b/, 'Date.now'],
    [/\bnew Date\s*\(\s*\)/, 'new Date() with no argument (clock read)'],
    [/\bMath\.random\b/, 'Math.random'],
    [/\bcrypto\b/, 'crypto'],
    [/\bperformance\.now\b/, 'performance.now'],
    [/\bgetRandomValues\b/, 'getRandomValues'],
    [/\brandomUUID\b/, 'randomUUID'],
  ];

  it('contains none of the clock/randomness/crypto APIs', () => {
    for (const { rel, code } of sources) {
      for (const [pattern, label] of forbidden) {
        assert.equal(
          pattern.test(code),
          false,
          `${rel} must not reference ${label} (only injected parameters are allowed)`,
        );
      }
    }
  });
});

describe('AC-F01-11 — purity, security and typing guards', () => {
  const forbidden = [
    [/\bconsole\s*\./, 'console.*'],
    [/\bfetch\s*\(/, 'fetch('],
    [/\bXMLHttpRequest\b/, 'XMLHttpRequest'],
    [/\bWebSocket\b/, 'WebSocket'],
    [/\bsendBeacon\b/, 'sendBeacon'],
    [/\blocalStorage\b/, 'localStorage'],
    [/\bsessionStorage\b/, 'sessionStorage'],
    [/\bindexedDB\b/, 'indexedDB'],
    [/\bdocument\.cookie\b/, 'document.cookie'],
    [/\bnavigator\b/, 'navigator'],
    [/\bprocess\b/, 'process'],
    [/\.passthrough\s*\(/, '.passthrough()'],
    [/zod\/mini/, 'zod/mini'],
    [/(?::\s*any\b|\bas\s+any\b|<any>|any\[\])/, 'explicit any'],
    [/\brequire\s*\(/, 'require('],
    [/\bimport\s*\(/, 'dynamic import('],
    [/\bPACKAGE_NAME\b/, 'PACKAGE_NAME (retired placeholder symbol)'],
    [/\brecordBaseFields\b/, 'recordBaseFields (DR-23: not part of F01)'],
    [/\bcreateRequire\b/, 'createRequire'],
    [/\bReadableStream\b|\bBuffer\b/, 'runtime-specific stream/Buffer global'],
  ];

  it('non-test sources contain none of the forbidden APIs or symbols', () => {
    for (const { rel, code } of sources) {
      for (const [pattern, label] of forbidden) {
        assert.equal(pattern.test(code), false, `${rel} must not contain ${label}`);
      }
    }
  });

  it('every import/export specifier is zod or a relative module', () => {
    for (const { rel, code } of sources) {
      const specifiers = [
        ...code.matchAll(/^\s*import\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
        ...code.matchAll(/^\s*export\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
        ...code.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm),
      ].map((match) => match[1]);

      for (const specifier of specifiers) {
        const allowed =
          specifier === 'zod' || specifier.startsWith('./') || specifier.startsWith('../');
        assert.ok(allowed, `${rel}: import "${specifier}" is neither zod nor a relative module`);
      }
    }
  });

  it('no module imports a workspace alias (@coach/*) or a node: builtin', () => {
    for (const { rel, raw } of sources) {
      assert.equal(/from\s+['"]@coach\//.test(raw), false, `${rel}: cross-package import`);
      assert.equal(/from\s+['"]node:/.test(raw), false, `${rel}: node builtin import`);
    }
  });
});

describe('AC-F01-10 — src/index.ts is a pure relative barrel', () => {
  const indexPath = join(SHARED_SRC, 'index.ts');
  const source = readFileSync(indexPath, 'utf8');

  it('contains only re-export statements of relative modules', () => {
    const meaningful = source
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !line.startsWith('//'));
    assert.ok(meaningful.length > 0, 'index.ts must re-export the F01 modules');

    for (const line of meaningful) {
      assert.match(
        line,
        /^export\s+(?:\*(?:\s+as\s+\w+)?|\{[^}]*\})\s+from\s+['"]\.\/[\w./-]+['"];?$/,
        `index.ts must only re-export relative modules, found: ${line}`,
      );
    }
  });

  it('does not export PACKAGE_NAME and has no imports or logic', () => {
    assert.equal(/PACKAGE_NAME/.test(source), false, 'PACKAGE_NAME must be retired');
    assert.equal(/^\s*import\s/m.test(source), false, 'the barrel must not import anything');
    assert.equal(/\b(?:const|let|var|function|class)\b/.test(stripComments(source)), false);
  });

  it('re-exports every F01 module', () => {
    for (const module of ['primitives', 'records', 'text', 'ulid']) {
      assert.match(source, new RegExp(`from ['"]\\./${module}(?:\\.js)?['"]`));
    }
  });
});

describe('colocated tests hygiene', () => {
  it('no colocated test is skipped, focused or marked todo', () => {
    for (const file of testFiles) {
      const source = readFileSync(file, 'utf8');
      assert.equal(
        /\b(?:it|test|describe)\.(?:skip|only|todo)\b/.test(source),
        false,
        `${relative(REPO_ROOT, file)} contains a skipped/focused/todo test`,
      );
    }
  });
});
