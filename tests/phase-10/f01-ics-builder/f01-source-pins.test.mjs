/**
 * Phase 10 F01 — source pins (AC-F01-10; REQ-F01-11, REQ-F01-12; DR-121 A,
 * DR-123 C).
 *
 * Static, durable checks over the delivered tree:
 *   - `packages/planner/src` is the exact flat 19-file set (17 → 19, `ics.ts` +
 *     `ics.test.ts`), no subdirectory, no third new file;
 *   - `ics.ts` passes the 18-pattern purity table (byte-identical to the Phase 04
 *     F01 table), imports only relative modules and `@coach/shared` — no tz
 *     library, no calendar library, no `ical.js` in production — and uses the
 *     shared `formatPace` instead of re-implementing it;
 *   - `ics.ts` exports exactly the three contract types and `buildPlanIcs`.
 *
 * Deterministic, read-only, no network.
 * Run: node --test --test-concurrency=1 tests/phase-10/f01-ics-builder/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const plannerSrc = path.join(repoRoot, 'packages', 'planner', 'src');

/** The exact, flat `packages/planner/src` set after F01 (DR-123 C: 17 → 19). */
const SRC_FILES = [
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
];

/** The nine production modules after F01 (8 → 9). */
const PRODUCTION_MODULES = [
  'config.ts',
  'diff.ts',
  'expression.ts',
  'generate-plan.ts',
  'ics.ts',
  'index.ts',
  'pace-token.ts',
  'parse-template.ts',
  'rebaseline.ts',
];

/** The ten colocated test files after F01 (9 → 10). */
const COLOCATED_TEST_FILES = [
  'builtin-template.test.ts',
  'config.test.ts',
  'diff.test.ts',
  'expression.test.ts',
  'generate-plan.test.ts',
  'ics.test.ts',
  'index.test.ts',
  'pace-token.test.ts',
  'parse-template.test.ts',
  'rebaseline.test.ts',
];

