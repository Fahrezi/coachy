/**
 * Phase 08 F04 — synthetic fixtures and seeded generators for the evaluate/registry
 * acceptance suite (F04 card; DR-95, DR-97, DR-98, DR-100 A).
 *
 * Written from the F04 card, the Phase 08 plan and the shared schemas only. Every
 * record is synthetic and deterministic: fixed dates around the injected `now`,
 * fixed ULIDs, a fixed-seed mulberry32 stream, no clock, no unseeded randomness,
 * no network and no real health data.
 *
 * Calendar anchors (DR-97 item 2 — the written date of `now` is the local date):
 * - `NOW` = 2026-12-07 (Monday); `TODAY` = 2026-12-07.
 * - Adjustment horizon: `TODAY < date <= 2026-12-21` (`HORIZON`).
 * - Race date `2027-02-14` (10 weeks after `NOW`).
 */
import type { BaselineVdot, TrainingPaces } from '@coach/fitness';
import type {
  Activity,
  Adjustment,
  AdjustmentType,
  FitnessProfile,
  Goal,
  NextDayFollowUp,
  PainEntry,
  Plan,
  PlannedSession,
  PlannedTarget,
  PlanWeek,
  RunReview,
  StrengthExerciseReview,
  StrengthReview,
  StrengthSession,
  Template,
} from '@coach/shared';

import type {
  AdjustmentContext,
  AdjustmentDraft,
  EvaluateContext,
  ReadinessResult,
} from '../../../packages/coach-engine/src/index';

/** Monday 2026-12-07T08:00:00Z — the local date is 2026-12-07 (DR-97 item 2). */
export const NOW = '2026-12-07T08:00:00.000Z';
export const TODAY = '2026-12-07';
export const HORIZON = '2026-12-21';
export const RACE_DATE = '2027-02-14';

/** Shared envelope values for synthetic records. */
export const ENVELOPE = {
  schemaVersion: 1 as const,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
};

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** One canonical 26-char Crockford ULID from a two-digit index (0–99). */
export function fid(index: number): string {
  const suffix = String(index)
    .padStart(2, '0')
    .split('')
    .map((digit) => ALPHABET[Number(digit)])
    .join('');
  return `01ARZ3NDEKTSV4RRFFQ69G5F${suffix}`;
}

const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

/** The weekday of a `YYYY-MM-DD` local date (fixture helper only — never in production). */
export function dayOf(date: string): PlannedSession['day'] {
  const weekday = WEEKDAYS[new Date(`${date}T00:00:00.000Z`).getUTCDay()];
  return weekday ?? 'mon';
}

/** `date` shifted by `days` calendar days (fixture helper only). */
export function addLocalDays(date: string, days: number): string {
  const time = Date.parse(`${date}T00:00:00.000Z`) + days * 86_400_000;
  return new Date(time).toISOString().slice(0, 10);
}

/** Whole calendar days from `start` to `end` (`end - start`). */
export function daysBetweenDates(start: string, end: string): number {
  return Math.round(
    (Date.parse(`${end}T00:00:00.000Z`) - Date.parse(`${start}T00:00:00.000Z`)) / 86_400_000,
  );
}

export function clone<T>(value: T): T {
  return structuredClone(value);
}

export function snapshotJson(value: unknown): string {
  return JSON.stringify(value);
}

export function deepFreeze<T>(value: T): T {
  if (typeof value !== 'object' || value === null) {
    return value;
  }
  for (const child of Object.values(value as Record<string, unknown>)) {
    deepFreeze(child);
  }
  return Object.freeze(value);
}

/** Structural equality for plain fixture data (order-insensitive for object keys). */
export function deepEqual(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) {
    return true;
  }
  if (typeof left !== 'object' || left === null || typeof right !== 'object' || right === null) {
    return false;
  }
  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) {
      return false;
    }
    return left.every((item, index) => deepEqual(item, right[index]));
  }
  const leftRecord = left as Record<string, unknown>;
  const rightRecord = right as Record<string, unknown>;
  const leftKeys = Object.keys(leftRecord);
  if (leftKeys.length !== Object.keys(rightRecord).length) {
    return false;
  }
  return leftKeys.every(
    (key) =>
      Object.prototype.hasOwnProperty.call(rightRecord, key) &&
      deepEqual(leftRecord[key], rightRecord[key]),
  );
}

/** Throw with a clear property-failure message (fast bounded check inside loops). */
export function check(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

/* ---------------------------------------------------------------------------------------------
 * Seeded randomness (fixed seeds only — no unseeded randomness anywhere in the suite)
 * ------------------------------------------------------------------------------------------- */

export const DEFAULT_SEED = 0x5eedf04;

export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export function seedFor(index: number, salt = 0): number {
  return (DEFAULT_SEED ^ Math.imul(index + 1, 0x9e3779b1) ^ salt) >>> 0;
}

function nextInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pick<T>(rng: () => number, values: readonly T[]): T {
  return values[nextInt(rng, 0, values.length - 1)] as T;
}

function chance(rng: () => number, probability: number): boolean {
  return rng() < probability;
}

/* ---------------------------------------------------------------------------------------------
 * Static fixtures and builders
 * ------------------------------------------------------------------------------------------- */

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
  result: { distance_m: 5000, time_s: 1200, date: '2026-11-15', allOut: true },
};

export const PROFILE: FitnessProfile = {
  ...ENVELOPE,
  id: fid(91),
  results: [],
  longestRecentRunKm: 15,
  avgWeeklyKm4w: 25,
  runsPerWeek: 4,
  runDays: ['tue', 'thu', 'sat', 'sun'],
  strengthDays: ['mon', 'wed'],
  experienceMonths: 24,
  injuryHistory: 'none',
  maxHr: 180,
  restingHr: 60,
  age: 40,
};

