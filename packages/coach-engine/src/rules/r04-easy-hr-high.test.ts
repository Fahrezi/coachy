import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type { Activity, FitnessProfile, Goal, PlannedSession } from '@coach/shared';

import type { EvaluateContext } from '../types';
import { R04 } from './r04-easy-hr-high';

const NOW = '2026-12-14T08:00:00.000Z';
const ENV = { schemaVersion: 1 as const, createdAt: NOW, updatedAt: NOW, deletedAt: null };
const sid = (n: number) => `01ARZ3NDEKTSV4RRFFQ69G5F${String(n).padStart(2, '0')}`;
const BASE_PROFILE: FitnessProfile = {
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
  restingHr: 60,
  maxHr: 190,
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

function easyRun(n: number, localDate: string, avgHr: number | null): Activity {
  return {
    ...ENV,
    id: sid(n),
    source: 'manual',
    startTime: `${localDate}T06:00:00.000Z`,
    localDate,
    distanceM: 8000,
    movingTimeS: 2900,
    avgHr,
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

/**
 * A matched easy session in the built-in template shape: the easy/strides run carries
 * `slot: 'quality'` with `kind: 'easy'`, so the kind must decide the class.
 */
function easyStridesSession(n: number, date: string): PlannedSession {
  return {
    id: sid(n),
    weekNo: 1,
    day: 'fri',
    date,
    slot: 'quality',
    kind: 'easy',
    title: 'Easy + strides',
    plannedDistanceM: 8000,
    targets: [],
    strengthTemplate: null,
    templateSessionId: null,
  };
}

function makeContext(
  activities: Activity[],
  profileOverrides: Partial<FitnessProfile> = {},
  sessions: PlannedSession[] = [],
): EvaluateContext {
  return {
    profile: { ...BASE_PROFILE, ...profileOverrides },
    goal: GOAL,
    fitness: { baseline: BASELINE, paces: PACES },
    plan: {
      ...ENV,
      id: sid(92),
      templateId: 't',
      version: 1,
      inputHash: 'h',
      weeks:
        sessions.length === 0
          ? []
          : [
              {
                weekNo: 1,
                phase: 'build',
                startDate: '2026-12-07',
                plannedKm: 24,
                isRecovery: false,
                sessions,
              },
            ],
    },
    activities,
    strength: { sessions: [], reviews: [], followUps: [] },
    runReviews: [],
    now: NOW,
  };
}

describe('R04 easy_hr_high', () => {
  it('triggers a warn slow-down advice on two consecutive easy runs above the calibrated ceiling', () => {
    const context = makeContext([easyRun(1, '2026-12-11', 165), easyRun(2, '2026-12-13', 170)]);
    const before = JSON.stringify(context);
    const result = R04.evaluate(context, null);
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('warn');
    expect(result.advice[0].activityId).toBe(sid(2));
    expect(result.advice[0].why).toBe(R04.why);
    expect(R04.evaluate(context, null)).toEqual(result);
    expect(JSON.stringify(context)).toBe(before);
  });

  it('does not trigger when maxHr is missing or HR data is missing', () => {
    const noMax = makeContext([easyRun(1, '2026-12-11', 165), easyRun(2, '2026-12-13', 170)], {
      maxHr: undefined,
    });
    expect(R04.evaluate(noMax, null)).toEqual({ advice: [], adjustments: [] });

    const missing = makeContext([easyRun(1, '2026-12-11', 165), easyRun(2, '2026-12-13', null)]);
    expect(R04.evaluate(missing, null)).toEqual({ advice: [], adjustments: [] });

    const below = makeContext([easyRun(1, '2026-12-11', 150), easyRun(2, '2026-12-13', 157)]);
    expect(R04.evaluate(below, null)).toEqual({ advice: [], adjustments: [] });
  });

  it('adds a recovery-week advice on three high-HR easy runs within three weeks and uses the restingHr default', () => {
    const three = makeContext([
      easyRun(1, '2026-12-01', 168),
      easyRun(2, '2026-12-08', 168),
      easyRun(3, '2026-12-13', 168),
    ]);
    const result = R04.evaluate(three, null);
    expect(result.advice).toHaveLength(2);
    expect(result.advice.map((item) => item.severity).sort()).toEqual(['info', 'warn']);
    expect(result.advice.some((item) => item.message.includes('recovery week'))).toBe(true);

    const defaultResting = makeContext(
      [easyRun(1, '2026-12-11', 171), easyRun(2, '2026-12-13', 171)],
      { restingHr: undefined },
    );
    expect(R04.evaluate(defaultResting, null).advice).toHaveLength(1);

    const oldHigh = makeContext([
      easyRun(1, '2026-11-01', 170),
      easyRun(2, '2026-11-02', 170),
      easyRun(3, '2026-12-13', 150),
    ]);
    expect(R04.evaluate(oldHigh, null)).toEqual({ advice: [], adjustments: [] });
  });

  it('treats a matched kind-easy session in the quality slot as an easy run', () => {
    const context = makeContext(
      [easyRun(1, '2026-12-11', 165), easyRun(2, '2026-12-13', 170)],
      {},
      [easyStridesSession(20, '2026-12-11'), easyStridesSession(21, '2026-12-13')],
    );
    const result = R04.evaluate(context, null);
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('warn');
    expect(result.advice[0].activityId).toBe(sid(2));

    // A matched kind-quality session on the same runs is still excluded.
    const qualitySession = { ...easyStridesSession(20, '2026-12-11'), kind: 'quality' };
    const quality = makeContext(
      [easyRun(1, '2026-12-11', 165), easyRun(2, '2026-12-13', 170)],
      {},
      [qualitySession, { ...easyStridesSession(21, '2026-12-13'), kind: 'quality' }],
    );
    expect(R04.evaluate(quality, null)).toEqual({ advice: [], adjustments: [] });
  });
});
