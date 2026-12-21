# F02 — Review tables, v1→v2 migrations, persistent-storage helper and banner

## Goal
Add the five review tables the review spec requires (with a real upgrade function and registry tests),
bump the Dexie schema to version 2 through the ordered migration registry, and request persistent
storage on the web side with a minimal Settings warning banner when it is denied. No run-review UI.

## Spec References
- `COACH_APP_REVIEW_SPEC.md` Phase 7A (storage half): Dexie tables `runReviews`, `strengthReviews`,
  `followUps`, `weeklyReviews`, `drafts` **with an upgrade function and test**; §8 "Export/import keeps
  all review data, and nothing leaves the device".
- `COACH_APP_BUILD_PLAN_V2.md` Phase 4 prompt sentences 4 and 5 (`navigator.storage.persist()` on
  first run + warning banner if denied; migrations with a registry).
- `DR-03` (these five tables belong to this phase), `DR-16`, `DR-65`, `DR-67` (defaults below),
  `DR-69` (pre-authorized pins).

## Requirements
- **REQ-F02-1 — collection widening.** `types.ts`: `CollectionName` gains exactly the five names, and
  `COLLECTION_NAMES` appends them in this order after the nine existing entries:
  `runReviews`, `strengthReviews`, `followUps`, `weeklyReviews`, `drafts`. The first nine entries and
  their order are byte-identical. New export `REVIEW_COLLECTION_NAMES` (frozen, exactly those five,
  same order). No other type change; `ExportBlob`/`ListQuery`/`StorageChange`/`ImportResult` keep
  their current shapes.
- **REQ-F02-2 — schema version 2.** `STORAGE_SCHEMA_VERSION` **1 → 2**; `STORAGE_STORES_BY_VERSION`
  gains key `2` = all fourteen collections, each store string exactly `'id, updatedAt, deletedAt'`;
  the `1` entry is unchanged. `applySchema` applies `1` then `2` in ascending order.
- **REQ-F02-3 — upgrade registry.** `STORAGE_MIGRATIONS` gains key `2` with a function
  `(tx: Transaction) => void | Promise<void>` that is a **no-op for data** (the v2 tables are created by
  the version-2 `.stores(...)` declaration) and is registered through `applySchema`'s
  `.upgrade(...)` chain. The registry is a frozen record; keys must be integers `> 1` and
  `<= STORAGE_SCHEMA_VERSION`, and `applySchema` throws `RangeError` naming the key if a registered
  version exceeds `STORAGE_SCHEMA_VERSION` or a version in `2..STORAGE_SCHEMA_VERSION` has no store map.
- **REQ-F02-4 — v1→v2 data preservation.** Opening a database that already exists at version 1 (nine
  stores, rows in every collection including tombstones) through `applySchema` yields version 2 with
  the fourteen tables, every v1 row byte-identical, and the five new tables empty. The upgrade runs
  exactly once; a second open performs no migration and no data change; a fresh database opens
  directly at version 2.
- **REQ-F02-5 — review CRUD & round-trip.** Every one of the five collections supports
  `write`/`read`/`list`/`delete`/`onChange` with the F01 semantics (identical filters, ordering,
  tombstone and event rules). A review-shaped record — the full Phase-02 review envelope and payload
  field set for that table, synthetic only — round-trips **deep-equal** through `write → read(id)` and
  appears unchanged in `list`, including nested arrays/objects and tombstones.
- **REQ-F02-6 — persistence helper.** `apps/web/src/storage/persist.ts` exports
  `requestPersistentStorage(manager?: Pick<StorageManager, 'persist'>): Promise<'granted' | 'denied' |
  'unavailable'>`: `persist()` resolving `true` → `'granted'`; `false`/`undefined` → `'denied'`;
  missing `navigator.storage`, missing `persist`, a synchronous throw or a rejected promise →
  `'unavailable'`. It never throws, never logs, reads no user data, and is called at most once per
  mount by its consumer.
- **REQ-F02-7 — Settings banner.** `SettingsPage` requests persistence on mount **once** and renders
  exactly one minimal warning region when the result is `'denied'`, with the fixed text
  `Storage permission was denied. Your data stays on this device, but the browser may clear it.`
  rendered as text inside a `role="status"` element. Nothing renders for `'granted'`/`'unavailable'`.
  No new route, nav entry, button, form field, network call or console output; every existing
  Settings element, heading, label, tap target and `data-testid` stays byte-identical.
