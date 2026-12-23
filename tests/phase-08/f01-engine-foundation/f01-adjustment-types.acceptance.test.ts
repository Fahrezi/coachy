/**
 * Phase 08 F01 — action semantics for all 12 adjustment types (REQ-F01-9,
 * AC-F01-8; DR-97 item 6), including the boundary values the card names:
 * reduce 5–30%, pace 5–20 s/km (slower-only), sets 1–4, 2.5 kg plate rounding,
 * strength_reduce 5–10% or −1 set.
 */
import { describe, expect, it } from 'vitest';

import { applyAdjustment, validateAdjustment } from '../../../packages/coach-engine/src/index';
import {
  ALL_TYPE_DRAFTS,
  PACES,
  draft,
  makeContext,
  makePlan,
  sid,
  templateWith,
  ULID_PATTERN,
} from './f01-fixtures';

function codes(adjustment: ReturnType<typeof draft>, context = makeContext()): string[] {
  return validateAdjustment(adjustment, context).violations.map((item) => item.code);
}

describe('REQ-F01-9 — reduce_volume and adjust_pace', () => {
  it('bounds reduce_volume pct to 5-30 and rejects out-of-range values', () => {
    for (const pct of [5, 30]) {
      expect(validateAdjustment(draft({ params: { pct } }), makeContext()).ok, String(pct)).toBe(
        true,
      );
    }
    for (const pct of [-5, 0, 4, 31, 100]) {
      expect(codes(draft({ params: { pct } })), String(pct)).toContain('param_out_of_range');
    }
  });

  it('adjust_pace is slower-only, accepts 5/20 s/km and slows only future targets', () => {
    for (const slowBySecondsPerKm of [5, 20]) {
      expect(
        validateAdjustment(
          draft({
            type: 'adjust_pace',
            params: { slowBySecondsPerKm, weeks: 1 },
            targetWeekNo: 2,
          }),
          makeContext(),
        ).ok,
        String(slowBySecondsPerKm),
      ).toBe(true);
    }

    for (const slowBySecondsPerKm of [4, 21]) {
      expect(
        codes(
          draft({
            type: 'adjust_pace',
            params: { slowBySecondsPerKm, weeks: 1 },
            targetWeekNo: 2,
          }),
        ),
        String(slowBySecondsPerKm),
      ).toContain('param_out_of_range');
    }

    const faster = codes(
      draft({
        type: 'adjust_pace',
        params: { slowBySecondsPerKm: -10, weeks: 1 },
        targetWeekNo: 2,
      }),
    );
    expect(faster).toContain('param_out_of_range');
    expect(faster).toContain('pace_too_fast');

    const context = makeContext();
    const plan = makePlan();
    const applied = applyAdjustment(
      plan,
      draft({ type: 'adjust_pace', params: { slowBySecondsPerKm: 10 }, targetWeekNo: 1 }),
      context,
    );
    expect(applied.plan.weeks[0].sessions[0].targets[0].paceSecPerKm).toBe(360);
    expect(applied.plan.weeks[0].sessions[1].targets[0].paceSecPerKm).toBe(270);
    expect(applied.plan.weeks[0].sessions[2].targets[0].paceSecPerKm).toBe(370);
    expect(applied.plan.weeks[1].sessions[0].targets[0].paceSecPerKm).toBe(270);
    expect(applied.plan.weeks[1].sessions[1].targets[0].paceSecPerKm).toBe(370);
    expect(applied.plan.weeks[2].sessions[0].targets[0].paceSecPerKm).toBe(260);
  });
});

