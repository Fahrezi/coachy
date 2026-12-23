import { describe, expect, it } from 'vitest';

import type { BaselineVdot, TrainingPaces } from '@coach/fitness';
import type {
  Adjustment,
  FitnessProfile,
  Goal,
  Plan,
  PlannedSession,
  PlanWeek,
  RunReview,
} from '@coach/shared';

import { validateAdjustment } from './adjustment-validate';
import type { AdjustmentContext, AdjustmentDraft } from './types';

const NOW = '2026-12-07T08:00:00.000Z';
const ENVELOPE = {
  schemaVersion: 1 as const,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
};
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function sid(index: number): string {
  const suffix = String(index)
    .padStart(2, '0')
    .split('')
    .map((digit) => ALPHABET[Number(digit)])
    .join('');
  return `01ARZ3NDEKTSV4RRFFQ69G5F${suffix}`;
}

function session(
  index: number,
  overrides: Partial<PlannedSession> & Pick<PlannedSession, 'weekNo' | 'date' | 'slot' | 'kind'>,
): PlannedSession {
  return {
    id: sid(index),
    day: 'tue',
    title: `${overrides.kind} session`,
    plannedDistanceM: 0,
    targets: [],
    strengthTemplate: overrides.slot === 'strength' ? 'A' : null,
    templateSessionId: null,
    ...overrides,
  };
}

function makePlan(): Plan {
  const weeks: PlanWeek[] = [
    {
      weekNo: 1,
      phase: 'base',
      startDate: '2026-12-07',
      plannedKm: 20,
      isRecovery: false,
      sessions: [
        session(0, {
          weekNo: 1,
          date: '2026-12-07',
          slot: 'long',
          kind: 'long',
          plannedDistanceM: 3000,
          targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
        }),
        session(1, {
          weekNo: 1,
          date: '2026-12-08',
          slot: 'quality',
          kind: 'quality',
          plannedDistanceM: 7000,
          targets: [{ label: 'threshold', paceSecPerKm: 260 }],
        }),
        session(2, {
          weekNo: 1,
          date: '2026-12-10',
          slot: 'long',
          kind: 'long',
          plannedDistanceM: 10000,
          targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
        }),
        session(3, {
          weekNo: 1,
          date: '2026-12-12',
          day: 'sat',
          slot: 'strength',
          kind: 'strength',
        }),
      ],
    },
    {
      weekNo: 2,
      phase: 'build',
      startDate: '2026-12-14',
      plannedKm: 22,
      isRecovery: false,
      sessions: [
        session(4, {
          weekNo: 2,
          date: '2026-12-15',
          slot: 'quality',
          kind: 'quality',
          plannedDistanceM: 9000,
          targets: [{ label: 'threshold', paceSecPerKm: 260 }],
        }),
        session(5, {
          weekNo: 2,
          date: '2026-12-17',
          slot: 'long',
          kind: 'long',
          plannedDistanceM: 13000,
          targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
        }),
        session(6, {
          weekNo: 2,
          date: '2026-12-19',
          day: 'sat',
          slot: 'strength',
          kind: 'strength',
        }),
      ],
    },
    {
      weekNo: 3,
      phase: 'build',
      startDate: '2026-12-21',
      plannedKm: 24.2,
      isRecovery: false,
      sessions: [
        session(7, {
          weekNo: 3,
          date: '2026-12-21',
          slot: 'quality',
          kind: 'quality',
          plannedDistanceM: 10000,
          targets: [{ label: 'threshold', paceSecPerKm: 260 }],
        }),
        session(8, {
          weekNo: 3,
          date: '2026-12-22',
          slot: 'long',
          kind: 'long',
          plannedDistanceM: 14200,
          targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
        }),
      ],
    },
    {
      weekNo: 4,
      phase: 'peak',
      startDate: '2026-12-28',
      plannedKm: 24,
      isRecovery: false,
      sessions: [
        session(9, {
          weekNo: 4,
          date: '2026-12-29',
          slot: 'strength',
          kind: 'strength',
        }),
        session(10, {
          weekNo: 4,
          date: '2026-12-30',
          slot: 'long',
          kind: 'long',
          plannedDistanceM: 24000,
          targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
        }),
      ],
    },
  ];

  return {
    ...ENVELOPE,
    id: sid(90),
    templateId: 'marathon-2day-v1',
    version: 3,
    inputHash: 'fnv1a32:00000000',
    weeks,
  };
}

