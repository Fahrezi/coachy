import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type { Activity, FitnessProfile, Goal } from '@coach/shared';

import type { EvaluateContext } from '../types';
import { R07 } from './r07-high-rpe';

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

function run(n: number, localDate: string, rpe: number | null): Activity {
  return {
    ...ENV,
    id: sid(n),
    source: 'manual',
    startTime: `${localDate}T06:00:00.000Z`,
    localDate,
    distanceM: 8000,
    movingTimeS: 2800,
    avgHr: null,
    maxHr: null,
    cadence: null,
    elevationGainM: null,
    rpe,
    painFlag: false,
    note: null,
    plannedSessionId: null,
    fileSha256: null,
    laps: [],
  };
}

function makeContext(activities: Activity[]): EvaluateContext {
  return {
    profile: PROFILE,
    goal: GOAL,
    fitness: { baseline: BASELINE, paces: PACES },
    plan: { ...ENV, id: sid(92), templateId: 't', version: 1, inputHash: 'h', weeks: [] },
    activities,
    strength: { sessions: [], reviews: [], followUps: [] },
    runReviews: [],
    now: NOW,
  };
}

describe('R07 high_rpe', () => {
  it('triggers a warn advice on a single RPE 9 session', () => {
    const context = makeContext([run(1, '2026-12-13', 9)]);
    const before = JSON.stringify(context);
    const result = R07.evaluate(context, null);
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('warn');
    expect(result.advice[0].activityId).toBe(sid(1));
    expect(result.advice[0].message).toContain('easier');
    expect(result.advice[0].why).toBe(R07.why);
    expect(R07.evaluate(context, null)).toEqual(result);
    expect(JSON.stringify(context)).toBe(before);
  });

  it('does not trigger with low RPE, a single RPE 8 or future-dated RPE', () => {
    expect(R07.evaluate(makeContext([run(1, '2026-12-13', 7)]), null)).toEqual({
      advice: [],
      adjustments: [],
    });
    expect(R07.evaluate(makeContext([run(1, '2026-12-13', 8)]), null)).toEqual({
      advice: [],
      adjustments: [],
    });
    expect(R07.evaluate(makeContext([run(1, '2026-12-20', 10)]), null)).toEqual({
      advice: [],
      adjustments: [],
    });
  });

  it('pins the 5-day pair boundary for two RPE 8 sessions', () => {
    const boundary = makeContext([run(1, '2026-12-08', 8), run(2, '2026-12-13', 8)]);
    expect(R07.evaluate(boundary, null).advice).toHaveLength(1);

    const tooFar = makeContext([run(1, '2026-12-07', 8), run(2, '2026-12-13', 8)]);
    expect(R07.evaluate(tooFar, null)).toEqual({ advice: [], adjustments: [] });
  });
});