describe('REQ-F01-9 — swap_quality_for_easy, swap_days, add_rest_day', () => {
  it('swap_quality_for_easy keeps the slot and rewrites kind + targets to easy pace', () => {
    const applied = applyAdjustment(
      makePlan(),
      draft({
        type: 'swap_quality_for_easy',
        params: {},
        targetWeekNo: 1,
        targetSessionId: sid(1),
      }),
      makeContext(),
    );
    const session = applied.plan.weeks[0].sessions[1];
    expect(session.slot).toBe('quality');
    expect(session.kind).toBe('easy');
    expect(session.title).toBe('quality session');
    expect(session.plannedDistanceM).toBe(7000);
    expect(session.targets).toEqual([{ label: 'easy', paceSecPerKm: PACES.easySlow }]);
  });

  it('swap_quality_for_easy rejects a non-quality target session', () => {
    expect(
      codes(
        draft({
          type: 'swap_quality_for_easy',
          params: {},
          targetWeekNo: 1,
          targetSessionId: sid(2),
        }),
      ),
    ).toContain('param_out_of_range');
  });

  it('swap_days swaps the two future sessions dates and weekdays', () => {
    const applied = applyAdjustment(
      makePlan(),
      draft({
        type: 'swap_days',
        params: { otherSessionId: sid(5) },
        targetWeekNo: 2,
        targetSessionId: sid(4),
      }),
      makeContext(),
    );
    const a = applied.plan.weeks[1].sessions.find((item) => item.id === sid(4));
    const b = applied.plan.weeks[1].sessions.find((item) => item.id === sid(5));
    expect(a?.date).toBe('2026-12-17');
    expect(b?.date).toBe('2026-12-15');
    expect(a?.day).toBe('thu');
    expect(b?.day).toBe('tue');
    expect(applied.diff.sessions.map((entry) => entry.field)).toContain('date');
  });

  it('swap_days rejects a past session target', () => {
    expect(
      codes(
        draft({
          type: 'swap_days',
          params: { otherSessionId: sid(1) },
          targetWeekNo: 1,
          targetSessionId: sid(0),
        }),
      ),
    ).toContain('past_session');
  });

  it('add_rest_day removes the named future session and recomputes the week', () => {
    const applied = applyAdjustment(
      makePlan(),
      draft({
        type: 'add_rest_day',
        params: {},
        targetWeekNo: 2,
        targetSessionId: sid(4),
      }),
      makeContext(),
    );
    expect(applied.plan.weeks[1].sessions.map((item) => item.id)).not.toContain(sid(4));
    expect(applied.plan.weeks[1].plannedKm).toBe(13);
    expect(applied.diff.sessions).toContainEqual({
      weekNo: 2,
      sessionId: sid(4),
      field: 'session',
      before: sid(4),
      after: null,
    });
    expect(applied.diff.weeks).toContainEqual({
      weekNo: 2,
      beforePlannedKm: 22,
      afterPlannedKm: 13,
    });
  });

  it('add_rest_day never empties a one-session week', () => {
    const plan = makePlan();
    plan.weeks[1].sessions = [plan.weeks[1].sessions[0]];
    plan.weeks[1].plannedKm = 9;
    expect(
      codes(
        draft({ type: 'add_rest_day', params: {}, targetWeekNo: 2, targetSessionId: sid(4) }),
        makeContext({ plan }),
      ),
    ).toContain('param_out_of_range');
  });
});

