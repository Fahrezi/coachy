/**
 * Phase 08 F03 — R20 `strength_overreach` acceptance (REQ-F03-8, REQ-F03-9; AC-F03-6,
 * AC-F03-7; Review §6.2 R20; DR-97 item 8).
 *
 * Fire condition: `repsInReserve === 0`, or any set below planned reps on 2 consecutive
 * sessions of the same exercise, or `form === 'breaking_down'`, or `difficulty === 'harder'`
 * on 2 consecutive sessions. Output: `strength_hold` (keep the weight); on a third
 * occurrence `strength_reduce` (−5% to −10% weight or −1 set). In `peak` and `taper` only
 * `strength_reduce` is emitted.
 */
import type { PlanWeek, StrengthExerciseReview } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import type { AdjustmentDraft, EvaluateContext } from '../../../packages/coach-engine/src/index';
import { R20 } from '../../../packages/coach-engine/src/rules/r20-strength-overreach';
import {
  draftOfType,
  exerciseIdOf,
  expectNoDraftsOfType,
  expectWellFormed,
  numericParam,
  setsOutcome,
  weightOutcome,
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
          strengthFeel: 3,
          rpe: 6,
        }),
      ),
      [],
    ),
  });
}

const OVERREACH_DATES = ['2026-11-18', '2026-11-25', '2026-12-02'] as const;

/** Consecutive sessions of one exercise, each with the given spec. */
function consecutiveSessions(
  phase: PlanWeek['phase'],
  dates: readonly string[],
  exerciseId: string,
  spec: Parameters<typeof exerciseReview>[1],
): EvaluateContext {
  return strengthEntriesContext(
    phase,
    dates.map((date) => ({ date, exercises: [exerciseReview(exerciseId, spec)] })),
  );
}

/** True when a `strength_reduce` draft cuts 5–10% of the weight or exactly one set. */
function isContractedReduction(draft: AdjustmentDraft): boolean {
  const pct = numericParam(draft.params, ['reducePct', 'weightPct', 'reduceWeightPct', 'pct']);
  const { target, current } = weightOutcome(draft);
  const weightPct =
    target !== null && current !== null && current > 0
      ? ((current - target) / current) * 100
      : null;
  const effectivePct = pct ?? weightPct;
  if (effectivePct !== null && effectivePct >= 5 - 1e-9 && effectivePct <= 10 + 1e-9) {
    return true;
  }

  const deltaSets = numericParam(draft.params, ['deltaSets', 'setDelta']);
  const reduceSets = numericParam(draft.params, ['reduceSets', 'removeSets']);
  if (deltaSets === -1 || reduceSets === 1) {
    return true;
  }
  const sets = setsOutcome(draft);
  return sets.sets !== null && sets.currentSets !== null && sets.currentSets - sets.sets === 1;
}

const NORMAL = {
  rir: 2,
  extraSetsPossible: 1,
  form: 'clean',
  difficulty: 'as_expected',
} as const;

describe('R20 strength_overreach', () => {
  it('triggers: repsInReserve 0 on 2 consecutive sessions proposes strength_hold for that exercise', () => {
    const context = consecutiveSessions('base', ['2026-11-25', '2026-12-02'], 'back_squat', {
      ...NORMAL,
      rir: 0,
    });

    const result = R20.evaluate(context, null);

    expectWellFormed(R20, result);
    const draft = draftOfType(result, 'strength_hold');
    expect(exerciseIdOf(draft)).toBe('back_squat');
  });

  it('edge: a third consecutive overreach session proposes strength_reduce within the 5–10% weight or −1 set guardrail', () => {
    const context = consecutiveSessions('base', OVERREACH_DATES, 'back_squat', {
      ...NORMAL,
      rir: 0,
    });

    const result = R20.evaluate(context, null);

    expectWellFormed(R20, result);
    const draft = draftOfType(result, 'strength_reduce');
    expect(exerciseIdOf(draft)).toBe('back_squat');
    expect(isContractedReduction(draft), 'reduction within 5–10% or −1 set').toBe(true);
  });

  it('triggers: form breaking_down once, difficulty harder twice, and sets below planned reps twice all propose strength_hold', () => {
    const breakingDown = strengthEntriesContext('base', [
      {
        date: '2026-12-02',
        exercises: [exerciseReview('back_squat', { ...NORMAL, form: 'breaking_down' })],
      },
    ]);
    const breakingResult = R20.evaluate(breakingDown, null);
    expectWellFormed(R20, breakingResult);
    expect(exerciseIdOf(draftOfType(breakingResult, 'strength_hold'))).toBe('back_squat');

    const harderPair = consecutiveSessions('base', ['2026-11-25', '2026-12-02'], 'back_squat', {
      ...NORMAL,
      difficulty: 'harder',
    });
    const harderResult = R20.evaluate(harderPair, null);
    expectWellFormed(R20, harderResult);
    expect(exerciseIdOf(draftOfType(harderResult, 'strength_hold'))).toBe('back_squat');

    const belowPlannedPair = consecutiveSessions(
      'base',
      ['2026-11-25', '2026-12-02'],
      'back_squat',
      { ...NORMAL, reps: 4 },
    );
    const belowResult = R20.evaluate(belowPlannedPair, null);
    expectWellFormed(R20, belowResult);
    expect(exerciseIdOf(draftOfType(belowResult, 'strength_hold'))).toBe('back_squat');
  });

  it('edge: in peak and taper only strength_reduce is emitted; a clean pair and a single harder session stay silent', () => {
    for (const phase of ['peak', 'taper'] as const) {
      const result = R20.evaluate(
        consecutiveSessions(phase, ['2026-11-25', '2026-12-02'], 'back_squat', {
          ...NORMAL,
          rir: 0,
        }),
        null,
      );
      expectWellFormed(R20, result);
      draftOfType(result, 'strength_reduce');
      expectNoDraftsOfType(R20, result, [
        'strength_hold',
        'strength_add_set',
        'strength_increase_weight',
      ]);
    }

    const cleanPair = R20.evaluate(
      consecutiveSessions('base', ['2026-11-25', '2026-12-02'], 'back_squat', NORMAL),
      null,
    );
    expectNoDraftsOfType(R20, cleanPair, [
      'strength_hold',
      'strength_reduce',
      'strength_add_set',
      'strength_increase_weight',
    ]);

    const singleHarder = R20.evaluate(
      consecutiveSessions('base', ['2026-12-02'], 'back_squat', {
        ...NORMAL,
        difficulty: 'harder',
      }),
      null,
    );
    expectNoDraftsOfType(R20, singleHarder, ['strength_hold', 'strength_reduce']);
  });
});
