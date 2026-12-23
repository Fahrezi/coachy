/**
 * F03 — set rows: confirm, add, remove, renumber and the effort gate (AC-F03-4,
 * AC-F03-6 unit side; REQ-F03-4, REQ-F03-6; `canRecordEffort`, `toggleSetDone`,
 * `addSet`, `removeSet`).
 *
 * Contract under test (all pure):
 * - `toggleSetDone(set)` flips `done` both ways and keeps every other field;
 * - `addSet(sets)` appends `setNo = n + 1` with `done: false`, and stops at the
 *   shared schema ceiling of **20** sets;
 * - `removeSet(sets, setNo)` drops that set and renumbers `setNo` 1..n in order;
 *   an unknown `setNo` changes nothing;
 * - `canRecordEffort(exercise)` is true only when at least one set is `done`;
 * - none of them mutates its input, and every set they produce satisfies the
 *   shared `strengthSetSchema` at the rep and weight bounds (0 / 100 reps,
 *   0 / 500 kg).
 */
import { describe, expect, it } from 'vitest';

import { strengthExerciseReviewSchema, strengthSetSchema } from '@coach/shared';

import {
  addSet,
  canRecordEffort,
  makeSet,
  makeSets,
  removeSet,
  repsOf,
  skipExercise,
  toggleSetDone,
  weightOf,
} from './f03-fixtures';

/** Sets with a distinct weight each, so a renumber can be read off the values. */
function weightedSets(count: number): ReturnType<typeof makeSet>[] {
  return makeSets(count).map((set, index) => ({ ...set, weightKg: (index + 1) * 10, done: false }));
}