const PACES: TrainingPaces = {
  easySlow: 380,
  easyFast: 320,
  marathon: 300,
  threshold: 280,
  interval: 260,
  repetition: 240,
};

const BASELINE: BaselineVdot = {
  vdot: 45,
  confidence: 'measured',
  result: { distance_m: 5000, time_s: 1200, date: '2026-11-01', allOut: true },
};

const PROFILE: FitnessProfile = {
  ...ENVELOPE,
  id: sid(91),
  results: [],
  longestRecentRunKm: 15,
  avgWeeklyKm4w: 25,
  runsPerWeek: 4,
  runDays: ['tue', 'thu', 'sat', 'sun'],
  strengthDays: ['sat'],
  experienceMonths: 24,
  injuryHistory: 'none',
};

const GOAL: Goal = {
  ...ENVELOPE,
  id: sid(92),
  distance_m: 42195,
  time_s: 12600,
  raceDate: '2027-02-01',
};

function makeContext(overrides: Partial<AdjustmentContext> = {}): AdjustmentContext {
  return {
    profile: PROFILE,
    goal: GOAL,
    fitness: { baseline: BASELINE, paces: PACES },
    plan: makePlan(),
    activities: [],
    strength: { sessions: [], reviews: [], followUps: [] },
    runReviews: [],
    now: NOW,
    readiness: { status: 'green', reasons: [] },
    existingAdjustments: [],
    template: null,
    ...overrides,
  };
}

function draft(overrides: Partial<AdjustmentDraft>): AdjustmentDraft {
  return {
    type: 'reduce_volume',
    params: { pct: 10 },
    reason: 'Engine proposal',
    ruleId: 'R09',
    source: 'engine',
    targetWeekNo: 2,
    targetSessionId: null,
    ...overrides,
  };
}

function codes(adjustment: AdjustmentDraft, context: AdjustmentContext): string[] {
  return validateAdjustment(adjustment, context).violations.map((item) => item.code);
}

function existingAdjustment(createdAt: string, overrides: Partial<Adjustment> = {}): Adjustment {
  return {
    ...ENVELOPE,
    id: sid(80),
    type: 'reduce_volume',
    params: { pct: 5 },
    reason: 'Earlier adjustment',
    source: 'engine',
    ruleId: 'R09',
    status: 'accepted',
    targetWeekNo: 1,
    targetSessionId: null,
    appliedAt: null,
    createdAt,
    updatedAt: createdAt,
    ...overrides,
  };
}

function painReview(date: string): RunReview {
  return {
    ...ENVELOPE,
    id: sid(70),
    plannedSessionId: null,
    activityId: null,
    sessionDate: date,
    reviewedAt: NOW,
    lateByHours: 0,
    feltStrength: 3,
    rpe: 7,
    painLabel: 'pain',
    pain: [{ area: 'knee', side: 'left', severity: 5, effect: 'none' }],
    painLevel: 'pain',
    challenges: [],
  };
}

