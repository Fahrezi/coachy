/**
 * Phase 08 F02 — R02 `missed_quality` acceptance (REQ-F02-1, REQ-F02-4; AC-F02-3, AC-F02-4).
 *
 * Fire condition: a planned quality session inside the last 7 days with no matching
 * activity and no review marking it skipped → advice + `repeat_week` draft targeting a
 * future week (never a past week, never the missed session's own week).
 *
 * The missed session sits on 2026-12-03 (Thursday of week 2, which starts 2026-11-30).
 * Future weeks 3 (2026-12-07) and 4 (2026-12-14) exist so the repeat target is a real,
 * still-future week.
 */
import type { Plan } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import { R02 } from '../../../packages/coach-engine/src/rules/r02-missed-quality';
import { assertAdvice, assertSilent, draftOfType } from './f02-assertions';
import { fid, makeContext, plan, planWeek, planned, run, runReview } from './f02-fixtures';

/** The missed quality session under test. */
const MISSED_SESSION_ID = fid(2);

/** A four-week plan with one planned quality session in the last 7 days (2026-12-03). */
function planWithMissedQuality(): Plan {
  return plan([
    planWeek(
      1,
      '2026-11-23',
      40,
      [
        planned(1, {
          weekNo: 1,
          date: '2026-11-24',
          slot: 'quality',
          kind: 'quality',
          plannedDistanceM: 8000,
          targets: [{ label: 'threshold', paceSecPerKm: 300 }],
        }),
      ],
      { phase: 'base' },
    ),
    planWeek(2, '2026-11-30', 40, [
      planned(2, {
        weekNo: 2,
        date: '2026-12-03',
        slot: 'quality',
        kind: 'quality',
        plannedDistanceM: 8000,
        targets: [{ label: 'threshold', paceSecPerKm: 300 }],
      }),
      planned(4, { weekNo: 2, date: '2026-12-04', slot: 'strength', kind: 'strength' }),
      planned(3, {
        weekNo: 2,
        date: '2026-12-06',
        slot: 'long',
        kind: 'long',
        plannedDistanceM: 16000,
        targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
      }),
    ]),
    planWeek(3, '2026-12-07', 40, [
      planned(5, {
        weekNo: 3,
        date: '2026-12-08',
        slot: 'quality',
        kind: 'quality',
        plannedDistanceM: 9000,
        targets: [{ label: 'threshold', paceSecPerKm: 300 }],
      }),
      planned(6, {
        weekNo: 3,
        date: '2026-12-13',
        slot: 'long',
        kind: 'long',
        plannedDistanceM: 18000,
        targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
      }),
    ]),
    planWeek(4, '2026-12-14', 44, [
      planned(7, {
        weekNo: 4,
        date: '2026-12-15',
        slot: 'quality',
        kind: 'quality',
        plannedDistanceM: 9500,
        targets: [{ label: 'threshold', paceSecPerKm: 300 }],
      }),
      planned(8, {
        weekNo: 4,
        date: '2026-12-20',
        slot: 'long',
        kind: 'long',
        plannedDistanceM: 20000,
        targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
      }),
    ]),
  ]);
}

describe('R02 missed_quality', () => {
  it('triggers: a missed quality session in the last 7 days → advice + repeat_week on a future week', () => {
    const context = makeContext({ plan: planWithMissedQuality() });

    const result = R02.evaluate(context, null);

    assertAdvice(R02, result);
    const draft = draftOfType(result, 'repeat_week');
    expect(Number.isInteger(draft.targetWeekNo)).toBe(true);
    expect(draft.targetWeekNo as number).toBeGreaterThan(2);

    const targetWeek = context.plan.weeks.find((week) => week.weekNo === draft.targetWeekNo);
    expect(targetWeek).toBeDefined();
    expect((targetWeek?.startDate ?? '') > '2026-12-03').toBe(true);
  });

  it('stays silent: a completed quality session with its matching activity', () => {
    const context = makeContext({
      plan: planWithMissedQuality(),
      activities: [
        run(71, '2026-12-03', 8000, 300, {
          plannedSessionId: MISSED_SESSION_ID,
          avgHr: 158,
          maxHr: 172,
          rpe: 8,
        }),
      ],
    });

    assertSilent(R02, R02.evaluate(context, null));
  });

  it('edge: a quality session older than 7 days or reviewed as skipped does not trigger', () => {
    // (a) The only quality session is 2026-11-24 — 13 days before `NOW` — so nothing is missed.
    const oldQuality = makeContext({
      plan: plan([
        planWeek(
          1,
          '2026-11-23',
          40,
          [
            planned(1, {
              weekNo: 1,
              date: '2026-11-24',
              slot: 'quality',
              kind: 'quality',
              plannedDistanceM: 8000,
              targets: [{ label: 'threshold', paceSecPerKm: 300 }],
            }),
          ],
          { phase: 'base' },
        ),
        planWeek(2, '2026-11-30', 40, [
          planned(3, {
            weekNo: 2,
            date: '2026-12-06',
            slot: 'long',
            kind: 'long',
            plannedDistanceM: 16000,
            targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
          }),
        ]),
        planWeek(3, '2026-12-07', 40, [
          planned(6, {
            weekNo: 3,
            date: '2026-12-13',
            slot: 'long',
            kind: 'long',
            plannedDistanceM: 18000,
            targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
          }),
        ]),
      ]),
    });
    assertSilent(R02, R02.evaluate(oldQuality, null));

    // (b) The 2026-12-03 quality session was reviewed as skipped → not a missed session.
    const skippedReview = makeContext({
      plan: planWithMissedQuality(),
      runReviews: [
        runReview(81, {
          sessionDate: '2026-12-03',
          plannedSessionId: MISSED_SESSION_ID,
          completion: 'skipped',
          completionReason: 'time',
          feltStrength: null,
          rpe: null,
        }),
      ],
    });
    assertSilent(R02, R02.evaluate(skippedReview, null));
  });
});
