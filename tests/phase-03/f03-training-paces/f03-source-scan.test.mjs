/**
 * F03 QA acceptance — AC-F03-7 / REQ-F03-6 source scans for the F03 module.
 *
 * Proves: `packages/fitness/src/paces.ts` exists beside its colocated test,
 * imports only `./config` and `./equivalent-time` (relative), reads all five
 * fraction keys from `FITNESS_CONFIG` and repeats no fraction literal, calls
 * `equivalentTime` for the marathon pace instead of re-implementing a
 * bisection (no loops, no `vdotFromResult`, no pct/intercept formula), keeps
 * the 42.195 km distance and the `1000 / v * 60` conversion in named top-level
 * constants (never inline magic fractions), emits no strings, and no file
 * under `packages/fitness/src` carries a clock, randomness, I/O, storage,
 * `console`, ambient env, `any`, `eval` or external import.
 *
 * Run: node --test tests/phase-03/f03-training-paces/*.test.mjs
 * Deterministic: fixed paths, text only, no network.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const SRC_DIR = join(REPO_ROOT, 'packages', 'fitness', 'src');
const TARGET = 'paces.ts';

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

function readSrc(relativePath) {
  return readFileSync(join(SRC_DIR, relativePath), 'utf8');
}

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

/** REQ-F03-2 fraction thresholds that may live only in config.ts. */
const FRACTION_LITERALS = [
  ['0.59', /0\.59(?!\d)/],
  ['0.74', /0\.74(?!\d)/],
  ['0.88', /0\.88(?!\d)/],
  ['0.98', /0\.98(?!\d)/],
  ['1.05', /1\.05(?!\d)/],
];

/** REQ-F03-4 / §3.2 VDOT pct-formula coefficients that belong only to vdot.ts. */
const VDOT_FORMULA_COEFFICIENTS = [
  ['0.1894393', /0\.1894393(?!\d)/],
  ['0.012778', /0\.012778(?!\d)/],
  ['0.2989558', /0\.2989558(?!\d)/],
  ['0.1932605', /0\.1932605(?!\d)/],
];

/** Conversion/distance literals allowed only as named top-level constants. */
const NAMED_CONSTANT_LITERALS = [
  ['42.195', /(?<![\w.])42\.195(?!\d)/],
  ['42_195 / 42195', /(?<![\w.])42[_,]?195(?![\w.])/],
  ['1000', /(?<![\w.])1[_,]?000(?![\w.])/],
  ['60', /(?<![\w.])60(?![\w.])/],
];

const TOP_LEVEL_NAMED_CONST = /^(?:export\s+)?const\s+[A-Za-z_$][\w$]*\s*=/;