export const GOAL: Goal = {
  ...ENVELOPE,
  id: fid(92),
  distance_m: 42195,
  time_s: 12600,
  raceDate: RACE_DATE,
};

export function plannedSession(
  index: number,
  overrides: Partial<PlannedSession> & Pick<PlannedSession, 'weekNo' | 'date' | 'slot' | 'kind'>,
): PlannedSession {
  return {
    id: fid(index),
    weekNo: overrides.weekNo,
    day: dayOf(overrides.date),
    date: overrides.date,
    slot: overrides.slot,
    kind: overrides.kind,
    title: `${overrides.kind} session`,
    plannedDistanceM: 0,
    targets: [],
    strengthTemplate: overrides.slot === 'strength' ? 'A' : null,
    templateSessionId: null,
    ...overrides,
  };
}

export function planRecord(weeks: PlanWeek[]): Plan {
  return {
    ...ENVELOPE,
    id: fid(90),
    templateId: 'marathon-2day-v1',
    version: 1,
    inputHash: 'fnv1a32:00000000',
    weeks,
  };
}

export function emptyPlan(): Plan {
  return planRecord([]);
}

export function runActivity(
  index: number,
  localDate: string,
  distanceM: number,
  paceSecPerKm: number,
  overrides: Partial<Activity> = {},
): Activity {
  const movingTimeS = Math.round((distanceM / 1000) * paceSecPerKm);
  return {
    ...ENVELOPE,
    id: fid(index),
    source: 'manual',
    startTime: `${localDate}T07:00:00.000Z`,
    localDate,
    distanceM,
    movingTimeS,
    avgHr: 140,
    maxHr: 160,
    cadence: null,
    elevationGainM: null,
    rpe: null,
    painFlag: false,
    note: null,
    plannedSessionId: null,
    fileSha256: null,
    laps: [],
    ...overrides,
  };
}

export function painEntry(severity: number, area: PainEntry['area'] = 'knee'): PainEntry {
  return { area, side: 'left', severity, effect: 'none' };
}

export function runReview(
  index: number,
  sessionDate: string,
  overrides: Partial<RunReview> = {},
): RunReview {
  return {
    ...ENVELOPE,
    id: fid(index),
    plannedSessionId: null,
    activityId: null,
    sessionDate,
    reviewedAt: NOW,
    lateByHours: 0,
    feltStrength: 3,
    rpe: 6,
    completion: 'as_planned',
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    challenges: [],
    ...overrides,
  };
}

function strengthSet(weightKg: number): StrengthSession['exercises'][number]['sets'] {
  return [1, 2, 3].map((setNo) => ({
    setNo,
    plannedReps: 5,
    plannedWeightKg: weightKg,
    reps: 5,
    weightKg,
    done: true,
  }));
}

export function sessionExercise(
  exerciseId: string,
  weightKg = 80,
): StrengthSession['exercises'][number] {
  return {
    exerciseId,
    name: exerciseId.replace(/_/g, ' '),
    skipped: false,
    skipReason: null,
    sets: strengthSet(weightKg),
  };
}

export function strengthSession(
  index: number,
  date: string,
  overrides: Partial<StrengthSession> = {},
): StrengthSession {
  return {
    ...ENVELOPE,
    id: fid(index),
    date,
    template: 'A',
    plannedSessionId: null,
    exercises: [sessionExercise('back_squat', 80)],
    ...overrides,
  };
}

export function strengthReview(
  index: number,
  date: string,
  overrides: Partial<StrengthReview> = {},
): StrengthReview {
  return {
    ...ENVELOPE,
    id: fid(index),
    plannedSessionId: null,
    date,
    template: 'A',
    exercises: [],
    strengthFeel: 3,
    rpe: 6,
    challenges: [],
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    reviewedAt: NOW,
    lateByHours: 0,
    ...overrides,
  };
}

export function followUp(
  index: number,
  strengthReviewId: string,
  date: string,
  legSoreness: number,
  overrides: Partial<NextDayFollowUp> = {},
): NextDayFollowUp {
  return {
    ...ENVELOPE,
    id: fid(index),
    strengthReviewId,
    date,
    legSoreness,
    ...overrides,
  };
}

/** A fresh evaluation context with the empty default plan. */
export function emptyContext(): EvaluateContext {
  return {
    profile: clone(PROFILE),
    goal: clone(GOAL),
    fitness: { baseline: clone(BASELINE), paces: clone(PACES) },
    plan: emptyPlan(),
    activities: [],
    strength: { sessions: [], reviews: [], followUps: [] },
    runReviews: [],
    now: NOW,
  };
}

/** A valid new activity for the `newActivity` argument checks. */
export function makeNewActivity(): Activity {
  return runActivity(58, TODAY, 5000, 350, { avgHr: 145, maxHr: 160, rpe: null });
}

/**
 * A kitchen-sink context around `NOW` that exercises rules from both ranges:
 * - R06 easy_too_fast (12-03 easy 300 s/km < easyFast - 15 = 305),
 * - R04 easy_hr_high (two easy runs above the 150 bpm ceiling),
 * - R08 pain (an activity pain flag) and R15 pain_escalation (a derived pain review),
 * - R16 challenge_pattern (four run reviews with `legs_heavy`).
 */
