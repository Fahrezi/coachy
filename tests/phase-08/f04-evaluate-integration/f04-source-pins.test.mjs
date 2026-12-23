/**
 * Phase 08 F04 — QA source, barrel, docs and purity pins (REQ-F04-1 .. REQ-F04-5,
 * REQ-F04-8; AC-F04-1, AC-F04-2, AC-F04-8, AC-F04-9; DR-95, DR-97, DR-98).
 *
 * Static, durable checks over the delivered F04 tree:
 * - the flat `src` file set is F01 + F03 (13 files) plus `evaluate{,.test}.ts` (15),
 *   and `src/rules` is the exact 50-file inventory (22 rule pairs + the two helper
 *   pairs + `registry{,.test}.ts`), flat, with nothing else;
 * - the barrel re-exports relative modules only, exactly the 8 contracted modules
 *   (`config`, type-only `types`, `adjustment-propose`, `adjustment-validate`,
 *   `adjustment-apply`, `readiness`, `evaluate`, `rules/registry`), with exactly the
 *   nine runtime names and no individual rule object;
 * - `evaluate.ts` runs `RULES` from `./rules/registry` and does not call
 *   `proposeAdjustment`/`validateAdjustment`/`applyAdjustment` (pass-through drafts);
 * - `rules/registry.ts` imports all 22 rule modules, exports the frozen `RULES` in
 *   index order and imports `Rule` from `../types`; evaluate/registry colocated tests
 *   exist with at least 3 cases each;
 * - every production file under `src`/`src/rules` is pure: relative + two workspace
 *   links only, no node builtin/zod/third-party, no clock, randomness, I/O, DOM,
 *   network, logging, `any`, require() or dynamic import();
 * - the F04 dev report documents the REQ-F04-3 draft pass-through contract and the
 *   DR-100 A `repeat_week` exemption.
 *
 * Deterministic, read-only, no network.
 * Run: node --test tests/phase-08/f04-evaluate-integration/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const ENGINE_SRC = join(REPO_ROOT, 'packages', 'coach-engine', 'src');
const RULES_DIR = join(ENGINE_SRC, 'rules');
const DEV_REPORT = join(
  REPO_ROOT,
  'docs',
  'reports',
  'phase-08',
  'features',
  'F04-evaluate-property-integration-dev-report.md',
);

const F01_FLAT_SRC = [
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

const F03_FLAT_SRC = ['readiness.test.ts', 'readiness.ts'];
const F04_FLAT_SRC = ['evaluate.test.ts', 'evaluate.ts'];
const EXPECTED_FLAT_SRC = [...F01_FLAT_SRC, ...F03_FLAT_SRC, ...F04_FLAT_SRC].sort();

const F02_RULE_BASES = [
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
];
const F03_RULE_BASES = [
  'r15-pain-escalation',
  'r16-challenge-pattern',
  'r17-skip-pattern',
  'r18-strength-progress',
  'r19-strength-add-set',
  'r20-strength-overreach',
  'r21-strength-to-run-conflict',
  'r22-low-feel-streak',
];
const RULE_BASES = [...F02_RULE_BASES, ...F03_RULE_BASES];
const HELPER_BASES = ['rule-helpers', 'strength-helpers'];
const EXPECTED_RULE_FILES = [
  ...RULE_BASES.flatMap((base) => [`${base}.ts`, `${base}.test.ts`]),
  ...HELPER_BASES.flatMap((base) => [`${base}.ts`, `${base}.test.ts`]),
  'registry.ts',
  'registry.test.ts',
].sort();

const EXPECTED_BARREL_MODULES = [
  './adjustment-apply',
  './adjustment-propose',
  './adjustment-validate',
  './config',
  './evaluate',
  './readiness',
  './rules/registry',
  './types',
];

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

/** Remove comments while keeping string/template literals intact. */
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

function productionPaths() {
  const flat = listFiles(ENGINE_SRC)
    .filter(
      (entry) => entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts'),
    )
    .map((entry) => join(ENGINE_SRC, entry.name));
  const rules = listFiles(RULES_DIR)
    .filter(
      (entry) => entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts'),
    )
    .map((entry) => join(RULES_DIR, entry.name));
  return [...flat, ...rules].sort();
}

/* ---------------------------------------------------------------------------------------------
 * Tree inventory (REQ-F04-1, REQ-F04-2)
 * ------------------------------------------------------------------------------------------- */

