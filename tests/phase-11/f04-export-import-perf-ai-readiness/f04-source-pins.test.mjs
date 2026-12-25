/**
 * Phase 11 F04 — AI-readiness source pins (AC-F04-3 items 1 and 4; REQ-F04-4; DR-133 B7).
 *
 * Static scans over the M1 production source and manifests:
 * - no module writes `source: 'ai'` (or the card/roadmap spelling `'rule'`); the frozen
 *   `'engine' | 'ai'` schema branch lives only in the two domain schema modules and every
 *   `source: 'engine'` assignment is at an allow-listed producer site;
 * - `proposeAdjustment` is defined once, exported once by the barrel and has **zero** production
 *   call sites (measured: the M1 rule path uses `makeDraft` in `evaluate`, DR-105);
 * - `writeAdjustmentRecord` is defined once in `advice/store.ts`, is the only writer of the
 *   `adjustments` collection, and every call site is in `advice/engine.ts`;
 * - every rule-produced draft uses `makeDraft` in `rule-helpers.ts` (no rule builds a source
 *   literal);
 * - `FLAGS.ai_coach` is false and frozen, no other production module mentions it, no AI route;
 * - no AI provider dependency in any manifest/lockfile, no gateway URL, no CSP gateway mention;
 * - storage stays on the 14 collections at schema version 2 (no readiness collection/migration).
 *
 * Run: node --test --test-concurrency=1 tests/phase-11/f04-export-import-perf-ai-readiness/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');

const PRODUCTION_ROOTS = [
  'apps/web/src',
  'apps/api/src',
  'packages/shared/src',
  'packages/coach-engine/src',
  'packages/fitness/src',
  'packages/planner/src',
  'packages/storage/src',
  'packages/agent/src',
];

/** Remove // and block comments while keeping string/template literals intact. */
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

function listFiles(dir, prefix = '') {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const relative = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
      return entry.isDirectory() ? listFiles(path.join(dir, entry.name), relative) : [relative];
    })
    .sort();
}

/** Every non-test production module across the workspace, with its comment-stripped source. */
function productionModules() {
  const modules = [];
  for (const root of PRODUCTION_ROOTS) {
    const fullRoot = path.join(repoRoot, root);
    if (!existsSync(fullRoot)) {
      continue;
    }
    for (const file of listFiles(fullRoot, root)) {
      if (!/\.(?:ts|tsx)$/.test(file) || /\.test\.(?:ts|tsx)$/.test(file)) {
        continue;
      }
      modules.push({
        relative: file,
        source: stripComments(readFileSync(path.join(repoRoot, file), 'utf8')),
      });
    }
  }
  return modules;
}

const modules = productionModules();

function modulesMatching(pattern) {
  return modules
    .filter((module) => pattern.test(module.source))
    .map((module) => module.relative)
    .sort();
}

function occurrences(pattern) {
  const globalPattern = pattern.global ? pattern : new RegExp(pattern.source, `${pattern.flags}g`);
  return modules
    .map((module) => ({
      relative: module.relative,
      count: [...module.source.matchAll(globalPattern)].length,
    }))
    .filter((entry) => entry.count > 0)
    .sort((left, right) => left.relative.localeCompare(right.relative));
}

function readSource(relative) {
  return stripComments(readFileSync(path.join(repoRoot, relative), 'utf8'));
}

function readJson(relative) {
  return JSON.parse(readFileSync(path.join(repoRoot, relative), 'utf8'));
}