describe('AC-F03-4 — toggleSetDone, addSet, removeSet and canRecordEffort', () => {
  it('toggleSetDone flips done both ways, keeps every other field and never mutates its input', () => {
    const set = makeSet({ setNo: 2, reps: 8, weightKg: 60, done: false });
    const done = toggleSetDone(set);

    expect(done.done, 'false -> true').toBe(true);
    expect(done, 'a new set object is returned').not.toBe(set);
    expect(set.done, 'the input set is untouched').toBe(false);
    expect(done.setNo).toBe(set.setNo);
    expect(repsOf(done)).toBe(repsOf(set));
    expect(weightOf(done)).toBe(weightOf(set));

    const back = toggleSetDone(done);
    expect(back.done, 'true -> false').toBe(false);
    expect((done as { done?: boolean }).done, 'the confirmed set is untouched').toBe(true);
    expect(back.setNo).toBe(set.setNo);
  });

  it('addSet appends setNo n+1 done:false, keeps the existing sets and stops at the ceiling of 20', () => {
    const sets = weightedSets(3);
    const grown = addSet(sets);

    expect(grown.length, 'one more set').toBe(4);
    expect(
      grown.map((set) => set.setNo),
      'the new set is numbered n + 1',
    ).toEqual([1, 2, 3, 4]);
    expect(grown[3]?.done, 'a new set starts unconfirmed').toBe(false);
    expect(sets.length, 'addSet does not mutate its input').toBe(3);

    grown.slice(0, 3).forEach((set, index) => {
      expect(set.setNo, 'the existing sets stay as they were').toBe(index + 1);
      expect(weightOf(set), 'the existing values survive').toBe((index + 1) * 10);
    });

    // The schema ceiling of 20 (REQ-F03-4): a 21st set is refused, not appended.
    const full = weightedSets(20);
    const refused = addSet(full);

    expect(refused.length, 'the schema ceiling of 20 sets is never exceeded').toBe(20);
    expect(refused.map((set) => set.setNo)).toEqual(Array.from({ length: 20 }, (_u, i) => i + 1));
    expect(full.length, 'the full list is not mutated either').toBe(20);

    for (const set of [...grown, ...refused]) {
      expect(strengthSetSchema.safeParse(set).success, JSON.stringify(set)).toBe(true);
    }
  });

  it('removeSet drops that set, renumbers 1..n in order and leaves an unknown setNo untouched', () => {
    const sets = weightedSets(4);
    const afterRemovingSecond = removeSet(sets, 2);

    expect(afterRemovingSecond.length, 'one set fewer').toBe(3);
    expect(
      afterRemovingSecond.map((set) => set.setNo),
      'renumbered 1..n with no gap',
    ).toEqual([1, 2, 3]);
    expect(
      afterRemovingSecond.map((set) => weightOf(set)),
      'the 20 kg set is gone and the others keep their values',
    ).toEqual([10, 30, 40]);
    expect(sets.length, 'removeSet does not mutate its input').toBe(4);

    const unchanged = removeSet(sets, 9);
    expect(unchanged.length, 'an unknown setNo removes nothing').toBe(4);
    expect(unchanged.map((set) => set.setNo)).toEqual([1, 2, 3, 4]);
    expect(unchanged.map((set) => weightOf(set))).toEqual([10, 20, 30, 40]);

    // add then remove the added set returns to the original numbering.
    const roundTrip = removeSet(addSet(sets), 5);
    expect(roundTrip.map((set) => set.setNo)).toEqual([1, 2, 3, 4]);
    expect(roundTrip.map((set) => weightOf(set))).toEqual([10, 20, 30, 40]);

    for (const set of afterRemovingSecond) {
      expect(strengthSetSchema.safeParse(set).success, JSON.stringify(set)).toBe(true);
    }
  });

  it('canRecordEffort is true only when at least one set is done', () => {
    const notDone = makeSets(3);

    expect(canRecordEffort({ exerciseId: 'synthetic_exercise', sets: [] }), 'no sets').toBe(false);
    expect(
      canRecordEffort({ exerciseId: 'synthetic_exercise', sets: notDone }),
      'three sets, none done',
    ).toBe(false);
    expect(
      canRecordEffort({
        exerciseId: 'synthetic_exercise',
        sets: [makeSet({ setNo: 1, done: true }), ...notDone.slice(1)],
      }),
      'one done set',
    ).toBe(true);

    // Toggling a set on is what unlocks it; toggling the only done set off locks it again.
    const locked = { exerciseId: 'synthetic_exercise', sets: [makeSet({ setNo: 1, done: false })] };
    const unlocked = { ...locked, sets: [toggleSetDone(locked.sets[0])] };

    expect(canRecordEffort(unlocked), 'a confirmed set unlocks the effort block').toBe(true);
    expect(
      canRecordEffort({ ...unlocked, sets: [toggleSetDone(unlocked.sets[0])] }),
      'the same set unconfirmed locks it again',
    ).toBe(false);

    // A skipped exercise hides the effort block, so it can never record effort.
    expect(
      canRecordEffort(
        skipExercise(
          { exerciseId: 'synthetic_exercise', sets: [makeSet({ setNo: 1, done: true })] },
          'time',
        ),
      ),
      'a skipped exercise refuses effort',
    ).toBe(false);
  });

  it('every helper-produced set validates against the shared schema at the rep and weight bounds', () => {
    const bounds = [
      makeSet({ setNo: 1, reps: 0, weightKg: 0, done: true }),
      makeSet({ setNo: 2, reps: 100, weightKg: 500, done: true }),
    ];

    for (const set of bounds) {
      expect(strengthSetSchema.safeParse(toggleSetDone(set)).success, JSON.stringify(set)).toBe(
        true,
      );
    }

    const grown = addSet(bounds);
    expect(grown.length).toBe(3);
    expect(
      strengthExerciseReviewSchema.safeParse({ exerciseId: 'synthetic_exercise', sets: [...grown] })
        .success,
      'the grown set list is a valid exercise review',
    ).toBe(true);

    const full = removeSet(addSet(bounds), 1);
    expect(
      strengthExerciseReviewSchema.safeParse({ exerciseId: 'synthetic_exercise', sets: [...full] })
        .success,
      'the shrunk set list is a valid exercise review',
    ).toBe(true);
  });
});
