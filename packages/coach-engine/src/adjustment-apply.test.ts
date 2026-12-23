import { describe, expect, it } from 'vitest';

import type { BaselineVdot, TrainingPaces } from '@coach/fitness';
import type { FitnessProfile, Goal, Plan, PlannedSession, PlanWeek } from '@coach/shared';

import { AdjustmentValidationError, applyAdjustment, undoAdjustment } from './adjustment-apply';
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

const ALL_TYPES: ReadonlyArray<{ readonly adjustment: AdjustmentDraft }> = [
  { adjustment: draft({ type: 'reduce_volume', params: { pct: 10 }, targetWeekNo: 2 }) },
  {
    adjustment: draft({
      type: 'adjust_pace',
      params: { slowBySecondsPerKm: 10, weeks: 1 },
      targetWeekNo: 2,
    }),
  },
  {
    adjustment: draft({
      type: 'swap_days',
      params: { otherSessionId: sid(5) },
      targetWeekNo: 2,
      targetSessionId: sid(4),
    }),
  },
  { adjustment: draft({ type: 'repeat_week', params: {}, targetWeekNo: 2 }) },
  {
    adjustment: draft({
      type: 'swap_quality_for_easy',
      params: {},
      targetWeekNo: 1,
      targetSessionId: sid(1),
    }),
  },
  {
    adjustment: draft({
      type: 'add_rest_day',
      params: {},
      targetWeekNo: 2,
      targetSessionId: sid(4),
    }),
  },
  { adjustment: draft({ type: 'extend_recovery', params: {}, targetWeekNo: 2 }) },
  {
    adjustment: draft({
      type: 'strength_increase_weight',
      params: { exerciseId: 'squat', weightKg: 50 },
      targetWeekNo: 2,
      targetSessionId: sid(6),
    }),
  },
  {
    adjustment: draft({
      type: 'strength_add_set',
      params: { exerciseId: 'squat', sets: 4 },
      targetWeekNo: 2,
      targetSessionId: sid(6),
    }),
  },
  {
    adjustment: draft({
      type: 'strength_hold',
      params: { exerciseId: 'squat', weightKg: 50 },
      targetWeekNo: 2,
      targetSessionId: sid(6),
    }),
  },
  {
    adjustment: draft({
      type: 'strength_reduce',
      params: { exerciseId: 'squat', reducePct: 5 },
      targetWeekNo: 2,
      targetSessionId: sid(6),
    }),
  },
  {
    adjustment: draft({
      type: 'strength_move_earlier',
      params: { daysEarlier: 2 },
      targetWeekNo: 2,
      targetSessionId: sid(6),
    }),
  },
];

