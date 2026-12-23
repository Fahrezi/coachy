/**
 * F03 — the per-exercise effort block (AC-F03-6, AC-F03-7, unit + schema side;
 * REQ-F03-6, Review §3.2).
 *
 * Contract under test:
 * - `repsInReserve` is **0-4** (4 = "4 or more") and `extraSetsPossible` is **0-3**
 *   (3 = "3 or more"), exact bounds: 5 and 4 are refused, as are negatives and
 *   fractions;
 * - `form` is `clean` / `ok` / `breaking_down`, `difficulty` is `easier` /
 *   `as_expected` / `harder`;
 * - **joint discomfort is optional**: `null` is valid, the area comes from the 13
 *   `BODY_AREAS` of the pain list and the severity is 0-10; anything else is refused;
 * - `repsInReserve` / `extraSetsPossible` are **refused without a done set** — the
 *   exact rule `canRecordEffort` mirrors in the UI (REQ-F03-6).
 */
import { describe, expect, it } from 'vitest';

import {
  BODY_AREAS,
  EXTRA_SETS_POSSIBLE_VALUES,
  REPS_IN_RESERVE_VALUES,
  STRENGTH_DIFFICULTY_VALUES,
  STRENGTH_FORM_VALUES,
} from '@coach/shared';

import { canRecordEffort, exerciseCandidate, isValidExercise, makeSet } from './f03-fixtures';

/** One candidate with the given effort field, over the default done set. */
function withEffort(extra: Record<string, unknown>): boolean {
  return isValidExercise(exerciseCandidate(extra));
}

describe('AC-F03-6 — repsInReserve 0-4 and extraSetsPossible 0-3, exact bounds', () => {
  it('accepts exactly 0-4 for repsInReserve and 0-3 for extraSetsPossible and refuses anything outside', () => {
    expect([...REPS_IN_RESERVE_VALUES], 'Review §3.2: 0-4, 4 = "4 or more"').toEqual([
      0, 1, 2, 3, 4,
    ]);
    expect([...EXTRA_SETS_POSSIBLE_VALUES], 'Review §3.2: 0-3, 3 = "3 or more"').toEqual([
      0, 1, 2, 3,
    ]);

    for (const value of REPS_IN_RESERVE_VALUES) {
      expect(withEffort({ repsInReserve: value }), `repsInReserve ${String(value)}`).toBe(true);
    }

    for (const value of [5, 6, -1, 2.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(
        withEffort({ repsInReserve: value }),
        `repsInReserve ${String(value)} is refused`,
      ).toBe(false);
    }

    for (const value of EXTRA_SETS_POSSIBLE_VALUES) {
      expect(withEffort({ extraSetsPossible: value }), `extraSetsPossible ${String(value)}`).toBe(
        true,
      );
    }

    for (const value of [4, 5, -1, 1.5, Number.NaN]) {
      expect(
        withEffort({ extraSetsPossible: value }),
        `extraSetsPossible ${String(value)} is refused`,
      ).toBe(false);
    }
  });

  it('accepts clean/ok/breaking_down for form and easier/as_expected/harder for difficulty only', () => {
    expect([...STRENGTH_FORM_VALUES]).toEqual(['clean', 'ok', 'breaking_down']);
    expect([...STRENGTH_DIFFICULTY_VALUES]).toEqual(['easier', 'as_expected', 'harder']);

    for (const value of STRENGTH_FORM_VALUES) {
      expect(withEffort({ form: value }), `form "${value}"`).toBe(true);
    }

    for (const value of ['Clean', 'good', '', null, 1]) {
      expect(withEffort({ form: value }), `form ${JSON.stringify(value)} is refused`).toBe(false);
    }

    for (const value of STRENGTH_DIFFICULTY_VALUES) {
      expect(withEffort({ difficulty: value }), `difficulty "${value}"`).toBe(true);
    }

    for (const value of ['normal', 'As expected', '', null, 2]) {
      expect(
        withEffort({ difficulty: value }),
        `difficulty ${JSON.stringify(value)} is refused`,
      ).toBe(false);
    }
  });
});

describe('AC-F03-7 — optional joint discomfort: area from BODY_AREAS, severity 0-10', () => {
  it('accepts absent and null, every BODY_AREAS area at severity 0-10, and refuses an unknown area, severity 11 or an extra key', () => {
    expect(BODY_AREAS.length, 'the 13 body areas of the pain list').toBe(13);
    expect(isValidExercise(exerciseCandidate()), 'untouched joint discomfort is valid').toBe(true);
    expect(withEffort({ jointDiscomfort: null }), 'null joint discomfort is valid').toBe(true);

    for (const area of BODY_AREAS) {
      expect(withEffort({ jointDiscomfort: { area, severity: 0 } }), `${area} at severity 0`).toBe(
        true,
      );
      expect(
        withEffort({ jointDiscomfort: { area, severity: 10 } }),
        `${area} at severity 10`,
      ).toBe(true);
    }

    expect(
      withEffort({ jointDiscomfort: { area: 'knee', severity: 4 } }),
      'a mid-scale answer',
    ).toBe(true);

    expect(
      withEffort({ jointDiscomfort: { area: 'elbow', severity: 4 } }),
      'an area outside BODY_AREAS is refused',
    ).toBe(false);
    expect(
      withEffort({ jointDiscomfort: { area: 'knee', severity: 11 } }),
      'severity 11 is refused',
    ).toBe(false);
    expect(
      withEffort({ jointDiscomfort: { area: 'knee', severity: -1 } }),
      'severity -1 is refused',
    ).toBe(false);
    expect(
      withEffort({ jointDiscomfort: { area: 'knee', severity: 4, side: 'left' } }),
      'the joint discomfort record is strict (area + severity only)',
    ).toBe(false);
    expect(
      withEffort({ jointDiscomfort: { area: 'knee' } }),
      'a joint discomfort without a severity is refused',
    ).toBe(false);
  });
});

describe('REQ-F03-6 — the effort block is gated on at least one done set', () => {
  it('refuses repsInReserve and extraSetsPossible with no done set, exactly as canRecordEffort disables them', () => {
    const done = exerciseCandidate();
    const notDone = exerciseCandidate({ sets: [makeSet({ setNo: 1, done: false })] });
    const empty = exerciseCandidate({ sets: [] });

    expect(canRecordEffort(done), 'one done set: the effort block is enabled').toBe(true);
    expect(canRecordEffort(notDone), 'no done set: the effort block is disabled').toBe(false);
    expect(canRecordEffort(empty), 'no sets at all: the effort block is disabled').toBe(false);

    const answers: readonly Record<string, unknown>[] = [
      { repsInReserve: 0 },
      { repsInReserve: 4 },
      { extraSetsPossible: 0 },
      { extraSetsPossible: 3 },
      { repsInReserve: 2, extraSetsPossible: 1 },
    ];

    for (const answer of answers) {
      const label = JSON.stringify(answer);

      expect(
        isValidExercise({ ...done, ...answer }),
        `${label} is accepted once a set is done`,
      ).toBe(true);
      expect(
        isValidExercise({ ...notDone, ...answer }),
        `${label} is refused with no done set`,
      ).toBe(false);
      expect(isValidExercise({ ...empty, ...answer }), `${label} is refused with no sets`).toBe(
        false,
      );
    }
  });
});
