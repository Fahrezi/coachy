/**
 * Phase 08 F02 — R13 `back_to_back` acceptance (REQ-F02-1, REQ-F02-10; AC-F02-3,
 * AC-F02-4).
 *
 * Fire condition: a Saturday quality run slower than its 300 s/km target by *more than*
 * 10 s/km before a Sunday long session → `warn` about Sunday fatigue.
 *
 * `now` is Saturday 2026-12-05T20:00:00Z (after the Saturday run, the evening before the
 * Sunday long session): the quality session is 2026-12-05 10 km at a 300 s/km target and
 * the Sunday long session is 2026-12-06. 3 110 s over 10 km = 311 s/km (11 s/km slow →
 * trigger); 3 100 s = 310 s/km (exactly 10 s/km slow → silent).
 */
import type { PlanWeek } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import type { EvaluateContext } from '../../../packages/coach-engine/src/index';
import { R13 } from '../../../packages/coach-engine/src/rules/r13-back-to-back';
import { assertAdvice, assertSilent } from './f02-assertions';
import { fid, makeContext, NOW_SATURDAY, plan, planWeek, planned, run } from './f02-fixtures';

const SATURDAY_QUALITY_ID = fid(11);

function backToBackContext(options: {
  readonly paceSecPerKm: number;
  readonly withSundayLong?: boolean;
}): EvaluateContext {
  const sessions = [
    planned(11, {
      weekNo: 1,
      date: '2026-12-05',
      day: 'sat',
      slot: 'quality',
      kind: 'quality',
      plannedDistanceM: 10000,
      targets: [{ label: 'threshold', paceSecPerKm: 300 }],
    }),
  ];

  if (options.withSundayLong !== false) {
    sessions.push(
      planned(12, {
        weekNo: 1,
        date: '2026-12-06',
        day: 'sun',
        slot: 'long',
        kind: 'long',
        plannedDistanceM: 18000,
        targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
      }),
    );
  }

  const weeks: PlanWeek[] = [planWeek(1, '2026-11-30', 30, sessions, { phase: 'build' })];

  return makeContext({
    now: NOW_SATURDAY,
    plan: plan(weeks),
    activities: [
      run(71, '2026-12-05', 10000, options.paceSecPerKm, {
        plannedSessionId: SATURDAY_QUALITY_ID,
        avgHr: 166,
        maxHr: 178,
        rpe: 8,
      }),
    ],
  });
}

describe('R13 back_to_back', () => {
  it('triggers: a Saturday quality run 11 s/km slow before a Sunday long session → warn', () => {
    const context = backToBackContext({ paceSecPerKm: 311 });

    const result = R13.evaluate(context, null);

    assertAdvice(R13, result, { severity: 'warn' });
    expect(result.adjustments).toEqual([]);
  });

  it('stays silent: the Saturday quality run hits its 300 s/km target', () => {
    const context = backToBackContext({ paceSecPerKm: 300 });

    assertSilent(R13, R13.evaluate(context, null));
  });

  it('edge: exactly 10 s/km slow is silent, and a slow Saturday without a Sunday long session is silent', () => {
    // (a) 310 s/km = exactly 10 s/km slower → not "more than 10" → no trigger.
    const boundary = backToBackContext({ paceSecPerKm: 310 });
    assertSilent(R13, R13.evaluate(boundary, null));

    // (b) 11 s/km slow, but no Sunday long session follows → no back-to-back conflict.
    const noSundayLong = backToBackContext({ paceSecPerKm: 311, withSundayLong: false });
    assertSilent(R13, R13.evaluate(noSundayLong, null));
  });
});