export function makeKitchenSinkContext(): EvaluateContext {
  const weeks: PlanWeek[] = [
    {
      weekNo: 1,
      phase: 'base',
      startDate: '2026-11-30',
      plannedKm: 20,
      isRecovery: false,
      sessions: [
        plannedSession(1, {
          weekNo: 1,
          date: '2026-12-01',
          slot: 'quality',
          kind: 'quality',
          plannedDistanceM: 8000,
          targets: [{ label: 'threshold', paceSecPerKm: 300 }],
        }),
        plannedSession(2, {
          weekNo: 1,
          date: '2026-12-03',
          slot: 'quality',
          kind: 'easy',
          plannedDistanceM: 8000,
          targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
        }),
        plannedSession(3, {
          weekNo: 1,
          date: '2026-12-06',
          slot: 'long',
          kind: 'long',
          plannedDistanceM: 4000,
          targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
        }),
      ],
    },
    {
      weekNo: 2,
      phase: 'build',
      startDate: '2026-12-07',
      plannedKm: 22,
      isRecovery: false,
      sessions: [
        plannedSession(4, {
          weekNo: 2,
          date: '2026-12-07',
          slot: 'strength',
          kind: 'strength',
          strengthTemplate: 'A',
        }),
        plannedSession(5, {
          weekNo: 2,
          date: '2026-12-08',
          slot: 'quality',
          kind: 'quality',
          plannedDistanceM: 9000,
          targets: [{ label: 'threshold', paceSecPerKm: 300 }],
        }),
        plannedSession(6, {
          weekNo: 2,
          date: '2026-12-10',
          slot: 'long',
          kind: 'long',
          plannedDistanceM: 8000,
          targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
        }),
        plannedSession(7, {
          weekNo: 2,
          date: '2026-12-12',
          slot: 'quality',
          kind: 'easy',
          plannedDistanceM: 5000,
          targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
        }),
      ],
    },
    {
      weekNo: 3,
      phase: 'build',
      startDate: '2026-12-14',
      plannedKm: 24,
      isRecovery: false,
      sessions: [
        plannedSession(8, {
          weekNo: 3,
          date: '2026-12-15',
          slot: 'quality',
          kind: 'quality',
          plannedDistanceM: 9000,
          targets: [{ label: 'threshold', paceSecPerKm: 300 }],
        }),
        plannedSession(9, {
          weekNo: 3,
          date: '2026-12-17',
          slot: 'quality',
          kind: 'easy',
          plannedDistanceM: 7000,
          targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
        }),
        plannedSession(10, {
          weekNo: 3,
          date: '2026-12-19',
          slot: 'strength',
          kind: 'strength',
          strengthTemplate: 'A',
        }),
        plannedSession(11, {
          weekNo: 3,
          date: '2026-12-20',
          slot: 'long',
          kind: 'long',
          plannedDistanceM: 8000,
          targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
        }),
      ],
    },
    {
      weekNo: 4,
      phase: 'peak',
      startDate: '2026-12-21',
      plannedKm: 20,
      isRecovery: false,
      sessions: [
        plannedSession(12, {
          weekNo: 4,
          date: '2026-12-21',
          slot: 'quality',
          kind: 'quality',
          plannedDistanceM: 8000,
          targets: [{ label: 'threshold', paceSecPerKm: 300 }],
        }),
        plannedSession(13, {
          weekNo: 4,
          date: '2026-12-24',
          slot: 'long',
          kind: 'long',
          plannedDistanceM: 7000,
          targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
        }),
        plannedSession(14, {
          weekNo: 4,
          date: '2026-12-26',
          slot: 'quality',
          kind: 'easy',
          plannedDistanceM: 5000,
          targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
        }),
      ],
    },
    {
      weekNo: 5,
      phase: 'taper',
      startDate: '2026-12-28',
      plannedKm: 16,
      isRecovery: false,
      sessions: [
        plannedSession(15, {
          weekNo: 5,
          date: '2026-12-29',
          slot: 'quality',
          kind: 'quality',
          plannedDistanceM: 8000,
          targets: [{ label: 'threshold', paceSecPerKm: 300 }],
        }),
        plannedSession(16, {
          weekNo: 5,
          date: '2027-01-02',
          slot: 'long',
          kind: 'long',
          plannedDistanceM: 8000,
          targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
        }),
      ],
    },
  ];

  const activities: Activity[] = [
    runActivity(50, '2026-12-01', 9000, 360, {
      plannedSessionId: fid(1),
      avgHr: 150,
      maxHr: 165,
      rpe: 6,
    }),
    runActivity(51, '2026-12-03', 8000, 300, {
      plannedSessionId: fid(2),
      avgHr: 160,
      maxHr: 178,
      rpe: 7,
    }),
    runActivity(52, '2026-12-05', 6000, 320, {
      avgHr: 155,
      maxHr: 170,
      rpe: 8,
      painFlag: true,
    }),
    runActivity(53, '2026-12-06', 4000, 300, {
      plannedSessionId: fid(3),
      avgHr: 160,
      maxHr: 175,
      rpe: 8,
    }),
  ];

  const runReviews: RunReview[] = [
    runReview(60, '2026-11-24', { challenges: ['legs_heavy'] }),
    runReview(61, '2026-11-28', { challenges: ['legs_heavy'] }),
    runReview(62, '2026-12-01', { challenges: ['legs_heavy'], activityId: fid(50) }),
    runReview(63, '2026-12-06', {
      challenges: ['legs_heavy'],
      painLabel: 'pain',
      pain: [painEntry(5)],
      painLevel: 'pain',
    }),
  ];

  return {
    profile: clone(PROFILE),
    goal: clone(GOAL),
    fitness: { baseline: clone(BASELINE), paces: clone(PACES) },
    plan: planRecord(weeks),
    activities,
    strength: { sessions: [], reviews: [], followUps: [] },
    runReviews,
    now: NOW,
  };
}

/* ---------------------------------------------------------------------------------------------
 * Seeded random valid cases (10,000-case property generators)
 * ------------------------------------------------------------------------------------------- */

export interface GeneratedCase {
  readonly index: number;
  readonly seed: number;
  readonly context: EvaluateContext;
  readonly newActivity: Activity | null;
  readonly existingAdjustments: readonly Adjustment[];
  readonly template: Template | null;
}

