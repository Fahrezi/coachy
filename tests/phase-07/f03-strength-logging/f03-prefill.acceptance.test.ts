/**
 * F03 — prefill order for a session (AC-F03-3, unit side; REQ-F03-3, DR-87).
 *
 * Contract under test (`prefillExercises({ template, lastReviews })`, pure):
 * - the prefill mirrors the **template**: one entry per template exercise, in
 *   template order, with the template's planned sets;
 * - **last non-deleted `StrengthReview` containing that `exerciseId` → its last
 *   completed set's `reps`/`weightKg`**;
 * - otherwise the template's `plannedReps` with an **empty** weight input — no
 *   weight is ever invented (DR-87), and an unconfirmed set is `done: false`;
 * - a tombstoned review is ignored, the most recent live review wins, and a
 *   review naming an exercise the template does not carry adds nothing.
 *
 * The registered anchor: the "today" session is dated `2026-12-07`; the last saved
 * review is dated `2026-12-06` (its `reviewedAt`, `createdAt` and `date` all agree,
 * so any "which review is last" comparison picks the same one).
 */
import { describe, expect, it } from 'vitest';

import {
  earlierReview,
  exercisesIn,
  isEmptyWeight,
  lastReview,
  makeExerciseReview,
  makeSet,
  prefillExercises,
  repsOf,
  setsIn,
  strengthTemplates,
  tombstonedReview,
  weightOf,
} from './f03-fixtures';

const TEMPLATE_A = strengthTemplates().A.exercises;
const TEMPLATE_B = strengthTemplates().B.exercises;

