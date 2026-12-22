# Phase 05 Report — Local database (Dexie `LocalAdapter` + FileExport + persist)

## Summary

Phase 05 gives the app its real local data layer: `packages/storage` stops being a contract-only
package and delivers Dexie-backed storage over all fourteen collections, a genuine schema-version
upgrade path, an honest `navigator.storage.persist()` request with the one-permitted Settings banner,
and FileExport (checksummed export + validated import with a dry-run summary and all-or-nothing
rejection). Zero network: the whole data layer works fully offline, and nothing leaves the device.

Delivered — `packages/storage/src` = exactly **16** files (8 production modules) and runtime surface
exactly **16** names (measured, pinned by identity):

- `src/schema.ts` / `src/migrations.ts` — `STORAGE_DB_NAME = 'coach-app'`, `STORAGE_SCHEMA_VERSION`
  **2**, an explicit v1 store map (the nine Phase-2 collections) and a v2 map (fourteen), every store
  index string exactly `'id, updatedAt, deletedAt'`; `STORAGE_MIGRATIONS` registry `{2}` (data no-op,
  validated **before** registration), `applySchema` idempotent.
- `src/local-adapter.ts` — `LocalAdapter`/`createLocalAdapter` over the Phase-2 `StorageAdapter`
  contract (no member added, removed or renamed): upsert by `id`, `read`/`read-all` tombstone-visible,
  `list` filters (`ids`, inclusive `updatedSince`, `includeDeleted` default `false`, `limit`, `offset`)
  in `id` code-unit order, soft delete (`deletedAt === updatedAt === now`), one `onChange` event per
  committed write/delete and none for no-ops, fail-closed `RangeError` naming field paths only
  (never values), injected `now`/`IDBFactory`, `close()`/`deleteDatabase()`, and
  `export`/`import` delegation.
- `src/file-export.ts` — `ImportValidationError`, `canonicalExportJson`, `checksumOf` (`sha256:` + 64
  lowercase hex over recursively key-sorted canonical JSON, `exportedAt` excluded), `exportAll`
  (fourteen collection keys, `schemaVersion` 2), `importAll` (validate → dry-run counters
  `added/updated/deleted/skipped` → one transaction, rollback on failure, corrupt/mismatched file
  rejected with **no** data change).
- `apps/web/src/storage/persist.ts` + `routes/SettingsPage.tsx` — `requestPersistentStorage(manager?)`
  (`true`→`granted`, `false`/`undefined`→`denied`, absence/throw/rejection→`unavailable`, never throws,
  never logs, no network) and exactly one `role="status"` banner on `'denied'` with the fixed `DR-67`
  text; nothing rendered for the other two states.

No UI beyond that banner, no new route/nav/page, no Drive sync, no cross-tab sync, no `apps/web` wiring
of the adapter into screens, no root-config or root-script change, and **no dependency beyond `dexie`**
(runtime) + **`fake-indexeddb`** (dev) in `packages/storage` (`DR-65`); `pnpm-lock.yaml` changed in the
F01 commit only.

Phase record: branch `phase-05-local-database` at **`a959b4c`**
(`phase-05: file export and validated import [F03]`); three Phase 05 commits `3f1a117` F01 ·
`cdef174` F02 · **`a959b4c` F03** (range `3f1a117^..a959b4c` = **92 files, +19 300 / −148**);
**3/3 feature gates ACCEPT**, each at rework loop 0; **QA full Phase 05 regression PASS WITH NOTES —
0 product defects**. Decisions **DR-65 … DR-73**; plan `docs/reports/phase-05/plan.md`; state
`docs/reports/phase-05/state.md` (**`awaiting_owner`**); QA regression
`docs/reports/phase-05/phase-regression-report.md`.

## Features Accepted

