/**
 * Phase 10 F01 — barrel pins (AC-F01-10, AC-F01-12; REQ-F01-12; DR-123 C).
 *
 * `packages/planner/src/index.ts` is a relative re-export barrel only: no
 * import line, no default export, no external specifier, no side effect. After
 * F01 its exact runtime surface is ten names (9 → 10, `buildPlanIcs` added) and
 * its type-only re-export from `./ics` is exactly `PlanIcsInput`,
 * `PlanIcsResult` and `PlanIcsSessionTimes`.
 *
 * Deterministic, read-only, no network.
 * Run: node --test --test-concurrency=1 tests/phase-10/f01-ics-builder/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const plannerSrc = path.join(repoRoot, 'packages', 'planner', 'src');
const barrelSource = readFileSync(path.join(plannerSrc, 'index.ts'), 'utf8');

/** The exact ten-name runtime surface of `@coach/planner` after F01. */
const EXPECTED_RUNTIME_EXPORTS = [
  'PLANNER_LIMITS',
  'TemplateValidationError',
  'buildPlanIcs',
  'diffPlans',
  'evaluateExpression',
  'generatePlan',
  'parseExpression',
  'parsePaceToken',
  'parseTemplate',
  'rebaselinePlan',
];

/** The three type-only exports F01 adds from `./ics`. */
const EXPECTED_ICS_TYPE_EXPORTS = ['PlanIcsInput', 'PlanIcsResult', 'PlanIcsSessionTimes'];

function barrelStatements(source) {
  return source
    .split(';')
    .map((statement) => statement.replace(/\s+/g, ' ').trim())
    .filter((statement) => statement.length > 0 && !statement.startsWith('//'));
}

function runtimeExportsOf(source) {
  return [...source.matchAll(/^export\s+\{([^}]*)\}\s+from/gm)]
    .flatMap((match) => match[1].split(','))
    .map((name) => name.trim())
    .filter((name) => name.length > 0)
    .sort();
}

function typeExportsFrom(source, module) {
  const pattern = new RegExp(
    `^export\\s+type\\s*\\{([^}]*)\\}\\s+from\\s+['"]\\./${module}['"]`,
    'gm',
  );
  return [...source.matchAll(pattern)]
    .flatMap((match) => match[1].split(','))
    .map((name) => name.trim())
    .filter((name) => name.length > 0)
    .sort();
}

describe('REQ-F01-12 — index.ts is a relative re-export barrel only', () => {
  it('re-exports relative modules only, with no import line, default export or side effect', () => {
    const statements = barrelStatements(barrelSource);
    assert.equal(statements.length > 0, true);
    for (const statement of statements) {
      assert.match(
        statement,
        /^export\s+(?:type\s+)?(?:\*(?:\s+as\s+\w+)?|\{[^}]*\})\s+from\s+['"]\.\/[\w./-]+['"]$/,
        `unexpected barrel statement: ${statement}`,
      );
    }
    assert.equal(/^\s*export\s+default\s/m.test(barrelSource), false);
    assert.equal(/^\s*import\s/m.test(barrelSource), false);
    assert.equal(/from\s+['"](?:zod|@coach\/|node:|luxon|ical\.js)/m.test(barrelSource), false);
    assert.equal(/\brequire\s*\(/.test(barrelSource), false);
    assert.equal(/PACKAGE_NAME/.test(barrelSource), false);
  });
});

describe('REQ-F01-12 — the runtime surface is exactly ten names', () => {
  it('adds buildPlanIcs to the nine pre-F01 runtime exports', () => {
    assert.equal(EXPECTED_RUNTIME_EXPORTS.length, 10);
    assert.deepEqual(runtimeExportsOf(barrelSource), EXPECTED_RUNTIME_EXPORTS);
  });

  it('re-exports buildPlanIcs from ./ics by name', () => {
    assert.match(barrelSource, /export\s+\{\s*buildPlanIcs\s*\}\s+from\s+'\.\/ics';/);
    assert.equal(
      barrelStatements(barrelSource).includes("export { buildPlanIcs } from './ics'"),
      true,
    );
  });
});

describe('REQ-F01-12 — the three contract types are exported type-only from ./ics', () => {
  it('exports exactly PlanIcsInput, PlanIcsResult and PlanIcsSessionTimes from ./ics', () => {
    assert.deepEqual(typeExportsFrom(barrelSource, 'ics'), EXPECTED_ICS_TYPE_EXPORTS);
  });

  it('keeps the pre-F01 type-only exports of the other modules untouched', () => {
    assert.deepEqual(typeExportsFrom(barrelSource, 'config'), ['PlannerLimits']);
    assert.deepEqual(typeExportsFrom(barrelSource, 'rebaseline'), []);
    assert.match(
      barrelSource,
      /export\s+type\s*\{[^}]*GeneratePlanResult[^}]*\}\s+from\s+'\.\/generate-plan'/,
    );
  });
});

describe('REQ-F01-12 — the colocated barrel test covers the new export', () => {
  it('keeps packages/planner/src/index.test.ts and names buildPlanIcs in it', () => {
    const colocated = path.join(plannerSrc, 'index.test.ts');
    assert.equal(existsSync(colocated), true, 'packages/planner/src/index.test.ts is expected');
    const source = readFileSync(colocated, 'utf8');
    assert.equal(source.includes('buildPlanIcs'), true);
  });
});

describe('guard bite control — the barrel extractors are not a no-op', () => {
  it('extracts planted runtime and type exports, and rejects a planted import', () => {
    const planted = [
      "export { alpha } from './a';",
      "export type { Beta, Gamma } from './b';",
      "export { delta, epsilon } from './c';",
      '',
    ].join('\n');

    assert.deepEqual(runtimeExportsOf(planted), ['alpha', 'delta', 'epsilon']);
    assert.deepEqual(typeExportsFrom(planted, 'b'), ['Beta', 'Gamma']);
    assert.equal(
      barrelStatements(planted).every((statement) =>
        /^export\s+(?:type\s+)?(?:\*(?:\s+as\s+\w+)?|\{[^}]*\})\s+from\s+['"]\.\/[\w./-]+['"]$/.test(
          statement,
        ),
      ),
      true,
    );

    const plantedImport = "import { z } from 'zod';\nexport { a } from './a';";
    const badStatement = barrelStatements(plantedImport).find(
      (statement) =>
        !/^export\s+(?:type\s+)?(?:\*(?:\s+as\s+\w+)?|\{[^}]*\})\s+from\s+['"]\.\/[\w./-]+['"]$/.test(
          statement,
        ),
    );
    assert.notEqual(badStatement, undefined, 'a planted import must fail the barrel grammar');
  });
});
