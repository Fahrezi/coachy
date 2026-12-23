import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type {
  FitnessProfile,
  Goal,
  PlanWeek,
  RunReview,
  StrengthExerciseReview,
  StrengthReview,
  StrengthSet,
} from '@coach/shared';

import type { EvaluateContext } from '../types';
import { R19 } from './r19-strength-add-set';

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

function sets(count: number): StrengthSet[] {
  return Array.from({ length: count }, (_, index) => ({
    setNo: index + 1,
    plannedReps: 8,
    plannedWeightKg: 60,
    reps: 8,
    weightKg: 60,
    done: true,
  }));
}

function exercise(
  exerciseId: string,
  setCount = 2,
  overrides: Partial<StrengthExerciseReview> = {},
): StrengthExerciseReview {
  return {
    exerciseId,
    sets: sets(setCount),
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
  };
}

function planWeek(phase: PlanWeek['phase']): PlanWeek {
  return {
    weekNo: 2,
    phase,
    startDate: '2026-12-14',
    plannedKm: 30,
    isRecovery: false,
    sessions: [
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
    ],
  };
}

function makeContext(
  strengthReviews: StrengthReview[],
  phase: PlanWeek['phase'] = 'base',
  runReviews: RunReview[] = [],
): EvaluateContext {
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
      weeks: [planWeek(phase)],
    },
    activities: [],
    strength: { sessions: [], reviews: strengthReviews, followUps: [] },
    runReviews,
    now: NOW,
  };
}

function twoSessions(
  setCount = 2,
  overrides: Partial<StrengthExerciseReview> = {},
): StrengthReview[] {
  return [
    strengthReview(1, '2026-12-08', [exercise('bench-press', setCount, overrides)]),
    strengthReview(2, '2026-12-13', [exercise('bench-press', setCount, overrides)]),
  ];
}

function lowFeelReview(): RunReview {
  return {
    ...ENV,
    id: sid(80),
    plannedSessionId: null,
    activityId: null,
    sessionDate: '2026-12-13',
    reviewedAt: '2026-12-13T20:00:00.000Z',
    lateByHours: 0,
    feltStrength: 2,
    rpe: 5,
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    challenges: [],
  };
}

describe('R19 strength_add_set', () => {
  it('proposes one more set after two sessions with spare sets and reserve in the base phase', () => {
    const context = makeContext(twoSessions());
    const before = JSON.stringify(context);
    const result = R19.evaluate(context, null);

    expect(result.advice).toEqual([]);
    expect(result.adjustments).toHaveLength(1);
    expect(result.adjustments[0].type).toBe('strength_add_set');
    expect(result.adjustments[0].ruleId).toBe('R19');
    expect(result.adjustments[0].params).toEqual({
      exerciseId: 'bench-press',
      currentSets: 2,
      sets: 3,
      addSets: 1,
    });
    expect(result.adjustments[0].targetSessionId).toBe(sid(60));
    expect(R19.evaluate(context, null)).toEqual(result);
    expect(JSON.stringify(context)).toBe(before);
  });

  it('never triggers in build, peak or taper, or without green readiness', () => {
    for (const phase of ['build', 'peak', 'taper'] as const) {
      expect(R19.evaluate(makeContext(twoSessions(), phase), null)).toEqual({
        advice: [],
        adjustments: [],
      });
    }
    expect(R19.evaluate(makeContext(twoSessions(), 'base', [lowFeelReview()]), null)).toEqual({
      advice: [],
      adjustments: [],
    });
  });

  it('stops at the set ceiling and below the extra-set / reserve minimums', () => {
    expect(R19.evaluate(makeContext(twoSessions(4)), null)).toEqual({
      advice: [],
      adjustments: [],
    });
    expect(R19.evaluate(makeContext(twoSessions(2, { extraSetsPossible: 1 })), null)).toEqual({
      advice: [],
      adjustments: [],
    });
    expect(R19.evaluate(makeContext(twoSessions(2, { repsInReserve: 2 })), null)).toEqual({
      advice: [],
      adjustments: [],
    });
    expect(
      R19.evaluate(
        makeContext(twoSessions(2, { extraSetsPossible: undefined, repsInReserve: undefined })),
        null,
      ),
    ).toEqual({ advice: [], adjustments: [] });
  });

  it('needs two consecutive qualifying sessions of the same exercise', () => {
    const single = [strengthReview(1, '2026-12-13', [exercise('bench-press')])];
    expect(R19.evaluate(makeContext(single), null)).toEqual({ advice: [], adjustments: [] });

    const broken = [
      strengthReview(1, '2026-12-06', [exercise('bench-press')]),
      strengthReview(2, '2026-12-10', [exercise('bench-press', 2, { repsInReserve: 1 })]),
      strengthReview(3, '2026-12-13', [exercise('bench-press')]),
    ];
    expect(R19.evaluate(makeContext(broken), null)).toEqual({ advice: [], adjustments: [] });

    const twoExercises = [
      strengthReview(1, '2026-12-08', [exercise('bench-press'), exercise('row')]),
      strengthReview(2, '2026-12-13', [exercise('bench-press'), exercise('row')]),
    ];
    const result = R19.evaluate(makeContext(twoExercises), null);
    expect(result.adjustments.map((draft) => draft.params.exerciseId)).toEqual([
      'bench-press',
      'row',
    ]);
  });
});
