import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type {
  FitnessProfile,
  Goal,
  NextDayFollowUp,
  PlanWeek,
  StrengthReview,
} from '@coach/shared';

import type { EvaluateContext } from '../types';
import { R21 } from './r21-strength-to-run-conflict';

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

function strengthReview(n: number, date: string, exerciseId = 'back-squat'): StrengthReview {
  return {
    ...ENV,
    id: sid(n),
    plannedSessionId: null,
    date,
    template: 'A',
    exercises: [
      {
        exerciseId,
        sets: [
          { setNo: 1, plannedReps: 8, plannedWeightKg: 60, reps: 8, weightKg: 60, done: true },
        ],
        repsInReserve: 2,
        extraSetsPossible: 0,
        form: 'clean',
        difficulty: 'as_expected',
      },
    ],
    strengthFeel: 4,
    rpe: 6,
    challenges: [],
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    reviewedAt: `${date}T18:00:00.000Z`,
    lateByHours: 0,
  };
}

function followUp(
  n: number,
  strengthReviewId: string,
  date: string,
  legSoreness: 0 | 1 | 2 | 3,
): NextDayFollowUp {
  return { ...ENV, id: sid(n), strengthReviewId, date, legSoreness };
}

function session(
  id: string,
  date: string,
  slot: 'quality' | 'long' | 'strength',
  kind: string,
): PlanWeek['sessions'][number] {
  return {
    id,
    weekNo: 1,
    day: 'tue',
    date,
    slot,
    kind,
    title: kind,
    plannedDistanceM: slot === 'strength' ? 0 : 8000,
    targets: [],
    strengthTemplate: slot === 'strength' ? 'A' : null,
    templateSessionId: null,
  };
}

function weeks(
  runDates: string[] = ['2026-12-10'],
  futureStrengthDate = '2026-12-16',
  futureWeekStart = '2026-12-14',
): PlanWeek[] {
  return [
    {
      weekNo: 1,
      phase: 'build',
      startDate: '2026-11-30',
      plannedKm: 30,
      isRecovery: false,
      sessions: runDates.map((date, index) => session(sid(40 + index), date, 'quality', 'quality')),
    },
    {
      weekNo: 2,
      phase: 'build',
      startDate: futureWeekStart,
      plannedKm: 30,
      isRecovery: false,
      sessions: [session(sid(60), futureStrengthDate, 'strength', 'strength')],
    },
  ];
}

function makeContext(
  strengthReviews: StrengthReview[],
  followUps: NextDayFollowUp[],
  planWeeks: PlanWeek[] = weeks(),
): EvaluateContext {
  return {
    profile: PROFILE,
    goal: GOAL,
    fitness: { baseline: BASELINE, paces: PACES },
    plan: { ...ENV, id: sid(92), templateId: 't', version: 1, inputHash: 'h', weeks: planWeeks },
    activities: [],
    strength: { sessions: [], reviews: strengthReviews, followUps },
    runReviews: [],
    now: NOW,
  };
}

describe('R21 strength_to_run_conflict', () => {
  it('warns when sore legs follow lower-body strength before a quality run within 48 hours', () => {
    const context = makeContext(
      [strengthReview(1, '2026-12-08')],
      [followUp(1, sid(1), '2026-12-09', 2)],
    );
    const before = JSON.stringify(context);
    const result = R21.evaluate(context, null);

    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('warn');
    expect(result.advice[0].message).toContain('soreness was 2/3');
    expect(result.advice[0].why).toBe(R21.why);
    expect(result.advice[0].plannedSessionId).toBe(sid(40));
    expect(result.adjustments).toEqual([]);
    expect(R21.evaluate(context, null)).toEqual(result);
    expect(JSON.stringify(context)).toBe(before);
  });

  it('does not trigger with mild soreness, an upper-body session or no run within 48 hours', () => {
    expect(
      R21.evaluate(
        makeContext([strengthReview(1, '2026-12-08')], [followUp(1, sid(1), '2026-12-09', 1)]),
        null,
      ),
    ).toEqual({ advice: [], adjustments: [] });

    expect(
      R21.evaluate(
        makeContext(
          [strengthReview(1, '2026-12-08', 'bench-press')],
          [followUp(1, sid(1), '2026-12-09', 3)],
        ),
        null,
      ),
    ).toEqual({ advice: [], adjustments: [] });

    expect(
      R21.evaluate(
        makeContext(
          [strengthReview(1, '2026-12-07')],
          [followUp(1, sid(1), '2026-12-08', 2)],
          weeks(['2026-12-10']),
        ),
        null,
      ),
    ).toEqual({ advice: [], adjustments: [] });
  });

  it('proposes strength_move_earlier after two occurrences', () => {
    const planWeeks = weeks(['2026-12-01', '2026-12-10'], '2026-12-16');
    const context = makeContext(
      [strengthReview(1, '2026-11-30'), strengthReview(2, '2026-12-08')],
      [followUp(1, sid(1), '2026-12-01', 2), followUp(2, sid(2), '2026-12-09', 3)],
      planWeeks,
    );
    const result = R21.evaluate(context, null);
    expect(result.advice).toHaveLength(2);
    expect(result.adjustments).toHaveLength(1);
    expect(result.adjustments[0].type).toBe('strength_move_earlier');
    expect(result.adjustments[0].ruleId).toBe('R21');
    expect(result.adjustments[0].targetSessionId).toBe(sid(60));
    expect(result.adjustments[0].params).toEqual({
      sessionId: sid(60),
      daysEarlier: 2,
      earliestWeekday: 'mon',
    });
  });

  it('proposes a lighter session when the strength work already sits on the first weekday', () => {
    const result = R21.evaluate(
      makeContext(
        [strengthReview(1, '2026-11-30'), strengthReview(2, '2026-12-08')],
        [followUp(1, sid(1), '2026-12-01', 2), followUp(2, sid(2), '2026-12-09', 3)],
        weeks(['2026-12-01', '2026-12-10'], '2026-12-21', '2026-12-21'),
      ),
      null,
    );
    expect(result.adjustments).toHaveLength(1);
    expect(result.adjustments[0].type).toBe('strength_reduce');
    expect(result.adjustments[0].params).toEqual({ reducePct: 5 });
  });

  it('warns on the 48-hour boundary, ignores deleted work and is deterministic on unsorted input', () => {
    const boundary = R21.evaluate(
      makeContext(
        [strengthReview(1, '2026-12-08')],
        [followUp(1, sid(1), '2026-12-09', 2)],
        weeks(['2026-12-10']),
      ),
      null,
    );
    expect(boundary.advice).toHaveLength(1);

    const deleted = R21.evaluate(
      makeContext(
        [strengthReview(1, '2026-12-08')],
        [
          { ...followUp(1, sid(1), '2026-12-09', 3), deletedAt: NOW },
          followUp(2, sid(1), '2026-12-09', 1),
        ],
      ),
      null,
    );
    expect(deleted).toEqual({ advice: [], adjustments: [] });

    const unsorted = makeContext(
      [strengthReview(2, '2026-12-08'), strengthReview(1, '2026-11-30')],
      [followUp(2, sid(2), '2026-12-09', 2), followUp(1, sid(1), '2026-12-01', 2)],
      weeks(['2026-12-01', '2026-12-10'], '2026-12-16'),
    );
    const first = R21.evaluate(unsorted, null);
    expect(first.advice).toHaveLength(2);
    expect(R21.evaluate(unsorted, null)).toEqual(first);
  });
});
