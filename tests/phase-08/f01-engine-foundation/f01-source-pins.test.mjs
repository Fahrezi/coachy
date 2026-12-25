/**
 * Phase 08 F01 — QA source pins (REQ-F01-1..5, AC-F01-2..4).
 *
 * Static, durable checks over the delivered tree: the coach-engine manifest
 * and lockfile importer, the relative barrel and its exact public surface, the
 * twelve-type shared enum without a new file/symbol, and production-source
 * purity (no node builtin, I/O, clock, randomness, DOM or network).
 *
 * Deterministic, read-only, no network.
 * Run: node --test tests/phase-08/f01-engine-foundation/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const ENGINE_DIR = join(REPO_ROOT, 'packages', 'coach-engine');
const ENGINE_SRC = join(ENGINE_DIR, 'src');
const SHARED_SRC = join(REPO_ROOT, 'packages', 'shared', 'src');

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function readText(path) {
  return readFileSync(path, 'utf8');
}

function listFilesRecursive(dir, prefix = '') {
  const entries = readdirSync(dir, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const relative = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    return entry.isDirectory() ? listFilesRecursive(join(dir, entry.name), relative) : [relative];
  });
}

// Phase 08 F03 (DR-103 authorization, exact/stricter): the barrel gains `computeReadiness`
// (REQ-F03-11). Phase 08 F04 (F04 card pre-authorized pin): the barrel gains `evaluate` and
// `RULES` (REQ-F04-4), so the exact runtime surface is nine names.
const EXPECTED_RUNTIME_EXPORTS = [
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

const EXPECTED_ADJUSTMENT_TYPES = [
  'repeat_week',
  'adjust_pace',
  'swap_days',
  'reduce_volume',
  'swap_quality_for_easy',
  'add_rest_day',
  'extend_recovery',
  'strength_increase_weight',
  'strength_add_set',
  'strength_hold',
  'strength_reduce',
  'strength_move_earlier',
];

describe('REQ-F01-1 — coach-engine manifest and lockfile importer', () => {
  const pkg = readJson(join(ENGINE_DIR, 'package.json'));

  it('declares exactly the two workspace links, the exports entry and no other dependency', () => {
    assert.equal(pkg.name, '@coach/coach-engine');
    assert.equal(pkg.version, '0.0.0');
    assert.equal(pkg.private, true);
    assert.equal(pkg.type, 'module');
    assert.deepStrictEqual(pkg.scripts, { typecheck: 'tsc --noEmit' });
    assert.deepStrictEqual(Object.keys(pkg).sort(), [
      'dependencies',
      'exports',
      'name',
      'private',
      'scripts',
      'type',
      'version',
    ]);
    assert.deepStrictEqual(pkg.exports, { '.': './src/index.ts' });
    assert.deepStrictEqual(pkg.dependencies, {
      '@coach/shared': 'workspace:*',
      '@coach/fitness': 'workspace:*',
    });
    assert.equal(pkg.devDependencies, undefined);
    assert.equal(pkg.peerDependencies, undefined);
    assert.equal(pkg.optionalDependencies, undefined);
  });

  it('pnpm-lock.yaml lists exactly the two link workspace dependencies for coach-engine', () => {
    const lock = readText(join(REPO_ROOT, 'pnpm-lock.yaml'));
    const importers = lock.split('\nimporters:\n')[1]?.split('\npackages:\n')[0] ?? '';
    const lines = importers.split('\n');
    const start = lines.findIndex((line) => line === '  packages/coach-engine:');
    assert.notEqual(start, -1, 'expected a packages/coach-engine importer block');
    let end = start + 1;
    while (end < lines.length && !/^ {2}\S/.test(lines[end])) {
      end += 1;
    }
    const block = lines.slice(start, end).join('\n');
    assert.match(block, /^ {4}dependencies:$/m);
    assert.equal(/^ {4}devDependencies:/m.test(block), false);
    assert.equal(/^ {4}optionalDependencies:/m.test(block), false);
    assert.deepStrictEqual(
      [...block.matchAll(/^ {6}'?([@\w./-]+)'?:$/gm)].map((entry) => entry[1]).sort(),
      ['@coach/fitness', '@coach/shared'],
    );
    const linkPattern = (name, target) =>
      new RegExp(`^ {6}'${name}':\\n {8}specifier: workspace:\\*\\n {8}version: ${target}$`, 'm');
    assert.match(block, linkPattern('@coach/fitness', 'link:\\.\\./fitness'));
    assert.match(block, linkPattern('@coach/shared', 'link:\\.\\./shared'));
  });
});

describe('REQ-F01-2 — barrel surface and retired placeholder', () => {
  const source = readText(join(ENGINE_SRC, 'index.ts'));

  it('is a relative re-export barrel only, with no default export, imports or side effects', () => {
    const statements = source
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
    assert.equal(/^\s*export\s+default\s/m.test(source), false);
    assert.equal(/^\s*import\s/m.test(source), false);
    assert.equal(/PACKAGE_NAME/.test(source), false);
  });

  it('exports exactly the nine F01 + F03 + F04 runtime names', () => {
    const runtime = [...source.matchAll(/^export\s+\{([^}]*)\}\s+from/gm)]
      .flatMap((match) => match[1].split(','))
      .map((name) => name.trim())
      .filter((name) => name.length > 0)
      .sort();
    assert.deepStrictEqual(runtime, [...EXPECTED_RUNTIME_EXPORTS].sort());
  });

  it('re-exports every types.ts contract type-only and nothing else', () => {
    const typesSource = readText(join(ENGINE_SRC, 'types.ts'));
    const declaredTypes = [...typesSource.matchAll(/^export\s+(?:type|interface)\s+(\w+)/gm)]
      .map((match) => match[1])
      .sort();
    const barrelTypes = [...source.matchAll(/^export\s+type\s+\{([^}]*)\}\s+from\s+'\.\/types'/gm)]
      .flatMap((match) => match[1].split(','))
      .map((name) => name.trim())
      .filter((name) => name.length > 0)
      .sort();
    assert.deepStrictEqual(barrelTypes, declaredTypes);
    for (const required of [
      'EvaluateContext',
      'StrengthContext',
      'FitnessContext',
      'PastAdvice',
      'EngineAdvice',
      'AdjustmentDraft',
      'RuleResult',
      'Rule',
      'ReadinessResult',
      'ReadinessStatus',
      'ReadinessReason',
      'ValidationResult',
      'AdjustmentContext',
      'AppliedAdjustment',
    ]) {
      assert.ok(barrelTypes.includes(required), `missing type export ${required}`);
    }
  });

  it('retires PACKAGE_NAME from the package and its colocated test', () => {
    for (const file of ['index.ts', 'index.test.ts']) {
      assert.equal(
        /PACKAGE_NAME/.test(readText(join(ENGINE_SRC, file))),
        false,
        `${file} must not mention PACKAGE_NAME`,
      );
    }
  });
});

describe('REQ-F01-5 — shared adjustment enum is 12 types with no new file or symbol', () => {
  const adjustmentSource = readText(join(SHARED_SRC, 'domain', 'adjustment.ts'));

  it('keeps the four existing types first and adds exactly the eight Phase 8 types', () => {
    const match = /export const adjustmentTypeSchema = z\.enum\(\[([\s\S]*?)\]\);/.exec(
      adjustmentSource,
    );
    assert.ok(match, 'expected adjustmentTypeSchema z.enum declaration');
    const options = [...match[1].matchAll(/'([a-z_]+)'/g)].map((entry) => entry[1]);
    assert.deepStrictEqual(options, EXPECTED_ADJUSTMENT_TYPES);
    assert.deepStrictEqual(options.slice(0, 4), [
      'repeat_week',
      'adjust_pace',
      'swap_days',
      'reduce_volume',
    ]);
  });

  it('adds no export symbol and no file under packages/shared/src', () => {
    const symbols = [
      ...adjustmentSource.matchAll(/^export\s+(?:const|type|interface|function|class)\s+(\w+)/gm),
    ]
      .map((match) => match[1])
      .sort();
    assert.deepStrictEqual(symbols, [
      'Adjustment',
      'AdjustmentType',
      'adjustmentParamsSchema',
      'adjustmentSchema',
      'adjustmentTypeSchema',
    ]);

    const files = listFilesRecursive(SHARED_SRC);
    // DR-135 C (QA-only exact re-pin, B-11-02; same count DR-133 C pre-authorized for tests/f01):
    // F01 adds the six `demo/` files (51 -> 57). Exact count keeps the bite.
    assert.equal(files.length, 57, 'packages/shared/src file count must stay unchanged (57)');
    assert.ok(files.includes('domain/adjustment.ts'));
    assert.ok(files.includes('domain/adjustment.test.ts'));
    assert.equal(
      files.some((file) => /adjustment.*phase|phase.*adjustment/i.test(file)),
      false,
      'no new adjustment file allowed',
    );
  });
});

describe('REQ-F01-2 / REQ-F01-4 — production source purity and config reuse', () => {
  const productionFiles = readdirSync(ENGINE_SRC)
    .filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts'))
    .sort();

  it('production files import only relative modules and the two workspace links', () => {
    assert.ok(productionFiles.includes('index.ts'));
    for (const file of productionFiles) {
      const source = readText(join(ENGINE_SRC, file));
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
      for (const forbidden of ['node:', 'zod', 'dexie', 'hono']) {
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

  it('production source has no clock, randomness, I/O, DOM, network, logging or any', () => {
    const forbiddenPatterns = [
      ['Date', /\bDate\s*\./],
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
      ['window', /\bwindow\./],
      ['document', /\bdocument\./],
      ['console', /\bconsole\s*\./],
      ['process', /\bprocess\s*\./],
      ['any annotation', /:\s*any\b/],
      ['any cast', /\bas\s+any\b/],
    ];
    for (const file of productionFiles) {
      const source = readText(join(ENGINE_SRC, file));
      for (const [label, pattern] of forbiddenPatterns) {
        assert.equal(pattern.test(source), false, `${file} contains forbidden ${label}`);
      }
    }
  });

  it('config.ts reuses the shared REVIEW_CONFIG by reference instead of duplicating values', () => {
    const source = readText(join(ENGINE_SRC, 'config.ts'));
    assert.match(source, /import \{ REVIEW_CONFIG \} from '@coach\/shared';/);
    assert.match(source, /review: REVIEW_CONFIG/);
    assert.match(source, /plateStepKg: REVIEW_CONFIG\.strength\.upperStepKg/);
    assert.match(source, /maxStrengthSets: REVIEW_CONFIG\.strength\.maxSetsDefault/);
    assert.match(source, /reduceWeightPctMin: REVIEW_CONFIG\.strength\.reduceWeightPct\[0\]/);
    assert.match(source, /reduceWeightPctMax: REVIEW_CONFIG\.strength\.reduceWeightPct\[1\]/);
    assert.equal(existsSync(join(ENGINE_SRC, 'config.ts')), true);
  });
});