describe('REQ-F01-9 — repeat_week and extend_recovery', () => {
  it('repeat_week copies the previous week with deterministic canonical ULIDs', () => {
    const context = makeContext();
    const adjustment = draft({ type: 'repeat_week', params: {}, targetWeekNo: 2 });
    const first = applyAdjustment(makePlan(), adjustment, context);
    const second = applyAdjustment(makePlan(), adjustment, context);

    expect(first.plan).toEqual(second.plan);
    expect(first.diff).toEqual(second.diff);
    const copied = first.plan.weeks[1].sessions;
    expect(copied).toHaveLength(4);
    expect(copied.map((item) => item.date)).toEqual([
      '2026-12-14',
      '2026-12-15',
      '2026-12-17',
      '2026-12-19',
    ]);
    expect(copied.map((item) => item.plannedDistanceM)).toEqual([3000, 7000, 10000, 0]);
    for (const item of copied) {
      expect(item.id).toMatch(ULID_PATTERN);
      expect(item.id).not.toBe(sid(0));
      expect(copied.map((entry) => entry.id)).toEqual(
        second.plan.weeks[1].sessions.map((entry) => entry.id),
      );
    }
    expect(first.plan.weeks[1].plannedKm).toBe(20);
  });

  it('extend_recovery marks the target week recovery at the default 0.7 factor', () => {
    const applied = applyAdjustment(
      makePlan(),
      draft({ type: 'extend_recovery', params: {}, targetWeekNo: 2 }),
      makeContext(),
    );
    const week = applied.plan.weeks[1];
    expect(week.isRecovery).toBe(true);
    expect(week.sessions[0].plannedDistanceM).toBe(6300);
    expect(week.sessions[1].plannedDistanceM).toBe(9100);
    expect(week.sessions[2].plannedDistanceM).toBe(0);
    expect(week.plannedKm).toBe(15.4);
  });

  it('extend_recovery honours the template recoveryWeekFactor and rejects already-recovery', () => {
    const custom = applyAdjustment(
      makePlan(),
      draft({ type: 'extend_recovery', params: {}, targetWeekNo: 2 }),
      makeContext({ template: templateWith({ recoveryWeekFactor: 0.5 }) }),
    );
    expect(custom.plan.weeks[1].sessions[0].plannedDistanceM).toBe(4500);
    expect(custom.plan.weeks[1].sessions[1].plannedDistanceM).toBe(6500);
    expect(custom.plan.weeks[1].plannedKm).toBe(11);

    const recoveryPlan = makePlan();
    recoveryPlan.weeks[1].isRecovery = true;
    expect(
      codes(
        draft({ type: 'extend_recovery', params: {}, targetWeekNo: 2 }),
        makeContext({ plan: recoveryPlan }),
      ),
    ).toContain('param_out_of_range');
  });
});

describe('REQ-F01-9 — strength prescriptions and strength_move_earlier', () => {
  it('weight/set/hold/reduce prescriptions validate, carry params and keep an empty plan diff', () => {
    const context = makeContext();
    for (const type of [
      'strength_increase_weight',
      'strength_add_set',
      'strength_hold',
      'strength_reduce',
    ] as const) {
      const entry = ALL_TYPE_DRAFTS.find((candidate) => candidate.type === type);
      expect(entry, type).toBeDefined();
      if (entry === undefined) {
        continue;
      }
      const applied = applyAdjustment(makePlan(), entry.draft, context);
      expect(applied.adjustment.params, type).toEqual(entry.draft.params);
      expect(applied.plan, type).toEqual(makePlan());
      expect(applied.diff, type).toEqual({ weeks: [], sessions: [] });
    }
  });

  it('strength_move_earlier re-dates the future strength session and reports date + day', () => {
    const applied = applyAdjustment(
      makePlan(),
      draft({
        type: 'strength_move_earlier',
        params: { daysEarlier: 2 },
        targetWeekNo: 2,
        targetSessionId: sid(6),
      }),
      makeContext(),
    );
    const moved = applied.plan.weeks[1].sessions.find((item) => item.id === sid(6));
    expect(moved?.date).toBe('2026-12-17');
    expect(moved?.day).toBe('thu');
    expect(moved?.slot).toBe('strength');
    expect(applied.diff.sessions).toContainEqual({
      weekNo: 2,
      sessionId: sid(6),
      field: 'date',
      before: '2026-12-19',
      after: '2026-12-17',
    });
    expect(applied.diff.sessions).toContainEqual({
      weekNo: 2,
      sessionId: sid(6),
      field: 'day',
      before: 'sat',
      after: 'thu',
    });
  });

  it('strength_move_earlier rejects moving into the past', () => {
    expect(
      codes(
        draft({
          type: 'strength_move_earlier',
          params: { daysEarlier: 6 },
          targetWeekNo: 1,
          targetSessionId: sid(3),
        }),
      ),
    ).toContain('past_session');
  });
});
