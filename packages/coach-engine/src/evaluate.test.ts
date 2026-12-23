import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type { Activity, FitnessProfile, Goal, Plan, PlanWeek } from '@coach/shared';

import { evaluate } from './evaluate';
import { RULES } from './rules/registry';
import type { EvaluateContext } from './types';

const NOW = '2026-12-14T08:00:00.000Z';
const ENV = { schemaVersion: 1 as const, createdAt: NOW, updatedAt: NOW, deletedAt: null };
const sid = (n: number) => `01ARZ3NDEKTSV4RRFFQ69G5F${String(n).padStart(2, '0')}`;
const PROFILE: FitnessProfile = {
  ...ENV,
  id: sid(90),
  results: [],
  longestRecentRunKm: 12,
  avgWeeklyKm4w: 25,
  runsPerWeek: 4,
  runDays: ['tue', 'thu', 'sat', 'sun'],
  strengthDays: ['sat'],
  experienceMonths: 24,
  injuryHistory: 'none',
};
const GOAL: Goal = {
  ...ENV,
  id: sid(91),
  distance_m: 42195,
  time_s: 12600,
  raceDate: '2027-03-01',
};
const PACES: TrainingPaces = {
  easySlow: 380,
  easyFast: 320,
  marathon: 300,
  threshold: 280,
  interval: 260,
  repetition: 240,
};
const BASELINE: BaselineVdot = {
  vdot: 45,
  confidence: 'measured',
  result: { distance_m: 5000, time_s: 1200, date: '2026-12-01', allOut: true },
};

function week(weekNo: number, startDate: string, plannedKm: number, isRecovery = false): PlanWeek {
  return { weekNo, phase: 'build', startDate, plannedKm, isRecovery, sessions: [] };
}

function plan(weeks: PlanWeek[]): Plan {
  return { ...ENV, id: sid(92), templateId: 't', version: 1, inputHash: 'h', weeks };
}

function run(n: number, localDate: string, distanceKm = 12, painFlag = false): Activity {
  return {
    ...ENV,
    id: sid(n),
    source: 'manual',
    startTime: `${localDate}T06:00:00.000Z`,
    localDate,
    distanceM: distanceKm * 1000,
    movingTimeS: distanceKm * 360,
    avgHr: null,
    maxHr: null,
    cadence: null,
    elevationGainM: null,
    rpe: null,
    painFlag,
    note: null,
    plannedSessionId: null,
    fileSha256: null,
    laps: [],
  };
}

function makeContext(overrides: Partial<EvaluateContext> = {}): EvaluateContext {
  return {
    profile: PROFILE,
    goal: GOAL,
    fitness: { baseline: BASELINE, paces: PACES },
    plan: plan([week(5, '2026-12-14', 20)]),
    activities: [],
    strength: { sessions: [], reviews: [], followUps: [] },
    runReviews: [],
    now: NOW,
    ...overrides,
  };
}

function deepFreeze<T>(value: T): T {
  if (typeof value !== 'object' || value === null) {
    return value;
  }
  for (const child of Object.values(value as Record<string, unknown>)) {
    deepFreeze(child);
  }
  return Object.freeze(value);
}

function captureRangeError(runFn: () => unknown): RangeError {
  let caught: unknown;
  try {
    runFn();
  } catch (error) {
    caught = error;
  }
  expect(caught).toBeInstanceOf(RangeError);
  return caught as RangeError;
}

const FOUR_WEEKS_BEFORE_NOW = [
  week(1, '2026-11-16', 20),
  week(2, '2026-11-23', 20),
  week(3, '2026-11-30', 20),
  week(4, '2026-12-07', 20),
  week(5, '2026-12-14', 20),
];

