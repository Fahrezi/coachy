# Phase 05 Gate

- Feature gates: **all ACCEPT** — **3/3** (F01, F02, F03, each at **rework loop 0**); **0 blocker /
  0 major**; minors `D-05-F01-01` → `B-05-01` (**CLOSED at F03**), `D-05-F02-01` → `B-05-05`
  (Phase 09 owner), `D-05-F03-01` → `B-05-06` (QA-owned watch), `D-05-F03-02` **fixed QA-only, CLOSED**
- Regression: **PASS WITH NOTES** — QA full Phase 05 regression, **0 product defects**, **2 minor
  QA-owned runner flakes** (`D-05-R-01` → `B-05-08`, `D-05-R-02` → `B-05-09`), fresh clone outside the
  repository at `a959b4c8a0db3145455f4c31a8277da9336538e2` on branch `phase-05-local-database`
  (`docs/reports/phase-05/phase-regression-report.md`)
- Owner gate: **REQUIRED**
- Milestone tag: **not yet** (`m1-ready` is only eligible after the Phase 11 owner approval)
- Next: **stop for owner review** (WORKFLOW §3-4)

## Gate summary

| Item | State |
|---|---|
| Phase / title | 05 — local database (`Dexie LocalAdapter` + review tables + FileExport + persist) |
| Branch / HEAD | `phase-05-local-database` / `a959b4c` (`phase-05: file export and validated import [F03]`) |
| Phase 05 commits (3) | `3f1a117` F01 · `cdef174` F02 · `a959b4c` F03 (range `3f1a117^..a959b4c` = **92 files, `+19 300/−148`**) |
| Feature order | F01 → F02 → F03 (one at a time) |
| Rework loops | **0** for every feature (0/3 used, none spent) |
| Blocked | **no**; escalations open: **`E-05-01`** (`DR-68`, recorded default **(B)**, non-blocking, owner may override at this review) |
| Records | DR-65 … **DR-73** (`DR-73` = this phase gate) |
| Deliverable | `packages/storage` — exactly **16** flat `src` files (8 production modules), runtime surface exactly **16** names, dependencies exactly `dexie` (runtime) + `fake-indexeddb` (dev), **no** `@coach/shared` link and **no** `zod` (`DR-65`); `apps/web` only the persist helper + the one Settings banner; `README.md` two-bullet correction (`REQ-F03-10`) |
| State file | `docs/reports/phase-05/state.md` → **`awaiting_owner`** |
| Report | `docs/reports/phase-05/phase-report.md` |
| Owner action | **`OA-08`** — confirm or override the recorded Phase 05 defaults (`docs/reports/owner-actions.md` §"Phase 05 owner review"), incl. **`E-05-01`/`DR-68`** and `B-05-05` (Phase 09) |
| Time | **4 h active target EXCEEDED** — measured span `2026-12-21 19:15:45` → `2026-12-22 10:22:49` = **15 h 07 min** wall clock; per-checkpoint active minutes were not instrumented (phase-report §Time) |

## Regression evidence (QA, fresh clone at `a959b4c`, verdict PASS WITH NOTES, 0 product defects)

- clone `git status --porcelain` **0 lines** before the first command and after every command
  (re-checked after install, after `pnpm build`, after all suites); `pnpm-lock.yaml` unchanged; commit
  leak check (`\.vite/|\.openidea|taste\.md|\.env|\.dev\.vars`) **0**; no tracked `dist/`/`.env`;
  `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm format:check` 0; `pnpm typecheck` 0 with
  **8** `Done`; `pnpm build` = **`DR-71` baseline unchanged** (`index-ByYKfX4s.js` 348.71 kB │ gzip
  108.40 kB, precache 7 / 348.36 KiB); `pnpm test:e2e` 0 (Phase 9 placeholder);
  `wrangler deploy --dry-run` 0 (**no deploy, no secret command**).
- `pnpm test` **69 files / 2094 tests** under `NODE_ENV` unset, `development`, `test` **and**
  `production` (**four-value matrix complete**, `DR-69 C`).
- Phase 01 durable suites **515/515** sequential (`--test-concurrency=1`): `tests/f01` **78/78** (exact
  flat **16**-file `packages/storage/src` set, **16**-name surface), f02 38, f03 76, f04 **122**
  (whole suite, gate directive honoured), f05 89, f06 56, f07 56 — **0 `not ok`** lines. The 514 → 515
  delta vs Phase 04 is the Phase-5 `tests/f04` pin growth (121 → 122, `DR-69 B`).
- Phase 02: `node --test` **269/269** (`# suites 69`) zero `not ok`; isolated Vitest runner **47 files /
  2372 tests** in **3 of 4** runs — run 1 **1 red** (`2371/2372`) = **`D-05-R-01`** (QA-owned harness,
  reported as measured, nothing retried).
- Phase 03: `node --test` **207/207** (`# suites 71`) zero `not ok`; isolated Vitest **44 / 742**.
- Phase 04: isolated Vitest **48 files / 1100 tests** in **2 of 3** runs — run 2 **2 red**
  (`1098/1100`) = **`D-05-R-02`**; both files pass standalone (17/17, 8/8) → load flake, not a defect.
- Phase 05: isolated Vitest **29 files / 553 tests** in **3 of 3** runs; `node --test` surface
  **148/148 ×2** zero `not ok`; `packages/storage` project **8 files / 169 tests**.
