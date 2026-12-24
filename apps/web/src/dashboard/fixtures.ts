import {
  activitySchema,
  adjustmentSchema,
  adviceSchema,
  fitnessProfileSchema,
  goalSchema,
  planSchema,
  runReviewSchema,
  type Activity,
  type Adjustment,
  type AdjustmentType,
  type Advice,
  type FitnessProfile,
  type Goal,
  type Plan,
  type RunReview,
} from '@coach/shared';
import type { StorageAdapter, StorageChange } from '@coach/storage';

import type { AppServices } from '../app/services';

/**
 * Test fixtures for the F03 colocated tests (never imported by app code).
 *
 * `TEST_NOW` is Sunday 2026-12-06 12:00 in `Asia/Jakarta`; the fixture plan has four completed
 * weeks, the current week (with a session today) and one future week, and one 25 km activity in
 * the last 7 days, so the engine's R01 (volume jump → `reduce_volume` proposal) and R09 (fueling
 * reminder) fire deterministically.
 */
export const TEST_NOW = '2026-12-06T05:00:00.000Z';
export const TEST_TIME_ZONE = 'Asia/Jakarta';
export const TEST_TODAY = '2026-12-06';

/** A canonical 26-character ULID for a fixture record (digits only after the prefix). */
export function sid(value: number): string {
  return `01J${'0'.repeat(19)}${String(value).padStart(4, '0')}`;
}

function envelope(
  id: string,
  at = TEST_NOW,
): {
  id: string;
  schemaVersion: 1;
  createdAt: string;
  updatedAt: string;
  deletedAt: null;
} {
  return { id, schemaVersion: 1, createdAt: at, updatedAt: at, deletedAt: null };
}

export function makeProfile(overrides: Partial<FitnessProfile> = {}): FitnessProfile {
  return fitnessProfileSchema.parse({
    ...envelope(sid(1), '2026-11-01T02:00:00.000Z'),
    results: [{ distance_m: 5000, time_s: 1200, date: '2026-11-20', allOut: true }],
    longestRecentRunKm: 12,
    avgWeeklyKm4w: 25,
    runsPerWeek: 3,
    runDays: ['tue', 'thu', 'sun'],
    strengthDays: ['mon'],
    experienceMonths: 24,
    injuryHistory: 'none',
    ...overrides,
  });
}

export function makeGoal(overrides: Partial<Goal> = {}): Goal {
  return goalSchema.parse({
    ...envelope(sid(2), '2026-11-01T02:00:00.000Z'),
    distance_m: 42195,
    time_s: 14400,
    raceDate: '2027-04-01',
    ...overrides,
  });
}

export interface PlanFixtureOptions {
  readonly id?: string;
  readonly version?: number;
  readonly todaySession?: boolean;
  /** The past quality session of the current week (R02 fires while it has no activity). */
  readonly qualitySession?: boolean;
  readonly createdAt?: string;
  readonly updatedAt?: string;
}

function week(
  weekNo: number,
  startDate: string,
  sessions: readonly {
    readonly id: string;
    readonly date: string;
    readonly day: 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
    readonly slot: 'quality' | 'long';
    readonly kind: string;
    readonly title: string;
    readonly plannedDistanceM: number;
    readonly targets: readonly { readonly label: string; readonly paceSecPerKm: number }[];
  }[],
  plannedKm: number,
  isRecovery = false,
): {
  weekNo: number;
  phase: 'base' | 'build' | 'peak' | 'taper';
  startDate: string;
  plannedKm: number;
  isRecovery: boolean;
  sessions: readonly {
    id: string;
    weekNo: number;
    day: 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
    date: string;
    slot: 'quality' | 'long';
    kind: string;
    title: string;
    plannedDistanceM: number;
    targets: readonly { label: string; paceSecPerKm: number }[];
    strengthTemplate: null;
    templateSessionId: null;
  }[];
} {
  return {
    weekNo,
    phase: 'build',
    startDate,
    plannedKm,
    isRecovery,
    sessions: sessions.map((session) => ({
      ...session,
      weekNo,
      strengthTemplate: null,
      templateSessionId: null,
    })),
  };
}

function longRun(
  id: string,
  date: string,
  day: 'sat' | 'sun',
  plannedDistanceM: number,
): {
  id: string;
  date: string;
  day: 'sat' | 'sun';
  slot: 'long';
  kind: string;
  title: string;
  plannedDistanceM: number;
  targets: readonly { label: string; paceSecPerKm: number }[];
} {
  return {
    id,
    date,
    day,
    slot: 'long',
    kind: 'long',
    title: 'Long run',
    plannedDistanceM,
    targets: [{ label: 'easy', paceSecPerKm: 360 }],
  };
}

