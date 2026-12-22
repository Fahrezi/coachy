# F02 Developer Report

## Task
F02 — five review tables, ordered v1→v2 migration registry, persist helper and the minimal Settings
banner (`docs/reports/phase-05/features/F02-review-tables-migrations-persist.md`).

Delivered: `types.ts` (five review names + frozen `REVIEW_COLLECTION_NAMES`, `COLLECTION_NAMES` = 14),
`schema.ts` (`STORAGE_SCHEMA_VERSION = 2`, v2 store map, registry/store-map validation with
`RangeError`), `migrations.ts` (frozen registry with key `2` = data no-op upgrade), `local-adapter.ts`
(comment only — the generic adapter already covers the new tables), `apps/web/src/storage/persist.ts`
(`requestPersistentStorage`), and `SettingsPage.tsx` (one `role="status"` banner on `'denied'` only).
No `file-export.ts`, no FileExport behaviour, no new dependency.

Measured: `packages/storage/src` = **14** files (unchanged). Runtime barrel surface **11 → 12** names
(`REVIEW_COLLECTION_NAMES` added; `STORAGE_SCHEMA_VERSION` value `1 → 2`).

## Files Changed
- `packages/storage/src/types.ts` — `CollectionName` +5 names; `COLLECTION_NAMES` 9 → 14 (first nine
  byte-identical, review names appended in `DR-67` order); new frozen `REVIEW_COLLECTION_NAMES`.
  No other type changed (`SyncableRecord`, `ListQuery`, `StorageChange`, `ExportBlob`, `ImportResult`
  untouched; `ExportBlob.collections` widens to 14 keys through `CollectionName` only).
- `packages/storage/src/schema.ts` — `STORAGE_SCHEMA_VERSION` **1 → 2**; `STORAGE_STORES_BY_VERSION`
  gains key `2` (all fourteen, each `'id, updatedAt, deletedAt'`); v1 map spelled out explicitly so a
  later `COLLECTION_NAMES` reorder cannot change v1; `applySchema` validates the registry and the store
  maps **before** registering anything (`RangeError` naming the version) then chains `1` → `2`
  ascending.
- `packages/storage/src/migrations.ts` — `STORAGE_MIGRATIONS` key `2` → `upgradeToV2(tx)` (explicit data
  no-op: the tables are created by the version-2 `.stores(...)` declaration), registered through
  `applySchema`'s `.upgrade(...)` chain. Still the only export; `applyMigrations` still not exported.
- `packages/storage/src/local-adapter.ts` — doc comment only ("the fourteen collections"); no behaviour
  change was needed (`assertCollection`/`#table` are collection-generic).
- `packages/storage/src/{types,schema,migrations,local-adapter,index}.test.ts` — additive F02 coverage
  and the F01 pins re-pointed to v2 (see Tests Added).
- `apps/web/src/storage/persist.ts` (new) — `PersistResult`, `requestPersistentStorage(manager?)`.
- `apps/web/src/storage/persist.test.ts` (new).
- `apps/web/src/routes/SettingsPage.tsx` — one mount-once effect + one `role="status"` `<p>` on
  `'denied'`; every existing element/text/test id byte-identical.
