/**
 * Phase 04 F01 QA acceptance — the barrel (REQ-F01-5, AC-F01-5).
 *
 * Written from the feature card before reading the implementation: the barrel
 * re-exports PLANNER_LIMITS by identity from relative modules only,
 * `PACKAGE_NAME` is retired, there is no `import` line and no external
 * specifier (@coach/, zod, node:).
 */
import { describe, expect, it } from 'vitest';

import { PLANNER_LIMITS } from '../../../packages/planner/src/config';
import * as barrel from '../../../packages/planner/src/index';
import { PLANNER_SRC, readText } from './helpers';

describe('AC-F01-5 — index.ts is a relative re-export barrel', () => {
  const source = readText(`${PLANNER_SRC}/index.ts`);
  const lines = source
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('//'));

  it('only re-exports relative modules (type-aware)', () => {
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) {
      expect(line, `unexpected barrel line: ${line}`).toMatch(
        /^export\s+(?:\*(?:\s+as\s+\w+)?|(?:type\s+)?\{[^}]*\})\s+from\s+['"]\.\/[\w./-]+['"];?$/,
      );
    }
  });

  it('re-exports PLANNER_LIMITS and the PlannerLimits type from ./config', () => {
    expect(source).toMatch(/['"]\.\/config['"]/);
    expect(source).toMatch(/PLANNER_LIMITS/);
    expect(source).toMatch(/PlannerLimits/);
  });

  it('retires PACKAGE_NAME, carries no import line and no external specifier', () => {
    expect(/PACKAGE_NAME/.test(source)).toBe(false);
    expect(/^\s*import\s/m.test(source)).toBe(false);
    expect(/from\s+['"](?:zod|@coach\/|node:)/m.test(source)).toBe(false);
    expect(/require\s*\(/.test(source)).toBe(false);
  });
});

describe('AC-F01-5 — the barrel runtime surface is exact', () => {
  it('re-exports PLANNER_LIMITS by identity and it stays frozen', () => {
    expect(barrel.PLANNER_LIMITS).toBe(PLANNER_LIMITS);
    expect(Object.isFrozen(barrel.PLANNER_LIMITS)).toBe(true);
    expect(Object.isFrozen(barrel.PLANNER_LIMITS.paceTokens)).toBe(true);
  });

  it('exposes exactly the ten runtime names after F06 + F01 (1 -> 10, DR-53 B4 / DR-55 / DR-123 C)', () => {
    expect(Object.keys(barrel).sort()).toEqual([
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
    ]);
  });

  it('has retired PACKAGE_NAME', () => {
    expect('PACKAGE_NAME' in barrel).toBe(false);
    expect((barrel as Record<string, unknown>).PACKAGE_NAME).toBeUndefined();
  });

  it('serves a contracted limit through the barrel', () => {
    expect(barrel.PLANNER_LIMITS.maxTemplateBytes).toBe(262_144);
    expect(barrel.PLANNER_LIMITS.maxStringLength).toBe(500);
    expect(barrel.PLANNER_LIMITS.maxExpressionDepth).toBe(8);
    expect(barrel.PLANNER_LIMITS.maxPaceOffsetSeconds).toBe(600);
  });
});
