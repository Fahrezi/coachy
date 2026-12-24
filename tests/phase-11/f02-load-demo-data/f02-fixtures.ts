/**
 * Phase 11 F02 — shared fixtures for the "Load demo data" button acceptance suite
 * (F02 card REQ-F02-1..REQ-F02-10; DR-129..DR-135; DR-132 A–F).
 *
 * Deterministic: one fixed seed, one injected clock instant, one timezone, an in-memory
 * recording `StorageAdapter` double (no Dexie, no fake-indexeddb, no network, no host clock).
 *
 * The expected dataset is recomputed through the public `@coach/shared` barrel with the
 * contract inputs (`DEMO_SEED`, the Monday 12 weeks before the local date of `services.now()`
 * in `services.timeZone`, `weeks: 12`) — nothing is copied out of the F02 implementation.
 */
import { vi } from 'vitest';

import {
  DEMO_SEED,
  demoDatasetCounts,
  generateDemoData,
  mondayOfWeek,
  toLocalDate,
  type DemoData,
  type DemoDataCounts,
  type GenerateDemoDataInput,
} from '@coach/shared';
import {
  COLLECTION_NAMES,
  type CollectionName,
  type ExportBlob,
  type ImportResult,
  type ListQuery,
  type StorageAdapter,
  type SyncableRecord,
} from '@coach/storage';

import type { AppServices } from '../../../apps/web/src/app/services';

/** Fixed injected clock instant: 2026-12-06T05:00:00Z = Sunday 2026-12-06 in Asia/Jakarta. */
export const NOW = '2026-12-06T05:00:00.000Z';
export const TIME_ZONE = 'Asia/Jakarta';

/** The same instant near the Sunday/Monday boundary across the two zones. */
export const NOW_TZ_EDGE = '2026-12-06T20:00:00.000Z';
export const UTC_ZONE = 'UTC';

export const WEEKS = 12;

/**
 * Monday 12 weeks before the Monday-start week of the local date of `NOW` in `Asia/Jakarta`:
 * local date 2026-12-06 (Sunday) → Monday 2026-11-30 → minus 84 days = 2026-09-07.
 */
export const EXPECTED_START_DATE = '2026-09-07';

/**
 * `NOW_TZ_EDGE` is 2026-12-07 in Asia/Jakarta (Monday → start 2026-09-14) and 2026-12-06 in
 * UTC (Sunday → start 2026-09-07): the two zones fall in different Monday-start weeks.
 */
export const EXPECTED_EDGE_START_DATE = '2026-09-14';
export const EXPECTED_UTC_START_DATE = '2026-09-07';

export const XSS_IMG = '<img src=x onerror=alert(1)>';
export const XSS_PAYLOAD = '<script>alert(1)</script>';

/** An existing record id distinct from every generated demo id. */
export const EXISTING_ID = '01ARZ3NDEKTSV4RRFFQ69G5FAV';

/** The ten collections the loader writes (REQ-F02-4; DR-132 D). */
export const DEMO_COLLECTIONS: readonly CollectionName[] = Object.freeze([
  'profile',
  'plans',
  'activities',
  'laps',
  'strength',
  'settings',
  'runReviews',
  'strengthReviews',
  'followUps',
  'weeklyReviews',
]);

/** Collections the loader must never write (REQ-F02-10). */
export const NON_DEMO_COLLECTIONS: readonly CollectionName[] = Object.freeze([
  'advice',
  'adjustments',
  'drafts',
  'syncQueue',
]);

/** The eight contracted additive translation keys (REQ-F02-9). */
export const DEMO_TRANSLATION_KEYS = [
  'demoDataHeading',
  'demoDataIntro',
  'demoDataButton',
  'demoDataConfirm',
  'demoDataConfirmButton',
  'demoDataCancel',
  'demoDataStatus',
  'demoDataError',
] as const;

const DAY_MS = 86_400_000;

/** Civil-calendar add (UTC arithmetic only, never the host timezone). */
export function addDays(localDate: string, days: number): string {
  const [year, month, day] = localDate.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day) + days * DAY_MS).toISOString().slice(0, 10);
}

/**
 * The contracted start date: the Monday 12 weeks before the local date of `now` in
 * `timeZone`, through the shared date helpers (REQ-F02-4).
 */
export function expectedStartDate(now = NOW, timeZone = TIME_ZONE, weeks = WEEKS): string {
  return addDays(mondayOfWeek(toLocalDate(now, timeZone)), -7 * weeks);
}

let cachedDefault: DemoData | undefined;

/** The expected 12-week demo dataset for the fixed clock and timezone. */
export function expectedDemoData(startDate = EXPECTED_START_DATE): DemoData {
  if (startDate === EXPECTED_START_DATE) {
    cachedDefault ??= generateDemoData({ seed: DEMO_SEED, startDate, weeks: WEEKS });
    return cachedDefault;
  }
  return generateDemoData({ seed: DEMO_SEED, startDate, weeks: WEEKS });
}

