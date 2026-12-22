# Phase 05 State

- Phase: 05
- Title: local-database
- Status: **awaiting_owner** (phase complete — stopped for owner review; owner gate REQUIRED; no
  `OWNER_APPROVED.md` exists, nothing merged, no milestone tag)
- Current feature: none — **all three features ACCEPT** (F01, F02, F03, each at rework loop 0)
- Feature order: F01, F02, F03
- Rework loop: 0
- Blocked: no
- Next: **STOP — owner review of Phase 05** (`phase-gate.md`, `phase-report.md`,
  `phase-regression-report.md`, **`OA-08`**). The owner either writes
  `docs/reports/phase-05/OWNER_APPROVED.md` (`Authorized next phase: 06`) — after which the orchestrator
  merges `phase-05-local-database` into `integration` (no milestone tag; `m1-ready` only after the
  Phase 11 approval) — or records notes in `docs/reports/owner-feedback.md`, in which case the phase
  stays on the branch and PM opens a rework loop from the feedback.

## Phase 05 completion record (`DR-73`)
- QA full Phase 05 regression **PASS WITH NOTES**, **0 product defects**, **2 minor QA-owned runner
  flakes** (`D-05-R-01` → **`B-05-08`**, `D-05-R-02` → **`B-05-09`**), fresh clone outside the repo at
  **`a959b4c`** (three commits `3f1a117` F01 · `cdef174` F02 · `a959b4c` F03; range **92 files,
  `+19 300/−148`**).
- Measured: install 0 (`Done in 536ms`), lint 0, format 0, `pnpm typecheck` **8 `Done`**,
  `pnpm test` **69 files / 2094 tests** ×4 `NODE_ENV`, build = **`DR-71` baseline** (`index-ByYKfX4s.js`
  348.71 kB │ gzip 108.40 kB, precache 7 / 348.36 KiB), e2e 0, wrangler dry-run 0 (no deploy, no
  secret); `tests/f01`…`f07` **515/515** sequential zero `not ok` (f01 78 · f02 38 · f03 76 · f04 122 ·
  f05 89 · f06 56 · f07 56); phase-02 node **269/269** + isolated vitest **47 / 2372** in 3 of 4 runs;
  phase-03 node **207/207** + isolated vitest **44 / 742**; phase-04 isolated runner **48 / 1100** in
  2 of 3 runs; phase-05 isolated runner **29 / 553** ×3 + `node --test` **148/148** ×2;
  `packages/storage` **8 / 169**; **independent probe 15/15 ×3**; clone clean before/after every
  command; commit leak check 0.
- Backlog: **`B-05-07` CLOSED** (F03 commit + the single phase-end clone); `B-05-01`, `B-05-02` stay
  closed and were re-verified; **opened `B-05-08` / `B-05-09`** (QA-owned harness flakes, non-blocking);
  `B-05-03`, `B-05-04`, `B-05-05` (Phase 09), `B-05-06` stay open non-blocking.
- Owner actions: **`OA-08`** opened (`docs/reports/owner-actions.md` §"Phase 05 owner review") —
  confirm or override **DR-65 … DR-72**, incl. escalation **`E-05-01`/`DR-68`** (hand-written
  fail-closed import validation instead of `zod` in `packages/storage`), plus `B-05-05` (Phase 09) and
  the **time overrun** (see below). Recommended default: accept as recorded.
- **Time: 4 h active target EXCEEDED.** Measured span phase start `2026-12-21T19:15:45+07:00` → F03
  ACCEPT `2026-12-22T10:22:49+07:00` = **15 h 07 min** wall clock; the time log carries no
  per-checkpoint active minutes, so active time is **not quantifiable more precisely and is not
  estimated down** (`time-log.md`, phase-report §Time). No check, test or gate step was skipped or
  weakened because of the overrun.
- PM wrote only `docs/reports/**` and `memory-bank/**`: no code, test, config or git write in this
  phase.

## F01 gate record (ACCEPT, rework loop 0 — `DR-70`)
- Gate: `features/F01-dexie-local-adapter-gate.md`. QA **PASS WITH NOTES**, **0 blocker / 0 major /
  1 minor**; **AC-F01-1 … AC-F01-15 all PASS**; QA suite **9 files / 169 tests**, source scan
  **35/35**, `tests/f01` **78/78**, `tests/f04` **122/122**, phase-02 node **35/35** + isolated
  vitest **47 / 2372 ×3**, `packages/storage` **113/113**, root `pnpm test` **67 / 2013**,
  typecheck **8 × Done**, lint/format 0, build = pinned baseline, e2e 0, clean-copy guard **13/13**.
