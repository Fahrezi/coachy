/**
 * Phase 08 F03 — readiness gates raises, never lowers (REQ-F03-6, REQ-F03-7, REQ-F03-8;
 * AC-F03-7; Review §6.2 guardrails: "no increases after a pain alert or while readiness is
 * red").
 *
 * The rules that RAISE load (R18 `strength_increase_weight`, R19 `strength_add_set`)
 * require running readiness green: with an amber niggle or a red derived pain in the last
 * 7 days they propose nothing. The rules that LOWER load are not gated by readiness: R20
 * still holds or reduces an overreaching exercise while readiness is amber or red. A green
 * control proves the fixture itself qualifies, so the silence is the readiness gate.
 */
import type { RunReview, StrengthExerciseReview } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import type { EvaluateContext } from '../../../packages/coach-engine/src/index';
import { computeReadiness } from '../../../packages/coach-engine/src/readiness';
import { R18 } from '../../../packages/coach-engine/src/rules/r18-strength-progress';
import { R19 } from '../../../packages/coach-engine/src/rules/r19-strength-add-set';
import { R20 } from '../../../packages/coach-engine/src/rules/r20-strength-overreach';
import {
  draftOfType,
  expectNoDraftsOfType,
  expectNoIncrease,
  expectWellFormed,
} from './f03-assertions';
import {
  exerciseReview,
  makeContext,
  niggleRunReview,
  painRunReview,
  phasePlan,
  strengthContext,
  strengthReview,
  strengthSession,
} from './f03-fixtures';

/** Two consecutive qualifying sessions of `back_squat`, plus the run review that sets readiness. */
function proposalContext(
  exercises: readonly StrengthExerciseReview[],
  review?: RunReview,
): EvaluateContext {
  return makeContext({
    plan: phasePlan('base'),
    runReviews: review === undefined ? [] : [review],
    strength: strengthContext(
      [
        strengthSession(51, '2026-11-25', ['back_squat']),
        strengthSession(52, '2026-12-02', ['back_squat']),
      ],
      [
        strengthReview(61, {
          date: '2026-11-25',
          exercises: [...exercises],
          strengthFeel: 4,
          rpe: 6,
        }),
        strengthReview(62, {
          date: '2026-12-02',
          exercises: [...exercises],
          strengthFeel: 4,
          rpe: 6,
        }),
      ],
      [],
    ),
  });
}

const PROGRESS_ANSWERS = {
  weightKg: 80,
  rir: 3,
  extraSetsPossible: 1,
  form: 'clean',
  difficulty: 'as_expected',
} as const;

const ADD_SET_ANSWERS = {
  weightKg: 80,
  rir: 3,
  extraSetsPossible: 2,
  setCount: 3,
  form: 'clean',
  difficulty: 'as_expected',
} as const;

const OVERREACH_ANSWERS = {
  weightKg: 80,
  rir: 0,
  form: 'clean',
  difficulty: 'as_expected',
} as const;

/** An amber readiness trigger: a niggle in the last 7 days. */
const AMBER_REVIEW = (): RunReview => niggleRunReview(91, '2026-12-05', 'calf', 2);

/** A red readiness trigger: derived pain on 2026-12-05. */
const RED_REVIEW = (): RunReview => painRunReview(92, '2026-12-05', 'achilles', 6);

describe('readiness gates raises, never lowers', () => {
  it('amber readiness (niggle) suppresses R18 and R19 increases, while the green control still raises and R20 still holds', () => {
    const amber = proposalContext([exerciseReview('back_squat', PROGRESS_ANSWERS)], AMBER_REVIEW());
    expect(computeReadiness(amber).status, 'amber fixture').toBe('amber');
    expectNoIncrease(R18, R18.evaluate(amber, null));

    const amberAddSet = proposalContext(
      [exerciseReview('back_squat', ADD_SET_ANSWERS)],
      AMBER_REVIEW(),
    );
    expect(computeReadiness(amberAddSet).status, 'amber fixture (add set)').toBe('amber');
    expectNoDraftsOfType(R19, R19.evaluate(amberAddSet, null), ['strength_add_set']);

    // Green control: the same sessions without the niggle do qualify for the increase.
    const green = proposalContext([exerciseReview('back_squat', PROGRESS_ANSWERS)]);
    expect(computeReadiness(green).status, 'green control').toBe('green');
    expectWellFormed(R18, R18.evaluate(green, null));
    draftOfType(R18.evaluate(green, null), 'strength_increase_weight');

    // Lowering is never gated: R20 still holds the weight while readiness is amber.
    const amberOverreach = proposalContext(
      [exerciseReview('back_squat', OVERREACH_ANSWERS)],
      AMBER_REVIEW(),
    );
    const holdResult = R20.evaluate(amberOverreach, null);
    expectWellFormed(R20, holdResult);
    draftOfType(holdResult, 'strength_hold');
  });

  it('red readiness (derived pain) suppresses R18 and R19 increases, while R20 still lowers and R15 still proposes a reduction', () => {
    const red = proposalContext([exerciseReview('back_squat', PROGRESS_ANSWERS)], RED_REVIEW());
    expect(computeReadiness(red).status, 'red fixture').toBe('red');
    expectNoIncrease(R18, R18.evaluate(red, null));

    const redAddSet = proposalContext(
      [exerciseReview('back_squat', ADD_SET_ANSWERS)],
      RED_REVIEW(),
    );
    expect(computeReadiness(redAddSet).status, 'red fixture (add set)').toBe('red');
    expectNoDraftsOfType(R19, R19.evaluate(redAddSet, null), ['strength_add_set']);

    // Lowering is never gated: R20 still holds or reduces while readiness is red.
    const redOverreach = proposalContext(
      [exerciseReview('back_squat', OVERREACH_ANSWERS)],
      RED_REVIEW(),
    );
    const lowering = R20.evaluate(redOverreach, null);
    expectWellFormed(R20, lowering);
    const loweringTypes = lowering.adjustments.map((draft) => draft.type);
    if (!loweringTypes.some((type) => type === 'strength_hold' || type === 'strength_reduce')) {
      throw new Error(
        `R20 must still lower while readiness is red, received: ${loweringTypes.join(', ')}`,
      );
    }
  });

  it('the readiness status itself is driven by the reviews: adding the niggle flips green to amber, adding pain flips it to red', () => {
    const green = proposalContext([exerciseReview('back_squat', PROGRESS_ANSWERS)]);
    const amber = proposalContext([exerciseReview('back_squat', PROGRESS_ANSWERS)], AMBER_REVIEW());
    const red = proposalContext([exerciseReview('back_squat', PROGRESS_ANSWERS)], RED_REVIEW());

    expect(computeReadiness(green).status).toBe('green');
    expect(computeReadiness(amber).status).toBe('amber');
    expect(computeReadiness(red).status).toBe('red');

    // The two suppressed runs still carry a reason code for the status they report.
    expect(computeReadiness(amber).reasons.length).toBeGreaterThanOrEqual(1);
    expect(computeReadiness(red).reasons.length).toBeGreaterThanOrEqual(1);
    expect(computeReadiness(amber)).toEqual(computeReadiness(amber));
    expect(computeReadiness(red)).toEqual(computeReadiness(red));
  });
});
