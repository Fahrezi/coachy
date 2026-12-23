/**
 * Phase 08 F03 — R15 `pain_escalation` acceptance (REQ-F03-3; AC-F03-3; Review §6.2 R15).
 *
 * Fire conditions: a derived `pain` level; or the same `area` in 2 or more reviews within
 * 14 days; or severity rising across 3 consecutive reviews in the same area.
 * Output: `alert` for pain — rest, see a qualified professional if it persists or repeats,
 * plus a `reduce_volume` / `swap_quality_for_easy` draft for the next session. A niggle
 * repeated in the same area gives `warn` only.
 *
 * Boundaries under test (now = 2026-12-07): niggles (severity < 4, no escalating
 * character/effect) never alert; a same-area pair 14 days apart repeats, 15 days apart does
 * not; a rising 1 → 2 → 3 severity series 19 and 17 days apart is a streak, not a pair.
 */
import { describe, it } from 'vitest';

import { R15 } from '../../../packages/coach-engine/src/rules/r15-pain-escalation';
import { assertAdvice, assertSilent } from './f03-assertions';
import { makeContext, niggleRunReview, painRunReview, phasePlan } from './f03-fixtures';

describe('R15 pain_escalation', () => {
  it('triggers: a derived pain review alerts, tells the user to rest and see a professional, and drafts a reduction for the next session', () => {
    const context = makeContext({
      plan: phasePlan('build'),
      runReviews: [painRunReview(81, '2026-12-05', 'achilles', 6)],
    });

    const result = R15.evaluate(context, null);

    const advice = assertAdvice(R15, result, { severity: 'alert' });
    const text = advice.map((line) => line.message).join(' | ');
    if (!/rest/i.test(text)) {
      throw new Error(`R15 alert advice must recommend rest, received: ${text}`);
    }
    if (!/professional|doctor|physio|clinician|medical/i.test(text)) {
      throw new Error(`R15 alert advice must point to a qualified professional, received: ${text}`);
    }

    const draftTypes = result.adjustments.map((draft) => draft.type);
    if (!draftTypes.some((type) => type === 'reduce_volume' || type === 'swap_quality_for_easy')) {
      throw new Error(
        `R15 must propose reduce_volume or swap_quality_for_easy, received: ${draftTypes.join(', ')}`,
      );
    }
  });

  it('triggers: a niggle repeated in the same area within 14 days warns and never alerts', () => {
    // 2026-12-01 and 2026-12-05 are 4 days apart; both severities stay below 4 → niggle.
    const context = makeContext({
      plan: phasePlan('build'),
      runReviews: [
        niggleRunReview(81, '2026-12-01', 'calf', 2),
        niggleRunReview(82, '2026-12-05', 'calf', 3),
      ],
    });

    const result = R15.evaluate(context, null);

    const advice = assertAdvice(R15, result, { severity: 'warn' });
    if (advice.some((line) => line.severity === 'alert')) {
      throw new Error('a repeated niggle must be warn only, never alert');
    }
  });

  it('edge: severity rising across 3 consecutive reviews in one area warns; flat severities stay silent', () => {
    // 2026-11-01 → 11-20 → 12-07: no pair is within 14 days (19, 17 and 36 days apart).
    const rising = makeContext({
      plan: phasePlan('build'),
      runReviews: [
        niggleRunReview(81, '2026-11-01', 'knee', 1),
        niggleRunReview(82, '2026-11-20', 'knee', 2),
        niggleRunReview(83, '2026-12-07', 'knee', 3),
      ],
    });
    assertAdvice(R15, R15.evaluate(rising, null), { severity: 'warn' });

    const flat = makeContext({
      plan: phasePlan('build'),
      runReviews: [
        niggleRunReview(84, '2026-11-01', 'knee', 3),
        niggleRunReview(85, '2026-11-20', 'knee', 2),
        niggleRunReview(86, '2026-12-07', 'knee', 2),
      ],
    });
    assertSilent(R15, R15.evaluate(flat, null));
  });

  it('stays silent: two same-area niggles 15 days apart, and a single niggle', () => {
    // 2026-11-22 and 2026-12-07 are 15 days apart → outside the 14-day same-area window.
    const fifteenDaysApart = makeContext({
      plan: phasePlan('build'),
      runReviews: [
        niggleRunReview(81, '2026-11-22', 'knee', 2),
        niggleRunReview(82, '2026-12-07', 'knee', 2),
      ],
    });
    assertSilent(R15, R15.evaluate(fifteenDaysApart, null));

    const singleNiggle = makeContext({
      plan: phasePlan('build'),
      runReviews: [niggleRunReview(83, '2026-12-05', 'knee', 2)],
    });
    assertSilent(R15, R15.evaluate(singleNiggle, null));
  });
});
