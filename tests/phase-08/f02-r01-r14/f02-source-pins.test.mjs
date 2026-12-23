/**
 * Phase 08 F02 — QA source pins (REQ-F02-1, REQ-F02-2, REQ-F02-11; AC-F02-1, AC-F02-6,
 * AC-F02-7; DR-95, DR-97, DR-98).
 *
 * Static, durable checks over the delivered rules tree:
 * - the fourteen `rNN-*.ts` rule pairs (+ optional `rule-helpers{,.test}.ts`) and nothing
 *   else under `packages/coach-engine/src/rules`, with `src` gaining only that directory;
 * - every rule module exports its `R01`…`R14` `Rule` object with the exact `id`, `code`,
 *   non-empty string `why` and an `evaluate`, importing `Rule` from `../types`;
 * - production rules source is pure: no clock, randomness, I/O, DOM, network, logging,
 *   `any`, node builtins, zod or third-party imports;
 * - thresholds come from the shared `ENGINE_CONFIG` (`../config`) — directly or through
 *   `./rule-helpers` — and `REVIEW_CONFIG` is never re-declared;
 * - the coach-engine barrel is unchanged in F02 (no rule export, no `./rules` re-export);
 *   Phase 08 F04 later adds exactly `RULES` from `./rules/registry` (REQ-F04-4).
 *
 * The existing `tests/f01/workspace-contract.test.mjs` coach-engine `src` file-set arm is
 * pre-authorized for a separate additive extension (F02 card, "Pre-authorized QA Pins");
 * this guard pins the F02 rules tree without editing that F01 file.
 *
 * Deterministic, read-only, no network.
 * Run: node --test tests/phase-08/f02-r01-r14/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const ENGINE_SRC = join(REPO_ROOT, 'packages', 'coach-engine', 'src');
const RULES_DIR = join(ENGINE_SRC, 'rules');

/** [id, snake_code, module basename] — the exact F02 contract (REQ-F02-1). */
const RULE_FILES = [
  ['R01', 'volume_jump', 'r01-volume-jump'],
  ['R02', 'missed_quality', 'r02-missed-quality'],
  ['R03', 'missed_long', 'r03-missed-long'],
  ['R04', 'easy_hr_high', 'r04-easy-hr-high'],
  ['R05', 'quality_too_slow', 'r05-quality-too-slow'],
  ['R06', 'easy_too_fast', 'r06-easy-too-fast'],
  ['R07', 'high_rpe', 'r07-high-rpe'],
  ['R08', 'pain', 'r08-pain'],
  ['R09', 'fueling_reminder', 'r09-fueling-reminder'],
  ['R10', 'strength_conflict', 'r10-strength-conflict'],
  ['R11', 'readiness_check', 'r11-readiness-check'],
  ['R12', 'easy_trend', 'r12-easy-trend'],
  ['R13', 'back_to_back', 'r13-back-to-back'],
  ['R14', 'stale_fitness', 'r14-stale-fitness'],
];

// Phase 08 F03 (DR-103 authorization, exact/stricter): the flat src set is F01's 11 files
// plus the `readiness{,.test}.ts` pair (REQ-F03-1), 13 files total. Phase 08 F04 (F04 card
// pre-authorized pin): the flat src set gains `evaluate{,.test}.ts` (REQ-F04-2), 15 files.
const F01_SRC_FILES = [
  'adjustment-apply.test.ts',
  'adjustment-apply.ts',
  'adjustment-propose.test.ts',
  'adjustment-propose.ts',
  'adjustment-validate.test.ts',
  'adjustment-validate.ts',
  'config.test.ts',
  'config.ts',
  'evaluate.test.ts',
  'evaluate.ts',
  'index.test.ts',
  'index.ts',
  'readiness.test.ts',
  'readiness.ts',
  'types.ts',
];

// Phase 08 F03 (DR-103 authorization, exact/stricter): the barrel gains `computeReadiness`
// (REQ-F03-11). Phase 08 F04 (F04 card pre-authorized pin): the barrel gains `evaluate` and
// `RULES` (REQ-F04-4), so the exact runtime surface is nine names.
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

/** The delivered F03 rule modules (REQ-F03-2) — added to the exact rules inventory. */
const F03_RULE_FILES = [
  'r15-pain-escalation',
  'r16-challenge-pattern',
  'r17-skip-pattern',
  'r18-strength-progress',
  'r19-strength-add-set',
  'r20-strength-overreach',
  'r21-strength-to-run-conflict',
  'r22-low-feel-streak',
];