- **REQ-F02-8 — posture.** No new dependency, no `@coach/shared` link, no `zod` in `packages/storage`;
  `packages/storage/src` still imports only `dexie`, `fake-indexeddb` (tests) and relative modules;
  `apps/web/src/storage/persist.ts` is the only new `navigator.storage` consumer. No F03 behaviour.
- **REQ-F02-9 — tests.** Storage tests stay fake-indexeddb based with a fresh `IDBFactory` per test and
  explicit teardown; the upgrade test opens a genuine version-1 database (raw `Dexie` with the v1 store
  map) before reopening through `applySchema`.

## Scope In
`packages/storage/src/{types,schema,migrations,local-adapter,index}{,.test}.ts` (edits + additive
review-table coverage), `apps/web/src/storage/persist{,.test}.ts`,
`apps/web/src/routes/SettingsPage{,.test}.tsx`. No new `packages/storage/src` file.

## Scope Out
FileExport/checksum/import (F03); any other `apps/web` page, route, component or first-run wiring
beyond the Settings mount; Dexie `liveQuery`/`dexie-react-hooks`; cross-tab sync; data migration of any
real user data; root config/scripts; review UI, validation of review payloads (callers own that).

## Interface Contract
```ts
// packages/storage/src/types.ts (additive)
export type CollectionName = /* nine existing */ | 'runReviews' | 'strengthReviews'
  | 'followUps' | 'weeklyReviews' | 'drafts';
export const COLLECTION_NAMES: readonly CollectionName[];        // 14, frozen, existing order + these five
export const REVIEW_COLLECTION_NAMES: readonly CollectionName[]; // exactly the five above

// packages/storage/src/schema.ts
export const STORAGE_SCHEMA_VERSION = 2;
export const STORAGE_STORES_BY_VERSION: Readonly<Record<number, Readonly<Record<CollectionName, string>>>>;
// packages/storage/src/migrations.ts
export const STORAGE_MIGRATIONS: Readonly<Record<number, (tx: Transaction) => void | Promise<void>>>;
// key 2 registered; v1 data preserved; registry validated by applySchema

// apps/web/src/storage/persist.ts
export type PersistResult = 'granted' | 'denied' | 'unavailable';
export function requestPersistentStorage(manager?: Pick<StorageManager, 'persist'>): Promise<PersistResult>;

// apps/web/src/routes/SettingsPage.tsx — one region, only on 'denied'
// <p role="status">Storage permission was denied. Your data stays on this device, but the browser may clear it.</p>
```
Predicted runtime surface: `packages/storage` **11 → 12** (`REVIEW_COLLECTION_NAMES` only;
`STORAGE_SCHEMA_VERSION` value changes from `1` to `2`). `packages/storage/src` stays exactly **14**
files. QA reports both **as measured**.

