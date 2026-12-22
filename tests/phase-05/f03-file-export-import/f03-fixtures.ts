/**
 * F03 — synthetic fixtures for the FileExport acceptance suites.
 *
 * Everything here is derived from the feature card
 * (`docs/reports/phase-05/features/F03-file-export-import.md`), `DR-68`,
 * `DR-69` and the Phase-02 contracts — never from the F03 implementation.
 *
 * Determinism: the clock is injected, the instant table is fixed, no network, no
 * real health data, one fresh `IDBFactory` per test (never the
 * `fake-indexeddb/auto` global) and no sleeping on real time.
 *
 * The independent checksum implementation below is the QA bite control for
 * AC-F03-2: it is written from the spec sentence ("`'sha256:' + 64 lowercase hex`
 * of the UTF-8 SHA-256 of `JSON.stringify({ schemaVersion, collections })` with
 * object keys sorted recursively, arrays kept in stored order, no whitespace,
 * `exportedAt` and `checksum` excluded") with Node's `node:crypto`, i.e. a second
 * implementation that the module under test cannot influence. Blobs handed to
 * `importAll` are always stamped with *this* checksum, so import validation is
 * proven against an independently produced value.
 */
import { createHash } from 'node:crypto';

import Dexie from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';

import {
  createLocalAdapter,
  type LocalAdapter,
  type LocalAdapterOptions,
} from '../../../packages/storage/src/local-adapter';
import { applySchema } from '../../../packages/storage/src/schema';
import type {
  CollectionName,
  ExportBlob,
  StorageChange,
  SyncableRecord,
} from '../../../packages/storage/src/types';

/** The nine Phase-04 collections, in their contracted order (`DR-16`). */
export const BASE_COLLECTIONS = [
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

/** The five review collections, in their contracted order (`DR-67`). */
export const REVIEW_COLLECTIONS = [
  'runReviews',
  'strengthReviews',
  'followUps',
  'weeklyReviews',
  'drafts',
] as const;

/** All fourteen collections: the nine base tables, then the five review tables. */
export const ALL_COLLECTIONS = [...BASE_COLLECTIONS, ...REVIEW_COLLECTIONS] as const;

/** `STORAGE_SCHEMA_VERSION` after F02 (`DR-67`), pinned as the literal the card states. */
export const EXPORT_SCHEMA_VERSION = 2;

/** 2026-12-06T10:00:00.000Z in epoch milliseconds, without reading any clock. */
export const FIXED_MS = Date.UTC(2026, 11, 6, 10, 0, 0);

/** The injected `now()` of a fresh harness. */
export const FIXED_NOW = '2026-12-06T10:00:00.000Z';

/** A second fixed instant, one hour later, for `exportedAt` independence checks. */
export const LATER_MS = FIXED_MS + 3_600_000;

export const LATER_NOW = '2026-12-06T11:00:00.000Z';

/** Render epoch milliseconds as a millisecond-precision UTC instant. */
export function iso(ms: number): string {
  return new Date(ms).toISOString();
}

/** A deterministic, injectable clock (`now` is injected everywhere, `DR-66`). */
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

/** A fresh in-memory IndexedDB per test (never the `fake-indexeddb/auto` global). */
export function createFreshIndexedDB(): IDBFactory {
  return new IDBFactory() as unknown as IDBFactory;
}

/**
 * Dexie dependencies for a fresh factory. Dexie captures `Dexie.dependencies`
 * once at module load, so an instance built with an explicit `indexedDB` still
 * needs `IDBKeyRange` handed to it explicitly for every collection query.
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

/** An id series whose code-unit order equals its index order (`REC-0000`, …). */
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

/** Control characters that must survive export/import verbatim (storage does not sanitize). */
export const CONTROL_CHARACTERS = 'note\u0000\u0001\u0007\u001b\u001f\u007f end';

/** A 5 000-character free-text value (oversized-input boundary). */
export const LONG_TEXT = 'x'.repeat(5000);

/**
 * A unique sentinel planted in record ids and payload fields of rejected blobs.
 * Nothing the import reports may contain it: `.issues` and the message carry
 * field paths only, never record values or user data (REQ-F03-5).
 */
export const SENTINEL = 'SENTINEL-DO-NOT-LEAK-0001';

/**
 * The payload field set of each review table: nested arrays and objects plus
 * hostile free text, so a round-trip that flattens, re-orders or sanitizes a
 * review payload cannot pass (Review §8 "export/import keeps all review data").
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
    pain: [{ area: 'knee', severity: 2, note: '<script>alert(1)</script>' }],
    painLevel: 'none',
    challenges: ['low_energy', 'grip'],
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
          { setNo: 1, plannedReps: 8, plannedWeightKg: 40, reps: 8, weightKg: 40, done: true },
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
    challenges: ['low_energy', 'grip'],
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
    partial: { feltStrength: 3, rpe: 6, challenges: ['time'] },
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

/** A record for any collection: review payloads for the five review tables. */
export function makeRecordFor(
  collection: CollectionName,
  id: string,
  overrides: Partial<TestRecord> = {},
): TestRecord {
  return (REVIEW_PAYLOADS as Record<string, Record<string, unknown>>)[collection] === undefined
    ? makeRecord(id, overrides)
    : makeReviewRecord(collection, id, overrides);
}

/**
 * A test-only view of a stored record that exposes its extra own fields.
 *
 * `ExportBlob.collections` is typed with the Phase-02 envelope (`SyncableRecord`),
 * which deliberately has no index signature: review payloads and free-text extras
 * are opaque to the contract, so a suite reads them through this cast instead of
 * widening a production type.
 */
export function asTestRecord(record: SyncableRecord): TestRecord {
  return record as TestRecord;
}

// ---------------------------------------------------------------------------
// Independent canonical form and checksum (the AC-F03-2 bite control)
// ---------------------------------------------------------------------------

/**
 * Recursively sort object keys, keeping array order. Values that are not
 * objects (strings, numbers, booleans, `null`) pass through untouched, so
 * `JSON.stringify` of the result is the contracted canonical byte string.
 */
export function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((entry) => canonicalize(entry));
  }

  if (value !== null && typeof value === 'object') {
    const source = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(source).sort()) {
      sorted[key] = canonicalize(source[key]);
    }
    return sorted;
  }

  return value;
}

