/**
 * F02 — synthetic fixtures for the review tables, the v1→v2 migration and the
 * persist-helper acceptance suites.
 *
 * Everything here is derived from the feature card
 * (`docs/reports/phase-05/features/F02-review-tables-migrations-persist.md`),
 * `DR-67` and the Phase-02 review schemas
 * (`packages/shared/src/review/schemas.ts`) — never from the F02 implementation.
 *
 * Determinism: the clock is injected, the instant table is fixed, no network, no
 * real health data, and every test gets its own `IDBFactory` so no state can leak
 * between tests (REQ-F02-9: never the `fake-indexeddb/auto` global).
 */
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';

import {
  createLocalAdapter,
  type LocalAdapter,
  type LocalAdapterOptions,
} from '../../../packages/storage/src/local-adapter';
import type { StorageChange, SyncableRecord } from '../../../packages/storage/src/types';

/** The nine Phase-02 collections, in their contracted order (DR-16). */
export const EXPECTED_BASE_COLLECTIONS = [
  'profile',
  'plans',
  'activities',
  'laps',
  'strength',
  'advice',
  'adjustments',
  'settings',
  'syncQueue',
] as const;

/** The five review collections, in the contracted order (DR-67). */
export const EXPECTED_REVIEW_COLLECTIONS = [
  'runReviews',
  'strengthReviews',
  'followUps',
  'weeklyReviews',
  'drafts',
] as const;

/** All fourteen collections: the nine base tables, then the five review tables. */
export const EXPECTED_ALL_COLLECTIONS = [
  ...EXPECTED_BASE_COLLECTIONS,
  ...EXPECTED_REVIEW_COLLECTIONS,
] as const;

/** The one contracted Dexie store index string (REQ-F02-2 / DR-67). */
export const STORE_INDEX_STRING = 'id, updatedAt, deletedAt';

/** 2026-12-06T10:00:00.000Z in epoch milliseconds, without reading any clock. */
export const FIXED_MS = Date.UTC(2026, 11, 6, 10, 0, 0);

export const FIXED_NOW = '2026-12-06T10:00:00.000Z';

/** The fixed banner text (DR-67), byte-for-byte. */
export const BANNER_TEXT =
  'Storage permission was denied. Your data stays on this device, but the browser may clear it.';

/** Render epoch milliseconds as a millisecond-precision UTC instant. */
export function iso(ms: number): string {
  return new Date(ms).toISOString();
}

/** A deterministic, injectable clock (no host clock read anywhere). */
export interface Clock {
  now(): string;
  set(ms: number): void;
  advance(ms: number): void;
  readonly reads: number;
}

class FixedClock implements Clock {
  private currentMs: number;

  private readCount = 0;

  constructor(startMs: number) {
    this.currentMs = startMs;
  }

  now = (): string => {
    this.readCount += 1;
    return iso(this.currentMs);
  };

  set(ms: number): void {
    this.currentMs = ms;
  }

  advance(ms: number): void {
    this.currentMs += ms;
  }

  get reads(): number {
    return this.readCount;
  }
}

export function createClock(startMs: number = FIXED_MS): Clock {
  return new FixedClock(startMs);
}

/**
 * A fresh in-memory IndexedDB per test (REQ-F02-9): never the
 * `fake-indexeddb/auto` global, so no test can inherit another test's data.
 */
export function createFreshIndexedDB(): IDBFactory {
  return new IDBFactory() as unknown as IDBFactory;
}

/**
 * Dexie dependencies for a fresh factory. Dexie captures `Dexie.dependencies`
 * once at module load, so an instance built with an explicit `indexedDB` still
 * needs `IDBKeyRange` handed to it explicitly for range queries.
 */
export function dexieDeps(factory: IDBFactory): {
  indexedDB: IDBFactory;
  IDBKeyRange: typeof IDBKeyRange;
} {
  return { indexedDB: factory, IDBKeyRange };
}

/** A record carrying the envelope plus opaque extra own fields. */
export interface TestRecord extends SyncableRecord {
  [extra: string]: unknown;
}