- `D-05-F01-01` (minor, dev-owned vacuous `@ts-expect-error` in `index.test.ts:95`) →
  **`B-05-01`, owner F03** (that card already edits those F01 pins); not a rework, not a commit
  blocker; AC-F01-1 substance proven independently (`TS2420`/`TS2741` probe).
- Five `DR-69 B`/`DR-69 E` QA-only guard adaptations confirmed in writing (additive, exact,
  stricter; diffs reported; nothing deleted or lowered).
- Commit authorized: `phase-05: Dexie schema and local adapter over the nine base collections
  [F01]` — explicit paths only, never `git add -A`; `pnpm-lock.yaml` in this commit only; the QA
  fresh-clone re-check is the single phase-end clone (`DR-69 D`).
- Opened non-blocking: **`B-05-02`** (root `pnpm test` measured in 2 of 4 `NODE_ENV` values at F01 —
  `development`/`test` unmeasured, due at F02 QA + mandatory at the phase regression), **`B-05-03`**
  (phase-02 5 s runner timeout under load; isolated rule stays), **`B-05-04`** (`db.backendDB()`
  read path — watch item for F02/F03).

## F02 gate record (ACCEPT, rework loop 0 — `DR-71`)
- Gate: `features/F02-review-tables-migrations-persist-gate.md`. QA **PASS WITH NOTES**, **0 blocker /
  0 major / 1 minor**; **AC-F02-1 … AC-F02-12 all PASS**; QA phase-05 runner **19 files / 399**
  (f02-only 10 / 230), `f02-source-scan` **47/47** ×2, `f02-persist-banner` **24/24**, zero `not ok`;
  `packages/storage` **138/138**, `apps/web` **195/195**, root `pnpm test` **68 / 2063** ×4 `NODE_ENV`,
  `tests/f01` **58/58**, `tests/f03` **76/76**, `tests/f06` **56/56**, phase-02 node **268/268** +
  isolated vitest **47 / 2372**, typecheck **8 × Done**, lint/format 0, e2e 0, build measured
  348.71 kB │ gzip 108.40 kB, precache 7 / 348.36 KiB.
- Delivered: 14-name `COLLECTION_NAMES` + frozen `REVIEW_COLLECTION_NAMES`; `STORAGE_SCHEMA_VERSION`
  **2** with explicit v1 map + v2 14-store map and registry `{2}` (data no-op, validated before
  registration); genuine v1 DB → v2 with byte-identical rows, five empty new tables, upgrade once;
  review CRUD/round-trip over all five tables; `requestPersistentStorage` matrix; one `role="status"`
  banner on `'denied'`. `packages/storage/src` **14** files (unchanged), surface **12** (measured).
- `D-05-F02-01` (minor: dev-StrictMode double `persist()` call, prod once, banner once) →
  **`B-05-05`, owner Phase 09 Settings UI card**; not a rework, not a commit blocker.
- QA-owned repairs under `DR-69 E` confirmed (3 scan arms, 6 harness bugs, `DR-69 B` re-pins);
  **G-class card omission** `tests/phase-02/f01-…/f01-workspace-manifest.test.mjs` **CLOSED on the
  spot** (QA-only, exact/stricter; file review by PM). **`B-05-02` CLOSED** (all four `NODE_ENV`
  values measured). **`DR-69 C` build baseline re-pinned** to the measured F02 value (`DR-71`).
- Gate directive: F03 QA + the phase regression run the **whole** `tests/f04` suite (expected
  **122/122**), not only `dependency-contract.test.mjs` (9).
- Commit authorized (`DR-69 D`): `phase-05: review tables, v1→v2 migration registry, persist helper
  [F02]` — explicit paths only, never `git add -A`; `pnpm-lock.yaml`, `packages/storage/package.json`
  and `tsconfig.json` stay out (no new dependency); QA fresh-clone re-check stays in the single
  phase-end clone.


