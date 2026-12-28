import { describe, expect, it } from 'vitest';

import type { Plan } from '@coach/shared';

import { PLANNER_LIMITS as plannerLimitsModule } from './config';
import { diffPlans as diffPlansModule } from './diff';
import type { PlanDiff, SessionDiff, WeekDiff } from './diff';
import {
  evaluateExpression as evaluateExpressionModule,
  parseExpression as parseExpressionModule,
} from './expression';
import { generatePlan as generatePlanModule } from './generate-plan';
import type {
  FitnessProfileLike,
  GeneratePlanResult,
  GoalLike,
  PlanWarning,
  PlanWarningCode,
  VdotInfo,
} from './generate-plan';
import { buildPlanIcs as buildPlanIcsModule } from './ics';
import * as barrel from './index';
import type {
  ExpressionNode,
  ExpressionVariables,
  PaceBase,
  PaceToken,
  ParseTemplateOptions,
  PlanIcsInput,
  PlanIcsResult,
  PlanIcsSessionTimes,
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
import { rebaselinePlan as rebaselinePlanModule } from './rebaseline';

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

/** A one-week template, so the barrel can generate a minimal `Plan` end to end (F04). */
const BARREL_MINIMAL_JSON = JSON.stringify({
  schemaVersion: 1,
  id: 'barrel-minimal-v1',
  name: 'One week',
  target: { distance_m: 10000 },
  runsPerWeek: 2,
  weeks: { min: 1, ideal: 1, max: 1 },
  constraints: {
    maxWeeklyIncreasePct: 10,
    allowLongRunShareAbove: 1,
    recoveryWeekEvery: 4,
    recoveryWeekFactor: 0.7,
    maxLongRunKm: 20,
    taperWeeks: 0,
  },
  weekPattern: { quality: 'sat', long: 'sun', strength: [] },
  phases: [{ name: 'base', fraction: 1 }],
  progression: {
    long: { startKm: 8, peakKm: 10, stepKm: 1 },
    quality: { startKm: 4, peakKm: 6 },
  },
  sessions: [
    {
      id: 'q-easy',
      phase: 'base',
      slot: 'quality',
      kind: 'easy',
      segments: [{ type: 'easy', distanceKm: 'fill', pace: 'easy_fast' }],
    },
    {
      id: 'l-easy',
      phase: 'base',
      slot: 'long',
      kind: 'long',
      segments: [{ type: 'easy', distanceKm: 'progress', pace: 'easy_slow' }],
    },
  ],
  tests: [],
});

/** The one-week plan the barrel generates, for the F04 / F06 surface checks. */
function barrelPlan(): Plan {
  return barrel.generatePlan(
    barrel.parseTemplate(BARREL_MINIMAL_JSON),
    {
      longestRecentRunKm: 8,
      avgWeeklyKm4w: 16,
      runsPerWeek: 2,
      runDays: ['sat', 'sun'],
      strengthDays: [],
    },
    { distance_m: 10000, time_s: 3600, raceDate: '2026-11-29' },
    { currentVdot: 30, confidence: 'measured' },
    '2026-11-23',
  ).plan;
}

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
      'addPlannedSession',
      'buildPlanIcs',
      'canEditSession',
      'deletePlannedSession',
      'diffPlans',
      'evaluateExpression',
      'generatePlan',
      'movePlannedSession',
      'nextPlanWeekStart',
      'parseExpression',
      'parsePaceToken',
      'parseTemplate',
      'rebaselinePlan',
      'regenerateFutureWeeks',
      'updatePlannedSession',
    ]);
    expect('PACKAGE_NAME' in barrel).toBe(false);
  });

  it('re-exports the F04 runtime function by identity and generates through the barrel', () => {
    expect(barrel.generatePlan).toBe(generatePlanModule);

    const result: GeneratePlanResult = barrel.generatePlan(
      barrel.parseTemplate(BARREL_MINIMAL_JSON),
      {
        longestRecentRunKm: 8,
        avgWeeklyKm4w: 16,
        runsPerWeek: 2,
        runDays: ['sat', 'sun'],
        strengthDays: ['mon'],
      },
      { distance_m: 10000, time_s: 3600, raceDate: '2026-11-29' },
      { currentVdot: 30, confidence: 'measured' },
      '2026-11-23',
    );

    expect(result.plan.templateId).toBe('barrel-minimal-v1');
    expect(result.plan.weeks).toHaveLength(1);
    expect(result.plan.weeks[0].sessions.length).toBeGreaterThan(0);
    expect(result.warnings).toEqual([]);
  });

  it('re-exports the F04 types for a consumer (erased at runtime)', () => {
    const profile: FitnessProfileLike = {
      longestRecentRunKm: 8,
      avgWeeklyKm4w: 16,
      runsPerWeek: 2,
      runDays: ['sat', 'sun'],
      strengthDays: [],
    };
    const goal: GoalLike = { distance_m: 10000, time_s: 3600, raceDate: '2026-11-29' };
    const vdotInfo: VdotInfo = { currentVdot: 30, confidence: 'measured' };
    const code: PlanWarningCode = 'stale_fitness';
    const warning: PlanWarning = { code, message: 'Fitness estimate is stale', weekNo: 1 };

    expect(profile.runsPerWeek).toBe(2);
    expect(goal.distance_m).toBe(10000);
    expect(vdotInfo.confidence).toBe('measured');
    expect(warning.weekNo).toBe(1);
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

  it('re-exports the F06 runtime pair by identity and re-baselines through the barrel', () => {
    expect(barrel.diffPlans).toBe(diffPlansModule);
    expect(barrel.rebaselinePlan).toBe(rebaselinePlanModule);

    const generated = barrel.generatePlan(
      barrel.parseTemplate(BARREL_MINIMAL_JSON),
      {
        longestRecentRunKm: 8,
        avgWeeklyKm4w: 16,
        runsPerWeek: 2,
        runDays: ['sat', 'sun'],
        strengthDays: [],
      },
      { distance_m: 10000, time_s: 3600, raceDate: '2026-11-29' },
      { currentVdot: 30, confidence: 'measured' },
      '2026-11-23',
    );

    const rebaselined = barrel.rebaselinePlan(generated.plan, 32, '2026-11-22');

    expect(rebaselined.newPlan.version).toBe(generated.plan.version + 1);
    expect(rebaselined.newPlan.updatedAt).toBe('2026-11-22T00:00:00.000Z');
    expect(rebaselined.diff.identical).toBe(false);
    expect(barrel.diffPlans(generated.plan, rebaselined.newPlan)).toEqual(rebaselined.diff);
    expect(barrel.diffPlans(rebaselined.newPlan, rebaselined.newPlan).identical).toBe(true);
  });

  it('re-exports the F06 types for a consumer (erased at runtime)', () => {
    const diff: PlanDiff = barrel.diffPlans(barrelPlan(), barrelPlan());
    const weeks: readonly WeekDiff[] = diff.changedWeeks;
    const sessions: readonly SessionDiff[] = weeks.flatMap((week) => week.sessions);

    expect(diff.identical).toBe(true);
    expect(weeks).toEqual([]);
    expect(sessions).toEqual([]);
  });

  it('re-exports the F01 ICS runtime function by identity and builds through the barrel', () => {
    expect(barrel.buildPlanIcs).toBe(buildPlanIcsModule);

    const plan = barrelPlan();
    const defaultSessionTimes: PlanIcsSessionTimes = {
      quality: '05:30',
      long: '05:00',
      strength: '18:00',
    };
    const input: PlanIcsInput = {
      plan,
      timeZone: 'Asia/Jakarta',
      defaultSessionTimes,
      now: '2026-11-23T00:00:00.000Z',
    };
    const result: PlanIcsResult = barrel.buildPlanIcs(input);
    const totalSessions = plan.weeks.reduce((total, week) => total + week.sessions.length, 0);

    expect(result.filename).toBe('running-coach-plan.ics');
    expect(result.eventCount).toBe(totalSessions);
    expect(result.uids).toHaveLength(totalSessions);
    expect(result.content.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(result.content.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  it('re-exports the F01 ICS types for a consumer (erased at runtime)', () => {
    const defaultSessionTimes: PlanIcsSessionTimes = {
      quality: '05:30',
      long: '05:00',
      strength: '18:00',
    };
    const input: PlanIcsInput = {
      plan: barrelPlan(),
      timeZone: 'UTC',
      defaultSessionTimes,
      now: '2026-11-23T00:00:00.000Z',
      calendarName: 'Plan',
    };
    const result: PlanIcsResult = {
      content: '',
      filename: 'running-coach-plan.ics',
      eventCount: 0,
      uids: [],
    };

    expect(input.calendarName).toBe('Plan');
    expect(defaultSessionTimes.quality).toBe('05:30');
    expect(result.eventCount).toBe(0);
  });
});
