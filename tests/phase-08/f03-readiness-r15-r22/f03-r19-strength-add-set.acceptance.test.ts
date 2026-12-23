/**
 * Phase 08 F03 — R19 `strength_add_set` acceptance (REQ-F03-7, REQ-F03-9; AC-F03-6,
 * AC-F03-7; Review §6.2 R19; DR-97 item 8).
 *
 * Fire condition: `extraSetsPossible >= 2` and `repsInReserve >= 3` on 2 consecutive
 * sessions of the same exercise, phase `base`, readiness green, and the exercise's sets
 * below the template maximum (default 4). Output: a `strength_add_set` draft (+1 set).
 * Never in `build`, `peak` or `taper`.
 */
import type { PlanWeek, StrengthExerciseReview } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import type { EvaluateContext } from '../../../packages/coach-engine/src/index';
import { R19 } from '../../../packages/coach-engine/src/rules/r19-strength-add-set';
import {
  draftOfType,
  exerciseIdOf,
  expectNoDraftsOfType,
  expectWellFormed,
  setsOutcome,
} from './f03-assertions';
import {
  exerciseReview,
  makeContext,
  phasePlan,
  strengthContext,
  strengthReview,
  strengthSession,
} from './f03-fixtures';

interface StrengthEntry {
  readonly date: string;
  readonly exercises: readonly StrengthExerciseReview[];
}

/** A green-readiness context of logged + reviewed strength sessions in `phase`. */
function strengthEntriesContext(
  phase: PlanWeek['phase'],
  entries: readonly StrengthEntry[],
): EvaluateContext {
  const ordered = [...entries].sort((left, right) => left.date.localeCompare(right.date));
  return makeContext({
    plan: phasePlan(phase),
    strength: strengthContext(
      ordered.map((entry, position) =>
        strengthSession(
          51 + position,
          entry.date,
          entry.exercises.map((exercise) => exercise.exerciseId),
        ),
      ),
      ordered.map((entry, position) =>
        strengthReview(61 + position, {
          date: entry.date,
          exercises: [...entry.exercises],
          strengthFeel: 4,
          rpe: 6,
        }),
      ),
      [],
    ),
  });
}

const CAPABLE = {
  rir: 3,
  extraSetsPossible: 2,
  form: 'clean',
  difficulty: 'as_expected',
} as const;

function twoSessions(
  phase: PlanWeek['phase'],
  exerciseId: string,
  spec: Parameters<typeof exerciseReview>[1],
): EvaluateContext {
  return strengthEntriesContext(phase, [
    { date: '2026-11-25', exercises: [exerciseReview(exerciseId, spec)] },
    { date: '2026-12-02', exercises: [exerciseReview(exerciseId, spec)] },
  ]);
}

describe('R19 strength_add_set', () => {
  it('triggers: extraSetsPossible >= 2 and rir >= 3 on 2 consecutive sessions in base adds one set', () => {
    const context = twoSessions('base', 'back_squat', { ...CAPABLE, setCount: 3 });

    const result = R19.evaluate(context, null);

    expectWellFormed(R19, result);
    const draft = draftOfType(result, 'strength_add_set');
    expect(exerciseIdOf(draft)).toBe('back_squat');
    const outcome = setsOutcome(draft);
    if (outcome.addSets !== null) {
      expect(outcome.addSets, 'exactly one set added').toBe(1);
    } else if (outcome.sets !== null) {
      const expected = outcome.currentSets === null ? 4 : outcome.currentSets + 1;
      expect(outcome.sets, 'three sets become four').toBe(expected);
    } else {
      throw new Error('strength_add_set must name a set count or an added set');
    }
  });

  it('stays silent: rir 2, extraSetsPossible 1, sets already at the template maximum of 4, or one session only', () => {
    expectNoDraftsOfType(
      R19,
      R19.evaluate(twoSessions('base', 'back_squat', { ...CAPABLE, rir: 2 }), null),
      ['strength_add_set'],
    );
    expectNoDraftsOfType(
      R19,
      R19.evaluate(twoSessions('base', 'back_squat', { ...CAPABLE, extraSetsPossible: 1 }), null),
      ['strength_add_set'],
    );
    expectNoDraftsOfType(
      R19,
      R19.evaluate(twoSessions('base', 'back_squat', { ...CAPABLE, setCount: 4 }), null),
      ['strength_add_set'],
    );

    const singleSession = strengthEntriesContext('base', [
      { date: '2026-12-02', exercises: [exerciseReview('back_squat', CAPABLE)] },
    ]);
    expectNoDraftsOfType(R19, R19.evaluate(singleSession, null), ['strength_add_set']);
  });

  it('edge: never in build, peak or taper', () => {
    for (const phase of ['build', 'peak', 'taper'] as const) {
      expectNoDraftsOfType(R19, R19.evaluate(twoSessions(phase, 'back_squat', CAPABLE), null), [
        'strength_add_set',
      ]);
    }
  });
});