describe('evaluate (Phase 08 F04)', () => {
  it('returns exactly { advice, adjustments } and handles null newActivity/empty lists', () => {
    const context = makeContext({ plan: plan([]) });
    const result = evaluate(null, context);
    expect(Object.keys(result).sort()).toEqual(['adjustments', 'advice']);
    expect(result).toEqual({ advice: [], adjustments: [] });
    expect(evaluate(run(1, '2026-12-13'), context)).toEqual(result);
  });

  it('runs every rule in RULES order and orders output deterministically per rule id', () => {
    const context = makeContext({
      plan: plan(FOUR_WEEKS_BEFORE_NOW),
      activities: [run(1, '2026-12-12'), run(2, '2026-12-13', 12, true)],
    });
    const result = evaluate(null, context);

    expect(result.advice.map((item) => item.ruleId)).toEqual(['R01', 'R08']);
    expect(result.adjustments.map((item) => item.ruleId)).toEqual(['R01', 'R08']);
    expect(result.advice).toEqual(RULES.flatMap((rule) => rule.evaluate(context, null).advice));
    expect(result.adjustments).toEqual(
      RULES.flatMap((rule) => rule.evaluate(context, null).adjustments),
    );

    const order = new Map(RULES.map((rule, index) => [rule.id, index]));
    for (let index = 1; index < result.advice.length; index += 1) {
      expect(order.get(result.advice[index].ruleId)).toBeGreaterThanOrEqual(
        order.get(result.advice[index - 1].ruleId) ?? -1,
      );
    }
  });

  it('is repeatable and never mutates a deep-frozen context or activity', () => {
    const context = deepFreeze(
      makeContext({
        plan: plan(FOUR_WEEKS_BEFORE_NOW),
        activities: [run(1, '2026-12-12'), run(2, '2026-12-13', 12, true)],
      }),
    );
    const activity = deepFreeze(run(3, '2026-12-13'));
    const snapshot = JSON.stringify(context);
    const activitySnapshot = JSON.stringify(activity);

    const first = evaluate(activity, context);
    const second = evaluate(activity, context);
    expect(second).toEqual(first);
    expect(JSON.stringify(context)).toBe(snapshot);
    expect(JSON.stringify(activity)).toBe(activitySnapshot);
  });

  it('fails closed with RangeError naming the argument and value for malformed input', () => {
    const base = makeContext();

    const nullContext = captureRangeError(() => evaluate(null, null as unknown as EvaluateContext));
    expect(nullContext.message).toContain('context');
    expect(nullContext.message).toContain('null');

    const badNow = captureRangeError(() =>
      evaluate(null, { ...base, now: '2026-12-14' } as unknown as EvaluateContext),
    );
    expect(badNow.message).toContain('now');
    expect(badNow.message).toContain('"2026-12-14"');

    const impossibleNow = captureRangeError(() =>
      evaluate(null, { ...base, now: '2026-02-30T08:00:00Z' } as unknown as EvaluateContext),
    );
    expect(impossibleNow.message).toContain('now');
    expect(impossibleNow.message).toContain('"2026-02-30T08:00:00Z"');

    const numericNow = captureRangeError(() =>
      evaluate(null, { ...base, now: 42 } as unknown as EvaluateContext),
    );
    expect(numericNow.message).toContain('now');
    expect(numericNow.message).toContain('42');

    const missingPlan = captureRangeError(() =>
      evaluate(null, { ...base, plan: undefined } as unknown as EvaluateContext),
    );
    expect(missingPlan.message).toContain('context.plan');
    expect(missingPlan.message).toContain('undefined');

    const badActivities = captureRangeError(() =>
      evaluate(null, { ...base, activities: null } as unknown as EvaluateContext),
    );
    expect(badActivities.message).toContain('context.activities');
    expect(badActivities.message).toContain('null');

    const badStrength = captureRangeError(() =>
      evaluate(null, {
        ...base,
        strength: { sessions: [], reviews: null, followUps: [] },
      } as unknown as EvaluateContext),
    );
    expect(badStrength.message).toContain('context.strength.reviews');
    expect(badStrength.message).toContain('null');

    const badActivity = captureRangeError(() => evaluate(undefined as unknown as Activity, base));
    expect(badActivity.message).toContain('newActivity');
    expect(badActivity.message).toContain('undefined');
  });
});
