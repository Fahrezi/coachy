/**
 * Phase 08 F02 — R14 `stale_fitness` acceptance (REQ-F02-1, REQ-F02-10; AC-F02-4;
 * DR-97 item 8).
 *
 * Fire condition: `fitness.baseline.confidence === 'stale'` OR the latest result date is
 * more than 56 days (8 weeks) before the local date of `now` → `info` advice prompting a
 * time trial, no adjustment.
 *
 * Boundaries around `TODAY` = 2026-12-07: 2026-10-12 is exactly 56 days before (silent),
 * 2026-10-11 is 57 days before (trigger), 2026-10-01 is 67 days before (trigger),
 * 2026-11-15 is 22 days before (silent). The same date is used for the baseline's chosen
 * result and for `profile.results`, so either reading of "latest result date" agrees.
 */
import type { BaselineVdot } from '@coach/fitness';
import type { RunResult } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import type { EvaluateContext } from '../../../packages/coach-engine/src/index';
import { R14 } from '../../../packages/coach-engine/src/rules/r14-stale-fitness';
import { assertAdvice, assertSilent } from './f02-assertions';
import { clone, makeContext, PACES, profileWith } from './f02-fixtures';

function resultOn(date: string): RunResult {
  return { distance_m: 10000, time_s: 3000, date, allOut: true };
}

function fitnessContext(
  resultDate: string,
  confidence: BaselineVdot['confidence'],
): EvaluateContext {
  const result = resultOn(resultDate);
  return makeContext({
    profile: profileWith({ results: [result] }),
    fitness: {
      baseline: { vdot: 40, confidence, result },
      paces: clone(PACES),
    },
  });
}

describe('R14 stale_fitness', () => {
  it('triggers: the latest result is 67 days old → info time-trial prompt and no adjustment', () => {
    const context = fitnessContext('2026-10-01', 'measured');

    const result = R14.evaluate(context, null);

    assertAdvice(R14, result, { severity: 'info' });
    expect(result.adjustments).toEqual([]);
  });

  it('stays silent: a measured baseline with a result 22 days old', () => {
    const context = fitnessContext('2026-11-15', 'measured');

    assertSilent(R14, R14.evaluate(context, null));
  });

  it('edge: exactly 56 days is silent, 57 days triggers, and a stale confidence triggers with a recent date', () => {
    // (a) 2026-10-12 is exactly 56 days before 2026-12-07 → not "more than 56" → silent.
    const exactlyFiftySix = fitnessContext('2026-10-12', 'measured');
    assertSilent(R14, R14.evaluate(exactlyFiftySix, null));

    // (b) 2026-10-11 is 57 days before → trigger.
    const fiftySeven = fitnessContext('2026-10-11', 'measured');
    assertAdvice(R14, R14.evaluate(fiftySeven, null), { severity: 'info' });

    // (c) confidence 'stale' alone triggers, even with a fresh result date.
    const staleConfidence = fitnessContext('2026-11-15', 'stale');
    assertAdvice(R14, R14.evaluate(staleConfidence, null), { severity: 'info' });
  });
});
