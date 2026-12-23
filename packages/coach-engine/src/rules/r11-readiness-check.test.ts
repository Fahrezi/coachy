import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type { Activity, FitnessProfile, Goal, Plan, PlannedSession } from '@coach/shared';

import type { EvaluateContext } from '../types';
import { R11 } from './r11-readiness-check';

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
const BASE_GOAL: Goal = {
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

function raceSession(n: number, date: string, kind: string, title = 'Race day'): PlannedSession {
  return {
    id: sid(n),
    weekNo: 1,
    day: 'sun',
    date,
    slot: 'quality',
    kind,
    title,
    plannedDistanceM: 10000,
    targets: [],
    strengthTemplate: null,
    templateSessionId: null,
  };
}

function plan(sessions: PlannedSession[]): Plan {
  return {
    ...ENV,
    id: sid(92),
    templateId: 't',
    version: 1,
    inputHash: 'h',
    weeks: [
      {
        weekNo: 1,
        phase: 'peak',
        startDate: '2026-12-07',
        plannedKm: 30,
        isRecovery: false,
        sessions,
      },
    ],
  };
}

function resultRun(
  n: number,
  localDate: string,
  distanceM: number,
  movingTimeS: number,
  note: string | null = null,
): Activity {
  return {
    ...ENV,
    id: sid(n),
    source: 'manual',
    startTime: `${localDate}T06:00:00.000Z`,
    localDate,
    distanceM,
    movingTimeS,
    avgHr: null,
    maxHr: null,
    cadence: null,
    elevationGainM: null,
    rpe: null,
    painFlag: false,
    note,
    plannedSessionId: null,
    fileSha256: null,
    laps: [],
  };
}

function makeContext(
  activities: Activity[],
  sessions: PlannedSession[],
  goal: Goal = BASE_GOAL,
): EvaluateContext {
  return {
    profile: PROFILE,
    goal,
    fitness: { baseline: BASELINE, paces: PACES },
    plan: plan(sessions),
    activities,
    strength: { sessions: [], reviews: [], followUps: [] },
    runReviews: [],
    now: NOW,
  };
}

describe('R11 readiness_check', () => {
  it('triggers an advice with a predicted time and label after a race/test result in the last 7 days', () => {
    const context = makeContext(
      [resultRun(1, '2026-12-13', 10000, 2400)],
      [raceSession(1, '2026-12-13', 'time_trial', 'Time trial')],
    );
    const before = JSON.stringify(context);
    const result = R11.evaluate(context, null);
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('info');
    expect(result.advice[0].activityId).toBe(sid(1));
    expect(result.advice[0].plannedSessionId).toBe(sid(1));
    expect(result.advice[0].message).toMatch(/label: (on_track|borderline|off_track)/);
    expect(result.advice[0].message).toContain('optimistic');
    expect(result.advice[0].why).toBe(R11.why);
    expect(result.adjustments).toEqual([]);
    expect(R11.evaluate(context, null)).toEqual(result);
    expect(JSON.stringify(context)).toBe(before);
  });

  it('does not trigger without a race/test result in the last 7 days', () => {
    const easy = makeContext(
      [resultRun(1, '2026-12-13', 10000, 2400)],
      [raceSession(1, '2026-12-13', 'easy', 'Easy run')],
    );
    expect(R11.evaluate(easy, null)).toEqual({ advice: [], adjustments: [] });

    const tooOld = makeContext(
      [resultRun(1, '2026-12-05', 10000, 2400)],
      [raceSession(1, '2026-12-05', 'race', 'Race')],
    );
    expect(R11.evaluate(tooOld, null)).toEqual({ advice: [], adjustments: [] });
  });

  it('detects a race marker in the activity note and maps the three feasibility labels', () => {
    const marked = R11.evaluate(
      makeContext([resultRun(1, '2026-12-13', 10000, 2400, 'Race day effort')], []),
      null,
    );
    expect(marked.advice).toHaveLength(1);

    const easyGoal = makeContext(
      [resultRun(1, '2026-12-13', 10000, 2400)],
      [raceSession(1, '2026-12-13', 'race', 'Race')],
      { ...BASE_GOAL, time_s: 18000 },
    );
    expect(R11.evaluate(easyGoal, null).advice[0].message).toContain('label: on_track');

    const hardGoal = makeContext(
      [resultRun(1, '2026-12-13', 10000, 2400)],
      [raceSession(1, '2026-12-13', 'race', 'Race')],
      { ...BASE_GOAL, time_s: 7200 },
    );
    expect(R11.evaluate(hardGoal, null).advice[0].message).toContain('label: off_track');
  });
});
