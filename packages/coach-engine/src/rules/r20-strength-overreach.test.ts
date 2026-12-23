import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type {
  FitnessProfile,
  Goal,
  PlanWeek,
  StrengthExerciseReview,
  StrengthReview,
  StrengthSet,
} from '@coach/shared';

import type { EvaluateContext } from '../types';
import { R20 } from './r20-strength-overreach';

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
  overrides: Partial<StrengthExerciseReview> = {},
  reps = 8,
): StrengthExerciseReview {
  const logged: StrengthSet[] = [
    { setNo: 1, plannedReps: 8, plannedWeightKg: 60, reps, weightKg: 60, done: true },
    { setNo: 2, plannedReps: 8, plannedWeightKg: 60, reps: 8, weightKg: 60, done: true },
  ];
  return {
    exerciseId: 'back-squat',
    sets: logged,
    repsInReserve: 2,
    extraSetsPossible: 1,
    form: 'clean',
    difficulty: 'as_expected',
    ...overrides,
  };
}

function strengthReview(n: number, date: string, reviewed: StrengthExerciseReview): StrengthReview {
  return {
    ...ENV,
    id: sid(n),
    plannedSessionId: null,
    date,
    template: 'A',
    exercises: [reviewed],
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
  weeks?: PlanWeek[],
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
      weeks: weeks ?? [planWeek(phase)],
    },
    activities: [],
    strength: { sessions: [], reviews: strengthReviews, followUps: [] },
    runReviews: [],
    now: NOW,
  };
}

function overreachSessions(
  count: number,
  reviewed = exercise({ repsInReserve: 0 }),
): StrengthReview[] {
  return Array.from({ length: count }, (_, index) =>
    strengthReview(index + 1, `2026-12-0${index + 4}`, reviewed),
  );
}

describe('R20 strength_overreach', () => {
  it('holds the weight after two consecutive overreach sessions', () => {
    const context = makeContext(overreachSessions(2));
    const before = JSON.stringify(context);
    const result = R20.evaluate(context, null);

    expect(result.advice).toEqual([]);
    expect(result.adjustments).toHaveLength(1);
    expect(result.adjustments[0].type).toBe('strength_hold');
    expect(result.adjustments[0].ruleId).toBe('R20');
    expect(result.adjustments[0].params).toEqual({ exerciseId: 'back-squat', keepWeight: true });
    expect(R20.evaluate(context, null)).toEqual(result);
    expect(JSON.stringify(context)).toBe(before);
  });

  it('reduces the weight on the third occurrence', () => {
    const result = R20.evaluate(makeContext(overreachSessions(3)), null);
    expect(result.adjustments).toHaveLength(1);
    expect(result.adjustments[0].type).toBe('strength_reduce');
    expect(result.adjustments[0].params).toEqual({ exerciseId: 'back-squat', reducePct: 10 });
    expect(result.adjustments[0].targetSessionId).toBe(sid(60));
  });

  it('triggers on a single session with form breaking down, but not on a single missed rep or harder day', () => {
    const breaking = R20.evaluate(
      makeContext([strengthReview(1, '2026-12-13', exercise({ form: 'breaking_down' }))]),
      null,
    );
    expect(breaking.adjustments).toHaveLength(1);
    expect(breaking.adjustments[0].type).toBe('strength_hold');

    expect(
      R20.evaluate(
        makeContext([strengthReview(1, '2026-12-13', exercise({ repsInReserve: 0 }))]),
        null,
      ),
    ).toEqual({ advice: [], adjustments: [] });
    expect(
      R20.evaluate(
        makeContext([strengthReview(1, '2026-12-13', exercise({ difficulty: 'harder' }))]),
        null,
      ),
    ).toEqual({ advice: [], adjustments: [] });
    expect(R20.evaluate(makeContext([strengthReview(1, '2026-12-13', exercise())]), null)).toEqual({
      advice: [],
      adjustments: [],
    });
  });

  it('emits only strength_reduce in the peak and taper phases', () => {
    for (const phase of ['peak', 'taper'] as const) {
      const result = R20.evaluate(makeContext(overreachSessions(2), phase), null);
      expect(result.adjustments).toHaveLength(1);
      expect(result.adjustments[0].type).toBe('strength_reduce');
    }
    const build = R20.evaluate(makeContext(overreachSessions(2), 'build'), null);
    expect(build.adjustments[0].type).toBe('strength_hold');
  });

  it('counts only trailing occurrences and fails closed without a plan week', () => {
    const broken = [
      strengthReview(1, '2026-12-06', exercise({ repsInReserve: 0 })),
      strengthReview(2, '2026-12-09', exercise({ repsInReserve: 0 })),
      strengthReview(3, '2026-12-13', exercise()),
    ];
    expect(R20.evaluate(makeContext(broken), null)).toEqual({ advice: [], adjustments: [] });

    const harderTwice = overreachSessions(2, exercise({ difficulty: 'harder' }));
    expect(R20.evaluate(makeContext(harderTwice), null).adjustments[0].type).toBe('strength_hold');

    expect(R20.evaluate(makeContext(overreachSessions(2), 'base', []), null)).toEqual({
      advice: [],
      adjustments: [],
    });

    const oneRepShort = overreachSessions(2, exercise({ repsInReserve: 2 }, 6));
    expect(R20.evaluate(makeContext(oneRepShort), null).adjustments[0].type).toBe('strength_hold');
  });
});
