import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type {
  CompletionReason,
  CompletionValue,
  FitnessProfile,
  Goal,
  PlanWeek,
  RunReview,
} from '@coach/shared';

import type { EvaluateContext } from '../types';
import { R17 } from './r17-skip-pattern';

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

function skippedReview(
  n: number,
  sessionDate: string,
  reason: CompletionReason,
  completion: CompletionValue = 'skipped',
  plannedSessionId: string | null = null,
): RunReview {
  return {
    ...ENV,
    id: sid(n),
    plannedSessionId,
    activityId: null,
    sessionDate,
    reviewedAt: `${sessionDate}T20:00:00.000Z`,
    lateByHours: 0,
    feltStrength: null,
    rpe: null,
    completion,
    completionReason: reason,
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    challenges: [],
  };
}

const NEXT_WEEK: PlanWeek = {
  weekNo: 2,
  phase: 'build',
  startDate: '2026-12-21',
  plannedKm: 30,
  isRecovery: false,
  sessions: [
    {
      id: sid(50),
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
};

function pastWeek(): PlanWeek {
  return {
    weekNo: 1,
    phase: 'build',
    startDate: '2026-12-07',
    plannedKm: 30,
    isRecovery: false,
    sessions: [
      {
        id: sid(41),
        weekNo: 1,
        day: 'tue',
        date: '2026-12-08',
        slot: 'quality',
        kind: 'quality',
        title: 'Intervals',
        plannedDistanceM: 8000,
        targets: [],
        strengthTemplate: null,
        templateSessionId: null,
      },
      {
        id: sid(42),
        weekNo: 1,
        day: 'sun',
        date: '2026-12-13',
        slot: 'long',
        kind: 'long',
        title: 'Long run',
        plannedDistanceM: 16000,
        targets: [],
        strengthTemplate: null,
        templateSessionId: null,
      },
    ],
  };
}

function makeContext(
  runReviews: RunReview[],
  weeks: PlanWeek[] = [pastWeek(), NEXT_WEEK],
): EvaluateContext {
  return {
    profile: PROFILE,
    goal: GOAL,
    fitness: { baseline: BASELINE, paces: PACES },
    plan: { ...ENV, id: sid(92), templateId: 't', version: 1, inputHash: 'h', weeks },
    activities: [],
    strength: { sessions: [], reviews: [], followUps: [] },
    runReviews,
    now: NOW,
  };
}

describe('R17 skip_pattern', () => {
  it('gives info advice for the same reason on 3 skipped sessions without a repeat_week draft', () => {
    const context = makeContext([
      skippedReview(1, '2026-12-02', 'time'),
      skippedReview(2, '2026-12-06', 'time'),
      skippedReview(3, '2026-12-10', 'time'),
    ]);
    const before = JSON.stringify(context);
    const result = R17.evaluate(context, null);

    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('info');
    expect(result.advice[0].message).toContain('Time');
    expect(result.advice[0].message).toContain('shortening the plan');
    expect(result.advice[0].why).toBe(R17.why);
    expect(result.adjustments).toEqual([]);
    expect(R17.evaluate(context, null)).toEqual(result);
    expect(JSON.stringify(context)).toBe(before);
  });

  it('proposes repeat_week only when 2 key sessions were missed', () => {
    const result = R17.evaluate(
      makeContext([
        skippedReview(1, '2026-12-08', 'travel', 'skipped', sid(41)),
        skippedReview(2, '2026-12-09', 'travel', 'shortened'),
        skippedReview(3, '2026-12-13', 'travel', 'skipped', sid(42)),
      ]),
      null,
    );
    expect(result.advice).toHaveLength(1);
    expect(result.adjustments).toHaveLength(1);
    expect(result.adjustments[0].type).toBe('repeat_week');
    expect(result.adjustments[0].ruleId).toBe('R17');
    expect(result.adjustments[0].targetWeekNo).toBe(2);

    const oneKey = R17.evaluate(
      makeContext([
        skippedReview(1, '2026-12-08', 'travel', 'skipped', sid(41)),
        skippedReview(2, '2026-12-09', 'travel'),
        skippedReview(3, '2026-12-10', 'travel'),
      ]),
      null,
    );
    expect(oneKey.advice).toHaveLength(1);
    expect(oneKey.adjustments).toEqual([]);
  });

  it('does not trigger on spread-out dates, mixed reasons or as-planned reviews', () => {
    expect(
      R17.evaluate(
        makeContext([
          skippedReview(1, '2026-11-01', 'time'),
          skippedReview(2, '2026-11-20', 'time'),
          skippedReview(3, '2026-12-10', 'time'),
        ]),
        null,
      ),
    ).toEqual({ advice: [], adjustments: [] });
    expect(
      R17.evaluate(
        makeContext([
          skippedReview(1, '2026-12-05', 'time'),
          skippedReview(2, '2026-12-06', 'travel'),
          skippedReview(3, '2026-12-07', 'sick'),
        ]),
        null,
      ),
    ).toEqual({ advice: [], adjustments: [] });
    expect(
      R17.evaluate(
        makeContext([
          skippedReview(1, '2026-12-05', 'time', 'as_planned'),
          skippedReview(2, '2026-12-06', 'time', 'as_planned'),
          skippedReview(3, '2026-12-07', 'time', 'as_planned'),
        ]),
        null,
      ),
    ).toEqual({ advice: [], adjustments: [] });
  });

  it('counts shortened sessions, the 28-day boundary and unsorted input deterministically', () => {
    const unsorted = [
      skippedReview(3, '2026-12-11', 'heat', 'shortened'),
      skippedReview(1, '2026-11-16', 'heat'),
      skippedReview(2, '2026-12-05', 'heat'),
    ];
    const result = R17.evaluate(makeContext(unsorted), null);
    expect(result.advice).toHaveLength(1);
    expect(R17.evaluate(makeContext(unsorted), null)).toEqual(result);

    const outsideWindow = R17.evaluate(
      makeContext([
        skippedReview(1, '2026-11-15', 'heat'),
        skippedReview(2, '2026-12-05', 'heat'),
        skippedReview(3, '2026-12-11', 'heat'),
      ]),
      null,
    );
    expect(outsideWindow).toEqual({ advice: [], adjustments: [] });
  });
});
