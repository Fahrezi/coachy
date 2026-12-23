/**
 * Phase 08 F03 — QA source pins (REQ-F03-1 .. REQ-F03-12; AC-F03-1, AC-F03-2, AC-F03-4,
 * AC-F03-8; DR-95, DR-97, DR-98).
 *
 * Static, durable checks over the delivered F03 tree:
 * - the F01 flat `src` file set plus the `readiness{,.test}.ts` pair (and F04's
 *   `evaluate{,.test}.ts` pair — updated only as a stale pin), and `src/rules` holding the
 *   14 F02 pairs (+ `rule-helpers{,.test}.ts`), the 8 F03 pairs, `strength-helpers{,.test}.ts`
 *   and F04's `registry{,.test}.ts` (50 files) — nothing else;
 * - every F03 rule module exports its `R15`…`R22` `Rule` object with the exact `id`,
 *   `code`, non-empty plain-English `why` and an `evaluate`, importing `Rule` from
 *   `../types`; every F03 module (`readiness.ts` + the 8 rules + optional helper) has a
 *   colocated test with at least 3 cases (trigger, no-trigger, edge);
 * - `readiness.ts` exports `computeReadiness` and reads derived pain from the shared
 *   `derivePainLevel` instead of re-deriving it;
 * - R16 reads its tip from the shared `REVIEW_TRANSLATION_EN.challenges[id].tip` and no
 *   F03 production file hardcodes a shared tip text (no duplicate tip table);
 * - F03 production source is pure: no clock, randomness, I/O, DOM, network, logging,
 *   `any`, node builtins, zod or third-party imports; thresholds come from
 *   `ENGINE_CONFIG` / the shared `REVIEW_CONFIG` — never re-declared or copied;
 * - the barrel adds `computeReadiness` in F03 (F01's six runtime names + it = 7) and
 *   F04 adds `evaluate` + `RULES` (9 names, only `RULES` from `./rules/registry`), keeping
 *   the type-only `./types` re-export; `index.test.ts` covers the new export.
 *
 * Deterministic, read-only, no network.
 * Run: node --test tests/phase-08/f03-readiness-r15-r22/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const ENGINE_SRC = join(REPO_ROOT, 'packages', 'coach-engine', 'src');
const RULES_DIR = join(ENGINE_SRC, 'rules');
const SHARED_TRANSLATION = join(
  REPO_ROOT,
  'packages',
  'shared',
  'src',
  'review',
  'translation.en.ts',
);

/** [id, snake_code, module basename] — the exact F03 contract (REQ-F03-2). */
const RULE_FILES = [
  ['R15', 'pain_escalation', 'r15-pain-escalation'],
  ['R16', 'challenge_pattern', 'r16-challenge-pattern'],
  ['R17', 'skip_pattern', 'r17-skip-pattern'],
  ['R18', 'strength_progress', 'r18-strength-progress'],
  ['R19', 'strength_add_set', 'r19-strength-add-set'],
  ['R20', 'strength_overreach', 'r20-strength-overreach'],
  ['R21', 'strength_to_run_conflict', 'r21-strength-to-run-conflict'],
  ['R22', 'low_feel_streak', 'r22-low-feel-streak'],
];

/** The F02 rules tree, unchanged by F03 (14 pairs + the rule-helpers pair). */
const F02_RULE_FILES = [
  'r01-volume-jump',
  'r02-missed-quality',
  'r03-missed-long',
  'r04-easy-hr-high',
  'r05-quality-too-slow',
  'r06-easy-too-fast',
  'r07-high-rpe',
  'r08-pain',
  'r09-fueling-reminder',
  'r10-strength-conflict',
  'r11-readiness-check',
  'r12-easy-trend',
  'r13-back-to-back',
  'r14-stale-fitness',
  'rule-helpers',
];

/** The F01 flat src file set (11 files), unchanged by F02 and F03. */
const F01_SRC_FILES = [
  'adjustment-apply.test.ts',
  'adjustment-apply.ts',
  'adjustment-propose.test.ts',
  'adjustment-propose.ts',
  'adjustment-validate.test.ts',
  'adjustment-validate.ts',
  'config.test.ts',
  'config.ts',
  'index.test.ts',
  'index.ts',
  'types.ts',
];

/** The F03 flat src additions (REQ-F03-1, REQ-F03-11). */
const F03_SRC_FILES = ['readiness.test.ts', 'readiness.ts'];

/** The F04 flat src additions (REQ-F04-2; F04 card pre-authorized pin). */
const F04_SRC_FILES = ['evaluate.test.ts', 'evaluate.ts'];

