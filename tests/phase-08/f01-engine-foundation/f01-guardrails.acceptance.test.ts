/**
 * Phase 08 F01 — guardrails acceptance (REQ-F01-7, AC-F01-6; DR-97 item 5).
 * Each guardrail is exercised with its stable violation code, including the
 * boundary values the card names (7 days, +10% + 0.11 km, 14-day horizon,
 * 2.5 kg plates, 10-day pre-race, readiness red exception).
 */
import { describe, expect, it } from 'vitest';

import type { Plan } from '@coach/shared';

import { validateAdjustment } from '../../../packages/coach-engine/src/index';
import {
  GOAL,
  PACES,
  draft,
  existingAdjustment,
  makeContext,
  makePlan,
  painReview,
  sid,
  templateWith,
} from './f01-fixtures';

function codes(adjustment: ReturnType<typeof draft>, context = makeContext()): string[] {
  return validateAdjustment(adjustment, context).violations.map((item) => item.code);
}

/** A plan whose target week 3 would copy `totalMeters` from recovery week 2. */
function volumeCapPlan(totalMeters: number): Plan {
  const plan = makePlan();
  plan.weeks[1].isRecovery = true;
  plan.weeks[1].sessions[0].date = '2026-12-12';
  plan.weeks[1].sessions[0].plannedDistanceM = 9000;
  plan.weeks[1].sessions[1].date = '2026-12-13';
  plan.weeks[1].sessions[1].plannedDistanceM = totalMeters - 9000;
  plan.weeks[1].sessions[2].date = '2026-12-14';
  plan.weeks[2].sessions[0].date = '2026-12-20';
  plan.weeks[2].sessions[1].date = '2026-12-21';
  plan.weeks[2].plannedKm = 24.2;
  return plan;
}

const STRENGTH_WEIGHT_INCREASE = draft({
  type: 'strength_increase_weight',
  params: { exerciseId: 'squat', weightKg: 50 },
  targetWeekNo: 2,
  targetSessionId: sid(6),
});

describe('guardrail — weekly_limit', () => {
  it('rejects a second adjustment inside the rolling 7-day window', () => {
    const recent = existingAdjustment('2026-12-04T08:00:00.000Z');
    expect(codes(draft(), makeContext({ existingAdjustments: [recent] }))).toContain(
      'weekly_limit',
    );
  });

  it('allows an adjustment exactly 7 days old and rejects one millisecond inside the window', () => {
    const exactlySeven = existingAdjustment('2026-11-30T08:00:00.000Z');
    expect(
      validateAdjustment(draft(), makeContext({ existingAdjustments: [exactlySeven] })).ok,
    ).toBe(true);

    const insideByOneMs = existingAdjustment('2026-11-30T08:00:00.001Z');
    expect(codes(draft(), makeContext({ existingAdjustments: [insideByOneMs] }))).toContain(
      'weekly_limit',
    );
  });

  it('skips the weekly limit when readiness is red', () => {
    const recent = existingAdjustment('2026-12-04T08:00:00.000Z');
    const result = validateAdjustment(
      draft(),
      makeContext({
        existingAdjustments: [recent],
        readiness: { status: 'red', reasons: [] },
      }),
    );
    expect(result.ok).toBe(true);
  });
});

describe('guardrail — volume_increase (+10% cap and 0.11 km floor)', () => {
  const repeat = draft({ type: 'repeat_week', params: {}, targetWeekNo: 3 });

  it('accepts the 0.11 km floor boundary and rejects the next 0.1 km', () => {
    // Previous non-recovery week 20 km -> cap 22.0 + 0.11 = 22.11 km.
    expect(validateAdjustment(repeat, makeContext({ plan: volumeCapPlan(22100) })).ok).toBe(true);
    expect(codes(repeat, makeContext({ plan: volumeCapPlan(22200) }))).toContain('volume_increase');
  });

  it('honours the template maxWeeklyIncreasePct instead of the 10% default', () => {
    const template = templateWith({ maxWeeklyIncreasePct: 5 });
    // 20 km * 1.05 + 0.11 = 21.11 km.
    expect(
      validateAdjustment(repeat, makeContext({ plan: volumeCapPlan(21100), template })).ok,
    ).toBe(true);
    expect(codes(repeat, makeContext({ plan: volumeCapPlan(21200), template }))).toContain(
      'volume_increase',
    );
  });
});

