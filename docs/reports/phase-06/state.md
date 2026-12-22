# Phase 06 State

- Phase: 06
- Title: activity-import
- Status: **`awaiting_owner`** — phase COMPLETE, **stopped for owner review** (WORKFLOW §3-4)
- Current feature: **none — all four features ACCEPT** (F01 activity write path + duplicates,
  F02 FIT/GPX/TCX parsers, F03 worker + upload/preview/save, F04 manual entry + matching + backfill)
- Rework loop: 1 (F02 — **spent and closed at round 2**, execution rules §2; F01, F03 and F04 at loop 0)
- Blocked: no; escalations open: **none**
- Next: **owner review** — read `phase-gate.md`, `phase-report.md`, `phase-regression-report.md`,
  `plan.md`, this file, `backlog.md`, `decisions.md` (**DR-74 … DR-82**), answer **`OA-09`**
  (`docs/reports/owner-actions.md` §"Phase 06 owner review"), then either write
  `docs/reports/phase-06/OWNER_APPROVED.md` (`Authorized next phase: 07`; the orchestrator then merges
  `phase-06-activity-import` into `integration`, **no milestone tag**) or record notes in
  `docs/reports/owner-feedback.md` (phase stays on the branch; PM opens a rework loop). **PM does not
  write `OWNER_APPROVED.md`; nothing is merged; no tag; no deploy or secret command.**

## Phase completion record (2026-12-22 — `DR-82`)

- **4/4 feature gates ACCEPT** (F01, F03, F04 at rework loop 0; F02 at rework loop 1 round 2, spent and
  closed), **0 blocker / 0 major**, **no acceptance criterion, tolerance, threshold, guardrail or test
  weakened** anywhere in the phase.
- **QA full Phase 01–06 regression PASS WITH NOTES, 0 product defects**, 4 minor (3 QA assets closed in
  the pass, 1 pre-existing load flake → `B-06-16`); one guard re-pin pass (12 `tests/**` files,
  `+348 / −48`); root `90 files / 2352 tests` ×4 `NODE_ENV`, typecheck **8** `Done`, lint/format/build 0,
  **1196 `node --test` assertions with zero `not ok`**, runners `2372 / 742 / 1100 / 553 / 142`; bundle
  baseline re-pinned once (worker **362.21 kB**, CSS **8.41 kB**, main **551.86 kB** │ gzip 174.29,
  precache 8 / **901.53 KiB**); one fresh clone outside the repo.
- **Closed at this gate:** `B-06-15` (QA re-pin committed at phase HEAD **`baecac0`** — the only item
  blocking the gate), `B-06-03`, `B-06-04`, `B-06-08`, `B-06-09`, `B-06-13`, `B-06-12`. **Open
  non-blocking:** `B-06-05`, `B-06-07`, `B-06-10`, `B-06-11` (**Phase 9**), `B-06-14`, `B-06-16`.
- **`OA-09`** opened. **Time:** measured span `2026-12-22 10:53:39` → `13:47:43` = **2 h 54 min 04 s**;
  the phase-end tail is uninstrumented, so the 4 h active target is **not certifiable** — recorded, not
  hidden (`phase-report.md` §Time).
- **No `OWNER_APPROVED.md`, nothing merged, no tag, no deploy or secret command; no code, test, config or
  git write by PM.**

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
| F03 | **accepted** (rework loop 0) | ACCEPT — `features/F03-worker-upload-preview-save-gate.md` | QA PASS WITH NOTES, 0/0/0, AC-F03-1…12 PASS; 34/34 Vitest (cap 34) + 2 guard files / 12 assertions; `pnpm test` 86/2295 ×2; 3 QA-owned fixes in-pass; commit AUTHORIZED (`B-06-09`) |
| F04 | **accepted** (rework loop 0) | ACCEPT — `features/F04-manual-entry-matching-and-backfill-gate.md` | QA PASS WITH NOTES, 0/0/0, AC-F04-1…12 PASS; 40/40 Vitest (cap 40) + 3 guard files / 15 assertions; Phase 06 runner 27 files / 142 tests ×3; `pnpm test` 90 files / 2352 tests ×2 `NODE_ENV`; 3 QA-owned fixes in-pass; `selectPlan` ratified (DR-81 A); commit AUTHORIZED (`B-06-13`) |

**All four features accepted** (F01 0/3, F02 1/3 spent and closed, F03 0/3, F04 0/3). No feature blocked,
no escalation open. Phase end: guard re-pin pass → bundle re-pin → commits → one regression + one clone →
PM closeout → `awaiting_owner`.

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

## F03 gate record (2026-12-22 — ACCEPT, DR-80)

- **ACCEPT, rework loop 0/3** — the phase's one budgeted rework stays spent on F02. Gate
  `features/F03-worker-upload-preview-save-gate.md` (DR-80). QA **PASS WITH NOTES**, **0 blocker /
  0 major / 0 minor**, **AC-F03-1 … AC-F03-12 all PASS**.
- Evidence: F03 QA suite **34/34** (×5 after the fixes), guards **12/12** with zero `not ok` (×4), whole
  Phase 06 runner **21 files / 102 tests**, `tests/f01` **78/78**, `tests/f02` **38/38**, `tests/f07`
  **56/56**; gauntlet (QA-reproduced) install 0, lint 0, `pnpm typecheck` **8** `Done`, `pnpm test`
  **86 files / 2295 tests** under `NODE_ENV` unset and `production`, format 0, build 0 (worker chunk
  362.21 kB, CSS 8.01 kB, main 540.90 kB, precache 8 / 890.45 KiB). Caps held: 34/34 Vitest, 2 guard
  files / 12 assertions.
