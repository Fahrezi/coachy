import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type { Activity, FitnessProfile, Goal } from '@coach/shared';

import type { EvaluateContext } from '../types';
import { R09 } from './r09-fueling-reminder';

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

function run(n: number, localDate: string, distanceM: number): Activity {
  return {
    ...ENV,
    id: sid(n),
    source: 'manual',
    startTime: `${localDate}T06:00:00.000Z`,
    localDate,
    distanceM,
    movingTimeS: distanceM / 3,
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

describe('R09 fueling_reminder', () => {
  it('triggers an info fueling advice on a long run of at least 18 km', () => {
    const context = makeContext([run(1, '2026-12-13', 18000)]);
    const before = JSON.stringify(context);
    const result = R09.evaluate(context, null);
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('info');
    expect(result.advice[0].activityId).toBe(sid(1));
    expect(result.advice[0].message).toContain('fueling');
    expect(result.advice[0].why).toBe(R09.why);
    expect(result).toEqual(R09.evaluate(context, null));
    expect(JSON.stringify(context)).toBe(before);
  });

  it('does not trigger below 18 km', () => {
    expect(R09.evaluate(makeContext([run(1, '2026-12-13', 17999)]), null)).toEqual({
      advice: [],
      adjustments: [],
    });
    expect(R09.evaluate(makeContext([run(1, '2026-12-13', 12000)]), null)).toEqual({
      advice: [],
      adjustments: [],
    });
  });

  it('uses only the latest qualifying long run and ignores future records', () => {
    const two = R09.evaluate(
      makeContext([run(1, '2026-12-10', 20000), run(2, '2026-12-13', 24000)]),
      null,
    );
    expect(two.advice).toHaveLength(1);
    expect(two.advice[0].activityId).toBe(sid(2));
    expect(two.advice[0].message).toContain('24.0 km');

    const future = R09.evaluate(makeContext([run(1, '2026-12-20', 20000)]), null);
    expect(future).toEqual({ advice: [], adjustments: [] });
  });
});
