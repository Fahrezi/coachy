import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type { Activity, FitnessProfile, Goal, Plan, PlannedSession } from '@coach/shared';

import type { EvaluateContext } from '../types';
import { R05 } from './r05-quality-too-slow';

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

function qualitySession(n: number, date: string, paceSecPerKm: number | null): PlannedSession {
  return {
    id: sid(n),
    weekNo: 1,
    day: 'thu',
    date,
    slot: 'quality',
    kind: 'quality',
    title: 'Quality',
    plannedDistanceM: 10000,
    targets: paceSecPerKm === null ? [] : [{ label: 'threshold', paceSecPerKm }],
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
        sessions: [qualitySession(9, '2026-12-17', 300)],
      },
    ],
  };
}

function qualityRun(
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

const TWO_QUALITY = [qualitySession(1, '2026-12-10', 300), qualitySession(2, '2026-12-12', 300)];

describe('R05 quality_too_slow', () => {
  it('triggers an adjust_pace draft on two consecutive quality runs more than 15 s/km slow', () => {
    const context = makeContext(
      [qualityRun(10, '2026-12-10', 320), qualityRun(11, '2026-12-12', 325)],
      TWO_QUALITY,
    );
    const before = JSON.stringify(context);
    const result = R05.evaluate(context, null);
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('warn');
    expect(result.advice[0].activityId).toBe(sid(11));
    expect(result.advice[0].why).toBe(R05.why);
    expect(result.adjustments).toHaveLength(1);
    expect(result.adjustments[0].type).toBe('adjust_pace');
    expect(result.adjustments[0].params).toEqual({ slowBySecondsPerKm: 10, weeks: 2 });
    expect(R05.evaluate(context, null)).toEqual(result);
    expect(JSON.stringify(context)).toBe(before);
  });

  it('does not trigger at exactly 15 s/km slow or with only one quality run', () => {
    const boundary = makeContext(
      [qualityRun(10, '2026-12-10', 310), qualityRun(11, '2026-12-12', 315)],
      TWO_QUALITY,
    );
    expect(R05.evaluate(boundary, null)).toEqual({ advice: [], adjustments: [] });

    const single = makeContext([qualityRun(10, '2026-12-10', 330)], TWO_QUALITY);
    expect(R05.evaluate(single, null)).toEqual({ advice: [], adjustments: [] });
  });

  it('ignores a missing target, mixed fast/slow runs and future records', () => {
    const noTarget = makeContext(
      [qualityRun(10, '2026-12-10', 330), qualityRun(11, '2026-12-12', 330, sid(2))],
      [qualitySession(1, '2026-12-10', 300), qualitySession(2, '2026-12-12', null)],
    );
    expect(R05.evaluate(noTarget, null)).toEqual({ advice: [], adjustments: [] });

    const mixed = makeContext(
      [qualityRun(10, '2026-12-10', 330), qualityRun(11, '2026-12-12', 300)],
      TWO_QUALITY,
    );
    expect(R05.evaluate(mixed, null)).toEqual({ advice: [], adjustments: [] });

    const future = makeContext([qualityRun(10, '2026-12-20', 330)], TWO_QUALITY);
    expect(R05.evaluate(future, null)).toEqual({ advice: [], adjustments: [] });
  });

  it('does not count matched kind-easy runs as consecutive quality runs', () => {
    // `{ slot: 'quality', kind: 'easy' }` is the template's easy/strides run: not quality.
    const easyStrides = [
      { ...qualitySession(1, '2026-12-10', 300), kind: 'easy' },
      { ...qualitySession(2, '2026-12-12', 300), kind: 'easy' },
    ];
    const context = makeContext(
      [qualityRun(10, '2026-12-10', 330), qualityRun(11, '2026-12-12', 330)],
      easyStrides,
    );
    expect(R05.evaluate(context, null)).toEqual({ advice: [], adjustments: [] });

    // The same slow runs against kind-quality sessions still trigger.
    const quality = makeContext(
      [qualityRun(10, '2026-12-10', 320), qualityRun(11, '2026-12-12', 325)],
      TWO_QUALITY,
    );
    expect(R05.evaluate(quality, null).adjustments).toHaveLength(1);
  });
});
