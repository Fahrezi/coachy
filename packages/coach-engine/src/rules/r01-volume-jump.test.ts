import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type { Activity, FitnessProfile, Goal, Plan, PlanWeek } from '@coach/shared';

import type { EvaluateContext } from '../types';
import { R01 } from './r01-volume-jump';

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
  return {
    weekNo,
    phase: 'build',
    startDate,
    plannedKm,
    isRecovery,
    sessions: [],
  };
}

function plan(weeks: PlanWeek[]): Plan {
  return { ...ENV, id: sid(92), templateId: 't', version: 1, inputHash: 'h', weeks };
}

function activity(n: number, localDate: string, distanceKm: number): Activity {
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
    painFlag: false,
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
    plan: plan([]),
    activities: [],
    strength: { sessions: [], reviews: [], followUps: [] },
    runReviews: [],
    now: NOW,
    ...overrides,
  };
}

const FOUR_WEEKS = [
  week(1, '2026-11-16', 20),
  week(2, '2026-11-23', 20),
  week(3, '2026-11-30', 20),
  week(4, '2026-12-07', 20),
  week(5, '2026-12-14', 20),
];

describe('R01 volume_jump', () => {
  it('triggers a warn advice and reduce_volume draft above 110% of the four-week average', () => {
    const context = makeContext({
      plan: plan(FOUR_WEEKS),
      activities: [activity(1, '2026-12-09', 12), activity(2, '2026-12-12', 11)],
    });
    const before = JSON.stringify(context);
    const result = R01.evaluate(context, null);
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('warn');
    expect(result.advice[0].why).toBe(R01.why);
    expect(result.adjustments).toHaveLength(1);
    expect(result.adjustments[0].type).toBe('reduce_volume');
    expect(result.adjustments[0].params).toEqual({ pct: 10 });
    expect(result.adjustments[0].ruleId).toBe('R01');
    expect(R01.evaluate(context, null)).toEqual(result);
    expect(JSON.stringify(context)).toBe(before);
  });

  it('does not trigger at exactly 110% or with a normal week', () => {
    const exactly = makeContext({
      plan: plan(FOUR_WEEKS),
      activities: [activity(1, '2026-12-09', 12), activity(2, '2026-12-12', 10)],
    });
    expect(R01.evaluate(exactly, null)).toEqual({ advice: [], adjustments: [] });

    const normal = makeContext({
      plan: plan(FOUR_WEEKS),
      activities: [activity(1, '2026-12-09', 10), activity(2, '2026-12-12', 8)],
    });
    expect(R01.evaluate(normal, null)).toEqual({ advice: [], adjustments: [] });
  });

  it('ignores recovery weeks and requires four non-recovery weeks of history', () => {
    const withRecovery = plan([
      week(1, '2026-11-09', 20),
      week(2, '2026-11-16', 20),
      week(3, '2026-11-23', 100, true),
      week(4, '2026-11-30', 20),
      week(5, '2026-12-07', 20),
      week(6, '2026-12-14', 20),
    ]);
    const triggers = makeContext({
      plan: withRecovery,
      activities: [activity(1, '2026-12-09', 12), activity(2, '2026-12-12', 11)],
    });
    expect(R01.evaluate(triggers, null).advice).toHaveLength(1);

    const onlyThree = plan([
      week(1, '2026-11-16', 20),
      week(2, '2026-11-23', 20),
      week(3, '2026-11-30', 20, true),
      week(4, '2026-12-07', 20),
      week(5, '2026-12-14', 20),
    ]);
    const noHistory = makeContext({
      plan: onlyThree,
      activities: [activity(1, '2026-12-09', 30)],
    });
    expect(R01.evaluate(noHistory, null)).toEqual({ advice: [], adjustments: [] });
  });
});