describe('AC-F03-3 — prefill from the last review, else the template', () => {
  it('with no last review, mirrors the template: planned sets, planned reps and no invented weight', () => {
    const before = JSON.stringify(TEMPLATE_A);
    const prefill = prefillExercises({ template: 'A', lastReviews: [] });

    expect(prefill.length, 'one entry per template exercise').toBe(TEMPLATE_A.length);

    TEMPLATE_A.forEach((spec, index) => {
      const exercise = prefill[index];

      expect(exercise?.exerciseId, `entry ${String(index)} follows template order`).toBe(
        spec.exerciseId,
      );

      const sets = setsIn(exercise);
      expect(sets.length, `${spec.exerciseId}: the template's planned sets`).toBe(spec.plannedSets);

      sets.forEach((set, setIndex) => {
        expect(set.setNo, 'sets are numbered 1..n').toBe(setIndex + 1);
        expect(repsOf(set), `${spec.exerciseId} set ${String(setIndex + 1)}: planned reps`).toBe(
          spec.plannedReps,
        );
        expect(
          isEmptyWeight(weightOf(set)),
          `${spec.exerciseId} set ${String(setIndex + 1)}: an empty weight input (DR-87)`,
        ).toBe(true);
        expect(set.done, 'an unconfirmed set is not done').toBe(false);
      });
    });

    expect(JSON.stringify(TEMPLATE_A), 'the template library is never mutated').toBe(before);
  });

  it('with a last review, takes its last completed set reps and weight and leaves the rest to the template', () => {
    const [known, fresh] = TEMPLATE_A as [(typeof TEMPLATE_A)[number], (typeof TEMPLATE_A)[number]];
    const review = lastReview([
      makeExerciseReview(known.exerciseId, [
        makeSet({ setNo: 1, reps: 8, weightKg: 40, done: true }),
        makeSet({ setNo: 2, reps: 6, weightKg: 45, done: true }),
        // Not completed: its 10 / 50 must never be the prefill of the next session.
        makeSet({ setNo: 3, reps: 10, weightKg: 50, done: false }),
      ]),
    ]);

    const prefill = prefillExercises({ template: 'A', lastReviews: [review] });

    expect(prefill.length, 'the template still decides the exercises').toBe(TEMPLATE_A.length);

    const filled = setsIn(prefill.find((exercise) => exercise.exerciseId === known.exerciseId));
    expect(filled.length, 'the planned sets').toBe(known.plannedSets);
    for (const set of filled) {
      expect(repsOf(set), 'the last completed set reps').toBe(6);
      expect(weightOf(set), 'the last completed set weight').toBe(45);
      expect(set.done, 'nothing is confirmed on the owner’s behalf').toBe(false);
    }
    expect(
      filled.some((set) => weightOf(set) === 50),
      'the uncompleted set (50 kg) is not the prefill',
    ).toBe(false);

    const untouched = setsIn(prefill.find((exercise) => exercise.exerciseId === fresh.exerciseId));
    expect(untouched.length).toBe(fresh.plannedSets);
    for (const set of untouched) {
      expect(repsOf(set), 'a first-time exercise uses the template reps').toBe(fresh.plannedReps);
      expect(isEmptyWeight(weightOf(set)), 'a first-time exercise has an empty weight').toBe(true);
    }
  });

  it('ignores a tombstoned review and takes the most recent live review in any input order', () => {
    const [target] = TEMPLATE_A as [(typeof TEMPLATE_A)[number]];
    const older = earlierReview([
      makeExerciseReview(target.exerciseId, [
        makeSet({ setNo: 1, reps: 10, weightKg: 30, done: true }),
      ]),
    ]);
    const newer = lastReview([
      makeExerciseReview(target.exerciseId, [
        makeSet({ setNo: 1, reps: 8, weightKg: 45, done: true }),
      ]),
    ]);
    const tombstone = tombstonedReview([
      makeExerciseReview(target.exerciseId, [
        makeSet({ setNo: 1, reps: 4, weightKg: 99, done: true }),
      ]),
    ]);

    const orders: readonly (readonly (typeof older)[])[] = [
      [older, newer],
      [newer, older],
      [older, newer, tombstone],
      [tombstone, newer, older],
      [older, tombstone, newer],
    ];

    for (const lastReviews of orders) {
      const prefill = prefillExercises({ template: 'A', lastReviews });
      const sets = setsIn(prefill.find((exercise) => exercise.exerciseId === target.exerciseId));

      expect(sets.length, 'the planned sets').toBe(target.plannedSets);
      for (const set of sets) {
        expect(repsOf(set), 'the most recent live review wins').toBe(8);
        expect(weightOf(set), 'the most recent live review wins').toBe(45);
      }
    }

    // Only a tombstoned review: nothing to prefill from, so the template applies.
    const onlyTombstone = prefillExercises({ template: 'A', lastReviews: [tombstone] });
    const fallback = setsIn(
      onlyTombstone.find((exercise) => exercise.exerciseId === target.exerciseId),
    );
    expect(fallback.length).toBe(target.plannedSets);
    for (const set of fallback) {
      expect(isEmptyWeight(weightOf(set)), 'a deleted review feeds no prefill').toBe(true);
      expect(repsOf(set), 'the template planned reps').toBe(target.plannedReps);
    }
  });

  it('stays template-shaped when a last review carries foreign ids, and mutates nothing', () => {
    const review = lastReview([
      makeExerciseReview('not_in_any_template', [
        makeSet({ setNo: 1, reps: 5, weightKg: 20, done: true }),
      ]),
    ]);
    const prefill = prefillExercises({ template: 'B', lastReviews: [review] });

    expect(prefill.length, 'a foreign exercise adds nothing').toBe(TEMPLATE_B.length);
    expect(prefill.map((exercise) => exercise.exerciseId)).toEqual(
      TEMPLATE_B.map((exercise) => exercise.exerciseId),
    );
    expect(
      exercisesIn(prefill).some((exercise) => exercise.exerciseId === 'not_in_any_template'),
    ).toBe(false);

    // Purity: the same input yields the same output and is never edited.
    const live = lastReview([
      makeExerciseReview(TEMPLATE_B[0]?.exerciseId ?? '', [
        makeSet({ setNo: 1, reps: 9, weightKg: 35, done: true }),
      ]),
    ]);
    const snapshot = JSON.stringify(live);
    const first = prefillExercises({ template: 'B', lastReviews: [live] });
    const second = prefillExercises({ template: 'B', lastReviews: [live] });

    expect(JSON.stringify(live), 'the stored review is read, never edited').toBe(snapshot);
    expect(JSON.stringify(first), 'prefill is deterministic').toBe(JSON.stringify(second));
  });
});
