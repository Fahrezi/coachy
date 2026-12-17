/**
 * F02 — Source-scan guards for the four F02 modules
 * (REQ-F02-9, AC-F02-10, plus the file layout half of REQ-F02-10).
 *
 * Pure calendar/arithmetic helpers: no clock, no unseeded randomness, no
 * crypto, no console, no network, no storage, no local-time getters, no
 * regex-free date parsing of user text, no `any`, no zod. The barrel re-exports
 * the four modules. Read-only and deterministic.
 *
 * Run: node --test tests/phase-02/f02-*\/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const SHARED_SRC = join(REPO_ROOT, 'packages', 'shared', 'src');

const MODULES = ['units/pace.ts', 'units/duration.ts', 'date/local-date.ts', 'date/week.ts'];

const PARSER_MODULES = ['units/pace.ts', 'units/duration.ts'];

/** Remove block and line comments so prose can never trip a code guard. */
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
}

const sources = MODULES.map((relativePath) => {
  const file = join(SHARED_SRC, relativePath);
  const raw = existsSync(file) ? readFileSync(file, 'utf8') : null;
  return {
    rel: relative(REPO_ROOT, file),
    module: relativePath,
    raw,
    code: raw === null ? '' : stripComments(raw),
  };
});

describe('AC-F02-10 — the four contracted modules exist', () => {
  // B-02-17 / DR-33 B: `it.each` is a Vitest API that `node:test` does not
  // provide, so the previous `it.each(MODULES)(...)` form threw at definition
  // time and these four assertions never ran. Body and message are verbatim;
  // only the registration form changed (loop of `it`).
  for (const relativePath of MODULES) {
    it(`${relativePath} exists`, () => {
      assert.ok(
        existsSync(join(SHARED_SRC, relativePath)),
        `missing module packages/shared/src/${relativePath}`,
      );
    });
  }

  it('units/ holds only the two pace/duration modules plus colocated tests', () => {
    const entries = readdirSync(join(SHARED_SRC, 'units')).sort();
    const modules = entries.filter((entry) => !/\.test\.ts$/.test(entry));
    assert.deepStrictEqual(modules, ['duration.ts', 'pace.ts']);
    assert.ok(entries.includes('pace.test.ts'), 'pace.ts needs a colocated test');
    assert.ok(entries.includes('duration.test.ts'), 'duration.ts needs a colocated test');
  });

  it('date/ holds only the two local-date/week modules plus colocated tests', () => {
    const entries = readdirSync(join(SHARED_SRC, 'date')).sort();
    const modules = entries.filter((entry) => !/\.test\.ts$/.test(entry));
    assert.deepStrictEqual(modules, ['local-date.ts', 'week.ts']);
    assert.ok(entries.includes('local-date.test.ts'), 'local-date.ts needs a colocated test');
    assert.ok(entries.includes('week.test.ts'), 'week.ts needs a colocated test');
  });
});

