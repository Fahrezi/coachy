import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type { Activity, FitnessProfile, Goal, RunReview } from '@coach/shared';

import type { EvaluateContext } from '../types';
import { R08 } from './r08-pain';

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

function run(n: number, localDate: string, painFlag: boolean): Activity {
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
    rpe: null,
    painFlag,
    note: null,
    plannedSessionId: null,
    fileSha256: null,
    laps: [],
  };
}

function painReview(n: number, sessionDate: string, severity: number): RunReview {
  const level = severity >= 4 ? 'pain' : 'niggle';
  return {
    ...ENV,
    id: sid(n),
    plannedSessionId: null,
    activityId: null,
    sessionDate,
    reviewedAt: NOW,
    lateByHours: 0,
    feltStrength: 3,
    rpe: 7,
    painLabel: level,
    pain: [{ area: 'knee', side: 'left', severity, effect: 'none' }],
    painLevel: level,
    challenges: [],
  };
}

function makeContext(activities: Activity[], runReviews: RunReview[] = []): EvaluateContext {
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
          startDate: '2026-12-14',
          plannedKm: 20,
          isRecovery: false,
          sessions: [
            {
              id: sid(2),
              weekNo: 1,
              day: 'tue',
              date: '2026-12-15',
              slot: 'quality',
              kind: 'quality',
              title: 'Quality',
              plannedDistanceM: 8000,
              targets: [],
              strengthTemplate: null,
              templateSessionId: null,
            },
          ],
        },
      ],
    },
    activities,
    strength: { sessions: [], reviews: [], followUps: [] },
    runReviews,
    now: NOW,
  };
}

describe('R08 pain', () => {
  it('triggers an alert advice and reduce_volume draft on an activity pain flag', () => {
    const context = makeContext([run(1, '2026-12-13', true)]);
    const before = JSON.stringify(context);
    const result = R08.evaluate(context, null);
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('alert');
    expect(result.advice[0].activityId).toBe(sid(1));
    expect(result.advice[0].message).toContain('professional');
    expect(result.advice[0].why).toBe(R08.why);
    expect(result.adjustments).toHaveLength(1);
    expect(result.adjustments[0].type).toBe('reduce_volume');
    expect(result.adjustments[0].params).toEqual({ pct: 10 });
    expect(R08.evaluate(context, null)).toEqual(result);
    expect(JSON.stringify(context)).toBe(before);
  });

  it('does not trigger without a pain flag or derived pain review', () => {
    expect(R08.evaluate(makeContext([run(1, '2026-12-13', false)]), null)).toEqual({
      advice: [],
      adjustments: [],
    });
    expect(R08.evaluate(makeContext([], [painReview(5, '2026-12-13', 3)]), null)).toEqual({
      advice: [],
      adjustments: [],
    });
    expect(R08.evaluate(makeContext([run(1, '2026-12-20', true)]), null)).toEqual({
      advice: [],
      adjustments: [],
    });
  });

  it('treats a derived pain level from a run review as pain', () => {
    const result = R08.evaluate(makeContext([], [painReview(5, '2026-12-13', 5)]), null);
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('alert');
    expect(result.adjustments).toHaveLength(1);
  });
});
