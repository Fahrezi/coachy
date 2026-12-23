/**
 * Phase 08 F03 — R22 `low_feel_streak` acceptance (REQ-F03-5; AC-F03-5; Review §6.2 R22).
 *
 * Fire condition: `feltStrength <= 2` on 3 consecutive reviews (runs or strength, ordered
 * by session date) → `warn` and an `extend_recovery` draft (an early recovery week).
 * A run review reads `feltStrength`, a strength review reads its `strengthFeel`; the
 * streak is broken by any review above 2, and missing `feltStrength` (a skipped review)
 * is never counted as low feel.
 */
import type { RunReview, StrengthReview } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import type { EvaluateContext } from '../../../packages/coach-engine/src/index';
import { R22 } from '../../../packages/coach-engine/src/rules/r22-low-feel-streak';
import { assertAdvice, assertSilent, draftOfType, expectWellFormed } from './f03-assertions';
import { makeContext, phasePlan, runReview, strengthContext, strengthReview } from './f03-fixtures';

interface FeelReview {
  readonly date: string;
  readonly kind: 'run' | 'strength';
  /** The felt-strength answer (1–5): `feltStrength` for a run, `strengthFeel` for strength. */
  readonly feel: number;
}

/** A context of run and strength reviews carrying the given felt-strength answers. */
function feelContext(entries: readonly FeelReview[]): EvaluateContext {
  const runReviews: RunReview[] = [];
  const strengthReviews: StrengthReview[] = [];
  entries.forEach((entry, position) => {
    if (entry.kind === 'run') {
      runReviews.push(
        runReview(81 + position, { sessionDate: entry.date, feltStrength: entry.feel, rpe: 6 }),
      );
    } else {
      strengthReviews.push(
        strengthReview(61 + position, { date: entry.date, strengthFeel: entry.feel, rpe: 6 }),
      );
    }
  });
  return makeContext({
    plan: phasePlan('build'),
    runReviews,
    strength: strengthContext([], strengthReviews, []),
  });
}

describe('R22 low_feel_streak', () => {
  it('triggers: feltStrength <= 2 on 3 consecutive reviews (mixed run and strength, unsorted input) gives warn and extend_recovery', () => {
    const context = feelContext([
      { date: '2026-12-05', kind: 'run', feel: 2 },
      { date: '2026-11-25', kind: 'run', feel: 2 },
      { date: '2026-11-30', kind: 'strength', feel: 1 },
    ]);

    const result = R22.evaluate(context, null);

    assertAdvice(R22, result, { severity: 'warn' });
    expectWellFormed(R22, result);
    const draft = draftOfType(result, 'extend_recovery');
    expect(draft.source).toBe('engine');
  });

  it('stays silent: 2 low-feel reviews at the end, and a low-feel pair broken by a normal review', () => {
    const twoAtTheEnd = feelContext([
      { date: '2026-11-30', kind: 'run', feel: 3 },
      { date: '2026-12-02', kind: 'run', feel: 2 },
      { date: '2026-12-05', kind: 'run', feel: 2 },
    ]);
    assertSilent(R22, R22.evaluate(twoAtTheEnd, null));

    // 2, 4, 2, 2: the normal review breaks the streak, so the longest run of low feel is 2.
    const brokenPair = feelContext([
      { date: '2026-11-20', kind: 'run', feel: 2 },
      { date: '2026-11-25', kind: 'run', feel: 4 },
      { date: '2026-11-30', kind: 'run', feel: 2 },
      { date: '2026-12-05', kind: 'run', feel: 2 },
    ]);
    assertSilent(R22, R22.evaluate(brokenPair, null));
  });

  it('edge: feltStrength 2 (the boundary) counts and 3 breaks the streak; three 1s still trigger', () => {
    const twoLowThenNormal = feelContext([
      { date: '2026-11-28', kind: 'strength', feel: 2 },
      { date: '2026-12-02', kind: 'run', feel: 2 },
      { date: '2026-12-05', kind: 'run', feel: 3 },
    ]);
    assertSilent(R22, R22.evaluate(twoLowThenNormal, null));

    const threeOnes = feelContext([
      { date: '2026-11-24', kind: 'strength', feel: 1 },
      { date: '2026-11-28', kind: 'run', feel: 1 },
      { date: '2026-12-02', kind: 'strength', feel: 1 },
    ]);
    const result = R22.evaluate(threeOnes, null);
    assertAdvice(R22, result, { severity: 'warn' });
    draftOfType(result, 'extend_recovery');

    // A skipped review carries feltStrength null (DR-19): it is never counted as low feel.
    const skippedInTheMiddle = makeContext({
      plan: phasePlan('build'),
      runReviews: [
        runReview(81, { sessionDate: '2026-11-28', feltStrength: 2, rpe: 6 }),
        runReview(82, {
          sessionDate: '2026-12-01',
          completion: 'skipped',
          completionReason: 'time',
          feltStrength: null,
          rpe: null,
        }),
        runReview(83, { sessionDate: '2026-12-05', feltStrength: 2, rpe: 6 }),
      ],
    });
    assertSilent(R22, R22.evaluate(skippedInTheMiddle, null));
  });
});