- **Independent spec-derived probe: 15 assertions / 0 failures ×3 runs** — fourteen-name /
  fourteen-store schema, CRUD + events over all fourteen collections, filter boundaries, the
  `RangeError` matrix (no sentinel leak), hostile-payload round-trip, genuine raw-v1 → v2 upgrade with
  rows preserved, an **independent** `node:crypto` SHA-256 equal to `checksumOf`, dry-run vs
  real-import counters,
  round-trip equality, six corrupt shapes rejected with a byte-identical export, the 8-module source
  scan, the persist matrix, the exact banner text, the exact dependency set.
- Hygiene: 92 files `+19 300/−148` across the three commits, **0** `.vite/`, `.openidea/`, `taste.md` or
  `.env` paths in any of them; 0 skipped/focused tests; exactly one `@ts-expect-error`, at the pinned
  `missingWrite` statement; `apps/web` limited to `SettingsPage{,.test}.tsx`,
  `storage/persist{,.test}.ts`, `source-scan.test.ts`; no root config/script change; every Phase 5
  acceptance criterion PASS; **no defect against the phase's production code**
  (`schema.ts`, `migrations.ts`, `local-adapter.ts`, `file-export.ts`, `persist.ts`, `SettingsPage.tsx`).
- Out of scope by decision, not omission: the owner plan / planner behaviour (the range touches no
  `packages/{planner,fitness,shared}` file — measured **0**), any UI beyond the Settings banner, Drive
  sync, cross-tab sync, real owner data, `apps/web` wiring of the adapter.

## Backlog at this gate

**Closed:** **`B-05-07`** (F03 commit `a959b4c` + the single phase-end fresh clone — every expected
number met, clone clean); earlier closures **`B-05-01`** (F03, independent bite proof) and **`B-05-02`**
(F02, four-`NODE_ENV` matrix) stand and were re-verified in the clone.

**Opened at this gate (2, both QA-owned, non-blocking):** **`B-05-08`** (`D-05-R-01`, phase-02 runner 5 s
default timeout — slowest test measured 3 444 ms; a QA-only `testTimeout` headroom raise is the fix, not
applied here because the regression may not edit tests) and **`B-05-09`** (`D-05-R-02`, phase-04 runner
load flake — `tsc` + 500-case grid arms, green standalone).

**Open, non-blocking (4, each owned by a later card):** **`B-05-03`** (Phase-02 runner timeout under
load — reproduced once here; isolated-runner policy stands), **`B-05-04`** (`backendDB()` + raw `getAll()`
seam — now also exercised on the export path, **watch item only**, no owner action left in Phase 05),
**`B-05-05`** (dev-StrictMode double `persist()` → **Phase 09 Settings UI**), **`B-05-06`** (Phase-04
`tests/f06` aggregate flake — **not reproduced** here, nothing changed). Carried Phase 01-04 items stay
open; **no earlier item reopens**.

## Owner review — what to do next

1. Read `docs/reports/phase-05/phase-gate.md` (this file), `phase-report.md` (incl. the **time
   overrun** section), `phase-regression-report.md`, `plan.md`, `state.md`, and — as needed — the three
   `features/F01…F03-*` cards, dev reports, test reports and gates.
2. Answer **`OA-08`** (`docs/reports/owner-actions.md` §"Phase 05 owner review"): confirm or override
   **DR-65** (`dexie` runtime + `fake-indexeddb` dev, no `@coach/shared` link, no `zod` in
   `packages/storage`, `lib: ['ES2022','DOM']`), **DR-66** (`LocalAdapter` semantics: tombstones
   visible, soft delete bumping both timestamps, inclusive `updatedSince`, one event per committed
   write, fail-closed field-path errors), **DR-67** (five review tables appended, schema **1 → 2** with
   a registered no-op migration, `requestPersistentStorage` matrix, one `role="status"` banner with
   fixed text), **DR-68** (blob format, `sha256:` canonical checksum, four import counters, fail-closed
   validation, one-transaction atomicity — **and `E-05-01`: hand-written fail-closed guards instead of
   adding `zod` to `packages/storage`**; behavioural ACs are mechanism-neutral, so an override to
   `zod` changes internals only), **DR-69** (test layout, pre-authorized QA-only pin extensions, standing
   gate rules), **DR-70 / DR-71 / DR-72** (the three feature gates). Recommended default: **accept as
   recorded**. Optional local verification (all local, never run `deploy:api`/`deploy:web`):
   `pnpm install && pnpm lint && pnpm typecheck && pnpm test`, and
   `pnpm vitest run --project packages/storage`.
3. Acknowledge the two non-code items: **`B-05-05`** belongs to the **Phase 09** Settings UI card (not
   a Phase 05 defect), and the **4 h active target was exceeded** (measured 15 h 07 min span; see the
   phase report — recorded, not hidden).
4. Record the decision: **approve** → write `docs/reports/phase-05/OWNER_APPROVED.md` (date,
   `Decision: APPROVED`, owner notes, `Authorized next phase: 06`), after which the orchestrator merges
   `phase-05-local-database` into `integration` (**no milestone tag**) and `/phase 6` becomes allowed;
   **reject / request changes** → write notes in `docs/reports/owner-feedback.md`; the phase stays on
   the branch and PM opens a rework loop from the feedback.

**No `OWNER_APPROVED.md` exists** (PM never creates it), nothing is merged into `integration` or
`main`, no tag exists, no deploy or secret command was run, and no code, test, config or git action was
taken by PM.
