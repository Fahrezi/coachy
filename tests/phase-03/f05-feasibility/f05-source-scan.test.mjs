/**
 * F05 QA acceptance — AC-F05-7 / REQ-F05-6 source scans for the F05 module.
 *
 * Proves: `feasibility.ts` exists beside its colocated test; it imports only
 * `./config`, `./vdot` and `./equivalent-time` (relative, no dynamic import);
 * it reads the thresholds, the B-goal rate list and the prediction distances
 * from the config object and repeats no threshold/rate literal in code; it
 * calls `vdotFromResult` and `equivalentTime` (no duplicated formula); it
 * contains no quoted English sentence (only the three label ids) and builds
 * templates only inside `throw new RangeError(...)` messages; and no file
 * under `packages/fitness/src` carries a clock, randomness, I/O, storage,
 * `console`, ambient env, `any`, `eval` or external import.
 *
 * Run: node --test tests/phase-03/f05-feasibility/*.test.mjs
 * Deterministic: fixed paths, text only, no network.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const SRC_DIR = join(REPO_ROOT, 'packages', 'fitness', 'src');
const TARGET = 'feasibility.ts';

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
 * statement (REQ-F05-5 permits that one string; everything else is numeric).
 * Tracks parenthesis depth from the `throw new RangeError(` line until its
 * closing `);` so multi-line messages are covered too.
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

const LABEL_IDS = ['realistic', 'ambitious', 'unlikely'];

/** REQ-F05-3 / REQ-F05-4 thresholds and rate list that may live only in config.ts. */
const THRESHOLD_PATTERNS = [
  ['0.15', /(?<![\w.])0\.15(?!\d)/],
  ['0.30 / 0.3', /(?<![\w.])0\.30?(?!\d)/],
  ['0.10 / 0.1', /(?<![\w.])0\.10?(?!\d)/],
  ['0.20 / 0.2', /(?<![\w.])0\.20?(?!\d)/],
  ['0.25', /(?<![\w.])0\.25(?!\d)/],
];

const THRESHOLD_BITES = [
  ['0.15', 'realisticMaxRate: 0.15,'],
  ['0.30 / 0.3', 'const ambitiousMaxRate = 0.3;'],
  ['0.10 / 0.1', 'const rate = 0.1;'],
  ['0.20 / 0.2', 'const rate = 0.20;'],
  ['0.25', 'const rate = 0.25;'],
];

