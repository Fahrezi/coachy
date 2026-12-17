/**
 * F02 QA acceptance — AC-F02-7 / REQ-F02-6 source scans for the F02 module.
 *
 * Proves: `packages/fitness/src/equivalent-time.ts` imports only `./config`
 * and `./vdot` (no duplicated VDOT formula, no external/workspace/node
 * import), has a single data-independent `for` loop driven by the config's
 * iteration count and no `while`/`do`/early-exit loop, and no clock,
 * randomness, I/O, storage, console, ambient env or `any` anywhere in the
 * package (the F01 scan covers the same tree; this suite is the F02-specific
 * contract).
 *
 * Run: node --test tests/phase-03/f02-equivalent-time/f02-source-scan.test.mjs
 * Deterministic: fixed paths, text only, no network.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const SRC_DIR = join(REPO_ROOT, 'packages', 'fitness', 'src');
const TARGET = 'equivalent-time.ts';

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

/** The §3.2 VDOT formula coefficients that must live only in `vdot.ts`. */
const VDOT_COEFFICIENTS = [
  ['0.000104', /0\.000104(?!\d)/],
  ['0.182258', /0\.182258(?!\d)/],
  ['0.1894393', /0\.1894393(?!\d)/],
  ['0.012778', /0\.012778(?!\d)/],
  ['0.2989558', /0\.2989558(?!\d)/],
  ['0.1932605', /0\.1932605(?!\d)/],
];

describe('AC-F02-7 / REQ-F02-6 — equivalent-time.ts exists and is scanned', () => {
  it('is in the package src set alongside its colocated test', () => {
    assert.ok(ALL_SRC_FILES.includes('equivalent-time.ts'), 'expected equivalent-time.ts');
    assert.ok(
      ALL_SRC_FILES.includes('equivalent-time.test.ts'),
      'expected equivalent-time.test.ts',
    );
    assert.deepStrictEqual(SOURCE_MODULES.includes('equivalent-time.ts'), true);
    assert.ok(SOURCE_MODULES.includes('config.ts'));
    assert.ok(SOURCE_MODULES.includes('vdot.ts'));
  });

  it('imports only ./config and ./vdot (relative, no duplicated formula)', () => {
    const code = stripComments(readSrc(TARGET));
    const specifiers = importSpecifiers(code).sort();

    assert.ok(specifiers.length > 0, 'equivalent-time.ts must import the config/seam');
    for (const specifier of specifiers) {
      assert.ok(
        specifier === './config' || specifier === './vdot',
        `equivalent-time.ts imports "${specifier}"; only ./config and ./vdot are allowed`,
      );
    }
    assert.ok(specifiers.includes('./config'), 'must read the bracket/iterations from ./config');
    assert.ok(specifiers.includes('./vdot'), 'must call vdotFromResult from ./vdot');
  });

  it('duplicates no VDOT formula coefficient (negative control included)', () => {
    const code = stripComments(readSrc(TARGET));

    for (const [name, pattern] of VDOT_COEFFICIENTS) {
      assert.match(
        `const value = ${name};`,
        pattern,
        `the coefficient pattern for ${name} must bite on a synthetic literal`,
      );
      assert.equal(
        pattern.test(code),
        false,
        `equivalent-time.ts repeats the VDOT coefficient ${name} instead of importing vdotFromResult`,
      );
    }
  });
});

describe('AC-F02-7 — fixed iteration contract (no data-dependent loop)', () => {
  it('reads the bracket and step count from FITNESS_CONFIG, not literals', () => {
    const code = stripComments(readSrc(TARGET));

    assert.match(code, /bisectionIterations/, 'the step count must come from FITNESS_CONFIG');
    assert.ok(
      /equivalentTimeMinSeconds|equivalentTimeMaxSeconds/.test(code),
      'the bracket must come from FITNESS_CONFIG',
    );
    assert.equal(
      /(?<![\w.])172[_,]?800(?![\w.])/.test(code),
      false,
      'equivalent-time.ts must not hard-code the 172 800 s bracket bound',
    );
    assert.equal(
      /(?<![\w.])200(?![\w.])/.test(code),
      false,
      'equivalent-time.ts must not hard-code the 200-step iteration count',
    );
  });

  it('has exactly one for loop and no while/do/other iteration', () => {
    const code = stripComments(readSrc(TARGET));
    const forLoops = code.match(/\bfor\s*\(/g) ?? [];

    assert.equal(forLoops.length, 1, `expected exactly one for loop, found ${forLoops.length}`);
    assert.equal(/\bwhile\s*\(/.test(code), false, 'no while loop allowed (data-dependent bound)');
    assert.equal(/\bdo\s*\{/.test(code), false, 'no do/while loop allowed');
    assert.equal(
      /\.forEach\s*\(|\.map\s*\(|\.reduce\s*\(/.test(code),
      false,
      'no hidden iteration',
    );
  });

  it('the for loop is not bounded by a numeric literal or an early exit', () => {
    const code = stripComments(readSrc(TARGET));
    const header = code.match(/\bfor\s*\(([^)]*)\)/)?.[1] ?? '';

    assert.ok(header.length > 0, 'expected to parse the for-loop header');
    assert.equal(
      /<\s*\d/.test(header),
      false,
      `the loop bound must not be a numeric literal: ${header}`,
    );
    assert.equal(/\bbreak\b/.test(code), false, 'no early exit from the bisection (REQ-F02-2)');
  });
});

describe('AC-F02-7 / REQ-F02-6 — purity scan over every file in packages/fitness/src', () => {
  it('scans every file and only .ts files', () => {
    assert.ok(
      ALL_SRC_FILES.length >= 8,
      `expected at least 8 src files, found ${ALL_SRC_FILES.length}`,
    );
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
        `${file} must not use a while loop (AC-F02-7)`,
      );
    }
  });
});