describe('REQ-F04-2 — exact F04 src inventory', () => {
  it('keeps the flat src set at the 15 F01+F03+F04 files and src/rules at the exact 50 files', () => {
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
      EXPECTED_FLAT_SRC,
      'flat src file set is F01 11 + F03 2 + F04 evaluate pair = 15',
    );

    const ruleEntries = listFiles(RULES_DIR);
    assert.deepStrictEqual(
      ruleEntries.filter((entry) => entry.isDirectory()).map((entry) => entry.name),
      [],
      'src/rules must stay flat',
    );
    const names = ruleEntries
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .sort();
    assert.deepStrictEqual(names, EXPECTED_RULE_FILES, 'src/rules exact 50-file inventory');
    assert.equal(names.length, 50, 'src/rules holds exactly 50 files');
  });
});

/* ---------------------------------------------------------------------------------------------
 * Barrel (REQ-F04-4, AC-F04-8)
 * ------------------------------------------------------------------------------------------- */

describe('REQ-F04-4 — final barrel surface', () => {
  const barrel = readText(join(ENGINE_SRC, 'index.ts'));

  it('re-exports exactly the 8 contracted relative modules and the 9 runtime names', () => {
    const modules = [
      ...new Set([...barrel.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)].map((match) => match[1])),
    ].sort();
    assert.deepStrictEqual(modules, [...EXPECTED_BARREL_MODULES].sort());

    const runtime = [...barrel.matchAll(/^export\s+\{([^}]*)\}\s+from/gm)]
      .flatMap((match) => match[1].split(','))
      .map((name) => name.trim())
      .filter((name) => name.length > 0)
      .sort();
    assert.deepStrictEqual(runtime, [...EXPECTED_BARREL_RUNTIME].sort());
    assert.equal(runtime.length, 9, 'exactly nine runtime exports');
    assert.equal(
      runtime.some((name) => /^R\d{2}$/.test(name)),
      false,
      'no individual rule export from the barrel',
    );
  });

  it('keeps relative re-exports only, no default/import and a type-only ./types re-export', () => {
    const statements = barrel
      .split(';')
      .map((statement) => statement.replace(/\s+/g, ' ').trim())
      .filter((statement) => statement.length > 0 && !statement.startsWith('//'));
    for (const statement of statements) {
      assert.match(
        statement,
        /^export\s+(?:type\s+)?(?:\*(?:\s+as\s+\w+)?|\{[^}]*\})\s+from\s+['"]\.\/[\w./-]+['"]$/,
        `unexpected barrel statement: ${statement}`,
      );
    }
    assert.equal(/^\s*export\s+default\s/m.test(barrel), false, 'no default export');
    assert.equal(/^\s*import\s/m.test(barrel), false, 'the barrel must not import anything');
    assert.equal(
      /export\s+(?!type\b)[^;]*\bfrom\s+['"]\.\/types['"]/.test(barrel),
      false,
      'types must be re-exported type-only',
    );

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
    for (const required of [
      'Rule',
      'RuleResult',
      'EvaluateContext',
      'EngineAdvice',
      'AdjustmentDraft',
    ]) {
      assert.ok(barrelTypes.includes(required), `missing type export ${required}`);
    }
    assert.match(
      barrel,
      /^export\s+\{[^}]*\bevaluate\b[^}]*\}\s+from\s+['"]\.\/evaluate['"]/m,
      'barrel must re-export evaluate from ./evaluate',
    );
    assert.match(
      barrel,
      /^export\s+\{[^}]*\bRULES\b[^}]*\}\s+from\s+['"]\.\/rules\/registry['"]/m,
      'barrel must re-export RULES from ./rules/registry',
    );
  });

  it('covers evaluate and RULES in index.test.ts with the exact nine-name surface', () => {
    const testSource = readText(join(ENGINE_SRC, 'index.test.ts'));
    assert.match(testSource, /from '\.\/index'/);
    assert.match(testSource, /\bevaluate\b/);
    assert.match(testSource, /\bRULES\b/);
    assert.match(testSource, /toEqual/);
    for (const name of EXPECTED_BARREL_RUNTIME) {
      assert.ok(testSource.includes(name), `index.test.ts must name ${name}`);
    }
  });
});

/* ---------------------------------------------------------------------------------------------
 * F04 modules and colocated tests (REQ-F04-1, REQ-F04-2, REQ-F04-5)
 * ------------------------------------------------------------------------------------------- */

