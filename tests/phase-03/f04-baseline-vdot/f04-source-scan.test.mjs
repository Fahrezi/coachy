/**
 * F04 QA acceptance — AC-F04-7 / REQ-F04-4 / REQ-F04-5 source scans.
 *
 * Proves: `packages/fitness/src/baseline.ts` exists beside its colocated test;
 * it imports only `./vdot` and `./config` (relative, no dynamic import); it
 * reads the 8-week window and the 0.7/0.3 smoothing weights from
 * `FITNESS_CONFIG` and repeats no threshold literal (`0.7`, `0.3`, `8`, `56`);
 * it has no clock (`Date.now`, argument-less `new Date()`, `Date.parse`), no
 * randomness, no I/O/storage/`console`/`process`, no ambient env/locale read,
 * no `node:`/`zod`/`@coach`/`dexie` import, no `require(`, no `eval`/
 * `Function(`, no `any` and no data-dependent loop.
 *
 * Run: node --test tests/phase-03/f04-baseline-vdot/*.test.mjs
 * Deterministic: fixed paths, text only, no network.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const SRC_DIR = join(REPO_ROOT, 'packages', 'fitness', 'src');
const TARGET = 'baseline.ts';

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

/** REQ-F04-5 / REQ-F01-2 thresholds that may live only in config.ts. */
const THRESHOLD_PATTERNS = [
  ['0.7', /(?<![\w.])0\.70?(?!\d)/],
  ['0.3', /(?<![\w.])0\.30?(?!\d)/],
  ['8', /(?<![\w.])8(?![\w.])/],
  ['56', /(?<![\w.])56(?![\w.])/],
];

const THRESHOLD_BITES = [
  ['0.7', 'smoothingOldWeight: 0.7,'],
  ['0.3', 'const w = 0.3;'],
  ['8', 'const weeks = 8;'],
  ['56', 'const days = 56;'],
];

const THRESHOLD_NON_MATCHES = [
  ['0.7', 'const easyFast = 0.74;'],
  ['0.3', 'const max = 0.35;'],
  ['8', 'const pct = 0.8 + 0.1894393;'],
  ['8', 'if (distance_m > 20_000) {'],
  ['56', 'const year = 1956;'],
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

describe('AC-F04-7 / REQ-F04-5 — baseline.ts exists and imports only ./vdot and ./config', () => {
  it('is in the package src set alongside its colocated test', () => {
    assert.ok(ALL_SRC_FILES.includes('baseline.ts'), 'expected baseline.ts');
    assert.ok(ALL_SRC_FILES.includes('baseline.test.ts'), 'expected baseline.test.ts');
    assert.ok(ALL_SRC_FILES.includes('config.ts'));
    assert.ok(ALL_SRC_FILES.includes('vdot.ts'));
  });

  it('imports only ./config and ./vdot (relative, no dynamic import)', () => {
    const code = stripComments(readSrc(TARGET));
    const specifiers = importSpecifiers(code).sort();

    assert.ok(specifiers.length > 0, 'baseline.ts must import the config and vdot');
    for (const specifier of specifiers) {
      assert.ok(
        specifier === './config' || specifier === './vdot',
        `baseline.ts imports "${specifier}"; only ./config and ./vdot are allowed`,
      );
    }
    assert.ok(specifiers.includes('./config'), 'must read the window and weights from ./config');
    assert.ok(specifiers.includes('./vdot'), 'must use vdotFromResult from ./vdot');
    assert.equal(/import\s*\(/.test(code), false, 'no dynamic import allowed');
  });

  it('calls vdotFromResult exactly through the imported binding (no duplicated formula)', () => {
    const code = stripComments(readSrc(TARGET));

    assert.match(code, /\bvdotFromResult\s*\(/, 'baseline.ts must call vdotFromResult');
    assert.equal(
      /\bMath\s*\.\s*exp\s*\(/.test(code),
      false,
      'baseline.ts must not repeat the VDOT pct formula',
    );
    assert.equal(
      /\b0\.182258\b|\b0\.000104\b/.test(code),
      false,
      'baseline.ts must not repeat the VDOT coefficients',
    );
  });

  it('reads the window and smoothing weights from FITNESS_CONFIG', () => {
    const code = stripComments(readSrc(TARGET));

    assert.match(
      code,
      /FITNESS_CONFIG\s*\.\s*baselineWindowWeeks|\bbaselineWindowWeeks\b/,
      'the window must come from FITNESS_CONFIG.baselineWindowWeeks',
    );
    for (const key of ['smoothingOldWeight', 'smoothingMeasuredWeight']) {
      assert.match(code, new RegExp(`\\b${key}\\b`), `smoothVdot must read ${key} from the config`);
    }
  });
});

describe('AC-F04-7 — no threshold literal outside config.ts', () => {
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

  it('baseline.ts repeats no threshold literal in code', () => {
    const code = stripComments(readSrc(TARGET));

    for (const [name, pattern] of THRESHOLD_PATTERNS) {
      assert.equal(
        pattern.test(`const sample = ${name};`),
        true,
        `the ${name} pattern must bite before it is trusted`,
      );
      assert.equal(pattern.test(code), false, `baseline.ts repeats the threshold literal ${name}`);
    }
  });
});

describe('AC-F04-7 — purity and determinism scan over every file in packages/fitness/src', () => {
  it('scans every file and only .ts files', () => {
    assert.ok(ALL_SRC_FILES.length >= 12, `expected 12 src files, found ${ALL_SRC_FILES.length}`);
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
        `${file} must not use a while loop (AC-F04-7)`,
      );
    }
  });
});
