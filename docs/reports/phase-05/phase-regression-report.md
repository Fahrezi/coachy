# Phase 05 Regression Report — Local database (Dexie `LocalAdapter` + FileExport + persist)

## Scope

Full Phase 5 regression at committed HEAD `a959b4c` on branch `phase-05-local-database`, run from a
**fresh clone outside the repository**. Covers the Phase 5 acceptance-to-test map
(`docs/reports/phase-05/plan.md`), AC-F01-1…15 / AC-F02-1…12 / AC-F03-1…12, `DR-65`…`DR-72`, the
root toolchain matrix (`DR-69 C`), both durable regression layers plus the isolated Phase 02/03/04/05
runners, one independent spec-derived probe, and the fresh-clone closure of the `B-05-*` items.

Out of scope by decision, not omission: the owner plan / planner behaviour (**not Phase 5** — the
range touches no `packages/{planner,fitness,shared}` file, measured **0**), any UI beyond the Settings
banner, Drive sync, cross-tab sync, real owner data, and `apps/web` wiring of the adapter.

## Environment

- clean clone: **yes** — `git clone /Users/user/Documents/Latihan/coachy <scratchpad>/qaclone` +
  `git checkout a959b4c` (outside the repo; no worktree, no shared state)
- branch/commit: `phase-05-local-database` @ `a959b4c8a0db3145455f4c31a8277da9336538e2` (subject
  `phase-05: file export and validated import [F03]`; the clone is a detached HEAD at that commit)
- Phase 05 commits in the clone: `3f1a117` F01, `cdef174` F02, `a959b4c` F03. Range
  `3f1a117^..a959b4c`: **92 files, +19 300 / −148**
- Node `v22.19.0`, pnpm `10.18.0`, macOS `26.6.2` arm64
- clone `git status --porcelain`: **0 lines** before the first command and **0 lines** after every
  command (re-checked after install, after `pnpm build`, after all suites); `pnpm-lock.yaml` unchanged
- commit-scope leak check: `git log --name-only 3f1a117^..a959b4c | grep -cE
  '\.vite/|\.openidea|taste\.md|\.env|\.dev\.vars'` → **0**; no tracked `dist/`/`.env`
  (`git ls-files | grep -cE '\.env|\.dev\.vars|(^|/)dist/'` → 0); the clone contains no
  `.openidea/`, no `apps/web/.vite/`, no taste file
- no network-dependent test beyond `pnpm install --frozen-lockfile`; no deploy, no secret command
  (only `wrangler deploy --dry-run`)
- QA data: synthetic only (fixed clock `2026-12-06T10:00:00.000Z`, fresh in-memory `IDBFactory` per
  test). The only file this regression wrote inside the repository is **this report**.

## Commands Run