/** The Phase 04 F01 purity table, byte-identical: all 18 patterns, none softened. */
const FORBIDDEN_TOKENS = [
  [/\bDate\.now\b/, 'Date.now'],
  [/\bnew\s+Date\b/, 'new Date'],
  [/\bperformance\.now\b/, 'performance.now'],
  [/\bMath\.random\b/, 'Math.random'],
  [/\beval\s*\(/, 'eval'],
  [/\bnew\s+Function\b/, 'new Function'],
  [/\bFunction\s*\(/, 'Function('],
  [/\bconsole\./, 'console.'],
  [/from\s+['"]node:/, 'node: import'],
  [/\bprocess\./, 'process.'],
  [/\brequire\s*\(/, 'require('],
  [/\bfetch\s*\(/, 'fetch('],
  [/\bXMLHttpRequest\b/, 'XMLHttpRequest'],
  [/\bdangerouslySetInnerHTML\b/, 'dangerouslySetInnerHTML'],
  [/\binnerHTML\s*=/, 'innerHTML sink'],
  [/\blocalStorage\b/, 'localStorage'],
  [/\bwindow\./, 'window.'],
  [/\bdocument\./, 'document.'],
];

/** Dependencies that would break DR-121 A (no runtime dependency, no tz library). */
const FORBIDDEN_IMPORTS = [
  'ical.js',
  'zod',
  'dexie',
  '@coach/fitness',
  'luxon',
  'date-fns-tz',
  'moment-timezone',
  '@js-joda/core',
  'tzdata',
  'timezone-support',
];

const ICS_EXPORTED_SYMBOLS = [
  'PlanIcsInput',
  'PlanIcsResult',
  'PlanIcsSessionTimes',
  'buildPlanIcs',
];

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

/** Static and dynamic import / re-export specifiers, plus `import 'x'` and `require('x')`. */
function specifiersOf(source) {
  return [
    ...source.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g),
    ...source.matchAll(/\bimport\s+['"]([^'"]+)['"]/g),
    ...source.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g),
    ...source.matchAll(/\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g),
  ].map((match) => match[1]);
}

/** Every `export const|type|interface|function|class|enum` symbol of a TypeScript source. */
function exportedSymbolsOf(source) {
  return [...source.matchAll(/^export\s+(?:const|type|interface|function|class|enum)\s+(\w+)/gm)]
    .map((match) => match[1])
    .sort();
}

function violationLabels(source) {
  return FORBIDDEN_TOKENS.filter(([pattern]) => pattern.test(source)).map(([, label]) => label);
}

describe('AC-F01-10 / REQ-F01-12 — packages/planner/src is the exact flat 19-file set', () => {
  it('has no subdirectory and exactly the seventeen pre-F01 files plus ics.ts and ics.test.ts', () => {
    const entries = readdirSync(plannerSrc, { withFileTypes: true });
    assert.deepEqual(
      entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name),
      [],
    );
    assert.equal(SRC_FILES.length, 19);
    assert.deepEqual([...SRC_FILES].sort(), SRC_FILES);
    assert.deepEqual(readdirSync(plannerSrc).sort(), SRC_FILES);
    assert.deepEqual(listFiles(plannerSrc), SRC_FILES);
  });

  it('splits the on-disk set into exactly nine production modules and ten colocated tests', () => {
    assert.deepEqual([...PRODUCTION_MODULES, ...COLOCATED_TEST_FILES].sort(), SRC_FILES);
    assert.equal(PRODUCTION_MODULES.length, 9);
    assert.equal(COLOCATED_TEST_FILES.length, 10);
    assert.equal(
      PRODUCTION_MODULES.some((file) => file.endsWith('.test.ts')),
      false,
    );
    assert.equal(
      COLOCATED_TEST_FILES.every((file) => file.endsWith('.test.ts')),
      true,
    );
    assert.equal(existsSync(path.join(plannerSrc, 'ics.ts')), true);
    assert.equal(existsSync(path.join(plannerSrc, 'ics.test.ts')), true);
  });
});

describe('REQ-F01-11 — ics.ts passes the 18-pattern purity table', () => {
  const source = readText(path.join(plannerSrc, 'ics.ts'));

  it('uses no clock, randomness, eval/Function, console, process, I/O, network or DOM', () => {
    assert.deepEqual(violationLabels(source), []);
    assert.equal(source.length > 1000, true, 'ics.ts must be the real builder, not a stub');
    for (const token of ['VCALENDAR', 'VTIMEZONE', 'VALARM', 'TZID']) {
      assert.equal(source.includes(token), true, `ics.ts must contain ${token}`);
    }
  });

  it('imports only relative modules and @coach/shared, and reuses formatPace', () => {
    const specifiers = specifiersOf(source);
    assert.equal(specifiers.length > 0, true, 'ics.ts must import the shared helpers');
    assert.equal(specifiers.includes('@coach/shared'), true, 'ics.ts must import @coach/shared');

    for (const specifier of specifiers) {
      assert.equal(
        specifier.startsWith('./') || specifier.startsWith('../') || specifier === '@coach/shared',
        true,
        `ics.ts imports forbidden specifier ${specifier}`,
      );
    }
    for (const forbidden of FORBIDDEN_IMPORTS) {
      assert.equal(specifiers.includes(forbidden), false, `ics.ts must not import ${forbidden}`);
    }
    assert.equal(/\brequire\s*\(/.test(source), false, 'ics.ts must not use require()');
    assert.equal(
      /\bimport\s*\(\s*['"]/.test(source),
      false,
      'ics.ts must not use a dynamic import()',
    );
    assert.match(
      source,
      /import\s*\{[^}]*\bformatPace\b[^}]*\}\s*from\s*'@coach\/shared'/,
      'ics.ts must reuse formatPace from @coach/shared',
    );
  });

  it('declares no explicit any without an explanatory comment', () => {
    const lines = source.split('\n');
    lines.forEach((line, index) => {
      if (!/:\s*any\b|as\s+any\b|<any>|\bany\[\]/.test(line)) {
        return;
      }
      const previous = index > 0 ? lines[index - 1] : '';
      const commented = /\/\/|\/\*/.test(line) || /\/\/|\/\*/.test(previous);
      assert.equal(commented, true, `ics.ts:${index + 1} uses any without a comment`);
    });
  });
});

describe('REQ-F01-11 / REQ-F01-12 — ics.ts exports exactly the contract surface', () => {
  const source = readText(path.join(plannerSrc, 'ics.ts'));

  it('exports only buildPlanIcs and the three contract types', () => {
    assert.deepEqual(exportedSymbolsOf(source), ICS_EXPORTED_SYMBOLS);
  });

  it('declares the contracted signature and the three type shapes', () => {
    assert.match(
      source,
      /export function buildPlanIcs\(\s*input:\s*PlanIcsInput,?\s*\)\s*:\s*PlanIcsResult/,
    );
    assert.match(source, /export interface PlanIcsInput\b/);
    assert.match(source, /export interface PlanIcsResult\b/);
    assert.match(source, /export interface PlanIcsSessionTimes\b/);
    for (const field of [
      'readonly plan',
      'readonly timeZone',
      'readonly defaultSessionTimes',
      'readonly now',
      'readonly calendarName',
      'readonly content',
      'readonly filename',
      'readonly eventCount',
      'readonly uids',
    ]) {
      assert.equal(source.includes(field), true, `contract field missing from ics.ts: ${field}`);
    }
  });
});

describe('guard bite control — the scan is not a no-op', () => {
  it('catches planted forbidden tokens and planted exports', () => {
    for (const [label, payload] of [
      ['Date.now', 'const t = Date.now();'],
      ['new Date', 'const d = new Date();'],
      ['Math.random', 'const n = Math.random();'],
      ['performance.now', 'const p = performance.now();'],
      ['console.', 'console.log(1);'],
      ['process.', 'process.exit(1);'],
      ['node: import', "import fs from 'node:fs';"],
      ['fetch(', "fetch('https://example.test');"],
      ['localStorage', 'localStorage.setItem("a", "b");'],
      ['window.', 'window.alert(1);'],
    ]) {
      assert.equal(violationLabels(payload).includes(label), true, `purity table missed ${label}`);
    }

    assert.deepEqual(
      exportedSymbolsOf('export interface B {}\nexport const a = 1;\nexport function c() {}\n'),
      ['B', 'a', 'c'],
    );
    assert.deepEqual(specifiersOf("import { x } from 'luxon';"), ['luxon']);
    assert.deepEqual(specifiersOf("const ical = await import('ical.js');"), ['ical.js']);
  });
});