/** The canonical export JSON, computed independently of the module under test. */
export function independentCanonicalJson(
  blob: Pick<ExportBlob, 'schemaVersion' | 'collections'>,
): string {
  return JSON.stringify(
    canonicalize({ schemaVersion: blob.schemaVersion, collections: blob.collections }),
  );
}

/** `'sha256:' + 64 lowercase hex` over the canonical JSON, via Node's own SHA-256. */
export function independentChecksum(
  blob: Pick<ExportBlob, 'schemaVersion' | 'collections'>,
): string {
  const digest = createHash('sha256').update(independentCanonicalJson(blob), 'utf8').digest('hex');

  return `sha256:${digest}`;
}

/** The contracted checksum shape, as a regex the suites assert against. */
export const CHECKSUM_PATTERN = /^sha256:[0-9a-f]{64}$/;

// ---------------------------------------------------------------------------
// Blob construction
// ---------------------------------------------------------------------------

/** All fourteen collections, in the contracted order, defaulting to empty arrays. */
export function collectionsOf(
  partial: Partial<Record<CollectionName, SyncableRecord[]>> = {},
): Record<CollectionName, SyncableRecord[]> {
  return Object.fromEntries(
    ALL_COLLECTIONS.map((name) => [name, [...(partial[name] ?? [])]]),
  ) as Record<CollectionName, SyncableRecord[]>;
}

export interface BlobOverrides {
  schemaVersion?: number;
  exportedAt?: string;
  checksum?: string;
}

/**
 * A valid `ExportBlob` carrying an *independently* computed checksum, so a
 * suite never depends on `checksumOf` to build its own input.
 */
export function makeBlob(
  partial: Partial<Record<CollectionName, SyncableRecord[]>> = {},
  overrides: BlobOverrides = {},
): ExportBlob {
  const collections = collectionsOf(partial);
  const unsigned = {
    schemaVersion: overrides.schemaVersion ?? EXPORT_SCHEMA_VERSION,
    exportedAt: overrides.exportedAt ?? FIXED_NOW,
    collections,
  };

  return {
    ...unsigned,
    checksum: overrides.checksum ?? independentChecksum(unsigned),
  };
}

/** Total record count of a collections map. */
export function recordCount(
  collections: Partial<Record<CollectionName, SyncableRecord[]>>,
): number {
  return ALL_COLLECTIONS.reduce((total, name) => total + (collections[name]?.length ?? 0), 0);
}

/** Recompute the checksum of an exported blob after tampering with its body. */
export function restampChecksum(blob: ExportBlob): ExportBlob {
  return { ...blob, checksum: independentChecksum(blob) };
}

/**
 * Stamp an arbitrarily malformed body with a checksum that matches *it*, so a
 * structural rule (and not an accidental checksum mismatch) is what a rejection
 * case exercises. Missing keys are dropped from the canonical form exactly as
 * `JSON.stringify` drops them.
 */