describe('AI-readiness item 1 — source values in M1 production code', () => {
  it("no production module writes source 'ai' (or 'rule'); the schema branch lives only in the two domain schemas", () => {
    const sourceAi = modulesMatching(/\bsource\s*(?:===|!==|:)\s*['"]ai['"]/);
    assert.deepStrictEqual(sourceAi, [
      'packages/shared/src/domain/adjustment.ts',
      'packages/shared/src/domain/advice.ts',
    ]);
    for (const relative of sourceAi) {
      const source = readSource(relative);
      assert.match(source, /ruleId must be null when source is ai/);
      assert.match(source, /z\.enum\(\['engine', 'ai'\]\)/);
    }

    const sourceRule = modulesMatching(/\bsource\s*(?:===|!==|:)\s*['"]rule['"]/);
    assert.deepStrictEqual(sourceRule, [], "the card's 'rule' spelling is never written");

    const enumSites = modulesMatching(/z\.enum\(\['engine', 'ai'\]\)/);
    assert.deepStrictEqual(enumSites, [
      'packages/shared/src/domain/adjustment.ts',
      'packages/shared/src/domain/advice.ts',
    ]);

    // Every actual `source: 'engine'` assignment/type site is an allow-listed producer site:
    // the web engine boundary, its colocated test fixture module, the engine-normalized draft
    // default, the rule draft builder and the engine draft type literal.
    const engineSites = modulesMatching(/\bsource\s*:\s*'engine'/);
    assert.deepStrictEqual(engineSites, [
      'apps/web/src/advice/engine.ts',
      'apps/web/src/dashboard/fixtures.ts',
      'packages/coach-engine/src/adjustment-validate.ts',
      'packages/coach-engine/src/rules/rule-helpers.ts',
      'packages/coach-engine/src/types.ts',
    ]);
  });
});

describe('AI-readiness item 4 — one proposal function and one adjustment writer', () => {
  it('proposeAdjustment is defined once, exported once, and the measured production call-site set is empty (DR-105)', () => {
    assert.deepStrictEqual(modulesMatching(/export\s+function\s+proposeAdjustment\s*\(/), [
      'packages/coach-engine/src/adjustment-propose.ts',
    ]);
    assert.deepStrictEqual(modulesMatching(/\bproposeAdjustment\b/), [
      'packages/coach-engine/src/adjustment-propose.ts',
      'packages/coach-engine/src/index.ts',
    ]);
    assert.match(
      readSource('packages/coach-engine/src/index.ts'),
      /export\s+\{\s*proposeAdjustment\s*\}\s+from\s+'\.\/adjustment-propose';/,
    );

    // Measured: the only `proposeAdjustment(` occurrence is its own definition line; no
    // production module calls it (the M1 rule drafts are produced by makeDraft and returned
    // unchanged by evaluate — DR-105). Any second proposal entry point fails the exact set.
    const callSites = occurrences(/\bproposeAdjustment\s*\(/);
    assert.deepStrictEqual(callSites, [
      { relative: 'packages/coach-engine/src/adjustment-propose.ts', count: 1 },
    ]);

    const otherProposalFunctions = modulesMatching(
      /export\s+(?:async\s+)?function\s+\w*propose\w*\s*\(/,
    );
    assert.deepStrictEqual(otherProposalFunctions, [
      'packages/coach-engine/src/adjustment-propose.ts',
    ]);
  });

  it('every rule-produced draft uses makeDraft in rule-helpers; no rule module builds a source literal', () => {
    assert.deepStrictEqual(modulesMatching(/export\s+function\s+makeDraft\s*\(/), [
      'packages/coach-engine/src/rules/rule-helpers.ts',
    ]);

    const ruleModules = listFiles(
      path.join(repoRoot, 'packages/coach-engine/src/rules'),
      'packages/coach-engine/src/rules',
    ).filter((file) => /\/r\d+-[a-z0-9-]+\.ts$/.test(file));
    assert.equal(ruleModules.length, 22, '22 rule modules');

    const usingMakeDraft = ruleModules.filter((file) =>
      /\bmakeDraft\s*\(/.test(stripComments(readFileSync(path.join(repoRoot, file), 'utf8'))),
    );
    assert.deepStrictEqual(usingMakeDraft, [
      'packages/coach-engine/src/rules/r01-volume-jump.ts',
      'packages/coach-engine/src/rules/r02-missed-quality.ts',
      'packages/coach-engine/src/rules/r03-missed-long.ts',
      'packages/coach-engine/src/rules/r05-quality-too-slow.ts',
      'packages/coach-engine/src/rules/r08-pain.ts',
      'packages/coach-engine/src/rules/r15-pain-escalation.ts',
      'packages/coach-engine/src/rules/r17-skip-pattern.ts',
      'packages/coach-engine/src/rules/r18-strength-progress.ts',
      'packages/coach-engine/src/rules/r19-strength-add-set.ts',
      'packages/coach-engine/src/rules/r20-strength-overreach.ts',
      'packages/coach-engine/src/rules/r21-strength-to-run-conflict.ts',
      'packages/coach-engine/src/rules/r22-low-feel-streak.ts',
    ]);

    const sourceInRules = modulesMatching(/(?:^|\n)\s*source\s*:\s*['"]/).filter((relative) =>
      relative.startsWith('packages/coach-engine/src/rules/'),
    );
    assert.deepStrictEqual(sourceInRules, ['packages/coach-engine/src/rules/rule-helpers.ts']);
  });

  it('writeAdjustmentRecord is defined once in advice/store.ts and is the only writer of the adjustments collection', () => {
    assert.deepStrictEqual(
      modulesMatching(/export\s+async\s+function\s+writeAdjustmentRecord\s*\(/),
      ['apps/web/src/advice/store.ts'],
    );
    assert.deepStrictEqual(modulesMatching(/\bwriteAdjustmentRecord\b/), [
      'apps/web/src/advice/engine.ts',
      'apps/web/src/advice/store.ts',
    ]);
    const calls = occurrences(/\bwriteAdjustmentRecord\s*\(/);
    assert.deepStrictEqual(calls, [
      { relative: 'apps/web/src/advice/engine.ts', count: 4 },
      { relative: 'apps/web/src/advice/store.ts', count: 1 },
    ]);

    // No production module writes the adjustments collection directly (only the single writer).
    const directWrites = occurrences(
      /\b(?:adapter|services\.adapter)\.write\(\s*(?:ADJUSTMENTS_COLLECTION|['"]adjustments['"])/,
    );
    assert.deepStrictEqual(directWrites, [{ relative: 'apps/web/src/advice/store.ts', count: 1 }]);
  });
});

describe('AI-readiness — ai_coach false, no AI surface, no gateway, no AI dependency', () => {
  it('FLAGS.ai_coach is false and frozen, no other production module mentions ai_coach, and there is no AI route', () => {
    const flags = readSource('apps/web/src/config/flags.ts');
    assert.match(flags, /export const FLAGS = Object\.freeze\(\{ ai_coach: false \}\)/);
    assert.doesNotMatch(flags, /ai_coach:\s*true/);

    assert.deepStrictEqual(modulesMatching(/\bai_coach\b/), ['apps/web/src/config/flags.ts']);

    const aiRouteTokens = modulesMatching(
      /['"`]\/(?:coach(?:\/token)?|ai|api\/(?:ai|coach|chat))['"`]|path\s*=\s*['"]\/(?:coach|ai)['"]/,
    );
    assert.deepStrictEqual(aiRouteTokens, []);
  });

  it('no AI provider dependency in any manifest or lockfile and no gateway URL or CSP gateway mention', () => {
    const manifests = ['package.json'];
    for (const parent of ['apps', 'packages']) {
      for (const entry of readdirSync(path.join(repoRoot, parent), { withFileTypes: true })) {
        if (!entry.isDirectory()) {
          continue;
        }
        const candidate = `${parent}/${entry.name}/package.json`;
        if (existsSync(path.join(repoRoot, candidate))) {
          manifests.push(candidate);
        }
      }
    }
    const providerPattern =
      /openai|anthropic|generativelanguage|generative-ai|gemini|langchain|cohere|mistral|ollama|@ai-sdk|huggingface/i;
    for (const manifestPath of manifests) {
      const manifest = readJson(manifestPath);
      const names = [
        ...Object.keys(manifest.dependencies ?? {}),
        ...Object.keys(manifest.devDependencies ?? {}),
        ...Object.keys(manifest.optionalDependencies ?? {}),
        ...Object.keys(manifest.peerDependencies ?? {}),
      ];
      for (const name of names) {
        assert.equal(providerPattern.test(name), false, `AI dependency ${name} in ${manifestPath}`);
      }
    }

    const lockfile = readFileSync(path.join(repoRoot, 'pnpm-lock.yaml'), 'utf8');
    assert.equal(
      providerPattern.test(lockfile),
      false,
      'no AI provider package resolves in the lockfile',
    );

    const gatewayTokens =
      /\bgateway\b|openai|anthropic|generativelanguage|\bgemini\b|\/coach\/token|\/api\/(?:ai|coach|chat)/i;
    assert.deepStrictEqual(
      modulesMatching(gatewayTokens),
      [],
      'production source carries no gateway URL or AI provider string',
    );

    const cspTokens = /content-security-policy|connect-src/i;
    assert.deepStrictEqual(
      modulesMatching(cspTokens),
      [],
      'production source mentions no CSP gateway',
    );
    const html = readFileSync(path.join(repoRoot, 'apps/web/index.html'), 'utf8');
    assert.equal(cspTokens.test(html), false, 'index.html defines no CSP gateway');
    assert.equal(gatewayTokens.test(html), false, 'index.html carries no gateway URL');
  });

  it('storage stays on the 14 collections at schema version 2 with no readiness collection or migration', () => {
    const types = readFileSync(path.join(repoRoot, 'packages/storage/src/types.ts'), 'utf8');
    const schema = readFileSync(path.join(repoRoot, 'packages/storage/src/schema.ts'), 'utf8');
    const migrations = readFileSync(
      path.join(repoRoot, 'packages/storage/src/migrations.ts'),
      'utf8',
    );

    assert.match(schema, /export const STORAGE_SCHEMA_VERSION = 2;/);
    assert.equal(/readiness/i.test(types), false, 'no readiness collection in storage types');
    assert.equal(/readiness/i.test(schema), false, 'no readiness table in the schema');
    assert.equal(/readiness/i.test(migrations), false, 'no readiness migration');

    for (const collection of [
      'profile',
      'plans',
      'activities',
      'laps',
      'strength',
      'advice',
      'adjustments',
      'settings',
      'syncQueue',
      'runReviews',
      'strengthReviews',
      'followUps',
      'weeklyReviews',
      'drafts',
    ]) {
      assert.match(
        types,
        new RegExp(`\\| '${collection}'`),
        `collection ${collection} in the union`,
      );
    }

    const migrationKeys = [...migrations.matchAll(/\b(\d+)\s*:\s*upgradeToV\d+/g)].map(
      (match) => match[1],
    );
    assert.deepStrictEqual(migrationKeys, ['2']);
  });
});

describe('AI-readiness source-scan bite controls (non-no-op self-checks)', () => {
  it('every scan pattern catches a planted forbidden sample', () => {
    assert.equal(/\bsource\s*(?:===|!==|:)\s*['"]ai['"]/.test("source: 'ai',"), true);
    assert.equal(/\bsource\s*(?:===|!==|:)\s*['"]ai['"]/.test("advice.source === 'ai'"), true);
    assert.equal(/\bsource\s*(?:===|!==|:)\s*['"]rule['"]/.test("source: 'rule',"), true);
    assert.equal(/\bproposeAdjustment\s*\(/.test('const r = proposeAdjustment(draft, ctx);'), true);
    assert.equal(
      /\b(?:adapter|services\.adapter)\.write\(\s*(?:ADJUSTMENTS_COLLECTION|['"]adjustments['"])/.test(
        "await adapter.write('adjustments', row);",
      ),
      true,
    );
    assert.equal(
      /export\s+(?:async\s+)?function\s+\w*propose\w*\s*\(/.test('export function proposeAi() {'),
      true,
    );
    assert.equal(/\bai_coach\b/.test('const flag = ai_coach;'), true);
    assert.equal(/path\s*=\s*['"]\/(?:coach|ai)['"]/.test('<Route path="/coach" />'), true);
    assert.equal(/openai|anthropic|gemini|@ai-sdk/i.test('"openai": "^4.0.0"'), true);
    assert.equal(
      /content-security-policy|connect-src/i.test(
        '<meta http-equiv="Content-Security-Policy" content="connect-src https://gw">',
      ),
      true,
    );
    assert.equal(/readiness/i.test("| 'readiness'"), true);
    assert.equal(/\bupgradeToV2\b/.test('function upgradeToV2(tx) {}'), true);
  });
});
