# F10 — `packages/storage`: `StorageAdapter` interface + `mergeRecords` (LWW with tombstones)

## Goal
Replace the `packages/storage` placeholder with the storage contract every adapter
(Local/Dexie, Drive, FileExport) will implement: the `StorageAdapter` interface with the
seven operations the build plan fixes, the nine collection names of Phase 4 and the shared
`mergeRecords` merge (last-writer-wins per record by `updatedAt`, tombstones honored,
deterministic tie rule). No implementation, no dependency — only the contract, the merge
function and tests.

## Spec References
- `COACH_APP_BUILD_PLAN_V2.md` Phase 1 prompt: "In `packages/storage` define interface
  `StorageAdapter { read(collection, id?), write(collection, record), list(collection,
  query), delete(collection, id), export(), import(blob), onChange(cb) }` and a shared merge
  function `mergeRecords(local, remote)` = last-writer-wins by `updatedAt` per record,
  honoring `deletedAt` tombstones. Write tests for … `mergeRecords` (conflict, tombstone,
  tie)".
- `COACH_APP_BUILD_PLAN_V2.md` Phase 4 prompt (collections `profile, plans, activities,
  laps, strength, advice, adjustments, settings, syncQueue`; export file "with
  schemaVersion and a checksum"; import "with validation and a dry-run summary
  ('will add 12, update 3')"), §Phase 6 ("`mergeRecords` per record, write back"), §8 risks
  ("Two devices edit the same record → Per-record last-writer-wins with tombstones and
  tests").
- `COACH_APP_REVIEW_SPEC.md` §5 + DR-03 (the review collections arrive in Phase 5, not
  here).
- `docs/reports/decisions.md` DR-16 (`packages/storage` stays dependency-free in Phase 2:
  no `@coach/shared` link, local structural record type), DR-17 (deterministic ordering),
  DR-18 (PM defaults: `ListQuery`, `ExportBlob`, `ImportResult`, `StorageChange`,
  collection set).

## Requirements
- REQ-F10-1: `packages/storage/package.json` is **unchanged** (no dependencies, no
  devDependencies — `zod`, `dexie` and `@coach/shared` are all out of scope).
- REQ-F10-2: `packages/storage/src/types.ts` exports
  `type CollectionName = 'profile' | 'plans' | 'activities' | 'laps' | 'strength' | 'advice'
  | 'adjustments' | 'settings' | 'syncQueue'` and
  `COLLECTION_NAMES: readonly CollectionName[]` with exactly those nine names (the review
  collections are Phase 5's job — DR-03).
- REQ-F10-3: `types.ts` exports the record contract
  `SyncableRecord = { id: string; schemaVersion: number; createdAt: string; updatedAt:
  string; deletedAt: string | null }` and `MergeableRecord = { id: string; updatedAt:
  string; deletedAt: string | null }` (the minimum `mergeRecords` needs; any
  `SyncableRecord` is assignable to it).
- REQ-F10-4: `types.ts` exports `ListQuery = { ids?: string[]; updatedSince?: string;
  includeDeleted?: boolean; limit?: number; offset?: number }`,
  `StorageChange = { collection: CollectionName; id: string; type: 'write' | 'delete' }`,
  `ExportBlob = { schemaVersion: number; exportedAt: string; checksum: string;
  collections: Record<CollectionName, SyncableRecord[]> }` and
  `ImportResult = { added: number; updated: number; deleted: number; skipped: number }`.
- REQ-F10-5: `packages/storage/src/adapter.ts` exports `interface StorageAdapter` with
  exactly the seven contracted operations:
  `read(collection)` and `read(collection, id)` (overloads: array vs single record or
  `null`), `write(collection, record)`, `list(collection, query?)`, `delete(collection, id)`,
  `export()`, `import(blob)` and `onChange(cb)` (returns an unsubscribe function). All are
  `Promise`-returning except `onChange`. The interface declares no other member.
- REQ-F10-6: `packages/storage/src/merge.ts` exports `isTombstone(record: MergeableRecord):
  boolean` (`record.deletedAt !== null`) and
  `mergeRecords<T extends MergeableRecord>(local: T[], remote: T[]): T[]`:
  1. the result contains one record per `id` seen in either input (union), **including
     tombstones** (a deletion must propagate);
  2. a record present only on one side is kept as-is;
  3. when both sides have the id, the record with the later `updatedAt` instant wins;
  4. equal `updatedAt`: a tombstone wins over a live record; if both are tombstones or both
     live, `local` wins;
  5. duplicates within one input: the later `updatedAt` wins, a tie keeps the later array
     element;
  6. the output is sorted by `id` ascending (code-unit comparison, not
     `localeCompare`/`Intl`);
  7. neither input array nor its records are mutated;
  8. pure: no clock, no randomness, no I/O; an unparseable `updatedAt` throws a
     `RangeError` naming the offending `id`.
- REQ-F10-7: `packages/storage/src/index.ts` becomes the barrel, exporting every name above
  and no `PACKAGE_NAME`.
- REQ-F10-8: the package imports nothing outside itself (no `zod`, no `@coach/shared`, no
  `dexie`, no `node:` modules), uses no `any`, no `console.`, no `fetch`, no storage API and
  no `Date.now()`.

## Scope In
- `packages/storage/src/{types,adapter,merge,index}.ts`, colocated tests, the F01 guard
  adaptation for `packages/storage` (QA).

## Scope Out
- `LocalAdapter` on IndexedDB/Dexie, `FileExport` with checksum, persistent-storage
  request, schema migrations, the review tables and their upgrade function → **Phase 5**.
- Drive sync (`packages/storage` + browser tokens) → Phase 13.
- Adding `@coach/shared` as a workspace dependency (would need its own decision record) and
  extending `CollectionName` with the review collections (Phase 5 card, DR-03).
- Any validation of records inside the merge (callers validate with the shared zod schemas
  before merging).

## Interface Contract
```ts
// packages/storage/src/types.ts
export type CollectionName = 'profile' | 'plans' | 'activities' | 'laps' | 'strength'
  | 'advice' | 'adjustments' | 'settings' | 'syncQueue';
export const COLLECTION_NAMES: readonly CollectionName[];
export interface SyncableRecord {
  id: string; schemaVersion: number; createdAt: string; updatedAt: string; deletedAt: string | null;
}
export interface MergeableRecord { id: string; updatedAt: string; deletedAt: string | null; }
export interface ListQuery {
  ids?: string[]; updatedSince?: string; includeDeleted?: boolean; limit?: number; offset?: number;
}
export interface StorageChange { collection: CollectionName; id: string; type: 'write' | 'delete'; }
export interface ExportBlob {
  schemaVersion: number; exportedAt: string; checksum: string;
  collections: Record<CollectionName, SyncableRecord[]>;
}
export interface ImportResult { added: number; updated: number; deleted: number; skipped: number; }

// packages/storage/src/adapter.ts
export interface StorageAdapter {
  read(collection: CollectionName, id: string): Promise<SyncableRecord | null>;
  read(collection: CollectionName): Promise<SyncableRecord[]>;
  write(collection: CollectionName, record: SyncableRecord): Promise<void>;
  list(collection: CollectionName, query?: ListQuery): Promise<SyncableRecord[]>;
  delete(collection: CollectionName, id: string): Promise<void>;
  export(): Promise<ExportBlob>;
  import(blob: ExportBlob): Promise<ImportResult>;
  onChange(cb: (change: StorageChange) => void): () => void;
}

// packages/storage/src/merge.ts
export function isTombstone(record: MergeableRecord): boolean;
export function mergeRecords<T extends MergeableRecord>(local: T[], remote: T[]): T[];
```

## Allowed Files
- `packages/storage/src/types.ts`, `packages/storage/src/adapter.ts`,
  `packages/storage/src/merge.ts`, `packages/storage/src/index.ts`
- colocated tests `packages/storage/src/*.test.ts` (the Phase 1
  `packages/storage/src/index.test.ts` is rewritten as the barrel test)
- `docs/reports/phase-02/features/F10-storage-adapter-and-merge-dev-report.md`

QA-owned only: `tests/f01/**` (the DR-14 adaptation for `packages/storage`),
`tests/phase-02/f10-*/**`, `docs/reports/phase-02/features/F10-*-test-report.md`.

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F10-1 | `mergeRecords` conflict: `local` `updatedAt` later → the local record wins (same `id`, remote value dropped); `remote` later → the remote record wins; both results carry exactly one record per id | unit + QA conflict tests |
| AC-F10-2 | Tombstones: a remote tombstone with a later `updatedAt` replaces a live local record and **stays in the result** with `deletedAt` set; a local tombstone older than a live remote record loses (resurrection by a later update); an id present only as a tombstone is kept | unit + QA tombstone tests |
| AC-F10-3 | Tie: identical `updatedAt` with one tombstone → the tombstone wins; identical `updatedAt` and both live → the local record wins; identical `updatedAt` and both tombstones → local wins | unit + QA tie tests |
| AC-F10-4 | Union/bookkeeping: ids only in `local`, only in `remote`, empty `local`, empty `remote`, both empty (`[]`) behave as specified; the output is sorted by `id` ascending (code-unit, e.g. `'0'` before `'A'` before `'a'`); within-input duplicates resolve to the later `updatedAt` (tie → the later array element) | unit + QA boundary tests |
| AC-F10-5 | Immutability: neither input array nor any record object is mutated (deep-freeze the inputs in the test; a mutation throws in strict mode and the result contains no shared-and-modified object) | unit + QA immutability test |
| AC-F10-6 | `updatedAt` is compared as an instant, not a string: `'2026-12-06T10:00:00Z'` vs `'2026-12-06T11:00:00+02:00'` (11:00+02:00 = 09:00Z) resolves to the first; an unparseable `updatedAt` throws `RangeError` whose message names the record `id` | unit + QA failure tests |
| AC-F10-7 | `StorageAdapter` is implementable: a stub object carrying exactly the seven members (including both `read` overloads) type-checks under `pnpm typecheck` with `strict` and no `any`; adding an extra required member to the interface breaks the stub (checked in a colocated test with `expectTypeOf`/a typed literal) | unit type test + QA source scan |
| AC-F10-8 | `COLLECTION_NAMES` is exactly the nine Phase 4 names in order and contains none of `runReviews`, `strengthReviews`, `followUps`, `weeklyReviews`, `drafts` | unit + QA list-equality test |
| AC-F10-9 | `packages/storage/package.json` still declares no dependencies; the package imports only relative modules; no `dexie`, `zod`, `@coach/shared`, `node:` import; no `console.`, `fetch(`, `Date.now`, `Math.random` | QA manifest + source scans |
| AC-F10-10 | `tests/f01` stays green after the QA adaptation for `packages/storage` (placeholder assertions replaced by positive pinning); root `pnpm lint`, `pnpm typecheck` (8 `Done`), `pnpm test` ×4 `NODE_ENV`, `pnpm format:check`, `pnpm build` pass | QA f01 regression + command runs |

## Required Test Coverage
- happy path: a local/remote pair with one conflict, one tombstone, one tie and one shared
  identical record.
- boundaries: empty inputs, one-sided ids, 0-length arrays, large-ish set (e.g. 50 ids)
  sorted deterministically, records with extra fields preserved verbatim.
- invalid input: unparseable `updatedAt` (`''`, `'not-a-date'`, `'2026-12-06'`) throws
  `RangeError` naming the id; `deletedAt: undefined` is treated by `isTombstone` as… (the
  type forbids it — a test documents that a caller must pass `null`).
- failure modes: merge never returns a partial result silently; the error names the record.
- security/XSS: records are opaque data — the merge copies strings verbatim and never
  interprets them; no HTML, no eval.
- privacy invariants: no I/O, no network, no storage API, no `console.` — the module cannot
  log or transmit training data.
- offline / 375 px: not applicable (no UI).

## Test-Only Requirements (QA-owned, PM-confirmed in DR-14)
`tests/f01/workspace-contract.test.mjs` placeholder assertions for `packages/storage` only
are retired and replaced with positive pinning: `src/index.ts` is a barrel of relative
re-exports (no `PACKAGE_NAME`, no cross-package import), `src/` contains only `.ts` files
with the layout in `plan.md` and `src/index.test.ts` exists as the barrel test. The
dependency guards keep requiring `packages/storage` to be dependency-free. The other four
still-placeholder packages keep their exact Phase 01 assertions. No assertion is deleted,
skipped or loosened.

## Risks / Notes
- Everything the spec's `StorageAdapter` signature leaves open (`ListQuery`, `ExportBlob`'s
  shape, `ImportResult`, `StorageChange`, the `read` overload style) is a PM default
  (DR-18); Phase 5 implements against it and may extend the shapes with its own card +
  record.
- `mergeRecords` compares instants with `Date.parse` — the Phase 5/13 callers must validate
  records with the shared zod schemas (`isoDateTimeSchema`) first, so a malformed remote
  record fails there with a readable error instead of throwing here.
- `CollectionName` deliberately omits the review collections (DR-03): the Phase 5 card adds
  them together with the Dexie tables.
