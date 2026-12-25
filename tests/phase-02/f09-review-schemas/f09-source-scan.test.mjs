/**
 * F09 — Source-scan guards for `review/schemas.ts` (REQ-F09-1..REQ-F09-9,
 * AC-F09-14).
 *
 * Read-only static checks the runtime tests cannot express:
 *   - `review/schemas.ts` declares exactly the six contracted runtime values
 *     and the six `z.infer` type aliases;
 *   - one definition per enum (DR-17): no `z.enum(` literal and none of the
 *     F07/F04/Section-2.2 vocabulary ids re-typed in this module;
 *   - the derived pain table is never re-implemented: `derivePainLevel` comes
 *     from `./pain` and `strengthSetSchema` from `../domain/strength`;
 *   - purity and privacy: no I/O, network, clock, randomness, logging, no
 *     Dexie/IndexedDB import anywhere in the package, no code execution path;
 *   - DR-17: strict objects only, no coercion, no defaults, no `any`, no TS
 *     suppression;
 *   - the barrel re-exports `./review/schemas`;
 *   - colocated test hygiene (no skipped/focused/todo tests).
 *
 * Deterministic, no network. Run: node --test tests/phase-02/f09-*\/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const SHARED_SRC = join(REPO_ROOT, 'packages', 'shared', 'src');
const SCHEMAS_MODULE = join(SHARED_SRC, 'review', 'schemas.ts');
const SCHEMAS_TEST = join(SHARED_SRC, 'review', 'schemas.test.ts');
const BARREL = join(SHARED_SRC, 'index.ts');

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

const F09_RUNTIME = [
  'nextDayFollowUpSchema',
  'painEntrySchema',
  'runReviewSchema',
  'strengthExerciseReviewSchema',
  'strengthReviewSchema',
  'weeklyReviewSchema',
];

const F09_TYPE_ALIASES = [
  'NextDayFollowUp',
  'PainEntry',
  'RunReview',
  'StrengthExerciseReview',
  'StrengthReview',
  'WeeklyReview',
];

describe('REQ-F09-1..REQ-F09-7 — the module and its contracted surface', () => {
  it('review/schemas.ts exists', () => {
    assert.ok(existsSync(SCHEMAS_MODULE), 'missing packages/shared/src/review/schemas.ts');
  });

  it('declares exactly the six contracted runtime schema values', () => {
    assert.deepStrictEqual(exportedValues(SCHEMAS_MODULE), F09_RUNTIME);
  });

  it('declares the six z.infer type aliases and no other exported type', () => {
    const code = readSource(SCHEMAS_MODULE);
    const declaredTypes = [...code.matchAll(/^export\s+type\s+(\w+)\s*=/gm)]
      .map((match) => match[1])
      .sort();
    assert.deepStrictEqual(declaredTypes, F09_TYPE_ALIASES);
    for (const [alias, schema] of [
      ['PainEntry', 'painEntrySchema'],
      ['RunReview', 'runReviewSchema'],
      ['StrengthExerciseReview', 'strengthExerciseReviewSchema'],
      ['StrengthReview', 'strengthReviewSchema'],
      ['NextDayFollowUp', 'nextDayFollowUpSchema'],
      ['WeeklyReview', 'weeklyReviewSchema'],
    ]) {
      assert.match(
        code,
        new RegExp(`export\\s+type\\s+${alias}\\s*=\\s*z\\.infer<typeof\\s+${schema}\\s*>`),
        `${alias} must be inferred from ${schema}`,
      );
    }
  });

  it('no default export, no workspace-package import and no node builtin', () => {
    const code = readSource(SCHEMAS_MODULE);
    assert.equal(/\bexport\s+default\b/.test(code), false, 'must not default-export');
    assert.equal(/from\s+['"]@coach\//.test(code), false, 'must not import a workspace package');
    assert.equal(/from\s+['"]node:/.test(code), false, 'must not import a node builtin');
    assert.equal(/from\s+['"]\.\.\/index['"]/.test(code), false, 'must not import the barrel');
  });

  it('imports only zod or relative modules', () => {
    const code = readSource(SCHEMAS_MODULE);
    const specifiers = [
      ...code.matchAll(/^\s*import\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
      ...code.matchAll(/^\s*export\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
    ].map((match) => match[1]);

    assert.ok(specifiers.length > 0, 'schemas.ts must import its dependencies explicitly');
    for (const specifier of specifiers) {
      assert.ok(
        specifier === 'zod' || specifier.startsWith('./') || specifier.startsWith('../'),
        `import "${specifier}" is neither zod nor a relative module`,
      );
    }
  });
});

describe('DR-17 — one definition per enum, no re-declared vocabulary', () => {
  it('schemas.ts declares no z.enum() literal of its own', () => {
    const code = readSource(SCHEMAS_MODULE);
    assert.equal(
      /z\.enum\s*\(/.test(code),
      false,
      'every enum must come from the F07/F04 modules, not be re-declared here',
    );
  });

  it('schemas.ts repeats no pain, challenge, template or skip-reason id literal', () => {
    const code = readSource(SCHEMAS_MODULE);
    for (const literal of [
      'foot_arch',
      'hip_glute',
      'next_morning',
      'legs_heavy',
      'breaking_down',
      'no_equipment',
      'quads',
    ]) {
      assert.equal(
        new RegExp(`['"]${literal}['"]`).test(code),
        false,
        `schemas.ts must not re-type the enum id "${literal}"`,
      );
    }
  });

  it('the escalating pain ids stay in review/enums.ts and review/pain.ts only (no F09 copy)', () => {
    for (const literal of ['sharp', 'burning', 'slowed', 'stopped']) {
      const matching = modulesMatching(new RegExp(`['"]${literal}['"]`));
      // DR-135 C (QA-only exact re-pin, B-11-02): packages/shared/src/demo/generator.ts is the
      // allow-listed consumer of the `'sharp'` pain character and the `'stopped'` effect/status
      // values (synthetic scenario week 8 data only; no schema copy). The exact array keeps the
      // bite: any other site fails.
      const allowDemoConsumer = literal === 'sharp' || literal === 'stopped';
      assert.deepStrictEqual(
        matching,
        allowDemoConsumer
          ? ['demo/generator.ts', 'review/enums.ts', 'review/pain.ts']
          : ['review/enums.ts', 'review/pain.ts'],
        `${literal} must appear only in review/enums.ts and review/pain.ts plus the allow-listed demo generator consumer for synthetic scenario values (found in ${
          matching.join(', ') || 'none'
        })`,
      );
    }
  });

  it('imports the derived pain table from ./pain instead of re-implementing it', () => {
    const code = readSource(SCHEMAS_MODULE);
    assert.match(code, /from\s+['"]\.\/pain['"]/, 'schemas.ts must import ./pain');
    assert.match(code, /derivePainLevel\s*\(/, 'schemas.ts must call derivePainLevel');
    assert.equal(
      /painSeverityMin|niggleMax/.test(code),
      false,
      'schemas.ts must not re-read the §6.3 thresholds (the F08 helper owns them)',
    );
  });

  it('reuses the F04 strengthSetSchema and the F07 enum schemas', () => {
    const code = readSource(SCHEMAS_MODULE);
    assert.match(code, /from\s+['"]\.\.\/domain\/strength['"]/, 'must import ../domain/strength');
    assert.match(code, /strengthSetSchema/, 'must reuse the F04 strengthSetSchema');
    assert.equal(
      /export\s+const\s+strengthSetSchema\b/.test(code),
      false,
      'must not re-declare strengthSetSchema',
    );
    for (const schema of [
      'bodyAreaSchema',
      'painSideSchema',
      'painEffectSchema',
      'painLabelSchema',
      'challengeIdSchema',
      'legSorenessSchema',
      'oneToFiveSchema',
      'feltStrengthSchema',
      'rpeSchema',
    ]) {
      assert.match(code, new RegExp(`\\b${schema}\\b`), `must reuse the F07 ${schema}`);
    }
  });

  it('keeps the recovery envelope in one place (recordBaseShape)', () => {
    const code = readSource(SCHEMAS_MODULE);
    assert.match(code, /recordBaseShape/, 'schemas.ts must embed recordBaseShape');
    assert.equal(
      /^\s*(?:deletedAt|schemaVersion)\s*:/m.test(code),
      false,
      'schemas.ts must not re-declare the envelope fields',
    );
  });
});

describe('DR-17 / AC-F09-14 — strict objects, no forbidden zod form, no suppression', () => {
  it('uses z.strictObject and none of the loose/coercing forms', () => {
    const code = readSource(SCHEMAS_MODULE);
    assert.match(code, /z\.strictObject\s*\(/, 'must use z.strictObject');
    for (const pattern of [
      /\.passthrough\s*\(/,
      /\.strip\s*\(/,
      /\.loose\s*\(/,
      /\.catchall\s*\(/,
      /\bz\.object\s*\(/,
      /zod\/mini/,
      /z\.coerce\b/,
      /\.default\s*\(/,
    ]) {
      assert.equal(pattern.test(code), false, `must not match ${pattern}`);
    }
  });

  it('uses no explicit any and no TypeScript suppression comment', () => {
    const raw = readRaw(SCHEMAS_MODULE);
    const code = readSource(SCHEMAS_MODULE);
    assert.equal(/(?::\s*any\b|\bas\s+any\b|<any>|any\[\])/.test(code), false, 'no explicit any');
    assert.equal(/@ts-ignore|@ts-expect-error|@ts-nocheck/.test(raw), false, 'no TS suppression');
  });

  it('routes every free-text note through safeTextSchema(200)', () => {
    const code = readSource(SCHEMAS_MODULE);
    assert.match(code, /from\s+['"]\.\.\/text['"]/, 'must import ../text');

    // Resolve a module-private length constant to its numeric value so a named
    // constant is accepted while a wrong bound still fails.
    const constants = new Map(
      [...code.matchAll(/\bconst\s+(\w+)\s*=\s*(\d+)\s*;/g)].map((match) => [
        match[1],
        Number(match[2]),
      ]),
    );
    const calls = [...code.matchAll(/safeTextSchema\s*\(\s*([^)]*?)\s*\)/g)].map((match) =>
      match[1].trim(),
    );

    assert.ok(calls.length >= 3, `expected a note bound on all three notes, found ${calls.length}`);
    for (const argument of calls) {
      const value = /^\d+$/.test(argument) ? Number(argument) : constants.get(argument);
      assert.equal(
        value,
        200,
        `every safeTextSchema(...) call must bound the note at 200 (found argument "${argument}" -> ${String(value)})`,
      );
    }
  });
});

describe('privacy and purity — no I/O, network, clock, randomness or Dexie', () => {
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
    [/\bnew Date\s*\(/, 'Date construction'],
    [/\bMath\.random\b/, 'Math.random'],
    [/\bcrypto\b/, 'crypto'],
    [/\bperformance\.now\b/, 'performance.now'],
    [/\bsetTimeout\b|\bsetInterval\b/, 'a timer'],
    [/\beval\s*\(/, 'eval('],
    [/\bnew\s+Function\s*\(/, 'new Function('],
    [/\brequire\s*\(/, 'require('],
    [/\bimport\s*\(/, 'dynamic import('],
  ];

  it('schemas.ts performs no I/O, logging, clock, randomness or code execution', () => {
    const code = readSource(SCHEMAS_MODULE);
    for (const [pattern, label] of FORBIDDEN) {
      assert.equal(pattern.test(code), false, `schemas.ts must not use ${label}`);
    }
  });

  it('no module in the package imports Dexie or touches IndexedDB', () => {
    assert.deepStrictEqual(
      modulesMatching(/from\s+['"]dexie|require\s*\(\s*['"]dexie|\bDexie\b/),
      [],
      'no package-shared module may import or name Dexie',
    );
    assert.deepStrictEqual(
      modulesMatching(/\bindexedDB\b/),
      [],
      'no package-shared module may touch indexedDB',
    );
  });
});

describe('REQ-F09-9 — the barrel re-exports ./review/schemas', () => {
  const source = readRaw(BARREL);

  it("index.ts re-exports './review/schemas'", () => {
    assert.match(source, /export\s+\*\s+from\s+['"]\.\/review\/schemas['"]\s*;?/);
  });

  it('index.ts still carries no import statement and no default export', () => {
    assert.equal(/^\s*import\s/m.test(source), false, 'the barrel must not import anything');
    assert.equal(/export\s+default\b/.test(source), false, 'the barrel must not default-export');
  });
});

describe('colocated F09 tests hygiene', () => {
  it('review/schemas.test.ts exists and is not skipped/focused/todo', () => {
    assert.ok(existsSync(SCHEMAS_TEST), 'missing colocated review/schemas.test.ts');
    const source = readFileSync(SCHEMAS_TEST, 'utf8');
    assert.equal(
      /\b(?:it|test|describe)\.(?:skip|only|todo)\b/.test(source),
      false,
      'review/schemas.test.ts contains a skipped/focused/todo test',
    );
    assert.match(source, /expect\s*\(/, 'review/schemas.test.ts must assert with expect()');
  });

  it('no QA-owned F09 test file is skipped, focused or todo', () => {
    const dir = join(REPO_ROOT, 'tests', 'phase-02', 'f09-review-schemas');
    for (const name of readdirSync(dir)) {
      // This scan holds the patterns themselves, so it is its own only
      // exception (the same exclusion F08's hygiene test needed).
      if (!/\.test\.ts$/.test(name) && !/\.test\.mjs$/.test(name)) {
        continue;
      }
      if (name === 'f09-source-scan.test.mjs') {
        continue;
      }
      const source = readFileSync(join(dir, name), 'utf8');
      assert.equal(
        /\b(?:it|test|describe)\.(?:skip|only|todo)\b|\.fails\b/.test(source),
        false,
        `${name} contains a skipped/focused/todo test`,
      );
    }
  });
});
