/**
 * Phase 08 F03 — shared strength semantics R18–R21 rely on (REQ-F03-9; AC-F03-6,
 * AC-F03-7; DR-97 item 8).
 *
 * The optional `strength-helpers.ts` module is not imported here (it is optional and its
 * shape is not contracted): its behaviour is pinned through the two rules that expose it —
 * 1. lower-body classification from the configurable pattern / allowlist: every DR-97
 *    fixture token (squat, deadlift, rdl, lunge, leg, glute, hip, hamstring, quad, calf)
 *    takes the +5 kg lower-body step; upper-body ids take +2.5 kg;
 * 2. consecutive-session grouping and working-set checks: unsorted review arrays group by
 *    session date, and a missing `form` / `difficulty` answer is neither `breaking_down`
 *    nor `harder`.
 */
import type { PlanWeek, StrengthExerciseReview } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import type { EvaluateContext } from '../../../packages/coach-engine/src/index';
import { R18 } from '../../../packages/coach-engine/src/rules/r18-strength-progress';
import { R20 } from '../../../packages/coach-engine/src/rules/r20-strength-overreach';
import {
  draftOfType,
  exerciseIdOf,
  expectNoDraftsOfType,
  expectWellFormed,
  impliedWeightIncrease,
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

/** A green-readiness context of logged + reviewed strength sessions in `phase`, in the given order. */
function strengthEntriesContext(
  phase: PlanWeek['phase'],
  entries: readonly StrengthEntry[],
): EvaluateContext {
  return makeContext({
    plan: phasePlan(phase),
    strength: strengthContext(
      entries.map((entry, position) =>
        strengthSession(
          51 + position,
          entry.date,
          entry.exercises.map((exercise) => exercise.exerciseId),
        ),
      ),
      entries.map((entry, position) =>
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

/** The DR-97 lower-body fixture tokens and three upper-body ids. */
const LOWER_BODY_IDS = [
  'back_squat',
  'deadlift',
  'rdl',
  'walking_lunge',
  'leg_press',
  'glute_bridge',
  'hip_thrust',
  'hamstring_curl',
  'quad_extension',
  'calf_raise',
] as const;

const UPPER_BODY_IDS = ['bench_press', 'bent_row', 'pull_up'] as const;

const BASE_WEIGHT_KG = 60;

describe('strength helpers — lower-body classification (REQ-F03-9)', () => {
  it('takes +5 kg for every lower-body pattern id and +2.5 kg for upper-body ids, from the same starting weight', () => {
    for (const exerciseId of [...LOWER_BODY_IDS, ...UPPER_BODY_IDS]) {
      const context = strengthEntriesContext('base', [
        {
          date: '2026-11-25',
          exercises: [
            exerciseReview(exerciseId, {
              weightKg: BASE_WEIGHT_KG,
              rir: 2,
              extraSetsPossible: 1,
              form: 'clean',
              difficulty: 'as_expected',
            }),
          ],
        },
        {
          date: '2026-12-02',
          exercises: [
            exerciseReview(exerciseId, {
              weightKg: BASE_WEIGHT_KG,
              rir: 2,
              extraSetsPossible: 1,
              form: 'clean',
              difficulty: 'as_expected',
            }),
          ],
        },
      ]);

      const result = R18.evaluate(context, null);
      expectWellFormed(R18, result);
      const draft = draftOfType(result, 'strength_increase_weight');
      expect(exerciseIdOf(draft), `${exerciseId} exercise id`).toBe(exerciseId);

      const increase = impliedWeightIncrease(draft, BASE_WEIGHT_KG);
      expect(increase, `${exerciseId} increase`).not.toBeNull();
      const expected = (LOWER_BODY_IDS as readonly string[]).includes(exerciseId) ? 5 : 2.5;
      expect(
        Math.abs((increase as number) - expected),
        `${exerciseId} +${expected} kg`,
      ).toBeLessThan(1e-9);
      // Every produced weight stays on the 2.5 kg plate step.
      const target = BASE_WEIGHT_KG + (increase as number);
      expect(
        Math.abs(target / 2.5 - Math.round(target / 2.5)),
        `${exerciseId} target ${target} kg is on the plate step`,
      ).toBeLessThan(1e-9);
    }
  });
});

describe('strength helpers — consecutive-session grouping and missing answers (REQ-F03-9)', () => {
  it('groups consecutive sessions by session date for unsorted input and treats missing form/difficulty as clean', () => {
    // Reviews supplied newest-first; `form` and `difficulty` are absent entirely.
    const missingAnswers = strengthEntriesContext('base', [
      { date: '2026-12-02', exercises: [exerciseReview('back_squat', { weightKg: 80, rir: 2 })] },
      { date: '2026-11-25', exercises: [exerciseReview('back_squat', { weightKg: 80, rir: 2 })] },
    ]);
    const progressResult = R18.evaluate(missingAnswers, null);
    expectWellFormed(R18, progressResult);
    expect(exerciseIdOf(draftOfType(progressResult, 'strength_increase_weight'))).toBe(
      'back_squat',
    );

    // The same clean pair never trips the overreach rule when form/difficulty are missing.
    const overreachResult = R20.evaluate(missingAnswers, null);
    expectNoDraftsOfType(R20, overreachResult, [
      'strength_hold',
      'strength_reduce',
      'strength_add_set',
      'strength_increase_weight',
    ]);
  });
});