/** The optional F03 strength helper pair (REQ-F03-9). */
const OPTIONAL_HELPER_FILES = ['strength-helpers.ts', 'strength-helpers.test.ts'];

/** F01's six runtime exports plus `computeReadiness` (REQ-F03-11) plus F04 `evaluate`/`RULES`. */
const EXPECTED_BARREL_RUNTIME = [
  'AdjustmentValidationError',
  'ENGINE_CONFIG',
  'RULES',
  'applyAdjustment',
  'computeReadiness',
  'evaluate',
  'proposeAdjustment',
  'undoAdjustment',
  'validateAdjustment',
];

function readText(path) {
  return readFileSync(path, 'utf8');
}

/**
 * Remove `//` and block comments while keeping string/template literals intact, so the
 * purity and threshold scans inspect executable source only.
 */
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

function listFiles(dir) {
  return readdirSync(dir, { withFileTypes: true });
}

/** F03 production modules: `readiness.ts`, the 8 rules, and the optional helper. */
function f03ProductionFiles() {
  const flat = ['readiness.ts'].filter((name) => existsSync(join(ENGINE_SRC, name)));
  const rules = RULE_FILES.map(([, , base]) => `${base}.ts`);
  if (existsSync(join(RULES_DIR, 'strength-helpers.ts'))) {
    rules.push('strength-helpers.ts');
  }
  return [...flat, ...rules];
}

function f03ProductionPaths() {
  return f03ProductionFiles().map((name) =>
    name === 'readiness.ts' ? join(ENGINE_SRC, name) : join(RULES_DIR, name),
  );
}

/* ---------------------------------------------------------------------------------------------
 * Tree inventory (REQ-F03-1, REQ-F03-2, REQ-F03-9, REQ-F03-11)
 * ------------------------------------------------------------------------------------------- */

describe('REQ-F03-1 / REQ-F03-2 — F03 tree inventory (AC-F03-1, AC-F03-2)', () => {
  it('adds only readiness{,.test}.ts and F04 evaluate{,.test}.ts to the flat src set and pins the exact 50-file src/rules inventory', () => {
    assert.ok(existsSync(RULES_DIR), 'packages/coach-engine/src/rules must exist');

    const srcEntries = listFiles(ENGINE_SRC);
    assert.deepStrictEqual(
      srcEntries
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort(),
      ['rules'],
      'packages/coach-engine/src holds only the rules directory',
    );
    assert.deepStrictEqual(
      srcEntries
        .filter((entry) => entry.isFile())
        .map((entry) => entry.name)
        .sort(),
      [...F01_SRC_FILES, ...F03_SRC_FILES, ...F04_SRC_FILES].sort(),
      'the flat src file set is F01 (11) + F03 readiness{,.test}.ts + F04 evaluate{,.test}.ts = 15',
    );

    const ruleEntries = listFiles(RULES_DIR);
    assert.deepStrictEqual(
      ruleEntries.filter((entry) => entry.isDirectory()).map((entry) => entry.name),
      [],
      'packages/coach-engine/src/rules must stay flat',
    );

    const names = ruleEntries
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .sort();
    const required = [
      ...F02_RULE_FILES.flatMap((base) => [`${base}.ts`, `${base}.test.ts`]),
      ...RULE_FILES.flatMap(([, , base]) => [`${base}.ts`, `${base}.test.ts`]),
      ...OPTIONAL_HELPER_FILES,
      'registry.ts',
      'registry.test.ts',
    ];
    for (const file of required) {
      assert.ok(names.includes(file), `missing delivered file src/rules/${file}`);
    }
    assert.deepStrictEqual(names, [...required].sort(), 'src/rules exact 50-file inventory');
  });
});

/* ---------------------------------------------------------------------------------------------
 * Rule metadata and colocated tests (REQ-F03-2, REQ-F03-10)
 * ------------------------------------------------------------------------------------------- */

