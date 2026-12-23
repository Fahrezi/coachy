/**
 * Phase 08 F02 — R05 `quality_too_slow` acceptance (REQ-F02-1, REQ-F02-6; AC-F02-3,
 * AC-F02-4; DR-97 item 8).
 *
 * Fire condition: a quality activity whose moving pace is more than 15 s/km slower than the
 * matched quality session's fastest non-null target on two consecutive quality runs →
 * `adjust_pace` draft `{ slowBySecondsPerKm: 10, weeks: 2 }` (slower only).
 *
 * Fixture arithmetic: both quality sessions carry a 300 s/km target. 10 000 m in 3 160 s is
 * exactly 316 s/km = 16 s/km slower (trigger); 3 150 s is exactly 15 s/km slower (edge, no
 * trigger because the rule needs *more than* 15).
 */
import type { Plan } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import { R05 } from '../../../packages/coach-engine/src/rules/r05-quality-too-slow';
import { assertDraftsOnly, assertSilent, draftOfType } from './f02-assertions';
import { fid, makeContext, plan, planWeek, planned, run } from './f02-fixtures';

const FIRST_QUALITY_ID = fid(1);
const SECOND_QUALITY_ID = fid(2);

const THRESHOLD_TARGET = [{ label: 'threshold', paceSecPerKm: 300 }];

/** Two consecutive planned quality sessions with a 300 s/km target (11-24 and 12-01). */
function planWithQualitySessions(): Plan {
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
          plannedDistanceM: 10000,
          targets: THRESHOLD_TARGET,
        }),
        planned(3, {
          weekNo: 1,
          date: '2026-11-29',
          slot: 'long',
          kind: 'long',
          plannedDistanceM: 16000,
          targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
        }),
      ],
      { phase: 'build' },
    ),
    planWeek(2, '2026-11-30', 40, [
      planned(2, {
        weekNo: 2,
        date: '2026-12-01',
        slot: 'quality',
        kind: 'quality',
        plannedDistanceM: 10000,
        targets: THRESHOLD_TARGET,
      }),
      planned(4, {
        weekNo: 2,
        date: '2026-12-06',
        slot: 'long',
        kind: 'long',
        plannedDistanceM: 18000,
        targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
      }),
    ]),
  ]);
}

/** A 10 km quality activity at `paceSecPerKm`, matched to its quality session. */
function qualityActivity(
  index: number,
  localDate: string,
  paceSecPerKm: number,
  sessionId: string,
) {
  return run(index, localDate, 10000, paceSecPerKm, {
    plannedSessionId: sessionId,
    avgHr: 160,
    maxHr: 174,
    rpe: 8,
  });
}

describe('R05 quality_too_slow', () => {
  it('triggers: two consecutive quality runs 16 s/km slow → adjust_pace { 10 s/km, 2 weeks }', () => {
    const context = makeContext({
      plan: planWithQualitySessions(),
      activities: [
        qualityActivity(71, '2026-11-24', 316, FIRST_QUALITY_ID),
        qualityActivity(72, '2026-12-01', 316, SECOND_QUALITY_ID),
      ],
    });

    const result = R05.evaluate(context, null);

    assertDraftsOnly(R05, result);
    const draft = draftOfType(result, 'adjust_pace');
    expect(draft.params.slowBySecondsPerKm).toBe(10);
    expect(draft.params.weeks).toBe(2);
  });

  it('stays silent: both quality runs hit the 300 s/km target', () => {
    const context = makeContext({
      plan: planWithQualitySessions(),
      activities: [
        qualityActivity(71, '2026-11-24', 300, FIRST_QUALITY_ID),
        qualityActivity(72, '2026-12-01', 300, SECOND_QUALITY_ID),
      ],
    });

    assertSilent(R05, R05.evaluate(context, null));
  });

  it('edge: exactly 15 s/km slow is silent, and a single slow quality run is not two consecutive', () => {
    // (a) 315 s/km = exactly 15 s/km slower → not "more than 15" → no trigger.
    const boundary = makeContext({
      plan: planWithQualitySessions(),
      activities: [
        qualityActivity(71, '2026-11-24', 315, FIRST_QUALITY_ID),
        qualityActivity(72, '2026-12-01', 315, SECOND_QUALITY_ID),
      ],
    });
    assertSilent(R05, R05.evaluate(boundary, null));

    // (b) Only the earlier quality run is slow; the most recent one hit the target.
    const singleSlow = makeContext({
      plan: planWithQualitySessions(),
      activities: [
        qualityActivity(71, '2026-11-24', 316, FIRST_QUALITY_ID),
        qualityActivity(72, '2026-12-01', 300, SECOND_QUALITY_ID),
      ],
    });
    assertSilent(R05, R05.evaluate(singleSlow, null));
  });
});