describe('guardrail — intensity_after_pain', () => {
  it('rejects strength increases while readiness is red or a pain alert is active', () => {
    expect(
      codes(STRENGTH_WEIGHT_INCREASE, makeContext({ readiness: { status: 'red', reasons: [] } })),
    ).toContain('intensity_after_pain');

    expect(
      codes(
        draft({
          type: 'strength_add_set',
          params: { exerciseId: 'squat', sets: 4 },
          targetWeekNo: 2,
          targetSessionId: sid(6),
        }),
        makeContext({ readiness: { status: 'red', reasons: [] } }),
      ),
    ).toContain('intensity_after_pain');

    expect(
      codes(STRENGTH_WEIGHT_INCREASE, makeContext({ runReviews: [painReview('2026-12-06')] })),
    ).toContain('intensity_after_pain');
  });

  it('ignores a pain review older than the 7-day window', () => {
    const result = validateAdjustment(
      STRENGTH_WEIGHT_INCREASE,
      makeContext({ runReviews: [painReview('2026-11-29')] }),
    );
    expect(result.ok).toBe(true);
  });

  it('rejects a faster pace while readiness is red', () => {
    const resultCodes = codes(
      draft({
        type: 'adjust_pace',
        params: { slowBySecondsPerKm: -10, weeks: 1 },
        targetWeekNo: 2,
      }),
      makeContext({ readiness: { status: 'red', reasons: [] } }),
    );
    expect(resultCodes).toContain('intensity_after_pain');
    expect(resultCodes).toContain('pace_too_fast');
  });
});

describe('guardrail — race_date_moved', () => {
  it('rejects any param naming the race date', () => {
    for (const key of ['raceDate', 'race_date', 'RACEDATE']) {
      expect(codes(draft({ params: { pct: 10, [key]: '2027-03-01' } }))).toContain(
        'race_date_moved',
      );
    }
  });
});

describe('guardrails — past_session and target_outside_window', () => {
  it('freezes a session on localDate(now) and allows the 14-day horizon boundary', () => {
    expect(
      codes(draft({ type: 'add_rest_day', params: {}, targetWeekNo: 1, targetSessionId: sid(0) })),
    ).toContain('past_session');

    // 2026-12-21 is exactly localDate(now) + 14 days.
    expect(
      validateAdjustment(
        draft({
          type: 'reduce_volume',
          params: { pct: 10 },
          targetWeekNo: null,
          targetSessionId: sid(7),
        }),
        makeContext(),
      ).ok,
    ).toBe(true);
  });

  it('rejects a session beyond the 14-day horizon and a whole week outside it', () => {
    expect(
      codes(draft({ type: 'add_rest_day', params: {}, targetWeekNo: 3, targetSessionId: sid(8) })),
    ).toContain('target_outside_window');

    expect(codes(draft({ type: 'reduce_volume', params: { pct: 10 }, targetWeekNo: 4 }))).toContain(
      'target_outside_window',
    );
  });
});

describe('guardrail — pace_too_fast', () => {
  it('rejects an easy-pace rewrite faster than the goal/threshold allowance', () => {
    const context = makeContext({
      fitness: {
        baseline: makeContext().fitness.baseline,
        paces: { ...PACES, easySlow: 250 },
      },
    });
    expect(
      codes(
        draft({
          type: 'swap_quality_for_easy',
          params: {},
          targetWeekNo: 1,
          targetSessionId: sid(1),
        }),
        context,
      ),
    ).toContain('pace_too_fast');
  });
});

