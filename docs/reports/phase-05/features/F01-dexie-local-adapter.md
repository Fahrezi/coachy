# F01 — Dexie schema and `LocalAdapter` over the nine base collections

## Goal
Make `packages/storage` a working local database: a Dexie schema module (v1 = the nine contracted
collections, extensible migration registry) and a `LocalAdapter` that implements the Phase-02
`StorageAdapter` contract with read/write/list/soft-delete/`onChange`, proven with fake-indexeddb
tests. `export`/`import` stay explicitly unsupported here (F03 delivers FileExport). No review tables,
no persist banner in this feature.

## Spec References
- `COACH_APP_BUILD_PLAN_V2.md` Phase 4 prompt sentences 1, 3 (partially), 4, 5.
- `DR-03` (review tables belong to this phase, but F02), `DR-16` (storage structural typing,
  dependency posture), `DR-65` (dependency decisions), `DR-66` (contract defaults this card fixes).
- Phase-02 F10 contracts: `packages/storage/src/{types,adapter,merge}.ts` — reused verbatim.

## Requirements
- **REQ-F01-1 — module & factory.** `src/schema.ts` exports `STORAGE_DB_NAME` (`'coach-app'`),
  `STORAGE_SCHEMA_VERSION` (**`1`**), `STORAGE_STORES_BY_VERSION` (frozen `Record<number,
  Record<CollectionName, string>>`; version `1` = all nine `COLLECTION_NAMES`, each store string
  exactly `'id, updatedAt, deletedAt'`), `applySchema(db: Dexie): void`.
  `src/migrations.ts` exports `STORAGE_MIGRATIONS` (frozen registry `Record<number,
  (tx: Transaction) => void | Promise<void>>`; **empty at v1**) and `applyMigrations` is *not*
  exported (the registry is consumed by `applySchema`).
  `src/local-adapter.ts` exports `class LocalAdapter implements StorageAdapter` and
  `createLocalAdapter(options?: LocalAdapterOptions): LocalAdapter` with
  `LocalAdapterOptions = { name?: string; indexedDB?: IDBFactory; now?: () => string }`
  (defaults `STORAGE_DB_NAME`, `globalThis.indexedDB`, `() => new Date().toISOString()`), plus
  `close(): Promise<void>` and `deleteDatabase(): Promise<void>` (not part of `StorageAdapter`).
- **REQ-F01-2 — schema application.** `applySchema` registers every version `1..STORAGE_SCHEMA_VERSION`
  in ascending order with `db.version(n).stores(STORAGE_STORES_BY_VERSION[n])` and chains
  `.upgrade(fn)` when `STORAGE_MIGRATIONS[n]` exists; calling it twice on the same `Dexie` instance is
  idempotent. No collection may be dropped, renamed or reordered by any version.
- **REQ-F01-3 — `read`.** `read(collection, id)` → the stored record (**including a tombstone**) or
  `null` when absent. `read(collection)` → every record of that collection (tombstones included),
  sorted by `id` code-unit ascending. A collection name outside `COLLECTION_NAMES` throws
  `RangeError` naming `collection` (never a silent `[]`/`null`).
- **REQ-F01-4 — `write`.** Upsert by `id` (second write replaces; never two rows with one id). Envelope
  validation before any write, each violation a `RangeError` naming the field path and **never** the
  value: `id` non-empty string, `schemaVersion` integer `>= 1`, `createdAt`/`updatedAt` valid ISO-8601
  instants (millisecond- or second-precision, `Z` or numeric offset, calendar-valid),
  `deletedAt` `null` or a valid instant. Additional own properties of the record are preserved
  verbatim on read (round-trip fidelity for review payloads). Exactly one `onChange` event per commit.
- **REQ-F01-5 — `delete` (soft).** Existing live row → sets `deletedAt` **and** `updatedAt` to the
  same `now()` instant, keeps every other field; one `{type:'delete'}` event. Missing id → no-op
  (no throw, no event, no row created). Already-tombstoned row → no-op, timestamps unchanged,
  no event.