- QA-owned fixes accepted, no rework (`DR-69 E` class): `QA-06-F03-1` (recovery-control helper now
  asserts the escape), `QA-06-F03-2` (busy-caption locator), `QA-06-F03-3` (infeasible through-page save
  test replaced by a wider pinned idle-shape assertion — the lost coverage is carried by `B-06-11`).
- Note rulings (DR-80): **N-1 ACCEPT AS-IS** (`B-06-10`, ≤ 5 m display round-trip, stored = displayed);
  **N-2 ACCEPT WITH CARRIED DEBT** (`B-06-11`, owner Phase 9 real-browser e2e); **N-3** bundle re-pin at
  the phase end per DR-76 item 5 (`B-06-12`); **N-4 DEFERRED, binding** (`tests/f03/package-contract` 2,
  `tests/f03/source-guards` 2, `tests/f04/source-guards` 2, `tests/f05` 1, `tests/f06` 1 + `B-06-03` —
  green with zero `not ok` before the Phase 06 gate); **N-5 ACCEPT AS-IS** (`B-06-12`).
- Guard re-pins used (pre-authorized): dev `pages.test.tsx` (`PlanPage` paragraphs 1 → 2, buttons 0;
  other pages byte-identical) and dev `source-scan.test.ts` (additive only); `tests/f03/**`,
  `tests/f06/**`, `tests/f07/**` byte-identical.
- Backlog: **`B-06-09`** (F03 commit AUTHORIZED, explicit paths only), **`B-06-10`** (preview
  precision), **`B-06-11`** (route composition-root coverage debt), **`B-06-12`** (copy + bundle
  observations). `B-06-03`/`B-06-04`/`B-06-08` unchanged, due before the Phase 06 gate.
- No fresh clone and no full regression per feature (DR-76 item 5); they run once after F04.
  **Next: PM plans F04.**

## F04 gate record (2026-12-22 — ACCEPT, DR-81)

- **ACCEPT, rework loop 0/3** — the phase's one budgeted rework stays spent and closed on F02. Gate
  `features/F04-manual-entry-matching-and-backfill-gate.md`. QA **PASS WITH NOTES**, **0 blocker / 0 major /
  0 minor**, **AC-F04-1 … AC-F04-12 all PASS**.
- Evidence: F04 QA suite **40/40** (×3), guards **15/15** with zero `not ok` (×2), whole Phase 06 runner
  **27 files / 142 tests** (×3), `vitest --project apps/web` **33 files / 456 tests**, `tests/f01` 78/78,
  `tests/f02` 38/38, `tests/f07` 56/56; gauntlet (QA-reproduced) install 0, lint 0, `pnpm typecheck` **8**
  `Done`, `pnpm test` **90 files / 2352 tests** under `NODE_ENV` unset and `production`, `pnpm format:check`
  **0** (was 7 QA-owned untracked files), `pnpm build` 0 (worker 362.21 kB, CSS 8.41 kB, main 551.86 kB,
  precache 8 / 901.53 KiB — phase-end re-pin). Caps held: 40/40 Vitest, 3 guard files / 15 assertions.
- **Ratification (DR-81 A): `selectPlan` accepted** — most recent `updatedAt`, lowest `id` on a tie, `null`
  when empty; one definition shared by the save link and the `PlanPage` derived read; `match.ts` unchanged
  (two functions, four constants); card updated post-gate; no AC changed.
- QA-owned fixes accepted, no rework (`DR-69 E` class): `QA-06-F04-1` (fixture date after `TODAY` expecting
  `missed` → `PAST_DATE` + 2 added assertions), `QA-06-F04-2` (unsatisfiable `outerHTML` assertion →
  attribute-level property), `QA-06-F04-3` (F03 page pin re-pinned textually, stricter).
- Note rulings (DR-81 C): **N-1 RATIFIED** (§above); **N-2 AS-IS, path carried** (`B-06-11` extended with
  the Phase 9 note-render pin); **N-3 DEFERRED, binding** (the five stale guard families + `B-06-03` +
  the `match.ts` type-only import, green with zero `not ok` before the Phase 06 gate); **N-4** bundle
  re-pin at the phase end (DR-76 item 5); **N-5 CAP HELD at 40/40, no seeded sweep** (`B-06-14`);
  **N-6** dev-owned test audit accepted; **N-7 AS-IS** (DR-75 item 6).
- Guard re-pins used (pre-authorized): dev `pages.test.tsx` (`PlanPage` paragraphs 2 → 3, buttons 0 → 1
  exact label; other four pages strictified to a label array), dev `source-scan.test.ts` (additive, 22 → 27),
  QA `f03-plan-page.acceptance.test.tsx` (the one pin F04 breaks). `tests/f03/**`…`tests/f07/**` and
  `tests/phase-02…05/**` byte-identical.
- Backlog: **`B-06-13`** (F04 commit AUTHORIZED, explicit paths only), **`B-06-14`** (cap observation);
  `B-06-11` extended; `B-06-03`/`B-06-04`/`B-06-08`/`B-06-09` unchanged, all due before the Phase 06 gate.
- **All four features accepted.** Next: the one guard re-pin pass, bundle re-pin, the four commits, one full
  Phase 01–06 regression + one fresh clone, then PM closeout and `state.md` → `awaiting_owner`.
