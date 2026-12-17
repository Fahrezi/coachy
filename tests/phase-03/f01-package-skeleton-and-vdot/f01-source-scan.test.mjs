/**
 * F01 QA acceptance — source scans: AC-F01-5 (threshold literals live only in
 * `config.ts`) and AC-F01-7 / REQ-F01-6 (purity, no I/O, no clock, no
 * randomness, no ambient env, no `any`, no `eval`).
 *
 * Run: node --test tests/phase-03/f01-package-skeleton-and-vdot/*.test.mjs
 * Deterministic: fixed paths, text only, no network, no clock.
 *
 * Scanner-scoping decision (recorded in the F01 test report): a bare `\b8\b`
 * also matches the §3.2 `pct(t)` intercept `0.8`, which the card itself prints
 * and which is a **formula coefficient, not a threshold**. The `8` / `200`
 * patterns therefore use digit-aware boundaries (`(?<![\w.])8(?![\w.])`), which
 * still catch `8` as a standalone literal and `200` as a standalone literal
 * while ignoring `0.8`, `18`, `80` and the separator form `200_000`. The
 * negative controls below pin exactly that, so the scoping cannot silently
 * stop the scan from biting.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const SRC_DIR = join(REPO_ROOT, 'packages', 'fitness', 'src');

/** Every file under `packages/fitness/src`, relative, sorted, recursive. */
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
const NON_CONFIG_MODULES = SOURCE_MODULES.filter((file) => file !== 'config.ts');

function readSrc(relativePath) {
  return readFileSync(join(SRC_DIR, relativePath), 'utf8');
}

/** Threshold literals that REQ-F01-2 / AC-F01-5 confine to `config.ts`. */
const THRESHOLD_PATTERNS = [
  ['0.15', /0\.15(?!\d)/],
  ['0.3 / 0.30', /0\.30?(?!\d)/],
  ['0.59', /0\.59(?!\d)/],
  ['0.74', /0\.74(?!\d)/],
  ['0.88', /0\.88(?!\d)/],
  ['0.98', /0\.98(?!\d)/],
  ['1.05', /1\.05(?!\d)/],
  ['0.7 / 0.70', /0\.70?(?!\d)/],
  ['8', /(?<![\w.])8(?![\w.])/],
  ['200', /(?<![\w.])200(?![\w.])/],
];

/** Negative controls: a literal each pattern MUST match (the scan bites). */
const THRESHOLD_BITES = [
  ['0.15', 'const realisticMaxRate = 0.15;'],
  ['0.3 / 0.30', 'const ambitiousMaxRate: 0.30;'],
  ['0.59', 'easySlowFraction: 0.59,'],
  ['0.74', 'easyFastFraction = 0.74'],
  ['0.88', 'thresholdFraction: 0.88'],
  ['0.98', 'intervalFraction: 0.98'],
  ['1.05', 'repetitionFraction: 1.05'],
  ['0.7 / 0.70', 'smoothingOldWeight: 0.7,'],
  ['8', 'baselineWindowWeeks: 8,'],
  ['8', 'const windowWeeks = 8'],
  ['200', 'bisectionIterations: 200,'],
  ['200', 'for (let i = 0; i < 200; i += 1) {'],
];

/** Strings each pattern must NOT match, so the scoping is deliberate. */
const THRESHOLD_NON_MATCHES = [
  ['8', 'const pct = 0.8 + 0.1894393 * Math.exp(-0.012778 * t);'],
  ['8', 'if (distance_m > 20_000) {'],
  ['8', 'const t = time_s / 60; // 18 min'],
  ['200', 'if (distance_m > 200_000) {'],
  ['200', 'const limit = 2_000_000;'],
  ['0.7 / 0.70', 'const easyFast = 0.74;'],
  ['0.3 / 0.30', 'const max = 0.35;'],
];

/** Purity tokens banned from every file under `packages/fitness/src` (AC-F01-7). */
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

/**
 * Removes `/* … *\/` and `// …` comments so a scan can target *code* only.
 * AC-F01-5 forbids a threshold **literal**; a prose mention in a doc comment is
 * not one (and the §3.2 formula coefficient `0.8` is not a threshold at all).
 */
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function matchingFiles(files, pattern, transform = (text) => text) {
  return files.filter((file) => pattern.test(transform(readSrc(file))));
}

describe('AC-F01-5 — no threshold literal outside config.ts', () => {
  it('scans the F01 source modules (config.ts, index.ts, vdot.ts)', () => {
    assert.ok(
      SOURCE_MODULES.includes('config.ts'),
      `expected config.ts, scanned ${JSON.stringify(SOURCE_MODULES)}`,
    );
    assert.ok(SOURCE_MODULES.includes('index.ts'), 'expected index.ts in the scan');
    assert.ok(SOURCE_MODULES.includes('vdot.ts'), 'expected vdot.ts in the scan');
    assert.ok(SOURCE_MODULES.length >= 3, 'the scan must cover every non-test module');
  });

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

  it('config.ts carries every threshold as code (positive control)', () => {
    // Comments are stripped: AC-F01-5 is about threshold *literals*, so a prose
    // mention ("§3.2's 8-week window") must not be what keeps the control green.
    const config = stripComments(readSrc('config.ts'));
    for (const [name, pattern] of THRESHOLD_PATTERNS) {
      assert.match(config, pattern, `config.ts must carry the ${name} threshold in code`);
    }
  });

  it('a comment mention is not a threshold literal', () => {
    const commented = stripComments('/** §3.2 uses 0.15 and the 8-week window for 200 paces. */\n');
    for (const [name, pattern] of THRESHOLD_PATTERNS) {
      assert.equal(pattern.test(commented), false, `a comment must not count as ${name}`);
    }
  });

  for (const [name, pattern] of THRESHOLD_PATTERNS) {
    it(`no threshold literal ${name} outside config.ts`, () => {
      assert.deepStrictEqual(
        matchingFiles(NON_CONFIG_MODULES, pattern, stripComments),
        [],
        `threshold literal ${name} is repeated outside config.ts`,
      );
    });
  }
});

describe('AC-F01-7 / REQ-F01-6 — the package is pure, offline and side-effect free', () => {
  it('scans every file under packages/fitness/src', () => {
    assert.ok(ALL_SRC_FILES.length >= 6, `expected the F01 set, found ${ALL_SRC_FILES.length}`);
    assert.deepStrictEqual(
      ALL_SRC_FILES.filter((file) => !/\.ts$/.test(file)),
      [],
      'packages/fitness/src must contain only .ts files',
    );
  });

  it('no purity token appears anywhere under packages/fitness/src', () => {
    const hits = [];
    for (const [name, pattern] of PURITY_PATTERNS) {
      for (const file of matchingFiles(ALL_SRC_FILES, pattern)) {
        hits.push(`${file}: ${name}`);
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
    // AC-F01-7 forbids iteration whose count depends on the data. A `while`
    // loop is the construct whose termination could depend on an input; a `for`
    // over a fixed literal table cannot. The F01 arithmetic needs neither, and
    // the byte-identical environment matrix proves the outputs are stable.
    for (const file of SOURCE_MODULES) {
      assert.equal(
        /\bwhile\s*\(/.test(readSrc(file)),
        false,
        `${file} must not use a while loop (AC-F01-7: no data-dependent iteration)`,
      );
    }
  });
});