export function makePlan(options: PlanFixtureOptions = {}): Plan {
  const today = options.todaySession ?? true;
  const quality = options.qualitySession ?? true;
  const currentWeekSessions = [
    ...(quality
      ? [
          {
            id: sid(110),
            date: '2026-12-05',
            day: 'sat' as const,
            slot: 'quality' as const,
            kind: 'interval',
            title: 'Intervals',
            plannedDistanceM: 8000,
            targets: [{ label: 'interval', paceSecPerKm: 300 }],
          },
        ]
      : []),
    ...(today
      ? [
          {
            id: sid(111),
            date: TEST_TODAY,
            day: 'sun' as const,
            slot: 'long' as const,
            kind: 'easy',
            title: 'Easy shakeout',
            plannedDistanceM: 6000,
            targets: [
              { label: 'easy', paceSecPerKm: 360 },
              { label: 'marathon', paceSecPerKm: 330 },
            ],
          },
        ]
      : []),
  ];

  return planSchema.parse({
    ...envelope(options.id ?? sid(3), options.createdAt ?? '2026-11-01T02:00:00.000Z'),
    ...(options.updatedAt === undefined ? {} : { updatedAt: options.updatedAt }),
    templateId: 'marathon-2day-v1',
    version: options.version ?? 1,
    inputHash: 'hash-v1',
    weeks: [
      week(1, '2026-11-02', [longRun(sid(101), '2026-11-07', 'sat', 20000)], 20),
      week(2, '2026-11-09', [longRun(sid(102), '2026-11-14', 'sat', 20000)], 20),
      week(3, '2026-11-16', [longRun(sid(103), '2026-11-21', 'sat', 20000)], 20),
      week(4, '2026-11-23', [longRun(sid(104), '2026-11-28', 'sat', 20000)], 20),
      week(5, '2026-11-30', currentWeekSessions, 20),
      week(
        6,
        '2026-12-07',
        [
          {
            id: sid(120),
            date: '2026-12-09',
            day: 'wed',
            slot: 'quality',
            kind: 'interval',
            title: 'Intervals',
            plannedDistanceM: 8000,
            targets: [{ label: 'interval', paceSecPerKm: 300 }],
          },
          longRun(sid(121), '2026-12-13', 'sun', 12000),
        ],
        20,
      ),
      week(7, '2026-12-14', [longRun(sid(130), '2026-12-20', 'sun', 15000)], 15),
    ],
  });
}

export function makeActivity(overrides: Partial<Activity> = {}): Activity {
  return activitySchema.parse({
    ...envelope(sid(200), '2026-12-02T23:00:00.000Z'),
    source: 'manual',
    startTime: '2026-12-02T23:00:00.000Z',
    localDate: '2026-12-02',
    distanceM: 25000,
    movingTimeS: 9000,
    avgHr: 142,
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
  });
}

/**
 * An 8 km run on the 2026-12-05 quality-session date: it matches the planned quality session
 * (no missed-session advice) and is far below the volume-jump and long-run thresholds, so the
 * engine stays quiet with it as the only activity.
 */
export function makeMatchedActivity(): Activity {
  return makeActivity({
    id: sid(201),
    startTime: '2026-12-05T23:00:00.000Z',
    localDate: '2026-12-05',
    distanceM: 8000,
    movingTimeS: 2400,
    avgHr: null,
    maxHr: null,
  });
}

export function makeRunReview(overrides: Partial<RunReview> = {}): RunReview {
  return runReviewSchema.parse({
    ...envelope(sid(300), '2026-12-02T23:30:00.000Z'),
    plannedSessionId: null,
    activityId: sid(200),
    sessionDate: '2026-12-02',
    reviewedAt: '2026-12-02T23:30:00.000Z',
    lateByHours: 0,
    feltStrength: 3,
    rpe: 6,
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    challenges: [],
    ...overrides,
  });
}

export function makeAdvice(overrides: Partial<Advice> = {}): Advice {
  return adviceSchema.parse({
    ...envelope(sid(400), '2026-12-06T05:00:00.000Z'),
    source: 'engine',
    ruleId: 'R01',
    severity: 'warn',
    message: 'The last 7 days covered 25.0 km, above your recent weekly average.',
    date: TEST_TODAY,
    plannedSessionId: null,
    activityId: null,
    ...overrides,
  });
}

export function makeAdjustment(
  type: AdjustmentType,
  overrides: Partial<Adjustment> = {},
): Adjustment {
  return adjustmentSchema.parse({
    ...envelope(sid(500), '2026-12-06T05:00:00.000Z'),
    type,
    params:
      type === 'reduce_volume'
        ? { pct: 10 }
        : type === 'adjust_pace'
          ? { slowBySecondsPerKm: 10 }
          : { exerciseId: 'squat', weightKg: 60 },
    reason: 'The last 7 days covered more than 110% of the recent weekly average.',
    source: 'engine',
    ruleId: 'R01',
    status: 'proposed',
    targetWeekNo: 6,
    targetSessionId: null,
    appliedAt: null,
    ...overrides,
  });
}