- **REQ-F01-6 — `list`.** Filters, all optional: `ids` (set membership; `[]` → empty result),
  `updatedSince` (valid instant; **inclusive** `>=`, compared as instants, not raw strings),
  `includeDeleted` (**default `false`** = tombstones excluded), `limit` (integer `0..10_000`),
  `offset` (integer `>= 0`). Order: `id` code-unit ascending, **then** `offset`, **then** `limit`.
  Invalid value → `RangeError` naming `query.<field>`; an unknown key → `RangeError` naming
  `query.<key>` (strict). No query → every live record, sorted by `id`.
- **REQ-F01-7 — `onChange`.** `onChange(cb)` returns an idempotent unsubscribe; no event is delivered
  after it. Exactly one event `{ collection, id, type }` per committed `write` (`'write'`) or applied
  soft delete (`'delete'`), delivered after the commit, in commit order per adapter instance. A
  throwing listener must not fail the operation nor suppress other listeners and must not be logged
  with record data (no `console`, no rethrow into the caller).
- **REQ-F01-8 — export/import placeholders.** Both members throw `Error` with message exactly
  `STORAGE_FILE_EXPORT_PENDING` (exported const). They never return a partial `ExportBlob`, never
  write. F03 replaces them and updates these pins.
- **REQ-F01-9 — test hygiene.** Colocated tests under `src/` use Vitest + `fake-indexeddb` with a
  **fresh `IDBFactory` per test** (no `fake-indexeddb/auto` global import, no cross-test state) and
  delete their databases on teardown.
- **REQ-F01-10 — dependency & import posture.** `packages/storage/package.json` gains exactly
  `dependencies: { dexie }` (4.x line) and `devDependencies: { fake-indexeddb }` (6.x line, dev-only);
  no peer/optional, no other key change. `src/**` imports only `dexie`, `fake-indexeddb` (tests only)
  and relative modules — no `@coach/*`, no `node:*`, no `zod`. `packages/storage/tsconfig.json` gains
  exactly `"lib": ["ES2022", "DOM"]`; every other line byte-identical.
- **REQ-F01-11 — no cross-feature scope.** No review-table names, no `navigator.storage`/persist code,
  no `file-export.ts`, no `apps/web` change in this feature.

## Scope In
`packages/storage/src/{schema,migrations,local-adapter,index}{,.test}.ts`,
`packages/storage/package.json`, `packages/storage/tsconfig.json`, `pnpm-lock.yaml`.

## Scope Out
The five review tables and `CollectionName` widening (F02); `navigator.storage.persist()` helper and
Settings banner (F02); `file-export.ts`, real `export`/`import`, checksum, import validation (F03);
any `apps/web` change; any root config/script; `@coach/shared` link; `zod`; cross-tab sync.

