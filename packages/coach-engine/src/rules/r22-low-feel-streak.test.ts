import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type { FitnessProfile, Goal, PlanWeek, RunReview, StrengthReview } from '@coach/shared';

import type { EvaluateContext } from '../types';
import { R22 } from './r22-low-feel-streak';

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

function runReview(n: number, sessionDate: string, feltStrength: number | null): RunReview {
  const skipped = feltStrength === null;
  return {
    ...ENV,
    id: sid(n),
    plannedSessionId: null,
    activityId: null,
    sessionDate,
    reviewedAt: `${sessionDate}T20:00:00.000Z`,
    lateByHours: 0,
    feltStrength,
    rpe: skipped ? null : 5,
    ...(skipped ? { completion: 'skipped' as const, completionReason: 'time' as const } : {}),
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    challenges: [],
  };
}

function strengthReview(n: number, date: string, strengthFeel: number): StrengthReview {
  return {
    ...ENV,
    id: sid(n),
    plannedSessionId: null,
    date,
    template: 'A',
    exercises: [],
    strengthFeel,
    rpe: 6,
    challenges: [],
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    reviewedAt: `${date}T18:00:00.000Z`,
    lateByHours: 0,
  };
}

function makeContext(
  runReviews: RunReview[],
  strengthReviews: StrengthReview[] = [],
): EvaluateContext {
  const weeks: PlanWeek[] = [
    {
      weekNo: 2,
      phase: 'build',
      startDate: '2026-12-21',
      plannedKm: 30,
      isRecovery: false,
      sessions: [
        {
          id: sid(60),
          weekNo: 2,
          day: 'tue',
          date: '2026-12-22',
          slot: 'quality',
          kind: 'quality',
          title: 'Intervals',
          plannedDistanceM: 8000,
          targets: [],
          strengthTemplate: null,
          templateSessionId: null,
        },
      ],
    },
  ];
  return {
    profile: PROFILE,
    goal: GOAL,
    fitness: { baseline: BASELINE, paces: PACES },
    plan: { ...ENV, id: sid(92), templateId: 't', version: 1, inputHash: 'h', weeks },
    activities: [],
    strength: { sessions: [], reviews: strengthReviews, followUps: [] },
    runReviews,
    now: NOW,
  };
}

describe('R22 low_feel_streak', () => {
  it('warns and proposes extend_recovery after 3 consecutive low-feel reviews of both kinds', () => {
    const context = makeContext(
      [runReview(1, '2026-12-10', 2), runReview(3, '2026-12-13', 1)],
      [strengthReview(2, '2026-12-12', 2)],
    );
    const before = JSON.stringify(context);
    const result = R22.evaluate(context, null);

    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('warn');
    expect(result.advice[0].message).toContain('3 reviews in a row');
    expect(result.advice[0].why).toBe(R22.why);
    expect(result.adjustments).toHaveLength(1);
    expect(result.adjustments[0].type).toBe('extend_recovery');
    expect(result.adjustments[0].ruleId).toBe('R22');
    expect(result.adjustments[0].targetWeekNo).toBe(2);
    expect(R22.evaluate(context, null)).toEqual(result);
    expect(JSON.stringify(context)).toBe(before);
  });

  it('does not trigger on 2 low reviews or on a streak broken by a normal review', () => {
    expect(
      R22.evaluate(
        makeContext([runReview(1, '2026-12-11', 2), runReview(2, '2026-12-12', 1)]),
        null,
      ),
    ).toEqual({ advice: [], adjustments: [] });

    expect(
      R22.evaluate(
        makeContext([
          runReview(1, '2026-12-09', 2),
          runReview(2, '2026-12-11', 4),
          runReview(3, '2026-12-13', 1),
        ]),
        null,
      ),
    ).toEqual({ advice: [], adjustments: [] });

    expect(R22.evaluate(makeContext([]), null)).toEqual({ advice: [], adjustments: [] });
  });

  it('ignores skipped reviews without a felt strength and orders unsorted input by date then id', () => {
    const skippedInBetween = makeContext([
      runReview(1, '2026-12-09', 1),
      runReview(2, '2026-12-11', null),
      runReview(3, '2026-12-12', 2),
      runReview(4, '2026-12-13', 2),
    ]);
    const result = R22.evaluate(skippedInBetween, null);
    expect(result.advice).toHaveLength(1);
    expect(result.adjustments).toHaveLength(1);

    const unsorted = makeContext(
      [runReview(4, '2026-12-13', 2), runReview(1, '2026-12-09', 1)],
      [strengthReview(3, '2026-12-12', 1), strengthReview(2, '2026-12-11', 4)],
    );
    const unsortedResult = R22.evaluate(unsorted, null);
    expect(unsortedResult).toEqual({ advice: [], adjustments: [] });
    expect(R22.evaluate(unsorted, null)).toEqual(unsortedResult);
  });
});