export function stampBody(body: {
  schemaVersion?: unknown;
  exportedAt?: unknown;
  collections?: unknown;
}): Record<string, unknown> {
  const payload = { schemaVersion: body.schemaVersion, collections: body.collections };
  const digest = createHash('sha256')
    .update(JSON.stringify(canonicalize(payload)), 'utf8')
    .digest('hex');

  return {
    schemaVersion: body.schemaVersion,
    exportedAt: body.exportedAt ?? FIXED_NOW,
    collections: body.collections,
    checksum: `sha256:${digest}`,
  };
}

/** A JSON round-trip clone, so a snapshot can never alias live objects. */
export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** Sort a `SyncableRecord[]` by id, so assertions never depend on read order. */
export function sortById(records: SyncableRecord[]): SyncableRecord[] {
  return [...records].sort((left, right) => (left.id < right.id ? -1 : left.id > right.id ? 1 : 0));
}

// ---------------------------------------------------------------------------
// Errors and events
// ---------------------------------------------------------------------------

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

/** Read `.issues` off an unknown error without asserting its type first. */
export function issuesOf(error: unknown): readonly string[] {
  const issues = (error as { issues?: unknown } | null)?.issues;

  return Array.isArray(issues) ? (issues as string[]) : [];
}

/** The error's `name`, or a marker when it is not an object. */
export function nameOf(error: unknown): string {
  return (error as { name?: unknown } | null)?.name === undefined
    ? '<no name>'
    : String((error as { name?: unknown }).name);
}

/** The error's `message`, or an empty string when it is not an object. */
export function messageOf(error: unknown): string {
  const message = (error as { message?: unknown } | null)?.message;

  return typeof message === 'string' ? message : '';
}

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

// ---------------------------------------------------------------------------
// Harnesses
// ---------------------------------------------------------------------------

let databaseCounter = 0;

/** A unique database name, so parallel suites cannot share a database. */
export function nextDatabaseName(prefix = 'coach-qa-f03'): string {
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
  /** Subscribe a fresh `EventRecorder`; it is removed again on `dispose()`. */
  recordEvents(): EventRecorder;
  dispose(): Promise<void>;
}

/** An adapter over a fresh database, with an injected clock. */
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
    recordEvents: (): EventRecorder => {
      const recorder = createEventRecorder();
      unsubscribes.push(adapter.onChange(recorder.listener));
      return recorder;
    },
    dispose: async (): Promise<void> => {
      for (const unsubscribe of unsubscribes.splice(0)) {
        unsubscribe();
      }
      // Teardown only: lifecycle failures are reported by the F01/F02 suites, so
      // a closing problem can never mask another suite's assertion result.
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
      await Promise.all(harnesses.splice(0).map((harness) => harness.dispose()));
    },
  };
}

/**
 * A plain `Dexie` opened through `applySchema`, i.e. exactly the handle
 * `exportAll`/`importAll` take as their first argument (card §Interface
 * Contract). The suites drive the module API through this handle and read the
 * result straight off the tables, so no assertion depends on the adapter.
 */
export interface DexieHarness {
  db: Dexie;
  factory: IDBFactory;
  name: string;
  clock: Clock;
  dispose(): Promise<void>;
}

export function createDexieHarness(options: HarnessOptions = {}): DexieHarness {
  const factory = options.factory ?? createFreshIndexedDB();
  const name = options.name ?? nextDatabaseName('coach-qa-f03-db');
  const clock = createClock(options.startMs ?? FIXED_MS);
  const db = new Dexie(name, dexieDeps(factory));
  applySchema(db);

  return {
    db,
    factory,
    name,
    clock,
    dispose: async (): Promise<void> => {
      try {
        db.close();
      } catch {
        // Intentionally ignored (teardown only).
      }
      try {
        await db.delete();
      } catch {
        // Intentionally ignored (teardown only).
      }
    },
  };
}

export interface DexieHarnessRegistry {
  create(options?: HarnessOptions): DexieHarness;
  disposeAll(): Promise<void>;
}

export function createDexieHarnessRegistry(): DexieHarnessRegistry {
  const harnesses: DexieHarness[] = [];

  return {
    create: (options: HarnessOptions = {}): DexieHarness => {
      const harness = createDexieHarness(options);
      harnesses.push(harness);
      return harness;
    },
    disposeAll: async (): Promise<void> => {
      await Promise.all(harnesses.splice(0).map((harness) => harness.dispose()));
    },
  };
}

// ---------------------------------------------------------------------------
// Seeding and reading
// ---------------------------------------------------------------------------