/**
 * Lines carrying a template literal outside a `throw new RangeError(...)`
 * statement (REQ-F03-5 permits that one string; everything else is numeric).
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

describe('AC-F03-7 / REQ-F03-6 — paces.ts exists and is scanned', () => {
  it('is in the package src set alongside its colocated test', () => {
    assert.ok(ALL_SRC_FILES.includes('paces.ts'), 'expected paces.ts');
    assert.ok(ALL_SRC_FILES.includes('paces.test.ts'), 'expected paces.test.ts');
    assert.ok(ALL_SRC_FILES.includes('config.ts'));
    assert.ok(ALL_SRC_FILES.includes('equivalent-time.ts'));
    assert.ok(ALL_SRC_FILES.includes('vdot.ts'));
  });

  it('imports only ./config and ./equivalent-time (relative, no duplicated formula)', () => {
    const code = stripComments(readSrc(TARGET));
    const specifiers = importSpecifiers(code).sort();

    assert.ok(specifiers.length > 0, 'paces.ts must import the config and equivalentTime');
    for (const specifier of specifiers) {
      assert.ok(
        specifier === './config' || specifier === './equivalent-time',
        `paces.ts imports "${specifier}"; only ./config and ./equivalent-time are allowed`,
      );
    }
    assert.ok(specifiers.includes('./config'), 'must read the fractions from ./config');
    assert.ok(
      specifiers.includes('./equivalent-time'),
      'must call equivalentTime from ./equivalent-time for marathon pace',
    );
    assert.equal(/import\s*\(/.test(code), false, 'no dynamic import allowed');
  });

  it('reads every pace fraction from FITNESS_CONFIG, repeating no fraction literal', () => {
    const code = stripComments(readSrc(TARGET));

    assert.match(code, /FITNESS_CONFIG/, 'paces.ts must source fractions from FITNESS_CONFIG');
    for (const key of [
      'easySlowFraction',
      'easyFastFraction',
      'thresholdFraction',
      'intervalFraction',
      'repetitionFraction',
    ]) {
      assert.match(
        code,
        new RegExp(`FITNESS_CONFIG\\s*\\.\\s*${key}|\\b${key}\\b`),
        `paces.ts must read ${key} from FITNESS_CONFIG`,
      );
    }

    for (const [name, pattern] of FRACTION_LITERALS) {
      assert.match(`const sample = ${name};`, pattern, `pattern for ${name} must bite`);
      assert.equal(
        pattern.test(code),
        false,
        `paces.ts repeats the fraction literal ${name} instead of reading FITNESS_CONFIG`,
      );
    }
  });

  it('calls equivalentTime and never re-implements a bisection or the VDOT formula', () => {
    const code = stripComments(readSrc(TARGET));

    assert.match(code, /\bequivalentTime\s*\(/, 'marathon pace must call equivalentTime');
    assert.equal(
      /\bvdotFromResult\b/.test(code),
      false,
      'paces.ts must not duplicate vdotFromResult arithmetic',
    );
    assert.equal(/\bfor\s*\(/.test(code), false, 'paces.ts must have no for loop (no bisection)');
    assert.equal(
      /\bwhile\s*\(/.test(code),
      false,
      'paces.ts must have no while loop (no bisection)',
    );
    assert.equal(/\bdo\s*\{/.test(code), false, 'paces.ts must have no do/while loop');
    assert.equal(/\bbreak\b/.test(code), false, 'paces.ts must have no early-exit loop');
    assert.equal(
      /\bMath\s*\.\s*exp\s*\(/.test(code),
      false,
      'paces.ts must not repeat the pct() formula',
    );

    for (const [name, pattern] of VDOT_FORMULA_COEFFICIENTS) {
      assert.match(`const sample = ${name};`, pattern, `coefficient pattern for ${name} must bite`);
      assert.equal(pattern.test(code), false, `paces.ts repeats the VDOT pct coefficient ${name}`);
    }
  });

  it('keeps the 42.195 km distance and the 1000/60 conversion out of inline expressions', () => {
    const code = stripComments(readSrc(TARGET));
    const lines = code.split('\n');

    for (const [name, pattern] of NAMED_CONSTANT_LITERALS) {
      assert.match(`const sample = ${name};`, pattern, `literal pattern for ${name} must bite`);
      for (const line of lines) {
        if (pattern.test(line)) {
          assert.match(
            line,
            TOP_LEVEL_NAMED_CONST,
            `paces.ts must keep ${name} in a named top-level constant, found inline: ${line.trim()}`,
          );
        }
      }
    }

    const hasNamed = (pattern) =>
      lines.some((line) => TOP_LEVEL_NAMED_CONST.test(line) && pattern.test(line));

    assert.ok(
      hasNamed(/(?<![\w.])42\.195(?!\d)/) ||
        hasNamed(/(?<![\w.])42[_,]?195(?![\w.])/) ||
        /predictionDistancesM/.test(code),
      'marathon distance must live in FITNESS_CONFIG or a named local constant',
    );
    assert.ok(
      hasNamed(/(?<![\w.])1[_,]?000(?![\w.])/),
      '1000 m conversion must be a named local constant',
    );
    assert.ok(
      hasNamed(/(?<![\w.])60(?![\w.])/),
      '60 s/min conversion must be a named local constant',
    );
  });

  it('paces.ts emits no strings (numbers only, REQ-F03-1 / security)', () => {
    const code = stripComments(readSrc(TARGET));
    // Duration/pace formatting and parsing belong to packages/shared, not here.
    assert.equal(/\bformatPace\b|\bparsePace\b|\btoLocaleString\b/.test(code), false);

    // REQ-F03-5 mandates a RangeError whose message names the offending value,
    // so a template literal inside a `throw new RangeError(...)` message is the
    // one permitted string. Any template literal outside a thrown RangeError
    // (a returned, rendered or parsed string) is a failure.
    assert.match(code, /throw\s+new\s+RangeError\s*\(/, 'expected the RangeError guards');
    assert.deepStrictEqual(
      templateLinesOutsideRangeError(code),
      [],
      'paces.ts must build strings only inside RangeError messages (numbers only)',
    );
    assert.equal(
      /\btoString\s*\(|\bString\s*\(|\bJSON\s*\.\s*stringify\s*\(/.test(code),
      false,
      'paces.ts must not stringify values',
    );

    // Negative control: the scanner catches a returned template literal.
    assert.deepStrictEqual(
      templateLinesOutsideRangeError('export function bad() {\n  return `oops`;\n}\n'),
      ['return `oops`;'],
      'the string scanner must bite on a template literal outside a RangeError',
    );
    assert.deepStrictEqual(
      templateLinesOutsideRangeError(
        'throw new RangeError(`bad vdot ${vdot}`);\nconst value = 1;\n',
      ),
      [],
      'the scanner must allow a RangeError message template',
    );
  });
});

describe('AC-F03-7 / REQ-F03-6 — purity scan over every file in packages/fitness/src', () => {
  it('scans every file and only .ts files', () => {
    assert.ok(ALL_SRC_FILES.length >= 10, `expected 10 src files, found ${ALL_SRC_FILES.length}`);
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

  it('no source module uses a data-dependent loop or reads the clock', () => {
    for (const file of SOURCE_MODULES) {
      const code = stripComments(readSrc(file));
      assert.equal(
        /\bwhile\s*\(/.test(code),
        false,
        `${file} must not use a while loop (purity / no data-dependent iteration)`,
      );
    }
  });
});