const HELPER_FILES = [
  'rule-helpers.ts',
  'rule-helpers.test.ts',
  'strength-helpers.ts',
  'strength-helpers.test.ts',
];

function readText(path) {
  return readFileSync(path, 'utf8');
}

/**
 * Remove `//` and block comments while keeping string/template literals intact, so the
 * purity scan below inspects executable source only. Prose such as `trailing "last 7
 * days" window.` in a doc comment is not a DOM reference; real `window.` code stays.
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

/** All production (non-test) `.ts` files under `src/rules` (empty until F02 lands). */
function rulesProductionFiles() {
  if (!existsSync(RULES_DIR)) {
    return [];
  }
  return listFiles(RULES_DIR)
    .filter(
      (entry) => entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts'),
    )
    .map((entry) => entry.name)
    .sort();
}

describe('REQ-F02-1 — rules tree inventory (AC-F02-1, AC-F02-7)', () => {
  it('holds the exact 50-file rules inventory: 22 rule pairs (F02 14 + F03 8) plus the two helper pairs and the F04 registry pair', () => {
    assert.ok(existsSync(RULES_DIR), 'packages/coach-engine/src/rules must exist');

    const entries = listFiles(RULES_DIR);
    assert.deepStrictEqual(
      entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name),
      [],
      'packages/coach-engine/src/rules must stay flat',
    );

    const names = entries
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .sort();
    const required = [
      ...RULE_FILES.flatMap(([, , base]) => [`${base}.ts`, `${base}.test.ts`]),
      ...F03_RULE_FILES.flatMap((base) => [`${base}.ts`, `${base}.test.ts`]),
      ...HELPER_FILES,
      'registry.ts',
      'registry.test.ts',
    ];

    for (const file of required) {
      assert.ok(names.includes(file), `missing delivered file src/rules/${file}`);
    }

    const extras = names.filter((name) => !required.includes(name));
    assert.deepStrictEqual(extras, [], `unexpected files in src/rules: ${extras.join(', ')}`);
    assert.deepStrictEqual(names, [...required].sort(), 'src/rules exact 50-file inventory');
  });

  it('leaves the F01 + F03 + F04 flat src file set exact and adds only the rules directory', () => {
    const entries = listFiles(ENGINE_SRC);
    assert.deepStrictEqual(
      entries
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort(),
      ['rules'],
      'packages/coach-engine/src may gain only src/rules',
    );
    assert.deepStrictEqual(
      entries
        .filter((entry) => entry.isFile())
        .map((entry) => entry.name)
        .sort(),
      [...F01_SRC_FILES].sort(),
      'the flat src file set must stay the exact 15-file F01 + F03 + F04 list',
    );
  });

  it('gives every rule a colocated test with at least 3 cases (trigger, no-trigger, edge)', () => {
    for (const [, , base] of RULE_FILES) {
      const path = join(RULES_DIR, `${base}.test.ts`);
      assert.ok(existsSync(path), `missing colocated test ${base}.test.ts`);
      const source = readText(path);
      const cases = [...source.matchAll(/\b(?:it|test)(?:\.each)?\s*\(/g)].length;
      const tableDriven = /\.each\s*\(/.test(source);
      assert.ok(
        cases >= 3 || tableDriven,
        `${base}.test.ts has ${cases} test cases; needs at least 3 (trigger, no-trigger, edge)`,
      );
      assert.match(source, /expect\s*\(/, `${base}.test.ts must assert with expect()`);
    }
  });
});

describe('REQ-F02-1 / REQ-F02-11 — every rule file exports its Rule object (id, code, why, evaluate)', () => {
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

describe('REQ-F02-2 — production rules source is pure (AC-F02-6)', () => {
  const productionFiles = rulesProductionFiles();

  it('imports only relative modules and the two workspace links', () => {
    assert.ok(productionFiles.length >= 14, 'expected the 14 production rule modules');

    for (const file of productionFiles) {
      const source = readText(join(RULES_DIR, file));
      const specifiers = [
        ...source.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g),
        ...source.matchAll(/\bimport\s+['"]([^'"]+)['"]/g),
      ].map((match) => match[1]);

      for (const specifier of specifiers) {
        assert.ok(
          specifier.startsWith('./') ||
            specifier.startsWith('../') ||
            ['@coach/shared', '@coach/fitness'].includes(specifier),
          `${file} imports forbidden specifier ${specifier}`,
        );
      }

      for (const forbidden of ['node:', 'zod', 'dexie', 'hono', 'vitest']) {
        assert.equal(
          new RegExp(`from\\s+['"]${forbidden.replace('/', '\\/')}`).test(source),
          false,
          `${file} must not import ${forbidden}`,
        );
      }
      assert.equal(/\brequire\s*\(/.test(source), false, `${file} must not use require()`);
      assert.equal(
        /\bimport\s*\(\s*['"]/.test(source),
        false,
        `${file} must not use dynamic import()`,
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

    for (const file of rulesProductionFiles()) {
      const raw = readText(join(RULES_DIR, file));
      const source = stripComments(raw);
      assert.ok(
        source.includes('export'),
        `${file} must still expose its code after comment stripping`,
      );
      for (const [label, pattern] of forbiddenPatterns) {
        assert.equal(pattern.test(source), false, `${file} contains forbidden ${label}`);
      }
    }
  });
});

describe('REQ-F02-2 — thresholds come from ENGINE_CONFIG / shared REVIEW_CONFIG', () => {
  const productionFiles = rulesProductionFiles();

  it('imports ENGINE_CONFIG in the rules tree and never re-declares REVIEW_CONFIG or ENGINE_CONFIG', () => {
    const importers = productionFiles.filter((file) =>
      /import\s*(?:type\s*)?\{[^}]*\bENGINE_CONFIG\b[^}]*\}\s*from\s*['"]\.\.\/config(?:\.ts)?['"]/s.test(
        readText(join(RULES_DIR, file)),
      ),
    );
    assert.ok(importers.length > 0, 'some production rule module must import ENGINE_CONFIG');

    for (const file of productionFiles) {
      const source = readText(join(RULES_DIR, file));
      assert.equal(
        /\b(?:const|let|var)\s+REVIEW_CONFIG\b/.test(source),
        false,
        `${file} must not re-declare REVIEW_CONFIG`,
      );
      assert.equal(
        /\b(?:const|let|var)\s+ENGINE_CONFIG\b/.test(source),
        false,
        `${file} must not re-declare ENGINE_CONFIG`,
      );
      assert.equal(
        /\blateReviewMaxDays\s*[:=]/.test(source),
        false,
        `${file} must not duplicate a shared review threshold`,
      );
      assert.equal(
        /\bpainSeverityMin\s*[:=]/.test(source),
        false,
        `${file} must not duplicate a shared review threshold`,
      );
    }
  });

  it('keeps every rule module inside the rules tree (no config or shared file is edited by F02)', () => {
    // The only production modules carrying thresholds are the rules themselves: the shared
    // REVIEW_CONFIG is imported from '@coach/shared' and ENGINE_CONFIG from '../config', so a
    // copied threshold constant (`lateReviewMaxDays`, `painSeverityMin`, `reduceWeightPct`)
    // would show up as a local literal in a rule file and fail above.
    for (const file of productionFiles) {
      const source = readText(join(RULES_DIR, file));
      assert.equal(
        /\breduceWeightPct\s*[:=]/.test(source),
        false,
        `${file} must not duplicate the shared reduceWeightPct threshold`,
      );
      assert.equal(
        /\bmaxSetsDefault\s*[:=]/.test(source),
        false,
        `${file} must not duplicate the shared maxSetsDefault threshold`,
      );
    }
  });
});

describe('REQ-F02-1 / AC-F02-7 — the coach-engine barrel stays an F01 barrel (no rule export in F02)', () => {
  const barrel = readText(join(ENGINE_SRC, 'index.ts'));

  it('exports exactly the nine F01 + F03 + F04 runtime names and only RULES from ./rules/registry', () => {
    const runtime = [...barrel.matchAll(/^export\s+\{([^}]*)\}\s+from/gm)]
      .flatMap((match) => match[1].split(','))
      .map((name) => name.trim())
      .filter((name) => name.length > 0)
      .sort();

    assert.deepStrictEqual(runtime, [...EXPECTED_BARREL_RUNTIME].sort());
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
});
