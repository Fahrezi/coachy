/**
 * Phase 08 F03 — R18 `strength_progress` acceptance (REQ-F03-6, REQ-F03-9; AC-F03-6,
 * AC-F03-7; Review §6.2 R18; DR-97 item 8).
 *
 * Fire condition: all working sets reach the planned reps and `repsInReserve >= 2` on 2
 * consecutive sessions of the same exercise, `form !== 'breaking_down'`, running readiness
 * green, and the plan phase is `base` or `build`. Output: a `strength_increase_weight`
 * draft — +2.5 kg upper body / +5 kg lower body, rounded to the plate step (2.5 kg).
 * Never an increase in `peak` or `taper`.
 *
 * Fixtures: two strength sessions 7 days apart (2026-11-25 and 2026-12-02) logged and
 * reviewed for one exercise; the plan block is `phasePlan(phase)` with no past activity,
 * so readiness is green (zero chronic load disables the load-ratio arm).
 */
import type { PlanWeek, StrengthExerciseReview } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import type { EvaluateContext } from '../../../packages/coach-engine/src/index';
import { R18 } from '../../../packages/coach-engine/src/rules/r18-strength-progress';
import {
  draftOfType,
  exerciseIdOf,
  expectNoIncrease,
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

/** Two consecutive sessions of one exercise with the given spec. */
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

const PERFECT_SESSION = {
  rir: 3,
  extraSetsPossible: 1,
  form: 'clean',
  difficulty: 'as_expected',
} as const;

describe('R18 strength_progress', () => {
  it('triggers: 2 consecutive qualifying sessions in base give +5 kg for a lower-body lift and +2.5 kg for an upper-body lift, rounded to the plate step', () => {
    const lower = strengthEntriesContext('base', [
      {
        date: '2026-11-25',
        exercises: [exerciseReview('back_squat', { weightKg: 80, ...PERFECT_SESSION })],
      },
      {
        date: '2026-12-02',
        exercises: [exerciseReview('back_squat', { weightKg: 80, ...PERFECT_SESSION })],
      },
    ]);
    const lowerResult = R18.evaluate(lower, null);
    expectWellFormed(R18, lowerResult);
    const lowerDraft = draftOfType(lowerResult, 'strength_increase_weight');
    expect(exerciseIdOf(lowerDraft)).toBe('back_squat');
    const lowerIncrease = impliedWeightIncrease(lowerDraft, 80);
    expect(lowerIncrease, 'lower-body increase').not.toBeNull();
    expect(Math.abs((lowerIncrease as number) - 5), 'lower-body +5 kg').toBeLessThan(1e-9);

    // rir 2 is the inclusive boundary of `repsInReserve >= 2`.
    const upper = strengthEntriesContext('base', [
      {
        date: '2026-11-25',
        exercises: [exerciseReview('bench_press', { weightKg: 60, ...PERFECT_SESSION, rir: 2 })],
      },
      {
        date: '2026-12-02',
        exercises: [exerciseReview('bench_press', { weightKg: 60, ...PERFECT_SESSION, rir: 2 })],
      },
    ]);
    const upperResult = R18.evaluate(upper, null);
    expectWellFormed(R18, upperResult);
    const upperDraft = draftOfType(upperResult, 'strength_increase_weight');
    expect(exerciseIdOf(upperDraft)).toBe('bench_press');
    const upperIncrease = impliedWeightIncrease(upperDraft, 60);
    expect(upperIncrease, 'upper-body increase').not.toBeNull();
    expect(Math.abs((upperIncrease as number) - 2.5), 'upper-body +2.5 kg').toBeLessThan(1e-9);
    expect(
      Math.abs((upperIncrease as number) / 2.5 - Math.round((upperIncrease as number) / 2.5)),
      'plate rounding (2.5 kg step)',
    ).toBeLessThan(1e-9);
  });

  it('stays silent: rir 1, a set below planned reps, only one session, or form breaking down', () => {
    expectNoIncrease(
      R18,
      R18.evaluate(twoSessions('base', 'back_squat', { ...PERFECT_SESSION, rir: 1 }), null),
    );

    // Second session: one set logged 4 reps against 5 planned.
    const belowPlanned = strengthEntriesContext('base', [
      { date: '2026-11-25', exercises: [exerciseReview('back_squat', { ...PERFECT_SESSION })] },
      {
        date: '2026-12-02',
        exercises: [exerciseReview('back_squat', { ...PERFECT_SESSION, reps: 4 })],
      },
    ]);
    expectNoIncrease(R18, R18.evaluate(belowPlanned, null));

    const singleSession = strengthEntriesContext('base', [
      { date: '2026-12-02', exercises: [exerciseReview('back_squat', PERFECT_SESSION)] },
    ]);
    expectNoIncrease(R18, R18.evaluate(singleSession, null));

    const breakingDown = strengthEntriesContext('base', [
      { date: '2026-11-25', exercises: [exerciseReview('back_squat', PERFECT_SESSION)] },
      {
        date: '2026-12-02',
        exercises: [exerciseReview('back_squat', { ...PERFECT_SESSION, form: 'breaking_down' })],
      },
    ]);
    expectNoIncrease(R18, R18.evaluate(breakingDown, null));
  });

  it('edge: phase gating — never in peak or taper, allowed again in build with green readiness', () => {
    expectNoIncrease(R18, R18.evaluate(twoSessions('peak', 'back_squat', PERFECT_SESSION), null));
    expectNoIncrease(R18, R18.evaluate(twoSessions('taper', 'back_squat', PERFECT_SESSION), null));

    const build = R18.evaluate(twoSessions('build', 'back_squat', PERFECT_SESSION), null);
    expectWellFormed(R18, build);
    const draft = draftOfType(build, 'strength_increase_weight');
    expect(exerciseIdOf(draft)).toBe('back_squat');
  });
});