export interface FakeAdapter {
  readonly adapter: StorageAdapter;
  readonly rows: Map<string, Record<string, unknown>[]>;
  readonly writes: { readonly collection: string; readonly id: string }[];
  emit(change: {
    readonly collection: string;
    readonly id: string;
    readonly type: 'write' | 'delete';
  }): void;
  seed(collection: string, record: object): void;
}

export interface FakeAdapterOptions {
  /** Fail every write with this error. */
  readonly failWrites?: Error;
  /** Fail every list/read with this error. */
  readonly failReads?: Error;
}

/** An in-memory `StorageAdapter` with write recording, `onChange` fan-out and failure switches. */
export function createFakeAdapter(options: FakeAdapterOptions = {}): FakeAdapter {
  const rows = new Map<string, Record<string, unknown>[]>();
  const listeners = new Set<(change: StorageChange) => void>();
  const writes: { readonly collection: string; readonly id: string }[] = [];

  function table(collection: string): Record<string, unknown>[] {
    const existing = rows.get(collection);
    if (existing !== undefined) {
      return existing;
    }
    const created: Record<string, unknown>[] = [];
    rows.set(collection, created);
    return created;
  }

  function emit(change: {
    readonly collection: string;
    readonly id: string;
    readonly type: 'write' | 'delete';
  }): void {
    for (const listener of [...listeners]) {
      listener(change as StorageChange);
    }
  }

  const adapter = {
    read: async (collection: string, id: string) => {
      if (options.failReads !== undefined) {
        throw options.failReads;
      }
      return table(collection).find((row) => row['id'] === id) ?? null;
    },
    list: async (collection: string) => {
      if (options.failReads !== undefined) {
        throw options.failReads;
      }
      return table(collection).filter((row) => row['deletedAt'] === null);
    },
    write: async (collection: string, record: object) => {
      if (options.failWrites !== undefined) {
        throw options.failWrites;
      }
      const row = record as { readonly id: string };
      const records = table(collection);
      const index = records.findIndex((entry) => entry['id'] === row.id);
      if (index === -1) {
        records.push({ ...record });
      } else {
        records[index] = { ...record };
      }
      writes.push({ collection, id: row.id });
      emit({ collection, id: row.id, type: 'write' });
    },
    delete: async (collection: string, id: string) => {
      if (options.failWrites !== undefined) {
        throw options.failWrites;
      }
      const records = table(collection);
      const index = records.findIndex((row) => row['id'] === id);
      if (index !== -1) {
        records[index] = { ...records[index], deletedAt: TEST_NOW } as Record<string, unknown>;
      }
      emit({ collection, id, type: 'delete' });
    },
    export: async () => ({
      schemaVersion: 2,
      exportedAt: TEST_NOW,
      checksum: `sha256:${'0'.repeat(64)}`,
      collections: {},
    }),
    import: async () => ({ added: 0, updated: 0, deleted: 0, skipped: 0 }),
    onChange: (listener: (change: StorageChange) => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  } as unknown as StorageAdapter;

  return {
    adapter,
    rows,
    writes,
    emit,
    seed(collection, record) {
      table(collection).push({ ...record } as Record<string, unknown>);
    },
  };
}

export interface SeededServiceOptions extends FakeAdapterOptions {
  readonly profile?: FitnessProfile | null;
  readonly goal?: Goal | null;
  readonly plan?: Plan | null;
  readonly activities?: readonly Activity[];
  readonly runReviews?: readonly RunReview[];
  readonly advice?: readonly Advice[];
  readonly adjustments?: readonly Adjustment[];
  readonly now?: () => string;
}

export interface SeededServices {
  readonly services: AppServices;
  readonly fake: FakeAdapter;
}

/** A complete `AppServices` over a fake adapter seeded with the fixture records. */
export function createSeededServices(options: SeededServiceOptions = {}): SeededServices {
  const fake = createFakeAdapter(options);
  const profile = options.profile === undefined ? makeProfile() : options.profile;
  const goal = options.goal === undefined ? makeGoal() : options.goal;
  const plan = options.plan === undefined ? makePlan() : options.plan;

  if (options.profile !== null) {
    fake.seed('profile', profile ?? makeProfile());
  }
  if (options.goal !== null) {
    fake.seed('profile', goal ?? makeGoal());
  }
  if (options.plan !== null) {
    fake.seed('plans', plan ?? makePlan());
  }
  for (const activity of options.activities ?? [makeActivity()]) {
    fake.seed('activities', activity);
  }
  for (const review of options.runReviews ?? []) {
    fake.seed('runReviews', review);
  }
  for (const advice of options.advice ?? []) {
    fake.seed('advice', advice);
  }
  for (const adjustment of options.adjustments ?? []) {
    fake.seed('adjustments', adjustment);
  }

  return {
    services: {
      adapter: fake.adapter,
      now: options.now ?? (() => TEST_NOW),
      timeZone: TEST_TIME_ZONE,
    },
    fake,
  };
}
