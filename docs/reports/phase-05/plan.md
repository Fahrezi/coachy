# Phase 05 Plan — local database (Dexie `LocalAdapter` + FileExport + persist)

## Goal
Make `packages/storage` deliver the build plan's Phase 4 data layer on IndexedDB via Dexie: a
`LocalAdapter` over the nine contracted collections with CRUD/filters/delete/`onChange`, the five
review tables with a real v1→v2 upgrade registry, an honest `navigator.storage.persist()` request with
a minimal Settings warning banner, and `FileExport` (schemaVersion + checksum export, validated import
with a dry-run summary and all-or-nothing rejection of corrupt files). Zero network: the app's data
layer works fully offline. Nothing here is UI beyond the banner.

## Spec Sources
- `COACH_APP_BUILD_PLAN_V2.md` **Phase 4** ("Local database and StorageAdapter (Local + FileExport)") —
  Dexie, the nine collections, FileExport with `schemaVersion` + checksum + dry-run summary,
  `navigator.storage.persist()` + warning banner, migration registry with tests, fake-indexeddb tests
  (CRUD, date-range queries, export→empty→import equality, corrupt file rejected with no data change).
- `COACH_APP_REVIEW_SPEC.md` **Phase 7A** (storage half) — Dexie tables `runReviews`,
  `strengthReviews`, `followUps`, `weeklyReviews`, `drafts` **with an upgrade function and test**;
  §8 "export/import keeps all review data, and nothing leaves the device".
- Precedence: roadmap > review spec > build plan. `DR-03` splits Phase 7A: enums/schemas/pain helpers
  were Phase 2 (done); the five Dexie tables + their upgrade function are **this** phase.
- Existing contracts from Phase 02 F10 (`packages/storage/src/{types,adapter,merge}.ts`) are reused
  verbatim — no `StorageAdapter` member is added, removed or renamed.

## Scope In
- Dexie schema module (v1 = nine base stores, ordered migration registry) and a `LocalAdapter`
  implementing the Phase-2 `StorageAdapter` contract over the nine collections.
- Five review tables + schema version **1 → 2** + a v1→v2 upgrade function with registry tests.
- `navigator.storage.persist()` helper + the minimal Settings warning banner (one region, fixed text).
- FileExport: export all collections with `schemaVersion` + checksum; import with validation, dry-run
  summary, checksum/corrupt rejection that changes no data, export→empty→import equality.
- fake-indexeddb unit tests colocated in `packages/storage/src`, plus QA acceptance suites.

## Scope Out
- Any UI apart from the Settings banner; no new route, nav entry, page or flow (no run-review UI,
  which is Phase 7B/Phase 6+ work).
- Drive sync, merge integration into a UI, cross-tab/`BroadcastChannel` sync, service-worker storage.
- `apps/web` wiring of the adapter into screens; no data migration of real owner data.
- Root config, root scripts, `tests/f01`…`f07` semantics beyond the pre-authorized pins (`DR-69`).
- Any dependency other than `dexie` (runtime) and `fake-indexeddb` (dev) in `packages/storage`;
  no `@coach/shared` link, no `zod` there (`DR-65`, `DR-66`).
- README changes unless a README claim becomes false (`F03` decides; one bullet at most).

## Feature List
| Id | Feature | Allowed files | Depends on |
|---|---|---|---|
| F01 | Dexie schema + nine-collection `LocalAdapter`, CRUD/filters/delete/`onChange` | `packages/storage/**` (manifest, tsconfig, `src/{schema,migrations,local-adapter,index}{,.test}.ts`), `pnpm-lock.yaml` | none |
| F02 | Review tables (5) + v1→v2 migrations registry + persist helper + Settings banner | `packages/storage/src/{types,schema,migrations,local-adapter,index}{,.test}.ts`, `apps/web/src/storage/persist{,.test}.ts`, `apps/web/src/routes/SettingsPage{,.test}.tsx` | F01 |
| F03 | FileExport: export all collections (`schemaVersion` + checksum), validated import + dry-run, corrupt/checksum reject, round-trip | `packages/storage/src/{file-export,local-adapter,index}{,.test}.ts`, `README.md` (only if required) | F01, F02 |

One feature at a time. QA authors its acceptance suite **in parallel** with each feature's build
(after the card is published, before the dev report lands where possible), so the 4 h target holds.