/** The generator inputs the loader is contracted to use (for a given start date). */
export function expectedInput(startDate = EXPECTED_START_DATE): GenerateDemoDataInput {
  return { seed: DEMO_SEED, startDate, weeks: WEEKS };
}

/** The expected loaded counts for the fixed dataset. */
export function expectedCounts(data: DemoData = expectedDemoData()): DemoDataCounts {
  return demoDatasetCounts(data);
}

/** Every collection the loader writes, with every expected record. */
export function expectedWritesByCollection(
  data: DemoData = expectedDemoData(),
): Record<CollectionName, SyncableRecord[]> {
  const byCollection = {} as Record<CollectionName, SyncableRecord[]>;
  for (const collection of COLLECTION_NAMES) {
    byCollection[collection] = [];
  }

  const asRecord = (record: unknown): SyncableRecord => record as SyncableRecord;

  byCollection.profile.push(asRecord(data.profile), asRecord(data.goal));
  byCollection.plans.push(asRecord(data.plan));
  byCollection.activities.push(...data.activities.map(asRecord));
  byCollection.laps.push(...data.laps.map(asRecord));
  byCollection.strength.push(...data.strengthSessions.map(asRecord));
  byCollection.settings.push(asRecord(data.settings));
  byCollection.runReviews.push(...data.runReviews.map(asRecord));
  byCollection.strengthReviews.push(...data.strengthReviews.map(asRecord));
  byCollection.followUps.push(...data.followUps.map(asRecord));
  byCollection.weeklyReviews.push(...data.weeklyReviews.map(asRecord));

  return byCollection;
}

/** Total writes one full load performs across the ten collections. */
export function expectedWriteTotal(data: DemoData = expectedDemoData()): number {
  return Object.values(expectedWritesByCollection(data)).reduce(
    (sum, records) => sum + records.length,
    0,
  );
}

/** Deterministic order for record comparisons: ascending id. */
export function sortById<T extends { readonly id: string }>(records: readonly T[]): T[] {
  return [...records].sort((left, right) => left.id.localeCompare(right.id));
}

/** One generic existing record envelope (not valid data, merely a stored record). */
export function makeExistingRecord(
  id: string = EXISTING_ID,
  overrides: Partial<SyncableRecord> = {},
): SyncableRecord {
  return {
    id,
    schemaVersion: 1,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    ...overrides,
  };
}

export interface WriteCall {
  readonly collection: CollectionName;
  readonly record: SyncableRecord;
}

export interface ListCall {
  readonly collection: CollectionName;
  readonly query?: ListQuery;
}

export interface ReadCall {
  readonly collection: CollectionName;
  readonly id: string;
}

export interface DeleteCall {
  readonly collection: CollectionName;
  readonly id: string;
}

export interface AdapterCalls {
  readonly read: number;
  readonly write: number;
  readonly list: number;
  readonly delete: number;
  readonly export: number;
  readonly import: number;
}

export interface AdapterHarness {
  readonly adapter: StorageAdapter;
  /** Successful writes in call order. */
  readonly writes: WriteCall[];
  /** Every write attempt (including failed attempts) in call order. */
  readonly writeAttempts: WriteCall[];
  readonly lists: ListCall[];
  readonly reads: ReadCall[];
  readonly deletes: DeleteCall[];
  readonly calls: AdapterCalls;
  seed(collection: CollectionName, records: readonly SyncableRecord[]): void;
  records(collection: CollectionName): SyncableRecord[];
  recordCount(collection: CollectionName): number;
  totalRecords(): number;
  writeCountByCollection(): Record<string, number>;
  setWriteFailure(failure: ((call: WriteCall, attemptIndex: number) => Error | null) | null): void;
  setListFailure(
    failure: ((collection: CollectionName, query?: ListQuery) => Error | null) | null,
  ): void;
  setListGate(gate: Promise<void> | null): void;
  setWriteGate(gate: Promise<void> | null): void;
}

function cloneRecord<T extends SyncableRecord>(record: T): T {
  return JSON.parse(JSON.stringify(record)) as T;
}

function emptyExportBlob(): ExportBlob {
  const collections = {} as Record<CollectionName, SyncableRecord[]>;
  for (const collection of COLLECTION_NAMES) {
    collections[collection] = [];
  }
  return {
    schemaVersion: 2,
    exportedAt: NOW,
    checksum: `sha256:${'0'.repeat(64)}`,
    collections,
  };
}

/**
 * A recording in-memory `StorageAdapter` double (`write` upserts by id, `list` honours
 * `limit`, `offset`, `ids` and `includeDeleted`). No Dexie, no IndexedDB, no network.
 */
