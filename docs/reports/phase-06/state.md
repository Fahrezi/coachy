# Phase 06 State

- Phase: 06
- Title: activity-import
- Status: in_progress
- Current feature: **F03** (worker boundary + upload/preview/save UI)
- Feature order: F01, F02, F03, F04
- Rework loop: 1 (F02 — **spent and closed at round 2**, execution rules §2)
- Blocked: no
- Next: PM plans **F03**; orchestrator commits F01 (`B-06-04`) and **F02** (`B-06-08`), explicit paths only,
  never `git add -A`; the single phase-end clone + full regression run after F04 (DR-76 item 5)

## Phase start record (2026-12-22)

- Branch `phase-06-activity-import`, created by the orchestrator from `integration` after
  `docs/reports/phase-05/OWNER_APPROVED.md` (2026-12-22, "Authorized next phase: 06", owner notes:
  apply the faster Phase 6 execution rules).
- Plan `docs/reports/phase-06/plan.md`; four cards under `docs/reports/phase-06/features/`;
  records **DR-74** (dependencies, worker/test setup, workspace links), **DR-75** (contract defaults),
  **DR-76** (test layout, caps, pre-authorized guard re-pins).
- Execution rules in force (`docs/reports/phase-06/execution-rules.md`): per-agent time log,
  ≤50 Vitest acceptance tests + ≤15 `node --test` guards per feature, **no mutation testing**, no
  per-feature fresh clone, one guard re-pin pass at the phase end, one full regression, one clone.
- QA authoring runs **in parallel** with each feature build (card first, then dev + QA test authoring).
- Test layout: `tests/phase-06/**` with a QA-owned `tests/phase-06/vitest.config.ts`; synthetic
  fixtures under `tests/fixtures/phase-06/**` (QA-owned, deterministic generator committed).
- Escalations: **none**. Recorded, overridable defaults: DR-74, DR-75.

## Guard watch (phase-level)

- Pre-authorized QA-only re-pins (DR-76, exact values in the cards):
  `tests/f01/lib.mjs`, `tests/f01/workspace-contract.test.mjs` (apps/web allowlist + `packages/storage`
  manifest `exports`), `tests/f04/dependency-contract.test.mjs` (`ALLOWED_RUNTIME`/`REQUIRED_RUNTIME`),
  `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs` (only if it pins the
  storage manifest key set), dev-owned `apps/web/src/source-scan.test.ts` and
  `apps/web/src/routes/pages.test.tsx`.
- Must stay **byte-identical**: `tests/f03/routes.test.mjs`, `tests/f03/viewport.test.mjs`,
  `tests/f03/source-guards.test.mjs`, `tests/f06/**`, `tests/f07/**`, `tests/f02`, `tests/f05`.
- One re-pin pass after F04, before the phase regression; then the single fresh clone.

## Feature status

| Feature | State | Gate | Notes |
|---|---|---|---|
| F01 | **accepted** (rework loop 0) | ACCEPT — `features/F01-activity-write-path-and-duplicates-gate.md` | QA PASS WITH NOTES, 0/0/0, AC-F01-1…10 PASS; 28/28 (+2 `TZ` runs), guards 11/11, `pnpm test` 74/2134 ×2; ratified `parseActivityDraft`, bare-offset rejection, `elapsedTimeS` null→absent; commit AUTHORIZED (`B-06-04`) |
| F02 | **accepted** (rework loop 1, round 2) | ACCEPT — `features/F02-fit-gpx-tcx-parsers-gate.md` §Round 2 | QA **PASS WITH NOTES**, 0 blocker / 0 major / 1 minor (`D-06-F02-4` → `B-06-07`); AC-F02-1 … AC-F02-11 PASS; 40 tests / 4 guard files (19 assertions); the four reds flipped PASS unedited; `pnpm test` 82 / 2251 ×2; commit AUTHORIZED (`B-06-08`) |
| F03 | **current** | — | worker + upload/preview/save UI |
| F04 | pending | — | manual form + matching + backfill |

## F01 gate record (2026-12-22)

