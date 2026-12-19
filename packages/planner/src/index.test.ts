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
  ParseTemplateOptions,
  PlannerLimits as PlannerLimitsType,
  TemplateFormat,
  TemplateHeader,
  TemplateIssue,
} from './index';
import { parsePaceToken as parsePaceTokenModule } from './pace-token';
import {
  TemplateValidationError as templateValidationErrorModule,
  parseTemplate as parseTemplateModule,
} from './parse-template';

/** The §4.1 example, trimmed to the fields this test reads. */
const BARREL_EXAMPLE_JSON = JSON.stringify({
  schemaVersion: 1,
  id: 'marathon-2day-v1',
  name: 'Marathon, 2 runs per week',
  target: { distance_m: 42195 },
  runsPerWeek: 2,
  weeks: { min: 20, ideal: 30, max: 40 },
  constraints: {
    maxWeeklyIncreasePct: 10,
    allowLongRunShareAbove: 0.6,
    recoveryWeekEvery: 4,
    recoveryWeekFactor: 0.7,
    maxLongRunKm: 30,
    taperWeeks: 3,
  },
  weekPattern: { quality: 'sat', long: 'sun', strength: [] },
  phases: [
    { name: 'base', fraction: 0.5 },
    { name: 'build', fraction: 0.35 },
    { name: 'peak', fraction: 0.1 },
    { name: 'taper', fraction: 0.05 },
  ],
  progression: {
    long: { startKm: 10, peakKm: 30, stepKm: 1 },
    quality: { startKm: 6, peakKm: 14 },
  },
  sessions: [
    {
      id: 'l-easy',
      phase: 'base',
      slot: 'long',
      kind: 'long',
      segments: [{ type: 'easy', distanceKm: 'progress', pace: 'easy_slow' }],
    },
  ],
  tests: [{ week: 'fraction:0.55', kind: 'race', distance_m: 21097, label: 'Half marathon test' }],
});

describe('@coach/planner public barrel (REQ-F01-5, REQ-F02-8, REQ-F03-8)', () => {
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
      'TemplateValidationError',
      'evaluateExpression',
      'parseExpression',
      'parsePaceToken',
      'parseTemplate',
    ]);
    expect('PACKAGE_NAME' in barrel).toBe(false);
  });

  it('re-exports the F03 runtime pair by identity and parses through the barrel', () => {
    expect(barrel.parseTemplate).toBe(parseTemplateModule);
    expect(barrel.TemplateValidationError).toBe(templateValidationErrorModule);

    const parsed = barrel.parseTemplate(BARREL_EXAMPLE_JSON);
    expect(parsed.id).toBe('marathon-2day-v1');
    expect(parsed.sessions).toHaveLength(1);

    let caught: unknown;
    try {
      barrel.parseTemplate('{}');
    } catch (error: unknown) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(barrel.TemplateValidationError);
  });

  it('re-exports the F03 types for a consumer (erased at runtime)', () => {
    const format: TemplateFormat = 'json';
    const issue: TemplateIssue = { path: '$', message: 'Template source must be a string' };
    const options: ParseTemplateOptions = { format };
    const header: TemplateHeader | undefined = options.header;

    expect(options.format).toBe('json');
    expect(issue.path).toBe('$');
    expect(header).toBeUndefined();
  });
});