## Interface Contract
```ts
// src/schema.ts
export const STORAGE_DB_NAME = 'coach-app';
export const STORAGE_SCHEMA_VERSION = 1;
export const STORAGE_STORES_BY_VERSION: Readonly<Record<number, Readonly<Record<CollectionName, string>>>>;
export function applySchema(db: Dexie): void;

// src/migrations.ts
export const STORAGE_MIGRATIONS: Readonly<Record<number, (tx: Transaction) => void | Promise<void>>>;

// src/local-adapter.ts
export interface LocalAdapterOptions { name?: string; indexedDB?: IDBFactory; now?: () => string }
export class LocalAdapter implements StorageAdapter {
  constructor(options?: LocalAdapterOptions);
  read(collection: CollectionName, id: string): Promise<SyncableRecord | null>;
  read(collection: CollectionName): Promise<SyncableRecord[]>;
  write(collection: CollectionName, record: SyncableRecord): Promise<void>;
  list(collection: CollectionName, query?: ListQuery): Promise<SyncableRecord[]>;
  delete(collection: CollectionName, id: string): Promise<void>;
  export(): Promise<ExportBlob>;   // throws STORAGE_FILE_EXPORT_PENDING until F03
  import(blob: ExportBlob): Promise<ImportResult>; // throws STORAGE_FILE_EXPORT_PENDING until F03
  onChange(cb: (change: StorageChange) => void): () => void;
  close(): Promise<void>;
  deleteDatabase(): Promise<void>;
}
export function createLocalAdapter(options?: LocalAdapterOptions): LocalAdapter;
export const STORAGE_FILE_EXPORT_PENDING = 'FileExport is delivered in Phase 5 F03';
```
`src/index.ts` gains three relative re-export lines (`./schema`, `./migrations`, `./local-adapter`)
and keeps `./types`, `./adapter`, `./merge`. Predicted runtime surface **3 → 11** names
(existing `COLLECTION_NAMES`, `mergeRecords`, `isTombstone` + `STORAGE_DB_NAME`,
`STORAGE_SCHEMA_VERSION`, `STORAGE_STORES_BY_VERSION`, `STORAGE_MIGRATIONS`, `applySchema`,
`LocalAdapter`, `createLocalAdapter`, `STORAGE_FILE_EXPORT_PENDING`); QA reports it **as measured**
and the `src` file set is exactly **14** files (8 existing + 6 new).

## Allowed Files
- `packages/storage/package.json`
- `packages/storage/tsconfig.json`
- `packages/storage/src/schema.ts`, `packages/storage/src/schema.test.ts`
- `packages/storage/src/migrations.ts`, `packages/storage/src/migrations.test.ts`
- `packages/storage/src/local-adapter.ts`, `packages/storage/src/local-adapter.test.ts`
- `packages/storage/src/index.ts`, `packages/storage/src/index.test.ts`
- `pnpm-lock.yaml`
- QA-owned (never edited by the developer): `tests/f01/workspace-contract.test.mjs`,
  `tests/f01/lib.mjs` (only if the DR-06 helper needs the storage entries),
  `tests/f04/dependency-contract.test.mjs`, `tests/phase-02/f10-storage-adapter-and-merge/**`,
  `tests/phase-05/vitest.config.ts`, `tests/phase-05/f01-dexie-local-adapter/**` — extensions
  pre-authorized by `DR-69`; report per-assertion diffs.

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F01-1 | `LocalAdapter` satisfies `StorageAdapter` and `pnpm typecheck` passes; a `tsc` probe rejects a missing member | `index.test.ts` type pin + QA `f01-typecheck` |
| AC-F01-2 | `STORAGE_DB_NAME='coach-app'`, `STORAGE_SCHEMA_VERSION=1`, v1 stores = exactly the nine `COLLECTION_NAMES` with `'id, updatedAt, deletedAt'` | `schema.test.ts` + QA `f01-schema` |
| AC-F01-3 | `applySchema` is idempotent and registers version 1 once; object identity/order of `COLLECTION_NAMES` unchanged | `schema.test.ts` |
| AC-F01-4 | CRUD round-trip in all nine collections: write → `read(id)` deep-equal; `read(collection)` sorted by `id` | `local-adapter.test.ts` + QA `f01-crud` |
| AC-F01-5 | `read` of a missing id → `null`; tombstone readable; unknown collection → `RangeError` naming `collection` | `local-adapter.test.ts` + QA `f01-read` |
| AC-F01-6 | `write` validation matrix (empty id, `schemaVersion` 0/1.5/`'1'`, bad `createdAt`/`updatedAt` instants, `deletedAt` string garbage) → `RangeError` naming the field path, DB unchanged, no event | `local-adapter.test.ts` + QA `f01-write-validation` |
| AC-F01-7 | Upsert replaces in place (one row per id) and preserves extra own fields verbatim | `local-adapter.test.ts` + QA `f01-upsert` |
| AC-F01-8 | `delete` writes a tombstone with `deletedAt === updatedAt === now()`; missing id and repeat delete are no-ops with no event | `local-adapter.test.ts` + QA `f01-delete` |
| AC-F01-9 | `list`: `ids`, `updatedSince` inclusive (equal instant included, 1 ms earlier excluded), `includeDeleted` both ways, `limit` 0 / 1 / 10 000 max, `offset` beyond size → `[]`, `id`-sorted then offset/limit | `local-adapter.test.ts` + QA `f01-list-filters` |
| AC-F01-10 | Invalid query (`limit` `-1`/`1.5`/>10 000, `offset` `-1`, bad `updatedSince`, unknown key) → `RangeError` naming `query.<field>` | `local-adapter.test.ts` + QA `f01-list-invalid` |
| AC-F01-11 | `onChange`: one event per write/delete with the exact `{collection,id,type}`, unsubscribe idempotent and terminal, throwing listener isolated (write still commits, other listeners still notified, nothing logged) | `local-adapter.test.ts` + QA `f01-onchange` |
| AC-F01-12 | `export()`/`import()` throw with message exactly `STORAGE_FILE_EXPORT_PENDING`; DB unchanged | `local-adapter.test.ts` + QA `f01-export-pending` |
| AC-F01-13 | Two adapters with different `name` are fully isolated; `close()` then reuse re-opens; `deleteDatabase()` empties the DB | `local-adapter.test.ts` + QA `f01-isolation` |
| AC-F01-14 | Dependency/import posture: exactly `dexie` + `fake-indexeddb`, no `@coach/*`/`node:*`/`zod` in `src`, no `Date.now()` in `src` (injected `now` only), tsconfig `lib` exactly `['ES2022','DOM']` | `schema.test.ts` source scan + QA `f01-source-scan` |
| AC-F01-15 | No review tables, no `file-export.ts`, no `navigator`/`localStorage`/`console` in `packages/storage/src`, no `apps/web` change | QA `f01-source-scan` (positive list of modules and of forbidden tokens) |

