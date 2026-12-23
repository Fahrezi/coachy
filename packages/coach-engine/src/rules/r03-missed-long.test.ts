import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type { Activity, FitnessProfile, Goal, Plan, PlannedSession } from '@coach/shared';

import type { EvaluateContext } from '../types';
import { R03 } from './r03-missed-long';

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

function longSession(n: number, date: string, distanceM: number): PlannedSession {
  return {
    id: sid(n),
    weekNo: 1,
    day: 'sun',
    date,
    slot: 'long',
    kind: 'long',
    title: 'Long run',
    plannedDistanceM: distanceM,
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
        phase: 'build',
        startDate: '2026-12-07',
        plannedKm: 30,
        isRecovery: false,
        sessions,
      },
      {
        weekNo: 2,
        phase: 'build',
        startDate: '2026-12-14',
        plannedKm: 30,
        isRecovery: false,
        sessions: [longSession(9, '2026-12-20', 15000)],
      },
    ],
  };
}

function activity(n: number, localDate: string): Activity {
  return {
    ...ENV,
    id: sid(n),
    source: 'manual',
    startTime: `${localDate}T06:00:00.000Z`,
    localDate,
    distanceM: 12000,
    movingTimeS: 4200,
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

function makeContext(sessions: PlannedSession[], activities: Activity[] = []): EvaluateContext {
  return {
    profile: PROFILE,
    goal: GOAL,
    fitness: { baseline: BASELINE, paces: PACES },
    plan: plan(sessions),
    activities,
    strength: { sessions: [], reviews: [], followUps: [] },
    runReviews: [],
    now: NOW,
  };
}

describe('R03 missed_long', () => {
  it('triggers advice and a repeat_week draft carrying the previous long-run distance', () => {
    const context = makeContext([
      longSession(1, '2026-12-06', 12000),
      longSession(2, '2026-12-10', 15000),
    ]);
    const before = JSON.stringify(context);
    const result = R03.evaluate(context, null);
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].plannedSessionId).toBe(sid(2));
    expect(result.advice[0].why).toBe(R03.why);
    expect(result.adjustments).toHaveLength(1);
    expect(result.adjustments[0].type).toBe('repeat_week');
    expect(result.adjustments[0].params).toEqual({ scope: 'long', distanceKm: 12 });
    expect(result.adjustments[0].targetWeekNo).toBe(2);
    expect(R03.evaluate(context, null)).toEqual(result);
    expect(JSON.stringify(context)).toBe(before);
  });

  it('does not trigger when the long run has a matching activity', () => {
    const context = makeContext(
      [longSession(1, '2026-12-10', 15000)],
      [activity(10, '2026-12-10')],
    );
    expect(R03.evaluate(context, null)).toEqual({ advice: [], adjustments: [] });
  });

  it('falls back to the missed long distance when no earlier long run exists and ignores old/future ones', () => {
    const noPrevious = R03.evaluate(makeContext([longSession(1, '2026-12-10', 18000)]), null);
    expect(noPrevious.adjustments[0].params).toEqual({ scope: 'long', distanceKm: 18 });

    const tooOld = makeContext([longSession(1, '2026-12-06', 18000)]);
    expect(R03.evaluate(tooOld, null)).toEqual({ advice: [], adjustments: [] });

    const future = makeContext([longSession(1, '2026-12-20', 18000)]);
    expect(R03.evaluate(future, null)).toEqual({ advice: [], adjustments: [] });
  });
});
