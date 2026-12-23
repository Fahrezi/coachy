import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type {
  FitnessProfile,
  Goal,
  PlanWeek,
  RunReview,
  StrengthExerciseReview,
  StrengthReview,
} from '@coach/shared';

import type { EvaluateContext } from '../types';
import { R18 } from './r18-strength-progress';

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

function exercise(
  exerciseId: string,
  weightKg = 60,
  overrides: Partial<StrengthExerciseReview> = {},
): StrengthExerciseReview {
  return {
    exerciseId,
    sets: [
      { setNo: 1, plannedReps: 8, plannedWeightKg: weightKg, reps: 8, weightKg, done: true },
      { setNo: 2, plannedReps: 8, plannedWeightKg: weightKg, reps: 8, weightKg, done: true },
    ],
    repsInReserve: 3,
    extraSetsPossible: 2,
    form: 'clean',
    difficulty: 'as_expected',
    ...overrides,
  };
}

function strengthReview(
  n: number,
  date: string,
  exercises: StrengthExerciseReview[],
  overrides: Partial<StrengthReview> = {},
): StrengthReview {
  return {
    ...ENV,
    id: sid(n),
    plannedSessionId: null,
    date,
    template: 'A',
    exercises,
    strengthFeel: 4,
    rpe: 6,
    challenges: [],
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    reviewedAt: `${date}T18:00:00.000Z`,
    lateByHours: 0,
    ...overrides,
  };
}