## Allowed Files
- `packages/storage/src/types.ts`, `packages/storage/src/types.test.ts`
- `packages/storage/src/schema.ts`, `packages/storage/src/schema.test.ts`
- `packages/storage/src/migrations.ts`, `packages/storage/src/migrations.test.ts`
- `packages/storage/src/local-adapter.ts`, `packages/storage/src/local-adapter.test.ts`
- `packages/storage/src/index.ts`, `packages/storage/src/index.test.ts`
- `apps/web/src/storage/persist.ts`, `apps/web/src/storage/persist.test.ts`
- `apps/web/src/routes/SettingsPage.tsx`, `apps/web/src/routes/SettingsPage.test.tsx`
- QA-owned (never edited by the developer): `tests/f01/workspace-contract.test.mjs`,
  `tests/phase-02/f10-storage-adapter-and-merge/**`, `tests/f03/**`, `tests/f06/**` (Settings-page
  pins only), `apps/web/src/source-scan.test.ts` (`DR-10` form for `navigator.storage`),
  `tests/phase-05/vitest.config.ts`, `tests/phase-05/f02-review-tables-migrations-persist/**` —
  pre-authorized by `DR-69`; report per-assertion diffs.

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F02-1 | `CollectionName`/`COLLECTION_NAMES` = exactly 14 in the contracted order; the first nine unchanged; `REVIEW_COLLECTION_NAMES` exactly the five | `types.test.ts` + QA `f02-collections` |
| AC-F02-2 | `STORAGE_SCHEMA_VERSION === 2`; v2 store map = 14 entries, all `'id, updatedAt, deletedAt'`; v1 entry unchanged | `schema.test.ts` + QA `f02-schema-v2` |
| AC-F02-3 | Registry has exactly key `2`; `applySchema` chains v1 then v2 and is idempotent; invalid registry (version > schema version, missing store map) → `RangeError` naming the version | `migrations.test.ts` + QA `f02-migrations-registry` |
| AC-F02-4 | Real v1 database (nine stores, rows in all nine + tombstones) reopened through `applySchema` → version 2, 14 tables, all v1 rows byte-identical, five new tables empty | `migrations.test.ts` + QA `f02-upgrade-v1-v2` |
| AC-F02-5 | Second open after the upgrade performs no migration and changes nothing; a fresh DB opens directly at version 2 | `migrations.test.ts` + QA `f02-upgrade-idempotent` |
| AC-F02-6 | Review CRUD in all five collections: write/read/list/delete/onChange with F01 semantics; tombstone behaviour identical | `local-adapter.test.ts` + QA `f02-review-crud` |
| AC-F02-7 | Review-shaped records (nested arrays/objects, 5 000-char note, `<script>` and control characters) round-trip deep-equal through `write → read` and `list`, rendered as data only | `local-adapter.test.ts` + QA `f02-review-round-trip` |
| AC-F02-8 | `requestPersistentStorage` matrix: `true` → `granted`; `false` → `denied`; `undefined` → `denied`; missing manager/missing `persist`/sync throw/rejected promise → `unavailable`; never throws, never logs | `persist.test.ts` + QA `f02-persist-helper` |
| AC-F02-9 | Banner: exactly one `role="status"` region with the fixed text when `denied`; nothing when `granted`/`unavailable`; requested exactly once per mount (also across re-render); no network, no console | `SettingsPage.test.tsx` + QA `f02-persist-banner` |
| AC-F02-10 | Existing Settings page contract unchanged: headings, labels, test ids, tap targets, no new route/nav entry/button/form; `navigator.storage` absent (jsdom) renders nothing | `SettingsPage.test.tsx` + QA `f02-settings-regression` + `tests/f03`/`tests/f06` pins |
| AC-F02-11 | Posture: no new dependency, no `@coach/shared`/`zod`/`node:` in `packages/storage/src`, `navigator.storage` only in `persist.ts`, no F03 code | QA `f02-source-scan` |
| AC-F02-12 | Full suite stays green under `NODE_ENV` unset, `development`, `test`, `production`; every storage test tears down its `IDBFactory`/database | QA `f02-env-invariance` |

## Required Test Coverage
- **Happy path**: review CRUD in all five tables; upgrade v1→v2; `granted`/`denied`/`unavailable`
  matrix; banner render for `denied`.
- **Boundaries**: `applySchema` twice, fresh DB at v2, DB already at v2 with rows, `persist()` returning
  `undefined`, `manager` present but `persist` non-function.
- **Invalid input**: registry entries above `STORAGE_SCHEMA_VERSION`, missing store map, non-integer key;
  review record with an invalid envelope → `RangeError` naming the field (F01 rules still apply).
- **Failure modes**: `persist()` rejects, `navigator.storage` undefined, unstable `persist` identity
  across re-renders (must not re-request), banner render with an unknown result value (nothing).
- **Security/XSS**: hostile review text round-trips verbatim and is never parsed as HTML; banner text is
  a fixed string containing no user data.
- **Privacy invariants**: the helper reads no data, the banner shows no user data, no `console`, no
  network, nothing leaves the device.
- **Offline / 375 px**: the suite needs no network; the banner adds no new tap target, so no 375 px
  regression — QA confirms the Settings page still meets the existing mobile contract.
- **Regression**: the whole existing Settings contract and the Phase-01 UI guard suites
  (`tests/f03`, `tests/f06`) stay green.

## Risks / Notes
- The banner is the only UI in this phase; it must be invisible in jsdom (no `navigator.storage`) so the
  Phase-01 page-contract suites stay green. Any pin extension they need is pre-authorized (`DR-69`).
- The upgrade test must fail if the v2 tables are registered on version 1 or if a row is dropped —
  QA pins both directions (bite controls).
- `DR-67` records the exact banner text, the mount-once rule and the `PersistResult` mapping as PM
  defaults; a deviation is a blocker, not a note.
- If a needed edit falls outside the Allowed Files, stop and report (`DR-10` rule 1).