| Feature | Gate | Evidence |
|---|---|---|
| F01 — Dexie schema + `LocalAdapter` over the nine base collections | **ACCEPT** (rework loop 0) — `features/F01-dexie-local-adapter-gate.md`, DR-70 | QA **PASS WITH NOTES**, 0 blocker / 0 major, 1 minor `D-05-F01-01` (dev-owned vacuous `@ts-expect-error` → `B-05-01`, F03-owned, **CLOSED at F03**), **AC-F01-1 … AC-F01-15 all PASS**. `src` **8 → 14** files, runtime surface **3 → 11**; manifest exactly `dexie` ^4.4.7 + `fake-indexeddb` ^6.2.9, `tsconfig` `lib: ['ES2022','DOM']`; QA suite **9 files / 169 tests**, source scan **35/35**, `tests/f01` **78/78**, `tests/f04` **122/122**, phase-02 node **35/35** + isolated vitest **47 / 2372 ×3**, storage **113/113**, root `pnpm test` **67 / 2013**; five pre-authorized QA-only guard adaptations confirmed in writing (additive, exact, stricter, bite controls kept). |
| F02 — five review tables + v1→v2 migration registry + `requestPersistentStorage` + Settings banner | **ACCEPT** (rework loop 0) — `features/F02-review-tables-migrations-persist-gate.md`, DR-71 | QA **PASS WITH NOTES**, 0 blocker / 0 major, 1 minor `D-05-F02-01` (dev-StrictMode double `persist()` → `B-05-05`, **owner Phase 09 Settings UI**, not a rework), **AC-F02-1 … AC-F02-12 all PASS**. `COLLECTION_NAMES` **9 → 14** + frozen `REVIEW_COLLECTION_NAMES`; schema **1 → 2** with a genuine raw-Dexie **v1 database** (rows in all nine collections incl. tombstones) reopened to v2 — every row deep-equal, five new tables empty, upgrade once, second open no-op; review CRUD/round-trip in all five tables (nested payloads, 5 000-char note, `<script>`/control characters kept as data); persist matrix + one banner. Phase-05 runner **19 files / 399**, `f02-source-scan` **47/47** ×2, `f02-persist-banner` **24/24**, storage **138/138**, `apps/web` **195/195**, root `pnpm test` **68 / 2063 ×4 `NODE_ENV`**, `tests/f01` 58/58, `tests/f03` 76/76, `tests/f06` 56/56. `G-05-02-01` (PM card guard-scope omission) **CLOSED on the spot** — QA-only, exact and stricter. Build baseline re-pinned to 348.71 kB │ gzip 108.40 kB (`DR-71`). |
| F03 — FileExport: export fourteen collections with `schemaVersion` + `sha256:` checksum, validated import with dry-run, corrupt/mismatched reject with no data change | **ACCEPT** (rework loop 0) — `features/F03-file-export-import-gate.md`, DR-72 | QA **PASS WITH NOTES**, 0 blocker / 0 major, 2 minor both **QA-owned pre-existing** (`D-05-F03-01` → `B-05-06`; `D-05-F03-02` fixed QA-only, **CLOSED**), **AC-F03-1 … AC-F03-12 all PASS**. `src` **14 → 16**, surface **12 → 16** (measured); checksum cross-checked against an independent node `createHash`; 52-arm fail-closed validation (field paths only, no payload leak, byte-identical data after every rejection); dry-run returns identical counters and writes nothing; injected write failure rolls back with the original error re-thrown by identity; round-trip `export → deleteDatabase → import → export` checksum-identical over fourteen collections incl. tombstones and hostile text; 7 000-record volume boundary. Phase-05 runner **29 files / 553** ×2, phase-05 `node --test` **148/148** ×2 zero `not ok`, storage **8 / 169**, `tests/f04` **whole 122/122**, `tests/f07` 56/56. **`B-05-01` CLOSED** with an independent bite proof (`write` restored → `TS2578`). |