function planWeek(phase: PlanWeek['phase'], withStrength = true): PlanWeek {
  return {
    weekNo: 2,
    phase,
    startDate: '2026-12-14',
    plannedKm: 30,
    isRecovery: false,
    sessions: withStrength
      ? [
          {
            id: sid(60),
            weekNo: 2,
            day: 'tue',
            date: '2026-12-15',
            slot: 'strength',
            kind: 'strength',
            title: 'Strength A',
            plannedDistanceM: 0,
            targets: [],
            strengthTemplate: 'A',
            templateSessionId: null,
          },
        ]
      : [
          {
            id: sid(61),
            weekNo: 2,
            day: 'tue',
            date: '2026-12-15',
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
  strengthReviews: StrengthReview[],
  weeks: PlanWeek[] = [planWeek('base')],
  runReviews: RunReview[] = [],
): EvaluateContext {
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

function twoGoodSessions(exerciseId: string, weightKg = 60): StrengthReview[] {
  return [
    strengthReview(1, '2026-12-08', [exercise(exerciseId, weightKg)]),
    strengthReview(2, '2026-12-13', [exercise(exerciseId, weightKg)]),
  ];
}

function niggleReview(): RunReview {
  return {
    ...ENV,
    id: sid(80),
    plannedSessionId: null,
    activityId: null,
    sessionDate: '2026-12-13',
    reviewedAt: '2026-12-13T20:00:00.000Z',
    lateByHours: 0,
    feltStrength: 4,
    rpe: 5,
    painLabel: 'niggle',
    pain: [{ area: 'calf', side: 'left', severity: 2, effect: 'none' }],
    painLevel: 'niggle',
    challenges: [],
  };
}

describe('R18 strength_progress', () => {
  it('proposes a +5 kg lower-body increase after two qualifying sessions', () => {
    const context = makeContext(twoGoodSessions('back-squat'));
    const before = JSON.stringify(context);
    const result = R18.evaluate(context, null);

    expect(result.advice).toEqual([]);
    expect(result.adjustments).toHaveLength(1);
    expect(result.adjustments[0].type).toBe('strength_increase_weight');
    expect(result.adjustments[0].ruleId).toBe('R18');
    expect(result.adjustments[0].targetSessionId).toBe(sid(60));
    expect(result.adjustments[0].targetWeekNo).toBe(2);
    expect(result.adjustments[0].params).toEqual({
      exerciseId: 'back-squat',
      increaseKg: 5,
      plateStepKg: 5,
      isLowerBody: true,
      currentWeightKg: 60,
      weightKg: 65,
    });
    expect(R18.evaluate(context, null)).toEqual(result);
    expect(JSON.stringify(context)).toBe(before);
  });

  it('proposes +2.5 kg upper body and rounds to the plate step', () => {
    const result = R18.evaluate(makeContext(twoGoodSessions('bench-press', 41.2)), null);
    expect(result.adjustments).toHaveLength(1);
    expect(result.adjustments[0].params).toEqual({
      exerciseId: 'bench-press',
      increaseKg: 2.5,
      plateStepKg: 2.5,
      isLowerBody: false,
      currentWeightKg: 41.2,
      weightKg: 42.5,
    });
  });

  it('does not trigger on one session, a missed rep, low reserve or breaking form', () => {
    expect(
      R18.evaluate(makeContext([strengthReview(1, '2026-12-13', [exercise('back-squat')])]), null),
    ).toEqual({ advice: [], adjustments: [] });

    const missedRep = twoGoodSessions('back-squat');
    missedRep[1] = strengthReview(2, '2026-12-13', [
      exercise('back-squat', 60, {
        sets: [
          { setNo: 1, plannedReps: 8, plannedWeightKg: 60, reps: 7, weightKg: 60, done: true },
        ],
      }),
    ]);
    expect(R18.evaluate(makeContext(missedRep), null)).toEqual({ advice: [], adjustments: [] });

    expect(
      R18.evaluate(
        makeContext([
          strengthReview(1, '2026-12-08', [exercise('back-squat', 60, { repsInReserve: 1 })]),
          strengthReview(2, '2026-12-13', [exercise('back-squat', 60, { repsInReserve: 1 })]),
        ]),
        null,
      ),
    ).toEqual({ advice: [], adjustments: [] });

    expect(
      R18.evaluate(
        makeContext([
          strengthReview(1, '2026-12-08', [exercise('back-squat')]),
          strengthReview(2, '2026-12-13', [exercise('back-squat', 60, { form: 'breaking_down' })]),
        ]),
        null,
      ),
    ).toEqual({ advice: [], adjustments: [] });
  });

  it('is gated by phase and by green running readiness', () => {
    const reviews = twoGoodSessions('back-squat');
    expect(R18.evaluate(makeContext(reviews, [planWeek('build')]), null).adjustments).toHaveLength(
      1,
    );
    expect(R18.evaluate(makeContext(reviews, [planWeek('peak')]), null)).toEqual({
      advice: [],
      adjustments: [],
    });
    expect(R18.evaluate(makeContext(reviews, [planWeek('taper')]), null)).toEqual({
      advice: [],
      adjustments: [],
    });
    expect(R18.evaluate(makeContext(reviews, [planWeek('base')], [niggleReview()]), null)).toEqual({
      advice: [],
      adjustments: [],
    });
  });

  it('handles a missing plan strength session, missing planned reps and a broken streak', () => {
    const noStrengthSession = R18.evaluate(
      makeContext(twoGoodSessions('back-squat'), [planWeek('base', false)]),
      null,
    );
    expect(noStrengthSession.adjustments).toHaveLength(1);
    expect(noStrengthSession.adjustments[0].targetSessionId).toBeNull();
    expect(noStrengthSession.adjustments[0].targetWeekNo).toBe(2);

    expect(R18.evaluate(makeContext(twoGoodSessions('back-squat'), []), null)).toEqual({
      advice: [],
      adjustments: [],
    });

    const nullPlanned = [
      strengthReview(1, '2026-12-08', [
        exercise('back-squat', 60, {
          sets: [
            { setNo: 1, plannedReps: null, plannedWeightKg: 60, reps: 8, weightKg: 60, done: true },
          ],
        }),
      ]),
      strengthReview(2, '2026-12-13', [
        exercise('back-squat', 60, {
          sets: [
            { setNo: 1, plannedReps: null, plannedWeightKg: 60, reps: 8, weightKg: 60, done: true },
          ],
        }),
      ]),
    ];
    expect(R18.evaluate(makeContext(nullPlanned), null)).toEqual({ advice: [], adjustments: [] });

    const brokenStreak = [
      strengthReview(1, '2026-12-05', [exercise('back-squat')]),
      strengthReview(2, '2026-12-08', [exercise('back-squat')]),
      strengthReview(3, '2026-12-13', [exercise('back-squat', 60, { repsInReserve: 0 })]),
    ];
    expect(R18.evaluate(makeContext(brokenStreak), null)).toEqual({
      advice: [],
      adjustments: [],
    });
  });
});