/** Write rows straight to the tables (bulk, in insertion order, no change events). */
export async function seedDb(
  db: Dexie,
  partial: Partial<Record<CollectionName, SyncableRecord[]>>,
): Promise<void> {
  for (const name of ALL_COLLECTIONS) {
    const rows = partial[name];
    if (rows === undefined || rows.length === 0) {
      continue;
    }
    await db.table(name).bulkPut(clone(rows));
  }
}

/** Every row of all fourteen collections, read straight from the tables, id-sorted. */
export async function readDb(db: Dexie): Promise<Record<CollectionName, SyncableRecord[]>> {
  const out = {} as Record<CollectionName, SyncableRecord[]>;
  for (const name of ALL_COLLECTIONS) {
    const rows = (await db.table(name).toArray()) as SyncableRecord[];
    out[name] = sortById(rows);
  }

  return out;
}

/** Every row of all fourteen collections through the adapter (tombstones included). */
export async function readAdapter(
  adapter: LocalAdapter,
): Promise<Record<CollectionName, SyncableRecord[]>> {
  const out = {} as Record<CollectionName, SyncableRecord[]>;
  for (const name of ALL_COLLECTIONS) {
    out[name] = sortById(await adapter.read(name));
  }

  return out;
}

/** Per-collection row counts, as the "no partial write" evidence. */
export function countsOf(
  collections: Partial<Record<CollectionName, SyncableRecord[]>>,
): Record<CollectionName, number> {
  return Object.fromEntries(
    ALL_COLLECTIONS.map((name) => [name, collections[name]?.length ?? 0]),
  ) as Record<CollectionName, number>;
}

// ---------------------------------------------------------------------------
// Write-phase failure injection (AC-F03-7)
// ---------------------------------------------------------------------------

export interface WriteAttempt {
  collection: string;
  method: string;
}

export interface WriteInjection {
  /** Every write call routed through the patched tables, in call order. */
  attempts: WriteAttempt[];
  /** The error instance thrown into the write phase. */
  error: Error;
  /** Restore the untouched table prototypes. */
  restore(): void;
}

export interface InjectionOptions {
  /** Fail on the n-th write attempt (1-based), whatever collection it targets. */
  failOnAttempt?: number;
  /** Or fail on the first write to this collection. */
  failOnCollection?: CollectionName;
}

/** The write methods an import may use to store a row. */
const WRITE_METHODS = ['put', 'bulkPut', 'add', 'bulkAdd', 'update', 'delete', 'clear'] as const;

/**
 * Inject a deterministic failure into the *write phase* of an import without
 * touching production code: every table reachable from the injected `Dexie`
 * instance records its write calls and throws the caller's error on the chosen
 * attempt. Both table paths are covered — the already-materialised instances on
 * `db.tables` (reached through a `db.<collection>` property) and any table handed
 * out later by `db.table(name)` — so the injection works whichever shape the
 * import uses. The card asks for exactly this shape ("write-phase failure
 * injected on the n-th record"), so a rollback that only works for a first-write
 * failure cannot pass.
 */
export function injectWriteFailure(db: Dexie, options: InjectionOptions = {}): WriteInjection {
  const attempts: WriteAttempt[] = [];
  const error = new Error('f03 QA: injected write-phase failure');
  const patched = new Set<string>();
  const originals: { table: Record<string, unknown>; method: string; value: unknown }[] = [];
  const instance = db as unknown as { table(name: string): unknown };
  const originalTable = instance.table.bind(db);

  const patchTable = (name: string, rawTable: unknown): unknown => {
    if (patched.has(name)) {
      return rawTable;
    }
    patched.add(name);

    const table = rawTable as Record<string, unknown>;
    for (const method of WRITE_METHODS) {
      const value = table[method];
      if (typeof value !== 'function') {
        continue;
      }
      originals.push({ table, method, value });
      table[method] = (...args: unknown[]): unknown => {
        attempts.push({ collection: name, method });
        const attemptNumber = attempts.length;
        const byAttempt =
          options.failOnAttempt !== undefined && attemptNumber === options.failOnAttempt;
        const byCollection = options.failOnCollection === name;

        if (byAttempt || byCollection) {
          throw error;
        }

        return (value as (...inner: unknown[]) => unknown).apply(table, args);
      };
    }

    return table;
  };

  // Path 1: tables that already exist on the instance (`db.activities`, …).
  for (const table of db.tables) {
    patchTable(table.name, table);
  }

  // Path 2: any table materialised later through `db.table(name)`.
  instance.table = (name: string): unknown => patchTable(name, originalTable(name));

  return {
    attempts,
    error,
    restore: (): void => {
      for (const { table, method, value } of originals.splice(0)) {
        table[method] = value;
      }
      instance.table = originalTable;
      patched.clear();
    },
  };
}
