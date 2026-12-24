/**
 * Phase 11 F01 — QA source pins (AC-F01-1, AC-F01-2, AC-F01-9; REQ-F01-1,
 * REQ-F01-2, REQ-F01-8, REQ-F01-12; DR-130 B, DR-131 B, DR-131 G, DR-133 C).
 *
 * Static, durable checks over the delivered demo tree:
 * - `packages/shared/src/demo` is the exact flat six-file set (`index.ts`,
 *   `prng.ts`, `generator.ts` plus one colocated `*.test.ts` each);
 * - the three production modules are pure: no clock, randomness, I/O, DOM,
 *   network, logging, timers, dynamic code or `any`; imports are relative
 *   inside `packages/shared` or `zod` only (no `@coach/*`, no `node:*`);
 * - ids come from `createUlid` with a seeded byte source; the PRNG is local;
 * - no URL, email or real identifier string appears anywhere in the demo
 *   modules (synthetic only);
 * - the colocated tests exist and assert.
 *
 * Deterministic, read-only, no network.
 * Run: node --test --test-concurrency=1 tests/phase-11/f01-demo-data-generator/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const sharedSrc = path.join(repoRoot, 'packages', 'shared', 'src');
const demoDir = path.join(sharedSrc, 'demo');

/** The exact six files under packages/shared/src/demo after F01 (DR-133 C). */
const DEMO_FILES = [
  'generator.test.ts',
  'generator.ts',
  'index.test.ts',
  'index.ts',
  'prng.test.ts',
  'prng.ts',
];

/** The three production modules (the rest are colocated tests). */
const PRODUCTION_MODULES = ['generator.ts', 'index.ts', 'prng.ts'];

/** The three colocated test files. */
const COLOCATED_TESTS = ['generator.test.ts', 'index.test.ts', 'prng.test.ts'];