const RANDOM_EXERCISES = [
  'back_squat',
  'deadlift',
  'rdl',
  'walking_lunge',
  'leg_press',
  'glute_bridge',
  'hip_thrust',
  'hamstring_curl',
  'quad_extension',
  'calf_raise',
  'bench_press',
  'bent_row',
  'pull_up',
] as const;

const BONUS_EXERCISE = 'bulgarian_split_squat';

const REVIEW_DATES = [
  '2026-11-20',
  '2026-11-24',
  '2026-11-28',
  '2026-12-01',
  '2026-12-03',
  '2026-12-05',
  '2026-12-06',
  '2026-12-07',
] as const;

const ACTIVITY_DATES = [
  '2026-11-20',
  '2026-11-24',
  '2026-11-28',
  '2026-12-01',
  '2026-12-03',
  '2026-12-05',
  '2026-12-06',
  '2026-12-07',
] as const;

const CHALLENGE_POOL = ['legs_heavy', 'breathing', 'mental', 'other'] as const;

function randomProfile(rng: () => number): FitnessProfile {
  return {
    ...clone(PROFILE),
    longestRecentRunKm: nextInt(rng, 10, 18),
    avgWeeklyKm4w: nextInt(rng, 20, 35),
    runsPerWeek: nextInt(rng, 3, 5),
    maxHr: nextInt(rng, 165, 195),
    restingHr: nextInt(rng, 50, 70),
  };
}

function randomRunKind(rng: () => number): 'easy' | 'quality' | 'long' {
  const roll = rng();
  if (roll < 0.45) {
    return 'easy';
  }
  if (roll < 0.75) {
    return 'quality';
  }
  return 'long';
}

function randomPlan(rng: () => number): Plan {
  const weekSpecs: ReadonlyArray<{
    weekNo: number;
    startDate: string;
    phase: PlanWeek['phase'];
    offsets: readonly number[];
  }> = [
    { weekNo: 1, startDate: '2026-11-30', phase: 'base', offsets: [1, 3, 5] },
    {
      weekNo: 2,
      startDate: '2026-12-07',
      phase: pick(rng, ['base', 'build'] as const),
      offsets: [0, 1, 3, 5],
    },
    {
      weekNo: 3,
      startDate: '2026-12-14',
      phase: pick(rng, ['base', 'build', 'peak', 'taper'] as const),
      offsets: [1, 3, 5],
    },
    {
      weekNo: 4,
      startDate: '2026-12-21',
      phase: pick(rng, ['build', 'peak', 'taper'] as const),
      offsets: [0, 1, 3, 5],
    },
    {
      weekNo: 5,
      startDate: '2026-12-28',
      phase: pick(rng, ['build', 'peak', 'taper'] as const),
      offsets: [1, 3, 5],
    },
  ];

  let sessionId = 1;
  let previousTenths = 180 + nextInt(rng, 0, 60);
  const weeks: PlanWeek[] = [];

  for (let index = 0; index < weekSpecs.length; index += 1) {
    const spec = weekSpecs[index] as (typeof weekSpecs)[number];
    const isRecovery = spec.weekNo > 1 && chance(rng, 0.2);
    const tenths =
      spec.weekNo === 1
        ? 180 + nextInt(rng, 0, 60)
        : Math.max(
            60,
            Math.round(previousTenths * (isRecovery ? 0.6 + rng() * 0.2 : 0.95 + rng() * 0.1)),
          );
    previousTenths = tenths;

    const usedOffsets: number[] = [];
    for (let position = 0; position < spec.offsets.length; position += 1) {
      if (position === 0 || chance(rng, 0.8)) {
        usedOffsets.push(spec.offsets[position] as number);
      }
    }
    const sessionSpecs: Array<{ date: string; kind: 'easy' | 'quality' | 'long' | 'strength' }> =
      usedOffsets.map((offset) => ({
        date: addLocalDays(spec.startDate, offset),
        kind: randomRunKind(rng),
      }));

    if (spec.weekNo === 1 ? chance(rng, 0.5) : chance(rng, 0.8)) {
      sessionSpecs.push({
        date: addLocalDays(spec.startDate, pick(rng, spec.offsets)),
        kind: 'strength',
      });
    }
    sessionSpecs.sort((left, right) =>
      left.date < right.date ? -1 : left.date > right.date ? 1 : 0,
    );

    const nonStrengthCount = sessionSpecs.filter((entry) => entry.kind !== 'strength').length;
    const tenthsPerRun = new Array<number>(nonStrengthCount).fill(
      Math.floor(tenths / nonStrengthCount),
    );
    let remainder = tenths - tenthsPerRun.reduce((sum, value) => sum + value, 0);
    while (remainder > 0) {
      const slot = nextInt(rng, 0, nonStrengthCount - 1);
      tenthsPerRun[slot] = (tenthsPerRun[slot] as number) + 1;
      remainder -= 1;
    }

    let runIndex = 0;
    const sessions: PlannedSession[] = sessionSpecs.map((entry) => {
      if (entry.kind === 'strength') {
        return plannedSession(sessionId++, {
          weekNo: spec.weekNo,
          date: entry.date,
          slot: 'strength',
          kind: 'strength',
          strengthTemplate: pick(rng, ['A', 'B'] as const),
        });
      }
      const meters = (tenthsPerRun[runIndex++] as number) * 100;
      const kind = entry.kind;
      const targets: PlannedTarget[] =
        kind === 'quality'
          ? [{ label: 'threshold', paceSecPerKm: nextInt(rng, 300, 320) }]
          : [
              {
                label: 'easy_slow',
                paceSecPerKm: kind === 'long' ? nextInt(rng, 350, 380) : nextInt(rng, 350, 390),
              },
            ];
      return plannedSession(sessionId++, {
        weekNo: spec.weekNo,
        date: entry.date,
        slot: kind === 'long' ? 'long' : 'quality',
        kind,
        plannedDistanceM: meters,
        targets,
      });
    });

    weeks.push({
      weekNo: spec.weekNo,
      phase: spec.phase,
      startDate: spec.startDate,
      plannedKm: tenths / 10,
      isRecovery,
      sessions,
    });
  }

  return planRecord(weeks);
}