Feature gate totals: **3/3 ACCEPT**, **0 blocker / 0 major**; **no rework round consumed anywhere**
(F01, F02, F03 all at loop 0/3); three minors backlogged (`B-05-01` already closed, `B-05-05`,
`B-05-06`) and one fixed QA-only at the gate (`D-05-F03-02`). No acceptance criterion, tolerance,
threshold, guardrail or test was weakened, skipped or deleted anywhere in the phase.

## Commands / Regression

QA full Phase 05 regression, **fresh clone outside the repository** (`git clone … && git checkout
a959b4c`) on branch `phase-05-local-database` at
**`a959b4c8a0db3145455f4c31a8277da9336538e2`**, verdict **PASS WITH NOTES**, **0 blocker / 0 major /
2 minor** (both QA-owned runner flakes, **0 product defects**) — source
`docs/reports/phase-05/phase-regression-report.md`. Clone `git status --porcelain` **0 lines** before
the first command and after every command; commit leak check (`\.vite/|\.openidea|taste\.md|\.env|
\.dev\.vars`) **0**.

| Command | Result | Evidence excerpt |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (0) | `Lockfile is up to date, resolution step is skipped` … `Done in 536ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (0) | `eslint .` — no findings |
| `pnpm typecheck` | PASS (0) | **8** `… typecheck: Done` lines |
| `env -u NODE_ENV pnpm test` | PASS (0) | `Test Files 69 passed (69)` / `Tests 2094 passed (2094)` |
| `NODE_ENV=development pnpm test` | PASS (0) | `69 / 2094` |
| `NODE_ENV=test pnpm test` | PASS (0) | `69 / 2094` |
| `NODE_ENV=production pnpm test` | PASS (0) | `69 / 2094` |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (0) — **`DR-71` baseline, unchanged** | `dist/assets/index-ByYKfX4s.js 348.71 kB │ gzip: 108.40 kB`, `precache 7 entries (348.36 KiB)` |
| `pnpm test:e2e` | PASS (0) | one placeholder line, no tests run (Phase 9) |
| `pnpm --filter @coach/api exec wrangler deploy --dry-run` | PASS (0) — **no deploy, no secret command** | `Total Upload: 63.35 KiB / gzip: 16.08 KiB`, `--dry-run: exiting now.` |
| `node --test --test-concurrency=1 tests/f0[1-7]/*.test.mjs` (per directory, sequential) | PASS (0) | **515/515**, **0** `not ok` (f01 78 · f02 38 · f03 76 · f04 **122** · f05 89 · f06 56 · f07 56) |
| `node --test tests/phase-02/f*/*.test.mjs` | PASS (0) | `# tests 269 # pass 269 # fail 0` (`# suites 69`), **0** `not ok` |
| `npx vitest run --config tests/phase-02/vitest.config.ts` ×4 (isolated) | **3 PASS / 1 RED** | run 1 `1 failed \| 46 passed (47)` / `2371 passed (2372)`; runs 2-4 `47 / 2372` each — `D-05-R-01` |
| `node --test tests/phase-03/f*/*.test.mjs` | PASS (0) | `# tests 207 # pass 207 # fail 0` (`# suites 71`), **0** `not ok` |
| `npx vitest run --config tests/phase-03/vitest.config.ts` (isolated) | PASS (0) | `44 passed (44)` / `742 passed (742)` |
| `npx vitest run --config tests/phase-04/vitest.config.ts` ×3 (isolated) | **2 PASS / 1 RED** | runs 1 and 3 `48 / 1100`; run 2 `2 failed \| 46 passed (48)` / `1098 passed (1100)` — `D-05-R-02`; both files pass **standalone** (17/17, 8/8) |
| `npx vitest run --config tests/phase-05/vitest.config.ts` ×3 (isolated) | PASS (0) ×3 | every run `29 passed (29)` / `553 passed (553)` |
| `node --test tests/phase-05/f*/*.test.mjs` ×2 | PASS ×2 | `# tests 148 # pass 148 # fail 0`, **0** `not ok` (`f01-source-scan` 36, `f02-source-scan` 49, `f02-persist-banner` 24, `f03-source-scan` 29, `f03-readme` 10) |
| `npx vitest run --project packages/storage` | PASS (0) | `8 passed (8)` / `169 passed (169)` |
| Independent spec-derived probe (scratchpad) ×3 | PASS | `15 passed (15)` ×3 |