describe('REQ-F02-9 — no clock, randomness, crypto, console or I/O', () => {
  const forbidden = [
    [/\bDate\.now\b/, 'Date.now'],
    [/\bnew Date\s*\(\s*\)/, 'new Date() with no argument (clock read)'],
    [/\bMath\.random\b/, 'Math.random'],
    [/\bcrypto\b/, 'crypto'],
    [/\bperformance\.now\b/, 'performance.now'],
    [/\bgetRandomValues\b/, 'getRandomValues'],
    [/\brandomUUID\b/, 'randomUUID'],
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
    [/\bBuffer\b/, 'Buffer'],
    [/\brequire\s*\(/, 'require('],
    [/\bimport\s*\(/, 'dynamic import('],
  ];

  it('contains none of the clock/randomness/I-O APIs', () => {
    for (const { rel, code, raw } of sources) {
      assert.notEqual(raw, null, `${rel} is missing`);
      for (const [pattern, label] of forbidden) {
        assert.equal(pattern.test(code), false, `${rel} must not reference ${label}`);
      }
    }
  });

  it('contains none of the local-time Date getters or setters', () => {
    const localTime = [
      /\.getDate\s*\(/,
      /\.getDay\s*\(/,
      /\.getMonth\s*\(/,
      /\.getFullYear\s*\(/,
      /\.getYear\s*\(/,
      /\.getHours\s*\(/,
      /\.getMinutes\s*\(/,
      /\.getSeconds\s*\(/,
      /\.getMilliseconds\s*\(/,
      /\.getTimezoneOffset\s*\(/,
      /\.setDate\s*\(/,
      /\.setMonth\s*\(/,
      /\.setFullYear\s*\(/,
      /\.setHours\s*\(/,
      /\.setMinutes\s*\(/,
      /\.setSeconds\s*\(/,
      /\.setMilliseconds\s*\(/,
      /\.toLocaleDateString\s*\(/,
      /\.toLocaleString\s*\(/,
      /\.toLocaleTimeString\s*\(/,
    ];

    for (const { rel, code, raw } of sources) {
      assert.notEqual(raw, null, `${rel} is missing`);
      for (const pattern of localTime) {
        assert.equal(
          pattern.test(code),
          false,
          `${rel} must not use the host-local Date API ${String(pattern)}`,
        );
      }
    }
  });

  it('never parses user text with Date in the parsePace/parseDuration modules', () => {
    for (const { rel, module, code } of sources) {
      if (!PARSER_MODULES.includes(module)) {
        continue;
      }
      assert.equal(/\bDate\.parse\b/.test(code), false, `${rel} must not use Date.parse`);
      assert.equal(/\bnew Date\b/.test(code), false, `${rel} must not construct a Date`);
    }
  });

  it('imports only relative modules (no zod, no node builtin, no workspace alias)', () => {
    for (const { rel, raw, code } of sources) {
      assert.notEqual(raw, null, `${rel} is missing`);
      const specifiers = [
        ...code.matchAll(/^\s*import\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
        ...code.matchAll(/^\s*export\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
        ...code.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm),
      ].map((match) => match[1]);

      for (const specifier of specifiers) {
        assert.ok(
          specifier.startsWith('./') || specifier.startsWith('../'),
          `${rel}: import "${specifier}" must be a relative module`,
        );
      }
      assert.equal(/from\s+['"]zod/.test(raw), false, `${rel} must not import zod`);
      assert.equal(/from\s+['"]@coach\//.test(raw), false, `${rel}: cross-package import`);
      assert.equal(/from\s+['"]node:/.test(raw), false, `${rel}: node builtin import`);
    }
  });

  it('contains no HTML/templating sink and no explicit any or passthrough', () => {
    const forbidden = [
      [/<[a-zA-Z/]/, 'HTML tag'],
      [
        /\binnerHTML\b|\bouterHTML\b|\binsertAdjacentHTML\b|\bdangerouslySetInnerHTML\b/,
        'HTML sink',
      ],
      [/(?::\s*any\b|\bas\s+any\b|<any>|any\[\])/, 'explicit any'],
      [/\.passthrough\s*\(/, '.passthrough()'],
      [/\bzod\b/, 'zod reference'],
      [/\bPACKAGE_NAME\b/, 'PACKAGE_NAME placeholder'],
    ];
    for (const { rel, code, raw } of sources) {
      assert.notEqual(raw, null, `${rel} is missing`);
      for (const [pattern, label] of forbidden) {
        assert.equal(pattern.test(code), false, `${rel} must not contain ${label}`);
      }
    }
  });
});

describe('REQ-F02-10 — barrel re-exports the F02 modules', () => {
  const source = readFileSync(join(SHARED_SRC, 'index.ts'), 'utf8');

  it('re-exports units/pace, units/duration, date/local-date and date/week', () => {
    for (const module of ['units/pace', 'units/duration', 'date/local-date', 'date/week']) {
      assert.match(
        source,
        new RegExp(`export\\s+\\*\\s+from\\s+['"]\\./${module}(?:\\.js)?['"]`),
        `index.ts must re-export ./${module}`,
      );
    }
  });

  it('stays a pure relative barrel with no imports or logic', () => {
    const lines = source
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !line.startsWith('//'));
    for (const line of lines) {
      assert.match(
        line,
        /^export\s+(?:\*(?:\s+as\s+\w+)?|\{[^}]*\})\s+from\s+['"]\.\/[\w./-]+['"];?$/,
        `index.ts must only re-export relative modules, found: ${line}`,
      );
    }
    assert.equal(/^\s*import\s/m.test(source), false, 'the barrel must not import anything');
  });
});

describe('colocated F02 tests hygiene', () => {
  const testFiles = [
    join(SHARED_SRC, 'units', 'pace.test.ts'),
    join(SHARED_SRC, 'units', 'duration.test.ts'),
    join(SHARED_SRC, 'units', 'barrel.test.ts'),
    join(SHARED_SRC, 'date', 'local-date.test.ts'),
    join(SHARED_SRC, 'date', 'week.test.ts'),
  ];

  it('no colocated F02 test is skipped, focused or marked todo', () => {
    for (const file of testFiles) {
      if (!existsSync(file)) {
        continue;
      }
      const testSource = readFileSync(file, 'utf8');
      assert.equal(
        /\b(?:it|test|describe)\.(?:skip|only|todo)\b/.test(testSource),
        false,
        `${relative(REPO_ROOT, file)} contains a skipped/focused/todo test`,
      );
    }
  });
});