function randomActivities(rng: () => number, plan: Plan): Activity[] {
  const pastRunSessions = plan.weeks.flatMap((week) =>
    week.sessions.filter((session) => session.slot !== 'strength' && session.date <= TODAY),
  );
  const count = nextInt(rng, 0, 6);
  const activities: Activity[] = [];

  for (let index = 0; index < count; index += 1) {
    const match =
      pastRunSessions.length > 0 && chance(rng, 0.55) ? pick(rng, pastRunSessions) : undefined;
    const localDate = match === undefined ? pick(rng, ACTIVITY_DATES) : match.date;
    const avgHr = nextInt(rng, 125, 170);
    activities.push(
      runActivity(50 + index, localDate, nextInt(rng, 3000, 15000), nextInt(rng, 300, 420), {
        plannedSessionId: match === undefined ? null : match.id,
        avgHr,
        maxHr: Math.min(250, avgHr + nextInt(rng, 5, 25)),
        rpe: chance(rng, 0.5) ? nextInt(rng, 5, 9) : null,
        painFlag: chance(rng, 0.08),
      }),
    );
  }
  return activities;
}

function painBlock(
  state: 'none' | 'niggle' | 'pain',
  rng: () => number,
): Pick<RunReview, 'painLabel' | 'pain' | 'painLevel'> {
  if (state === 'none') {
    return { painLabel: 'none', pain: [], painLevel: 'none' };
  }
  if (state === 'niggle') {
    return { painLabel: 'niggle', pain: [painEntry(2)], painLevel: 'niggle' };
  }
  return { painLabel: 'pain', pain: [painEntry(nextInt(rng, 4, 8))], painLevel: 'pain' };
}

function randomRunReviews(
  rng: () => number,
  plan: Plan,
  activities: readonly Activity[],
  index: number,
  bonus: boolean,
): RunReview[] {
  if (bonus) {
    return [];
  }
  const pastRunSessions = plan.weeks.flatMap((week) =>
    week.sessions.filter((session) => session.slot !== 'strength' && session.date <= TODAY),
  );
  const reviews: RunReview[] = [];
  const count = nextInt(rng, 0, 4);

  for (let position = 0; position < count; position += 1) {
    const match =
      pastRunSessions.length > 0 && chance(rng, 0.5) ? pick(rng, pastRunSessions) : undefined;
    const sessionDate = match === undefined ? pick(rng, REVIEW_DATES) : match.date;
    const activity = activities.find((item) => item.localDate === sessionDate);
    const painRoll = rng();
    const painState = painRoll < 0.08 ? 'pain' : painRoll < 0.18 ? 'niggle' : 'none';
    const challenges = chance(rng, 0.35)
      ? [pick(rng, CHALLENGE_POOL), ...(chance(rng, 0.3) ? [pick(rng, CHALLENGE_POOL)] : [])]
      : [];
    const extra: Partial<RunReview> = {};
    if (chance(rng, 0.3)) {
      extra.legSoreness = nextInt(rng, 0, 3);
    }
    if (chance(rng, 0.08)) {
      extra.tank = 'empty';
    }
    reviews.push(
      runReview(60 + position, sessionDate, {
        plannedSessionId: match === undefined ? null : match.id,
        activityId: activity === undefined ? null : activity.id,
        feltStrength: nextInt(rng, 2, 4),
        rpe: nextInt(rng, 5, 9),
        challenges: [...new Set(challenges)],
        ...painBlock(painState, rng),
        ...extra,
      }),
    );
  }

  if (index % 8 === 0 && !bonus) {
    const sessionDate = pick(rng, ['2026-12-05', '2026-12-06', '2026-12-07'] as const);
    reviews.push(
      runReview(60 + reviews.length, sessionDate, {
        activityId: null,
        ...painBlock('pain', rng),
      }),
    );
  }
  return reviews;
}

function randomStrengthExercise(rng: () => number): StrengthExerciseReview {
  const exerciseId = pick(rng, RANDOM_EXERCISES);
  const sets = [1, 2, 3].map((setNo) => ({
    setNo,
    plannedReps: 5,
    plannedWeightKg: 80,
    reps: 5,
    weightKg: 80,
    done: true,
  }));
  const exercise: StrengthExerciseReview = { exerciseId, sets };
  if (chance(rng, 0.6)) {
    exercise.repsInReserve = nextInt(rng, 0, 4);
  }
  if (chance(rng, 0.4)) {
    exercise.extraSetsPossible = nextInt(rng, 0, 3);
  }
  if (chance(rng, 0.5)) {
    exercise.form = pick(rng, ['clean', 'ok', 'breaking_down'] as const);
  }
  if (chance(rng, 0.5)) {
    exercise.difficulty = pick(rng, ['easier', 'as_expected', 'harder'] as const);
  }
  return exercise;
}

function bonusStrengthReview(index: number, date: string): StrengthReview {
  return strengthReview(index, date, {
    strengthFeel: 4,
    rpe: 6,
    exercises: [
      {
        exerciseId: BONUS_EXERCISE,
        sets: [1, 2, 3].map((setNo) => ({
          setNo,
          plannedReps: 5,
          plannedWeightKg: 80,
          reps: 5,
          weightKg: 80,
          done: true,
        })),
        repsInReserve: 3,
        extraSetsPossible: 2,
        form: 'clean',
        difficulty: 'as_expected',
      },
    ],
  });
}