describe('strength guardrails', () => {
  it('rejects weight and set increases in peak or taper', () => {
    expect(
      codes(
        draft({
          type: 'strength_increase_weight',
          params: { exerciseId: 'squat', weightKg: 50 },
          targetWeekNo: 4,
          targetSessionId: sid(9),
        }),
      ),
    ).toContain('strength_in_peak_or_taper');

    const taperPlan = makePlan();
    taperPlan.weeks[1].phase = 'taper';
    expect(
      codes(
        draft({
          type: 'strength_add_set',
          params: { exerciseId: 'squat', sets: 4 },
          targetWeekNo: 2,
          targetSessionId: sid(6),
        }),
        makeContext({ plan: taperPlan }),
      ),
    ).toContain('strength_in_peak_or_taper');
  });

  it('enforces the 10-day pre-race last-heavy-session boundary', () => {
    // Strength session 2026-12-19, race 2026-12-29 = exactly 10 days.
    expect(
      validateAdjustment(
        STRENGTH_WEIGHT_INCREASE,
        makeContext({ goal: { ...GOAL, raceDate: '2026-12-29' } }),
      ).ok,
    ).toBe(true);

    // Race 2026-12-28 = 9 days away.
    expect(
      codes(STRENGTH_WEIGHT_INCREASE, makeContext({ goal: { ...GOAL, raceDate: '2026-12-28' } })),
    ).toContain('strength_too_close_to_race');
  });

  it('allows one progression per exercise per week only', () => {
    const existing = existingAdjustment('2026-12-05T08:00:00.000Z', {
      type: 'strength_increase_weight',
      params: { exerciseId: 'squat', weightKg: 50 },
    });
    const red = makeContext({
      existingAdjustments: [existing],
      readiness: { status: 'red', reasons: [] },
    });

    expect(
      codes(
        draft({
          type: 'strength_reduce',
          params: { exerciseId: 'squat', reducePct: 5 },
          targetWeekNo: 2,
          targetSessionId: sid(6),
        }),
        red,
      ),
    ).toContain('strength_progression_weekly_limit');

    expect(
      validateAdjustment(
        draft({
          type: 'strength_reduce',
          params: { exerciseId: 'lunge', reducePct: 5 },
          targetWeekNo: 2,
          targetSessionId: sid(6),
        }),
        red,
      ).ok,
    ).toBe(true);
  });

  it('enforces 2.5 kg plate rounding', () => {
    const increase = (weightKg: number) =>
      draft({
        type: 'strength_increase_weight',
        params: { exerciseId: 'squat', weightKg },
        targetWeekNo: 2,
        targetSessionId: sid(6),
      });

    expect(validateAdjustment(increase(50), makeContext()).ok).toBe(true);
    expect(validateAdjustment(increase(52.5), makeContext()).ok).toBe(true);
    expect(codes(increase(51.2))).toContain('plate_rounding');
  });

  it('bounds strength_add_set to 1-4 sets and requires an increase', () => {
    const addSet = (params: Record<string, string | number>) =>
      draft({
        type: 'strength_add_set',
        params: { exerciseId: 'squat', ...params },
        targetWeekNo: 2,
        targetSessionId: sid(6),
      });

    expect(validateAdjustment(addSet({ sets: 1 }), makeContext()).ok).toBe(true);
    expect(validateAdjustment(addSet({ sets: 4 }), makeContext()).ok).toBe(true);
    expect(validateAdjustment(addSet({ currentSets: 3, sets: 4 }), makeContext()).ok).toBe(true);
    expect(codes(addSet({ sets: 5 }))).toContain('param_out_of_range');
    expect(codes(addSet({ sets: 0 }))).toContain('param_out_of_range');
    expect(codes(addSet({ currentSets: 4, sets: 3 }))).toContain('param_out_of_range');
  });

  it('bounds strength_reduce to 5-10% or exactly -1 set', () => {
    const reduce = (params: Record<string, string | number>) =>
      draft({
        type: 'strength_reduce',
        params: { exerciseId: 'squat', ...params },
        targetWeekNo: 2,
        targetSessionId: sid(6),
      });

    for (const params of [
      { reducePct: 5 },
      { reducePct: 10 },
      { currentWeightKg: 100, weightKg: 95 },
      { currentWeightKg: 100, weightKg: 90 },
      { deltaSets: -1 },
      { currentSets: 4, sets: 3 },
    ]) {
      expect(validateAdjustment(reduce(params), makeContext()).ok, JSON.stringify(params)).toBe(
        true,
      );
    }

    for (const params of [
      { reducePct: 4 },
      { reducePct: 11 },
      { currentWeightKg: 100, weightKg: 85 },
      { deltaSets: -2 },
      { currentSets: 4, sets: 2 },
      {},
    ]) {
      expect(codes(reduce(params)), JSON.stringify(params)).toContain('param_out_of_range');
    }
  });
});
