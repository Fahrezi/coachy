/**
 * F08 — Source-scan guards for `review/config.ts`, `review/pain.ts` and
 * `review/late.ts` (REQ-F08-1..7; AC-F08-3, AC-F08-4, AC-F08-6).
 *
 * Read-only static checks the runtime tests cannot express:
 *   - AC-F08-3: the thresholds come from `REVIEW_CONFIG` — the severity and
 *     late thresholds are never repeated as literals, and the two escalating
 *     character ids / two escalating effect ids appear only in `pain.ts`;
 *   - AC-F08-4: `REVIEW_CONFIG` is the one frozen §6.3 object;
 *   - AC-F08-6 / REQ-F08-7: no clock, no I/O, no network, no logging, no
 *     randomness, no `eval`/`Function`/`require`;
 *   - REQ-F08-5: imports are only each other and the F07 enums module;
 *   - REQ-F08-1/2/6: the contracted runtime and type surface exists;
 *   - the barrel re-exports all three modules;
 *   - colocated test hygiene (no skipped/focused/todo tests).
 *
 * Deterministic, no network. Run: node --test tests/phase-02/f08-*\/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const SHARED_SRC = join(REPO_ROOT, 'packages', 'shared', 'src');
const REVIEW_DIR = join(SHARED_SRC, 'review');
const CONFIG_MODULE = join(REVIEW_DIR, 'config.ts');
const PAIN_MODULE = join(REVIEW_DIR, 'pain.ts');
const LATE_MODULE = join(REVIEW_DIR, 'late.ts');
const BARREL = join(SHARED_SRC, 'index.ts');

const F08_MODULES = [
  ['config.ts', CONFIG_MODULE],
  ['pain.ts', PAIN_MODULE],
  ['late.ts', LATE_MODULE],
];

/** Every non-test `.ts` file under `packages/shared/src`, relative to `src`. */
function listSourceModules(dir = SHARED_SRC, prefix = '') {
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  const files = [];
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      files.push(...listSourceModules(join(dir, entry.name), relative));
    } else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts')) {
      files.push(relative);
    }
  }
  return files;
}

/** Remove block and line comments so prose can never trip a code guard. */
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
}

const readRaw = (path) => readFileSync(path, 'utf8');
const readSource = (path) => stripComments(readRaw(path));

/** Relative paths (under `packages/shared/src`) whose code matches `pattern`. */
function modulesMatching(pattern) {
  return listSourceModules().filter((relative) =>
    pattern.test(readSource(join(SHARED_SRC, relative))),
  );
}

/** The `export const/let/var/function/class` identifiers declared by a module. */
function exportedValues(path) {
  return [...readSource(path).matchAll(/^export\s+(?:const|let|var|function|class)\s+(\w+)/gm)]
    .map((match) => match[1])
    .sort();
}