function randomStrength(
  rng: () => number,
  plan: Plan,
  bonus: boolean,
): { sessions: StrengthSession[]; reviews: StrengthReview[]; followUps: NextDayFollowUp[] } {
  const sessions: StrengthSession[] = [];
  const reviews: StrengthReview[] = [];
  const followUps: NextDayFollowUp[] = [];
  const planStrengthSessions = plan.weeks.flatMap((week) =>
    week.sessions.filter((session) => session.slot === 'strength'),
  );

  if (bonus) {
    const planStrength = planStrengthSessions[0];
    const dates = ['2026-11-24', '2026-12-01'] as const;
    for (let index = 0; index < dates.length; index += 1) {
      const date = dates[index] as string;
      sessions.push(
        strengthSession(32 + index, date, {
          plannedSessionId: planStrength === undefined ? null : planStrength.id,
          exercises: [sessionExercise(BONUS_EXERCISE, 80)],
        }),
      );
      reviews.push(bonusStrengthReview(44 + index, date));
    }
    return { sessions, reviews, followUps };
  }

  const sessionCount = nextInt(rng, 0, 2);
  const strengthDates = [
    '2026-11-18',
    '2026-11-25',
    '2026-12-01',
    '2026-12-05',
    '2026-12-07',
  ] as const;
  for (let index = 0; index < sessionCount; index += 1) {
    const date = pick(rng, strengthDates);
    const match = planStrengthSessions.find((session) => session.date === date);
    sessions.push(
      strengthSession(30 + index, date, {
        template: pick(rng, ['A', 'B'] as const),
        plannedSessionId: match === undefined ? null : match.id,
        exercises: [sessionExercise(pick(rng, RANDOM_EXERCISES), 80)],
      }),
    );
  }

  const reviewCount = nextInt(rng, 0, 2);
  const reviewDates = ['2026-11-19', '2026-11-26', '2026-12-03', '2026-12-06'] as const;
  for (let index = 0; index < reviewCount; index += 1) {
    const date = pick(rng, reviewDates);
    const match = planStrengthSessions.find((session) => session.date === date);
    const painRoll = rng();
    const painState = painRoll < 0.05 ? 'pain' : painRoll < 0.13 ? 'niggle' : 'none';
    reviews.push(
      strengthReview(42 + index, date, {
        plannedSessionId: match === undefined ? null : match.id,
        exercises: chance(rng, 0.7) ? [randomStrengthExercise(rng)] : [],
        strengthFeel: nextInt(rng, 2, 4),
        rpe: nextInt(rng, 5, 9),
        ...painBlock(painState, rng),
      }),
    );
  }

  const followUpCount = nextInt(rng, 0, 3);
  for (let index = 0; index < followUpCount; index += 1) {
    const review = reviews.length > 0 ? reviews[nextInt(rng, 0, reviews.length - 1)] : undefined;
    const date =
      review === undefined
        ? pick(rng, ['2026-11-21', '2026-11-27', '2026-12-02', '2026-12-05'] as const)
        : addLocalDays(review.date, 1);
    followUps.push(
      followUp(38 + index, review === undefined ? fid(42) : review.id, date, nextInt(rng, 0, 3)),
    );
  }

  return { sessions, reviews, followUps };
}

function randomNewActivity(rng: () => number): Activity {
  const localDate = pick(rng, ['2026-12-05', '2026-12-06', '2026-12-07'] as const);
  const avgHr = nextInt(rng, 130, 165);
  return runActivity(58, localDate, nextInt(rng, 4000, 12000), nextInt(rng, 300, 400), {
    avgHr,
    maxHr: Math.min(250, avgHr + nextInt(rng, 5, 25)),
    rpe: chance(rng, 0.5) ? nextInt(rng, 5, 9) : null,
  });
}

/** One existing accepted adjustment record (created 3 days before `NOW`). */
export function existingAdjustmentRecord(createdAt = '2026-12-04T08:00:00.000Z'): Adjustment {
  return {
    ...ENVELOPE,
    id: fid(95),
    type: 'reduce_volume',
    params: { pct: 10 },
    reason: 'Earlier accepted adjustment',
    source: 'engine',
    ruleId: 'R09',
    status: 'accepted',
    targetWeekNo: 2,
    targetSessionId: null,
    appliedAt: null,
    createdAt,
    updatedAt: createdAt,
  };
}

export function generateCase(index: number, salt = 0): GeneratedCase {
  const seed = seedFor(index, salt);
  const rng = mulberry32(seed);
  const bonus = index % 5 === 0;
  const profile = randomProfile(rng);
  const plan = randomPlan(rng);
  const activities = bonus ? [] : randomActivities(rng, plan);
  const runReviews = randomRunReviews(rng, plan, activities, index, bonus);
  const strength = randomStrength(rng, plan, bonus);
  const newActivity =
    index % 3 === 1 || (!bonus && chance(rng, 0.3)) ? randomNewActivity(rng) : null;
  const recentAdvice =
    !bonus && chance(rng, 0.25)
      ? [{ ruleId: 'R16', date: '2026-12-01', key: 'legs_heavy' }]
      : undefined;
  const existingAdjustments = !bonus && chance(rng, 0.12) ? [existingAdjustmentRecord()] : [];

  const context: EvaluateContext = {
    profile,
    goal: clone(GOAL),
    fitness: { baseline: clone(BASELINE), paces: clone(PACES) },
    plan,
    activities,
    strength,
    runReviews,
    ...(recentAdvice === undefined ? {} : { recentAdvice }),
    now: NOW,
  };

  return { index, seed, context, newActivity, existingAdjustments, template: null };
}

export function toAdjustmentContext(
  context: EvaluateContext,
  readiness: ReadinessResult,
  existingAdjustments: readonly Adjustment[] = [],
  template: Template | null = null,
): AdjustmentContext {
  return { ...context, readiness, existingAdjustments, template };
}