Independent probe (**15 assertions**, written from the phase plan and the three cards **before** reading
the delivered tests): the fourteen-name / fourteen-store schema, CRUD + event shape over all fourteen
collections, filter boundaries, the envelope `RangeError` matrix (message never contains the sentinel),
a 5 000-char hostile `<script>` payload round-trip, a genuine raw-v1 database upgraded with rows
preserved, an **independent** `node:crypto` SHA-256 of the canonical JSON equal to `checksumOf`,
dry-run/real-import counters + round-trip equality, six corrupt shapes rejected with a byte-identical
export, the 8-module source scan, the persist matrix, the exact banner text and the exact dependency
set. (One probe-side harness bug — opening the adapter with a fresh `IDBFactory` — was fixed by QA
before use; product behaviour was correct. Recorded for honesty.)

Extra checks: **offline / privacy** — 16 files in `packages/storage/src` = **8 production modules**,
none containing `fetch(`, `XMLHttpRequest`, `WebSocket`, `console.`, `node:`, `require(`, `zod`,
`@coach/`, `localStorage` or `dangerouslySetInnerHTML`; **no network in any suite**; **security/XSS** —
hostile text stored and re-exported strictly as data, validation messages carry field paths only;
**375 px / manual browser** — only the Settings banner is UI, and it is jsdom-invisible without
`navigator.storage` (so the Phase-01 page guards stay green); no manual browser check applies;
**scope hygiene** — `apps/web` changes limited to `SettingsPage{,.test}.tsx`,
`storage/persist{,.test}.ts`, `source-scan.test.ts`; no root config/script, no
`packages/{planner,fitness,shared}` file; 0 skipped/focused tests; exactly one `@ts-expect-error`, at
the pinned `missingWrite` statement.

## Known Issues / Backlog

**0 product defects.** The two regression minors are **QA-owned harness flakes with no product
impact**, reported as measured and not tuned away:

- **`D-05-R-01` → `B-05-08`** — `tests/phase-02` isolated Vitest runner: 1 of 4 runs red (`2371/2372`);
  the runner sets no `testTimeout` and its slowest test already measures **3 444 ms** against the 5 s
  default (`B-05-03` class). Not applied here because the regression may not edit tests; the fix is a
  QA-only `testTimeout` headroom raise in a later QA-infra card, with before → after reported.
- **`D-05-R-02` → `B-05-09`** — `tests/phase-04` isolated runner: 1 of 3 runs red (`1098/1100`,
  `f01-package-and-purity` `tsc` arm + `f04-volume-rule` 500-case grid); both files pass standalone
  (17/17, 8/8) and the runner is green in 2 of 3 runs → load flake, not a defect; same QA-only
  headroom class, no `skip`/retry/assertion change authorized.

**Closed at this gate:** **`B-05-07`** (F03 commit + the single phase-end fresh clone) — clone clean at
`a959b4c`, every expected number met. **`B-05-01`** (closed at F03) and **`B-05-02`** (closed at F02)
stay closed and were re-verified in the clone.

**Open, non-blocking, each owned by a later card:**

- **`B-05-03`** — Phase-02 runner 5 s default timeout under load; **reproduced once** in this regression
  (occurrence now recorded), so the QA-only headroom raise is QA's next step (`B-05-08` is the same
  class, tracked separately for the measured red). No assertion or timeout changed.
