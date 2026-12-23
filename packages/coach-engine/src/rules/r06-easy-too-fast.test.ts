import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type { Activity, FitnessProfile, Goal, PlannedSession } from '@coach/shared';

import type { EvaluateContext } from '../types';
import { R06 } from './r06-easy-too-fast';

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

function easySession(n: number, date: string, slot: PlannedSession['slot']): PlannedSession {
  return {
    id: sid(n),
    weekNo: 1,
    day: 'sun',
    date,
    slot,
    kind: slot === 'long' ? 'long' : 'easy',
    title: 'Easy',
    plannedDistanceM: 10000,
    targets: [],
    strengthTemplate: null,
    templateSessionId: null,
  };
}

function run(
  n: number,
  localDate: string,
  paceSecPerKm: number,
  plannedSessionId: string | null = null,
): Activity {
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
    plannedSessionId,
    fileSha256: null,
    laps: [],
  };
}

function makeContext(activities: Activity[]): EvaluateContext {
  return {
    profile: PROFILE,
    goal: GOAL,
    fitness: { baseline: BASELINE, paces: PACES },
    plan: {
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
          sessions: [easySession(1, '2026-12-13', 'long')],
        },
      ],
    },
    activities,
    strength: { sessions: [], reviews: [], followUps: [] },
    runReviews: [],
    now: NOW,
  };
}

describe('R06 easy_too_fast', () => {
  it('triggers a warn advice when an easy run is faster than easyFast - 15 s/km', () => {
    const context = makeContext([run(10, '2026-12-13', 300)]);
    const before = JSON.stringify(context);
    const result = R06.evaluate(context, null);
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('warn');
    expect(result.advice[0].why).toBe(R06.why);
    expect(result.advice[0].activityId).toBe(sid(10));
    expect(result.advice[0].plannedSessionId).toBe(sid(1));
    expect(R06.evaluate(context, null)).toEqual(result);
    expect(JSON.stringify(context)).toBe(before);
  });

  it('does not trigger at exactly easyFast - 15 s/km or slower', () => {
    expect(R06.evaluate(makeContext([run(10, '2026-12-13', 305)]), null)).toEqual({
      advice: [],
      adjustments: [],
    });
    expect(R06.evaluate(makeContext([run(10, '2026-12-13', 330)]), null)).toEqual({
      advice: [],
      adjustments: [],
    });
  });

  it('also triggers on a long run and ignores quality runs and future records', () => {
    const longRun = R06.evaluate(makeContext([run(10, '2026-12-13', 300, sid(1))]), null);
    expect(longRun.advice).toHaveLength(1);
    expect(longRun.advice[0].plannedSessionId).toBe(sid(1));

    const future = R06.evaluate(makeContext([run(10, '2026-12-20', 300)]), null);
    expect(future).toEqual({ advice: [], adjustments: [] });

    const quality = makeContext([run(10, '2026-12-13', 280)]);
    quality.plan.weeks[0].sessions[0].slot = 'quality';
    quality.plan.weeks[0].sessions[0].kind = 'quality';
    expect(R06.evaluate(quality, null)).toEqual({ advice: [], adjustments: [] });
  });

  it('treats a matched kind-easy session in the quality slot as an easy run', () => {
    // The built-in template's easy/strides run is `{ slot: 'quality', kind: 'easy' }`.
    const context = makeContext([run(10, '2026-12-13', 300)]);
    context.plan.weeks[0].sessions = [easySession(1, '2026-12-13', 'quality')];
    const result = R06.evaluate(context, null);
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('warn');
    expect(result.advice[0].plannedSessionId).toBe(sid(1));

    const qualityKind = makeContext([run(10, '2026-12-13', 300)]);
    qualityKind.plan.weeks[0].sessions = [
      { ...easySession(1, '2026-12-13', 'quality'), kind: 'quality' },
    ];
    expect(R06.evaluate(qualityKind, null)).toEqual({ advice: [], adjustments: [] });
  });
});