- `apps/web/src/routes/SettingsPage.test.tsx` — banner suite added; the six existing F06 tests are
  unchanged (the helper is a module double defaulting to `'unavailable'`, i.e. jsdom's real outcome).
- `docs/reports/phase-05/features/F02-…-dev-report.md` (this file).
- No manifest, lockfile, tsconfig, root-config, `tests/**` or PM-doc change.

## How To Run
```sh
pnpm install --frozen-lockfile
pnpm vitest run --project packages/storage       # 7 files / 138 tests
pnpm vitest run --project apps/web               # 12 files / 195 tests
pnpm lint && pnpm typecheck && pnpm format:check
env -u NODE_ENV pnpm test && NODE_ENV=production pnpm test
NODE_ENV=development pnpm test && NODE_ENV=test pnpm test
pnpm build
node --test tests/phase-05/f02-review-tables-migrations-persist/f02-source-scan.test.mjs  # QA, read-only
npx vitest run --config tests/phase-05/vitest.config.ts                                  # QA, read-only
```

## Tests Added
- `types.test.ts` (11): 14-name order and length; first nine byte-identical (two forms); review tail
  order; no duplicates; `REVIEW_COLLECTION_NAMES` exact/frozen/identity as `COLLECTION_NAMES.slice(9)`
  and disjoint from the nine; `CollectionName` = exact 14-name union; the other four contracts pinned
  by `expectTypeOf` (envelope, `ListQuery`, `StorageChange`, `ImportResult`); `ExportBlob` 14 keys.
- `schema.test.ts` (14): `STORAGE_SCHEMA_VERSION === 2`; store-map keys `['1','2']`; v1 = nine in
  Phase-02 order; v2 = 14 in `COLLECTION_NAMES` order (and `REVIEW_COLLECTION_NAMES` equals the tail);
  every store string in both versions; both maps frozen (incl. `STORAGE_STORES_BY_VERSION[2]`);
  `applySchema` records `[1, 2]` ascending (recording double on `db.version`); fresh DB opens at verno 2
  with 14 tables, primKey `id` + indexes `updatedAt`/`deletedAt`; idempotent (2 descriptors, still 14
  tables, `runReviews` writable); v2 upgrade chained (no throw) — **invalid-input matrix**: registry key
  `3` (above `STORAGE_SCHEMA_VERSION`), key `2.5` (non-integer), key `1` (not `> 1`) each throw a
  `RangeError` naming the key with **zero** version descriptors registered.
- `migrations.test.ts` (10): registry = exactly `['2']`, frozen, `(tx: Transaction) => void |
  Promise<void>` type (registry and `[2]`), `applyMigrations` absent, `upgradeToV2` arity 1 (data
  no-op) — **real upgrade**: a genuine **version-1** database (raw `Dexie` + v1 store map, 9 stores,
  18 synthetic rows incl. one tombstone per collection with `<script>`/control characters and nested
  objects) reopened through `applySchema` → verno 2, 14 tables, every v1 row byte-identical
  (`toStrictEqual`, key-sorted), five new tables empty; tombstone still readable; **runs exactly once**
  (counting registry double: 1 call across the first open, still 1 after a second open, with the
  upgrade transaction carrying `table()`); **fresh DB** opens directly at v2 with **0** upgrade calls;
  a v2 DB with a `runReviews` row keeps it across reopen.
- `local-adapter.test.ts` (+11 → 56): the F01 CRUD/filter suite now runs over all fourteen names;
  review-table block: write/read/list/delete/`onChange` in all five review collections (exact event
  list `write`/`delete` per collection, tombstone stamps, `includeDeleted`), F01 filters on
  `runReviews` (`ids`, `updatedSince`, `offset`+`limit`, ordering, tombstones hidden), **review-shaped
  round-trip** for all five (Phase-02 envelope + per-table payload field set: nested `pain[]`,
  `exercises[].sets[]`, `jointDiscomfort`, `drafts.payload`, 5 000-char note, `<script>` and `\u0000`/
  `\u001f`/`\u007f`) deep-equal through `write → read(id)` and `list`, plus `JSON.stringify` equality;
  hostile-note test (verbatim string, never interpreted); tombstoned review round-trip + live delete
  stamp; 4-case invalid review-envelope matrix (`record.id`, `record.schemaVersion`, `record.createdAt`,
  `record.deletedAt`) — value-free `RangeError`, nothing written, no event.
- `index.test.ts` (7): 14-name barrel order; `REVIEW_COLLECTION_NAMES` identity; exact 12-name runtime
  surface; `STORAGE_SCHEMA_VERSION === 2`; `STORAGE_MIGRATIONS` identity; `StorageAdapter` member pin.
- `apps/web/src/storage/persist.test.ts` (15): `true`→`granted`; `false`/`undefined`→`denied`;
  non-boolean (`'maybe'`, `1`, `null`)→`denied` never `granted`; sync throw→`unavailable`; rejection→
  `unavailable`; manager without callable `persist`→`unavailable`; no manager + jsdom (no
  `navigator.storage`)→`unavailable`; `navigator.storage.persist` used when nothing is injected;
  `navigator` without `storage`→`unavailable`; `persist` invoked with the manager as `this`; never
  throws/never logs across all seven failure modes (5 console spies); reads no data (manager has only
  `persist`, called with no args); no `fetch`/`XMLHttpRequest`; one call → one answer.
- `SettingsPage.test.tsx` (14, +8): `denied` → exactly one `role="status"` `<p>` with the byte-exact
  fixed text, existing `h1`/placeholder intact; `granted`/`unavailable` → no region and no banner text;
  unexpected result (`'bogus'`) → nothing; real helper under jsdom → nothing; **once per mount** across
  two `rerender`s plus a stub click (1 call, called with no args); denied path makes no network call
  and logs nothing. The six F06 tests are byte-identical.

## Commands Run
| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 505ms` |
| `pnpm lint` | PASS (0 problems) | `> eslint .` (no output) |
| `pnpm typecheck` | PASS | 8 × `… typecheck: Done` (agent, api, coach-engine, fitness, planner, shared, storage, web) |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files  68 passed (68)` / `Tests  2060 passed (2060)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files  68 passed (68)` / `Tests  2060 passed (2060)` |
| `NODE_ENV=development pnpm test` | PASS | `Test Files  68 passed (68)` / `Tests  2060 passed (2060)` |
| `NODE_ENV=test pnpm test` | PASS | `Test Files  68 passed (68)` / `Tests  2060 passed (2060)` |
| `pnpm format:check` | PASS | `All matched files use Prettier code style!` (an earlier run flagged three QA-owned `tests/phase-05/f02-*` files; QA formatted them in parallel and the final run is clean — see Known Gaps 1) |
| `pnpm build` | PASS | `dist/assets/index-ByYKfX4s.js   348.71 kB │ gzip: 108.40 kB` / `precache  7 entries (348.36 KiB)` / `apps/web build: Done` (F01 baseline was 348.14 kB / 108.18 kB → **+0.57 kB** for the helper + banner; measured, not pinned) |
| `pnpm test:e2e` | PASS (placeholder) | `test:e2e placeholder: … No tests were run and no results are reported.` |
| `pnpm vitest run --project packages/storage` | PASS | `Test Files  7 passed (7)` / `Tests  138 passed (138)` |
| `pnpm vitest run --project apps/web` | PASS | `Test Files  12 passed (12)` / `Tests  195 passed (195)` |
| `npx vitest run --config tests/phase-05/vitest.config.ts` (QA, read-only) | **10/10 F02 files green** | `Test Files  2 failed \| 17 passed (19)` / `Tests  12 failed \| 387 passed (399)` — all 12 failures are stale **F01** pins (see Known Gaps 2); every `f02-*` file passes: collections 15, migrations-guard 4, migrations-registry 12, persist-helper 19, review-crud 73, review-list 43, review-round-trip 38, schema-v2 15, upgrade 7, upgrade-count 4 = **230/230** |
| `node --test tests/phase-05/f02-…/f02-source-scan.test.mjs` (QA, read-only) | 41/44 | `# tests 44` / `# pass 41` / `# fail 3` — all three are QA-arm defects (Known Gaps 3) |
| `node --test tests/f01/workspace-contract.test.mjs` | 57/58 | `# tests 58` / `# pass 57` / `# fail 1` — the `migrations.test.ts` per-file import allowlist needs `fake-indexeddb` (Known Gaps 4) |
| `node --test tests/f04/dependency-contract.test.mjs` | PASS | `# tests 9` / `# pass 9` / `# fail 0` |
| `node --test tests/phase-02/f10-storage-adapter-and-merge/*.test.mjs` | 31/35 | `# tests 35` / `# pass 31` / `# fail 4` — the `DR-69 B` "nine-name / review-names-absent" arms (Known Gaps 5) |

Every storage test uses a fresh `IDBFactory` (no `fake-indexeddb/auto`) and closes + deletes its
database in `afterEach`; the migration suite deletes each database **name** once so a reopened handle
cannot race its predecessor's delete.

## Assumptions
- `applySchema` validates first and registers second: an invalid registry leaves `db._versions` empty
  (asserted), so no half-applied schema is ever created. Keys are read as integers from
  `Object.entries(...)`; `'2.5'` and `'1'` fail with `RangeError` naming the key, `'3'` with
  "exceeds `STORAGE_SCHEMA_VERSION`".
- v1's store map is written as an explicit nine-name literal rather than derived from
  `COLLECTION_NAMES.slice(0, 9)`: F02 must not let a future reorder of `COLLECTION_NAMES` silently
  change what schema version 1 means.
- `upgradeToV2` takes the Dexie `Transaction` and touches nothing (`void tx`): the five tables are
  created by the version-2 store declaration, so the registry entry exists as the tested seam for a
  future *data* migration, exactly as `DR-67` records.
- `requestPersistentStorage` calls `persist` with the manager as `this` (a detached `StorageManager
  .persist` throws "illegal invocation" in browsers, which would otherwise misreport `'unavailable'`),
  and maps anything that is not literally `true` to `'denied'` (spec: `false`/`undefined` → denied; a
  non-boolean answer can never be reported as granted).
- `SettingsPage` stores only the denial (`useState(false)` + `if (result === 'denied') setState`):
  `'granted'`/`'unavailable'` cause **no** state update at all, which is also why the six F06 tests
  (synchronous, jsdom, no `navigator.storage`) stay green without act() churn.
- The banner is static JSX text (no interpolation, no user data), `<p role="status">`, placed after the
  existing placeholder and before the dev-only stub; no new class of tap target, no fixed width.

## Known Gaps
1. **`pnpm format:check` (resolved during the build).** An early run flagged three QA-owned files
   (`tests/phase-05/f02-review-tables-migrations-persist/{f02-collections.acceptance.test.ts,
   f02-review-list.acceptance.test.ts, f02-source-scan.test.mjs}`); `tests/**` is QA-owned (`DR-69 E`)
   and I did not touch them. QA formatted them in parallel: the final `prettier --check .` run reports
   `All matched files use Prettier code style!`. No action left. (My report file was Prettier-formatted
   too, so `format:check` also covers `docs/`.)
2. **12 stale F01 QA pins under `tests/phase-05/f01-dexie-local-adapter/**`** (pre-authorized re-pin,
   `DR-69 B`), measured per assertion:
   - `f01-barrel.acceptance.test.ts` (3): "exposes exactly the 11 contracted runtime names" → 12;
     "keeps the Phase-02 surface intact" → the 9-name array; "exports the F01 schema and adapter names
     with the contracted kinds".
   - `f01-schema.acceptance.test.ts` (9): "`STORAGE_SCHEMA_VERSION` is exactly the number 1" → **2**;
     "the declared version matches the highest registered store map" → `['1','2']` vs `['1']`;
     "v1 declares exactly the nine contracted collections" → their shared `EXPECTED_COLLECTIONS` is
     already re-pinned to 14 while `STORAGE_STORES_BY_VERSION[1]` correctly stays 9 (the two sides need
     to differ); "STORAGE_MIGRATIONS holds no version key at v1" → `['2']`;
     "registers every version ascending" and "registers version 1 exactly once when called twice" →
     `[1, 2]` vs `[1]`; "chains no upgrade function at v1" → `['2']` vs `[]`; "leaves
     `COLLECTION_NAMES` untouched" and "creates exactly the nine stores" → 14 names vs 9.
   Nothing here is a behaviour defect: each pin asserts the pre-F02 value that F02 is contracted to
   change.
3. **3 QA source-scan arms are unsatisfiable / over-broad (`f02-source-scan.test.mjs`, QA-owned).**
   - `AC-F02-2 / AC-F02-3`: `schemaSource.match(/STORAGE_SCHEMA_VERSION\s*=\s*(\S+)/g)` is compared to
     `['STORAGE_SCHEMA_VERSION = 2']`, but `\S+` swallows the statement's `;`, so the actual is
     `'STORAGE_SCHEMA_VERSION = 2;'`. The regex needs `[^\s;]+`/optional `;` (or the expected string
     needs the `;`); no conforming TypeScript module can pass as written (Prettier mandates the `;`).
   - `REQ-F02-8` "no production module … a checksum": `/\bchecksum\b/` flags `types.ts`, whose
     `ExportBlob.checksum: string` is the **unchanged Phase-02 shape** the F02 card explicitly keeps and
     F03 fills. The arm contradicts `REQ-F02-1`; it must scope the ban to *computing* (e.g.
     `createHash|sha256|checksum\s*:` in non-`types.ts` modules).
   - `AC-F02-11` "exactly one non-test file references the persist helper" expects
     `['routes/SettingsPage.tsx']`, but the helper's own module contains its declaration
     (`storage/persist.ts`). The expected array must include the definition file (its companion arm,
     "exactly one non-test file reads `navigator.storage`" → `['storage/persist.ts']`, **passes**).
4. **`tests/f01/workspace-contract.test.mjs` arm 6** (`no module in src imports outside the exact
   DR-65 allowlist`) pins `migrations.test.ts` imports as exactly `dexie` + `vitest`; the v1→v2
   upgrade test now (per `REQ-F02-9`) also imports `fake-indexeddb`, so the per-file allowlist needs
   that one entry. `tests/f01` is QA-owned.
5. **`tests/phase-02/f10-*` 4 failures** (`DR-69 B`, QA-owned): "`CollectionName` is a union of exactly
   the nine Phase 4 names" (now 14), "`COLLECTION_NAMES` is the only runtime value in `types.ts`" (now
   also `REVIEW_COLLECTION_NAMES`), "exports none of the Phase 5 review collection names (DR-03)"
   (inverted by `DR-03`'s phase split — F02 is where the names belong), and the `StorageAdapter` stub
   compile arm that mirrors the same nine-name assumption.
6. **The "a version in `2..STORAGE_SCHEMA_VERSION` has no store map" `RangeError` is a defensive guard
   whose branch is not reachable through the public surface.** `STORAGE_STORES_BY_VERSION` is a frozen
   module constant holding both versions, and the only injected seam is the migration registry (module
   mock), so the shipped module always has a map for v2. The other two invalid-registry arms (`> schema
   version`, non-integer/`<= 1` key) **are** tested through real `vi.doMock` module isolation. I did not
   add an injectable parameter or an extra export to make the branch testable, because both would
   change the card's contract (and the predicted 12-name runtime surface). Flagging for QA: if they
   want it pinned behaviourally, it needs a contract amendment (e.g. an optional second argument).
7. **`packages/storage/src` keeps no source-scan test** (same split as F01, `B-05-` note): posture is
   verified by QA scans (`f02-source-scan`, `tests/f01`/`f04`) plus the manual check below — no
   `Date.now`, `console.`, `navigator`, `localStorage`, `fetch(`/`XMLHttpRequest`, `@coach/`, `node:`,
   `zod` in `packages/storage/src`; `dexie` only in `schema.ts`/`migrations.ts`/`local-adapter.ts` and
   their tests; `fake-indexeddb` only in `*.test.ts`; `navigator.storage` only in
   `apps/web/src/storage/persist.ts`.
8. **`pnpm build` asset grew 0.57 kB** (348.14 → 348.71 kB, gzip 108.18 → 108.40 kB) because
   `SettingsPage` now ships the helper + banner. `DR-69 C` says "build = pinned baseline"; the delta is
   reported as measured — PM decides whether the baseline needs re-pinning (I did not edit any
   baseline).
9. F03 not started (per card): `export`/`import` still throw `STORAGE_FILE_EXPORT_PENDING`, and the F01
   pins for those placeholder members are untouched.

## Safety-Critical Code To Review
- **Schema/migration guard (`assertRegistry` + `applySchema`)** — safety-critical: an inconsistent
  registry must never produce a half-migrated database or silently skip a version. It runs before any
  `db.version(...)` call; adversarial matrix covers above-schema-version key (`3`), non-integer key
  (`2.5`), key `1`, and asserts `db._versions` stays empty. Store-map check present but not reachable
  through the public API (Known Gaps 6).
- **v1→v2 data preservation** — the one irreversible thing in this feature (a dropped row or a
  rebuilt store would lose the owner's data). Proven against a **genuine version-1 database** built by
  raw Dexie with the v1 store map and rows in all nine collections (tombstones, nested payloads,
  hostile text), reopened through `applySchema`: byte-identical rows, five new tables empty, upgrade
  invoked exactly once, second open migrates nothing, fresh DB opens at v2 without an upgrade.
- **Untrusted review text** — hostile notes (`<script>`, `\u0000`, `\u001f`, `\u007f`, 5 000 chars)
  round-trip verbatim as **data**; there is no HTML sink in `packages/storage/src` or in the Settings
  banner (static text, no interpolation, no user data).
- **Persist helper** — a browser permission probe: it must never throw, never log, never read data, and
  must not misreport a denial as a grant. Covered: sync throw, rejection, missing `navigator`/`storage`/
  `persist`, non-boolean answers, `this`-binding, no network, console spies across all failure modes.
- **Banner** — one fixed, non-user-data string in exactly one `role="status"` region only on `'denied'`;
  no network, no console, no new tap target, mount-once proven across re-renders.
- **Privacy boundary** — nothing new leaves the device: `persist.ts` reads no data and calls only
  `navigator.storage.persist()`; `packages/storage/src` still has no network/storage/logging API.