## F03 gate record (ACCEPT, rework loop 0 — `DR-72`) — all features accepted
- Gate: `features/F03-file-export-import-gate.md`. QA **PASS WITH NOTES**, **0 blocker / 0 major /
  2 minor** (both QA-owned, pre-existing); **AC-F03-1 … AC-F03-12 all PASS**; phase-05 runner
  **29 files / 553** ×2 (f03-only 10 / 152), phase-05 `node --test` surface **148/148** ×2 zero
  `not ok` (`f01-source-scan` **36**, `f02-source-scan` **49**), `packages/storage` **8 / 169**,
  root `pnpm test` **69 / 2094**, `tests/f01` 78/78, `tests/f03` 76/76, `tests/f04` whole **122/122**,
  `tests/f06` 56/56, `tests/f07` 56/56, phase-02 node **269/269** + isolated vitest **47 / 2372**,
  typecheck **8 × Done**, lint/format 0, build = `DR-71` baseline (348.71 kB │ gzip 108.40 kB,
  precache 7 / 348.36 KiB), e2e 0.
- Delivered: `file-export.ts` (`ImportValidationError`, `canonicalExportJson`, `checksumOf`,
  `exportAll`, `importAll`) + `LocalAdapter.export`/`import` delegation with
  `STORAGE_FILE_EXPORT_PENDING` removed; `packages/storage/src` **16** files, runtime surface **16**
  names (measured).
- `D-05-F03-01` (minor, QA-owned Phase-04 `tests/f06/root-commands.test.mjs` aggregate load flake)
  → **`B-05-06`**; **`D-05-F03-02`** (five stale Phase-05 scan arms) → **fixed QA-only this round,
  CLOSED**, no backlog item. **`B-05-01` CLOSED** (bite-proven); `B-05-03`/`B-05-04`/`B-05-05` stay
  open non-blocking. `REQ-F03-10` ruled: one bullet per README block (AC-mandated).
- Gate directive: **whole** `tests/f04` (122/122) run — satisfied at F03 QA.
- Commit authorized (`DR-69 D`): `phase-05: file export and validated import [F03]` — explicit paths
  only, never `git add -A`; `pnpm-lock.yaml`/`packages/storage/package.json`/`tsconfig.json` stay out.
  Expected post-commit numbers: `B-05-07`.
- Next: **QA Phase 05 full regression** (current + earlier phases, `DR-69 C` four-`NODE_ENV` matrix,
  phase-02/phase-04 runners isolated, build-bearing earlier suites sequential, **one** fresh clone),
  then PM `phase-report.md` + `phase-gate.md` → `awaiting_owner`. **No owner approval implied.**
  **Discharged** — see the "Phase 05 completion record" at the top (regression PASS WITH NOTES at
  `a959b4c`, report + gate written, status `awaiting_owner`).

## Notes
- Scope: Dexie `LocalAdapter` over the nine base collections (F01) → five review tables + v1→v2
  migration registry + `navigator.storage.persist()` helper and the minimal Settings banner (F02) →
  FileExport export/import with checksum, validation, dry-run summary and corrupt-reject (F03).
- Dependencies (`DR-65`): `dexie` **runtime** and `fake-indexeddb` **dev** in `packages/storage`;
  **no** `@coach/shared` link, **no** `zod` there, **no** other dependency. `packages/storage` keeps
  the `DR-16` structural-typing approach; review tables store envelope-generic records.
- Escalation: **E-05-01** (`DR-68`) — import-file validation uses hand-written fail-closed guards
  (recommended default, recorded) instead of adding `zod` to `packages/storage`. Non-blocking for
  F01/F02; behavioural ACs are mechanism-neutral.
- Pre-authorized QA-only pin extensions: `DR-69` (detail in `plan.md` §"Pre-authorized QA-only guard
  extensions"). QA must not wait for PM on those.
- Time budget: 4 h active target; QA suite authoring runs in parallel per card; **one** fresh clone at
  the phase end (closes the commit items in one pass).
- Mutation rule: this phase writes only through its own tests/fixtures — the only intentional
  corruption is the temp-copy import fixture in F03; the working tree's real data (none exists) is
  never touched.
- Standing gate rules: `pnpm lint` 0, `pnpm format:check` 0, `pnpm typecheck` **8** `Done`,
  `pnpm test` ×4 `NODE_ENV`, `pnpm build` = pinned baseline, `pnpm test:e2e` 0, Phase-02/04 vitest
  runners isolated, build-bearing earlier suites sequential, every `node --test` claim reports zero
  `not ok`, numbers recorded as measured.
