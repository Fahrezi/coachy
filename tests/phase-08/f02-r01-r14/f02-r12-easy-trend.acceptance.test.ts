/**
 * Phase 08 F02 — R12 `easy_trend` acceptance (REQ-F02-1, REQ-F02-9; AC-F02-3, AC-F02-4;
 * DR-97 item 8).
 *
 * Fire condition: a weekly `info` advice on the easy-pace trend over the last 4 weeks,
 * comparing the recent 14 days with the prior 14 days. Not enough data → no advice.
 *
 * Windows around `NOW` (2026-12-07): recent 14 days = 11-24…12-07, prior 14 days =
 * 11-10…11-23. The trend fixture puts two matched easy runs deep inside each window
 * (11-11 and 11-18; 11-26 and 12-03) with a clear worsening drift — pace 355–358 → 372–375
 * s/km and avg HR 138–140 → 158–160 bpm — so any pace or HR-at-pace reading sees a trend.
 */
import { describe, expect, it } from 'vitest';

import { R12 } from '../../../packages/coach-engine/src/rules/r12-easy-trend';
import { assertAdvice, assertSilent } from './f02-assertions';
import { makeContext, matchedRunContext } from './f02-fixtures';

const PRIOR_WINDOW_RUNS = [
  { localDate: '2026-11-11', kind: 'easy' as const, paceSecPerKm: 355, avgHr: 138 },
  { localDate: '2026-11-18', kind: 'easy' as const, paceSecPerKm: 358, avgHr: 140 },
];

const RECENT_WINDOW_RUNS = [
  { localDate: '2026-11-26', kind: 'easy' as const, paceSecPerKm: 372, avgHr: 158 },
  { localDate: '2026-12-03', kind: 'easy' as const, paceSecPerKm: 375, avgHr: 160 },
];

describe('R12 easy_trend', () => {
  it('triggers: easies in both 14-day windows with a clear drift → one info advice', () => {
    const context = matchedRunContext([...PRIOR_WINDOW_RUNS, ...RECENT_WINDOW_RUNS]);

    const result = R12.evaluate(context, null);

    const advice = assertAdvice(R12, result, { severity: 'info' });
    expect(advice.length).toBeGreaterThanOrEqual(1);
    expect(result.adjustments).toEqual([]);
  });

  it('stays silent: easy runs exist only in the recent 14 days (no prior window to compare)', () => {
    const context = matchedRunContext(RECENT_WINDOW_RUNS);

    assertSilent(R12, R12.evaluate(context, null));
  });

  it('edge: prior-window-only runs, no activities, or runs older than four weeks give no advice', () => {
    // (a) Only the prior 14-day window has data.
    const priorOnly = matchedRunContext(PRIOR_WINDOW_RUNS);
    assertSilent(R12, R12.evaluate(priorOnly, null));

    // (b) Empty activity list.
    assertSilent(R12, R12.evaluate(makeContext(), null));

    // (c) Easy runs older than the 4-week window (10-20 and 10-27, both > 28 days before NOW).
    const tooOld = matchedRunContext([
      { localDate: '2026-10-20', kind: 'easy', paceSecPerKm: 350, avgHr: 138 },
      { localDate: '2026-10-27', kind: 'easy', paceSecPerKm: 357, avgHr: 140 },
    ]);
    assertSilent(R12, R12.evaluate(tooOld, null));
  });
});
