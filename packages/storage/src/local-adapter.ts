import Dexie, { type DexieOptions, type Table } from 'dexie';

import type { StorageAdapter } from './adapter';
import { exportAll, importAll } from './file-export';
import { applySchema, STORAGE_DB_NAME } from './schema';
import {
  COLLECTION_NAMES,
  type CollectionName,
  type ExportBlob,
  type ImportResult,
  type ListQuery,
  type StorageChange,
  type SyncableRecord,
} from './types';

/** Upper bound of `ListQuery.limit` (`DR-66`). */
const MAX_LIST_LIMIT = 10_000;

/** Same grammar `mergeRecords` parses, so nothing stored here is unmergeable. */
const INSTANT_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:\d{2})$/;
const MILLIS_PER_MINUTE = 60_000;

const QUERY_FIELDS = ['ids', 'updatedSince', 'includeDeleted', 'limit', 'offset'] as const;
const ENVELOPE_INSTANT_FIELDS = ['createdAt', 'updatedAt'] as const;

export interface LocalAdapterOptions {
  name?: string;
  indexedDB?: IDBFactory;
  now?: () => string;
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  }
  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
}

/**
 * Parse an ISO-8601 instant with an explicit designator (`Z` or a numeric
 * offset) into epoch milliseconds, or `null` when the string is not a
 * calendar-valid instant. Timezone-independent (UTC accessors only).
 */
function parseInstantMs(value: string): number | null {
  const match = INSTANT_PATTERN.exec(value);
  if (match === null) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = match[6] === undefined ? 0 : Number(match[6]);

  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    return null;
  }
  if (hour > 23 || minute > 59 || second > 59) {
    return null;
  }

  const designator = match[8] ?? '';
  let offsetMinutes = 0;
  if (designator !== 'Z') {
    const offsetHour = Number(designator.slice(1, 3));
    const offsetMinute = Number(designator.slice(4, 6));
    if (offsetHour > 23 || offsetMinute > 59) {
      return null;
    }
    offsetMinutes = (designator.startsWith('-') ? -1 : 1) * (offsetHour * 60 + offsetMinute);
  }

  const fraction = match[7] ?? '';
  const millisecond = fraction === '' ? 0 : Number(`${fraction}000`.slice(0, 3));

  const instant = new Date(0);
  instant.setUTCFullYear(year, month - 1, day);
  instant.setUTCHours(hour, minute, second, millisecond);
  const ms = instant.getTime();

  return Number.isNaN(ms) ? null : ms - offsetMinutes * MILLIS_PER_MINUTE;
}

/** A fail-closed error that names the offending field path and never its value. */
function invalidField(path: string, expectation: string): RangeError {
  return new RangeError(`storage: invalid ${path} (${expectation})`);
}

function assertCollection(collection: CollectionName): void {
  if (!COLLECTION_NAMES.includes(collection)) {
    // A collection name is a closed-set identifier, never record data, so naming
    // it is safe and makes the programming error diagnosable.
    throw new RangeError(
      `storage: unknown collection "${String(collection)}" (expected one of COLLECTION_NAMES)`,
    );
  }
}

/** Envelope guard: runs before any write, `DR-66`. */
function assertEnvelope(value: unknown): asserts value is SyncableRecord {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw invalidField('record', 'expected a record object');
  }

  const candidate = value as Record<string, unknown>;

  if (typeof candidate.id !== 'string' || candidate.id.length === 0) {
    throw invalidField('record.id', 'expected a non-empty string');
  }

  const schemaVersion = candidate.schemaVersion;
  if (typeof schemaVersion !== 'number' || !Number.isInteger(schemaVersion) || schemaVersion < 1) {
    throw invalidField('record.schemaVersion', 'expected an integer >= 1');
  }

  for (const field of ENVELOPE_INSTANT_FIELDS) {
    const raw = candidate[field];
    if (typeof raw !== 'string' || parseInstantMs(raw) === null) {
      throw invalidField(`record.${field}`, 'expected an ISO-8601 instant');
    }
  }

  const deletedAt = candidate.deletedAt;
  if (deletedAt !== null && (typeof deletedAt !== 'string' || parseInstantMs(deletedAt) === null)) {
    throw invalidField('record.deletedAt', 'expected null or an ISO-8601 instant');
  }
}

