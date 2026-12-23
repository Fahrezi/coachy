import { describe, expect, it } from 'vitest';

import type { PlanWeek, StrengthExerciseReview, StrengthReview, StrengthSet } from '@coach/shared';

import type { EvaluateContext } from '../types';
import {
  anyWorkingSetBelowPlanned,
  entriesForExercise,
  exerciseIds,
  exerciseLogEntries,
  increaseStepFor,
  isLowerBodyExercise,
  isLowerBodyStrengthReview,
  isPeakOrTaper,
  nextStrengthSession,
  plateStepFor,
  reachedPlannedReps,
  roundToPlateStep,
  strengthTargetFor,
  topWorkingWeightKg,
  trailingMatches,
  workingSetCount,
  workingSets,
} from './strength-helpers';

const NOW = '2026-12-14T08:00:00.000Z';
const ENV = { schemaVersion: 1 as const, createdAt: NOW, updatedAt: NOW, deletedAt: null };
const sid = (n: number) => `01ARZ3NDEKTSV4RRFFQ69G5F${String(n).padStart(2, '0')}`;

function loggedSet(reps: number, weightKg: number, plannedReps: number | null = 8): StrengthSet {
  return { setNo: 1, plannedReps, plannedWeightKg: weightKg, reps, weightKg, done: true };
}