## Interface Contracts
Reused unchanged from Phase 02 F10: `StorageAdapter` (8 members incl. both `read` overloads and
synchronous `onChange`), `SyncableRecord`, `ListQuery`, `StorageChange`, `ExportBlob`, `ImportResult`,
`CollectionName`, `COLLECTION_NAMES`.

New in this phase (exact names in each card):
- `STORAGE_DB_NAME = 'coach-app'`, `STORAGE_SCHEMA_VERSION` (**1 → 2**), `STORAGE_STORES_BY_VERSION`
  (nine stores at v1, fourteen at v2, each `'id, updatedAt, deletedAt'`), `STORAGE_MIGRATIONS`
  (registry keyed by target version; key `2` added by F02), `applySchema(db)`.
- `LocalAdapter` + `createLocalAdapter(options?)` with `name`, `indexedDB`, `now` injection;
  `close()`, `deleteDatabase()`.
- `REVIEW_COLLECTION_NAMES` (F02): `runReviews, strengthReviews, followUps, weeklyReviews, drafts`,
  appended after the nine.
- `exportAll` / `importAll` (+ `ImportValidationError`) in `file-export.ts` (F03); the F01
  `STORAGE_FILE_EXPORT_PENDING` placeholder throw is removed by F03.
- `requestPersistentStorage(manager?)` in `apps/web/src/storage/persist.ts` (F02).

Fixed PM defaults where the spec is silent (all recorded in `DR-66`/`DR-67`/`DR-68`): soft delete
bumps `deletedAt` **and** `updatedAt` to the same injected `now`; `list` sorts by `id` code-unit;
`updatedSince` is inclusive and compared as instants; `read`/`read-all` return tombstones; unknown
collection/query field → fail-closed `RangeError` naming the field; one `onChange` event per committed
write/soft-delete and none for no-ops; checksum = `sha256:` + 64 lowercase hex over canonical JSON
(recursively key-sorted, `exportedAt` excluded).

## Acceptance-to-Test Map
| Phase acceptance criterion | Feature | Test or command |
|---|---|---|
| App works fully offline with local data (data layer, no network) | F01, F02 | fake-indexeddb CRUD/filter suites + `src` source scan for `fetch`/`XMLHttpRequest`/`navigator` outside `*_test`/persist helper; `tests/phase-05/f01-*`,`f02-*` |
| CRUD + queries by date range | F01 | `local-adapter.test.ts` + QA `f01-list-filters` (`updatedSince` both sides of the boundary) |
| Migrations for schemaVersion upgrades, registry of upgrade functions with tests | F02 | `migrations.test.ts` v1 DB → v2 (`applySchema`), registry shape test, QA `f02-migrations` |
| Persistent storage requested; warning banner if denied | F02 | `persist.test.ts` matrix + `SettingsPage.test.tsx` + QA `f02-persist-banner` |
| Review data tables exist and round-trip | F02 | `schema.test.ts` (14 stores) + `local-adapter.test.ts` review round-trip + QA `f02-review-tables` |
| Export all data to one JSON file with `schemaVersion` + checksum | F03 | `file-export.test.ts` + QA `f03-export` |
| Import with validation and dry-run summary ("will add 12, update 3") | F03 | `importAll(blob, true)` counts with no write; QA `f03-import-dry-run` |
| Corrupt import rejected without changing existing data | F03 | QA `f03-corrupt-reject` (export equality before/after) |
| Export → empty → import gives identical data | F03 | QA `f03-round-trip` (checksum equality + deep equality, 14 collections) |
| Nothing leaves the device | F01–F03 | `src` source scan (no network API in `packages/storage/src`, no `console`), privacy pin: error messages carry field paths only |

## Pre-authorized QA-only guard extensions (`DR-69`)
Every listed extension is **QA-only, additive, exact and stricter**, under the `DR-55` conditions:
exact sets/arrays (never `>=`, never derived from the filesystem), nothing deleted/skipped/loosened,
new symbols positively pinned, bite controls kept, per-assertion before → after diff reported in the
test report. QA never waits for a PM round trip for these:
- `tests/f01/workspace-contract.test.mjs` — `packages/storage/src` exact flat set **8 → 14** (F01)
  → **14** (F02) → **16** (F03); the storage "no external import" arm becomes a positive allowlist
  (`dexie` only in `schema.ts`/`migrations.ts`/`local-adapter.ts`/`file-export.ts`; `fake-indexeddb`
  only in `*.test.ts`; `@coach/*`, `node:*` and `zod` still forbidden); manifest arm = exactly
  `dexie` in `dependencies` + exactly `fake-indexeddb` in `devDependencies` (no peer/optional);
  barrel arm re-exports `./schema`, `./migrations`, `./local-adapter`, `./file-export` with no
  `PACKAGE_NAME`; tsconfig arm keeps `extends` + `noEmit` and positively pins
  `lib: ['ES2022','DOM']`.
