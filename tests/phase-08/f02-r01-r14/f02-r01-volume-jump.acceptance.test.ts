/**
 * Phase 08 F02 — R01 `volume_jump` acceptance (REQ-F02-1, REQ-F02-3; AC-F02-3, AC-F02-4).
 *
 * Fire condition: the last completed 7-day running distance is more than 1.10 × the
 * average of the previous four non-recovery plan weeks → `warn` advice + `reduce_volume`
 * draft (pct 10 default). No 4-week history → no trigger; recovery weeks are ignored;
 * exactly 110 % → no trigger.
 *
 * Fixture arithmetic: four non-recovery plan weeks at 40 km each (threshold 1.10 × 40 =
 * 44 km). Activities sit on 12-02…12-06 so they fall inside every reading of the "last
 * 7 days" window ending at `NOW` (2026-12-07) and the last completed Mon–Sun week.
 */
import type { PlanWeek } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import { R01 } from '../../../packages/coach-engine/src/rules/r01-volume-jump';
import { assertAdvice, assertSilent, draftOfType } from './f02-assertions';
import {
  makeContext,
  plan,
  planWeek,
  planned,
  profileWith,
  run,
  snapshotJson,
} from './f02-fixtures';

/** One plan week with a single quality session (R01 only reads the week volumes). */
function volumeWeek(
  weekNo: number,
  startDate: string,
  plannedKm: number,
  isRecovery = false,
): PlanWeek {
  return planWeek(
    weekNo,
    startDate,
    plannedKm,
    [
      planned(weekNo * 10 + 1, {
        weekNo,
        date: startDate,
        slot: 'quality',
        kind: 'quality',
        plannedDistanceM: 8000,
        targets: [{ label: 'threshold', paceSecPerKm: 300 }],
      }),
    ],
    { phase: 'build', isRecovery },
  );
}

/** Four non-recovery weeks at `plannedKm` each (11-02, 11-09, 11-16, 11-23). */
function fourBaseWeeks(plannedKm = 40): PlanWeek[] {
  return [
    volumeWeek(1, '2026-11-02', plannedKm),
    volumeWeek(2, '2026-11-09', plannedKm),
    volumeWeek(3, '2026-11-16', plannedKm),
    volumeWeek(4, '2026-11-23', plannedKm),
  ];
}

describe('R01 volume_jump', () => {
  it('triggers: 50 km in the last 7 days against a 40 km four-week average → warn + reduce_volume 10%', () => {
    const context = makeContext({
      plan: plan([
        ...fourBaseWeeks(),
        volumeWeek(5, '2026-11-30', 50),
        volumeWeek(6, '2026-12-07', 40),
      ]),
      activities: [
        run(71, '2026-12-02', 20000, 360),
        run(72, '2026-12-04', 15000, 360),
        run(73, '2026-12-06', 15000, 360),
      ],
    });
    const before = snapshotJson(context);

    const first = R01.evaluate(context, null);
    const second = R01.evaluate(context, null);

    expect(second).toEqual(first);
    expect(snapshotJson(context)).toBe(before);

    assertAdvice(R01, first, { severity: 'warn' });
    const draft = draftOfType(first, 'reduce_volume');
    expect(draft.params.pct).toBe(10);
  });

  it('stays silent: 40 km in the last 7 days equals the four-week average (threshold 44 km)', () => {
    const context = makeContext({
      plan: plan([
        ...fourBaseWeeks(),
        volumeWeek(5, '2026-11-30', 40),
        volumeWeek(6, '2026-12-07', 40),
      ]),
      activities: [run(71, '2026-12-02', 20000, 360), run(72, '2026-12-04', 20000, 360)],
    });

    assertSilent(R01, R01.evaluate(context, null));
  });

  it('edge: exactly 110% (44 km) is silent, a 5 km recovery week is ignored, and a missing 4-week history is silent', () => {
    // (a) Exactly 110% of 40 km = 44 km → not "more than" → no trigger.
    const boundary = makeContext({
      plan: plan([
        ...fourBaseWeeks(),
        volumeWeek(5, '2026-11-30', 40),
        volumeWeek(6, '2026-12-07', 40),
      ]),
      activities: [run(71, '2026-12-02', 22000, 360), run(72, '2026-12-04', 22000, 360)],
    });
    assertSilent(R01, R01.evaluate(boundary, null));

    // (b) 11-30 is a recovery week (5 km). Ignored → average 40 km → 38 km is below 44.
    //     If the recovery week were counted, the average would drop to 31.25 km and 38 km
    //     would wrongly trigger.
    const recovery = makeContext({
      plan: plan([
        ...fourBaseWeeks(),
        volumeWeek(5, '2026-11-30', 5, true),
        volumeWeek(6, '2026-12-07', 40),
      ]),
      activities: [run(71, '2026-12-02', 20000, 360), run(72, '2026-12-04', 18000, 360)],
    });
    assertSilent(R01, R01.evaluate(recovery, null));

    // (c) Only two non-recovery plan weeks exist → no 4-week history → no trigger, even
    //     with 50 km of running and a profile average that would also stay below 110 km.
    const noHistory = makeContext({
      profile: profileWith({ avgWeeklyKm4w: 100 }),
      plan: plan([volumeWeek(1, '2026-11-23', 40), volumeWeek(2, '2026-11-30', 40)]),
      activities: [run(71, '2026-12-02', 25000, 360), run(72, '2026-12-04', 25000, 360)],
    });
    assertSilent(R01, R01.evaluate(noHistory, null));
  });
});
