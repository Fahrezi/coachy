import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type {
  Activity,
  FitnessProfile,
  Goal,
  Plan,
  PlanWeek,
  PlannedSession,
  RunReview,
} from '@coach/shared';

import type { EvaluateContext } from '../types';
import { R02 } from './r02-missed-quality';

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

function session(
  n: number,
  date: string,
  slot: PlannedSession['slot'],
  overrides: Partial<PlannedSession> = {},
): PlannedSession {
  return {
    id: sid(n),
    weekNo: 1,
    day: 'fri',
    date,
    slot,
    kind: slot,
    title: `${slot} session`,
    plannedDistanceM: 8000,
    targets: [],
    strengthTemplate: slot === 'strength' ? 'A' : null,
    templateSessionId: null,
    ...overrides,
  };
}

function plan(
  weeks: Array<{ weekNo: number; startDate: string; sessions: PlannedSession[] }>,
): Plan {
  return {
    ...ENV,
    id: sid(92),
    templateId: 't',
    version: 1,
    inputHash: 'h',
    weeks: weeks.map<PlanWeek>((item) => ({
      weekNo: item.weekNo,
      phase: 'build',
      startDate: item.startDate,
      plannedKm: 20,
      isRecovery: false,
      sessions: item.sessions,
    })),
  };
}

function activity(n: number, localDate: string, plannedSessionId: string | null = null): Activity {
  return {
    ...ENV,
    id: sid(n),
    source: 'manual',
    startTime: `${localDate}T06:00:00.000Z`,
    localDate,
    distanceM: 8000,
    movingTimeS: 2700,
    avgHr: null,
    maxHr: null,
    cadence: null,
    elevationGainM: null,
    rpe: null,
    painFlag: false,
    note: null,
    plannedSessionId,
    fileSha256: null,
    laps: [],
  };
}

function skippedReview(n: number, sessionDate: string, plannedSessionId: string | null): RunReview {
  return {
    ...ENV,
    id: sid(n),
    plannedSessionId,
    activityId: null,
    sessionDate,
    reviewedAt: NOW,
    lateByHours: 0,
    feltStrength: null,
    rpe: null,
    completion: 'skipped',
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    challenges: [],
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

const QUALITY_PLAN = plan([
  { weekNo: 1, startDate: '2026-12-07', sessions: [session(1, '2026-12-11', 'quality')] },
  { weekNo: 2, startDate: '2026-12-14', sessions: [session(2, '2026-12-18', 'quality')] },
]);

describe('R02 missed_quality', () => {
  it('triggers advice and a repeat_week draft for the next future week', () => {
    const context = makeContext({ plan: QUALITY_PLAN });
    const before = JSON.stringify(context);
    const result = R02.evaluate(context, null);
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('warn');
    expect(result.advice[0].plannedSessionId).toBe(sid(1));
    expect(result.advice[0].why).toBe(R02.why);
    expect(result.adjustments).toHaveLength(1);
    expect(result.adjustments[0].type).toBe('repeat_week');
    expect(result.adjustments[0].targetWeekNo).toBe(2);
    expect(R02.evaluate(context, null)).toEqual(result);
    expect(JSON.stringify(context)).toBe(before);
  });

  it('stays silent when the quality session has a matching activity or was reviewed skipped', () => {
    const matched = makeContext({ plan: QUALITY_PLAN, activities: [activity(10, '2026-12-11')] });
    expect(R02.evaluate(matched, null)).toEqual({ advice: [], adjustments: [] });

    const skipped = makeContext({
      plan: QUALITY_PLAN,
      runReviews: [skippedReview(11, '2026-12-11', sid(1))],
    });
    expect(R02.evaluate(skipped, null)).toEqual({ advice: [], adjustments: [] });
  });

  it('pins the 7-day boundary, ignores future sessions and accepts an explicit plannedSessionId link', () => {
    const boundary = makeContext({
      plan: plan([
        { weekNo: 1, startDate: '2026-12-07', sessions: [session(1, '2026-12-07', 'quality')] },
      ]),
    });
    expect(R02.evaluate(boundary, null).advice).toHaveLength(1);

    const tooOld = makeContext({
      plan: plan([
        { weekNo: 1, startDate: '2026-11-30', sessions: [session(1, '2026-12-06', 'quality')] },
      ]),
    });
    expect(R02.evaluate(tooOld, null)).toEqual({ advice: [], adjustments: [] });

    const future = makeContext({
      plan: plan([
        { weekNo: 1, startDate: '2026-12-14', sessions: [session(1, '2026-12-18', 'quality')] },
      ]),
    });
    expect(R02.evaluate(future, null)).toEqual({ advice: [], adjustments: [] });

    const explicit = makeContext({
      plan: QUALITY_PLAN,
      activities: [activity(12, '2026-12-12', sid(1))],
    });
    expect(R02.evaluate(explicit, null)).toEqual({ advice: [], adjustments: [] });
  });

  it('does not flag a missed kind-easy session in the quality slot as missed_quality', () => {
    // The built-in template's easy/strides run is `{ slot: 'quality', kind: 'easy' }`; the kind
    // decides the class, so a missed easy run is not a missed quality session.
    const easyStridesPlan = plan([
      {
        weekNo: 1,
        startDate: '2026-12-07',
        sessions: [session(1, '2026-12-11', 'quality', { kind: 'easy' })],
      },
      { weekNo: 2, startDate: '2026-12-14', sessions: [session(2, '2026-12-18', 'quality')] },
    ]);
    expect(R02.evaluate(makeContext({ plan: easyStridesPlan }), null)).toEqual({
      advice: [],
      adjustments: [],
    });
  });
});