export function makeRecord(id: string, overrides: Partial<TestRecord> = {}): TestRecord {
  return {
    id,
    schemaVersion: 1,
    createdAt: '2026-12-06T09:00:00Z',
    updatedAt: '2026-12-06T09:30:00Z',
    deletedAt: null,
    ...overrides,
  };
}

/**
 * The payload field set of each review table, taken from the Phase-02 review
 * schemas (Review §5) and synthetic only. `drafts` has no Phase-02 schema — a
 * draft is caller-typed — so it carries a representative partial-review payload.
 */
export const REVIEW_PAYLOADS: Readonly<Record<string, Record<string, unknown>>> = Object.freeze({
  runReviews: {
    plannedSessionId: null,
    activityId: null,
    sessionDate: '2026-12-06',
    reviewedAt: '2026-12-06T19:30:00.000Z',
    lateByHours: 0,
    feltStrength: 3,
    rpe: 6,
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    challenges: [],
    note: 'Felt steady throughout.',
  },
  strengthReviews: {
    plannedSessionId: null,
    date: '2026-12-06',
    template: 'A',
    exercises: [
      {
        exerciseId: 'romanian_deadlift',
        skipped: false,
        sets: [
          {
            setNo: 1,
            plannedReps: 8,
            plannedWeightKg: 40,
            reps: 8,
            weightKg: 40,
            done: true,
          },
          { setNo: 2, plannedReps: 8, plannedWeightKg: 40, reps: 0, weightKg: 0, done: false },
        ],
        repsInReserve: 2,
        extraSetsPossible: 1,
        form: 'ok',
        difficulty: 'harder',
        jointDiscomfort: { area: 'knee', severity: 5 },
      },
      { exerciseId: 'plank', skipped: true, skipReason: 'time', sets: [] },
    ],
    strengthFeel: 4,
    rpe: 7,
    energyBefore: 2,
    challenges: ['low_energy', 'grip'],
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    note: 'Solid session.',
    reviewedAt: '2026-12-06T19:30:00.000Z',
    lateByHours: 1.5,
  },
  followUps: {
    strengthReviewId: '01ARZ3NDEKTSV4RRFFQ69G5FAY',
    date: '2026-12-07',
    legSoreness: 2,
    areas: ['quads', 'calves'],
  },
  weeklyReviews: {
    weekNo: 12,
    energy: 3,
    motivation: 4,
    sleepAvg: 4,
    stress: 2,
    topChallenge: 'legs_heavy',
    note: 'Week felt manageable.',
  },
  drafts: {
    target: 'runReviews',
    plannedSessionId: null,
    step: 'quick',
    partial: { feltStrength: 3, rpe: 6 },
    note: 'Half-filled draft.',
  },
});

/** A review-shaped record: the envelope plus that table's payload field set. */
export function makeReviewRecord(
  collection: string,
  id: string,
  overrides: Partial<TestRecord> = {},
): TestRecord {
  return {
    ...makeRecord(id),
    ...(REVIEW_PAYLOADS[collection] ?? {}),
    ...overrides,
  };
}

/** Ids chosen to exercise code-unit ordering: digits < upper < `_` < lower. */
export const CODE_UNIT_IDS = ['b', 'A', '0', '_', 'Z', 'a'] as const;

/** The same ids in contracted order: `id` code-unit ascending. */
export const CODE_UNIT_IDS_SORTED = ['0', 'A', 'Z', '_', 'a', 'b'] as const;

/** Script payloads that must round-trip as inert data, never as markup. */
export const XSS_PAYLOADS = [
  '<script>alert(1)</script>',
  '</script><img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  'javascript:alert(1)',
] as const;

/** Control characters that must survive verbatim (storage does not sanitize). */
export const CONTROL_CHARACTERS = 'note\u0000\u0001\u0007\u001b\u001f\u007f end';

/** A 5 000-character free-text value (oversized-input boundary). */
export const LONG_TEXT = 'x'.repeat(5000);