/** All single/double/backtick-quoted string literals in comment-stripped code. */
function stringLiterals(source) {
  const code = stripComments(source);
  return [...code.matchAll(/(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)].map((match) => match[2]);
}

describe('F08 modules exist and export exactly the contracted surface', () => {
  it('review/config.ts, review/pain.ts and review/late.ts exist', () => {
    assert.ok(existsSync(CONFIG_MODULE), 'missing packages/shared/src/review/config.ts');
    assert.ok(existsSync(PAIN_MODULE), 'missing packages/shared/src/review/pain.ts');
    assert.ok(existsSync(LATE_MODULE), 'missing packages/shared/src/review/late.ts');
  });

  it('config.ts declares exactly REVIEW_CONFIG as a runtime value', () => {
    assert.deepStrictEqual(exportedValues(CONFIG_MODULE), ['REVIEW_CONFIG']);
  });

  it('pain.ts declares exactly derivePainLevel as a runtime value', () => {
    assert.deepStrictEqual(exportedValues(PAIN_MODULE), ['derivePainLevel']);
  });

  it('late.ts declares exactly computeLateByHours and isLateReview as runtime values', () => {
    assert.deepStrictEqual(exportedValues(LATE_MODULE), ['computeLateByHours', 'isLateReview']);
  });

  it('the contracted erased types are declared (ReviewConfig, PainEntryLike, PainLevel)', () => {
    assert.match(
      readSource(CONFIG_MODULE),
      /^export\s+type\s+ReviewConfig\b/m,
      'config.ts must declare the ReviewConfig type',
    );
    const painCode = readSource(PAIN_MODULE);
    assert.match(
      painCode,
      /^export\s+(?:type|interface)\s+PainEntryLike\b/m,
      'pain.ts must declare the PainEntryLike type',
    );
    assert.match(
      painCode,
      /^export\s+type\s+PainLevel\b/m,
      'pain.ts must declare the PainLevel type alias',
    );
    assert.match(
      painCode,
      /export\s+type\s+PainLevel\s*=\s*PainLabel\b/,
      'PainLevel must alias the F07 PainLabel type',
    );
  });

  it('no F08 module default-exports or re-exports another package', () => {
    for (const [name, path] of F08_MODULES) {
      const code = readSource(path);
      assert.equal(/\bexport\s+default\b/.test(code), false, `${name} must not default-export`);
      assert.equal(/from\s+['"]@coach\//.test(code), false, `${name} must not import a package`);
      assert.equal(/from\s+['"]node:/.test(code), false, `${name} must not import a node builtin`);
    }
  });
});

describe('REQ-F08-5 — imports are only each other and the F07 enums module', () => {
  const ALLOWED_SPECIFIERS = ['./config', './pain', './late', './enums'];

  for (const [name, path] of F08_MODULES) {
    it(`${name} imports only relative review modules (no zod, no barrel, no package)`, () => {
      const code = readSource(path);
      const specifiers = [
        ...code.matchAll(/^\s*import\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
        ...code.matchAll(/^\s*export\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
      ].map((match) => match[1]);

      for (const specifier of specifiers) {
        assert.ok(
          ALLOWED_SPECIFIERS.includes(specifier),
          `${name}: import "${specifier}" is not one of ${ALLOWED_SPECIFIERS.join(', ')}`,
        );
      }
      assert.equal(/['"]zod['"]/.test(code), false, `${name} must not import zod directly`);
      assert.equal(
        /from\s+['"]\.\.\/index['"]/.test(code),
        false,
        `${name} must not import the barrel (cycle)`,
      );
    });
  }

  it('config.ts imports nothing at all', () => {
    assert.equal(/^\s*import\s/m.test(readSource(CONFIG_MODULE)), false);
  });

  it('pain.ts imports the F07 enums module for its type/character pins', () => {
    assert.match(readSource(PAIN_MODULE), /from\s+['"]\.\/enums['"]/);
  });
});

describe('AC-F08-3 — the thresholds come from REVIEW_CONFIG, not literals', () => {
  it('pain.ts reads REVIEW_CONFIG.pain.painSeverityMin for the severity rule', () => {
    const code = readSource(PAIN_MODULE);
    assert.match(code, /from\s+['"]\.\/config['"]/, 'pain.ts must import ./config');
    assert.match(code, /REVIEW_CONFIG/);
    assert.match(
      code,
      /painSeverityMin/,
      'pain.ts must read pain.painSeverityMin from REVIEW_CONFIG',
    );
  });

  it('pain.ts repeats no literal severity threshold (no `>= 4` / `> 3` comparison)', () => {
    const code = readSource(PAIN_MODULE);
    assert.equal(
      /[<>]=?\s*4\b/.test(code),
      false,
      'pain.ts must not compare against the literal 4',
    );
    assert.equal(
      /[<>]=?\s*3\b/.test(code),
      false,
      'pain.ts must not compare against the literal 3 (niggleMax)',
    );
  });

  it('the escalating character/effect ids appear only in the F07 id lists and pain.ts', () => {
    // `review/enums.ts` owns the id lists (F07, one definition per enum);
    // `review/pain.ts` owns the documented escalating sets (AC-F08-3). No other
    // module (late.ts included) may repeat one of these ids.
    for (const literal of ['sharp', 'burning', 'slowed', 'stopped']) {
      const literalPattern = new RegExp(`['"]${literal}['"]`);
      const matching = modulesMatching(literalPattern);
      // DR-135 C (QA-only exact re-pin, B-11-02): packages/shared/src/demo/generator.ts is the
      // allow-listed consumer of the `'sharp'` pain character and the `'stopped'` effect/status
      // values (synthetic scenario week 8 data only; never a helper or threshold). The exact
      // array keeps the bite: any other site fails.
      const allowDemoConsumer = literal === 'sharp' || literal === 'stopped';
      assert.deepStrictEqual(
        matching,
        allowDemoConsumer
          ? ['demo/generator.ts', 'review/enums.ts', 'review/pain.ts']
          : ['review/enums.ts', 'review/pain.ts'],
        `${literal} must appear only in review/enums.ts and review/pain.ts plus the allow-listed demo generator consumer for synthetic scenario values (found in ${matching.join(', ') || 'none'})`,
      );
      assert.ok(
        stringLiterals(readSource(PAIN_MODULE)).includes(literal),
        `pain.ts must name the escalating id ${literal}`,
      );
    }
  });

  it('late.ts reads the threshold from REVIEW_CONFIG and repeats no literal 12', () => {
    const code = readSource(LATE_MODULE);
    assert.match(code, /from\s+['"]\.\/config['"]/, 'late.ts must import ./config');
    assert.match(code, /REVIEW_CONFIG/, 'late.ts must default to REVIEW_CONFIG');
    assert.match(code, /lateAfterHours/, 'late.ts must compare against lateAfterHours');
    assert.equal(
      /[<>]=?\s*12\b/.test(code),
      false,
      'late.ts must not compare against the literal 12',
    );
  });

  it('config.ts carries every §6.3 number (one source of truth)', () => {
    const code = readSource(CONFIG_MODULE);
    const entries = [
      ['lateReviewMaxDays', /lateReviewMaxDays\s*:\s*7\b/],
      ['lateAfterHours', /lateAfterHours\s*:\s*12\b/],
      ['pain.painSeverityMin', /painSeverityMin\s*:\s*4\b/],
      ['pain.niggleMax', /niggleMax\s*:\s*3\b/],
      ['pain.sameAreaDays', /sameAreaDays\s*:\s*14\b/],
      ['challenge.repeatCount', /repeatCount\s*:\s*3\b/],
      ['challenge.window', /window\s*:\s*6\b/],
      ['challenge.tipCooldownDays', /tipCooldownDays\s*:\s*14\b/],
      ['strength.rirProgressMin', /rirProgressMin\s*:\s*2\b/],
      ['strength.extraSetsMin', /extraSetsMin\s*:\s*2\b/],
      ['strength.rirAddSetMin', /rirAddSetMin\s*:\s*3\b/],
      ['strength.maxSetsDefault', /maxSetsDefault\s*:\s*4\b/],
      ['strength.upperStepKg', /upperStepKg\s*:\s*2\.5\b/],
      ['strength.lowerStepKg', /lowerStepKg\s*:\s*5\b/],
      ['strength.reduceWeightPct', /reduceWeightPct\s*:[^\n]*\[[^\]]*\b5\b[^\]]*\b10\b[^\]]*\]/],
      ['readiness.lowFeel', /lowFeel\s*:\s*2\b/],
      ['readiness.soreRed', /soreRed\s*:\s*3\b/],
      ['readiness.loadRatioAmber', /loadRatioAmber\s*:\s*1\.3\b/],
    ];

    for (const [name, pattern] of entries) {
      assert.match(code, pattern, `config.ts must define ${name} with the §6.3 value`);
    }
  });

  it('config.ts freezes REVIEW_CONFIG (AC-F08-4)', () => {
    const code = readSource(CONFIG_MODULE);
    assert.match(code, /Object\.freeze\s*\(/, 'config.ts must freeze REVIEW_CONFIG');
  });
});

describe('AC-F08-6 / REQ-F08-7 — purity: no clock, I/O, network or execution path', () => {
  const FORBIDDEN = [
    [/\bconsole\s*\./, 'console.*'],
    [/\bfetch\s*\(/, 'fetch('],
    [/\bXMLHttpRequest\b/, 'XMLHttpRequest'],
    [/\bWebSocket\b/, 'WebSocket'],
    [/\bsendBeacon\b/, 'sendBeacon'],
    [/\blocalStorage\b/, 'localStorage'],
    [/\bsessionStorage\b/, 'sessionStorage'],
    [/\bindexedDB\b/, 'indexedDB'],
    [/\bdocument\.cookie\b/, 'document.cookie'],
    [/readFile|writeFile|createReadStream|createWriteStream/, 'filesystem access'],
    [/\bprocess\b/, 'process'],
    [/\bnavigator\b/, 'navigator'],
    [/\bDate\.now\b/, 'Date.now'],
    [/\bnew Date\s*\(\s*\)/, 'new Date() with no argument'],
    [/\bMath\.random\b/, 'Math.random'],
    [/\bcrypto\b/, 'crypto'],
    [/\bperformance\.now\b/, 'performance.now'],
    [/\bsetTimeout\b|\bsetInterval\b/, 'a timer'],
  ];

  const EXECUTION_PATHS = [
    [/\beval\s*\(/, 'eval('],
    [/\bnew\s+Function\s*\(/, 'new Function('],
    [/\bFunction\s*\(/, 'Function('],
    [/\brequire\s*\(/, 'require('],
    [/\bimport\s*\(/, 'dynamic import('],
    [/\bvm\s*\./, 'vm module usage'],
  ];

  for (const [name, path] of F08_MODULES) {
    it(`${name} performs no I/O, logging, clock, randomness or code execution`, () => {
      const code = readSource(path);
      for (const [pattern, label] of [...FORBIDDEN, ...EXECUTION_PATHS]) {
        assert.equal(pattern.test(code), false, `${name} must not use ${label}`);
      }
    });
  }

  it('late.ts uses Date only to parse/format the instants it is given', () => {
    const code = readSource(LATE_MODULE);
    assert.equal(/\bDate\.now\b/.test(code), false, 'late.ts must not read the clock');
    assert.equal(/\bnew Date\s*\(\s*\)/.test(code), false, 'late.ts must not construct now');
    // Every `new Date(` carries an argument (the instant under test).
    for (const match of code.matchAll(/\bnew Date\s*\(([^)]*)\)/g)) {
      assert.notEqual(match[1].trim(), '', 'late.ts must not call new Date() with no argument');
    }
  });

  it('no F08 module uses `any` or a TypeScript suppression comment', () => {
    for (const [name, path] of F08_MODULES) {
      const raw = readRaw(path);
      const code = readSource(path);
      assert.equal(
        /(?::\s*any\b|\bas\s+any\b|<any>|any\[\])/.test(code),
        false,
        `${name} must not use an explicit any`,
      );
      assert.equal(
        /@ts-ignore|@ts-expect-error|@ts-nocheck/.test(raw),
        false,
        `${name} must not carry a TypeScript suppression`,
      );
    }
  });

  it('no F08 module uses a forbidden zod form (drift toward unvalidated shapes)', () => {
    for (const [name, path] of F08_MODULES) {
      const code = readSource(path);
      for (const pattern of [
        /\.passthrough\s*\(/,
        /\.strip\s*\(/,
        /\.loose\s*\(/,
        /\.catchall\s*\(/,
        /zod\/mini/,
        /z\.coerce\b/,
        /\.default\s*\(/,
      ]) {
        assert.equal(pattern.test(code), false, `${name} must not match ${pattern}`);
      }
    }
  });
});

describe('REQ-F08-6 — the barrel re-exports all three F08 modules', () => {
  const source = readRaw(BARREL);

  it('index.ts re-exports ./review/config, ./review/pain and ./review/late', () => {
    assert.match(source, /export\s+\*\s+from\s+['"]\.\/review\/config['"]\s*;?/);
    assert.match(source, /export\s+\*\s+from\s+['"]\.\/review\/pain['"]\s*;?/);
    assert.match(source, /export\s+\*\s+from\s+['"]\.\/review\/late['"]\s*;?/);
  });

  it('index.ts still carries no import statement and no default export', () => {
    assert.equal(/^\s*import\s/m.test(source), false, 'the barrel must not import anything');
    assert.equal(/export\s+default\b/.test(source), false, 'the barrel must not default-export');
  });
});

describe('colocated F08 tests hygiene', () => {
  it('all three colocated test files exist and are not skipped/focused/todo', () => {
    for (const file of ['review/config.test.ts', 'review/pain.test.ts', 'review/late.test.ts']) {
      const path = join(SHARED_SRC, file);
      assert.ok(existsSync(path), `missing colocated test ${file}`);
      const source = readFileSync(path, 'utf8');
      assert.equal(
        /\b(?:it|test|describe)\.(?:skip|only|todo)\b/.test(source),
        false,
        `${file} contains a skipped/focused/todo test`,
      );
      assert.match(source, /expect\s*\(/, `${file} must assert with expect()`);
    }
  });
});