- **ACCEPT, rework loop 0/3** (**DR-77**). Gate `features/F01-activity-write-path-and-duplicates-gate.md`.
  Evidence: QA **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor, AC-F01-1 … AC-F01-10 PASS;
  F01 QA suite **28/28** ×2 (+ `TZ=UTC` / `TZ=Pacific/Kiritimati` 28/28 each), F01 guards **11/11**
  ×2 with zero `not ok`, `tests/f01/workspace-contract` **58/58**, `tests/f04/dependency-contract`
  **9/9**; `pnpm lint` 0, `pnpm typecheck` **8** `Done`, `pnpm test` **74 files / 2134 tests** ×2
  `NODE_ENV`, `pnpm format:check` 0, `pnpm build` 0 (CSS **7.40 kB** = new measured baseline, JS
  348.71 kB │ gzip 108.40 kB = DR-71 baseline), `pnpm install --frozen-lockfile` 0.
- Ratified as card clarifications/defaults (gate §Ratifications): extra export
  `parseActivityDraft`; `deriveLocalDate` rejects a bare UTC offset with `RangeError` (DR-75 item 6
  read strictly); `elapsedTimeS: null` draft → absent `elapsedTimeS` on the record (shared schema is
  `.optional()`, not nullable) — standing for F03/F04.
- Rulings: DR-76 item 4 cap counts **guard files** (2 ≤ 6; 11 assertions reported as measured); the
  stale `tests/phase-02/f01-…/f01-workspace-manifest.test.mjs` pin stays stale to the phase-end pass
  (`B-06-03`); parser-library bundle cost lands at the phase-end baseline re-pin.
- Backlog: `B-06-01`, `B-06-02` (QA-owned fixes, closed), `B-06-03` (stale phase-02 pin),
  `B-06-04` (F01 commit AUTHORIZED, explicit paths only — **not** `git add -A`).
- Re-pins applied by QA in this pass (pre-authorized, DR-74 §D / DR-76 item 2, before → after in the
  test report): `tests/f01/lib.mjs` (+`DR74_APP_DEPS_WEB`, 4 names), `tests/f01/workspace-contract.test.mjs`
  (`packages/storage` + `exports` key set + exact value; `src` 16, surface 16 unchanged),
  `tests/f04/dependency-contract.test.mjs` (`ALLOWED_RUNTIME`/`REQUIRED_RUNTIME` + 4 names; `FORBIDDEN`
  byte-identical).
- No fresh clone and no full regression per feature (DR-76 item 5); they run once at phase end.

## F02 gate record round 1 (2026-12-22 — SEND BACK, DR-78; superseded by the round-2 ACCEPT below)

- **SEND BACK, rework loop 1/3** — the phase's **single budgeted rework** (execution rules §2 /
  DR-76 item 4); a second failed verify goes to the owner as blocked, not loop 2. Gate
  `features/F02-fit-gpx-tcx-parsers-gate.md`.
- QA verdict **FAIL** (accurate, not overturned): 0 blocker / **2 major** / **1 minor**; AC-F02-1,
  3, 4, 6, 7, 8, 9, 10, 11 PASS; AC-F02-2 and AC-F02-5 FAIL; 4 red tests deterministic over 5 runs;
  40 Vitest acceptance tests (card cap 40) + 4 guard files / 19 assertions (cap 6); dev gauntlet green
  otherwise (install 0, lint 0, typecheck **8** `Done`, `pnpm test` **82 files / 2237 tests** ×2
  `NODE_ENV`, format 0, build 0 at the DR-77 baseline; `pnpm format:check` was red only on QA-owned
  in-progress fixtures while the developer finished).
- Open defects (all fixed in this rework, none backlogged): **D-06-F02-1** major → **R-01**
  (well-formedness via `XMLValidator`, malformed/truncated XML → `ImportError('corrupt')`, no numbers
  returned); **D-06-F02-2** minor → **R-02** (DOCTYPE/ENTITY refused in `detectFormat` before the root
  sniff → `corrupt`, not `unsupported-format`); **D-06-F02-3** major → **R-03** (TCX HR/cadence read
  through `Extensions` → `<child>` → `hr`/`cad`; `TCX_NS3_HR` → `avgHr 152`, `maxHr 152`).