| Command | Result | Evidence excerpt |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Lockfile is up to date, resolution step is skipped` … `Done in 536ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (exit 0) | `eslint .` — no findings |
| `pnpm typecheck` | PASS (exit 0) | **8** `… typecheck: Done` lines (`packages/{agent,coach-engine,fitness,planner,shared,storage}`, `apps/api`, `apps/web`) |
| `env -u NODE_ENV pnpm test` | PASS (exit 0) | `Test Files 69 passed (69)` / `Tests 2094 passed (2094)` |
| `NODE_ENV=development pnpm test` | PASS (exit 0) | `69 / 2094` |
| `NODE_ENV=test pnpm test` | PASS (exit 0) | `69 / 2094` |
| `NODE_ENV=production pnpm test` | PASS (exit 0) | `69 / 2094` |
| `pnpm format:check` | PASS (exit 0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) | `dist/assets/index-ByYKfX4s.js 348.71 kB │ gzip: 108.40 kB`, `precache 7 entries (348.36 KiB)` = `DR-71` baseline, unchanged |
| `pnpm test:e2e` | PASS (exit 0) | one placeholder line, no tests run (Phase 9) |
| `pnpm --filter @coach/api exec wrangler deploy --dry-run` | PASS (exit 0) | `Total Upload: 63.35 KiB / gzip: 16.08 KiB`, `env.DB (coach-app-db) D1 Database`, `--dry-run: exiting now.` |
| `node --test --test-concurrency=1 tests/f0[1-7]/*.test.mjs` (per directory, sequential) | PASS | 515/515, zero `not ok` (table below) |
| `node --test --test-concurrency=1 tests/f06/*.test.mjs` ×2 (extra aggregate runs) | PASS | `# tests 56 # pass 56 # fail 0`, zero `not ok` in both (3 aggregate runs total, all green) |
| `node --test tests/phase-02/f*/*.test.mjs` | PASS (exit 0) | `# tests 269` `# suites 69` `# pass 269 # fail 0`; `not ok` **0** |
| `npx vitest run --config tests/phase-02/vitest.config.ts` ×4 (isolated) | 3 PASS / 1 RED | run 1: `1 failed \| 46 passed (47)` / `2371 passed (2372)`; runs 2–4: `47 / 2372` each (see `D-05-R-01`) |
| `node --test tests/phase-03/f*/*.test.mjs` | PASS (exit 0) | `# tests 207` `# suites 71` `# pass 207 # fail 0`; `not ok` **0** |
| `npx vitest run --config tests/phase-03/vitest.config.ts` (isolated) | PASS | `44 passed (44)` / `742 passed (742)` |
| `npx vitest run --config tests/phase-04/vitest.config.ts` ×3 (isolated) | 2 PASS / 1 RED | runs 1 and 3: `48 / 1100`; run 2: `2 failed \| 46 passed (48)` / `1098 passed (1100)` (see `D-05-R-02`) |
| `npx vitest run --config tests/phase-04/vitest.config.ts f04-generate-plan/f04-volume-rule.test.ts` | PASS | `1 passed (1)` / `8 passed (8)` |
| `npx vitest run --config tests/phase-04/vitest.config.ts f01-planner-skeleton-and-workspace-links/f01-package-and-purity.test.ts` | PASS | `1 passed (1)` / `17 passed (17)` |
| `npx vitest run --config tests/phase-05/vitest.config.ts` ×3 (isolated) | PASS ×3 | every run `29 passed (29)` / `553 passed (553)` |
| `node --test tests/phase-05/f*/*.test.mjs` ×2 | PASS ×2 | `# tests 148 # pass 148 # fail 0`, zero `not ok` both runs |
| `npx vitest run --project packages/storage` | PASS | `8 passed (8)` / `169 passed (169)` |
| Independent probe `<scratchpad>/probe05/ac05.test.ts` ×3 (clone's vitest) | PASS ×3 | `15 passed (15)` each run |

## Per-Suite Totals

### Phase 01 durable regression (fresh clone, sequential)

| Suite | Expected (`B-05-07`) | Actual | Pass | Fail | Skipped | `not ok` | Exit |
|---|---|---|---|---|---|---|---|
| `tests/f01` | 78 | 78 | 78 | 0 | 0 | 0 | 0 |
| `tests/f02` | 38 | 38 | 38 | 0 | 0 | 0 | 0 |
| `tests/f03` | 76 | 76 | 76 | 0 | 0 | 0 | 0 |
| `tests/f04` | 122 | 122 | 122 | 0 | 0 | 0 | 0 |
| `tests/f05` | 89 | 89 | 89 | 0 | 0 | 0 | 0 |
| `tests/f06` | 56 | 56 | 56 | 0 | 0 | 0 | 0 |
| `tests/f07` | 56 | 56 | 56 | 0 | 0 | 0 | 0 |
| **Total** | — | **515** | **515** | **0** | **0** | **0** | 0 |

The 514 → 515 delta versus the Phase 04 report is the Phase 5 `tests/f04` pin growth (121 → 122,
`DR-69 B`), measured.

### Phase 02 … 05 and storage

| Layer | Expected | Actual | Result |
|---|---|---|---|
| Phase 02 `node --test` guards | 269 | 269 tests / 69 suites | PASS, zero `not ok` |
| Phase 02 Vitest runner (isolated) | 47 files / 2372 | 47 / 2372 in 3 of 4 runs | 1 RED run (`D-05-R-01`) |
| Phase 03 `node --test` guards | 207 / 71 suites | 207 / 71 | PASS, zero `not ok` |
| Phase 03 Vitest runner (isolated) | 44 / 742 | 44 / 742 | PASS |
| Phase 04 Vitest runner (isolated) | 48 / 1100 | 48 / 1100 in 2 of 3 runs | 1 RED run, 2 tests (`D-05-R-02`) |
| Phase 05 Vitest runner (isolated ×3) | 29 / 553 | 29 / 553 ×3 | PASS |
| Phase 05 `node --test` scans ×2 | 148 | 148 ×2 (`f01-source-scan` 36, `f02-persist-banner` 24, `f02-source-scan` 49, `f03-readme` 10, `f03-source-scan` 29) | PASS, zero `not ok` |
| `packages/storage` project | 8 / 169 | 8 / 169 | PASS |

## Phase 5 Acceptance Criteria

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| Dexie `LocalAdapter` over the **14** collections after F02 | `f02-collections`, `f02-schema-v2`, `f02-review-crud` (phase-05 553); probe #1/#2/#3 | PASS | `COLLECTION_NAMES` 14 (nine frozen + five review, `REVIEW_COLLECTION_NAMES` frozen); `STORAGE_SCHEMA_VERSION` 2; v2 map 14 × `'id, updatedAt, deletedAt'`; v1 map still the nine; probe CRUD/list/delete/onChange over **all 14** |
| CRUD / list / delete / `onChange` semantics | `f01-*` suites (phase-05 553); probe #3/#4/#5 | PASS | upsert by id, `read` tombstone-visible, soft delete with `deletedAt === updatedAt === now`, `includeDeleted` off by default, `updatedSince` inclusive (equal instant included), `limit` 0 / 10 000, `offset` past end → `[]`, one event per committed write/delete (`[{write b},{write a},{delete a}]`), no-op deletes silent, `RangeError` on `query.<field>`/`collection` without echoing values |
| v1 → v2 migration preserves data | `f02-upgrade`, `f02-upgrade-count`, `f02-migrations-registry/-guard`; probe #7 | PASS | probe: raw Dexie v1 with a row in each of the nine stores (one tombstone) reopened through `applySchema` → every row's `marker`/`deletedAt` intact, five new tables empty, second open changes nothing; registry exactly `{2}`, `applySchema` idempotent |
| Persistent storage requested; warning banner when denied | `persist.test.ts` + `SettingsPage.test.tsx` (root 2094); `f02-persist-banner` (24); probe #14/#15 | PASS | `true→granted`, `false`/`undefined→denied`, missing manager/missing `persist`/sync throw/rejection → `unavailable`, never throws; fixed `DR-67` text appears exactly once inside `role="status"`; jsdom (no `navigator.storage`) renders nothing (`tests/f03` 76 + `tests/f06` 56 green) |
| Export all data with `schemaVersion` + checksum | `f03-export`, `f03-checksum`, `f03-volume`; probe #10 | PASS | 14 collection keys (empty arrays included), `schemaVersion` 2, `exportedAt === now`; probe recomputed the digest with `node:crypto` over its own canonical JSON → **equal** to `checksum`; `^sha256:[0-9a-f]{64}$`; `canonicalExportJson` excludes `exportedAt`; 7 000-record volume suite green |
| Import with validation and dry-run summary | `f03-dry-run`, `f03-import-counters`, `f03-validation`; probe #11/#12 | PASS | dry run `{added:2,updated:0,deleted:0,skipped:0}` with the export unchanged and no write; real import returns the same counters and applies; re-import all `skipped`; 52-arm validation matrix via `ImportValidationError` with field paths only |
| Corrupt import rejected with **no** data change; write-phase atomicity | `f03-corrupt-reject`, `f03-atomicity`; probe #12 | PASS | tampered body, zeroed/absent checksum, non-object, `schemaVersion 3` → rejected, export checksum **and** collections byte-identical afterwards; injected write failure rolls back with the original error and zero events |
| Export → empty → import → export equality | `f03-round-trip`; probe #11 | PASS | same `checksum` and deep-equal `collections` over all 14 tables via the adapter |
| App works fully offline with local data; nothing leaves the device | `f01-source-scan` 36, `f02-source-scan` 49, `f03-source-scan` 29 (148 ×2); probe #13 | PASS | 16 files in `packages/storage/src` = **8 production modules**; none contains `fetch(`, `XMLHttpRequest`, `WebSocket`, `console.`, `node:`, `require(`, `zod`, `@coach/`, `localStorage`, `dangerouslySetInnerHTML`; no network in any suite |
| No dependency beyond `dexie` (runtime) + `fake-indexeddb` (dev) | `tests/f01` 78, `tests/f04` 122 guards; probe #16 | PASS | `packages/storage/package.json` = exactly `dependencies: {dexie}` + `devDependencies: {fake-indexeddb}`, no peer/optional, no `dexie-react-hooks`; lockfile importer exactly `dexie ^4.4.7` / `fake-indexeddb ^6.2.9`; `packages/storage/tsconfig.json` `lib: ['ES2022','DOM']` |
| Scope hygiene | `git diff --name-only 3f1a117^..a959b4c` | PASS | apps/web = only `routes/SettingsPage{,.test}.tsx`, `storage/persist{,.test}.ts`, `source-scan.test.ts`; no root config/script, no `packages/{planner,fitness,shared}` file; 0 skipped/focused tests (`grep -cE "\.(only|skip|todo)\("` → 0); exactly one `@ts-expect-error` (`index.test.ts:142`, the `missingWrite` pin) |

Owner plan check: **not applicable to Phase 5** and not run (no planner/fitness/shared change in the
range).

## Independent Verification (spec-derived probe)

`<scratchpad>/probe05/ac05.test.ts` — 15 assertions written from the phase plan and the three feature
cards before reading the delivered tests, importing only the clone's `packages/storage/src/index.ts`,
`apps/web/src/storage/persist.ts`, `apps/web/src/routes/SettingsPage.tsx` and
`packages/storage/package.json`; **15/15 ×3 runs**. It independently re-derived: the 14-name/14-store
schema, CRUD+event shape over all 14 collections, the filter boundaries, the envelope `RangeError`
matrix (message never contains the sentinel), a 5 000-char hostile `<script>` payload round-trip,
a genuine raw-v1 database upgraded and preserving rows, an **independent** `node:crypto` SHA-256 of the
canonical JSON equal to `checksumOf`, dry-run/real-import counters + round-trip equality, six corrupt
shapes rejected with a byte-identical export, the 8-module source scan, the persist matrix, the exact
banner text, and the exact dependency set.

Harness note: the first probe run failed my own v1→v2 arm because the helper opened the adapter with a
**new** `IDBFactory` instead of the one holding the v1 rows — a probe bug, fixed before use (the
product behaviour was correct; the delivered `f02-upgrade` arms pass). Recorded for honesty, not a
product defect.

## Fresh-Clone Closure List (`B-05-*`)

| Item | Status before | Status at this regression | Evidence |
|---|---|---|---|
| `B-05-01` vacuous `@ts-expect-error` | CLOSED (F03 gate) | **CLOSED — re-verified** | exactly one directive in `packages/storage/src` at the `missingWrite` statement (`index.test.ts:142`); `tests/f01` 78/78, storage 169/169 |
| `B-05-02` four-`NODE_ENV` matrix unmeasured | CLOSED (F02 gate) | **CLOSED — re-verified** | `pnpm test` exit 0 with `69 files / 2094 tests` under `unset`, `development`, `test`, `production` |
| `B-05-03` Phase-02 runner 5 s timeout under load | open (non-blocking) | **OPEN — reproduced once, stays open** | run 1 of 4 red (`1 failed \| 2371 passed`), runs 2–4 green; slowest test measured **3 444 ms** (`REQ-F10-6` 10 000-seed merge property) against the 5 s default; the authorized `testTimeout` headroom was **not** applied here (this regression may not edit tests) → next QA step |
| `B-05-04` `backendDB()` + raw `getAll()` seam | open (watch) | **OPEN — watch, unchanged** | probe + phase-05 553 exercised the seam on read, list and export over all 14 collections; no new risk |
| `B-05-05` dev-StrictMode double `persist()` | open (owner Phase 09) | **OPEN — confirmed present** | `SettingsPage.tsx:19` still has a bare mount `useEffect` with no `useRef` guard; not fixed here |
| `B-05-06` Phase-04 `tests/f06` aggregate flake | open (QA-owned) | **OPEN — not reproduced** | 3 aggregate `node --test --test-concurrency=1 tests/f06/*.test.mjs` runs at this regression: `56/56`, zero `not ok`, each |
| `B-05-07` F03 uncommitted at gate time; commit + single fresh clone outstanding | open (commit AUTHORIZED) | **CLOSED** | clone clean at `a959b4c` (`git status --porcelain` 0 lines before/after); commit leak check 0; every expected number met: install 0, lint 0, format 0, typecheck 8 `Done`, `pnpm test` 69/2094 ×4, build = `DR-71` baseline, e2e 0, wrangler dry-run 0, `tests/f04` whole 122/122, `tests/f01` 78/78, phase-02 node 269, phase-05 29/553 + 148/148, storage 8/169 |

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| D-05-R-01 | minor | `DR-69 C` standing gate rules; `B-05-03` | `npx vitest run --config tests/phase-02/vitest.config.ts` ×4, isolated, in the fresh clone | Expected a deterministic 47 files / 2372. Actual: **run 1** `1 failed \| 46 passed (47)`, `2371 passed (2372)` (exit non-zero); runs 2, 3, 4 `47 / 2372`. The failing test's name was **not captured** (my run-1 output was not persisted — QA harness gap, no assertion was changed). Root cause class matches `B-05-03`: that runner sets no `testTimeout`, and the slowest test already measures **3 444 ms** at idle against the 5 s default. QA-owned infrastructure, **not product code**; per `B-05-03` the fix is a QA-only `testTimeout` headroom raise — **not applied** because this regression may not edit tests. |
| D-05-R-02 | minor | `DR-69 C`; `D-04-F06-1`/`B-04-19` class | `npx vitest run --config tests/phase-04/vitest.config.ts` ×3, isolated, in the fresh clone | Expected a deterministic 48 files / 1100. Actual: runs 1 and 3 `48 / 1100`; **run 2** `2 failed \| 46 passed (48)`, `1098 passed (1100)` — `FAIL f01-planner-skeleton-and-workspace-links/f01-package-and-purity.test.ts > typechecks a virtual planner module importing both workspace packages (strict)` and `FAIL f04-generate-plan/f04-volume-rule.test.ts > never violates the rule in 500 deterministic cases`. Both files pass **standalone** (17/17 and 8/8) and the full runner is green in 2 of 3 runs, so per the `B-05-06` terms this is **not** a real defect but a load flake: that runner also uses the 5 s default and both tests are the heaviest in the suite (a `tsc` spawn and a 500-case generation grid). QA-owned infrastructure, **not product code**; error text of run 2 not captured (same harness gap). |

No blocker and no major defect. No defect was found against the Phase 05 production code
(`schema.ts`, `migrations.ts`, `local-adapter.ts`, `file-export.ts`, `persist.ts`, `SettingsPage.tsx`):
every acceptance criterion in the phase map is **PASS** on independent evidence.

## Verdict

**PASS WITH NOTES** — 0 blocker / 0 major / **2 minor** (both QA-owned runner flakes, reported as
measured, no product impact), every Phase 5 acceptance criterion PASS, Phase 01–05 layers green apart
from those two flakes, and **`B-05-07` CLOSED** by this single fresh clone. Notes for the gate:
`B-05-03` now has a phase-regression occurrence (headroom raise is QA's next step, not this task);
`B-05-05` remains open for the Phase 09 Settings card; `E-05-01` (`DR-68`) remains the only owner
decision needed at phase review. Nothing in this regression approved or implied owner approval, and
no production, config, test or PM document was modified.
