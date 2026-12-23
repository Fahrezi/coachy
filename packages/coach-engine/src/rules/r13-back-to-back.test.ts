import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type { Activity, FitnessProfile, Goal, Plan, PlannedSession } from '@coach/shared';

import type { EvaluateContext } from '../types';
import { R13 } from './r13-back-to-back';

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
  kind: string,
  targetPace: number | null,
): PlannedSession {
  return {
    id: sid(n),
    weekNo: 1,
    day: slot === 'quality' ? 'sat' : 'sun',
    date,
    slot,
    kind,
    title: kind,
    plannedDistanceM: 10000,
    targets: targetPace === null ? [] : [{ label: kind, paceSecPerKm: targetPace }],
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
        plannedKm: 20,
        isRecovery: false,
        sessions,
      },
    ],
  };
}

function run(n: number, localDate: string, paceSecPerKm: number): Activity {
  return {
    ...ENV,
    id: sid(n),
    source: 'manual',
    startTime: `${localDate}T06:00:00.000Z`,
    localDate,
    distanceM: 10000,
    movingTimeS: paceSecPerKm * 10,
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

function makeContext(activities: Activity[], sessions: PlannedSession[]): EvaluateContext {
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

const SATURDAY_QUALITY = session(1, '2026-12-12', 'quality', 'quality', 300);
const SUNDAY_LONG = session(2, '2026-12-13', 'long', 'long', 380);

describe('R13 back_to_back', () => {
  it('triggers a warn advice when Saturday quality is more than 10 s/km slower than target before a Sunday long run', () => {
    const context = makeContext([run(10, '2026-12-12', 315)], [SATURDAY_QUALITY, SUNDAY_LONG]);
    const before = JSON.stringify(context);
    const result = R13.evaluate(context, null);
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('warn');
    expect(result.advice[0].activityId).toBe(sid(10));
    expect(result.advice[0].plannedSessionId).toBe(sid(1));
    expect(result.advice[0].message).toContain('Sunday');
    expect(result.advice[0].why).toBe(R13.why);
    expect(R13.evaluate(context, null)).toEqual(result);
    expect(JSON.stringify(context)).toBe(before);
  });

  it('does not trigger at exactly 10 s/km slow or without a Sunday long session', () => {
    const boundary = makeContext([run(10, '2026-12-12', 310)], [SATURDAY_QUALITY, SUNDAY_LONG]);
    expect(R13.evaluate(boundary, null)).toEqual({ advice: [], adjustments: [] });

    const noLong = makeContext([run(10, '2026-12-12', 330)], [SATURDAY_QUALITY]);
    expect(R13.evaluate(noLong, null)).toEqual({ advice: [], adjustments: [] });
  });

  it('ignores non-Saturday runs, faster runs and missing targets', () => {
    const fridayRun = makeContext([run(10, '2026-12-11', 330)], [SATURDAY_QUALITY, SUNDAY_LONG]);
    expect(R13.evaluate(fridayRun, null)).toEqual({ advice: [], adjustments: [] });

    const fast = makeContext([run(10, '2026-12-12', 295)], [SATURDAY_QUALITY, SUNDAY_LONG]);
    expect(R13.evaluate(fast, null)).toEqual({ advice: [], adjustments: [] });

    const noTarget = makeContext(
      [run(10, '2026-12-12', 330)],
      [session(1, '2026-12-12', 'quality', 'quality', null), SUNDAY_LONG],
    );
    expect(R13.evaluate(noTarget, null)).toEqual({ advice: [], adjustments: [] });
  });

  it('ignores a Saturday run matched to a kind-easy session in the quality slot', () => {
    // The built-in easy/strides run is `{ slot: 'quality', kind: 'easy' }`: not a quality run.
    const easyStrides = makeContext(
      [run(10, '2026-12-12', 330)],
      [session(1, '2026-12-12', 'quality', 'easy', 300), SUNDAY_LONG],
    );
    expect(R13.evaluate(easyStrides, null)).toEqual({ advice: [], adjustments: [] });

    const quality = makeContext(
      [run(10, '2026-12-12', 330)],
      [session(1, '2026-12-12', 'quality', 'quality', 300), SUNDAY_LONG],
    );
    expect(R13.evaluate(quality, null).advice).toHaveLength(1);
  });
});