function exerciseReview(
  exerciseId: string,
  sets: StrengthSet[],
  overrides: Partial<StrengthExerciseReview> = {},
): StrengthExerciseReview {
  return { exerciseId, sets, repsInReserve: 2, extraSetsPossible: 1, ...overrides };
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

function planWeek(
  weekNo: number,
  phase: PlanWeek['phase'],
  startDate: string,
  slots: Array<{ id: string; date: string; slot: 'strength' | 'quality' }>,
): PlanWeek {
  return {
    weekNo,
    phase,
    startDate,
    plannedKm: 20,
    isRecovery: false,
    sessions: slots.map((item) => ({
      id: item.id,
      weekNo,
      day: 'mon' as const,
      date: item.date,
      slot: item.slot,
      kind: item.slot,
      title: item.slot,
      plannedDistanceM: item.slot === 'strength' ? 0 : 8000,
      targets: [],
      strengthTemplate: item.slot === 'strength' ? ('A' as const) : null,
      templateSessionId: null,
    })),
  };
}

function makeContext(
  strengthReviews: StrengthReview[] = [],
  weeks: PlanWeek[] = [],
): EvaluateContext {
  return {
    profile: { id: sid(90) } as EvaluateContext['profile'],
    goal: { id: sid(91) } as EvaluateContext['goal'],
    fitness: {} as EvaluateContext['fitness'],
    plan: { ...ENV, id: sid(92), templateId: 't', version: 1, inputHash: 'h', weeks },
    activities: [],
    strength: { sessions: [], reviews: strengthReviews, followUps: [] },
    runReviews: [],
    now: NOW,
  };
}

describe('strength-helpers — lower-body classification and plate rounding', () => {
  it('classifies the DR-97 lower-body ids and leaves upper-body lifts alone', () => {
    for (const id of [
      'back-squat',
      'deadlift',
      'rdl',
      'walking-lunge',
      'leg-press',
      'glute-bridge',
      'hip-thrust',
      'hamstring-curl',
      'quad-extension',
      'calf-raise',
    ]) {
      expect(isLowerBodyExercise(id)).toBe(true);
    }
    for (const id of ['bench-press', 'row', 'overhead-press', 'pull-up']) {
      expect(isLowerBodyExercise(id)).toBe(false);
    }
    expect(isLowerBodyExercise('exercise-1', 'Goblet Squat')).toBe(true);
    expect(
      isLowerBodyStrengthReview(
        strengthReview(1, '2026-12-13', [
          exerciseReview('bench-press', [loggedSet(8, 40)]),
          exerciseReview('back-squat', [], { skipped: true, skipReason: 'pain', sets: [] }),
        ]),
      ),
    ).toBe(false);
    expect(
      isLowerBodyStrengthReview(
        strengthReview(1, '2026-12-13', [exerciseReview('back-squat', [loggedSet(8, 60)])]),
      ),
    ).toBe(true);
  });

  it('uses the 2.5 kg upper and 5 kg lower plate steps and rounds to the step', () => {
    expect(plateStepFor(false)).toBe(2.5);
    expect(plateStepFor(true)).toBe(5);
    expect(increaseStepFor(false)).toBe(2.5);
    expect(increaseStepFor(true)).toBe(5);
    expect(roundToPlateStep(41.2, 2.5)).toBe(40);
    expect(roundToPlateStep(43.7, 2.5)).toBe(42.5);
    expect(roundToPlateStep(62, 5)).toBe(60);
    expect(roundToPlateStep(63, 5)).toBe(65);
    expect(roundToPlateStep(60, 0)).toBe(60);
    expect(roundToPlateStep(Number.NaN, 2.5)).toBe(Number.NaN);
  });
});

describe('strength-helpers — exercise log, working sets and trailing matches', () => {
  it('orders the exercise log by date then review id and skips deleted, future and skipped work', () => {
    const context = makeContext([
      strengthReview(3, '2026-12-13', [
        exerciseReview('back-squat', [loggedSet(8, 60)]),
        exerciseReview('back-squat', [loggedSet(5, 60)]),
      ]),
      strengthReview(1, '2026-12-05', [exerciseReview('bench-press', [loggedSet(8, 40)])]),
      strengthReview(2, '2026-12-08', [
        exerciseReview('back-squat', [loggedSet(8, 55)]),
        exerciseReview('row', [], { skipped: true, skipReason: 'time', sets: [] }),
      ]),
      strengthReview(4, '2026-12-20', [exerciseReview('back-squat', [loggedSet(8, 70)])]),
      strengthReview(5, '2026-12-11', [exerciseReview('back-squat', [loggedSet(8, 80)])], {
        deletedAt: NOW,
      }),
    ]);
    const log = exerciseLogEntries(context, '2026-12-14');
    expect(log.map((entry) => `${entry.reviewId}#${entry.exerciseId}`)).toEqual([
      `${sid(1)}#bench-press`,
      `${sid(2)}#back-squat`,
      `${sid(3)}#back-squat`,
    ]);
    expect(exerciseIds(log)).toEqual(['bench-press', 'back-squat']);
    expect(entriesForExercise(log, 'back-squat')).toHaveLength(2);
    // the duplicate exercise inside review 3 keeps its first entry
    expect(entriesForExercise(log, 'back-squat')[1].exercise.sets[0].reps).toBe(8);
    // a malformed date is ignored rather than throwing
    expect(
      exerciseLogEntries(
        makeContext([strengthReview(6, 'not-a-date', [exerciseReview('x', [loggedSet(8, 20)])])]),
        '2026-12-14',
      ),
    ).toEqual([]);
  });

  it('checks the working sets: planned reps reached, short sets and the top weight', () => {
    const good = exerciseReview('back-squat', [loggedSet(8, 60), loggedSet(9, 62.5)]);
    expect(workingSets(good)).toHaveLength(2);
    expect(reachedPlannedReps(good)).toBe(true);
    expect(anyWorkingSetBelowPlanned(good)).toBe(false);
    expect(workingSetCount(good)).toBe(2);
    expect(topWorkingWeightKg(good)).toBe(62.5);

    const short = exerciseReview('back-squat', [loggedSet(7, 60), loggedSet(8, 60)]);
    expect(reachedPlannedReps(short)).toBe(false);
    expect(anyWorkingSetBelowPlanned(short)).toBe(true);

    const unwarmed = exerciseReview('back-squat', [loggedSet(8, 60, null)]);
    expect(reachedPlannedReps(unwarmed)).toBe(false);
    expect(anyWorkingSetBelowPlanned(unwarmed)).toBe(false);

    const notDone = exerciseReview('back-squat', [
      { setNo: 1, plannedReps: 8, plannedWeightKg: 60, reps: 0, weightKg: 0, done: false },
    ]);
    expect(workingSets(notDone)).toEqual([]);
    expect(reachedPlannedReps(notDone)).toBe(false);
    expect(topWorkingWeightKg(notDone)).toBeNull();
  });

  it('returns the maximal trailing run that satisfies the predicate', () => {
    expect(trailingMatches([1, 2, 3], (value) => value > 1)).toEqual([2, 3]);
    expect(trailingMatches([1, 2, 3], () => true)).toEqual([1, 2, 3]);
    expect(trailingMatches([1, 2, 3], () => false)).toEqual([]);
    expect(trailingMatches([], () => true)).toEqual([]);
  });
});

describe('strength-helpers — future strength target and phase gate', () => {
  it('picks the earliest future strength session inside the horizon and reads its phase', () => {
    const context = makeContext(
      [],
      [
        planWeek(1, 'base', '2026-12-07', [{ id: sid(40), date: '2026-12-08', slot: 'strength' }]),
        planWeek(2, 'peak', '2026-12-14', [{ id: sid(60), date: '2026-12-16', slot: 'strength' }]),
      ],
    );
    expect(strengthTargetFor(context, '2026-12-14')).toEqual({
      targetSessionId: sid(60),
      targetWeekNo: 2,
      phase: 'peak',
    });
    expect(nextStrengthSession(context, '2026-12-14')?.session.id).toBe(sid(60));
    expect(isPeakOrTaper('peak')).toBe(true);
    expect(isPeakOrTaper('taper')).toBe(true);
    expect(isPeakOrTaper('base')).toBe(false);
    expect(isPeakOrTaper('build')).toBe(false);
  });

  it('falls back to the next future week, the current week and then the last week', () => {
    const futureWeek = makeContext(
      [],
      [
        planWeek(1, 'base', '2026-12-07', [{ id: sid(40), date: '2026-12-08', slot: 'quality' }]),
        planWeek(2, 'build', '2026-12-21', [{ id: sid(61), date: '2026-12-22', slot: 'quality' }]),
      ],
    );
    expect(strengthTargetFor(futureWeek, '2026-12-14')).toEqual({
      targetSessionId: null,
      targetWeekNo: 2,
      phase: 'build',
    });
    expect(nextStrengthSession(futureWeek, '2026-12-14')).toBeNull();

    const currentWeek = makeContext(
      [],
      [planWeek(1, 'base', '2026-12-14', [{ id: sid(41), date: '2026-12-15', slot: 'quality' }])],
    );
    expect(strengthTargetFor(currentWeek, '2026-12-14')).toEqual({
      targetSessionId: null,
      targetWeekNo: 1,
      phase: 'base',
    });

    const lastWeek = makeContext(
      [],
      [planWeek(1, 'taper', '2026-11-30', [{ id: sid(42), date: '2026-12-01', slot: 'quality' }])],
    );
    expect(strengthTargetFor(lastWeek, '2026-12-14')).toEqual({
      targetSessionId: null,
      targetWeekNo: 1,
      phase: 'taper',
    });

    expect(strengthTargetFor(makeContext([], []), '2026-12-14')).toBeNull();
  });
});