/* ---------------------------------------------------------------------------------------------
 * Seeded draft generators
 * ------------------------------------------------------------------------------------------- */

export const ADJUSTMENT_TYPES: readonly AdjustmentType[] = [
  'repeat_week',
  'adjust_pace',
  'swap_days',
  'reduce_volume',
  'swap_quality_for_easy',
  'add_rest_day',
  'extend_recovery',
  'strength_increase_weight',
  'strength_add_set',
  'strength_hold',
  'strength_reduce',
  'strength_move_earlier',
];

export function makeDraft(
  overrides: Partial<AdjustmentDraft> & Pick<AdjustmentDraft, 'type' | 'params'>,
): AdjustmentDraft {
  return {
    reason: `Engine proposal: ${overrides.type}`,
    ruleId: 'R09',
    source: 'engine',
    targetWeekNo: null,
    targetSessionId: null,
    ...overrides,
  };
}

export interface MutableSessionEntry {
  readonly week: PlanWeek;
  readonly session: PlannedSession;
}

export function sortedWeeks(plan: Plan): PlanWeek[] {
  return [...plan.weeks].sort((left, right) => left.weekNo - right.weekNo);
}

export function mutableSessionEntries(plan: Plan): MutableSessionEntry[] {
  const entries: MutableSessionEntry[] = [];
  for (const week of sortedWeeks(plan)) {
    for (const session of week.sessions) {
      if (session.date > TODAY && session.date <= HORIZON) {
        entries.push({ week, session });
      }
    }
  }
  return entries;
}

export function mutableRunEntries(plan: Plan): MutableSessionEntry[] {
  return mutableSessionEntries(plan).filter((entry) => entry.session.slot !== 'strength');
}

/** A guaranteed-valid `reduce_volume` draft on a mutable run session (used by sequences). */
export function simpleReduceDraft(rng: () => number, plan: Plan): AdjustmentDraft {
  const entries = mutableRunEntries(plan);
  const entry = entries.length > 0 ? pick(rng, entries) : undefined;
  if (entry === undefined) {
    return makeDraft({ type: 'reduce_volume', params: { pct: 5 }, targetWeekNo: 1 });
  }
  return makeDraft({
    type: 'reduce_volume',
    params: { pct: pick(rng, [5, 10, 15, 20] as const) },
    targetWeekNo: entry.week.weekNo,
    targetSessionId: entry.session.id,
  });
}

/** A guaranteed-valid slower-only `adjust_pace` draft on a mutable run session. */
export function simpleAdjustPaceDraft(rng: () => number, plan: Plan): AdjustmentDraft {
  const entries = mutableRunEntries(plan).filter((entry) => entry.session.targets.length > 0);
  const entry = entries.length > 0 ? pick(rng, entries) : undefined;
  if (entry === undefined) {
    return simpleReduceDraft(rng, plan);
  }
  return makeDraft({
    type: 'adjust_pace',
    params: { slowBySecondsPerKm: nextInt(rng, 5, 10), weeks: 1 },
    targetWeekNo: entry.week.weekNo,
    targetSessionId: entry.session.id,
  });
}

/** A guaranteed-valid `repeat_week` copy into a fully-future week (B-08-04 exemption case). */
export function repeatWeekDraft(rng: () => number, plan: Plan): AdjustmentDraft | null {
  const weeks = sortedWeeks(plan);
  const candidates = weeks.filter(
    (week) =>
      week.weekNo > 1 &&
      week.sessions.length > 0 &&
      week.sessions.every((session) => session.date > TODAY && session.date <= HORIZON) &&
      weeks.some((candidate) => candidate.weekNo === week.weekNo - 1),
  );
  if (candidates.length === 0) {
    return null;
  }
  const target = pick(rng, candidates);
  return makeDraft({
    type: 'repeat_week',
    params: {},
    targetWeekNo: target.weekNo,
    targetSessionId: null,
    reason: `Engine proposal: repeat week ${target.weekNo}`,
  });
}

/** A valid `swap_quality_for_easy` draft on a mutable quality session, if one exists. */
export function swapQualityDraft(rng: () => number, plan: Plan): AdjustmentDraft | null {
  const entries = mutableSessionEntries(plan).filter((entry) => entry.session.slot === 'quality');
  const entry = entries.length > 0 ? pick(rng, entries) : undefined;
  if (entry === undefined) {
    return null;
  }
  return makeDraft({
    type: 'swap_quality_for_easy',
    params: {},
    targetWeekNo: entry.week.weekNo,
    targetSessionId: entry.session.id,
  });
}

/** A seeded strength increase draft aimed at a random planned week (phase is the gate). */
export function randomStrengthIncreaseDraft(
  rng: () => number,
  plan: Plan,
  type: 'strength_increase_weight' | 'strength_add_set',
): AdjustmentDraft {
  const week = pick(rng, plan.weeks);
  const strength = week.sessions.find((session) => session.slot === 'strength');
  const params: AdjustmentDraft['params'] =
    type === 'strength_increase_weight'
      ? {
          exerciseId: pick(rng, ['back_squat', 'deadlift', 'bench_press'] as const),
          weightKg: pick(rng, [50, 52.5, 60] as const),
        }
      : { exerciseId: pick(rng, ['back_squat', 'deadlift', 'bench_press'] as const), sets: 4 };
  return makeDraft({
    type,
    params,
    ruleId: type === 'strength_increase_weight' ? 'R18' : 'R19',
    reason: `Engine proposal: ${type} week ${week.weekNo}`,
    targetWeekNo: week.weekNo,
    targetSessionId: strength === undefined ? null : strength.id,
  });
}

