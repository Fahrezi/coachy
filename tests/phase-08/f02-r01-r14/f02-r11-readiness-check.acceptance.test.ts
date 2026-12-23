/**
 * Phase 08 F02 — R11 `readiness_check` acceptance (REQ-F02-1, REQ-F02-9; AC-F02-4;
 * DR-97 item 8).
 *
 * Fire condition: a race/test result in the last 7 days — a matched planned session whose
 * kind matches `/race|test|time_trial/i` — recomputes VDOT from the result, predicts the
 * goal-distance time and labels the goal `on_track` / `borderline` / `off_track`
 * (`realistic → on_track`, `ambitious → borderline`, `unlikely → off_track`). Advice only:
 * no adjustment (re-baseline flow is Phase 9).
 *
 * Label fixtures against the default goal (42 195 m in 12 600 s → goal VDOT ≈ 44.554):
 * - `on_track`: 10 km in 2 400 s → VDOT 51.94, already above the goal VDOT → neededRate ≤ 0
 *   → `realistic` for any week count.
 * - `borderline`: 10 km in 2 831 s → VDOT 42.82, gain 1.73 → 0.16–0.29 VDOT/week for any
 *   plausible horizon (6–11 weeks) → `ambitious`.
 * - `off_track`: 10 km in 3 300 s → VDOT 35.77, gain 8.78 → ≥ 0.73 VDOT/week → `unlikely`.
 */
import type { Plan } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import {
  activity,
  fid,
  makeContext,
  matchedRunContext,
  plan,
  planWeek,
  planned,
} from './f02-fixtures';
import type { EvaluateContext } from '../../../packages/coach-engine/src/index';
import { R11 } from '../../../packages/coach-engine/src/rules/r11-readiness-check';
import { assertAdvice, assertSilent } from './f02-assertions';

const RACE_SESSION_ID = fid(11);

/** A 10 km result on 2026-12-05 matched to a planned session of `kind`. */
function resultContext(kind: string, movingTimeS: number): EvaluateContext {
  const planRecord: Plan = plan([
    planWeek(
      1,
      '2026-11-30',
      30,
      [
        planned(11, {
          weekNo: 1,
          date: '2026-12-05',
          slot: 'quality',
          kind,
          plannedDistanceM: 10000,
          targets: [{ label: 'current_race', paceSecPerKm: 250 }],
        }),
      ],
      { phase: 'build' },
    ),
    planWeek(2, '2026-12-07', 30, [
      planned(12, {
        weekNo: 2,
        date: '2026-12-08',
        slot: 'quality',
        kind: 'quality',
        plannedDistanceM: 9000,
        targets: [{ label: 'threshold', paceSecPerKm: 300 }],
      }),
    ]),
  ]);

  return makeContext({
    plan: planRecord,
    activities: [
      activity(71, '2026-12-05', 10000, movingTimeS, {
        plannedSessionId: RACE_SESSION_ID,
        avgHr: 168,
        maxHr: 180,
        rpe: 9,
      }),
    ],
  });
}

function messagesOf(result: ReturnType<typeof R11.evaluate>): string {
  return result.advice.map((item) => item.message).join(' | ');
}

describe('R11 readiness_check', () => {
  it('triggers: a race result in the last 7 days yields a labelled advice and no adjustment', () => {
    const context = resultContext('race', 2400);

    const result = R11.evaluate(context, null);

    const advice = assertAdvice(R11, result);
    expect(advice.length).toBeGreaterThanOrEqual(1);
    expect(messagesOf(result)).toMatch(/on[ _]track/i);
    expect(result.adjustments).toEqual([]);
  });

  it('stays silent: a matched non-race session in the last 7 days', () => {
    const context = matchedRunContext([
      { localDate: '2026-12-05', kind: 'easy', distanceM: 10000, paceSecPerKm: 240 },
    ]);

    assertSilent(R11, R11.evaluate(context, null));
  });

  it('edge: race, time_trial and test kinds map to on_track, borderline and off_track', () => {
    const cases: ReadonlyArray<{
      readonly kind: string;
      readonly movingTimeS: number;
      readonly label: RegExp;
      readonly name: string;
    }> = [
      { kind: 'race', movingTimeS: 2400, label: /on[ _]track/i, name: 'on_track' },
      { kind: 'time_trial', movingTimeS: 2831, label: /borderline/i, name: 'borderline' },
      { kind: 'test', movingTimeS: 3300, label: /off[ _]track/i, name: 'off_track' },
    ];

    for (const entry of cases) {
      const result = R11.evaluate(resultContext(entry.kind, entry.movingTimeS), null);
      assertAdvice(R11, result);
      expect(messagesOf(result), `${entry.kind} → ${entry.name}`).toMatch(entry.label);
      expect(result.adjustments, `${entry.kind} → ${entry.name}`).toEqual([]);
    }
  });
});