- `tests/f01/lib.mjs` — only if the DR-06 allowlist helper needs the storage entries.
- `tests/f04/dependency-contract.test.mjs` — the `packages/storage` importer becomes exactly
  `{ dexie, fake-indexeddb }`; the other four `packages/*` importers stay `{}`; per-importer
  membership structure, `apps/*` arms and `FORBIDDEN` list byte-identical.
- `tests/phase-02/f10-storage-adapter-and-merge/**` — the dependency-free arms retire by **positive
  pinning** (exactly the two dependencies), `must not import dexie` becomes the allowlist arm above,
  `COLLECTION_ORDER` 9 → 14 (F02), the barrel/exported-value arrays grow by exactly the new names
  this phase adds; every other arm and every bite control byte-identical.
- `tests/f03/**` and `tests/f06/**` — only the Settings-page pins the F02 banner touches, with the
  banner region positively pinned and every existing page/nav/tap-target assertion kept.
- `apps/web/src/source-scan.test.ts` — `DR-10` form for the persist helper's `navigator.storage`
  access (one named file, one named pattern, pinning assertion mandatory).
- `tests/phase-05/vitest.config.ts` and `tests/phase-05/fNN-*/**` — QA-owned, run **isolated**
  (`DR-35 C`).
- **Added at the F02 gate (`DR-71`):** `tests/phase-02/f01-record-envelope-and-ulid/
  f01-workspace-manifest.test.mjs` — the storage `DEPENDENCY_FREE_PACKAGES` / lockfile-importer arms
  (`G-05-02-01`, a card-scope omission QA applied and PM confirmed scoping-only and stricter).
- **Standing QA coverage directive (`DR-71`):** the phase regression and every feature pass run the
  **whole** `tests/f04` suite (expected **122/122**), not only `dependency-contract.test.mjs` (9).

## Risks
- **fake-indexeddb vs real IndexedDB drift** — mitigated by structural pins (schema strings, key
  paths) and by injecting a fresh `IDBFactory` per test; no `fake-indexeddb/auto` global.
- **Upgrade tests must open a real v1 database** — F02 pins a raw Dexie at version 1 with rows, then
  reopens through `applySchema`; a migration that only works on an empty DB fails the pin.
- **`packages/storage/tsconfig.json` needs DOM types** (currently target-only lib) for `IDBFactory`/
  Dexie's types — F01 adds exactly `"lib": ["ES2022","DOM"]`; nothing else in that file changes.
- **Phase-01 UI guards** (`tests/f03`, `tests/f06`) pin the Settings page; the banner must be
  invisible when `navigator.storage` is absent (jsdom) so those suites stay green, and any needed pin
  extension is pre-authorized (`DR-69`).
- **Checksum determinism** across platforms/insertion order — canonical JSON with recursive key sort,
  pinned by permutation tests; `exportedAt` excluded so re-export equality is meaningful.
- **New dependency** — `dexie` 4.x line and `fake-indexeddb` 6.x line only; exact specifiers and
  resolved versions recorded in the F01 dev report; no `dexie-react-hooks` or other sub-packages.
- **Import validation mechanism** — `AGENTS.md` requires zod for external files and `packages/storage`
  cannot use zod under `DR-65`; escalation **E-05-01** (`DR-68`) records the hand-written fail-closed
  guard default. Behavioural ACs are mechanism-neutral, so an owner override changes internals only.
- **Time**: 4 h active target; QA authoring runs in parallel per card; one fresh clone at phase end.

## Owner Decisions Needed
- **E-05-01 (recorded default, non-blocking for F01/F02):** import-file validation uses hand-written
  fail-closed structural guards inside `packages/storage` (Option B, recommended and recorded) instead
  of adding `zod` to `packages/storage` (Option A). Owner may override at the phase review; the
  `DR-68` behaviour (validate → dry-run → all-or-nothing → reject corrupt without data change) is
  identical either way.
- No other decision needed: Phase 04 is owner-approved (`docs/reports/phase-04/OWNER_APPROVED.md`,
  authorized phase 05), and every other default is recorded in `DR-65`…`DR-69` under the standing
  "owner may confirm or override at the phase review" rule.