- Allowed files for the rework: `parse/{gpx,tcx,index}.ts` + their colocated `.test.ts` and the dev
  report. **No** `tests/**`, fixtures, `apps/web/package.json`, root file or new dependency.
- Ratified (no AC change): FIT `cadence` is **`null`** (library drops `avg_running_cadence` → literal
  REQ-F02-3; `B-06-05`); split/lap/sentinel defaults (1 km interpolation, sub-meter remainder dropped,
  unusable laps → auto-splits, `0xFF`-style sentinels = not reported).
- QA-side add accepted: extra diagnostic assertion in `f02-corrupt-and-errors.acceptance.test.ts`
  (additive, nothing removed/loosened; test stays red and names the fixture).
- Backlog: `B-06-05` (FIT cadence unreachable → future card), `B-06-06` (**no F02 commit** while the gate
  is SEND BACK; commit authorized only at ACCEPT, explicit paths). `B-06-03`/`B-06-04` unchanged.
- Caps held: QA re-verifies the **same 40 tests, unedited** (adds none), re-runs the 4 guard files and
  the F02 suite; no mutation testing, no cross-timezone matrix, no fresh clone, no root gauntlet per
  feature (DR-76 items 4-5).

## F02 gate record round 2 (2026-12-22 — ACCEPT, DR-79)

- **ACCEPT, rework loop 1/3 — the loop is spent and closed, not blocked.** Gate
  `features/F02-fit-gpx-tcx-parsers-gate.md` **§Round 2**; QA **PASS WITH NOTES**, **0 blocker / 0 major /
  1 minor**, **AC-F02-1 … AC-F02-11 all PASS**; the four round-1 reds flipped PASS **unedited** (QA files
  hash-pinned, mtimes predate the rework edits; still 40 Vitest tests / 4 guard files / 19 assertions).
- Rework audit: Allowed Files only (3 production `parse/{gpx,tcx,index}.ts` + 3 colocated tests + dev
  report); no new file, no new dependency, no `any`, no extra public surface beyond the authorised
  `hasForbiddenDeclaration`; reader order `decode → declaration → XMLValidator → root → parser → asNode`;
  DOCTYPE refused in `detectFormat` before the root sniff, one declaration definition.
- Closures: `D-06-F02-1` / `D-06-F02-3` (major) and `D-06-F02-2` (minor) **CLOSED** — malformed/truncated
  XML → `corrupt` with nothing returned (810-cut sweep: **zero silent imports**), DOCTYPE/ENTITY → `corrupt`
  on both `detectFormat` and `parseActivityFile`, `TCX_NS3_HR` → `avgHr 152` / `maxHr 152`.
- New minor **`D-06-F02-4`** (a 1-4-byte cut / partial root name → `unsupported-format`) → **`B-06-07`**,
  backlog: fail-closed, bounded, payload-free, no numbers imported, no AC changes, nothing pinned as
  guaranteed.
- Ratifications from round 1 stand (`B-06-05` FIT cadence `null`; split/lap/sentinel defaults).
- Gauntlet (QA-reproduced): install 0, lint 0, `pnpm typecheck` **8** `Done`, `pnpm test` **82 files /
  2251 tests** under `NODE_ENV` unset and `production`, `pnpm format:check` 0, `pnpm build` 0 = DR-77
  baseline (no re-pin at F02). No fresh clone / no full regression per feature (DR-76 item 5).
- Backlog: **`B-06-07`** (new, non-blocking) and **`B-06-08`** (**F02 commit AUTHORIZED**, explicit paths
  only, never `git add -A`; clone half rides on the single phase-end clone). `B-06-03` (stale phase-02 F01
  pin) and `B-06-04` (F01 commit) unchanged, due before the Phase 06 gate.
- No acceptance criterion, tolerance, threshold or guardrail changed or lowered; no `OWNER_APPROVED.md`,
  nothing merged, no tag; PM made no code, test, config or git change. **Next: PM plans F03.**