describe('applyAdjustment / undoAdjustment (F01 apply contract)', () => {
  it('applies all 12 adjustment types and leaves the input plan untouched', () => {
    const context = makeContext();
    const plan = context.plan;
    const planBefore = JSON.stringify(plan);

    for (const entry of ALL_TYPES) {
      const applied = applyAdjustment(makePlan(), entry.adjustment, context);
      expect(applied.adjustment.type, entry.adjustment.type).toBe(entry.adjustment.type);
      expect(applied.previous).toEqual(plan);
      expect(applied.plan).not.toBe(plan);
      expect(applied.plan.version).toBe(plan.version);
      expect(applied.plan.updatedAt).toBe(plan.updatedAt);
      expect(undoAdjustment(applied)).toEqual(plan);
      expect(JSON.stringify(plan)).toBe(planBefore);
    }
  });

  it('keeps past sessions byte-identical while recomputing the affected week', () => {
    const context = makeContext();
    const plan = makePlan();
    const pastBefore = structuredClone(plan.weeks[0].sessions[0]);
    const applied = applyAdjustment(
      plan,
      draft({ type: 'reduce_volume', params: { pct: 10 }, targetWeekNo: 1 }),
      context,
    );
    expect(applied.plan.weeks[0].sessions[0]).toEqual(pastBefore);
    expect(applied.plan.weeks[0].sessions[1].plannedDistanceM).toBe(6300);
    expect(applied.plan.weeks[0].plannedKm).toBe(18.3);
    expect(applied.diff.weeks).toContainEqual({
      weekNo: 1,
      beforePlannedKm: 20,
      afterPlannedKm: 18.3,
    });
  });

  it('produces deterministic diffs for session field changes', () => {
    const context = makeContext();
    const adjustment = draft({
      type: 'swap_quality_for_easy',
      params: {},
      targetWeekNo: 1,
      targetSessionId: sid(1),
    });
    const first = applyAdjustment(makePlan(), adjustment, context);
    const second = applyAdjustment(makePlan(), adjustment, context);
    expect(first.diff).toEqual(second.diff);
    expect(first.diff.weeks).toEqual([]);
    expect(first.diff.sessions).toEqual([
      { weekNo: 1, sessionId: sid(1), field: 'kind', before: 'quality', after: 'easy' },
      {
        weekNo: 1,
        sessionId: sid(1),
        field: 'targets',
        before: [{ label: 'threshold', paceSecPerKm: 260 }],
        after: [{ label: 'easy', paceSecPerKm: 380 }],
      },
    ]);
  });

  it('rewrites kind and easy pace for swap_quality_for_easy', () => {
    const context = makeContext();
    const applied = applyAdjustment(
      makePlan(),
      draft({
        type: 'swap_quality_for_easy',
        params: {},
        targetWeekNo: 1,
        targetSessionId: sid(1),
      }),
      context,
    );
    const session = applied.plan.weeks[0].sessions[1];
    expect(session.slot).toBe('quality');
    expect(session.kind).toBe('easy');
    expect(session.targets).toEqual([{ label: 'easy', paceSecPerKm: 380 }]);
  });

  it('slows future targets only for adjust_pace', () => {
    const context = makeContext();
    const applied = applyAdjustment(
      makePlan(),
      draft({
        type: 'adjust_pace',
        params: { slowBySecondsPerKm: 10, weeks: 1 },
        targetWeekNo: 2,
      }),
      context,
    );
    expect(applied.plan.weeks[0].sessions[1].targets[0].paceSecPerKm).toBe(260);
    expect(applied.plan.weeks[1].sessions[0].targets[0].paceSecPerKm).toBe(270);
    expect(applied.plan.weeks[1].sessions[1].targets[0].paceSecPerKm).toBe(370);
  });

  it('copies the previous week into the target week with deterministic ULIDs', () => {
    const context = makeContext();
    const adjustment = draft({ type: 'repeat_week', params: {}, targetWeekNo: 2 });
    const first = applyAdjustment(makePlan(), adjustment, context);
    const second = applyAdjustment(makePlan(), adjustment, context);
    const copied = first.plan.weeks[1].sessions;
    expect(copied).toHaveLength(4);
    expect(copied.map((item) => item.id)).toEqual(
      second.plan.weeks[1].sessions.map((item) => item.id),
    );
    for (const item of copied) {
      expect(item.id).toMatch(/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/);
      expect(item.id).not.toBe(sid(0));
      expect(item.date > '2026-12-07' && item.date <= '2026-12-21').toBe(true);
    }
    expect(first.plan.weeks[1].plannedKm).toBe(20);
  });

  it('swaps two session dates and days for swap_days', () => {
    const context = makeContext();
    const applied = applyAdjustment(
      makePlan(),
      draft({
        type: 'swap_days',
        params: { otherSessionId: sid(5) },
        targetWeekNo: 2,
        targetSessionId: sid(4),
      }),
      context,
    );
    const a = applied.plan.weeks[1].sessions.find((item) => item.id === sid(4));
    const b = applied.plan.weeks[1].sessions.find((item) => item.id === sid(5));
    expect(a?.date).toBe('2026-12-17');
    expect(b?.date).toBe('2026-12-15');
    expect(a?.day).toBe('thu');
    expect(b?.day).toBe('tue');
  });

  it('marks the next future non-recovery week recovery and scales mutable sessions', () => {
    const context = makeContext();
    const applied = applyAdjustment(
      makePlan(),
      draft({ type: 'extend_recovery', params: {}, targetWeekNo: 2 }),
      context,
    );
    const week = applied.plan.weeks[1];
    expect(week.isRecovery).toBe(true);
    expect(week.sessions[0].plannedDistanceM).toBe(6300);
    expect(week.sessions[1].plannedDistanceM).toBe(9100);
    expect(week.plannedKm).toBe(15.4);
  });

  it('removes a named session for add_rest_day and recomputes the week', () => {
    const context = makeContext();
    const applied = applyAdjustment(
      makePlan(),
      draft({
        type: 'add_rest_day',
        params: {},
        targetWeekNo: 2,
        targetSessionId: sid(4),
      }),
      context,
    );
    expect(applied.plan.weeks[1].sessions.map((item) => item.id)).not.toContain(sid(4));
    expect(applied.plan.weeks[1].plannedKm).toBe(13);
  });

  it('carries strength weight/set prescriptions with an empty plan diff', () => {
    const context = makeContext();
    for (const adjustment of ALL_TYPES.slice(7, 11).map((entry) => entry.adjustment)) {
      const applied = applyAdjustment(makePlan(), adjustment, context);
      expect(applied.plan, adjustment.type).toEqual(makePlan());
      expect(applied.diff, adjustment.type).toEqual({ weeks: [], sessions: [] });
      expect(applied.adjustment.params, adjustment.type).toEqual(adjustment.params);
    }
  });

  it('re-dates a future strength session earlier for strength_move_earlier', () => {
    const context = makeContext();
    const applied = applyAdjustment(
      makePlan(),
      draft({
        type: 'strength_move_earlier',
        params: { daysEarlier: 2 },
        targetWeekNo: 2,
        targetSessionId: sid(6),
      }),
      context,
    );
    const moved = applied.plan.weeks[1].sessions.find((item) => item.id === sid(6));
    expect(moved?.date).toBe('2026-12-17');
    expect(moved?.day).toBe('thu');
    expect(applied.diff.sessions).toContainEqual({
      weekNo: 2,
      sessionId: sid(6),
      field: 'date',
      before: '2026-12-19',
      after: '2026-12-17',
    });
  });

  it('throws AdjustmentValidationError with violations on an invalid draft', () => {
    const context = makeContext();
    expect(() =>
      applyAdjustment(
        makePlan(),
        draft({ type: 'add_rest_day', params: {}, targetWeekNo: 1, targetSessionId: sid(0) }),
        context,
      ),
    ).toThrowError(AdjustmentValidationError);

    try {
      applyAdjustment(
        makePlan(),
        draft({ type: 'add_rest_day', params: {}, targetWeekNo: 1, targetSessionId: sid(0) }),
        context,
      );
    } catch (error) {
      expect(error).toBeInstanceOf(AdjustmentValidationError);
      const validationError = error as AdjustmentValidationError;
      expect(validationError.name).toBe('AdjustmentValidationError');
      expect(validationError.violations.map((item) => item.code)).toContain('past_session');
    }
  });

  it('undoAdjustment returns a detached plan deep-equal to previous', () => {
    const context = makeContext();
    const applied = applyAdjustment(
      makePlan(),
      draft({ type: 'reduce_volume', params: { pct: 10 }, targetWeekNo: 2 }),
      context,
    );
    const undone = undoAdjustment(applied);
    expect(undone).toEqual(applied.previous);
    expect(undone).not.toBe(applied.previous);
    undone.weeks[0].sessions[0].plannedDistanceM = 1;
    expect(applied.previous.weeks[0].sessions[0].plannedDistanceM).toBe(3000);
  });

  it('throws RangeError naming now and its value for an invalid application date', () => {
    expect(() =>
      applyAdjustment(makePlan(), draft({}), makeContext({ now: '2026-02-30T08:00:00.000Z' })),
    ).toThrowError(/now.*2026-02-30T08:00:00.000Z/);
  });
});