function isIntegerInRange(value: unknown, min: number, max: number): boolean {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

/** Strict query guard: unknown keys and invalid values both fail closed. */
function assertListQuery(query: ListQuery | undefined): ListQuery {
  if (query === undefined) {
    return {};
  }
  if (typeof query !== 'object' || query === null || Array.isArray(query)) {
    throw invalidField('query', 'expected an object');
  }

  const candidate = query as Record<string, unknown>;
  for (const key of Object.keys(candidate)) {
    if (!(QUERY_FIELDS as readonly string[]).includes(key)) {
      throw invalidField(`query.${key}`, 'unknown filter');
    }
  }

  const { ids, updatedSince, includeDeleted, limit, offset } = candidate;

  if (ids !== undefined) {
    if (!Array.isArray(ids) || ids.some((id) => typeof id !== 'string')) {
      throw invalidField('query.ids', 'expected an array of strings');
    }
  }
  if (updatedSince !== undefined) {
    if (typeof updatedSince !== 'string' || parseInstantMs(updatedSince) === null) {
      throw invalidField('query.updatedSince', 'expected an ISO-8601 instant');
    }
  }
  if (includeDeleted !== undefined && typeof includeDeleted !== 'boolean') {
    throw invalidField('query.includeDeleted', 'expected a boolean');
  }
  if (limit !== undefined && !isIntegerInRange(limit, 0, MAX_LIST_LIMIT)) {
    throw invalidField('query.limit', `expected an integer in 0..${MAX_LIST_LIMIT}`);
  }
  if (offset !== undefined && !isIntegerInRange(offset, 0, Number.MAX_SAFE_INTEGER)) {
    throw invalidField('query.offset', 'expected an integer >= 0');
  }

  return query;
}

function compareById(a: SyncableRecord, b: SyncableRecord): number {
  if (a.id < b.id) {
    return -1;
  }
  return a.id > b.id ? 1 : 0;
}

/**
 * Read every row of one store with a plain `getAll()` on its object store.
 *
 * An injected `IDBFactory` cannot carry `IDBKeyRange` (they are unrelated
 * globals, and `LocalAdapterOptions` deliberately injects only the factory),
 * while Dexie's collection layer refuses to build a query without it. A
 * single-store `getAll()` needs no key range at all and returns exactly the
 * structured-cloned records Dexie would, so the two collection scans take this
 * path. Writes, `get` and the schema still run through Dexie.
 */
function readAllRows(idbdb: IDBDatabase, collection: CollectionName): Promise<SyncableRecord[]> {
  return new Promise((resolve, reject) => {
    const store = idbdb.transaction([collection], 'readonly').objectStore(collection);
    const request: IDBRequest<SyncableRecord[]> = store.getAll();
    request.onsuccess = (): void => {
      resolve(request.result);
    };
    request.onerror = (): void => {
      reject(request.error ?? new Error('storage: local read failed'));
    };
  });
}

/**
 * `StorageAdapter` over Dexie/IndexedDB: the fourteen collections (nine base
 * tables plus the five review tables), upsert by `id`, soft delete, fail-closed
 * list filters and one change event per committed mutation.
 *
 * `now` is injected so timestamps are exact and the module stays deterministic.
 */
export class LocalAdapter implements StorageAdapter {
  readonly #db: Dexie;
  readonly #now: () => string;
  readonly #listeners: Array<(change: StorageChange) => void> = [];
  #queue: Promise<void> = Promise.resolve();

  constructor(options: LocalAdapterOptions = {}) {
    this.#now = options.now ?? (() => new Date().toISOString());

    const dexieOptions: DexieOptions = {};
    const indexedDB: IDBFactory | undefined =
      options.indexedDB ?? (globalThis as { indexedDB?: IDBFactory }).indexedDB;
    if (indexedDB !== undefined) {
      dexieOptions.indexedDB = indexedDB;
    }

    this.#db = new Dexie(options.name ?? STORAGE_DB_NAME, dexieOptions);
    applySchema(this.#db);
  }

  read(collection: CollectionName, id: string): Promise<SyncableRecord | null>;
  read(collection: CollectionName): Promise<SyncableRecord[]>;
  async read(
    collection: CollectionName,
    id?: string,
  ): Promise<SyncableRecord | null | SyncableRecord[]> {
    assertCollection(collection);

    if (id === undefined) {
      const rows = await readAllRows(await this.#open(), collection);
      return rows.sort(compareById);
    }

    if (typeof id !== 'string') {
      throw invalidField('id', 'expected a string');
    }
    const row = await this.#table(collection).get(id);
    return row ?? null;
  }

  async write(collection: CollectionName, record: SyncableRecord): Promise<void> {
    assertCollection(collection);
    assertEnvelope(record);

    // Spread keeps every extra own field (review payloads) verbatim.
    const stored: SyncableRecord = { ...record };
    await this.#mutate(async () => {
      await this.#table(collection).put(stored);
      this.#emit({ collection, id: stored.id, type: 'write' });
    });
  }

  async list(collection: CollectionName, query?: ListQuery): Promise<SyncableRecord[]> {
    assertCollection(collection);
    const filters = assertListQuery(query);

    const idSet = filters.ids === undefined ? null : new Set(filters.ids);
    const sinceMs =
      filters.updatedSince === undefined ? null : parseInstantMs(filters.updatedSince);
    const includeDeleted = filters.includeDeleted === true;

    const rows = (await readAllRows(await this.#open(), collection)).filter((row) => {
      if (idSet !== null && !idSet.has(row.id)) {
        return false;
      }
      if (!includeDeleted && row.deletedAt !== null) {
        return false;
      }
      if (sinceMs !== null) {
        const updatedMs = parseInstantMs(row.updatedAt);
        if (updatedMs === null || updatedMs < sinceMs) {
          return false;
        }
      }
      return true;
    });

    rows.sort(compareById);

    const offset = filters.offset ?? 0;
    if (filters.limit === undefined) {
      return rows.slice(offset);
    }
    return rows.slice(offset, offset + filters.limit);
  }

  async delete(collection: CollectionName, id: string): Promise<void> {
    assertCollection(collection);
    if (typeof id !== 'string') {
      throw invalidField('id', 'expected a string');
    }
    const table = this.#table(collection);

    await this.#mutate(async () => {
      const existing = await table.get(id);
      if (existing === undefined || existing.deletedAt !== null) {
        return;
      }
      const stamp = this.#now();
      await table.put({ ...existing, deletedAt: stamp, updatedAt: stamp });
      this.#emit({ collection, id, type: 'delete' });
    });
  }

  /**
   * Export every collection into one blob (`REQ-F03-8`): the whole local
   * database as JSON with `schemaVersion` and a `sha256:` checksum.
   */
  async export(): Promise<ExportBlob> {
    return exportAll(this.#db, this.#now());
  }

  /**
   * Import a blob written by `export`. Never a dry run here: the adapter contract
   * has no options, so the default summary is applied all-or-nothing.
   */
  async import(blob: ExportBlob): Promise<ImportResult> {
    return importAll(this.#db, blob);
  }

  onChange(cb: (change: StorageChange) => void): () => void {
    // A list, not a set: registering the same callback twice delivers twice and
    // each unsubscribe removes exactly its own registration.
    this.#listeners.push(cb);
    let active = true;
    return () => {
      if (!active) {
        return;
      }
      active = false;
      const index = this.#listeners.indexOf(cb);
      if (index !== -1) {
        this.#listeners.splice(index, 1);
      }
    };
  }

  async close(): Promise<void> {
    // Keep autoOpen so the adapter re-opens on the next operation.
    this.#db.close({ disableAutoOpen: false });
  }

  async deleteDatabase(): Promise<void> {
    this.#db.close({ disableAutoOpen: false });
    await this.#db.delete({ disableAutoOpen: false });
  }

  /** Open (or reuse) the connection and hand back the raw IndexedDB handle. */
  async #open(): Promise<IDBDatabase> {
    await this.#db.open();
    const idbdb = this.#db.backendDB();
    if (idbdb === null) {
      throw new Error('storage: local database is not open');
    }
    return idbdb;
  }

  #table(collection: CollectionName): Table<SyncableRecord, string> {
    return this.#db.table<SyncableRecord, string>(collection);
  }

  /** Serialize mutations so commits and their events keep call order. */
  #mutate(task: () => Promise<void>): Promise<void> {
    const run = this.#queue.then(task, task);
    this.#queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  /** Listener isolation: never rethrows into the caller and never logs. */
  #emit(change: StorageChange): void {
    for (const listener of [...this.#listeners]) {
      try {
        listener(change);
      } catch {
        // A throwing listener cannot fail the operation or the other listeners.
      }
    }
  }
}

/** Factory kept next to the class so callers never need `new`-syntax details. */
export function createLocalAdapter(options?: LocalAdapterOptions): LocalAdapter {
  return new LocalAdapter(options);
}
