/**
 * Phase 08 F01 — synthetic fixtures for the adjustment-pipeline acceptance
 * suite (DR-95, DR-97, DR-98). Deterministic: fixed dates, fixed ids, no
 * clock, no randomness, no network. Nothing is copied out of the
 * implementation under test.
 */
import type { BaselineVdot, TrainingPaces } from '@coach/fitness';
import type {
  Adjustment,
  AdjustmentType,
  FitnessProfile,
  Goal,
  Plan,
  PlannedSession,
  PlanWeek,
  RunReview,
  Template,
} from '@coach/shared';

import type { AdjustmentContext, AdjustmentDraft } from '../../../packages/coach-engine/src/index';

/** Injected instant: its written calendar date is the engine's local date (DR-97 item 2). */
export const NOW = '2026-12-07T08:00:00.000Z';

/** Shared envelope values for synthetic records. */
export const ENVELOPE = {
  schemaVersion: 1 as const,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
};

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** One canonical 26-char ULID from a two-digit index. */
export function sid(index: number): string {
  const suffix = String(index)
    .padStart(2, '0')
    .split('')
    .map((digit) => ALPHABET[Number(digit)])
    .join('');
  return `01ARZ3NDEKTSV4RRFFQ69G5F${suffix}`;
}

export const ULID_PATTERN = /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/;

/** One planned session; defaults keep the fixture compact. */
export function session(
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

/**
 * A four-week synthetic plan around the injected `NOW`:
 * - week 1 (base, 20 km): one frozen session on 2026-12-07, three mutable ones;
 * - week 2 (build, 22 km): mutable sessions, including one strength session;
 * - week 3 (build, 24.2 km): 2026-12-21 is exactly the 14-day horizon boundary,
 *   2026-12-22 is one day beyond it;
 * - week 4 (peak, 24 km): a peak-week strength session.
 */
export function makePlan(): Plan {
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

export const PACES: TrainingPaces = {
  easySlow: 380,
  easyFast: 320,
  marathon: 300,
  threshold: 280,
  interval: 260,
  repetition: 240,
};

export const BASELINE: BaselineVdot = {
  vdot: 45,
  confidence: 'measured',
  result: { distance_m: 5000, time_s: 1200, date: '2026-11-01', allOut: true },
};

export const PROFILE: FitnessProfile = {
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

export const GOAL: Goal = {
  ...ENVELOPE,
  id: sid(92),
  distance_m: 42195,
  time_s: 12600,
  raceDate: '2027-02-01',
};

/** Fresh context per test; overrides replace whole fields, never share mutable state. */
export function makeContext(overrides: Partial<AdjustmentContext> = {}): AdjustmentContext {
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

/** A compliant `reduce_volume` draft with optional field overrides. */
export function draft(overrides: Partial<AdjustmentDraft> = {}): AdjustmentDraft {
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

/** An existing adjustment record (for the weekly-limit / progression guardrails). */
export function existingAdjustment(
  createdAt: string,
  overrides: Partial<Adjustment> = {},
): Adjustment {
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

/** A run review that carries a derived pain alert on `date`. */
export function painReview(date: string): RunReview {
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

/** One valid draft for each of the twelve contracted adjustment types. */
export const ALL_TYPE_DRAFTS: ReadonlyArray<{
  readonly type: AdjustmentType;
  readonly draft: AdjustmentDraft;
}> = [
  {
    type: 'reduce_volume',
    draft: draft({ type: 'reduce_volume', params: { pct: 10 }, targetWeekNo: 2 }),
  },
  {
    type: 'adjust_pace',
    draft: draft({
      type: 'adjust_pace',
      params: { slowBySecondsPerKm: 10, weeks: 1 },
      targetWeekNo: 2,
    }),
  },
  {
    type: 'swap_days',
    draft: draft({
      type: 'swap_days',
      params: { otherSessionId: sid(5) },
      targetWeekNo: 2,
      targetSessionId: sid(4),
    }),
  },
  { type: 'repeat_week', draft: draft({ type: 'repeat_week', params: {}, targetWeekNo: 2 }) },
  {
    type: 'swap_quality_for_easy',
    draft: draft({
      type: 'swap_quality_for_easy',
      params: {},
      targetWeekNo: 1,
      targetSessionId: sid(1),
    }),
  },
  {
    type: 'add_rest_day',
    draft: draft({ type: 'add_rest_day', params: {}, targetWeekNo: 2, targetSessionId: sid(4) }),
  },
  {
    type: 'extend_recovery',
    draft: draft({ type: 'extend_recovery', params: {}, targetWeekNo: 2 }),
  },
  {
    type: 'strength_increase_weight',
    draft: draft({
      type: 'strength_increase_weight',
      params: { exerciseId: 'squat', weightKg: 50 },
      targetWeekNo: 2,
      targetSessionId: sid(6),
    }),
  },
  {
    type: 'strength_add_set',
    draft: draft({
      type: 'strength_add_set',
      params: { exerciseId: 'squat', sets: 4 },
      targetWeekNo: 2,
      targetSessionId: sid(6),
    }),
  },
  {
    type: 'strength_hold',
    draft: draft({
      type: 'strength_hold',
      params: { exerciseId: 'squat', weightKg: 50 },
      targetWeekNo: 2,
      targetSessionId: sid(6),
    }),
  },
  {
    type: 'strength_reduce',
    draft: draft({
      type: 'strength_reduce',
      params: { exerciseId: 'squat', reducePct: 5 },
      targetWeekNo: 2,
      targetSessionId: sid(6),
    }),
  },
  {
    type: 'strength_move_earlier',
    draft: draft({
      type: 'strength_move_earlier',
      params: { daysEarlier: 2 },
      targetWeekNo: 2,
      targetSessionId: sid(6),
    }),
  },
];

/** Partial template carrying only the constraints the guardrails read. */
export function templateWith(constraints: Record<string, unknown>): Template {
  return { constraints } as unknown as Template;
}

/** Deep clone for before/after comparisons. */
export function clone<T>(value: T): T {
  return structuredClone(value);
}

/** Stable JSON used for byte-identical input/context checks. */
export function snapshotJson(value: unknown): string {
  return JSON.stringify(value);
}