/** One seeded random draft covering all twelve adjustment types. */
export function randomAdjustmentDraft(rng: () => number, plan: Plan): AdjustmentDraft {
  const type = pick(rng, ADJUSTMENT_TYPES);
  const mutableEntries = mutableSessionEntries(plan);
  const mutableRuns = mutableRunEntries(plan);
  const mutableWeeks = sortedWeeks(plan).filter((week) =>
    week.sessions.some((session) => session.date > TODAY && session.date <= HORIZON),
  );
  const strengthSessions = plan.weeks.flatMap((week) =>
    week.sessions
      .filter((session) => session.slot === 'strength')
      .map((session) => ({ week, session })),
  );

  let draft: AdjustmentDraft;
  switch (type) {
    case 'reduce_volume': {
      const entry = mutableRuns.length > 0 ? pick(rng, mutableRuns) : undefined;
      draft =
        entry === undefined
          ? makeDraft({ type, params: { pct: 10 }, targetWeekNo: 1 })
          : makeDraft({
              type,
              params: { pct: pick(rng, [5, 10, 15, 20, 25, 30] as const) },
              targetWeekNo: entry.week.weekNo,
              targetSessionId: chance(rng, 0.5) ? entry.session.id : null,
            });
      break;
    }
    case 'adjust_pace': {
      const entry = mutableRuns.length > 0 ? pick(rng, mutableRuns) : undefined;
      draft =
        entry === undefined
          ? makeDraft({ type, params: { slowBySecondsPerKm: 5, weeks: 1 }, targetWeekNo: 1 })
          : makeDraft({
              type,
              params: { slowBySecondsPerKm: nextInt(rng, 5, 20), weeks: nextInt(rng, 1, 2) },
              targetWeekNo: entry.week.weekNo,
              targetSessionId: chance(rng, 0.7) ? entry.session.id : null,
            });
      break;
    }
    case 'swap_days': {
      if (mutableEntries.length >= 2) {
        const first = pick(rng, mutableEntries);
        const others = mutableEntries.filter((entry) => entry.session.id !== first.session.id);
        const second = pick(rng, others);
        draft = makeDraft({
          type,
          params: { otherSessionId: second.session.id },
          targetWeekNo: first.week.weekNo,
          targetSessionId: first.session.id,
        });
      } else {
        draft = simpleReduceDraft(rng, plan);
        draft = { ...draft, type: 'swap_days', params: {} };
      }
      break;
    }
    case 'repeat_week': {
      draft = repeatWeekDraft(rng, plan) ?? simpleReduceDraft(rng, plan);
      if (draft.type !== 'repeat_week') {
        draft = { ...draft, type: 'repeat_week', params: {} };
      }
      break;
    }
    case 'swap_quality_for_easy': {
      draft = swapQualityDraft(rng, plan) ?? simpleReduceDraft(rng, plan);
      if (draft.type !== 'swap_quality_for_easy') {
        draft = { ...draft, type: 'swap_quality_for_easy', params: {} };
      }
      break;
    }
    case 'add_rest_day': {
      const week = mutableWeeks.find((candidate) => candidate.sessions.length > 1);
      const entries = mutableEntries.filter(
        (entry) => week !== undefined && entry.week.weekNo === week.weekNo,
      );
      const entry = entries.length > 0 ? pick(rng, entries) : undefined;
      draft =
        entry === undefined
          ? { ...simpleReduceDraft(rng, plan), type: 'add_rest_day', params: {} }
          : makeDraft({
              type,
              params: {},
              targetWeekNo: entry.week.weekNo,
              targetSessionId: entry.session.id,
            });
      break;
    }
    case 'extend_recovery': {
      const week = mutableWeeks.find((candidate) => !candidate.isRecovery);
      draft =
        week === undefined
          ? { ...simpleReduceDraft(rng, plan), type: 'extend_recovery', params: {} }
          : makeDraft({ type, params: {}, targetWeekNo: week.weekNo });
      break;
    }
    case 'strength_increase_weight':
    case 'strength_add_set': {
      draft = randomStrengthIncreaseDraft(rng, plan, type);
      break;
    }
    case 'strength_hold': {
      const entry = strengthSessions.length > 0 ? pick(rng, strengthSessions) : undefined;
      draft =
        entry === undefined
          ? {
              ...simpleReduceDraft(rng, plan),
              type: 'strength_hold',
              params: { exerciseId: 'squat', weightKg: 50 },
            }
          : makeDraft({
              type,
              params: { exerciseId: 'squat', weightKg: pick(rng, [50, 60] as const) },
              targetWeekNo: entry.week.weekNo,
              targetSessionId: entry.session.id,
            });
      break;
    }
    case 'strength_reduce': {
      const entry = strengthSessions.length > 0 ? pick(rng, strengthSessions) : undefined;
      draft =
        entry === undefined
          ? {
              ...simpleReduceDraft(rng, plan),
              type: 'strength_reduce',
              params: { exerciseId: 'squat', reducePct: 5 },
            }
          : makeDraft({
              type,
              params: {
                exerciseId: 'squat',
                reducePct: pick(rng, [5, 10] as const),
              },
              targetWeekNo: entry.week.weekNo,
              targetSessionId: entry.session.id,
            });
      break;
    }
    case 'strength_move_earlier': {
      const entry = strengthSessions.length > 0 ? pick(rng, strengthSessions) : undefined;
      draft =
        entry === undefined
          ? {
              ...simpleReduceDraft(rng, plan),
              type: 'strength_move_earlier',
              params: { daysEarlier: 1 },
            }
          : makeDraft({
              type,
              params: { daysEarlier: nextInt(rng, 1, 2) },
              targetWeekNo: entry.week.weekNo,
              targetSessionId: entry.session.id,
            });
      break;
    }
    default:
      draft = simpleReduceDraft(rng, plan);
      break;
  }

  if (chance(rng, 0.06)) {
    draft = { ...draft, params: { ...draft.params, raceDate: '2027-02-15' } };
  }
  return draft;
}
