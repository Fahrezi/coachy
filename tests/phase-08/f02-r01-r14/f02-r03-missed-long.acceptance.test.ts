/**
 * Phase 08 F02 — R03 `missed_long` acceptance (REQ-F02-1, REQ-F02-4; AC-F02-3, AC-F02-4).
 *
 * Fire condition: a planned long session inside the last 7 days with no matching activity
 * → advice + `repeat_week` draft carrying the previous long-run distance in
 * `params: { scope: 'long', distanceKm }`.
 *
 * The previous long run is 12 km (2026-11-22, planned 12 km and completed as 12 km, so both
 * the planned distance and the completed activity agree). The missed long session is
 * 2026-12-06 and carries a *different* planned distance (14 km), so a draft that reports 14
 * would be reporting the missed session rather than the previous long run.
 */
import type { Plan } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import { R03 } from '../../../packages/coach-engine/src/rules/r03-missed-long';
import { assertAdvice, assertSilent, draftOfType } from './f02-assertions';
import { fid, makeContext, plan, planWeek, planned, run } from './f02-fixtures';

const PREVIOUS_LONG_ID = fid(1);
const MISSED_LONG_ID = fid(3);

const EASY_SLOW = [{ label: 'easy_slow', paceSecPerKm: 360 }];
const THRESHOLD = [{ label: 'threshold', paceSecPerKm: 300 }];

/** Plan with a completed 12 km long run (11-22) and a missed long session (12-06). */
function planWithMissedLong(): Plan {
  return plan([
    planWeek(
      1,
      '2026-11-16',
      30,
      [
        planned(1, {
          weekNo: 1,
          date: '2026-11-22',
          slot: 'long',
          kind: 'long',
          plannedDistanceM: 12000,
          targets: EASY_SLOW,
        }),
      ],
      { phase: 'base' },
    ),
    planWeek(2, '2026-11-23', 36, [
      planned(2, {
        weekNo: 2,
        date: '2026-11-24',
        slot: 'quality',
        kind: 'quality',
        plannedDistanceM: 8000,
        targets: THRESHOLD,
      }),
    ]),
    planWeek(3, '2026-11-30', 40, [
      planned(4, {
        weekNo: 3,
        date: '2026-12-03',
        slot: 'quality',
        kind: 'quality',
        plannedDistanceM: 9000,
        targets: THRESHOLD,
      }),
      planned(3, {
        weekNo: 3,
        date: '2026-12-06',
        slot: 'long',
        kind: 'long',
        plannedDistanceM: 14000,
        targets: EASY_SLOW,
      }),
    ]),
    planWeek(4, '2026-12-07', 42, [
      planned(5, {
        weekNo: 4,
        date: '2026-12-08',
        slot: 'quality',
        kind: 'quality',
        plannedDistanceM: 9000,
        targets: THRESHOLD,
      }),
      planned(6, {
        weekNo: 4,
        date: '2026-12-13',
        slot: 'long',
        kind: 'long',
        plannedDistanceM: 16000,
        targets: EASY_SLOW,
      }),
    ]),
  ]);
}

const COMPLETED_PREVIOUS_LONG = run(71, '2026-11-22', 12000, 360, {
  plannedSessionId: PREVIOUS_LONG_ID,
});

describe('R03 missed_long', () => {
  it('triggers: a missed long session in the last 7 days → advice + repeat_week carrying the previous 12 km', () => {
    const context = makeContext({
      plan: planWithMissedLong(),
      activities: [COMPLETED_PREVIOUS_LONG],
    });

    const result = R03.evaluate(context, null);

    assertAdvice(R03, result);
    const draft = draftOfType(result, 'repeat_week');
    expect(draft.params).toMatchObject({ scope: 'long' });
    expect(draft.params.distanceKm).toBe(12);
  });

  it('stays silent: the 2026-12-06 long session has its matching activity', () => {
    const context = makeContext({
      plan: planWithMissedLong(),
      activities: [
        COMPLETED_PREVIOUS_LONG,
        run(72, '2026-12-06', 14000, 360, { plannedSessionId: MISSED_LONG_ID }),
      ],
    });

    assertSilent(R03, R03.evaluate(context, null));
  });

  it('edge: a long session 8 days old or still in the future is never reported as missed', () => {
    // (a) The only uncompleted long session is 2026-11-29 — 8 days before `NOW`.
    const oldMissed = makeContext({
      plan: plan([
        planWeek(
          1,
          '2026-11-16',
          30,
          [
            planned(1, {
              weekNo: 1,
              date: '2026-11-22',
              slot: 'long',
              kind: 'long',
              plannedDistanceM: 12000,
              targets: EASY_SLOW,
            }),
          ],
          { phase: 'base' },
        ),
        planWeek(2, '2026-11-23', 36, [
          planned(3, {
            weekNo: 2,
            date: '2026-11-29',
            slot: 'long',
            kind: 'long',
            plannedDistanceM: 14000,
            targets: EASY_SLOW,
          }),
        ]),
        planWeek(3, '2026-11-30', 36, [
          planned(4, {
            weekNo: 3,
            date: '2026-12-01',
            slot: 'quality',
            kind: 'quality',
            plannedDistanceM: 9000,
            targets: THRESHOLD,
          }),
        ]),
        planWeek(4, '2026-12-07', 42, [
          planned(6, {
            weekNo: 4,
            date: '2026-12-13',
            slot: 'long',
            kind: 'long',
            plannedDistanceM: 16000,
            targets: EASY_SLOW,
          }),
        ]),
      ]),
      activities: [COMPLETED_PREVIOUS_LONG],
    });
    assertSilent(R03, R03.evaluate(oldMissed, null));

    // (b) The long session is still ahead (2026-12-13) — nothing has been missed yet.
    const futureLong = makeContext({
      plan: plan([
        planWeek(1, '2026-11-30', 36, [
          planned(4, {
            weekNo: 1,
            date: '2026-12-01',
            slot: 'quality',
            kind: 'quality',
            plannedDistanceM: 9000,
            targets: THRESHOLD,
          }),
        ]),
        planWeek(2, '2026-12-07', 42, [
          planned(5, {
            weekNo: 2,
            date: '2026-12-08',
            slot: 'quality',
            kind: 'quality',
            plannedDistanceM: 9000,
            targets: THRESHOLD,
          }),
          planned(6, {
            weekNo: 2,
            date: '2026-12-13',
            slot: 'long',
            kind: 'long',
            plannedDistanceM: 16000,
            targets: EASY_SLOW,
          }),
        ]),
      ]),
    });
    assertSilent(R03, R03.evaluate(futureLong, null));
  });
});
