/**
 * Phase 04 F02 QA acceptance — the @coach/planner barrel (REQ-F02-8,
 * AC-F02-7).
 *
 * Written from the feature card before reading the implementation: the barrel
 * re-exports the three F02 runtime functions by identity plus the three types,
 * is relative-only, and the exact runtime surface is 4 names.
 */
import { describe, expect, it } from 'vitest';

import * as barrel from '../../../packages/planner/src/index';
import {
  evaluateExpression as evaluateExpressionModule,
  parseExpression as parseExpressionModule,
  type ExpressionNode,
  type ExpressionVariables,
} from '../../../packages/planner/src/expression';
import {
  parsePaceToken as parsePaceTokenModule,
  type PaceBase,
  type PaceToken,
} from '../../../packages/planner/src/pace-token';
import { PLANNER_SRC, readText } from './helpers';

const RUNTIME_SURFACE = [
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

describe('AC-F02-7 — index.ts re-exports the F02 symbols relatively', () => {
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

  it('re-exports ./pace-token, ./expression and ./config; retires PACKAGE_NAME', () => {
    for (const moduleName of ['./pace-token', './expression', './config']) {
      expect(source).toContain(moduleName);
    }
    expect(source).toMatch(
      /export\s+type\s*\{[^}]*PaceBase[^}]*\}\s*from\s*['"]\.\/pace-token['"]/,
    );
    expect(source).toMatch(
      /export\s+type\s*\{[^}]*PaceToken[^}]*\}\s*from\s*['"]\.\/pace-token['"]/,
    );
    expect(source).toMatch(
      /export\s+type\s*\{[^}]*ExpressionNode[^}]*\}\s*from\s*['"]\.\/expression['"]/,
    );
    expect(source).toMatch(
      /export\s+type\s*\{[^}]*ExpressionVariables[^}]*\}\s*from\s*['"]\.\/expression['"]/,
    );
    expect(/PACKAGE_NAME/.test(source)).toBe(false);
    expect(/^\s*import\s/m.test(source)).toBe(false);
    expect(/from\s+['"](?:zod|@coach\/|node:)/m.test(source)).toBe(false);
    expect(/require\s*\(/.test(source)).toBe(false);
  });
});

describe('AC-F02-7 — the three runtime symbols are re-exported by identity', () => {
  it('parsePaceToken, parseExpression and evaluateExpression are identical references', () => {
    expect(barrel.parsePaceToken).toBe(parsePaceTokenModule);
    expect(barrel.parseExpression).toBe(parseExpressionModule);
    expect(barrel.evaluateExpression).toBe(evaluateExpressionModule);
  });

  it('exposes exactly the ten runtime names (1 -> 10, additive; F03 +2, F04 +1, F06 +2, Phase 10 F01 +1, DR-55 / DR-123 C)', () => {
    expect(Object.keys(barrel).sort()).toEqual(RUNTIME_SURFACE);
    expect('PACKAGE_NAME' in barrel).toBe(false);
  });

  it('serves the F02 runtime and types through the barrel', () => {
    const token = barrel.parsePaceToken('threshold+5s') as PaceToken;
    const base: PaceBase = token.base;
    const parsed = barrel.parseExpression('max(longestRecentRunKm + 1, 10)');
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) throw new Error(parsed.message);
    const node: ExpressionNode = parsed.node;
    const variables: ExpressionVariables = {
      longestRecentRunKm: 10,
      avgWeeklyKm4w: 25,
      runsPerWeek: 4,
      experienceMonths: 36,
    };

    expect(base).toBe('threshold');
    expect(token.offsetSeconds).toBe(5);
    expect(barrel.evaluateExpression(node, variables)).toBe(11);
    expect(barrel.PLANNER_LIMITS.maxExpressionDepth).toBe(8);
  });

  it('dev-owned index.test.ts pins the exact ten runtime names (array extended, not length)', () => {
    const testSource = readText(`${PLANNER_SRC}/index.test.ts`);
    const arrays = [...testSource.matchAll(/\[\s*((?:'[^'\n]*'\s*,?\s*)+)\]/g)]
      .map((match) => [...match[1].matchAll(/'([^']+)'/g)].map((item) => item[1]).sort())
      .filter((names) => names.length > 0);

    expect(arrays).toContainEqual(RUNTIME_SURFACE);
    for (const name of [
      'parsePaceToken',
      'parseExpression',
      'evaluateExpression',
      'parseTemplate',
      'TemplateValidationError',
      'diffPlans',
      'rebaselinePlan',
    ]) {
      expect(testSource).toContain(name);
    }
    expect(testSource).toMatch(/PACKAGE_NAME/);
    expect(testSource).toMatch(/toBe\(false\)/);
  });
});