export function createFakeAdapter(
  seedRecords: Partial<Record<CollectionName, readonly SyncableRecord[]>> = {},
): AdapterHarness {
  const store = {} as Record<CollectionName, Map<string, SyncableRecord>>;
  for (const collection of COLLECTION_NAMES) {
    store[collection] = new Map();
  }

  const writes: WriteCall[] = [];
  const writeAttempts: WriteCall[] = [];
  const lists: ListCall[] = [];
  const reads: ReadCall[] = [];
  const deletes: DeleteCall[] = [];
  const calls = { read: 0, write: 0, list: 0, delete: 0, export: 0, import: 0 };

  let writeFailure: ((call: WriteCall, attemptIndex: number) => Error | null) | null = null;
  let listFailure: ((collection: CollectionName, query?: ListQuery) => Error | null) | null = null;
  let listGate: Promise<void> | null = null;
  let writeGate: Promise<void> | null = null;
  let writeAttemptIndex = 0;

  function seed(collection: CollectionName, records: readonly SyncableRecord[]): void {
    for (const record of records) {
      store[collection].set(record.id, cloneRecord(record));
    }
  }

  for (const [collection, records] of Object.entries(seedRecords)) {
    if (records !== undefined) {
      seed(collection as CollectionName, records);
    }
  }

  const adapter: StorageAdapter = {
    async read(collection: CollectionName, id: string): Promise<SyncableRecord | null> {
      calls.read += 1;
      reads.push({ collection, id });
      const record = store[collection].get(id);
      return record === undefined ? null : cloneRecord(record);
    },
    async write(collection: CollectionName, record: SyncableRecord): Promise<void> {
      calls.write += 1;
      writeAttemptIndex += 1;
      const call: WriteCall = { collection, record };
      writeAttempts.push(call);
      const failure = writeFailure?.(call, writeAttemptIndex) ?? null;
      if (failure !== null) {
        throw failure;
      }
      if (writeGate !== null) {
        await writeGate;
      }
      store[collection].set(record.id, cloneRecord(record));
      writes.push(call);
    },
    async list(collection: CollectionName, query?: ListQuery): Promise<SyncableRecord[]> {
      calls.list += 1;
      lists.push({ collection, ...(query === undefined ? {} : { query }) });
      const failure = listFailure?.(collection, query) ?? null;
      if (failure !== null) {
        throw failure;
      }
      if (listGate !== null) {
        await listGate;
      }
      let rows = [...store[collection].values()];
      if (query?.includeDeleted !== true) {
        rows = rows.filter((record) => record.deletedAt === null);
      }
      if (query?.ids !== undefined) {
        const allowed = new Set(query.ids);
        rows = rows.filter((record) => allowed.has(record.id));
      }
      const offset = query?.offset ?? 0;
      rows = rows.slice(offset);
      if (query?.limit !== undefined) {
        rows = rows.slice(0, query.limit);
      }
      return rows.map(cloneRecord);
    },
    async delete(collection: CollectionName, id: string): Promise<void> {
      calls.delete += 1;
      deletes.push({ collection, id });
      store[collection].delete(id);
    },
    async export(): Promise<ExportBlob> {
      calls.export += 1;
      return emptyExportBlob();
    },
    async import(): Promise<ImportResult> {
      calls.import += 1;
      return { added: 0, updated: 0, deleted: 0, skipped: 0 };
    },
    onChange: () => () => undefined,
  };

  return {
    adapter,
    writes,
    writeAttempts,
    lists,
    reads,
    deletes,
    calls,
    seed,
    records(collection: CollectionName): SyncableRecord[] {
      return [...store[collection].values()];
    },
    recordCount(collection: CollectionName): number {
      return store[collection].size;
    },
    totalRecords(): number {
      return COLLECTION_NAMES.reduce((sum, collection) => sum + store[collection].size, 0);
    },
    writeCountByCollection(): Record<string, number> {
      const counts: Record<string, number> = {};
      for (const call of writes) {
        counts[call.collection] = (counts[call.collection] ?? 0) + 1;
      }
      return counts;
    },
    setWriteFailure(failure) {
      writeFailure = failure;
    },
    setListFailure(failure) {
      listFailure = failure;
    },
    setListGate(gate) {
      listGate = gate;
    },
    setWriteGate(gate) {
      writeGate = gate;
    },
  };
}

/** Injected `AppServices` bundle with the fixed clock and zone (overridable per test). */
export function makeServices(
  input: AdapterHarness | StorageAdapter,
  overrides: Partial<Pick<AppServices, 'now' | 'timeZone'>> = {},
): AppServices {
  const adapter = 'adapter' in input ? input.adapter : input;
  return {
    adapter,
    now: overrides.now ?? ((): string => NOW),
    timeZone: overrides.timeZone ?? TIME_ZONE,
  };
}

/** Spies on every console method; restored by `vi.restoreAllMocks()` in the test's afterEach. */
export function spyOnConsole(): ReturnType<typeof vi.spyOn>[] {
  return (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
    vi.spyOn(console, method),
  );
}
