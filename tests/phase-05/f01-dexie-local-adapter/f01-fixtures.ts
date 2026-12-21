/**
 * F01 — synthetic fixtures for the `LocalAdapter` acceptance suites.
 *
 * Everything here is derived from the feature card
 * (`docs/reports/phase-05/features/F01-dexie-local-adapter.md`) and `DR-66`,
 * never from the implementation.
 *
 * Determinism (card §Required Test Coverage — Determinism): the clock is
 * injected, the instant table is fixed, no network, no real health data, and
 * every test gets its own `IDBFactory` so no state can leak between tests
 * (REQ-F01-9: never the `fake-indexeddb/auto` global).
 */
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';

import {
  createLocalAdapter,
  type LocalAdapter,
  type LocalAdapterOptions,
} from '../../../packages/storage/src/local-adapter';
import type { StorageChange, SyncableRecord } from '../../../packages/storage/src/types';

/** The nine contracted Phase-4 collections, in the Phase-02 order (`DR-16`). */
export const EXPECTED_COLLECTIONS = [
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

/**
 * The five review tables F02 appends (DR-03, DR-67), in the contracted order.
 * Kept separate from `EXPECTED_COLLECTIONS` on purpose: `STORAGE_STORES_BY_VERSION[1]`
 * stays the nine Phase-4 names while `COLLECTION_NAMES` widens to all fourteen.
 */
export const EXPECTED_REVIEW_COLLECTIONS = [
  'runReviews',
  'strengthReviews',
  'followUps',
  'weeklyReviews',
  'drafts',
] as const;

/** The fourteen contracted collections: the nine Phase-4 names then the five review tables. */
export const ALL_COLLECTIONS = [...EXPECTED_COLLECTIONS, ...EXPECTED_REVIEW_COLLECTIONS] as const;

/** The one contracted Dexie store index string (REQ-F01-1 / `DR-66`). */
export const STORE_INDEX_STRING = 'id, updatedAt, deletedAt';

/** 2026-12-06T10:00:00.000Z in epoch milliseconds, without reading any clock. */
export const FIXED_MS = Date.UTC(2026, 11, 6, 10, 0, 0);

export const FIXED_NOW = '2026-12-06T10:00:00.000Z';

/** Render epoch milliseconds as a millisecond-precision UTC instant. */
export function iso(ms: number): string {
  return new Date(ms).toISOString();
}

/** A deterministic, injectable clock (REQ-F01-4/REQ-F01-5: `now` is injected). */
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
 * A fresh in-memory IndexedDB per test (REQ-F01-9): never the
 * `fake-indexeddb/auto` global, so no test can inherit another test's data.
 * `fake-indexeddb`'s `IDBFactory` is structurally the DOM `IDBFactory` the
 * adapter option is typed with; the double cast keeps the DOM type at call sites.
 */
export function createFreshIndexedDB(): IDBFactory {
  return new IDBFactory() as unknown as IDBFactory;
}

/**
 * Dexie dependencies for a fresh factory.
 *
 * Dexie captures `Dexie.dependencies` once, at module load, from the global
 * scope; a database built explicitly with `{ indexedDB: factory }` inherits that
 * capture, so in Node its `IDBKeyRange` stays `undefined` and any `where(...)`
 * range query (or a `count()` routed through `Collection`) throws
 * `MissingAPIError`. Patching a global would depend on import order, so every
 * Dexie instance a suite builds is given both deps explicitly. `IDBKeyRange` is
 * stateless — no database is shared (REQ-F01-9 forbids the
 * `fake-indexeddb/auto` global database, not the constructor).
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

/** `count` ids whose code-unit order equals their index order (`REC-0000`, …). */
export function makeIdSeries(count: number, prefix = 'REC'): string[] {
  return Array.from(
    { length: count },
    (_value, index) => `${prefix}-${String(index).padStart(4, '0')}`,
  );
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
 * did not fail. Handles both a synchronous throw and a rejected promise, so a
 * suite never depends on an implementation detail of `async` methods.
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
 * arrives, so a suite never polls and never sleeps on real time; if an event is
 * never delivered the awaiting test times out and fails.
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
export function nextDatabaseName(prefix = 'coach-qa-f01'): string {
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
      // Teardown only: lifecycle failures are reported by the AC-F01-13 suite,
      // so a closing problem can never mask another suite's assertion result.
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

/** A registry that tears every harness of one test file down after each test. */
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