## Required Test Coverage
- **Happy path**: write/read/list/delete/onChange over all nine collections; large-ish batch (500 rows)
  list with limit/offset.
- **Boundaries**: `limit` 0 and 10 000, `offset` = size and size+1, `ids: []`, `updatedSince` exactly
  equal (included) and 1 ms earlier (excluded), second-precision vs millisecond instants with offsets,
  tombstone visibility in `read` vs `list`.
- **Invalid input**: the full envelope matrix and the full query matrix; unknown collection.
- **Failure modes**: throwing listener, `delete`/`write` on a closed-then-reopened adapter,
  `deleteDatabase()` followed by a write, two adapters with the same name.
- **Security/XSS**: a payload carrying `<script>alert(1)</script>`, control characters and a 5 000-char
  string round-trips byte-identically as data and is never executed/interpreted; no HTML sink in `src`.
- **Privacy invariants**: `RangeError` messages carry the field path and never a value; no `console`;
  no network API anywhere in `packages/storage/src`; nothing leaves the device.
- **Offline**: the whole suite runs with no network and no server; fake-indexeddb only.
- **Determinism**: injected `now` makes timestamps exact; suites pass under `NODE_ENV` unset,
  `development`, `test`, `production`.

## Risks / Notes
- Dexie is the first runtime dependency of `packages/storage`; `DR-65` records it and `DR-69`
  pre-authorizes the guard extensions in `tests/f01`, `tests/f04` and `tests/phase-02/f10-…`.
- `IDBFactory` typing needs the DOM lib — the one-line `tsconfig` change is part of the card.
- F03 will delete the two placeholder methods and update the F01 pins in `local-adapter.test.ts`;
  the developer must not pre-build any export/checksum code here.
- If a needed edit falls outside the Allowed Files, stop and report instead of editing (`DR-10` rule 1).
