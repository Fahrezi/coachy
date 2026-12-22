import type Dexie from 'dexie';
import type { Table } from 'dexie';

import { STORAGE_SCHEMA_VERSION } from './schema';
import {
  COLLECTION_NAMES,
  type CollectionName,
  type ExportBlob,
  type ImportResult,
  type SyncableRecord,
} from './types';

/**
 * FileExport (`DR-68`): `exportAll` writes every collection into one JSON blob
 * carrying `schemaVersion` and a `sha256:` checksum of a canonical form, and
 * `importAll` validates the whole file, reports a dry-run summary and applies
 * all-or-nothing inside one Dexie transaction — a corrupt, truncated or
 * checksum-mismatched file changes no data at all.
 *
 * Data layer only: no network, no filesystem, no `console`, nothing leaves the
 * device. Integrity uses `globalThis.crypto.subtle` (browsers and Node 20+), so
 * no `node:crypto` import is needed (`REQ-F03-9`).
 */

/** Algorithm tag of the stored checksum (`REQ-F03-2`). */
const CHECKSUM_PREFIX = 'sha256:';

/** Exactly `sha256:` followed by 64 lowercase hex characters. */
const CHECKSUM_PATTERN = /^sha256:[0-9a-f]{64}$/;

/** Same instant grammar `local-adapter.ts` enforces (`DR-66`). */
const INSTANT_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:\d{2})$/;
const MILLIS_PER_MINUTE = 60_000;

/** Envelope instants that must always parse (`REQ-F01-4`). */
const ENVELOPE_INSTANT_FIELDS = ['createdAt', 'updatedAt'] as const;

/**
 * Fail-closed rejection of an import file.
 *
 * `issues` holds **field paths only** (for example `collections.plans[3].id`) so
 * an error can be shown or logged without ever exposing a record value.
 */
export class ImportValidationError extends Error {
  override readonly name = 'ImportValidationError' as const;

  readonly issues: readonly string[];

  constructor(issues: readonly string[]) {
    super(`storage: invalid export file (${issues.join(', ')})`);
    this.issues = Object.freeze([...issues]);
  }
}

/** Options of `importAll`; `dryRun` reports the counts without writing. */
export interface ImportOptions {
  dryRun?: boolean;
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
 *
 * Deliberately the same grammar as the private helper in `local-adapter.ts`:
 * exporting it from there (or moving it into a new module) would widen the
 * pinned public surface, and the F01 envelope rule must be enforced verbatim.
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

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Canonical key order: every plain object (including the top-level envelope
 * projection) gets its own keys sorted by code unit, arrays keep their stored
 * order, and nothing else changes. Only this makes the checksum independent of
 * insertion order, key order and platform (`REQ-F03-2`).
 */
function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortKeysDeep);
  }
  if (isPlainObject(value)) {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) {
      sorted[key] = sortKeysDeep(value[key]);
    }
    return sorted;
  }
  return value;
}

/**
 * The canonical JSON a checksum is computed over: `schemaVersion` plus
 * `collections`, keys sorted recursively, no whitespace. `exportedAt` and
 * `checksum` are excluded so re-exporting equal data yields the same value.
 */
export function canonicalExportJson(
  blob: Pick<ExportBlob, 'schemaVersion' | 'collections'>,
): string {
  return JSON.stringify(
    sortKeysDeep({ schemaVersion: blob.schemaVersion, collections: blob.collections }),
  );
}

