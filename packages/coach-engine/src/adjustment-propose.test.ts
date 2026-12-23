import { describe, expect, it } from 'vitest';

import type { BaselineVdot, TrainingPaces } from '@coach/fitness';
import type {
  Adjustment,
  FitnessProfile,
  Goal,
  Plan,
  PlannedSession,
  PlanWeek,
} from '@coach/shared';

import { proposeAdjustment } from './adjustment-propose';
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
  const digits = String(index).padStart(2, '0');
  const suffix = digits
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

const VALID_DRAFT: AdjustmentDraft = {
  type: 'reduce_volume',
  params: { pct: 10 },
  reason: 'Hold this week flat after a volume jump.',
  ruleId: 'R09',
  source: 'engine',
  targetWeekNo: 2,
  targetSessionId: null,
};

describe('proposeAdjustment (F01 propose contract)', () => {
  it('normalizes source to engine and validates a compliant draft', () => {
    const result = proposeAdjustment(
      { ...VALID_DRAFT, source: 'ai', ruleId: 'R09' } as unknown,
      makeContext(),
    );
    expect(result.validation).toEqual({ ok: true, violations: [] });
    expect(result.adjustment.source).toBe('engine');
    expect(result.adjustment).toEqual(VALID_DRAFT);
  });

  it('strips control characters from reason and keeps plain text', () => {
    const result = proposeAdjustment(
      { ...VALID_DRAFT, reason: 'plain\u0000 <b>text</b>\nline' },
      makeContext(),
    );
    expect(result.validation.ok).toBe(true);
    expect(result.adjustment.reason).toBe('plain <b>text</b>\nline');
  });

  it('rejects a missing ruleId with a stable violation code', () => {
    const result = proposeAdjustment({ ...VALID_DRAFT, ruleId: null }, makeContext());
    expect(result.validation.ok).toBe(false);
    expect(result.validation.violations.map((item) => item.code)).toContain('missing_rule_id');
  });

  it('rejects an unknown type and a malformed draft without throwing', () => {
    for (const input of [
      { ...VALID_DRAFT, type: 'unknown_type' },
      { ...VALID_DRAFT, type: 'strength_pause' },
      null,
      'draft',
      42,
      [],
      { params: {} },
    ]) {
      const result = proposeAdjustment(input, makeContext());
      expect(result.validation.ok, String(input)).toBe(false);
      expect(result.validation.violations.length).toBeGreaterThan(0);
    }
  });

  it('rejects nested, oversized and over-key params fail-closed', () => {
    const manyKeys: Record<string, number> = {};
    for (let index = 0; index < 21; index += 1) {
      manyKeys[`key${index}`] = index;
    }
    for (const params of [
      { nested: { a: 1 } },
      { list: [1, 2] },
      { note: 'x'.repeat(201) },
      manyKeys,
    ]) {
      const result = proposeAdjustment({ ...VALID_DRAFT, params }, makeContext());
      expect(result.validation.ok, JSON.stringify(params).slice(0, 40)).toBe(false);
      expect(result.validation.violations.map((item) => item.code)).toContain('invalid_params');
    }
  });

  it('rejects an oversized reason without truncating it', () => {
    const reason = 'r'.repeat(401);
    const result = proposeAdjustment({ ...VALID_DRAFT, reason }, makeContext());
    expect(result.validation.ok).toBe(false);
    expect(result.validation.violations.map((item) => item.code)).toContain('invalid_reason');
    expect(result.adjustment.reason).toBe(reason);
  });

  it('never mutates the input or the context', () => {
    const input = structuredClone(VALID_DRAFT);
    const context = makeContext();
    const inputBefore = JSON.stringify(input);
    const contextBefore = JSON.stringify(context);
    const result = proposeAdjustment(input, context);
    expect(result.validation.ok).toBe(true);
    expect(JSON.stringify(input)).toBe(inputBefore);
    expect(JSON.stringify(context)).toBe(contextBefore);
  });

  it('runs the guardrails and returns their violation codes', () => {
    const existing: Adjustment = {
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
      appliedAt: NOW,
    };
    const result = proposeAdjustment(VALID_DRAFT, makeContext({ existingAdjustments: [existing] }));
    expect(result.validation.ok).toBe(false);
    expect(result.validation.violations.map((item) => item.code)).toContain('weekly_limit');
  });

  it('throws RangeError naming now and its value for an invalid instant', () => {
    expect(() =>
      proposeAdjustment(VALID_DRAFT, makeContext({ now: '2026-02-30T08:00:00.000Z' })),
    ).toThrowError(/now.*2026-02-30T08:00:00.000Z/);
  });
});
