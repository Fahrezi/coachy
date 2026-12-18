/**
 * F06 QA acceptance — AC-F06-7 / REQ-F06-9 source scans for the F06 module.
 *
 * Proves: `volume.ts` exists beside its colocated test; it imports **nothing**
 * (`config.ts` is not needed — thresholds come from the caller's constraints);
 * it contains no `1.1`, `10`, `0.6` or `30` threshold/magic literal in code
 * (comments stripped, digit-aware boundaries with bite controls); it computes
 * the documented log/ceil ramps (no duplicated VDOT formula); it produces no
 * strings except `RangeError` messages (numbers and booleans only) and does
 * not format numbers; and no file under `packages/fitness/src` carries a
 * clock, randomness, I/O, storage, `console`, ambient env, `any`, `eval` or a
 * data-dependent loop.
 *
 * Run: node --test tests/phase-03/f06-volume-readiness/*.test.mjs
 * Deterministic: fixed paths, text only, no network.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const SRC_DIR = join(REPO_ROOT, 'packages', 'fitness', 'src');
const TARGET = 'volume.ts';

function listSrcFiles() {
  const walk = (dir, prefix) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const relativePath = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
      return entry.isDirectory() ? walk(join(dir, entry.name), relativePath) : [relativePath];
    });

  return walk(SRC_DIR, '').sort();
}

const ALL_SRC_FILES = listSrcFiles();
const SOURCE_MODULES = ALL_SRC_FILES.filter((file) => !/\.test\.ts$/.test(file));

const readSrc = (relativePath) => readFileSync(join(SRC_DIR, relativePath), 'utf8');

/** Removes comments so a prose mention is not a threshold literal (AC-F01-5 precedent). */
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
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

/**
 * Lines carrying a template literal outside a `throw new RangeError(...)`
 * statement (numbers and booleans only; RangeError messages are the sole
 * strings). Tracks parenthesis depth until the closing `);`.
 */