const THRESHOLD_NON_MATCHES = [
  ['0.15', 'const rate = 0.150;'],
  ['0.30 / 0.3', 'const rate = 0.35;'],
  ['0.10 / 0.1', 'const easyFast = 0.74;'],
  ['0.20 / 0.2', 'const rate = 0.25;'],
  ['0.25', 'const rate = 0.2501;'],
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

describe('AC-F05-7 / REQ-F05-6 — feasibility.ts exists and imports only ./config, ./vdot, ./equivalent-time', () => {
  it('is in the package src set alongside its colocated test', () => {
    assert.ok(ALL_SRC_FILES.includes('feasibility.ts'), 'expected feasibility.ts');
    assert.ok(ALL_SRC_FILES.includes('feasibility.test.ts'), 'expected feasibility.test.ts');
    assert.ok(ALL_SRC_FILES.includes('config.ts'));
    assert.ok(ALL_SRC_FILES.includes('vdot.ts'));
    assert.ok(ALL_SRC_FILES.includes('equivalent-time.ts'));
  });

  it('imports only the three permitted relative modules (no dynamic import)', () => {
    const code = stripComments(readSrc(TARGET));
    const specifiers = importSpecifiers(code).sort();

    assert.ok(specifiers.length > 0, 'feasibility.ts must import config, vdot and equivalent-time');
    for (const specifier of specifiers) {
      assert.ok(
        ['./config', './equivalent-time', './vdot'].includes(specifier),
        `feasibility.ts imports "${specifier}"; only ./config, ./vdot and ./equivalent-time are allowed`,
      );
    }
    assert.ok(
      specifiers.includes('./config'),
      'must read thresholds/rates/distances from ./config',
    );
    assert.ok(specifiers.includes('./vdot'), 'must use vdotFromResult from ./vdot');
    assert.ok(
      specifiers.includes('./equivalent-time'),
      'must use equivalentTime from ./equivalent-time for the B-goal times',
    );
    assert.equal(/import\s*\(/.test(code), false, 'no dynamic import allowed');
  });

  it('calls vdotFromResult and equivalentTime instead of duplicating formulas', () => {
    const code = stripComments(readSrc(TARGET));

    assert.match(code, /\bvdotFromResult\s*\(/, 'feasibility.ts must call vdotFromResult');
    assert.match(code, /\bequivalentTime\s*\(/, 'feasibility.ts must call equivalentTime');
    assert.equal(
      /\bMath\s*\.\s*exp\s*\(/.test(code),
      false,
      'feasibility.ts must not repeat the VDOT pct formula',
    );
    assert.equal(
      /\b0\.182258\b|\b0\.000104\b/.test(code),
      false,
      'feasibility.ts must not repeat the VDOT coefficients',
    );
    assert.equal(/\bMath\s*\.\s*log\s*\(/.test(code), false, 'no local bisection/solver');
  });

  it('reads thresholds, B-goal rates, prediction distances and the default config', () => {
    const code = stripComments(readSrc(TARGET));

    for (const key of [
      'realisticMaxRate',
      'ambitiousMaxRate',
      'bGoalRates',
      'predictionDistancesM',
      'FITNESS_CONFIG',
    ]) {
      assert.match(code, new RegExp(`\\b${key}\\b`), `feasibility.ts must read ${key}`);
    }
  });
});

describe('AC-F05-7 — no threshold or rate-list literal in feasibility.ts code', () => {
  it('every threshold pattern bites on a synthetic literal (negative control)', () => {
    for (const [name, sample] of THRESHOLD_BITES) {
      const pattern = THRESHOLD_PATTERNS.find(([label]) => label === name)?.[1];
      assert.ok(pattern, `missing pattern for ${name}`);
      assert.match(sample, pattern, `pattern for ${name} does not match ${sample}`);
    }
  });

  it('the documented non-matches stay unmatched (scoping cannot go vacuous)', () => {
    for (const [name, sample] of THRESHOLD_NON_MATCHES) {
      const pattern = THRESHOLD_PATTERNS.find(([label]) => label === name)?.[1];
      assert.ok(pattern, `missing pattern for ${name}`);
      assert.equal(pattern.test(sample), false, `pattern for ${name} must not match ${sample}`);
    }
  });

  it('feasibility.ts repeats no threshold literal in code (comments stripped)', () => {
    const code = stripComments(readSrc(TARGET));

    for (const [name, pattern] of THRESHOLD_PATTERNS) {
      assert.equal(
        pattern.test(`const sample = ${name};`),
        true,
        `the ${name} pattern must bite before it is trusted`,
      );
      assert.equal(
        pattern.test(code),
        false,
        `feasibility.ts repeats the threshold literal ${name}`,
      );
    }
  });

  it('contains no array literal of rate constants (the list comes from config)', () => {
    const code = stripComments(readSrc(TARGET));

    assert.equal(
      /\[\s*(?:0?\.\d+\s*,\s*){2,}/.test(code),
      false,
      'feasibility.ts must not hard-code the B-goal rate list',
    );
    // Negative control: the pattern bites on a literal rate list.
    assert.equal(/\[\s*(?:0?\.\d+\s*,\s*){2,}/.test('const rates = [0.1, 0.15, 0.2];'), true);
  });
});

describe('AC-F05-7 — no UI text: only the three label ids, templates only in RangeError', () => {
  it('single/double-quoted literals are only the three label ids (imports excluded)', () => {
    const code = stripComments(readSrc(TARGET));
    const literals = quotedLiterals(code);

    assert.ok(literals.length > 0, 'the module must return the three label ids as literals');
    for (const literal of literals) {
      assert.ok(
        LABEL_IDS.includes(literal),
        `feasibility.ts contains a quoted string that is not a label id: ${JSON.stringify(literal)}`,
      );
    }
    for (const id of LABEL_IDS) {
      assert.ok(literals.includes(id), `the module must name the label id '${id}'`);
    }

    // Negative control: an English sentence is caught by the scanner.
    assert.deepStrictEqual(quotedLiterals("const message = 'your goal looks ambitious';"), [
      'your goal looks ambitious',
    ]);
    assert.deepStrictEqual(quotedLiterals("import { x } from './config';"), []);
  });

  it('template literals appear only inside throw new RangeError messages', () => {
    const code = stripComments(readSrc(TARGET));

    assert.match(code, /throw\s+new\s+RangeError\s*\(/, 'expected the RangeError guards');
    assert.deepStrictEqual(
      templateLinesOutsideRangeError(code),
      [],
      'feasibility.ts must build strings only inside RangeError messages (numbers and ids only)',
    );

    // Negative controls: the scanner bites outside, allows inside.
    assert.deepStrictEqual(
      templateLinesOutsideRangeError('export function bad() {\n  return `aim for a B goal`;\n}\n'),
      ['return `aim for a B goal`;'],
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

  it('does not format numbers or render strings (no Intl/toFixed/toString/String)', () => {
    const code = stripComments(readSrc(TARGET));

    assert.equal(
      /\btoFixed\s*\(|\bIntl\b|\btoString\s*\(|\bString\s*\(|\bJSON\s*\.\s*stringify\s*\(/.test(
        code,
      ),
      false,
      'feasibility.ts returns unrounded numbers; formatting is UI-only',
    );
  });
});

describe('AC-F05-7 — purity and determinism scan over every file in packages/fitness/src', () => {
  it('scans every file and only .ts files', () => {
    assert.ok(ALL_SRC_FILES.length >= 14, `expected 14 src files, found ${ALL_SRC_FILES.length}`);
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
        `${file} must not use a while loop (AC-F05-7)`,
      );
    }
  });
});
