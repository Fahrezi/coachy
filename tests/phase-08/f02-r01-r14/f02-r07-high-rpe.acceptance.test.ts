/**
 * Phase 08 F02 — R07 `high_rpe` acceptance (REQ-F02-1, REQ-F02-7; AC-F02-3, AC-F02-4).
 *
 * Fire condition: `rpe >= 9` once, or `rpe >= 8` on two sessions within 5 days → `warn`
 * "easier next session" advice. Every fixture session carries the same RPE on the activity
 * and on its run review, so the rule reads the same number whichever record it prefers.
 */
import type { EvaluateContext } from '../../../packages/coach-engine/src/index';
import { describe, it } from 'vitest';

import { R07 } from '../../../packages/coach-engine/src/rules/r07-high-rpe';
import { assertAdvice, assertSilent } from './f02-assertions';
import { fid, makeContext, run, runReview } from './f02-fixtures';

interface RpeSession {
  readonly localDate: string;
  readonly rpe: number;
  readonly activityIndex: number;
  readonly reviewIndex: number;
}

/** A context of 8 km runs at 330 s/km whose activity and run review both carry `rpe`. */
function rpeContext(sessions: readonly RpeSession[]): EvaluateContext {
  const activities = sessions.map((session) =>
    run(session.activityIndex, session.localDate, 8000, 330, {
      rpe: session.rpe,
      avgHr: 150,
      maxHr: 168,
    }),
  );
  const runReviews = sessions.map((session) =>
    runReview(session.reviewIndex, {
      sessionDate: session.localDate,
      activityId: fid(session.activityIndex),
      rpe: session.rpe,
      feltStrength: 3,
    }),
  );

  return makeContext({ activities, runReviews });
}

describe('R07 high_rpe', () => {
  it('triggers: a single session at RPE 9 → warn', () => {
    const context = rpeContext([
      { localDate: '2026-12-04', rpe: 9, activityIndex: 71, reviewIndex: 81 },
    ]);

    const result = R07.evaluate(context, null);

    assertAdvice(R07, result, { severity: 'warn' });
  });

  it('stays silent: sessions at RPE 7 and RPE 6', () => {
    const context = rpeContext([
      { localDate: '2026-12-02', rpe: 6, activityIndex: 71, reviewIndex: 81 },
      { localDate: '2026-12-04', rpe: 7, activityIndex: 72, reviewIndex: 82 },
    ]);

    assertSilent(R07, R07.evaluate(context, null));
  });

  it('edge: one RPE 8 is silent; two RPE 8 five days apart warn; six days apart stays silent', () => {
    // (a) A single RPE 8 session (below the once-at-9 arm, no pair) → no trigger.
    const singleEight = rpeContext([
      { localDate: '2026-12-04', rpe: 8, activityIndex: 71, reviewIndex: 81 },
    ]);
    assertSilent(R07, R07.evaluate(singleEight, null));

    // (b) Two RPE 8 sessions five days apart (12-01 → 12-06) → within 5 days → warn.
    const pairFiveDays = rpeContext([
      { localDate: '2026-12-01', rpe: 8, activityIndex: 71, reviewIndex: 81 },
      { localDate: '2026-12-06', rpe: 8, activityIndex: 72, reviewIndex: 82 },
    ]);
    assertAdvice(R07, R07.evaluate(pairFiveDays, null), { severity: 'warn' });

    // (c) Two RPE 8 sessions six days apart (11-30 → 12-06) → outside the 5-day window.
    const pairSixDays = rpeContext([
      { localDate: '2026-11-30', rpe: 8, activityIndex: 71, reviewIndex: 81 },
      { localDate: '2026-12-06', rpe: 8, activityIndex: 72, reviewIndex: 82 },
    ]);
    assertSilent(R07, R07.evaluate(pairSixDays, null));
  });
});