function toHex(bytes: Uint8Array): string {
  let hex = '';
  for (const byte of bytes) {
    hex += byte.toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * `'sha256:' + 64 lowercase hex` of the UTF-8 SHA-256 of
 * `canonicalExportJson(blob)`.
 */
export async function checksumOf(
  blob: Pick<ExportBlob, 'schemaVersion' | 'collections'>,
): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (subtle === undefined) {
    // Fail closed: a runtime without Web Crypto cannot produce a verifiable file.
    throw new Error('storage: SHA-256 checksums require globalThis.crypto.subtle');
  }
  const data = new TextEncoder().encode(canonicalExportJson(blob));
  const digest = await subtle.digest('SHA-256', data);
  return `${CHECKSUM_PREFIX}${toHex(new Uint8Array(digest))}`;
}

function compareById(a: SyncableRecord, b: SyncableRecord): number {
  if (a.id < b.id) {
    return -1;
  }
  return a.id > b.id ? 1 : 0;
}

/**
 * Read every row of one store with a plain `getAll()` on its object store, the
 * same path `LocalAdapter` uses: an injected `IDBFactory` cannot carry
 * `IDBKeyRange`, and a single-store `getAll()` needs no key range (`B-05-04`).
 */
async function readCollection(db: Dexie, collection: CollectionName): Promise<SyncableRecord[]> {
  await db.open();
  const idbdb = db.backendDB();
  if (idbdb === null) {
    throw new Error('storage: local database is not open');
  }

  const rows = await new Promise<SyncableRecord[]>((resolve, reject) => {
    const store = idbdb.transaction([collection], 'readonly').objectStore(collection);
    const request: IDBRequest<SyncableRecord[]> = store.getAll();
    request.onsuccess = (): void => {
      resolve(request.result);
    };
    request.onerror = (): void => {
      reject(request.error ?? new Error('storage: local read failed'));
    };
  });

  return rows.sort(compareById);
}

/**
 * Export every collection of `db` into one `ExportBlob`.
 *
 * All fourteen `COLLECTION_NAMES` keys are present (empty arrays included),
 * records are stored verbatim (tombstones and extra own fields kept) and sorted
 * by `id` code unit, `exportedAt` is the injected `now`, and `checksum` covers
 * the canonical form (`REQ-F03-1`, `REQ-F03-2`).
 */
export async function exportAll(db: Dexie, now: string): Promise<ExportBlob> {
  const collections: Partial<Record<CollectionName, SyncableRecord[]>> = {};
  for (const name of COLLECTION_NAMES) {
    collections[name] = await readCollection(db, name);
  }

  const exported = collections as Record<CollectionName, SyncableRecord[]>;
  return {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    exportedAt: now,
    checksum: await checksumOf({
      schemaVersion: STORAGE_SCHEMA_VERSION,
      collections: exported,
    }),
    collections: exported,
  };
}

interface ValidatedExport {
  schemaVersion: number;
  exportedAt: string;
  collections: Record<CollectionName, SyncableRecord[]>;
}

/** Envelope field paths that violate the F01 rules (`REQ-F01-4`), values never named. */
function envelopeIssues(record: Record<string, unknown>): string[] {
  const issues: string[] = [];

  if (typeof record.id !== 'string' || record.id.length === 0) {
    issues.push('id');
  }

  const schemaVersion = record.schemaVersion;
  if (typeof schemaVersion !== 'number' || !Number.isInteger(schemaVersion) || schemaVersion < 1) {
    issues.push('schemaVersion');
  }

  for (const field of ENVELOPE_INSTANT_FIELDS) {
    const value = record[field];
    if (typeof value !== 'string' || parseInstantMs(value) === null) {
      issues.push(field);
    }
  }

  const deletedAt = record.deletedAt;
  if (deletedAt !== null && (typeof deletedAt !== 'string' || parseInstantMs(deletedAt) === null)) {
    issues.push('deletedAt');
  }

  return issues;
}

/**
 * Validate a whole import file **before any write** (`REQ-F03-5`): shape,
 * `schemaVersion` range (no forward migration), `exportedAt`, the full
 * fourteen-key collection map, every envelope and duplicate ids, then the
 * checksum against the recomputed canonical value. Every problem is reported as
 * a field path.
 */
async function validateExportFile(blob: unknown): Promise<ValidatedExport> {
  if (!isPlainObject(blob)) {
    throw new ImportValidationError(['blob']);
  }

  const issues: string[] = [];
  const { schemaVersion, exportedAt, checksum, collections } = blob;

  if (
    typeof schemaVersion !== 'number' ||
    !Number.isInteger(schemaVersion) ||
    schemaVersion < 1 ||
    schemaVersion > STORAGE_SCHEMA_VERSION
  ) {
    issues.push('schemaVersion');
  }

  if (typeof exportedAt !== 'string' || parseInstantMs(exportedAt) === null) {
    issues.push('exportedAt');
  }

  if (typeof checksum !== 'string' || !CHECKSUM_PATTERN.test(checksum)) {
    issues.push('checksum');
  }

  if (!isPlainObject(collections)) {
    issues.push('collections');
  } else {
    for (const key of Object.keys(collections)) {
      if (!COLLECTION_NAMES.includes(key as CollectionName)) {
        issues.push(`collections.${key}`);
      }
    }

    for (const name of COLLECTION_NAMES) {
      if (!Object.prototype.hasOwnProperty.call(collections, name)) {
        issues.push(`collections.${name}`);
        continue;
      }
      const rows = collections[name];
      if (!Array.isArray(rows)) {
        issues.push(`collections.${name}`);
        continue;
      }

      const seenIds = new Set<string>();
      for (let index = 0; index < rows.length; index += 1) {
        const path = `collections.${name}[${index}]`;
        const row: unknown = rows[index];
        if (!isPlainObject(row)) {
          issues.push(path);
          continue;
        }
        for (const field of envelopeIssues(row)) {
          issues.push(`${path}.${field}`);
        }
        if (typeof row.id === 'string' && row.id.length > 0) {
          if (seenIds.has(row.id)) {
            issues.push(`${path}.id`);
          }
          seenIds.add(row.id);
        }
      }
    }
  }

  if (issues.length > 0) {
    throw new ImportValidationError(issues);
  }

  // The body is structurally sound now, so the checksum can be recomputed and
  // compared; a tampered body is rejected here, still before any write.
  const typedCollections = collections as Record<CollectionName, SyncableRecord[]>;
  const typedVersion = schemaVersion as number;
  const recomputed = await checksumOf({
    schemaVersion: typedVersion,
    collections: typedCollections,
  });
  if (recomputed !== checksum) {
    throw new ImportValidationError(['checksum']);
  }

  return {
    schemaVersion: typedVersion,
    exportedAt: exportedAt as string,
    collections: typedCollections,
  };
}

type Tables = Record<CollectionName, Table<SyncableRecord, string>>;

function buildTables(db: Dexie): Tables {
  const tables: Partial<Tables> = {};
  for (const name of COLLECTION_NAMES) {
    tables[name] = db.table<SyncableRecord, string>(name);
  }
  return tables as Tables;
}

function instantMs(value: string): number {
  // Rows written through the adapter always parse; a hand-inserted row falls back
  // to "oldest" so the imported record wins instead of crashing the import.
  return parseInstantMs(value) ?? Number.NEGATIVE_INFINITY;
}

/**
 * Count (and optionally apply) every record of a validated file.
 *
 * Rules (`REQ-F03-3`): no stored row → `added`; later incoming `updatedAt` →
 * `deleted` when the incoming record is a tombstone, else `updated`; earlier or
 * equal → `skipped`. The four counters always sum to the record count.
 */
async function applyRecords(
  tables: Tables,
  collections: Record<CollectionName, SyncableRecord[]>,
  write: boolean,
  result: ImportResult,
): Promise<void> {
  result.added = 0;
  result.updated = 0;
  result.deleted = 0;
  result.skipped = 0;

  for (const name of COLLECTION_NAMES) {
    const table = tables[name];
    for (const record of collections[name]) {
      const stored = await table.get(record.id);
      if (stored === undefined) {
        result.added += 1;
        if (write) {
          await table.put(record);
        }
        continue;
      }

      if (instantMs(record.updatedAt) > instantMs(stored.updatedAt)) {
        if (record.deletedAt === null) {
          result.updated += 1;
        } else {
          result.deleted += 1;
        }
        if (write) {
          await table.put(record);
        }
        continue;
      }

      result.skipped += 1;
    }
  }
}

/**
 * Import a validated file: dry-run counts, or one all-or-nothing transaction.
 *
 * Validation runs first and touches nothing, so a corrupt or mismatched file can
 * never mutate data. A write-phase failure rejects the `db.transaction` scope,
 * which rolls every write of this import back before the error is re-thrown
 * (`REQ-F03-6`). No change event is emitted by either path.
 */
export async function importAll(
  db: Dexie,
  blob: unknown,
  options?: ImportOptions,
): Promise<ImportResult> {
  const file = await validateExportFile(blob);
  const tables = buildTables(db);
  const result: ImportResult = { added: 0, updated: 0, deleted: 0, skipped: 0 };
  const dryRun = options?.dryRun === true;

  if (dryRun) {
    // Read-only scope: the dry run cannot write even by accident.
    await db.transaction('r', COLLECTION_NAMES, async () => {
      await applyRecords(tables, file.collections, false, result);
    });
    return result;
  }

  await db.transaction('rw', COLLECTION_NAMES, async () => {
    await applyRecords(tables, file.collections, true, result);
  });
  return result;
}