describe('REQ-F03-2 — every F03 rule file exports its Rule object (id, code, why, evaluate)', () => {
  for (const [id, code, base] of RULE_FILES) {
    it(`${base}.ts exports ${id} with code ${code}`, () => {
      const path = join(RULES_DIR, `${base}.ts`);
      assert.ok(existsSync(path), `missing rule file ${base}.ts`);
      const source = readText(path);

      assert.match(
        source,
        new RegExp(`export\\s+const\\s+${id}\\b`),
        `${base}.ts must export const ${id}`,
      );
      assert.match(
        source,
        new RegExp(`\\bid\\s*:\\s*['"\`]${id}['"\`]`),
        `${base}.ts must declare id: '${id}'`,
      );
      assert.match(
        source,
        new RegExp(`\\bcode\\s*:\\s*['"\`]${code}['"\`]`),
        `${base}.ts must declare code: '${code}'`,
      );
      assert.match(
        source,
        /\bevaluate\s*(?:\(|:)/,
        `${base}.ts must define evaluate(context, newActivity)`,
      );
      assert.match(
        source,
        /import[^;]*\bRule\b[^;]*from\s*['"]\.\.\/types(?:\.ts)?['"]/s,
        `${base}.ts must import Rule from '../types'`,
      );
      assert.equal(
        /^\s*export\s+default\s/m.test(source),
        false,
        `${base}.ts must not add a default export`,
      );

      const whyLiteral = /(?:^|[\s,{])why\s*:\s*(['"`])([\s\S]*?)\1/.exec(source);
      let whyText = whyLiteral ? whyLiteral[2] : '';
      if (!whyLiteral) {
        const reference = /(?:^|[\s,{])why\s*:\s*([A-Za-z_$][\w$]*)/.exec(source);
        assert.ok(reference, `${base}.ts must declare why`);
        const declaration = new RegExp(
          `const\\s+${reference[1]}\\b[^=]*=\\s*(['"\`])([\\s\\S]*?)\\1`,
        ).exec(source);
        assert.ok(declaration, `${base}.ts why constant must be a string literal`);
        whyText = declaration[2];
      }
      assert.ok(
        whyText.replace(/\s+/g, ' ').trim().length > 0,
        `${base}.ts must carry a non-empty plain-English why`,
      );
      assert.equal(/<\s*\/?\s*[a-zA-Z][^>]*>/.test(whyText), false, `${base}.ts why must be plain`);
    });
  }
});

describe('REQ-F03-1 / REQ-F03-10 — every F03 module has a colocated test with at least 3 cases', () => {
  it('holds readiness.test.ts and the eight rule tests, each with >= 3 cases (trigger, no-trigger, edge)', () => {
    const targets = [
      ['readiness', join(ENGINE_SRC, 'readiness.test.ts')],
      ...RULE_FILES.map(([, , base]) => [base, join(RULES_DIR, `${base}.test.ts`)]),
    ];

    for (const [label, path] of targets) {
      assert.ok(existsSync(path), `missing colocated test for ${label}`);
      const source = readText(path);
      const cases = [...source.matchAll(/\b(?:it|test)(?:\.each)?\s*\(/g)].length;
      const tableDriven = /\.each\s*\(/.test(source);
      assert.ok(
        cases >= 3 || tableDriven,
        `${label}.test.ts has ${cases} test cases; needs at least 3 (trigger, no-trigger, edge)`,
      );
      assert.match(source, /expect\s*\(/, `${label}.test.ts must assert with expect()`);
    }
  });
});

/* ---------------------------------------------------------------------------------------------
 * Readiness module and shared derivation (REQ-F03-1, REQ-F03-4)
 * ------------------------------------------------------------------------------------------- */

describe('REQ-F03-1 — readiness.ts exports computeReadiness and reuses the shared derivation', () => {
  it('declares computeReadiness, imports the engine types and the shared derivePainLevel', () => {
    const path = join(ENGINE_SRC, 'readiness.ts');
    assert.ok(existsSync(path), 'missing src/readiness.ts');
    const source = readText(path);

    assert.match(
      source,
      /export\s+(?:function|const)\s+computeReadiness\b/,
      'readiness.ts must export computeReadiness',
    );
    assert.match(
      source,
      /import[\s\S]*?\bfrom\s*['"]\.\/types(?:\.ts)?['"]/,
      'readiness.ts must import the engine types from ./types',
    );
    assert.equal(
      /^\s*export\s+default\s/m.test(source),
      false,
      'readiness.ts must not add a default export',
    );

    const sharedDerivation = f03ProductionPaths().filter((file) => {
      const source = stripComments(readText(file));
      return /\bfrom\s*['"]@coach\/shared['"]/.test(source) && /\bderivePainLevel\b/.test(source);
    });
    assert.ok(
      sharedDerivation.length > 0,
      'derived pain must come from the shared derivePainLevel (readiness.ts / a rule / the helper)',
    );
  });
});

describe('REQ-F03-4 — R16 reuses the shared tip table and hardcodes no tip text', () => {
  it('reads REVIEW_TRANSLATION_EN.challenges[id].tip and keeps every shared tip out of F03 source', () => {
    const r16Source = readText(join(RULES_DIR, 'r16-challenge-pattern.ts'));
    assert.match(r16Source, /\bREVIEW_TRANSLATION_EN\b/, 'R16 must read the shared translation');
    assert.match(r16Source, /\.challenges\b/, 'R16 must read challenges from the shared table');
    assert.match(r16Source, /\.tip\b/, 'R16 must read the challenge tip');

    const translation = readText(SHARED_TRANSLATION);
    const tips = [...translation.matchAll(/tip:\s*'([^']+)'/g)].map((match) => match[1]);
    assert.ok(tips.length >= 15, `expected the shared run-challenge tips, found ${tips.length}`);

    for (const file of f03ProductionPaths()) {
      const source = stripComments(readText(file));
      for (const tip of tips) {
        assert.equal(
          source.includes(tip),
          false,
          `${file} hardcodes a shared tip text (no duplicate tip table allowed): ${tip}`,
        );
      }
    }
  });
});

/* ---------------------------------------------------------------------------------------------
 * Purity and thresholds (REQ-F03-10, REQ-F03-12; AC-F03-8)
 * ------------------------------------------------------------------------------------------- */

describe('REQ-F03-12 — F03 production source is pure', () => {
  it('imports only relative modules and the two workspace links', () => {
    const files = f03ProductionPaths();
    assert.ok(files.length >= 9, 'expected readiness.ts and the 8 rule modules');

    for (const path of files) {
      const source = readText(path);
      const specifiers = [
        ...source.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g),
        ...source.matchAll(/\bimport\s+['"]([^'"]+)['"]/g),
      ].map((match) => match[1]);

      for (const specifier of specifiers) {
        assert.ok(
          specifier.startsWith('./') ||
            specifier.startsWith('../') ||
            ['@coach/shared', '@coach/fitness'].includes(specifier),
          `${path} imports forbidden specifier ${specifier}`,
        );
      }

      for (const forbidden of ['node:', 'zod', 'dexie', 'hono', 'vitest']) {
        assert.equal(
          new RegExp(`from\\s+['"]${forbidden.replace('/', '\\/')}`).test(source),
          false,
          `${path} must not import ${forbidden}`,
        );
      }
      assert.equal(/\brequire\s*\(/.test(source), false, `${path} must not use require()`);
      assert.equal(
        /\bimport\s*\(\s*['"]/.test(source),
        false,
        `${path} must not use dynamic import()`,
      );
    }
  });

  it('reads no clock, randomness, I/O, DOM, network or logging and uses no any', () => {
    const forbiddenPatterns = [
      ['Date.', /\bDate\s*\./],
      ['new Date', /\bnew\s+Date\b/],
      ['Math.random', /\bMath\.random\b/],
      ['crypto', /\bcrypto\b/],
      ['fetch', /\bfetch\s*\(/],
      ['XMLHttpRequest', /\bXMLHttpRequest\b/],
      ['WebSocket', /\bWebSocket\b/],
      ['EventSource', /\bEventSource\b/],
      ['localStorage', /\blocalStorage\b/],
      ['sessionStorage', /\bsessionStorage\b/],
      ['indexedDB', /\bindexedDB\b/],
      ['window', /\bwindow\s*\./],
      ['document', /\bdocument\s*\./],
      ['console', /\bconsole\s*\./],
      ['process', /\bprocess\s*\./],
      ['any annotation', /:\s*any\b/],
      ['any cast', /\bas\s+any\b/],
      ['setTimeout', /\bsetTimeout\b/],
      ['setInterval', /\bsetInterval\b/],
    ];

    for (const path of f03ProductionPaths()) {
      const source = stripComments(readText(path));
      assert.ok(source.includes('export'), `${path} must still expose its code after stripping`);
      for (const [label, pattern] of forbiddenPatterns) {
        assert.equal(pattern.test(source), false, `${path} contains forbidden ${label}`);
      }
    }
  });
});

describe('REQ-F03-10 — thresholds come from ENGINE_CONFIG / the shared REVIEW_CONFIG', () => {
  it('reads ENGINE_CONFIG and never re-declares or copies a shared review threshold', () => {
    const files = f03ProductionPaths();

    const configImporters = files.filter((path) =>
      /import\s*(?:type\s*)?\{[^}]*\bENGINE_CONFIG\b[^}]*\}\s*from\s*['"](?:\.\/|\.\.\/)config(?:\.ts)?['"]/s.test(
        readText(path),
      ),
    );
    assert.ok(
      configImporters.length > 0,
      'an F03 production module must import ENGINE_CONFIG from the engine config',
    );

    const sharedThresholdKeys = [
      'lateReviewMaxDays',
      'painSeverityMin',
      'niggleMax',
      'sameAreaDays',
      'repeatCount',
      'tipCooldownDays',
      'rirProgressMin',
      'extraSetsMin',
      'rirAddSetMin',
      'maxSetsDefault',
      'upperStepKg',
      'lowerStepKg',
      'reduceWeightPct',
      'loadRatioAmber',
      'soreRed',
      'lowFeel',
    ];

    for (const path of files) {
      const source = stripComments(readText(path));
      assert.equal(
        /\b(?:const|let|var)\s+REVIEW_CONFIG\b/.test(source),
        false,
        `${path} must not re-declare REVIEW_CONFIG`,
      );
      assert.equal(
        /\b(?:const|let|var)\s+ENGINE_CONFIG\b/.test(source),
        false,
        `${path} must not re-declare ENGINE_CONFIG`,
      );
      for (const key of sharedThresholdKeys) {
        assert.equal(
          new RegExp(`\\b${key}\\s*:\\s*[0-9]`).test(source),
          false,
          `${path} duplicates the shared threshold ${key} as a literal`,
        );
      }
    }
  });
});

/* ---------------------------------------------------------------------------------------------
 * Barrel (REQ-F03-11, AC-F03-8)
 * ------------------------------------------------------------------------------------------- */

describe('REQ-F03-11 — the barrel adds only computeReadiness and its types', () => {
  const barrel = readText(join(ENGINE_SRC, 'index.ts'));

  it('exports exactly the nine F01 + F03 + F04 runtime names and only RULES from ./rules/registry', () => {
    const runtime = [...barrel.matchAll(/^export\s+\{([^}]*)\}\s+from/gm)]
      .flatMap((match) => match[1].split(','))
      .map((name) => name.trim())
      .filter((name) => name.length > 0)
      .sort();

    assert.deepStrictEqual(runtime, [...EXPECTED_BARREL_RUNTIME].sort());
    assert.match(
      barrel,
      /^export\s+\{[^}]*\bcomputeReadiness\b[^}]*\}\s+from\s+['"]\.\/readiness['"]/m,
      'the barrel must re-export computeReadiness from ./readiness',
    );
    const ruleModules = [
      ...barrel.matchAll(
        /^export\s+(?:type\s+)?\{([^}]*)\}\s+from\s+['"](\.\/rules\/[^'"]+)['"]/gm,
      ),
    ];
    assert.equal(ruleModules.length, 1, 'the barrel must re-export exactly one ./rules module');
    assert.equal(
      ruleModules[0][2],
      './rules/registry',
      'the only ./rules re-export must be ./rules/registry',
    );
    assert.deepStrictEqual(
      ruleModules[0][1]
        .split(',')
        .map((name) => name.trim())
        .filter((name) => name.length > 0),
      ['RULES'],
      'the ./rules/registry re-export must carry only RULES (no individual rule object)',
    );
    assert.deepStrictEqual(
      [...new Set([...barrel.matchAll(/['"](\.\/rules\/[^'"]+)['"]/g)].map((match) => match[1]))],
      ['./rules/registry'],
      'no other ./rules module may be referenced by the barrel',
    );
    assert.equal(/^\s*export\s+default\s/m.test(barrel), false, 'no default export allowed');
    assert.equal(/^\s*import\s/m.test(barrel), false, 'the barrel must not import anything');
  });

  it('keeps the type-only ./types re-export exact and covers computeReadiness in index.test.ts', () => {
    const typesSource = readText(join(ENGINE_SRC, 'types.ts'));
    const declaredTypes = [...typesSource.matchAll(/^export\s+(?:type|interface)\s+(\w+)/gm)]
      .map((match) => match[1])
      .sort();
    const barrelTypes = [
      ...barrel.matchAll(/^export\s+type\s+\{([^}]*)\}\s+from\s+['"]\.\/types['"]/gm),
    ]
      .flatMap((match) => match[1].split(','))
      .map((name) => name.trim())
      .filter((name) => name.length > 0)
      .sort();

    assert.deepStrictEqual(barrelTypes, declaredTypes);
    for (const required of ['ReadinessReason', 'ReadinessResult', 'ReadinessStatus']) {
      assert.ok(barrelTypes.includes(required), `missing readiness type export ${required}`);
    }

    const barrelTest = readText(join(ENGINE_SRC, 'index.test.ts'));
    assert.match(barrelTest, /\bcomputeReadiness\b/, 'index.test.ts must cover computeReadiness');
    assert.match(barrelTest, /expect\s*\(/, 'index.test.ts must assert with expect()');
  });
});