describe('validateAdjustment guardrails (F01 validate contract)', () => {
  it('accepts a compliant reduce_volume draft and is deterministic/non-mutating', () => {
    const context = makeContext();
    const before = JSON.stringify(context);
    const first = validateAdjustment(draft({}), context);
    const second = validateAdjustment(draft({}), context);
    expect(first).toEqual({ ok: true, violations: [] });
    expect(second).toEqual(first);
    expect(JSON.stringify(context)).toBe(before);
  });

  it('rejects a second adjustment inside the 7-day window unless readiness is red', () => {
    const recent = existingAdjustment('2026-12-04T08:00:00.000Z');
    expect(codes(draft({}), makeContext({ existingAdjustments: [recent] }))).toContain(
      'weekly_limit',
    );

    const exactlySevenDays = existingAdjustment('2026-11-30T08:00:00.000Z');
    expect(
      validateAdjustment(draft({}), makeContext({ existingAdjustments: [exactlySevenDays] })).ok,
    ).toBe(true);

    expect(
      validateAdjustment(
        draft({ type: 'reduce_volume', params: { pct: 5 } }),
        makeContext({
          existingAdjustments: [recent],
          readiness: { status: 'red', reasons: [] },
        }),
      ).ok,
    ).toBe(true);
  });

  it('rejects a weekly volume increase above the previous non-recovery week + cap', () => {
    const plan = makePlan();
    plan.weeks[0].plannedKm = 20;
    plan.weeks[1].isRecovery = true;
    plan.weeks[1].plannedKm = 30;
    plan.weeks[1].sessions[0].date = '2026-12-12';
    plan.weeks[1].sessions[1].date = '2026-12-13';
    plan.weeks[1].sessions[2].date = '2026-12-14';
    plan.weeks[1].sessions[0].plannedDistanceM = 12000;
    plan.weeks[1].sessions[1].plannedDistanceM = 18000;
    plan.weeks[2].plannedKm = 10;
    plan.weeks[2].sessions[0].date = '2026-12-20';
    plan.weeks[2].sessions[1].date = '2026-12-21';
    const result = validateAdjustment(
      draft({ type: 'repeat_week', params: {}, targetWeekNo: 3 }),
      makeContext({ plan }),
    );
    expect(result.violations.map((item) => item.code)).toContain('volume_increase');
  });

  it('rejects strength increases after a pain alert or while readiness is red', () => {
    const weight = draft({
      type: 'strength_increase_weight',
      params: { exerciseId: 'squat', weightKg: 50 },
      targetWeekNo: 2,
      targetSessionId: sid(6),
    });
    expect(codes(weight, makeContext({ readiness: { status: 'red', reasons: [] } }))).toContain(
      'intensity_after_pain',
    );

    expect(codes(weight, makeContext({ runReviews: [painReview('2026-12-06')] }))).toContain(
      'intensity_after_pain',
    );
  });

  it('rejects any adjustment that names the race date', () => {
    expect(codes(draft({ params: { pct: 10, raceDate: '2027-03-01' } }), makeContext())).toContain(
      'race_date_moved',
    );
  });

  it('freezes past sessions and the 14-day horizon boundaries', () => {
    const nowBoundary = draft({
      type: 'add_rest_day',
      params: {},
      targetWeekNo: 1,
      targetSessionId: sid(0),
    });
    expect(codes(nowBoundary, makeContext())).toContain('past_session');

    const horizonBoundary = draft({
      type: 'reduce_volume',
      params: { pct: 10 },
      targetWeekNo: null,
      targetSessionId: sid(7),
    });
    expect(validateAdjustment(horizonBoundary, makeContext()).ok).toBe(true);

    const beyondHorizon = draft({
      type: 'add_rest_day',
      params: {},
      targetWeekNo: 3,
      targetSessionId: sid(8),
    });
    expect(codes(beyondHorizon, makeContext())).toContain('target_outside_window');

    const wholeWeekBeyond = draft({
      type: 'reduce_volume',
      params: { pct: 10 },
      targetWeekNo: 4,
      targetSessionId: null,
    });
    expect(codes(wholeWeekBeyond, makeContext())).toContain('target_outside_window');
  });

  it('rejects a faster pace and accepts the 5/20 s/km boundaries', () => {
    const faster = draft({
      type: 'adjust_pace',
      params: { slowBySecondsPerKm: -10, weeks: 1 },
      targetWeekNo: 2,
    });
    const fasterCodes = codes(faster, makeContext());
    expect(fasterCodes).toContain('param_out_of_range');
    expect(fasterCodes).toContain('pace_too_fast');

    for (const slowBySecondsPerKm of [5, 20]) {
      const result = validateAdjustment(
        draft({
          type: 'adjust_pace',
          params: { slowBySecondsPerKm, weeks: 1 },
          targetWeekNo: 2,
        }),
        makeContext(),
      );
      expect(result.ok, String(slowBySecondsPerKm)).toBe(true);
    }
    for (const slowBySecondsPerKm of [4, 21]) {
      expect(
        codes(
          draft({ type: 'adjust_pace', params: { slowBySecondsPerKm, weeks: 1 }, targetWeekNo: 2 }),
          makeContext(),
        ),
      ).toContain('param_out_of_range');
    }
  });

  it('bounds reduce_volume pct to 5-30', () => {
    for (const pct of [5, 30]) {
      expect(validateAdjustment(draft({ params: { pct } }), makeContext()).ok, String(pct)).toBe(
        true,
      );
    }
    for (const pct of [-5, 4, 31, 100]) {
      expect(codes(draft({ params: { pct } }), makeContext())).toContain('param_out_of_range');
    }
  });

  it('rejects strength increases in peak or taper', () => {
    const peak = draft({
      type: 'strength_increase_weight',
      params: { exerciseId: 'squat', weightKg: 50 },
      targetWeekNo: 4,
      targetSessionId: sid(9),
    });
    expect(codes(peak, makeContext())).toContain('strength_in_peak_or_taper');
  });

  it('enforces plate rounding and strength_reduce bounds', () => {
    const offPlate = draft({
      type: 'strength_increase_weight',
      params: { exerciseId: 'squat', weightKg: 51.2 },
      targetWeekNo: 2,
      targetSessionId: sid(6),
    });
    expect(codes(offPlate, makeContext())).toContain('plate_rounding');

    const onPlate = draft({
      type: 'strength_increase_weight',
      params: { exerciseId: 'squat', weightKg: 52.5 },
      targetWeekNo: 2,
      targetSessionId: sid(6),
    });
    expect(validateAdjustment(onPlate, makeContext()).ok).toBe(true);

    const validReduceParams: Record<string, string | number | boolean | null>[] = [
      { exerciseId: 'squat', reducePct: 5 },
      { exerciseId: 'squat', currentWeightKg: 100, weightKg: 95 },
      { exerciseId: 'squat', currentSets: 4, sets: 3 },
      { exerciseId: 'squat', deltaSets: -1 },
    ];
    for (const params of validReduceParams) {
      expect(
        validateAdjustment(
          draft({
            type: 'strength_reduce',
            params,
            targetWeekNo: 2,
            targetSessionId: sid(6),
          }),
          makeContext(),
        ).ok,
        JSON.stringify(params),
      ).toBe(true);
    }
    const invalidReduceParams: Record<string, string | number | boolean | null>[] = [
      { exerciseId: 'squat', reducePct: 4 },
      { exerciseId: 'squat', reducePct: 11 },
      { exerciseId: 'squat', deltaSets: -2 },
      { exerciseId: 'squat', currentSets: 4, sets: 2 },
      { exerciseId: 'squat', currentWeightKg: 100, weightKg: 85 },
    ];
    for (const params of invalidReduceParams) {
      expect(
        codes(
          draft({
            type: 'strength_reduce',
            params,
            targetWeekNo: 2,
            targetSessionId: sid(6),
          }),
          makeContext(),
        ),
        JSON.stringify(params),
      ).toContain('param_out_of_range');
    }
  });

  it('enforces the 10-day pre-race heavy-strength boundary', () => {
    const increase = draft({
      type: 'strength_increase_weight',
      params: { exerciseId: 'squat', weightKg: 50 },
      targetWeekNo: 2,
      targetSessionId: sid(6),
    });
    const exactlyTen = makeContext({
      goal: { ...GOAL, raceDate: '2026-12-29' },
    });
    expect(validateAdjustment(increase, exactlyTen).ok).toBe(true);

    const nineDays = makeContext({
      goal: { ...GOAL, raceDate: '2026-12-28' },
    });
    expect(codes(increase, nineDays)).toContain('strength_too_close_to_race');
  });

  it('limits one strength progression per exercise per week', () => {
    const existing = existingAdjustment('2026-12-05T08:00:00.000Z', {
      type: 'strength_increase_weight',
      params: { exerciseId: 'squat', weightKg: 50 },
    });
    const reduce = draft({
      type: 'strength_reduce',
      params: { exerciseId: 'squat', reducePct: 5 },
      targetWeekNo: 2,
      targetSessionId: sid(6),
    });
    expect(
      codes(
        reduce,
        makeContext({
          existingAdjustments: [existing],
          readiness: { status: 'red', reasons: [] },
        }),
      ),
    ).toContain('strength_progression_weekly_limit');
  });

  it('rejects add_rest_day on a one-session week', () => {
    const plan = makePlan();
    plan.weeks[1].sessions = [plan.weeks[1].sessions[0]];
    plan.weeks[1].plannedKm = 9;
    const result = validateAdjustment(
      draft({
        type: 'add_rest_day',
        params: {},
        targetWeekNo: 2,
        targetSessionId: sid(4),
      }),
      makeContext({ plan }),
    );
    expect(result.violations.map((item) => item.code)).toContain('param_out_of_range');
  });

  it('throws RangeError naming invalid now/plan dates and accepts one written offset', () => {
    expect(() =>
      validateAdjustment(draft({}), makeContext({ now: '2026-02-30T08:00:00.000Z' })),
    ).toThrowError(/now.*2026-02-30T08:00:00.000Z/);

    const plan = makePlan();
    plan.weeks[0].sessions[0].date = '2026-02-30';
    expect(() => validateAdjustment(draft({}), makeContext({ plan }))).toThrowError(
      /plan\.weeks\[0\]\.sessions\[0\]\.date.*2026-02-30/,
    );

    expect(
      validateAdjustment(draft({}), makeContext({ now: '2026-12-07T23:00:00-05:00' })).ok,
    ).toBe(true);
  });
});
