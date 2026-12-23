/**
 * Phase 08 F02 — R08 `pain` acceptance (REQ-F02-1, REQ-F02-7; AC-F02-3, AC-F02-4;
 * DR-97 item 8).
 *
 * Fire condition: `activity.painFlag` or a run review whose derived `painLevel` is `pain`
 * → `alert` advice (rest; see a qualified professional if it repeats) + `reduce_volume`
 * draft (pct 10). A derived `niggle` (severity 2, below `REVIEW_CONFIG.pain.painSeverityMin`
 * = 4) is not pain and stays silent for R08.
 */
import { describe, expect, it } from 'vitest';

import { R08 } from '../../../packages/coach-engine/src/rules/r08-pain';
import { assertAdvice, assertSilent, draftOfType } from './f02-assertions';
import { fid, makeContext, run, runReview } from './f02-fixtures';

describe('R08 pain', () => {
  it('triggers: an activity with painFlag → alert + reduce_volume 10%', () => {
    const context = makeContext({
      activities: [run(71, '2026-12-05', 10000, 330, { painFlag: true, avgHr: 150, maxHr: 166 })],
    });

    const result = R08.evaluate(context, null);

    assertAdvice(R08, result, { severity: 'alert' });
    const draft = draftOfType(result, 'reduce_volume');
    expect(draft.params.pct).toBe(10);
  });

  it('stays silent: no pain flag and a review with no pain entries', () => {
    const context = makeContext({
      activities: [run(71, '2026-12-05', 10000, 330, { avgHr: 150, maxHr: 166 })],
      runReviews: [runReview(81, { sessionDate: '2026-12-05', activityId: fid(71) })],
    });

    assertSilent(R08, R08.evaluate(context, null));
  });

  it('edge: a review with derived pain alerts, a derived niggle does not', () => {
    // (a) No painFlag, but the review's pain entry (severity 6 ≥ 4) derives `pain`.
    const derivedPain = makeContext({
      activities: [run(71, '2026-12-05', 10000, 330, { avgHr: 150, maxHr: 166 })],
      runReviews: [
        runReview(81, {
          sessionDate: '2026-12-05',
          activityId: fid(71),
          painLabel: 'pain',
          pain: [{ area: 'achilles', side: 'left', severity: 6, effect: 'none' }],
          painLevel: 'pain',
        }),
      ],
    });
    const alerted = R08.evaluate(derivedPain, null);
    assertAdvice(R08, alerted, { severity: 'alert' });
    expect(draftOfType(alerted, 'reduce_volume').params.pct).toBe(10);

    // (b) Severity 2 derives `niggle`, not `pain` → R08 stays silent.
    const derivedNiggle = makeContext({
      activities: [run(72, '2026-12-05', 10000, 330, { avgHr: 150, maxHr: 166 })],
      runReviews: [
        runReview(82, {
          sessionDate: '2026-12-05',
          activityId: fid(72),
          painLabel: 'niggle',
          pain: [{ area: 'knee', side: 'right', severity: 2, effect: 'none' }],
          painLevel: 'niggle',
        }),
      ],
    });
    assertSilent(R08, R08.evaluate(derivedNiggle, null));
  });
});
