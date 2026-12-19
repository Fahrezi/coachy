import { describe, expect, it } from 'vitest';

import { PLANNER_LIMITS as plannerLimitsModule } from './config';
import {
  evaluateExpression as evaluateExpressionModule,
  parseExpression as parseExpressionModule,
} from './expression';
import * as barrel from './index';
import type {
  ExpressionNode,
  ExpressionVariables,
  PaceBase,
  PaceToken,
  PlannerLimits as PlannerLimitsType,
} from './index';
import { parsePaceToken as parsePaceTokenModule } from './pace-token';

describe('@coach/planner public barrel (REQ-F01-5, REQ-F02-8)', () => {
  it('re-exports the one frozen limits object by identity', () => {
    expect(barrel.PLANNER_LIMITS).toBe(plannerLimitsModule);
    expect(Object.isFrozen(barrel.PLANNER_LIMITS)).toBe(true);
    expect(Object.isFrozen(barrel.PLANNER_LIMITS.paceTokens)).toBe(true);
  });

  it('re-exports the three F02 runtime functions by identity', () => {
    expect(barrel.parsePaceToken).toBe(parsePaceTokenModule);
    expect(barrel.parseExpression).toBe(parseExpressionModule);
    expect(barrel.evaluateExpression).toBe(evaluateExpressionModule);
  });

  it('re-exports the PlannerLimits type for a consumer (erased at runtime)', () => {
    const limits: PlannerLimitsType = barrel.PLANNER_LIMITS;

    expect(limits.maxTemplateBytes).toBe(plannerLimitsModule.maxTemplateBytes);
    expect(limits.planPhases).toEqual(plannerLimitsModule.planPhases);
  });

  it('re-exports the F02 types for a consumer (erased at runtime)', () => {
    const token: PaceToken = barrel.parsePaceToken('threshold+5s') as PaceToken;
    const base: PaceBase = token.base;
    const parsed = barrel.parseExpression('max(longestRecentRunKm + 1, 10)');
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      throw new Error(parsed.message);
    }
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
  });

  it('exposes only the runtime contracts and no placeholder PACKAGE_NAME', () => {
    expect(Object.keys(barrel).sort()).toEqual([
      'PLANNER_LIMITS',
      'evaluateExpression',
      'parseExpression',
      'parsePaceToken',
    ]);
    expect('PACKAGE_NAME' in barrel).toBe(false);
  });
});