- **`B-05-04`** — `LocalAdapter` reads through Dexie's `db.backendDB()` + raw `getAll()` (an injected
  `IDBFactory` cannot supply `IDBKeyRange`). Now exercised on read, list **and** export over all
  fourteen collections with deep-equal round-trips → **watch item only**; a Dexie upgrade that moves
  the seam is a scoped `IDBKeyRange` option in a later card, not a rework. **No owner action left in
  Phase 05.**
- **`B-05-05`** — dev-StrictMode double `persist()` call (`SettingsPage.tsx:19` bare mount effect,
  confirmed still present at this regression; production once, banner once, advisory API).
  **Owner: Phase 09 Settings UI** — closure is a `useRef` mount guard + a dev-StrictMode bite proof,
  `DR-67` text and the `tests/f03`/`tests/f06`/`apps/web` Settings pins byte-identical.
- **`B-05-06`** — Phase-04 `tests/f06/root-commands.test.mjs` aggregate flake; **not reproduced** here
  (3 aggregate runs `56/56`, zero `not ok`, each) → nothing changed, no timeout bump, no retry.
  **Owner: QA on a later QA-infra card**, reported as measured if it recurs.

Carried Phase 01-04 items stay open and non-blocking; **no earlier item reopens**.

## Time / Active Time vs the 4 h Target — **EXCEEDED (recorded, not hidden)**

Target at phase start: **4 h active** (`docs/reports/phase-04/OWNER_APPROVED.md`, phase 05 authorized
with a 4-hour active-time target).

| Marker | Timestamp |
|---|---|
| phase start (branch created) | `2026-12-21T19:15:45+07:00` |
| F01 accepted + committed | `2026-12-21T22:43:57+07:00` |
| F02 accepted + committed | `2026-12-21T23:28:51+07:00` |
| F03 accepted + committed | `2026-12-22T10:22:49+07:00` |

**Result: 4 h target EXCEEDED.** Measured span start → F03 ACCEPT:
**`2026-12-21 19:15:45` → `2026-12-22 10:22:49` = 15 h 07 min wall clock** across a midnight boundary
(`docs/reports/phase-05/time-log.md`). The time log records **no per-checkpoint active minutes**
(every row reads `—`), so active time cannot be quantified more precisely than that measured span —
**the overrun is recorded as measured, not estimated down, and no number is invented.** For scale:
F01 closed 3 h 28 min after start, F02 45 min later, and F03/first-pass quality review the following
morning (10 h 54 min after F02) — the gap is the dominant contributor.

Process note for later phases: the time log must carry per-checkpoint active minutes, because a
timestamp-only log cannot distinguish active work from idle gaps and makes the 4 h cap unenforceable.
No acceptance criterion, test or regression step was skipped to save time, and no check was weakened
because of the overrun.

## Owner Review Checklist

- [ ] branch `phase-05-local-database` reviewed at `a959b4c` (three commits `3f1a117` / `cdef174` / `a959b4c`)
- [ ] `phase-gate.md`, this report, `phase-regression-report.md`, `plan.md`, `state.md` reviewed
- [ ] **`OA-08`** answered (`docs/reports/owner-actions.md` §"Phase 05 owner review"): confirm or
      override `DR-65` … `DR-72`, incl. **`E-05-01`/`DR-68`** (hand-written fail-closed import
      validation instead of adding `zod` to `packages/storage`) — recommended default **accept as
      recorded**
- [ ] `B-05-05` acknowledged as a **Phase 09** Settings UI item (not a Phase 05 defect)
- [ ] time overrun (15 h 07 min span vs the 4 h active target) acknowledged
- [ ] approve (`docs/reports/phase-05/OWNER_APPROVED.md`) or reject with notes
      (`docs/reports/owner-feedback.md`)

**No `OWNER_APPROVED.md` exists** (PM never creates it), nothing is merged into `integration`, **no
milestone tag** (`m1-ready` is only eligible after the Phase 11 owner approval), and PM made no code,
test, config or git change in this phase.