/**
 * Run `run` and return whatever it threw or rejected with; `undefined` when it
 * did not fail. Handles both a synchronous throw and a rejected promise.
 */
export async function captureError(run: () => unknown): Promise<unknown> {
  try {
    await run();
  } catch (error) {
    return error;
  }

  return undefined;
}

/** Deterministic event recorder with a promise that resolves on delivery. */
export interface EventRecorder {
  events: StorageChange[];
  listener: (change: StorageChange) => void;
  waitForCount(count: number): Promise<void>;
}

/**
 * Collect `onChange` events. `waitForCount` resolves as soon as the n-th event
 * arrives, so a suite never polls and never sleeps on real time.
 */
export function createEventRecorder(): EventRecorder {
  const events: StorageChange[] = [];
  const waiters: { count: number; resolve: () => void }[] = [];

  const settle = (): void => {
    for (const waiter of [...waiters]) {
      if (events.length >= waiter.count) {
        waiters.splice(waiters.indexOf(waiter), 1);
        waiter.resolve();
      }
    }
  };

  return {
    events,
    listener: (change: StorageChange): void => {
      events.push(change);
      settle();
    },
    waitForCount: (count: number): Promise<void> => {
      if (events.length >= count) {
        return Promise.resolve();
      }

      return new Promise<void>((resolve) => {
        waiters.push({ count, resolve });
      });
    },
  };
}

let databaseCounter = 0;

/** A unique database name, so parallel suites cannot share a database. */
export function nextDatabaseName(prefix = 'coach-qa-f02'): string {
  databaseCounter += 1;
  return `${prefix}-${databaseCounter}`;
}

export interface HarnessOptions {
  name?: string;
  factory?: IDBFactory;
  startMs?: number;
}

export interface AdapterHarness {
  adapter: LocalAdapter;
  factory: IDBFactory;
  name: string;
  clock: Clock;
  /** Register a subscriber that is removed again on `dispose()`. */
  subscribe(listener: (change: StorageChange) => void): () => void;
  /** Subscribe a fresh `EventRecorder` and return it. */
  recordEvents(): EventRecorder;
  dispose(): Promise<void>;
}

export function createHarness(options: HarnessOptions = {}): AdapterHarness {
  const factory = options.factory ?? createFreshIndexedDB();
  const name = options.name ?? nextDatabaseName();
  const clock = createClock(options.startMs ?? FIXED_MS);
  const adapterOptions: LocalAdapterOptions = { name, indexedDB: factory, now: clock.now };
  const adapter = createLocalAdapter(adapterOptions);
  const unsubscribes: (() => void)[] = [];

  return {
    adapter,
    factory,
    name,
    clock,
    subscribe: (listener: (change: StorageChange) => void): (() => void) => {
      const unsubscribe = adapter.onChange(listener);
      unsubscribes.push(unsubscribe);
      return unsubscribe;
    },
    recordEvents: (): EventRecorder => {
      const recorder = createEventRecorder();
      unsubscribes.push(adapter.onChange(recorder.listener));
      return recorder;
    },
    dispose: async (): Promise<void> => {
      for (const unsubscribe of unsubscribes.splice(0)) {
        unsubscribe();
      }
      // Teardown only: lifecycle failures are reported by the F01 suite, so a
      // closing problem can never mask another suite's assertion result.
      try {
        await adapter.close();
      } catch {
        // Intentionally ignored (see above).
      }
      try {
        await adapter.deleteDatabase();
      } catch {
        // Intentionally ignored (see above).
      }
    },
  };
}

export interface HarnessRegistry {
  create(options?: HarnessOptions): AdapterHarness;
  disposeAll(): Promise<void>;
}

export function createHarnessRegistry(): HarnessRegistry {
  const harnesses: AdapterHarness[] = [];

  return {
    create: (options: HarnessOptions = {}): AdapterHarness => {
      const harness = createHarness(options);
      harnesses.push(harness);
      return harness;
    },
    disposeAll: async (): Promise<void> => {
      const pending = harnesses.splice(0).map((harness) => harness.dispose());
      await Promise.all(pending);
    },
  };
}