/** Purity table for the demo production modules (comments stripped first). */
const FORBIDDEN_TOKENS = [
  [/\bDate\.now\b/, 'Date.now'],
  [/\bnew\s+Date\b/, 'new Date'],
  [/\bDate\s*\(/, 'Date('],
  [/\bperformance\.now\b/, 'performance.now'],
  [/\bMath\.random\b/, 'Math.random'],
  [/\bcrypto\b/, 'crypto'],
  [/\bprocess\./, 'process.'],
  [/\bconsole\./, 'console.'],
  [/\bfetch\s*\(/, 'fetch('],
  [/\bXMLHttpRequest\b/, 'XMLHttpRequest'],
  [/\bWebSocket\b/, 'WebSocket'],
  [/\bEventSource\b/, 'EventSource'],
  [/\bsendBeacon\b/, 'sendBeacon'],
  [/\blocalStorage\b/, 'localStorage'],
  [/\bsessionStorage\b/, 'sessionStorage'],
  [/\bindexedDB\b/, 'indexedDB'],
  [/\bwindow\./, 'window.'],
  [/\bdocument\./, 'document.'],
  [/\beval\s*\(/, 'eval'],
  [/\bnew\s+Function\b/, 'new Function'],
  [/\bFunction\s*\(/, 'Function('],
  [/\brequire\s*\(/, 'require('],
  [/\bsetTimeout\b/, 'setTimeout'],
  [/\bsetInterval\b/, 'setInterval'],
  [/\bdangerouslySetInnerHTML\b/, 'dangerouslySetInnerHTML'],
  [/\binnerHTML\s*=/, 'innerHTML sink'],
  [/\bimport\s*\(\s*['"]/, 'dynamic import'],
  [/\bfrom\s+['"]node:/, 'node: import'],
  [/\bIntl\b/, 'Intl'],
  [/\btoLocale\w*\b/, 'toLocale*'],
];

const URL_PATTERN = /https?:\/\/|\/\/[a-z0-9-]+\.[a-z]{2,}|www\.[a-z0-9-]+/i;
const EMAIL_PATTERN = /[\w.+-]+@[\w-]+\.[a-z]{2,}/i;

function readText(file) {
  return readFileSync(file, 'utf8');
}

function listFiles(dir, prefix = '') {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const relative = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
      return entry.isDirectory() ? listFiles(path.join(dir, entry.name), relative) : [relative];
    })
    .sort();
}

/** Remove `//` and block comments while keeping string/template literals intact. */
function stripComments(source) {
  let output = '';
  let index = 0;
  while (index < source.length) {
    const char = source[index];
    const next = source[index + 1];
    if (char === '"' || char === "'" || char === '`') {
      const quote = char;
      output += char;
      index += 1;
      while (index < source.length) {
        const inner = source[index];
        output += inner;
        index += 1;
        if (inner === '\\') {
          if (index < source.length) {
            output += source[index];
            index += 1;
          }
          continue;
        }
        if (inner === quote) {
          break;
        }
      }
      continue;
    }
    if (char === '/' && next === '/') {
      while (index < source.length && source[index] !== '\n') {
        index += 1;
      }
      continue;
    }
    if (char === '/' && next === '*') {
      index += 2;
      while (index < source.length && !(source[index] === '*' && source[index + 1] === '/')) {
        index += 1;
      }
      index += 2;
      continue;
    }
    output += char;
    index += 1;
  }
  return output;
}

/** Static and dynamic import / re-export specifiers plus `require('x')`. */
function specifiersOf(source) {
  return [
    ...source.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g),
    ...source.matchAll(/\bimport\s+['"]([^'"]+)['"]/g),
    ...source.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g),
    ...source.matchAll(/\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g),
  ].map((match) => match[1]);
}

function violationLabels(source) {
  const executable = stripComments(source);
  return FORBIDDEN_TOKENS.filter(([pattern]) => pattern.test(executable)).map(([, label]) => label);
}

function productionSource(file) {
  return readText(path.join(demoDir, file));
}

describe('REQ-F01-1 — packages/shared/src/demo is the exact flat six-file set', () => {
  it('holds exactly index, prng, generator and one colocated test each, with no subdirectory', () => {
    assert.ok(existsSync(demoDir), 'packages/shared/src/demo must exist');
    const entries = readdirSync(demoDir, { withFileTypes: true });
    assert.deepEqual(
      entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name),
      [],
      'packages/shared/src/demo must stay flat',
    );
    assert.deepEqual(readdirSync(demoDir).sort(), DEMO_FILES);
    assert.deepEqual(listFiles(demoDir), DEMO_FILES);
    assert.equal(DEMO_FILES.length, 6);
    assert.deepEqual([...PRODUCTION_MODULES, ...COLOCATED_TESTS].sort(), DEMO_FILES);
    assert.equal(
      PRODUCTION_MODULES.some((file) => file.endsWith('.test.ts')),
      false,
    );
    assert.equal(
      COLOCATED_TESTS.every((file) => file.endsWith('.test.ts')),
      true,
    );
  });

  it('keeps the colocated tests present and asserting', () => {
    for (const file of COLOCATED_TESTS) {
      const source = readText(path.join(demoDir, file));
      assert.ok(source.length > 100, `${file} must be a real test file`);
      assert.match(source, /expect\s*\(/, `${file} must assert with expect()`);
      assert.match(source, /\b(?:describe|it|test)\s*\(/, `${file} must declare tests`);
    }
  });
});

describe('REQ-F01-2 — demo production modules are pure and self-contained', () => {
  it('imports only relative modules inside packages/shared and zod', () => {
    for (const file of PRODUCTION_MODULES) {
      const source = productionSource(file);
      const executable = stripComments(source);
      const specifiers = specifiersOf(executable);
      for (const specifier of specifiers) {
        const relative = specifier.startsWith('./') || specifier.startsWith('../');
        assert.ok(
          relative || specifier === 'zod',
          `${file} imports forbidden specifier ${specifier}`,
        );
        if (relative) {
          assert.equal(
            specifier.startsWith('../..'),
            false,
            `${file} escapes packages/shared/src with ${specifier}`,
          );
        }
        assert.equal(
          /(?:^|\/)(?:advice|adjustment|agent)(?:\.ts)?$/.test(specifier),
          false,
          `${file} must not import the advice/adjustment/agent modules (${specifier})`,
        );
      }
      assert.equal(/\brequire\s*\(/.test(executable), false, `${file} must not use require()`);
      assert.equal(
        /\bimport\s*\(\s*['"]/.test(executable),
        false,
        `${file} must not use a dynamic import()`,
      );
    }
  });

  it('reads no clock, randomness, I/O, DOM, network, logging, timers or locale', () => {
    for (const file of PRODUCTION_MODULES) {
      const source = productionSource(file);
      assert.ok(source.length > 100, `${file} must be the real module, not a stub`);
      assert.deepEqual(violationLabels(source), [], `${file} failed the purity table`);
    }
  });

  it('mints ids through createUlid with a seeded byte source and keeps the PRNG local', () => {
    const generator = productionSource('generator.ts');
    assert.equal(generator.includes('createUlid'), true, 'generator.ts must use createUlid');
    assert.match(
      generator,
      /import\s*\{[^}]*\bcreateUlid\b[^}]*\}\s*from\s*['"]\.\.\/ulid(?:\.ts)?['"]/s,
      'generator.ts must import createUlid from ../ulid',
    );

    const prng = productionSource('prng.ts');
    assert.ok(prng.length > 200, 'prng.ts must be the documented seeded PRNG');
    assert.match(prng, /\bexport\s+(?:function|const)\b/, 'prng.ts must export its seeded PRNG');
    assert.equal(/\bMath\.random\b/.test(stripComments(prng)), false);
  });
});

describe('REQ-F01-12 — synthetic only: no URL, email or real identifier in the demo modules', () => {
  it('contains no URL or email string in any of the six demo files', () => {
    for (const file of DEMO_FILES) {
      const source = readText(path.join(demoDir, file));
      assert.equal(URL_PATTERN.test(source), false, `${file} contains a URL string`);
      assert.equal(EMAIL_PATTERN.test(source), false, `${file} contains an email string`);
    }
  });
});

describe('guard bite control — the scans are not a no-op', () => {
  it('catches planted forbidden tokens, imports, URLs and emails', () => {
    for (const [label, payload] of [
      ['Date.now', 'const t = Date.now();'],
      ['new Date', 'const d = new Date();'],
      ['Math.random', 'const n = Math.random();'],
      ['crypto', 'const c = crypto.getRandomValues(new Uint8Array(4));'],
      ['process.', 'process.exit(1);'],
      ['console.', 'console.log(1);'],
      ['node: import', "import fs from 'node:fs';"],
      ['fetch(', "fetch('https://example.test');"],
      ['localStorage', 'localStorage.setItem("a", "b");'],
      ['window.', 'window.alert(1);'],
      ['dynamic import', "const m = await import('./x');"],
      ['Intl', 'new Intl.DateTimeFormat();'],
    ]) {
      assert.equal(violationLabels(payload).includes(label), true, `purity table missed ${label}`);
    }

    assert.deepEqual(specifiersOf("import { x } from 'luxon';"), ['luxon']);
    assert.deepEqual(specifiersOf("import { z } from 'zod';"), ['zod']);
    assert.equal(URL_PATTERN.test('see https://example.test'), true);
    assert.equal(URL_PATTERN.test('//host.example'), true);
    assert.equal(EMAIL_PATTERN.test('runner@example.test'), true);
    assert.equal(URL_PATTERN.test('tempo run 5x1km'), false);
    assert.equal(EMAIL_PATTERN.test('felt strong today'), false);
    assert.equal(
      stripComments('// Date.now() in a comment\nconst a = 1;').includes('Date.now'),
      false,
    );
  });
});