describe('REQ-F04-2 — evaluate.ts is a pure pass-through over RULES', () => {
  it('exports evaluate, imports RULES from ./rules/registry and never normalizes/validates drafts', () => {
    const path = join(ENGINE_SRC, 'evaluate.ts');
    assert.ok(existsSync(path), 'missing src/evaluate.ts');
    const source = readText(path);
    assert.match(source, /export\s+function\s+evaluate\s*\(/);
    assert.match(source, /\bRULES\b/);
    assert.match(source, /from\s+['"]\.\/rules\/registry['"]/);
    assert.match(source, /from\s+['"]\.\/types['"]/);
    assert.equal(/^\s*export\s+default\s/m.test(source), false, 'no default export');
    const code = stripComments(source);
    for (const forbidden of ['proposeAdjustment', 'validateAdjustment', 'applyAdjustment']) {
      assert.equal(
        new RegExp(`\\b${forbidden}\\b`).test(code),
        false,
        `evaluate.ts must not call ${forbidden} (drafts are returned unchanged; validation is the caller's step)`,
      );
    }
    assert.match(
      code,
      /rule\.evaluate\s*\(\s*context\s*,\s*newActivity\s*\)/,
      'evaluate.ts must call each rule with the same context and newActivity',
    );
  });

  it('evaluate.test.ts and registry.test.ts exist with at least 3 expect() cases each', () => {
    for (const file of ['evaluate.test.ts', 'rules/registry.test.ts']) {
      const path = join(ENGINE_SRC, file);
      assert.ok(existsSync(path), `missing colocated test ${file}`);
      const source = readText(path);
      const cases = [...source.matchAll(/\b(?:it|test)(?:\.each)?\s*\(/g)].length;
      assert.ok(cases >= 3, `${file} has ${cases} cases; needs at least 3`);
      assert.match(source, /expect\s*\(/, `${file} must assert with expect()`);
    }
    const evaluateTest = readText(join(ENGINE_SRC, 'evaluate.test.ts'));
    assert.match(evaluateTest, /\bevaluate\b/);
    assert.match(evaluateTest, /\bRULES\b/);
    assert.match(evaluateTest, /RangeError/);
  });
});

describe('REQ-F04-1 — registry.ts holds all 22 rule modules in id order', () => {
  it('imports every R01-R22 module, exports frozen RULES and imports Rule from ../types', () => {
    const path = join(RULES_DIR, 'registry.ts');
    assert.ok(existsSync(path), 'missing src/rules/registry.ts');
    const source = readText(path);
    assert.match(source, /export\s+const\s+RULES\b/);
    assert.match(source, /Object\.freeze\s*\(/);
    assert.match(source, /import[^;]*\bRule\b[^;]*from\s*['"]\.\.\/types(?:\.ts)?['"]/s);
    assert.equal(/^\s*export\s+default\s/m.test(source), false, 'no default export');
    for (const base of RULE_BASES) {
      assert.match(
        source,
        new RegExp(`from\\s+['"]\\./${base}['"]`),
        `registry.ts must import ./${base}`,
      );
    }
    for (const id of ['R01', 'R14', 'R15', 'R22']) {
      assert.match(source, new RegExp(`\\b${id}\\b`), `registry.ts must name ${id}`);
    }
  });
});

/* ---------------------------------------------------------------------------------------------
 * Production purity (REQ-F04-8, AC-F04-9)
 * ------------------------------------------------------------------------------------------- */

describe('REQ-F04-8 — coach-engine production source is pure', () => {
  it('imports only relative modules and the two workspace links, with no node/zod/third-party', () => {
    const files = productionPaths();
    assert.ok(files.length >= 15, `expected the production modules, found ${files.length}`);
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
    for (const path of productionPaths()) {
      const source = stripComments(readText(path));
      assert.ok(source.includes('export'), `${path} must still expose its code after stripping`);
      for (const [label, pattern] of forbiddenPatterns) {
        assert.equal(pattern.test(source), false, `${path} contains forbidden ${label}`);
      }
    }
  });
});

/* ---------------------------------------------------------------------------------------------
 * Docs pin (REQ-F04-3 pass-through documentation, B-08-04 exemption)
 * ------------------------------------------------------------------------------------------- */

describe('REQ-F04-3 / B-08-04 — F04 dev report documents the pass-through and repeat_week exemption', () => {
  it('exists and records evaluate returning rule drafts unchanged with validateAdjustment as caller step', () => {
    assert.ok(existsSync(DEV_REPORT), `missing F04 dev report ${DEV_REPORT}`);
    const report = readText(DEV_REPORT);
    assert.match(report, /evaluate/i);
    assert.match(report, /\bRULES\b/);
    assert.match(report, /\bvalidateAdjustment\b/);
    assert.match(report, /\bproposeAdjustment\b/);
    assert.match(report, /unchanged/i);
    assert.match(report, /pass-through|pass through/i);
    assert.match(report, /repeat_week/);
    assert.match(report, /exempt/i);
    assert.match(report, /nine|9-name/i);
    assert.match(report, /10,000/);
  });
});
