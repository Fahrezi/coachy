/**
 * F03 — skipping an exercise with a reason (AC-F03-5, unit + schema side;
 * REQ-F03-5, Review §3.1).
 *
 * Contract under test (`skipExercise(exercise, reason | null)`, pure):
 * - choosing one of the **five** reasons (`pain`, `no_equipment`, `time`, `tired`,
 *   `other`) marks the exercise `skipped` and records `skipReason`;
 * - a skipped exercise refuses effort (`canRecordEffort` is false) and, **on save**,
 *   clears its sets and effort answers (the save side is pinned in
 *   `f03-save-schema.acceptance.test.ts`);
 * - **un-skipping (`reason === null`) restores the previous values** — the skip
 *   hides the sets, it does not destroy them;
 * - the shared `strengthExerciseReviewSchema` refuses `skipped: true` without a
 *   reason and refuses effort answers with no `done` set: the screen's rules and the
 *   schema's rules are the same rules.
 */
import { describe, expect, it } from 'vitest';

import {
  SKIP_REASONS,
  makeExerciseReview,
  makeSet,
  repsOf,
  setsIn,
  skipExercise,
  canRecordEffort,
  weightOf,
} from './f03-fixtures';
import { strengthExerciseReviewSchema } from '@coach/shared';

/** An exercise with two completed sets and the whole effort block answered. */
function answeredExercise(): ReturnType<typeof makeExerciseReview> {
  return makeExerciseReview(
    'synthetic_exercise',
    [
      makeSet({ setNo: 1, reps: 8, weightKg: 60, done: true }),
      makeSet({ setNo: 2, reps: 6, weightKg: 65, done: true }),
    ],
    { repsInReserve: 2, extraSetsPossible: 1, form: 'clean', difficulty: 'harder' },
  );
}

describe('AC-F03-5 — skip with each of the five reasons', () => {
  it('records every one of the five reasons and marks the exercise skipped, without mutating the input', () => {
    expect(SKIP_REASONS, 'the five skip reasons of Review §3.1').toEqual([
      'pain',
      'no_equipment',
      'time',
      'tired',
      'other',
    ]);

    const base = answeredExercise();

    for (const reason of SKIP_REASONS) {
      const skipped = skipExercise(base, reason);

      expect(skipped.skipped, `reason "${reason}" marks the exercise skipped`).toBe(true);
      expect(skipped.skipReason, `reason "${reason}" is stored`).toBe(reason);
      expect(skipped.exerciseId).toBe(base.exerciseId);
    }

    expect(base.skipped, 'skipExercise never mutates its input').toBeUndefined();
    expect(setsIn(base).length, 'the input still holds its sets').toBe(2);
  });

  it('un-skipping (reason null) restores the previous sets and effort answers', () => {
    const base = answeredExercise();
    const skipped = skipExercise(base, 'no_equipment');
    const restored = skipExercise(skipped, null);

    expect(
      restored.skipped === false || restored.skipped === undefined,
      'the exercise is no longer skipped',
    ).toBe(true);
    expect(
      restored.skipReason === undefined || restored.skipReason === null,
      'no skip reason is left behind',
    ).toBe(true);

    const restoredSets = setsIn(restored);
    expect(restoredSets.length, 'the two sets come back').toBe(2);
    expect(restoredSets.map((set) => set.setNo)).toEqual([1, 2]);
    expect(restoredSets.map((set) => repsOf(set))).toEqual([8, 6]);
    expect(restoredSets.map((set) => weightOf(set))).toEqual([60, 65]);
    expect(restoredSets.map((set) => set.done)).toEqual([true, true]);

    expect(restored.repsInReserve, 'the effort answers come back').toBe(2);
    expect(restored.extraSetsPossible).toBe(1);
    expect(restored.form).toBe('clean');
    expect(restored.difficulty).toBe('harder');
    expect(canRecordEffort(restored), 'the restored exercise can record effort again').toBe(true);
  });

  it('a skipped exercise refuses effort and validates with a reason for all five reasons', () => {
    const base = answeredExercise();

    for (const reason of SKIP_REASONS) {
      const skipped = skipExercise(base, reason);

      expect(canRecordEffort(skipped), `skipped (${reason}) never records effort`).toBe(false);

      // What the save writes: the skip, its reason, and no sets / effort answers.
      const saved = {
        exerciseId: base.exerciseId,
        skipped: true,
        skipReason: reason,
        sets: [],
      } as unknown as ReturnType<typeof makeExerciseReview>;

      expect(
        strengthExerciseReviewSchema.safeParse(saved).success,
        `a skipped exercise with reason "${reason}" must validate`,
      ).toBe(true);
    }
  });

  it('the shared schema refuses a skip without a reason and effort answers without a done set', () => {
    expect(
      strengthExerciseReviewSchema.safeParse({
        exerciseId: 'synthetic_exercise',
        skipped: true,
        sets: [],
      }).success,
      'skipped: true needs a skipReason',
    ).toBe(false);

    const notDone = [makeSet({ setNo: 1, done: false })];

    expect(
      strengthExerciseReviewSchema.safeParse({
        exerciseId: 'synthetic_exercise',
        sets: notDone,
        repsInReserve: 2,
      }).success,
      'repsInReserve needs at least one done set',
    ).toBe(false);
    expect(
      strengthExerciseReviewSchema.safeParse({
        exerciseId: 'synthetic_exercise',
        sets: notDone,
        extraSetsPossible: 1,
      }).success,
      'extraSetsPossible needs at least one done set',
    ).toBe(false);
    expect(
      strengthExerciseReviewSchema.safeParse({
        exerciseId: 'synthetic_exercise',
        sets: [makeSet({ setNo: 1, done: true })],
        repsInReserve: 2,
        extraSetsPossible: 1,
      }).success,
      'one done set unlocks both effort answers',
    ).toBe(true);
  });
});