function templateLinesOutsideRangeError(code) {
  const offenders = [];
  let inRangeError = false;
  let depth = 0;

  for (const line of code.split('\n')) {
    if (!inRangeError && /\bthrow\s+new\s+RangeError\s*\(/.test(line)) {
      inRangeError = true;
      depth = 0;
    }

    if (inRangeError) {
      for (const character of line) {
        if (character === '(') {
          depth += 1;
        } else if (character === ')') {
          depth -= 1;
        }
      }
      if (depth <= 0 && line.includes(';')) {
        inRangeError = false;
      }
      continue;
    }

    if (line.includes('`')) {
      offenders.push(line.trim());
    }
  }

  return offenders;
}

/** Single/double-quoted string literals (import specifiers excluded). */
function quotedLiterals(code) {
  const withoutImports = code.replace(/\bfrom\s+['"][^'"]+['"]/g, 'from');
  const literals = [];

  for (const match of withoutImports.matchAll(
    /'([^'\\]*(?:\\.[^'\\]*)*)'|"([^"\\]*(?:\\.[^"\\]*)*)"/g,
  )) {
    literals.push(match[1] ?? match[2]);
  }

  return literals;
}

/** REQ-F06-9 / §3.3 / Appendix B magic numbers that may not appear in volume.ts code. */
const MAGIC_PATTERNS = [
  ['1.1 / 1.10', /(?<![\w.])1\.10*(?!\d)/],
  ['10', /(?<![\w.])10(?![\w.])/],
  ['0.6 / 0.60', /(?<![\w.])0\.60?(?!\d)/],
  ['30', /(?<![\w.])30(?![\w.])/],
];

const MAGIC_BITES = [
  ['1.1 / 1.10', 'const factor = 1.1;'],
  ['1.1 / 1.10', 'const factor = 1.10;'],
  ['10', 'const pct = 10;'],
  ['10', 'maxWeeklyIncreasePct: 10,'],
  ['0.6 / 0.60', 'allowLongRunShareAbove: 0.6,'],
  ['0.6 / 0.60', 'const allowance = 0.60;'],
  ['30', 'const peak = 30;'],
  ['30', 'maxLongRunKm: 30,'],
];

const MAGIC_NON_MATCHES = [
  ['1.1 / 1.10', 'const factor = 1.15;'],
  ['1.1 / 1.10', 'const factor = 11.1;'],
  ['10', 'const scale = 100;'],
  ['10', 'const n = 10_000;'],
  ['10', 'const x = 0.10;'],
  ['0.6 / 0.60', 'const x = 0.65;'],
  ['0.6 / 0.60', 'const x = 0.601;'],
  ['30', 'const x = 0.30;'],
  ['30', 'const x = 300;'],
  ['30', 'const x = 30_000;'],
];

const PURITY_PATTERNS = [
  ['Date.now', /Date\s*\.\s*now/],
  ['argument-less new Date()', /new\s+Date\s*\(\s*\)/],
  ['Date.parse', /Date\s*\.\s*parse/],
  ['Math.random', /Math\s*\.\s*random/],
  ['crypto', /\bcrypto\b/],
  ['fetch(', /\bfetch\s*\(/],
  ['XMLHttpRequest', /XMLHttpRequest/],
  ['console.', /console\s*\./],
  ['process', /\bprocess\b/],
  ['node: import', /from\s+['"]node:/],
  ['zod import', /from\s+['"]zod/],
  ['@coach/ import', /from\s+['"]@coach\//],
  ['dexie import', /from\s+['"]dexie/],
  ['eval(', /\beval\s*\(/],
  ['Function(', /new\s+Function\s*\(|[^.\w]Function\s*\(/],
  ['localStorage', /\blocalStorage\b/],
  ['sessionStorage', /\bsessionStorage\b/],
  ['indexedDB', /\bindexedDB\b/],
  ['document.cookie', /document\s*\.\s*cookie/],
  ['require(', /\brequire\s*\(/],
  ['ambient NODE_ENV read', /NODE_ENV/],
  ['Intl / locale read', /\bIntl\s*\.|toLocale[A-Z]/],
  ['explicit any', /:\s*any\b|\bas\s+any\b|<any>/],
];

describe('AC-F06-7 / REQ-F06-9 — volume.ts exists and imports nothing', () => {
  it('is in the package src set alongside its colocated test', () => {
    assert.ok(ALL_SRC_FILES.includes('volume.ts'), 'expected volume.ts');
    assert.ok(ALL_SRC_FILES.includes('volume.test.ts'), 'expected volume.test.ts');
    assert.ok(ALL_SRC_FILES.includes('config.ts'));
    assert.ok(ALL_SRC_FILES.includes('vdot.ts'));
  });

  it('has no import declaration at all (config.ts is not even needed)', () => {
    const code = stripComments(readSrc(TARGET));

    assert.deepStrictEqual(
      importSpecifiers(code),
      [],
      'volume.ts must import nothing; the thresholds come from the caller constraints',
    );
    assert.equal(/^\s*import\s/m.test(code), false, 'volume.ts must have no import line');
    assert.equal(/import\s*\(/.test(code), false, 'no dynamic import allowed');
    assert.equal(
      /^\s*export\s+(?:type\s+)?\{[^}]*\}\s+from\s/m.test(code),
      false,
      'volume.ts must not re-export another module',
    );
  });

  it('computes the documented log/ceil ramps (no duplicated VDOT formula)', () => {
    const code = stripComments(readSrc(TARGET));

    assert.match(code, /\bMath\s*\.\s*log\s*\(/, 'REQ-F06-3 needs the log ratio');
    assert.match(code, /\bMath\s*\.\s*ceil\s*\(/, 'REQ-F06-3/4 need the whole-week ceil');
    assert.equal(
      /\bMath\s*\.\s*exp\s*\(/.test(code),
      false,
      'volume.ts must not compute any VDOT exponential',
    );
    assert.equal(
      /\b0\.182258\b|\b0\.000104\b/.test(code),
      false,
      'volume.ts must not carry VDOT coefficients',
    );
  });
});

describe('AC-F06-7 — no threshold/magic literal (1.1, 10, 0.6, 30) in volume.ts code', () => {
  it('every magic pattern bites on a synthetic literal (negative control)', () => {
    for (const [name, sample] of MAGIC_BITES) {
      const pattern = MAGIC_PATTERNS.find(([label]) => label === name)?.[1];
      assert.ok(pattern, `missing pattern for ${name}`);
      assert.match(sample, pattern, `pattern for ${name} does not match ${sample}`);
    }
  });

  it('the documented non-matches stay unmatched (scoping cannot go vacuous)', () => {
    for (const [name, sample] of MAGIC_NON_MATCHES) {
      const pattern = MAGIC_PATTERNS.find(([label]) => label === name)?.[1];
      assert.ok(pattern, `missing pattern for ${name}`);
      assert.equal(pattern.test(sample), false, `pattern for ${name} must not match ${sample}`);
    }
  });

  it('volume.ts repeats no threshold/magic literal in code', () => {
    const code = stripComments(readSrc(TARGET));

    for (const [name, pattern] of MAGIC_PATTERNS) {
      assert.equal(
        pattern.test(`const sample = ${name};`),
        true,
        `the ${name} pattern must bite before it is trusted`,
      );
      assert.equal(pattern.test(code), false, `volume.ts repeats the magic literal ${name}`);
    }
  });

  it('a commented mention is not a literal', () => {
    const commented = stripComments('/** §3.3: 10 km/week rule, share above 0.6, 30 km cap */\n');
    for (const [name, pattern] of MAGIC_PATTERNS) {
      assert.equal(pattern.test(commented), false, `a comment must not count as ${name}`);
    }
  });
});

describe('AC-F06-7 — numbers only: no strings, no formatting', () => {
  // REQ-F06-8 lets the guard messages name the offending argument; those field
  // names are the only quoted literals the module may carry (no UI text, no
  // claim, no rendered string).
  const ARGUMENT_NAMES = [
    'avgWeeklyKm4w',
    'longestRecentRunKm',
    'maxLongRunKm',
    'allowLongRunShareAbove',
    'peakWeeklyKm',
    'peakLongRunKm',
    'maxWeeklyIncreasePct',
    'longRunStepKm',
    'weeksAvailable',
  ];

  it('quoted literals are only the contracted argument names (imports excluded)', () => {
    const code = stripComments(readSrc(TARGET));
    const literals = quotedLiterals(code);

    assert.ok(literals.length > 0, 'the guard messages must name the offending arguments');
    for (const literal of literals) {
      assert.ok(
        ARGUMENT_NAMES.includes(literal),
        `volume.ts contains a quoted string that is not an argument name: ${JSON.stringify(literal)}`,
      );
    }

    // Negative control: an English sentence is caught by the same predicate.
    const sentence = quotedLiterals("const message = 'your plan looks tight';");
    assert.deepStrictEqual(sentence, ['your plan looks tight']);
    assert.equal(
      sentence.every((literal) => ARGUMENT_NAMES.includes(literal)),
      false,
      'an English sentence must be rejected by the quoted-literal predicate',
    );
    assert.deepStrictEqual(quotedLiterals("import { x } from './config';"), []);
  });

  it('template literals appear only inside throw new RangeError messages', () => {
    const code = stripComments(readSrc(TARGET));

    assert.match(code, /throw\s+new\s+RangeError\s*\(/, 'expected the RangeError guards');
    assert.deepStrictEqual(
      templateLinesOutsideRangeError(code),
      [],
      'volume.ts must build strings only inside RangeError messages (numbers and booleans only)',
    );

    // Negative controls: the scanner bites outside, allows inside.
    assert.deepStrictEqual(
      templateLinesOutsideRangeError('export function bad() {\n  return `add another week`;\n}\n'),
      ['return `add another week`;'],
      'the string scanner must bite on a template literal outside a RangeError',
    );
    assert.deepStrictEqual(
      templateLinesOutsideRangeError(
        'throw new RangeError(`bad weeksAvailable ${weeksAvailable}`);\nconst value = 1;\n',
      ),
      [],
      'the scanner must allow a RangeError message template',
    );
  });

  it('does not format or stringify numbers (formatting is UI-only)', () => {
    const code = stripComments(readSrc(TARGET));

    assert.equal(
      /\btoFixed\s*\(|\bIntl\b|\btoString\s*\(|\bString\s*\(|\bJSON\s*\.\s*stringify\s*\(/.test(
        code,
      ),
      false,
      'volume.ts returns numbers/booleans; formatting belongs to the UI',
    );
  });
});

describe('AC-F06-7 — purity and determinism scan over every file in packages/fitness/src', () => {
  it('scans every file and only .ts files', () => {
    assert.ok(ALL_SRC_FILES.length >= 16, `expected 16 src files, found ${ALL_SRC_FILES.length}`);
    assert.deepStrictEqual(
      ALL_SRC_FILES.filter((file) => !/\.ts$/.test(file)),
      [],
      'packages/fitness/src must contain only .ts files',
    );
  });

  it('no purity token appears anywhere under packages/fitness/src', () => {
    const hits = [];
    for (const [name, pattern] of PURITY_PATTERNS) {
      for (const file of ALL_SRC_FILES) {
        if (pattern.test(readSrc(file))) {
          hits.push(`${file}: ${name}`);
        }
      }
    }

    assert.deepStrictEqual(hits, [], `impure tokens found: ${hits.join(', ')}`);
  });

  it('each purity pattern bites on a synthetic sample (negative control)', () => {
    const samples = [
      ['Date.now', 'const now = Date.now();'],
      ['argument-less new Date()', 'const stamp = new Date();'],
      ['Date.parse', 'const ms = Date.parse(text);'],
      ['Math.random', 'const seed = Math.random();'],
      ['crypto', 'const c = crypto;'],
      ['fetch(', 'await fetch(url);'],
      ['XMLHttpRequest', 'new XMLHttpRequest();'],
      ['console.', 'console.log(value);'],
      ['process', 'const env = process.env;'],
      ['node: import', "import { readFileSync } from 'node:fs';"],
      ['zod import', "import { z } from 'zod';"],
      ['@coach/ import', "import { goalSchema } from '@coach/shared';"],
      ['dexie import', "import Dexie from 'dexie';"],
      ['eval(', 'eval(code);'],
      ['Function(', 'const fn = new Function(code);'],
      ['localStorage', 'localStorage.setItem(key, value);'],
      ['sessionStorage', 'sessionStorage.clear();'],
      ['indexedDB', 'indexedDB.open(name);'],
      ['document.cookie', 'document.cookie = value;'],
      ['require(', "const fs = require('fs');"],
      ['ambient NODE_ENV read', 'if (process.env.NODE_ENV === "production") {}'],
      ['Intl / locale read', 'new Intl.DateTimeFormat().format();'],
      ['explicit any', 'function f(value: any) {}'],
    ];

    for (const [name, sample] of samples) {
      const pattern = PURITY_PATTERNS.find(([label]) => label === name)?.[1];
      assert.ok(pattern, `missing purity pattern for ${name}`);
      assert.match(sample, pattern, `purity pattern for ${name} does not match its sample`);
    }
    assert.equal(samples.length, PURITY_PATTERNS.length, 'every purity pattern has a bite sample');
  });

  it('no source module uses a data-dependent (while) loop', () => {
    for (const file of SOURCE_MODULES) {
      assert.equal(
        /\bwhile\s*\(/.test(stripComments(readSrc(file))),
        false,
        `${file} must not use a while loop (AC-F06-7)`,
      );
    }
  });
});
