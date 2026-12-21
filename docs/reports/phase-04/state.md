# Phase 04 State

- Phase: 04
- Title: planner
- Branch: `phase-04-planner` (created from `integration` after the Phase 03 owner approval,
  `docs/reports/phase-03/OWNER_APPROVED.md`, 2026-12-17, "Approved. Continue to next phase. Recorded
  defaults accepted as documented.", authorized phase 04)
- Status: **awaiting_owner** (phase complete — F07 committed at `e0862d4`, QA Phase 04 full
  regression **PASS** with **0 defects** in a clean clone, `phase-report.md` + `phase-gate.md` written;
  **owner gate REQUIRED**, stopped for owner review — WORKFLOW §3-4)
- Current feature: **none — all seven Phase 04 features ACCEPT** (F03 and F04 at rework loop 1, both
  closed; F01, F02, F05, F06, F07 at loop 0)
- Current (superseded by the phase gate above — kept as the feature record): **F07** — `README.md`
  Phase 4 refresh (`B-03-01`) — **ACCEPT at rework loop 0**
  (`features/F07-readme-phase4-refresh-gate.md`, **DR-63**, 2026-12-17): QA **PASS WITH NOTES**,
  **0 blocker / 0 major / 0 minor**, **AC-F07-1 … AC-F07-8 PASS**, nothing waived, no rework round
  consumed; **all seven Phase 04 features are now ACCEPT (F01, F02, F05, F06, F07 at loop 0; F03 and
  F04 at loop 1, both closed)** — **no feature in progress.**
  **F06 is ACCEPT at rework loop 0**
  (`features/F06-diff-and-rebaseline-gate.md`, **DR-62**): QA **PASS WITH NOTES**, **0 blocker / 0 major /
  1 minor** (`D-04-F06-1`, QA-owned **pre-existing** F01 arm, not F06 code → `B-04-19`), **AC-F06-1 …
  AC-F06-10 PASS**; `src` **13 → 17**, runtime surface **7 → 9**; `generatePlan` output-neutral (F05
  snapshot not regenerated, 22/22).
  **F05 is ACCEPT at rework loop 0** (`features/F05-builtin-marathon-template-gate.md`, **DR-61**):
  QA **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **AC-F05-1 … AC-F05-9 PASS**, no defect at
  all (the delivery's only defect was the card's own, fixed **before** QA by `DR-60 B`); the
  `DR-60 A` `node:fs` allowance landed **exactly** as authorised (PM read the guard) and the seven
  DR-51/DR-55/DR-60 A pin edits are additive/exact/stricter under conditions (1)-(5).
  **F04 is ACCEPT** at rework loop 1 (round 2, `features/F04-generate-plan-gate.md` §R2, **DR-59**);
  F03 is **ACCEPT** (round 2, its loop 1 closed).
- Feature order: F01, F02, F03, F04, F05, F06, F07 — **all seven accepted**
- Rework loop: **F04's 1/3 spent and CLOSED at the round-2 ACCEPT; F03's 1/3 spent and CLOSED; F01,
  F02, F05, F06 and F07 closed at loop 0.** No loop open; not blocked.
- Blocked: no
- Next: **STOP — owner review of Phase 04** (`docs/reports/phase-04/phase-gate.md`,
  `phase-report.md`, `phase-regression-report.md`; **`OA-07`** in `docs/reports/owner-actions.md`
  §"Phase 04 owner review"). The owner either writes
  `docs/reports/phase-04/OWNER_APPROVED.md` (`Authorized next phase: 05` — then the orchestrator
  merges `phase-04-planner` into `integration`, **no milestone tag**) or records notes in
  `docs/reports/owner-feedback.md` (the phase stays on the branch; PM opens a rework loop). Only the
  owner writes `OWNER_APPROVED.md`; PM does not merge and does not tag (`m1-ready` is only eligible
  after the Phase 11 owner approval).
- Open, non-blocking (later-card owners): `B-04-05`, `B-04-06`, `B-04-08` (`D-04-F03-2`),
  `B-04-09` (Phase 8 R01), `B-04-11`, `B-04-12`, `B-04-13`, `B-04-14`, `B-04-15`, `B-04-16`,
  `B-04-19` (`D-04-F06-1`), `B-04-20`, plus the carried Phase 01/02/03 items. Both load-sensitive
  QA-owned F01 arms did **not** reproduce in the phase regression, so nothing was changed in either
  (no timeout, no serialization, no `skip`, no retry). **Closed at this gate:** `B-04-01`, `B-04-02`,
  `B-04-03`, `B-04-04`, `B-04-07`, `B-04-10`, `B-04-17`, `B-04-18`, `B-04-21` (one clone at
  `e0862d4`); `B-03-01` was closed at the F07 gate. **Discharged, not defects:** `B-02-10`, `B-03-11`
  (F04); `B-02-08`'s Phase 4 half stays CLOSED (its Phase 8 half belongs to the Phase 8 rule-engine
  card).

## Phase 04 gate record (awaiting_owner — DR-64, 2026-12-21)

- **Feature gates: 7/7 ACCEPT** — F01, F02, F05, F06, F07 at rework loop 0; **F03 and F04 at rework
  loop 1** (both rounds closed). **0 blocker / 0 major / 0 minor open.** Nothing waived, nothing
  backlogged in place of a fix, no acceptance criterion, tolerance, threshold, guardrail or test
  weakened anywhere in the phase.
- **QA Phase 04 full regression: PASS, 0 defects**, clean clone at
  `e0862d4bfb42b5a3acda3735f6d096601bd38c46` (`phase-04-planner`, HEAD
  `phase-04: README Phase 4 refresh [F07]`; seven Phase 04 commits `c8931d9 … e0862d4`, 123 files,
  `+38 749/−77`) — `docs/reports/phase-04/phase-regression-report.md`. Clone
  `git status --porcelain` 0 lines before and after every command; `pnpm install --frozen-lockfile`
  0; `pnpm lint` 0; `pnpm format:check` 0; `pnpm typecheck` **8** `Done`; `pnpm test` **64 files /
  1951 tests** ×4 `NODE_ENV` (planner **9 / 466**); `pnpm build` = pinned baseline (0.57 kB HTML /
  7.22 kB CSS / 348.14 kB JS gzip 108.18 kB / precache 7 entries 347.71 KiB); `pnpm test:e2e` 0;
  `wrangler deploy --dry-run` 0 (**no deploy, no secret command**).
- **Acceptance evidence:** the Phase 4 headline criteria evidenced by delivered suites **plus 43
  independent spec-derived probe assertions ×3 runs**, stable across `NODE_ENV` × `TZ` — **owner plan
  30 weeks** (`2026-11-23` → `2027-06-14`, race Sunday `2027-06-20`), Saturday quality + Sunday long
  in 30/30 weeks, **recovery weeks 4/8/12/16/20/24** at ≈ ×0.7, **taper weeks 28–30** with long runs
  **14 / 10 / 6** km and `plannedKm` **18 / 14 / 10**, every pace an integer in `[1, 3600]` s/km,
  the owner `{plan, warnings}` **byte-identical** to the 75 222 B snapshot, and **`rebaselinePlan`
  freezing the past** (10 past weeks byte-identical and absent from `changedWeeks`, 20 future weeks
  re-priced, `version + 1`).
- **Durable layers:** Phase 01 **514/514** sequential (f01 **78/78** at the exact flat **17**-file
  planner `src` / **9**-name surface, f02 38, f03 76, f04 **121**, f05 **89**, f06 56, f07 **56**),
  zero `not ok`; Phase 02 `node --test` **265/265** zero `not ok` + isolated Vitest **47 / 2371**;
  Phase 03 `node --test` **71 suites / 207 tests** zero `not ok` + isolated Vitest **44 / 742**;
  Phase 04 isolated runner **48 files / 1100 tests** in **3 of 3** runs.
- **Regression notes N-R-01 … N-R-10 ruled (DR-64), none a defect.** **N-R-01:** `D-04-F06-1`
  (`B-04-19`) and `D-04-F03-2` (`B-04-08`) **did not reproduce** in the isolated phase regression
  (1100/1100 ×3; the standalone `f01` suite 57/57), so under the DR-57 / DR-62 policy **no test,
  timeout or assertion was changed** and both stay open non-blocking. **N-R-03:** `rebaselinePlan`
  re-paces every future week from `trainingPaces(newVdot)` with **no reconstructed goal blend**
  (DR-50 A9) — a faster rebaseline can make late-plan **easy** paces numerically slower where the plan
  had blended toward the goal (measured taper-week `easy_slow` 475 → **498** s/km at `newVdot 32`);
  the recorded contract, **flagged for owner review** (`OA-07`). **N-R-04:** at `newVdot 32`,
  `changedWeeks` lists 29 of 30 because one week's blended pace coincides exactly with
  `trainingPaces(32).easySlow` (it is still re-paced; at `newVdot 40` all 30 are listed) — a value
  coincidence, not a frozen-week defect. **N-R-02** `B-04-04` measured **57/57** where its closure
  asked 56/56 (QA's own DR-55 additions; met and exceeded, reported as measured). **N-R-05**
  the delivery-shape observations stand exactly as recorded (`B-04-14` … `B-04-20`); **N-R-06** only
  the expected non-fatal pnpm notice and 8 `Done` lines; **N-R-07** the Phase 02 property suites did
  not time out isolated; **N-R-08** `pnpm test:e2e` remains the honest Phase 9 placeholder and no
  375 px / offline check applies; **N-R-09** `?? .openidea/` and the modified
  `.commandcode/taste/taste.md` are pre-existing, in no Phase 04 commit and absent from the clone;
  **N-R-10** probe fingerprints recorded for future diffs (`inputHash` of the owner plan
  `fnv1a32:3fa935e1`).
- **Backlog:** **closed on the clone at `e0862d4` — `B-04-01`, `B-04-02`, `B-04-03`, `B-04-04`,
  `B-04-07`, `B-04-10`, `B-04-17`, `B-04-18`, `B-04-21`** (one clone closed all nine); `B-03-01`
  closed at the F07 gate. **Open, non-blocking:** `B-04-05`, `B-04-06`, `B-04-08`, `B-04-09`,
  `B-04-11`, `B-04-12`, `B-04-13`, `B-04-14`, `B-04-15`, `B-04-16`, `B-04-19`, `B-04-20` plus the
  carried Phase 01/02/03 items. **Discharged:** `B-02-10`, `B-03-11`; `B-02-08`'s Phase 8 half stays
  open with its Phase 8 owner.
- **PM outputs:** `docs/reports/phase-04/phase-report.md`, `docs/reports/phase-04/phase-gate.md`,
  this file (`awaiting_owner`), `docs/reports/status.md`, `docs/reports/backlog.md`,
  `docs/reports/decisions.md` (**DR-64**), `docs/reports/owner-actions.md` (**`OA-07`** + the Phase 04
  review section), `memory-bank/activeContext.md`, `memory-bank/progress.md`. **No
  `OWNER_APPROVED.md`, no merge, no tag, no deploy or secret command, no code/test/config/git write by
  PM.**

## F07 gate record (ACCEPT at rework loop 0 — DR-63, 2026-12-17)

- Gate `features/F07-readme-phase4-refresh-gate.md` §1-§8. QA verdict **PASS WITH NOTES**, **0 blocker /
  0 major / 0 minor**, **AC-F07-1 … AC-F07-8 PASS**; **no rework round consumed (loop 0/3)**; nothing
  waived, nothing backlogged in place of a fix, no AC/guard/count/path/security assertion lowered.
- Accepted (`README.md` only, `git diff --numstat` `30 9`, **7 hunks** in the three permitted regions):
  the opening summary (two real packages + `templates/` named, derived placeholder count **2**, stale
  "four placeholder packages" / "no training logic ships yet" claims gone, the no-UI/storage/import/
  rule-engine/AI sentence kept), the `## Workspace layout` block (`fitness/` + `planner/` real, one
  `templates/` entry = directory line + file line naming both `marathon-2day-v1` files,
  `coach-engine/`/`agent/` byte-identical), and `## What exists after Phase 4 — and what does not exist
  yet` (four real / two placeholder, fitness + planner bullets, training bullet reduced to
  `Phases 5–11`). No code/script/config/manifest/lockfile/`templates/**` change; the developer edited no
  `tests/**` file.
- **QA-side (authorized, QA-only):** the three Phase 02 F11 validators adapted with positive pinning
  (`+325 −35`, one file) and the new independent suite
  `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts` (**390 lines / 15 tests**);
  `tests/f07/**` and the fixture `f11-phase1-baseline.md` byte-identical.
- **PM-read evidence, not report-only:** `README.md` read in full (summary/layout/what-exists as above);
  `packages/planner/src` = exactly **17** `*.ts`; `index.ts` value exports = **9** names — so the README
  claims match the delivered surface and overstate nothing; the adapted F11 file read:
  `packageInventory()` derives the placeholder set from `packages/*/src/index.ts` containing
  `PACKAGE_NAME` (with `>= 6` manifests and "not every package" guards), `statesCount()` pins the
  **derived** number (digit or English word), `checkLayout` keeps `deepEqual` over every non-adapted
  line plus `base.length + templateLines.length` with `templateLines.length === 2`, `checkWhatExists`
  keeps every Phase 1 bullet verbatim, forbids `fitness model`/`plan generator`/`template engine` as
  missing, requires the eight still-missing items, derives the later range (`< 5` rejected) and
  rejects an empty does-not-exist block; the five other validators and seven helpers unchanged; 19
  `it`s before and after.
- **Measured (QA, independently reproduced):** F07 QA suite **15/15**; `tests/f07` **56/56**
  byte-untouched; adapted F11 **19/19 ×3** zero `not ok` (red-first 12 pass / 7 fail, exactly the seven
  disclosed); `tests/phase-02` **265/265** zero `not ok`; install/lint/format 0; `pnpm typecheck` **8**
  `Done`; `pnpm test` **64 files / 1951 tests** ×4 `NODE_ENV`; build = pinned baseline; `test:e2e` 0;
  `tests/f01` **78/78**, `f02` 38/38, `f03` 76/76, `f04` **121/121**, `f05` 89/89, `f06` 56/56,
  `f07` 56/56 (**514/514** sequential, zero `not ok`); isolated Phase 02 **47 / 2371**; isolated
  Phase 03 **44 / 742** + `node --test` **71 suites / 207 tests**; isolated phase-04 runner **48 / 1100**
  (3/6 passes `1100/1100`, 3/6 `1099/1100` = `D-04-F06-1`). Bite evidence: the Phase 1 fixture still
  fails all three adapted validators (25 / 22 / 17 problems), 9 QA mutants + the third-placeholder
  boundary + the empty-does-not-exist mutant each fire, and the new F07 suite's 5 README mutants each
  fail 1-2 arms.
- **Notes ruled N-01 … N-05:** **N-01** AC-F07-7's predicted `tests/phase-02` denominator **264 → 265**
  as measured (criterion substance "zero `not ok`" met; card corrected in its Amendment Log, no defect);
  **N-02** `D-04-F06-1` / `B-04-19` **reproduced 3 of 6** isolated runs (`1099/1100`) — pre-existing
  QA-owned F01 arm, byte-unchanged by F07, **stays backlogged and is deferred to the phase regression
  policy** (isolated runner, red reported in both forms, QA-only load-headroom fix authorized there if
  it recurs, assertion + bite control kept, no `skip`/retry); **N-03** the dev's Known Gaps reproduced
  exactly (the developer correctly stopped instead of editing `tests/**`); **N-04** the word/digit count
  wording accepted (the guard pins the **derived** number either way, third-placeholder boundary
  proved); **N-05** `templates/` is **two** layout lines, inside the authorized scope and positively
  pinned — card clarified, no AC change.
- **F11 adaptation confirmed in writing (§6 of the gate):** authorized, QA-only, scoping-only,
  **stricter** — derived inventory, exact remaining-line `deepEqual`, four real lines + exactly two
  `templates/` lines, derived range, required missing list, non-empty does-not-exist block, Phase 1
  bullets verbatim, five validators + seven helpers unchanged, 12 negative controls kept (3 re-pointed
  only where the removed literal is the stale claim; each re-pins the new positive fact), fixture and
  `tests/f07/**` untouched, DR-55 (1)-(5) satisfied.
- **`B-04-21` — F07 commit + fresh-clone re-check AUTHORIZED:** `phase-04: README Phase 4 refresh
  [F07]`, **explicit paths only, never `git add -A`** (`apps/web/.vite/`, `.openidea/` and the
  pre-existing `.commandcode/taste/taste.md` modification stay out); path list in gate §7 and
  §"F07 commit and the one-clone group" below. **That one clone closes `B-04-01`, `B-04-02` (clone
  half), `B-04-03`, `B-04-04` (clone half), `B-04-07`, `B-04-10`, `B-04-17`, `B-04-18` and `B-04-21`**,
  with the **F07-era** numbers superseding the F06-era ones. **`B-03-01` CLOSED.** Nothing merged, no
  tag, no `OWNER_APPROVED.md`; PM wrote no code, test, config, script or git command.


## F06 gate record (ACCEPT at rework loop 0 — DR-62, 2026-12-17)

- Gate `features/F06-diff-and-rebaseline-gate.md` §1-§8. QA verdict **PASS WITH NOTES**, **0 blocker /
  0 major / 1 minor** (`D-04-F06-1`, QA-owned **pre-existing** F01 arm — **not** F06 code),
  **AC-F06-1 … AC-F06-10 all PASS**; **no rework round consumed (loop 0/3)**; nothing waived, nothing
  backlogged in place of a fix.
- Accepted: `packages/planner/src/diff.ts` (**397** lines — `diffPlans` + `SessionDiff`/`WeekDiff`/
  `PlanDiff`; weeks by `weekNo` ascending, sessions by `(day, slot, id)`, `changedFields` in the
  REQ-F06-2 order, `before`/`after` rebuilt field by field as deep copies) and `rebaseline.ts` (**288**
  lines — `rebaselinePlan(plan, newVdot, now)`: `week.startDate <= now` passes through untouched, every
  future week re-priced from `trainingPaces(newVdot)` + the label's own `±N s` offset for the six VDOT
  tokens only, `version + 1`, `updatedAt = ${now}T00:00:00.000Z`, every other envelope field verbatim,
  `planSchema.parse`, `diff = diffPlans(plan, newPlan)`), one colocated test per module (**27** + **66**),
  the additive barrel lines and `index.test.ts` names. `packages/planner/src` **13 → 17**, barrel runtime
  surface **7 → 9**; **`generate-plan.ts` untouched** (REQ-F06-7's label form was already the delivered
  behaviour); no `tests/**` edit by the developer.
- **PM-read evidence, not report-only:** `src` = exactly **17** `*.ts`; `index.ts` value exports = 9 names
  (`PLANNER_LIMITS`, `diffPlans`, `evaluateExpression`, `parseExpression`, `generatePlan`,
  `parsePaceToken`, `TemplateValidationError`, `parseTemplate`, `rebaselinePlan`) with the three F06
  types type-only; no `new Date`/`Date.now`/`Math.random`/`console.`/`node:`/`process.` in
  `diff.ts`/`rebaseline.ts`; `rebaseline.ts` imports only `@coach/fitness`, `@coach/shared`, `./diff`,
  `./pace-token`; `generate-plan.ts:1118/1123` `resolveTargets` → `const label = segment.pace;`
  (`:1498` the `goal`/`current_race` test branch); `tests/f01/workspace-contract.test.mjs:526`
  `src contains exactly the seventeen F06 files`; `f01-package-and-purity.test.ts:34` `SRC_FILES` = 17
  (comment `:28-33` states the DR-55 (1) form); `f06-barrel.test.ts:21-36` exact 9-name array +
  `toHaveLength(9)`; the F05 snapshot is present and **not** regenerated.
- **Safety evidence:** three delivered-code mutants killed by the QA suite — **M1** `<=` → `<` on the
  frozen-week rule (**7** failed / 149 passed), **M2** the version bump dropped (**6** / 150), **M3** the
  label offset dropped (**4** / 152) — restored copy **156/156**. The frozen-past contract proven at the
  mid-plan, week-start, ±1-day, all-future and all-past boundaries **and on the real owner plan**
  (17 of 30 weeks byte-identical, `changedWeeks` exactly `18…30`, in-progress week 17 frozen);
  only paces move, `goal`/`current_race` byte-equal.
- **Measured (QA, independently reproduced):** F06 suite **8 files / 156 tests ×3 isolated, zero
  flakes**; isolated phase-04 runner **47 files / 1085 tests** — **20/22** runs `1085/1085`, **2/22**
  `1084/1085` (only `D-04-F06-1`), that file isolated **17/17 ×3**; `pnpm test` **64 files / 1951
  tests** ×4 `NODE_ENV` (planner **9 / 466**); `tests/f01` **78/78**, `tests/f04` **121/121**,
  `tests/f05` **89/89**, `tests/f06` 56/56, `tests/f07` 56/56; `tests/phase-02` **265/265** zero
  `not ok` + isolated **47 / 2371** (one concurrent run `2369/2371` = the `B-02-22` load class,
  reproduced green serially); isolated Phase 03 **44 / 742** + `node --test` **71 suites / 207 tests**;
  install/lint/format 0; `pnpm typecheck` **8** `Done`; build = pinned baseline.
- **`DR-55` (1)-(5) confirmed for all twelve** extended QA files: exact flat sets — planner `src`
  **13 → 17**, `PRODUCTION_MODULES` **6 → 8**, `COLOCATED_TEST_FILES` **7 → 9**,
  `ALLOWED_PRODUCTION_PATHS` **+4** in `f02-`/`f03-scope-boundary` (all four are F06 Scope In), runtime
  surface **7 → 9** in the four barrel suites, `f05-scope-seam` length pin **13 → 17**; nothing
  deleted/skipped/focused/lowered; both new runtime names in **every** exact barrel array (`f05`
  correctly carries none) and the four new files in every exact set; every bite control kept and still
  biting (`f01-guard-bite` 8/8, `f05-scope-seam` 19/19, `f01-package-and-purity` 17/17); per-assertion
  before → after reported. `G-04-F02-01` / `G-04-F03-01` stay CLOSED; no new guard-scope omission
  (`G-04-F06-01` not needed).
- **`D-04-F06-1` ruling — backlog `B-04-19`, not a stabilization round now:** the F01
  `typechecks a virtual planner module … (strict)` arm (`f01-package-and-purity.test.ts:519-543`,
  `ts.createProgram` + `getPreEmitDiagnostics`) is QA-owned, pre-existing since F01, **byte-unchanged**
  by this pass, red in **2 of 22** exhaustive-isolated runs, green isolated **17/17 ×3** and in the 19
  runs that followed; a blind timeout/serialization/retry fix inside a feature pass is forbidden by
  DR-55 C(2) / the DR-57 D policy and no AC depends on it. Policy until closed: strict assertion and
  bite control kept, no `skip`/`todo`/`only`, no retry-to-green; claims reported in both forms; the
  **phase regression runs the phase-04 runner isolated** and may apply a **QA-only load-headroom fix to
  that one arm** if it reproduces there (assertion kept, before → after reported).
- **Notes ruled:** **N-01** the `[1, 3600]` guard is reachable from below (`rep-600s` at VDOT 85);
  upper bound unreachable through the delivered model → confirmed, guard kept, no clamp;
  **N-02** an empty label is rejected by `planSchema` first (message names `plan`) → accepted,
  fail-closed either way, order `plan → newVdot → now` recorded; AC-F06-7's "naming the label" arm proven
  with a non-empty unknown label + hostile payloads (no HTML echo, no execution); **N-03** session
  ordering is string-lexicographic `(day, slot, id)` → literal REQ-F06-2 contract, forward note
  **`B-04-20`**; **N-04** `diffPlans` shape guard only, deep parse in `rebaselinePlan` → accepted;
  **N-05** output-neutral, F05 snapshot not regenerated (`f05-owner-snapshot` **22/22**, no before →
  after owed); **N-06** QA cannot reproduce the dev's pre-pass red baseline (pins already applied) →
  accepted. **Dev assumptions 1-10 confirmed, none a card change** — incl. `changedFields:
  readonly string[]` per the printed Interface Contract (the narrower union is **not** required), the
  whole-week add/remove `changedFields: []` + `startDate` from the present side **recorded as the PM
  default**, and the `version` safe-integer throw as **REQ-F06-9's own clause** (not a schema ceiling →
  **`B-02-10` stays discharged**).
- **`B-04-18` — F06 commit + fresh-clone re-check AUTHORIZED:** `phase-04: diff and rebaseline [F06]`,
  **explicit paths only, never `git add -A`** (`apps/web/.vite/`, `.openidea/` and the pre-existing
  `.commandcode/taste/taste.md` modification stay out); path list in gate §7 and §"F06 commit and the
  one-clone group" below. **That one clone closes `B-04-01`, `B-04-02` (clone half), `B-04-03`,
  `B-04-04` (clone half), `B-04-07`, `B-04-10`, `B-04-17` and `B-04-18`**, with the **F06-era** numbers
  superseding the F05-era ones. Nothing merged, no tag, no `OWNER_APPROVED.md`; PM wrote no code, test,
  config or git command.


## F05 gate record (ACCEPT at rework loop 0 — DR-61, 2026-12-17)

- Gate `features/F05-builtin-marathon-template-gate.md` §1-§7. QA verdict **PASS WITH NOTES**,
  **0 blocker / 0 major / 0 minor**, **AC-F05-1 … AC-F05-9 PASS** — the delivery has **no defect**; its
  only defect was the card's own, corrected **before** QA by `DR-60 B` (loop stayed **0**). Accepted:
  `templates/marathon-2day-v1.json` (**4 573 B**, §4.1 header verbatim + **13** sessions),
  `templates/marathon-2day-v1.csv` (**896 B**, header + **13** rows, LF, comma-free cells),
  `packages/planner/src/builtin-template.test.ts` (**12** colocated tests, the **only** `node:` importer,
  `import.meta.url` paths) and the QA-owned owner snapshot
  (`tests/phase-04/f05-builtin-template/owner-plan.snapshot.json`, **75 222 B**); `src` **12 → 13**,
  runtime surface stays **7**, no `tests/**` edit by the developer.
- **PM-read evidence, not report-only:** `grep -rn "from 'node:" packages/planner/src` → **1 hit**
  (`builtin-template.test.ts:1` importing exactly `node:fs`), planner `src` = exactly **13** files,
  `templates/marathon-2day-v1.csv` = **14** lines with the three `taper` long rows
  `progress-16 / -20 / -24`, JSON taper longs at `:131/:138/:145` (+ `progress-8` peak finish `:111`).
- **Measured (QA, independently reproduced):** phase-04 runner **34 / 837 with 12 authorised reds →
  39 files / 927 tests green ×3** (zero flakes); `pnpm test` **62 files / 1856 tests** ×4 `NODE_ENV`
  (planner **7 / 371**); install/lint/format 0; `pnpm typecheck` **8** `Done`; build = pinned baseline;
  `tests/f01` **76/78 → 78/78**; `node --test tests/f04` **121/121**; `tests/f05` **89/89**;
  `tests/phase-02` **265/265** zero `not ok` + isolated **47 / 2371**; isolated Phase 03 **44 / 742** +
  `node --test` **71 suites / 207 tests** zero `not ok`.
- **`DR-60 A` landed exactly as authorised** (PM read the guard): `NODE_FS_SEAM_FILE` /
  `NODE_FS_SEAM_SPECIFIER` + `isNodeFsSeam` at `tests/f01/workspace-contract.test.mjs:551-554`; only that
  file's `node:` arm is exempt (`:581-582`, so `zod`/`dexie`/`hono` still bite), the allowance is
  **positive-pinned** (`:564-577` — must import `node:fs` **and** its node-specifier set must deep-equal
  exactly `['node:fs']`), the allowlist arm gains only `if (isNodeFsSeam(file, specifier)) continue;`
  (`:593`), the `files.length >= 8` floor and the flat exact **13**-file `src` pin are unchanged.
  **`DR-55` (1)-(5) confirmed for all seven** edited QA files (exact flat sets; nothing
  deleted/skipped/focused/lowered; the new file in every exact set with no new runtime symbol — the four
  barrel pins correctly unedited at **7**; every bite control kept plus **four** bite proofs reported; the
  before → after diff per assertion reported). `f02-`/`f03-scope-boundary`
  `ALLOWED_PRODUCTION_PATHS` **+3** confirmed additive (all three paths are F05 Scope In).
  `G-04-F02-01` / `G-04-F03-01` stay CLOSED; no new guard-scope omission (`G-04-F05-01` not needed).
- **Notes ruled:** **N-01** strides week emits a 6 km quality session with zero `targets` (**not** an AC
  violation, §4.1 verbatim) → **`B-04-14`**; **N-02** the 30 km peak is reached in week 18 and held to
  week 27 (**not** a defect — the ramp is §4.1 verbatim: 13 + 17, and the share warning fires) →
  **`B-04-15`**; **N-03** the week after the half test holds the 30 km long run (**not** a defect; no AC
  covers it, the generator's only scaling axis is the recovery week) → **`B-04-16`**; **N-04**
  `B-04-12`/`B-04-13` confirmed as recorded; **N-05** the snapshot is a regression lock — **standing rule:
  F06 must be output-neutral for `generatePlan`**, a legitimate change regenerates it **with the reason in
  the F06 gate** and before → after reported; **N-06** the CSV is invisible to `pnpm format:check` (no
  Prettier CSV parser) accepted, folded into **`B-04-06`**. The dev report's delivery-time
  `## Files Changed` (11 sessions) is accepted as the point-in-time record; the appended
  `## Card Correction 1 (DR-60)` is authoritative.
- **`B-04-17` — F05 commit + fresh-clone re-check AUTHORIZED:** `phase-04: built-in marathon template and
  owner snapshot [F05]`, **explicit paths only, never `git add -A`** (`apps/web/.vite/`, `.openidea/` and
  the pre-existing `.commandcode/taste/taste.md` modification stay out); path list and expected clone
  numbers in gate §6. **That one clone closes `B-04-01`, `B-04-02` (clone half), `B-04-03`, `B-04-04`
  (clone half), `B-04-07`, `B-04-10` and `B-04-17`**, and gate §6's F05-era numbers **supersede** the
  earlier per-feature expectations. Nothing merged, no tag, no `OWNER_APPROVED.md`; PM wrote no code,
  test, config or git command.

## F05 pre-QA rulings (DR-60, 2026-12-17) — DISCHARGED by the F05 gate (DR-61)

> **Discharged:** the developer applied `DR-60 B` in the four allowed paths (13 sessions, taper longs
> 14 / 10 / 6 km, `plannedKm` 18 / 14 / 10, week 30 Sunday **6 km**), QA applied `DR-60 A` exactly and
> verified **AC-F05-1 … AC-F05-9** against the corrected output, and the snapshot was locked on that
> output. Kept as the historical record of the two pre-QA decisions (no rework loop consumed).

- **Delivery (dev-measured, not yet QA-verified):** `templates/marathon-2day-v1.json` (4 180 B, the
  §4.1 header verbatim + **11** sessions) + `templates/marathon-2day-v1.csv` (782 B, header + 11 rows,
  LF, comma-free cells) + `packages/planner/src/builtin-template.test.ts` (396 lines, 10 colocated
  tests, the only `node:` importer in the package, `import.meta.url` paths) + the dev report. Root
  gates green as measured by the developer (install/lint/format 0, `pnpm typecheck` **8** `Done`,
  `pnpm test` **62 files / 1854 tests** ×4 `NODE_ENV`, planner **7 / 369**, build = pinned baseline,
  `tests/f04` **121/121**, phase-02 isolated **47 / 2371**, phase-03 isolated **44 / 742**); the two
  **expected** red groups are `tests/f01` **76/78** and the isolated phase-04 runner **825 / 837**
  (12 point-in-time pins). `src` **12 → 13**, runtime surface stays **7**, no `tests/**` edit by the
  developer.
- **`DR-60 A` — the `tests/f01` `node:`-import guard: QA-only, scoped, EXACT allowance AUTHORIZED.**
  The guard (~`tests/f01/workspace-contract.test.mjs:538`) forbids `node:` in every
  `packages/planner/src` `.ts` file, so the colocated test reads red — but **AC-F05-8 itself** says
  "nothing in `packages/planner/src` imports `node:fs` **outside the test file**" and **REQ-F05-6**
  names that file as the read seam, so the contract intends the exception. Authorized: one file
  (`builtin-template.test.ts`), one **exact specifier** (`node:fs`, no `node:*`, no `node:fs/promises`,
  no second `node:` specifier), **positive-pinned** (the file must import `node:fs`); every other file
  keeps the byte-identical `['node:','zod','dexie','hono']` loop, `zod`/`dexie`/`hono` still bite on
  the exempt file, the allowlist arm and the `files.length >= 8` floor are unchanged, **two bite
  proofs** are reported (`node:path` in the test file → red; `node:fs` in `generate-plan.ts` → red) and
  the before → after diff per assertion. **Rejected:** moving the read out of `packages/planner/src`
  (contradicts REQ-F05-6/AC-F05-7) and a blanket "tests may import `node:`" allowance (a real
  loosening). The `f02-scope-boundary` `ALLOWED_PRODUCTION_PATHS` **+3** (test file + the two
  `templates/` files) is confirmed as an additive card-Scope-In extension under DR-55 (2)-(3).
- **`DR-60 B` — the taper long run: CARD AMENDED, developer edit ordered, NOT a rework.** The literal
  `progress` / `easy_slow` taper long run resolves to the held 30 km peak, so weeks 28-30 carried a
  30 km Sunday long run — week 30's on the race date `2027-06-20` — contradicting Appendix B line 667
  ("a **3-week taper**", "**shorter volume**"). Amended: three relative `taper` long sessions
  `progress-16` / `progress-20` / `progress-24` → **14 / 10 / 6** km against the 30 km peak, one per
  taper week via the existing `phaseIndex % count` rotation; `progress-N` = `max(0.1, target − N)`
  (`generate-plan.ts:1178`, `:1183-1193`), so nothing new is invented. New **AC-F05-9** pins the
  reduction (14.0 > 10.0 > 6.0 km, `plannedKm` 18.0 / 14.0 / 10.0, all below the last non-taper week,
  week 30's Sunday session ≤ 6 km, taper quality still the fixed 4 km one); AC-F05-2 amended. **Nothing
  binding moved:** thresholds, pace-token/size/CSV rules and AC-F05-1/3/4/5/6/7/8 are byte-unchanged.
  Allowed files: the JSON, the CSV, the colocated test, the dev-report addendum — nothing else; `src`
  stays **13**, surface stays **7**. Expected: **13** sessions (CSV header + 13 rows).
- **`DR-60 C` — the CSV cannot carry `count`/`seconds`: ACCEPTED, JSON-only.** The cell grammar
  `type[:distanceKm[:pace]]` (REQ-F03-5 / DR-50 A2) cannot express the strides `count: 4` /
  `seconds: 20` or the cruise `count: 3`; widening it is `parse-template`'s contract (F03, closed at
  AC-F03-12), outside F05. The round trip that must hold is order + `phase`/`slot`/`kind` + pace tokens
  (AC-F05-4), documented in the test's `SessionSignature` → **`B-04-12`** (non-blocking).
- **Rework accounting: F05 stays at loop 0.** This is a PM card correction ordered **before any QA
  round ran** on F05 (the DR-41 F02-round-1 and DR-56 narrowing precedents). Backlog additions:
  **`B-04-12`**, **`B-04-13`**. Not blocked, no escalation open, nothing merged, no tag, no
  `OWNER_APPROVED.md`; PM wrote no code, test, config or git command.

## F04 gate record round 2 (ACCEPT, rework loop 1 closed — DR-59, 2026-12-17)

- Gate `features/F04-generate-plan-gate.md` §R2 (+ §1-§7 as the round-1 record). QA verdict **PASS
  WITH NOTES**: **0 blocker / 0 major / 1 minor** (`D-04-F04-3`), **AC-F04-1 … AC-F04-14 PASS**;
  **`D-04-F04-1` and `D-04-F04-2` CLOSED**; F04 suite **11 files / 217 tests** green ×3; phase-04
  runner **34 files / 837 tests** green ×3; `pnpm test` **61 files / 1844 tests** ×4 `NODE_ENV`
  (planner **6 / 359**); `tests/f01` **78/78**, `tests/f04` **121/121**, `tests/f05` **89/89**,
  `tests/f02` 38/38, `tests/f03…f07` **398/398** sequential; phase-02 **265/265** zero `not ok` +
  isolated **47 / 2371**; isolated Phase 03 **44 / 742** + **71 suites / 207 tests** zero `not ok`;
  install/lint/format 0, `pnpm typecheck` **8** `Done`, build = pinned baseline.
- **`D-04-F04-3` ruling (the one decision):** the retained class of `shrinkWeekToCap` (a template
  session whose **own fixed segments** hold it above 0.1 km keeps the template targets when the floor
  build still exceeds the cap — `stepKm = 0` week 17 **34.1 / long 13.0**, `40 km test` week 17
  **69.0 / long 29.0**) is **ACCEPTED as a clarification, not fixed**: AC-F04-14's floor clause means
  the **reachable** minimum and the shrink **stops at the first point where (c1) holds**, so
  template-authored volume that already satisfies (c1)/(c2) is not shrunk further. Reasons: the
  clause would otherwise contradict its own stop rule; the 0.1 km floor is arithmetically unreachable
  for that class (the card's own Stop-and-report case); AC-F04-13's pinned default-plan week 17
  (long **15.2**) is the same fixture shape, so a literal reading would make AC-F04-13 and AC-F04-14
  mutually unsatisfiable; and both bounds hold in the class, with a planner-caused overshoot still a
  violation (QA `56.3` control). The "unconditional floor build" alternative reds `f04-warnings:101`
  (1 of 835) with **no** authorized re-baseline and no guardrail gain → rejected. **Nothing binding
  moved** (cap, c1, c2, 0.11 km tolerance, floors, the two original exceptions, four warning codes,
  the 26 km arm's `26.1` / floor list / `≤ 26.2` / both bite controls byte-unchanged); **no code
  change and no test change** at this gate. Residual scope → **`B-04-11`**.
- **`B-04-10` (commit) AUTHORIZED** — F04 commit `phase-04: generate plan [F04]`, explicit paths
  only, never `git add -A`; path list and expected fresh-clone numbers in gate §R2.4. **`B-04-11`**
  opened non-blocking. **Not blocked, no escalation open, no rework loop 2.** Nothing merged, no tag,
  no `OWNER_APPROVED.md`; PM wrote no code, no test, no config, no git command.

## F04 gate record round 1 (SEND BACK at rework loop 1 — DR-58, superseded by the round-2 ACCEPT)

- Gate `features/F04-generate-plan-gate.md` §1-§7. QA verdict **FAIL**, **0 blocker / 2 major / 0
  minor**; AC-F04-1, 2, 5, 6, 7, 8, 9, 10, 11, 12 **PASS**, **AC-F04-3 / AC-F04-4 FAIL**; phase-04
  runner **34 files / 835 tests — 832 pass / 3 fail** (2 + 1 reds), 3/3 identical; root gates green
  (`pnpm test` **61 / 1834** ×4 `NODE_ENV`, planner **6 / 349**).
- **`D-04-F04-1` (major, delivered code) — fix now (R-01), not backlog.** A recovery week re-derives
  its **own phase's** slot targets from the previous week's targets and scales each segment
  independently, so at a phase boundary the non-linear shapes drift, a quality slot the previous week
  did not deliver (test/5K TT) is re-introduced and scaled in, and per-segment rounding accumulates:
  `week 2 recovery km 9.5 vs 6.50`, `week 18 recovery km 10.6 vs 7.60`, **277** recovery violations in
  the 500-case grid (267 at phase boundaries, 10 rounding drift 0.11-0.15 km) — AC-F04-4 / REQ-F04-3
  breached. Allowed files: `generate-plan.ts`, `generate-plan.test.ts`, the dev report. Expected:
  `|scalable(recovery) − base(P) × recoveryWeekFactor| ≤ 0.11 km` for every plan, with the base = the
  previous non-recovery week's delivered template-derived run distance, a recovery week never larger
  than the week it recovers, one quality + one long session kept (AC-F04-2), the 0.1 km floors, the
  `plannedKm` definition, and the green pins unchanged (week 1 = 18.0, week 4 = 14.7, week-17 long
  15.2). QA's two red tests must flip PASS **unedited**; default **+ a scratchpad pre-fix copy re-reds
  them**. No new export/file/signature (`src` **12**, surface **7**).
- **`D-04-F04-2` (major, delivered code) — fix now (R-02) + a narrowing card amendment.** A template
  declaring a fixed 26 km test in week 6 yields 23.0 → 44.0 km (**+91 %**, long-run share 0.59 < 0.6,
  so neither existing exception applies); `shrinkWeekToCap` sees the floor still exceeds the cap and
  **keeps the template targets** (an 18 km long run beside the test) instead of minimizing. PM-verified:
  for that fixture **no fully compliant plan exists** (26.1 needs a preceding week ≥ 23.63 km, and the
  template's own ramp fixes week 5 at 23.0 — REQ-F04-4 forbids raising it), so a pure "fit" rework is
  impossible and a pure "warn" cannot satisfy a criterion measured on `plannedKm`. Ruling: **not** a
  blanket test exemption, **not** fail-closed, **not** a fifth warning code — instead exception **(c)**
  with two bounds: `plannedKm − fixedTestKm ≤ cap × prev + 0.11` (**c1**) and `plannedKm ≤ cap × prev +
  fixedTestKm + 0.11` (**c2**), plus **shrink-to-floor** (long run, then quality, 0.1 km steps,
  stopping as soon as the week fits). Expected: week 6 = **26.1**, remainder **0.1**, and every
  planner-caused overshoot still a violation. Card amended (REQ-F04-3 recovery base, REQ-F04-5 (c1)/(c2)
  + shrink-first, AC-F04-3 exception (c), AC-F04-4 base, **new AC-F04-13 / AC-F04-14**) — additive,
  nothing lowered; factor, tolerance 0.11, floors, the two original exceptions and the four warning
  codes unchanged. User-facing spike signalling → **`B-04-09`** (Phase 8 R01 `volume_jump`).
- **QA re-baseline authorization (DR-58 §4):** only `f04-volume-rule.test.ts` + the
  `volumeRuleViolations`/`fixedTestKm` checkers in `helpers.ts`, under five conditions (amended form
  exactly; the 26 km arm asserts `plannedKm(week 6) ≤ 26.2`; bite controls preserved **and extended**;
  nothing else touched; before → after diff reported with a red-on-pre-fix / green-on-fix measurement).
  No other QA file, no `skip`/`todo`/`only`, no tolerance/timeout change.
- **Closure (§5):** R-01 → the two red tests PASS unedited + `recoveryViolations ≡ []` over the owner
  plan, the every=2/0.5 arm, the every=1 arm and the 500-case grid + the pins unchanged. R-02 →
  amended criterion green with the shrink assertion and both new bite controls, the default plan and the
  grid still 0 violations under the **amended** checker, the four warning codes unchanged. Both → the
  full root/regression gate list (`tests/f01` **78/78**, `tests/f04` **121/121**, `tests/f05` **89/89**,
  phase-02 **265/265** + isolated **47 / 2371**, Phase 03 **44 / 742** + **71 suites / 207**, phase-04
  runner isolated ×3) and AC-F04-1 … AC-F04-14 all PASS. A surviving major → rework loop 2 (max 3).
- **`B-04-10`** — F04 is uncommitted (HEAD `8fdb9b8`, clean clone **no**) and **no commit is authorized
  while the gate is SEND BACK**; the commit decision is taken at the ACCEPT gate, explicit paths only,
  never `git add -A`.


## F03 gate record round 2 (ACCEPT, rework loop 1 closed — DR-57, 2026-12-17)

- Gate `features/F03-parse-template-gate.md` §1-§7. QA verdict **PASS WITH NOTES**, **0 blocker /
  0 major / 0 open F03 minor**, **AC-F03-1 … AC-F03-12 PASS**, **`D-04-F03-1` CLOSED**. The workflow
  default applies with no PM override: the round-1 SEND BACK existed only because the defect was a
  requirement violation in delivered code and both ACCEPT routes breached a rule; rework 1 fixed it and
  QA re-verified **without touching its acceptance test**, so the objections are moot.
- **`D-04-F03-1` closure (evidence, not assertion):** the CSV `distance_km` cell is validated
  **unconditionally** in `buildCsvSession` (`parse-template.ts:313-321`) **before**
  `buildCsvSegments` (`:323`) through the new module-private `parseRowDistanceCell` (`:417-426`), which
  reuses the REQ-F03-5 predicate `isValidDistance` (`:573-597`, `PLANNER_LIMITS.distanceTokens` +
  `progress-<N>` `N` in `1..200`) plus `DECIMAL_CELL_PATTERN` and only adds `Number.isFinite` —
  **no second token regex, no re-declared vocabulary, no new import**. Off-grammar token, control
  character and empty cell each produce **exactly one** `row <n>` issue with a fixed 72-char message
  (no user data) and **no partial session**; control characters are **rejected, never stripped**; the
  mapping rule is unchanged (explicit `type:<distanceKm>` wins, a valid unused cell is discarded with no
  issue). QA's round-1 red test flipped **PASS unedited** (mtime `14:48:40` < fix `15:44:28`) and on a
  scratchpad copy with the round-0 fail-open restored it **fails** with 24 AC-F03-12 cases
  (`Tests 25 failed | 256 passed (281)`) — the fix, not the test, is the change. No new export, file,
  signature or runtime name: `src` stays **10** files, barrel still exactly **6** runtime names.
- **Measured (QA round 2):** install 0; lint 0; `pnpm typecheck` **8** `Done`; `pnpm test` **60 files /
  1765 tests** ×4 `NODE_ENV` (planner **5 / 280**); format 0; build = pinned baseline; `tests/f01`
  **78/78**; `tests/f04` **121/121**; `tests/f05` **89/89** zero `not ok`; `tests/phase-02`
  **265/265** (69 suites) zero `not ok` + isolated **47 / 2371**; isolated Phase 03 **44 / 742** +
  `node --test` **71 suites / 207 tests** zero `not ok`; F03 QA suite **12 files / 281 tests** green
  (round-1 set **11 / 243**); phase-04 runner gate set **22 / 581 — 581/581 ×3**, full set **23 / 619**
  (11 of 13 invocations green; the two reds are `D-04-F03-2`).
- **`D-04-F03-2` → backlog `B-04-08`**, non-blocking: pre-existing **QA-owned** F01 guard-bite subtest
  (copies the tree, spawns a cold `pnpm install`) times out at 120 s in 2 of 13 full-parallel runner
  invocations, **8/8 isolated 3/3**. Not F03 code, not an F03 acceptance defect. **Policy (gate §4):**
  the timeout stays, no skip/retry/deletion/assertion change; runner claims reported as measured in both
  forms (aggregate + isolated re-run of any red); the **Phase 04 phase regression runs the phase-04
  runner isolated**; a **QA-only timeout-headroom raise or serialization is authorized at the phase
  regression** if it reproduces (headroom only — real assertion kept, bite control intact, before →
  after reported); the phase-04 runner must be **green in the form it is run at the gate** (isolated ×3).
- **Confirmed in writing:** the six DR-53 C / DR-54 / DR-55 QA pin edits stay scoping-only/additive/
  stricter (exact sets, nothing deleted/skipped/loosened, new symbols pinned, bite controls biting,
  diffs reported); `B-04-04` / `D-04-F02-1` **measured closed** (F01 phase-04 suite **57/57** — DR-54
  predicted 56, the +1 is its own required AST bite control). Round-2 notes N-10 … N-14 ruled
  (N-10 additive counts, N-11 bite controls, **N-12** QA's self-inflicted unformatted-file reds
  self-disclosed and fixed on its own file only, re-measured 78/78 + 89/89, **N-13** the `B-02-22`
  property-suite class — policy §4(3) now covers Phase 04, N-14 evidence integrity); round-1 rulings
  N-01…N-09 and dev assumptions 1-11 stand, dev rework assumptions 1-6 confirmed.
- **`B-02-08` Phase 4 half — CLOSED** (control characters rejected, never stripped, in JSON and in every
  CSV cell). The Phase 8 half stays open with its Phase 8 owner. **`B-04-05`** and **`B-04-06`** stay open,
  non-blocking. `G-04-F02-01` / `G-04-F03-01` stay CLOSED.
- **`B-04-07` — F03 commit + fresh-clone re-check, AUTHORIZED** (`phase-04: parse template from JSON and
  CSV [F03]`; **explicit paths only, never `git add -A`**). Nothing merged, no tag, no `OWNER_APPROVED.md`,
  no code/test/git write by PM.

## F03 fresh-clone re-check (`B-04-07`, outstanding)

QA re-runs from a fresh `git clone` at the F03 commit: clone `git status --porcelain` empty before and
after; `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm format:check` 0; `pnpm typecheck` **8**
`Done`; `pnpm test` **60 files / 1765 tests** ×4 `NODE_ENV` (`packages/planner` **5 / 280**);
`pnpm build` = pinned baseline; `pnpm test:e2e` 0 (Phase 9 notice); `tests/f01` **78/78** (exact flat
**10**-file planner `src` set, runtime surface **6** names), `tests/f02` 38/38, `tests/f03…f07`
**398/398** sequential → Phase 01 **514/514**, `tests/f04` **121/121**, `tests/f05` **89/89**;
`tests/phase-02` `node --test` **265/265** zero `not ok` + isolated Vitest **47 / 2371**; isolated
Phase 03 **44 / 742** + `node --test` **71 suites / 207 tests** zero `not ok`; isolated phase-04 runner
**23 files / 619 tests** ×3 (§4(3) of the F03 gate). One clone closes `B-04-01`, `B-04-02` (clone half),
`B-04-03`, `B-04-04` (clone half) and `B-04-07`.

## History — F03 round 1 (SEND BACK at rework loop 1, DR-56, superseded by the round-2 ACCEPT)

QA verdict **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor `D-04-F03-1`**, AC-F03-1 … AC-F03-11
PASS; the gate was SEND BACK because the defect was a requirement violation in delivered code and
neither ACCEPT route was available (backlog would force QA to weaken/delete its red test — a QA suite
cannot be red at a phase gate; a card amendment would delete the unconditional half of REQ-F03-6).
**R-01** allowed files `parse-template.ts`, `parse-template.test.ts`, the dev report; the card was
amended (REQ-F03-6 clarification, **AC-F03-12**, the `taperWeeks` / `MAX_TAPER_WEEKS = 16` note);
`B-04-05` / `B-04-06` opened non-blocking; rework loop 1/3, not blocked; no commit while SEND BACK.
Rework 1 landed exactly that scope and round 2 closed it.


## F03 QA pass authorization (DR-55, 2026-12-17) — QA-only, scoping-only, stricter, no PM round trip

> **Superseded (historical):** the QA pass ran as authorized below (all six pin edits landed,
> `B-04-04` measured closed) and produced `D-04-F03-1`, so F03 first went **SEND BACK at rework loop 1**
> (DR-56) and then **ACCEPT at round 2** once rework 1 closed that defect (DR-57). See §"F03 gate
> record round 2". The standing DR-55 authorization itself remains in force for F04-F06.

- **`G-04-F03-01` (PM card guard-scope omission) — CLOSED on the spot.** The F03 card's QA-only line
  named `tests/f01/workspace-contract.test.mjs` and the three
  `tests/phase-04/f01-planner-skeleton-and-workspace-links/*` files (with the DR-54 bullet), but the
  F02 suite — written during F02 QA, after DR-53 C was adopted — carries the same point-in-time facts.
  Measured phase-04 runner: **337 tests, 326 pass / 11 fail**; `tests/f01` **77/78** (the one red is
  the card's own pre-authorized `src` 8 → 10 pin). **No developer defect; nothing lowered; the
  developer edited no `tests/**` file. Rework loop stays 0.**
- **DR-55 (standing, current and remaining F03–F06 features):** in a feature's QA pass QA may update
  **any and all earlier phase-04 QA pin files** — f01, f02, … f0N for every `M < N` — so each feature
  extends the exact sets, runtime surfaces, purity/scope pins and barrel arrays its own delivered
  contract requires, **without another PM round trip** (DR-53 C stays satisfied and is superseded as
  an enumeration). Five conditions, all mandatory: **(1) exact sets** (flat exact `toEqual` /
  `deepStrictEqual` / `length`, never wildcards, `>=`, "at least", or a set derived from the
  filesystem or the module's own exports); **(2) no deletions, skips or loosening** (no
  `skip`/`todo`/`only`, no early return, no swallow, no tolerance/threshold/timeout change, no
  allowlist widening, no non-point-in-time assertion touched); **(3) pin new symbols** (every runtime
  symbol the card's Interface Contract enumerates, in every exact array; every new file in every
  exact set); **(4) preserve bite controls** (every negative control / guard-bite / mutant proof kept
  and still biting on a removed **or** extra entry); **(5) report diffs** (the test report lists each
  edited file with before → after per assertion and confirms (1)-(4); the PM gate reviews the diff).
  An edit that cannot be made under (1)-(4) → **QA stops and reports**; PM rules.
- **F03 QA pass scope (in order):** (a) apply the **DR-54** AST-import fix (`B-04-04`,
  `f01-package-and-purity.test.ts`: AST detection over the same exact file set, same allowlist, bite
  control, cosmetic title) → F01 suite **56/56**, `tests/f01` **78/78**; (b) extend the card-named
  `f01` pins (`SRC_FILES` **8 → 10** both arms + exact production/colocated module lists, runtime
  surface **4 → 6**, guard-bite title "eight-file" → "ten-file"); (c) extend the now-authorized `f02`
  pins — `f02-barrel.test.ts` exact runtime surface **4 → 6** (both arms) and
  `f02-scope-boundary.test.ts` exact flat set **8 → 10** + `ALLOWED_PRODUCTION_PATHS`
  `+parse-template.ts`, `+parse-template.test.ts`; (d) extend `tests/f01/workspace-contract.test.mjs`
  planner exact `src` **8 → 10**; (e) verify **AC-F03-1 … AC-F03-11** and report as measured: install
  0, lint 0, `pnpm typecheck` **8** `Done`, `pnpm test` ×4 `NODE_ENV` (dev baseline **60 files /
  1759 tests**, planner **5 / 274**), format 0, build = pinned baseline, `tests/f01` **78/78**,
  `tests/f04` **121/121**, `tests/f05` **89/89** zero `not ok`, `tests/phase-02` **265/265** zero
  `not ok` + isolated **2371/2371**, isolated Phase 03 **742** + `node --test` **71 suites / 207
  tests** zero `not ok`, phase-04 runner **green** (337 + QA's new F03 tests, ×3 isolated, zero
  flakes).
- **No F03 commit is authorized while the gate is pending**; the commit and fresh-clone re-check are
  decided at the F03 gate. `B-04-01` … `B-04-04` unchanged.

## F02 record (ACCEPT at rework loop 0 — DR-54)

- QA verdict **PASS WITH NOTES**, **0 blocker / 0 major**, **1 minor `D-04-F02-1`** (pre-existing
  QA-owned guard overreach in an F01 pin, **not F02 code**), **AC-F02-1 … AC-F02-8 PASS**. Gate:
  `features/F02-pace-tokens-and-expressions-gate.md`.
- Delivered `packages/planner/src/{pace-token,expression}{,.test}.ts` + additive barrel and
  `index.test.ts` names: `packages/planner/src` **4 → 8** files, runtime surface
  `['PLANNER_LIMITS']` → **1 → 4** names (`parsePaceToken`, `parseExpression`, `evaluateExpression`);
  module-private mirrors of the eight pace tokens / offset ceiling 600 / four variables / three
  functions / 500-char length / depth 8 (REQ-F02-7 forbids imports); single anchored pace regex, a
  hand-written recursive-descent expression parser closing at **six** `ExpressionNode` variants (the
  DR-53 D `binary` node included) and a `typeof`-first, no-precedence evaluator. `packages/planner/`
  `package.json`/`tsconfig.json`, `packages/shared/**`, `packages/fitness/**`, `pnpm-lock.yaml` and
  root configs unchanged; the developer edited no `tests/**` file.
- Measured (QA-run): install 0; lint 0; `pnpm typecheck` **8 `Done`**; `pnpm test` **59 files / 1704
  tests** ×4 `NODE_ENV` (planner project **4 files / 219 tests**: config 15, index 5, pace-token 73,
  expression 126); format 0; build = pinned baseline; `tests/f01` **78/78**, `tests/f04` **121/121**
  (`dependency-contract` 8/8), **`tests/f05` 89/89 with zero `not ok`** (`D-04-F01-01` closure
  reproduces); Phase 02 `node --test` **265/265** with zero `not ok` + isolated Vitest **47 / 2371**;
  isolated Phase 03 QA **44 / 742** + `node --test` **71 suites / 207 tests** with zero `not ok`;
  F02 QA suite **6 files / 281 tests, 3× green, 0 flakes**; phase-04 runner **11 files / 337 tests —
  336 passed, 1 failed (`D-04-F02-1`)**.
- `D-04-F02-1` **fix AUTHORIZED now, QA-only (DR-54) → `B-04-04`**, not backlog-only: the phase-04
  suite cannot be red at a phase gate and the red is a false positive. The raw-text
  `importSpecifiers()` arm matches `require("fs")` / `import("fs")` inside the string literals
  AC-F02-4 requires; the authorized form is TypeScript-AST detection over the same exact 8-file set
  (stricter; string literals ignored by construction) **plus a bite control** and the cosmetic
  describe-title correction. Closure: F01 suite **56/56**, phase-04 runner green (337 expected,
  reported as measured), ×3, `tests/f01` **78/78**; **before the Phase 04 gate**.
- **DR-53 confirmed in writing (DR-54 C):** the five DR-53 B test edits are scoping-only, additive
  and stricter; **DR-53 C** is in F03/F04/F05/F06 (plus the DR-54 bullet added to F03); **DR-53 D** is
  satisfied by the delivered six-variant AST (closed union, no evaluator precedence, malformed
  `binary` → `RangeError`) and by QA's exact deep-equality pins. Notes N-01 … N-07 ruled (N-05
  cosmetic title authorized; N-07 corrects DR-53 A's red count six → **seven** measured).
- **`B-04-03` — F02 uncommitted at gate time; commit AUTHORIZED** (`phase-04: pace tokens and
  expression parser [F02]`) with explicit paths only, never `git add -A`; the DR-54 fix, if it lands
  after, gets its own commit (`phase-04: AST import detection in F01 QA guard [gate]`).

## F02 fresh-clone re-check (`B-04-03`, outstanding)

QA re-runs from a fresh `git clone` at the F02 commit: clone `git status --porcelain` empty before and
after; `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm format:check` 0; `pnpm typecheck` **8**
`Done`; `pnpm test` **59 files / 1704 tests** ×4 `NODE_ENV` (`packages/planner` **4 / 219**);
`pnpm build` = pinned baseline; `pnpm test:e2e` 0 (Phase 9 notice); `tests/f01` **78/78** (exact flat
**8**-file planner `src` set, runtime surface 4 names), `tests/f02` 38/38, `tests/f03…f07`
**398/398** sequential → Phase 01 **514/514**, `tests/f04` **121/121**, `tests/f05` **89/89**;
`tests/phase-02` `node --test` **265/265** zero `not ok` + isolated Vitest **47 / 2371**; isolated
Phase 03 **44 / 742** + `node --test` **71 suites / 207 tests** zero `not ok`; isolated Phase 04
**11 files / 337 tests** ×3 — **green with the DR-54 fix, 336/337 without it** (report as measured).
One clone closes `B-04-01`, `B-04-02` and `B-04-03`.


## F05 commit and the one-clone group (`B-04-17`, AUTHORIZED at the F05 gate)

F05 is **uncommitted** (HEAD `88e660d` = `phase-04: generate plan [F04]`; QA Environment "clean clone:
no"). Orchestrator commits **`phase-04: built-in marathon template and owner snapshot [F05]`** with
**explicit paths only, never `git add -A`** (`apps/web/.vite/`, `.openidea/` and the pre-existing
`.commandcode/taste/taste.md` modification stay out): `templates/marathon-2day-v1.json`,
`templates/marathon-2day-v1.csv`, `packages/planner/src/builtin-template.test.ts`,
`tests/f01/workspace-contract.test.mjs`, the six edited `tests/phase-04/f01-…f04-…/**` pin files,
`tests/phase-04/f05-builtin-template/**` (incl. `owner-plan.snapshot.json`, 75 222 B), the F05 reports
(card, dev report, test report, gate) and the PM doc updates. `packages/planner/src/{index,index.test,
config,config.test,parse-template,generate-plan}{,*.test}.ts`, `packages/planner/{package,tsconfig}.json`,
`pnpm-lock.yaml`, `packages/shared/**`, `packages/fitness/**` and root configs are **unchanged and out**.

Then QA's fresh `git clone` re-check at that HEAD — **one clone closes `B-04-01`, `B-04-02` (clone half),
`B-04-03`, `B-04-04` (clone half), `B-04-07`, `B-04-10` and `B-04-17`.** Clone `git status --porcelain`
empty before and after; `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm format:check` 0;
`pnpm typecheck` **8** `Done`; `pnpm test` **62 files / 1856 tests** ×4 `NODE_ENV` (`packages/planner`
**7 / 371**); `pnpm build` = pinned baseline; `pnpm test:e2e` 0 (Phase 9 notice); `tests/f01` **78/78**
(exact flat **13**-file planner `src`, runtime surface **7** names), `tests/f02` 38/38, `tests/f03…f07`
**398/398** sequential → Phase 01 **514/514**, `tests/f04` **121/121**, `tests/f05` **89/89**;
`tests/phase-02` `node --test` **265/265** zero `not ok` + isolated Vitest **47 / 2371**; isolated Phase 03
**44 / 742** + `node --test` **71 suites / 207 tests** zero `not ok`; isolated phase-04 runner **39 files /
927 tests** ×3, zero `not ok` lines anywhere. **These F05-era numbers supersede** the per-feature
expectations recorded in the `B-04-01` / `B-04-03` / `B-04-07` / `B-04-10` rows and in the earlier
`F01`/`F02`/`F03` fresh-clone sections of this file — do not fail the clone against a stale expectation.

## F06 commit and the one-clone group (`B-04-18`, AUTHORIZED at the F06 gate)

F06 is **uncommitted** (QA Environment: "clean clone: no", HEAD `cef4551`). Orchestrator commits
**`phase-04: diff and rebaseline [F06]`** with **explicit paths only, never `git add -A`**
(`apps/web/.vite/`, `.openidea/` and the pre-existing `.commandcode/taste/taste.md` modification stay
out): `packages/planner/src/diff.ts`, `diff.test.ts`, `rebaseline.ts`, `rebaseline.test.ts`,
`packages/planner/src/index.ts`, `index.test.ts`; the twelve extended QA pin files —
`tests/f01/workspace-contract.test.mjs`,
`tests/phase-04/f01-planner-skeleton-and-workspace-links/{f01-package-and-purity,f01-barrel,f01-guard-bite}.test.ts`,
`tests/phase-04/f02-pace-tokens-and-expressions/{f02-barrel,f02-scope-boundary}.test.ts`,
`tests/phase-04/f03-parse-template/{f03-barrel,f03-purity,f03-scope-boundary}.test.ts`,
`tests/phase-04/f04-generate-plan/{f04-barrel,f04-determinism-purity}.test.ts`,
`tests/phase-04/f05-builtin-template/f05-scope-seam.test.ts`; `tests/phase-04/f06-diff-and-rebaseline/**`
(incl. `helpers.ts`); the F06 reports (card, dev report, test report, gate) and the PM doc updates.
**Unchanged and out:** the other `packages/planner/src` modules (`config{,.test}.ts`,
`pace-token{,.test}.ts`, `expression{,.test}.ts`, `parse-template{,.test}.ts`,
`generate-plan{,.test}.ts`, `builtin-template.test.ts`), `templates/**`,
`packages/planner/{package,tsconfig}.json`, `pnpm-lock.yaml`, `packages/shared/**`,
`packages/fitness/**`, root configs.

Then QA's fresh `git clone` re-check at that HEAD — **one clone closes `B-04-01`, `B-04-02` (clone
half), `B-04-03`, `B-04-04` (clone half), `B-04-07`, `B-04-10`, `B-04-17` and `B-04-18`.** Clone
`git status --porcelain` empty before and after; `pnpm install --frozen-lockfile` 0; `pnpm lint` 0;
`pnpm format:check` 0; `pnpm typecheck` **8** `Done`; `pnpm test` **64 files / 1951 tests** ×4
`NODE_ENV` (`packages/planner` **9 / 466**); `pnpm build` = pinned baseline; `pnpm test:e2e` 0 (Phase 9
notice); `tests/f01` **78/78** (exact flat **17**-file planner `src`, runtime surface **9** names),
`tests/f02` 38/38, `tests/f03…f07` **398/398** sequential → Phase 01 **514/514**, `tests/f04`
**121/121**, `tests/f05` **89/89**; `tests/phase-02` `node --test` **265/265** zero `not ok` + isolated
Vitest **47 / 2371**; isolated Phase 03 **44 / 742** + `node --test` **71 suites / 207 tests** zero
`not ok`; isolated phase-04 runner **47 files / 1085 tests** ×3, with `D-04-F06-1` (`B-04-19`) reported
in both forms if it reproduces. **These F06-era numbers supersede** the F05-era and per-feature
expectations recorded earlier in this file — do not fail the clone against a stale expectation.

## F07 commit and the one-clone group (`B-04-21`, AUTHORIZED at the F07 gate)

F07 is **uncommitted** (QA Environment "clean clone: no", HEAD `bbdb127`; every F07 number is
working-tree evidence). Orchestrator commits **`phase-04: README Phase 4 refresh [F07]`** with
**explicit paths only, never `git add -A`** (`apps/web/.vite/`, `.openidea/` and the pre-existing
`.commandcode/taste/taste.md` modification stay out): `README.md`,
`tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs` (the authorized QA-only
adaptation, `+325 −35`), `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts` (new
QA suite, 390 lines / 15 tests), the F07 reports (card incl. its Amendment Log, dev report, test
report, gate) and the PM doc updates. **Unchanged and out:** every `packages/**` module and manifest,
`templates/**`, `pnpm-lock.yaml`, all root configs, `tests/f01…f07/**`, `tests/phase-04/f01…f06/**`,
the fixture `tests/phase-02/f11-readme-phase2-refresh/f11-phase1-baseline.md`.

Then QA's fresh `git clone` re-check at that HEAD — **one clone closes `B-04-01`, `B-04-02` (clone
half), `B-04-03`, `B-04-04` (clone half), `B-04-07`, `B-04-10`, `B-04-17`, `B-04-18` and `B-04-21`**:
clone `git status --porcelain` empty before and after; `pnpm install --frozen-lockfile` 0; `pnpm lint`
0; `pnpm format:check` 0; `pnpm typecheck` **8** `Done`; `pnpm test` **64 files / 1951 tests** ×4
`NODE_ENV` (`packages/planner` **9 / 466**); `pnpm build` = pinned baseline (`dist/index.html`
0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7 entries / 347.71 KiB);
`pnpm test:e2e` 0 (Phase 9 notice); `tests/f01` **78/78** (exact flat **17**-file planner `src`,
runtime surface **9** names), `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` **121/121**,
`tests/f05` **89/89**, `tests/f06` 56/56, `tests/f07` **56/56** (**514/514** sequential with
`--test-concurrency=1`, zero `not ok`); `tests/phase-02` `node --test` **265/265** with zero `not ok`
(the adapted F11 suite **19/19**) + isolated Vitest **47 / 2371**; isolated Phase 03 **44 / 742** +
`node --test` **71 suites / 207 tests** zero `not ok`; isolated phase-04 runner **48 files / 1100
tests** ×3, with `D-04-F06-1` (`B-04-19`) reported in both forms if it recurs. The clone's README must
carry the **Phase 4** refresh (no "four placeholder packages", no "No training logic ships yet", no
`Phases 3–11` training bullet) and the adapted F11 file must be present. **These F07-era numbers
supersede** every earlier per-feature expectation in this file — do not fail the clone against a stale
number.

## Phase 04 regression (DISCHARGED — QA ran it at `e0862d4`, verdict PASS, 0 defects; DR-64)

> **Discharged.** The clone at `e0862d4` and the regression described below are what QA actually ran
> (`docs/reports/phase-04/phase-regression-report.md`, verdict **PASS**, **0 defects**); every number
> matched, the phase-04 runner came back **48 / 1100 ×3** isolated with **no** red run, and PM then
> wrote `phase-report.md` + `phase-gate.md` and set this file to `awaiting_owner`. Kept as the
> pre-regression plan of record.

QA runs the Phase 04 full regression (Phase 01-04) at the F07 HEAD: clone clean; install 0; lint 0;
format 0; `pnpm typecheck` **8** `Done`; `pnpm test` ×4 `NODE_ENV`; build = pinned baseline;
`pnpm test:e2e` 0; Phase 01 suites **514/514** sequential; `tests/phase-02` **265/265** zero `not ok`
+ isolated Vitest **47 / 2371** (isolated runner rule, `B-02-22`); Phase 03 **44 / 742** +
`node --test` 71 suites / 207 tests zero `not ok`; **phase-04 runner isolated** (`B-04-08` /
`B-04-19` policy: red reported in both forms, QA-only load-headroom fix authorized there if an arm
recurs, real assertion and bite control kept). Then PM writes `phase-report.md` + `phase-gate.md`,
sets this file to `awaiting_owner`, and updates `status.md`, `backlog.md`, `memory-bank/**`. **Owner
gate REQUIRED after that; only the owner writes `OWNER_APPROVED.md`; no milestone tag** (`m1-ready` is
only eligible after Phase 11 owner approval).

## Features

| Id | Feature | Card | Gate |
|---|---|---|---|
| F01 | planner skeleton, workspace links, `exports` keys, `PLANNER_LIMITS` | `features/F01-planner-skeleton-and-workspace-links.md` | **ACCEPT — rework loop 0** (`features/F01-planner-skeleton-and-workspace-links-gate.md`) |
| F02 | pace-token grammar + named-function expression parser | `features/F02-pace-tokens-and-expressions.md` | **ACCEPT — rework loop 0** (`features/F02-pace-tokens-and-expressions-gate.md`); 1 minor `D-04-F02-1` fixed QA-only by **DR-54** → `B-04-04` |
| F03 | `parseTemplate(json \| csv)` | `features/F03-parse-template.md` | **ACCEPT — rework loop 1, round 2** (`features/F03-parse-template-gate.md`); QA verdict PASS WITH NOTES, 0 blocker / 0 major / **0 open F03 minor**, AC-F03-1 … AC-F03-12 PASS, **`D-04-F03-1` CLOSED** (round-1 SEND BACK, DR-56, superseded); `D-04-F03-2` (pre-existing QA-owned infra) → `B-04-08`; commit + clone → `B-04-07` |
| F04 | `generatePlan` + warnings | `features/F04-generate-plan.md` | **ACCEPT — rework loop 1 spent and closed** (`features/F04-generate-plan-gate.md` §R2, DR-59); QA verdict PASS WITH NOTES, 0 blocker / 0 major, AC-F04-1 … AC-F04-14 PASS, `D-04-F04-1` + `D-04-F04-2` **CLOSED**, `D-04-F04-3` **closed as a card clarification** → `B-04-11`; commit + clone → `B-04-10` |
| F05 | built-in `marathon-2day-v1` template (JSON + CSV) + owner snapshot | `features/F05-builtin-marathon-template.md` | **ACCEPT — rework loop 0** (`features/F05-builtin-marathon-template-gate.md`, DR-61); QA verdict PASS WITH NOTES, **0 blocker / 0 major / 0 minor**, **AC-F05-1 … AC-F05-9 PASS**; `DR-60 A` `node:fs` allowance confirmed exactly; notes N-01…N-06 ruled → `B-04-14`/`B-04-15`/`B-04-16`, `B-04-06` extended; commit + clone → `B-04-17` |
| F06 | `diffPlans` + `rebaselinePlan` | `features/F06-diff-and-rebaseline.md` | **ACCEPT — rework loop 0** (`features/F06-diff-and-rebaseline-gate.md`, DR-62); QA verdict PASS WITH NOTES, **0 blocker / 0 major / 1 minor** (`D-04-F06-1`, QA-owned pre-existing F01 arm → `B-04-19`), **AC-F06-1 … AC-F06-10 PASS**; `src` **13 → 17**, surface **7 → 9**, `generatePlan` output-neutral; commit + clone → `B-04-18` |
| F07 | `README.md` Phase 4 refresh (`B-03-01`) | `features/F07-readme-phase4-refresh.md` | **ACCEPT — rework loop 0** (`features/F07-readme-phase4-refresh-gate.md`, DR-63); QA verdict PASS WITH NOTES, **0 blocker / 0 major / 0 minor**, **AC-F07-1 … AC-F07-8 PASS**; `tests/f07` 56/56 untouched, adapted F11 19/19 ×3 zero `not ok`, phase-02 265/265, phase-04 runner 48 / 1100 (3/6 = `D-04-F06-1`); `B-03-01` CLOSED; commit + clone → `B-04-21` |

## F01 record (ACCEPT, rework loop 0 — DR-52)

- QA verdict **PASS WITH NOTES**, **0 blocker / 0 major**, **1 minor `D-04-F01-01`** (pre-existing
  PM-owned doc row, not F01 code), **AC-F01-1 … AC-F01-8 all PASS**. Delivered
  `packages/planner/package.json` (exactly `@coach/shared` + `@coach/fitness` as `workspace:*`, no
  dev/peer/optional, no `zod`), `packages/planner/src/{config,config.test,index,index.test}.ts`
  (deep-frozen `PLANNER_LIMITS` with the **10** contracted keys; relative re-export barrel;
  `PACKAGE_NAME` retired), the one additive `"exports": { ".": "./src/index.ts" }` key in
  `packages/shared/package.json` and `packages/fitness/package.json`, `pnpm-lock.yaml` (planner
  importer only, `+8 / −1`); `packages/planner/tsconfig.json`, `packages/shared/src/**`,
  `packages/fitness/src/**`, root configs and `tests/**` untouched by the developer.
- Measured evidence: `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm typecheck` **8**
  `Done`; `pnpm test` **57 files / 1503 tests** ×4 `NODE_ENV` (`packages/planner` 2 files / 18
  tests); `pnpm format:check` 0; `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS
  7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7 entries / 347.71 KiB); `tests/f01` **78/78**
  (exact flat **4**-file planner `src` set), `tests/f04` **121/121**, `tests/phase-02` `node --test`
  **265/265** with zero `not ok`, isolated Phase 02 Vitest **47 files / 2371 tests**, isolated Phase
  03 QA **44 / 742**, isolated Phase 04 QA **5 files / 53 tests ×3**; seven guard-bite mutations fail
  closed. `tests/f05` **88/89** in the working tree — the single `not ok` is `D-04-F01-01`.
- `D-04-F01-01` **RESOLVED PM-doc-side** (DR-52 B): `docs/reports/owner-actions.md` rows
  `OA-01`/`OA-02`/`OA-03` restored to `pending — not yet reported by the owner`; **no QA guard
  adaptation** (adapting the `AC-F05-11` assertion would weaken the criterion). Closure: `tests/f05`
  **89/89** with zero `not ok` in the next QA pass, re-verified in the `B-04-01` clone; must close
  before the phase gate.
- Card corrected post-gate (DR-52 C): AC-F01-4 "11 contracted keys" → **10** (REQ-F01-4 / Interface
  Contract / DR-50 A4 enumeration is the contract; delivered object has exactly 10); AC-F01-6 counts
  updated to the measured **78 / 121 / 265**.
- QA guard adaptations confirmed in writing (DR-49 §C, DR-52 D): `tests/f01/lib.mjs`,
  `tests/f01/workspace-contract.test.mjs` (placeholder → positive pinning, exact 4-file `src` pin;
  the quote-tolerant lockfile key regex is scoping, not weakening), the Phase 02 manifest guard
  (`DEPENDENCY_FREE_PACKAGES` four, planner allowlist + positive importer pin, shared exact keys +
  `exports` value pin), `tests/f04/dependency-contract.test.mjs` (`PACKAGE_IMPORTER_DEPS`).
- **`B-04-01` — F01 uncommitted at gate time; commit AUTHORIZED** (`phase-04: planner skeleton,
  workspace links, PLANNER_LIMITS [F01]`), explicit paths only, never `git add -A`. Expected
  fresh-clone numbers in `features/F01-planner-skeleton-and-workspace-links-gate.md` §6 (= the
  `B-04-01` row): `pnpm test` **57 files / 1503 tests** ×4 `NODE_ENV`, `tests/f01` **78/78**,
  `tests/f02` 38/38, `tests/f03…f07` **398/398** sequential → Phase 01 **514/514**, `tests/f05`
  **89/89**, `tests/phase-02` **265/265** zero `not ok` + isolated **2371/2371**, Phase 03 isolated
  **742** + node **207** zero `not ok`, Phase 04 isolated **5 / 53**.

## F01 fresh-clone re-check (`B-04-01`, outstanding)

QA re-runs from a fresh `git clone` at the F01 commit: clone `git status --porcelain` empty before
and after; `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm format:check` 0;
`pnpm typecheck` **8** `Done`; `pnpm test` **57 files / 1503 tests** ×4 `NODE_ENV`;
`pnpm build` = pinned baseline; `pnpm test:e2e` 0 (Phase 9 notice); `tests/f01` **78/78**,
`tests/f02` 38/38, `tests/f03…f07` **398/398** sequential (Phase 01 **514/514**), **`tests/f05`
89/89** (`D-04-F01-01` closure), `tests/phase-02` **265/265** zero `not ok`, isolated Phase 02
Vitest **47 / 2371**, isolated Phase 03 **44 / 742**, Phase 03 `node --test` **71 suites / 207
tests**, isolated Phase 04 **5 / 53** ×3. One clone closes `B-04-01` and the `D-04-F01-01` closure;
must close before the phase gate.

## Phase Basis

- Previous phase: **03 approved by the owner on 2026-12-17** (`docs/reports/phase-03/OWNER_APPROVED.md`,
  "Authorized next phase: 04"); no `OA-06` item blocks Phase 4 (recorded defaults accepted).
- Source: `COACH_APP_BUILD_PLAN_V2.md` "Phase 3: Template engine and plan generator" + §4.1, §4.2,
  §4.3, Appendix A, Appendix B, Appendix C, per `docs/workflow/TIMELINE.md` phase 4 (6 h, shared
  with phase 5).
- Phase artifacts written at phase start: `docs/reports/phase-04/plan.md`, this file, seven feature
  cards; decisions **DR-49 …… DR-51**.

## Decisions / Escalations

- **DR-49** — planner workspace links + `exports` keys + the four pre-authorized QA guard
  adaptations (dependency record).
- **DR-50** — Phase 4 PM contract defaults (`parseTemplate`, `generatePlan`, `diffPlans`,
  `rebaselinePlan`, warnings, determinism), plus the `B-02-08` Phase 4 half, `B-02-10`
  (**decided, no code change**) and `B-03-11` (**decided**).
- **DR-51** — Phase 4 test layout (`tests/phase-04/**` + isolated QA runner), pre-authorized guard
  pin extensions, standing gate rules carried forward.
- **DR-52** — Phase 4 **F01 gate: ACCEPT (rework loop 0)**; `D-04-F01-01` resolved **PM-doc-side**
  (`OA-01`/`OA-02`/`OA-03` back to pending; a QA guard adaptation of `AC-F05-11` **rejected** as a
  weakening; standing rule: an owner action is discharged only by an explicit owner report, never by
  a phase approval alone; `OA-06`'s row corrected to discharged on the owner's explicit note);
  AC-F01-4 wording **11 → 10**; the four DR-49 §C QA guard adaptations confirmed in writing (incl.
  the quote-tolerant lockfile key regex as scoping); `B-04-01` commit AUTHORIZED.
- **DR-53** — Phase 4 **F02 gate-prep**: the PM card guard-scope omission **`G-04-F02-01`**
  (`tests/phase-04/f01-…/**` pins not named by the F02 card) → **QA-only, scoping-only, stricter
  authorization** for the three F01 phase-04 suite files (exact `SRC_FILES` **4 → 8**, exact
  runtime surface **1 → 4**, purity scan scoped to the four production modules with the
  18-pattern table byte-identical + a literal-stripped test-file arm, the `longestRecentRunKm`
  literal arm replaced by a behavioural equality pin); **the standing rule** that every later card
  names those files too (applied additively to F03…F06); and the **`ExpressionNode` contract
  amendment** — the sixth `binary` variant added to the card + `plan.md`, closed at six variants,
  no precedence logic in the evaluator, malformed `binary` → `RangeError`, **no AC/tolerance
  weakened, no rework, rework loop stays 0**.
- **DR-54** — Phase 4 **F02 gate: ACCEPT (rework loop 0)**. DR-53 confirmed in writing (the five
  QA-only test edits scoping-only/stricter; DR-53 C applied to F03/F04/F05/F06; DR-53 D satisfied by
  the delivered closed six-variant AST, no evaluator precedence, malformed `binary` → `RangeError`);
  notes N-01 … N-07 ruled (**N-05** cosmetic title authorized, **N-07** DR-53 A's red count six →
  **seven** measured); **`D-04-F02-1` fixed now, QA-only** — `f01-package-and-purity.test.ts`'s
  raw-text `importSpecifiers()` arm replaced by **TypeScript-AST import detection** (string literals
  ignored by construction, **stricter**; naive literal-stripping rejected as vacuous; bite control
  required; closure = F01 phase-04 suite **56/56**, phase-04 runner green ×3, `tests/f01` **78/78**,
  **before the Phase 04 gate**) → `B-04-04`; **`B-04-03`** (F02 commit + fresh-clone re-check)
  AUTHORIZED; `B-04-02`'s working-tree half measured green (`tests/f05` **89/89**, zero `not ok`).
  **No F02 rework, rework loop stays 0, nothing merged, no tag.**
- **DR-55** — Phase 4 **F03 QA authorization** (`G-04-F03-01` **CLOSED**): the F03 card's QA-only line
  did not name the `tests/phase-04/f02-…/**` pins (5 measured reds — `f02-barrel` exact runtime
  surface 4, `f02-scope-boundary` exact flat 8-file set + `ALLOWED_PRODUCTION_PATHS`), the same class
  as `G-04-F02-01` / DR-53; **no developer or QA defect, no rework, rework loop stays 0**. Standing,
  for the current and remaining **F03–F06** features: QA may update **all** earlier phase-04 QA pins
  (f01 … f0N) in one pass, **QA-only, scoping-only, stricter, no PM round trip**, under five mandatory
  conditions — exact sets, no deletions/skips/loosening, pin new symbols, preserve bite controls,
  report diffs (before → after per assertion, PM gate reviews) — otherwise QA **stops and reports**.
  DR-53 C remains satisfied and is superseded as an enumeration; the blanket bullet is in the **F03,
  F04, F05 and F06** cards (F07 needs none — README only). The **DR-54** fix is folded into the **F03
  QA pass** (`B-04-04`). **No F03 commit authorized while the gate is pending.**
- **DR-56** — Phase 4 **F03 gate: SEND BACK at rework loop 1**. QA **PASS WITH NOTES**, 0 blocker /
  0 major / **1 minor `D-04-F03-1`** (delivered code): the CSV `distance_km` cell is validated only
  when it is *used* (`parse-template.ts:382-385`, `parseDistanceCell:390-393` never validates), so an
  off-grammar token, a control character or an empty cell is silently dropped and a `Template` is
  returned — REQ-F03-6's unconditional cell grammar and REQ-F03-3's "fail closed, do not strip".
  **Ruling: fix now (R-01), not backlog and not a card amendment** — an ACCEPT would need QA to weaken
  or delete its red test (forbidden; a QA suite cannot be red at a phase gate) or the card to drop the
  unconditional half of REQ-F03-6 (a guardrail weakening). **R-01 (allowed files:
  `parse-template.ts`, `parse-template.test.ts`, the dev report's `## Rework 1`):** validate the cell
  unconditionally in `parseRow` before `buildCsvSegments` — a decimal `> 0` or a distance token reusing
  the REQ-F03-5 predicate (`PLANNER_LIMITS.distanceTokens`, `progress-<N>` `N` in `1..200`); one issue
  at `row <n>` with a fixed message and `null` (no partial session); the mapping rule unchanged (a
  valid unused cell is discarded without an issue); no new export/file/runtime name, `src` stays **10**,
  surface **6**. Closure: QA's `[D-04-F03-1]` test flips PASS **unedited**, F03 suite **243/243**,
  phase-04 runner **581/581 ×3**, root gates + `tests/f01` **78/78** / `tests/f04` **121/121** /
  `tests/f05` **89/89** / phase-02 **265/265** / phase-03 **742 + 207** green, **before the Phase 04
  gate**. The six DR-53 C / DR-54 / DR-55 pin edits are **confirmed in writing** (scoping-only, exact,
  stricter, bite controls kept, diffs reported); `B-04-04` / `D-04-F02-1` **measured closed** (F01
  phase-04 suite **57/57** — DR-54's 56 + its own required AST bite control, N-08); QA notes N-01 … N-09
  and dev assumptions 1-11 ruled (N-04 = the CSV mapping default confirmed; N-07 = this SEND BACK);
  card amended with **AC-F03-12** and the REQ-F03-6 clarification; **`B-04-05`** and **`B-04-06`**
  opened non-blocking; `B-02-08`'s Phase 4 half closes at the F03 ACCEPT gate. **No F03 commit while
  the gate is SEND BACK; rework loop 1/3; not blocked; nothing merged, no tag, no code/test/git write
  by PM.**
- **DR-57** — Phase 4 **F03 gate round 2: ACCEPT at rework loop 1** (the loop is spent and closed).
  QA **PASS WITH NOTES**, 0 blocker / 0 major / **0 open F03 minor**, **AC-F03-1 … AC-F03-12 PASS**,
  **`D-04-F03-1` CLOSED**. Rework 1 landed exactly R-01's scope: the CSV `distance_km` cell is validated
  **unconditionally** in `buildCsvSession` (`parse-template.ts:313-321`, before `buildCsvSegments` :323)
  via the new module-private `parseRowDistanceCell` (:417-426) reusing `isValidDistance` (:573-597,
  `PLANNER_LIMITS.distanceTokens` + `progress-<N>` 1..200) + `DECIMAL_CELL_PATTERN` with only
  `Number.isFinite` added — no second regex, no re-declared vocabulary, no new import; one `row <n>`
  issue with a fixed 72-char message and `null`; control characters rejected never stripped; mapping
  unchanged; `src` stays **10**, surface **6**; QA's round-1 red test flipped PASS **unedited** and
  **fails** on a round-0 mutant copy (mutation proof); dev added six colocated cases and **relocated one
  assertion to a stricter whole-list form** (nothing deleted/relaxed). Accepted as measured: install 0,
  lint 0, typecheck **8** `Done`, `pnpm test` **60 / 1765** ×4 `NODE_ENV` (planner **5 / 280**), format
  0, build = pinned baseline, `tests/f01` **78/78**, `tests/f04` **121/121**, `tests/f05` **89/89**,
  phase-02 **265/265** + isolated **47 / 2371**, Phase 03 **44 / 742** + **71 suites / 207**, F03 QA
  **12 / 281**, phase-04 runner gate set **22 / 581 ×3** and full set **23 / 619** (11/13 invocations).
  **`D-04-F03-2` → `B-04-08`** (minor, pre-existing **QA-owned** F01 guard-bite infra, not F03 code) with
  the **Phase 04 timeout policy**: the 120 s timeout stays and no skip/retry/deletion/assertion change is
  authorized; runner claims are reported in both forms (aggregate + isolated re-run of any red); the
  **Phase 04 phase regression runs the phase-04 runner isolated**; a **QA-only timeout-headroom raise or
  serialization is authorized at the phase regression** if it reproduces (headroom only — real
  assertion kept, bite control intact, before → after reported); the phase-04 runner must be green in the
  form it is run at the gate (isolated ×3). Round-2 notes N-10 … N-14 ruled (N-12 = QA's self-inflicted
  unformatted-file reds, self-disclosed and fixed on its own file only, re-measured 78/78 + 89/89);
  round-1 rulings and dev assumptions stand; the six QA pin edits re-confirmed; **`B-02-08` Phase 4 half
  CLOSED** (Phase 8 half stays open); `B-04-05` / `B-04-06` stay open non-blocking; **`B-04-07`** (F03
  commit `phase-04: parse template from JSON and CSV [F03]` + fresh-clone re-check) **AUTHORIZED**,
  explicit paths only, never `git add -A`. **F04 unblocked and current; nothing merged, no tag, no
  `OWNER_APPROVED.md`, no code/test/git write by PM.**
- **DR-58** — Phase 4 **F04 gate: SEND BACK at rework loop 1** (DR-58 supersedes no earlier record; the
  F03 loop stays spent and closed under DR-57). QA verdict **FAIL**, **0 blocker / 2 major / 0 minor**;
  AC-F04-1, 2, 5, 6, 7, 8, 9, 10, 11, 12 PASS, **AC-F04-3 / AC-F04-4 FAIL**; phase-04 runner **34 files /
  835 tests — 832 pass / 3 fail**, 3/3 identical; root gates green (`pnpm test` **61 / 1834** ×4
  `NODE_ENV`, planner **6 / 349**). **`D-04-F04-1` (major, delivered code) — fix now, R-01**, not
  backlog (backlog would leave two QA tests red at the gate) and not a criterion waiver: the recovery week
  re-derives its own phase's slot targets from the previous week's targets with independent per-segment
  rounding (`generate-plan.ts:369-379, 1181, 1186-1238`), so a phase boundary drifts, a quality slot the
  previous week did not deliver (test/5K TT) is re-introduced and scaled in, and rounding accumulates —
  `week 2 9.5 vs 6.50`, `week 18 10.6 vs 7.60`, **277** recovery violations of 500 grid cases. R-01
  binding behaviour: base = the previous non-recovery week's **delivered template-derived** run distance
  (`templateSessionId !== null`; fixed test/TT distances excluded, never scaled or re-introduced),
  `|scalable(recovery) − base × factor| ≤ 0.11 km` in every case, week-level reconciliation of the 0.1 km
  residual into the last variable segment, recovery never larger than the week it recovers, AC-F04-2 and
  the 0.1 km floors kept, green pins preserved (week 1 = 18.0, week 4 = 14.7, week-17 long 15.2),
  `src` **12** / surface **7** unchanged, allowed files `generate-plan.ts`, `generate-plan.test.ts`, the
  dev report only. **`D-04-F04-2` (major, delivered code) — fix now, R-02, plus a narrowing card
  amendment**: a template-declared fixed 26 km test in week 6 yields 23.0 → 44.0 km (+91 %, share 0.59 <
  0.6) because `shrinkWeekToCap` keeps the template targets once the floor still exceeds the cap. PM
  verified no fully compliant plan exists for that fixture (the template's own ramp fixes week 5 at
  23.0 while 26.1 needs ≥ 23.63), so the ruling is **exception (c)** with two bounds — (c1)
  `plannedKm − fixedTestKm ≤ cap × prev + 0.11`, (c2) `plannedKm ≤ cap × prev + fixedTestKm + 0.11` —
  plus **shrink-to-floor** (long run then quality, 0.1 km steps, stop as soon as the week fits; the QA
  fixture must yield week 6 = **26.1**); **not** a blanket test exemption, **not** fail-closed (AC-F04-8
  needs a plan), **not** a fifth warning code (`config.ts`/`PLANNER_LIMITS` out of scope; spike
  signalling belongs to Phase 8 R01) → **`B-04-09`**. Card amended additively (REQ-F04-3 recovery base;
  REQ-F04-5 (c1)/(c2) + shrink-first; AC-F04-3 exception (c); AC-F04-4 base; **new AC-F04-13 / AC-F04-14**)
  — factor, tolerance 0.11, 0.1 km floors, the two original exceptions and the four warning codes
  unchanged, so nothing is weakened. **QA re-baseline authorized** for exactly
  `tests/phase-04/f04-generate-plan/f04-volume-rule.test.ts` + the `volumeRuleViolations`/`fixedTestKm`
  checkers in `.../helpers.ts` under five conditions (amended form; the 26 km arm asserts
  `plannedKm(week 6) ≤ 26.2`; bite controls preserved and extended; nothing else touched; before → after
  diff plus a red-on-pre-fix / green-on-fix measurement) — `D-04-F04-1`'s two red tests must flip PASS
  **unedited**. **Closure:** AC-F04-1 … AC-F04-14 all PASS with 0 blocker / 0 major, the whole root and
  regression gate list green, `tests/**` untouched by the developer, no new export/file/signature/limit
  key; a surviving major → rework loop 2 (max 3, then owner escalation). **`B-04-10`** opened (F04
  uncommitted, HEAD `8fdb9b8`, clean clone no) — **no commit while the gate is SEND BACK**; the decision
  is taken at the ACCEPT gate with explicit paths only, never `git add -A`. Nothing merged, no tag, no
  `OWNER_APPROVED.md`, no code/test/config/git write by PM. Rework loop **1/3**; not blocked; no
  escalation open.
- **DR-59** — Phase 4 **F04 gate round 2: ACCEPT at rework loop 1** (the loop is spent and **closed**;
  no rework loop 2). QA **PASS WITH NOTES**, 0 blocker / 0 major / 1 minor (`D-04-F04-3`), **AC-F04-1 …
  AC-F04-14 PASS**; **`D-04-F04-1` / `D-04-F04-2` CLOSED** on evidence (the three round-1 reds flipped
  PASS **unedited**, 277 → 0 grid violations, `every=2/0.5` w2 **6.5** / w18 **7.6**, 26 km week **26.1**
  with the long run at the reachable floor, the published pins unmoved, `src` **12** / surface **7**, the
  QA re-baseline exactly the two files DR-58 §4 authorized under conditions (1)-(5)). **`D-04-F04-3`
  closed as a CARD CLARIFICATION, not fixed:** AC-F04-14's floor clause means the **reachable** minimum
  and the shrink **stops at the first point where (c1) holds**, so template-authored volume already
  inside (c1)/(c2) is not shrunk further (otherwise it would contradict its own stop rule, override a
  template's declared 13 km long run, and contradict AC-F04-13's pinned default-plan week 17 long
  **15.2** km — the same fixture shape; the 0.1 km floor is also arithmetically unreachable for a
  session with template fixed segments, the card's own Stop-and-report case). Nothing binding moved —
  cap, c1, c2, **0.11** km, floors, the two original exceptions, the four warning codes and the 26 km
  arm are byte-unchanged and a planner-caused overshoot still violates — **no code, no test change**.
  Residual scope → **`B-04-11`**; **`B-04-10`** (F04 commit `phase-04: generate plan [F04]`, explicit
  paths only, never `git add -A`) **AUTHORIZED** with the fresh-clone re-check that closes `B-04-01`,
  `B-04-02` (clone half), `B-04-03`, `B-04-04` (clone half) and `B-04-07`. **F05 is current; nothing
  merged, no tag, no `OWNER_APPROVED.md`, no code/test/config/git write by PM.**
- Escalations open: **none.** No behavior-changing spec contradiction was found; the spec-silent
  spots are recorded as defaults in DR-50 with a recommended resolution. The one contract gap found in
  F04 (a template-declared fixed test distance vs the +10 % rule) is **closed by the DR-58 card
  amendment**, and its residual ambiguity (the floor clause) by the **DR-59 clarification**, not
  escalated: precedence resolves it (build plan §4.2 item 3 / line 144 / line 519 allow what the
  template declares; the amendment bounds that carve-out — (c1)/(c2) — rather than waiving it, and the
  clarification does not touch the bounds).
- **DR-60** — Phase 4 **F05 pre-QA rulings** (both taken before any QA round; **F05's rework loop stays
  0**): **(A)** the `tests/f01/workspace-contract.test.mjs` `node:`-import guard gains a **QA-only,
  scoped, exact allowance** — `builtin-template.test.ts` may import **exactly `node:fs`**
  (positive-pinned; no wildcard, no `node:fs/promises`, no second `node:` specifier), every other file
  keeps the byte-identical `['node:','zod','dexie','hono']` loop, `zod`/`dexie`/`hono` still bite on
  the exempt file, and two bite proofs plus the before → after diff are reported; grounded in
  **AC-F05-8** ("outside the test file") and **REQ-F05-6**, with the `ALLOWED_PRODUCTION_PATHS` **+3**
  confirmed as additive. Rejected: moving the read out of `packages/planner/src`, and a blanket
  test-file `node:` allowance. **(B)** the card's literal `progress` / `easy_slow` **taper long run is
  AMENDED** to three relative sessions `progress-16` / `progress-20` / `progress-24` (**14 / 10 / 6** km
  against the 30 km peak), one per taper week, with **new AC-F05-9**; the developer edits the JSON, the
  CSV and the colocated test and appends `## Card Correction 1 (DR-60)` — **not a rework** (a PM card
  correction, the DR-41 / DR-56-narrowing precedent). **(C)** the CSV cell grammar cannot carry
  `count`/`seconds` → **accepted, JSON-only** (`B-04-12`). Backlog adds `B-04-12` and `B-04-13`.
  Sequencing: developer taper edit → QA full F05 pass (applies A + the DR-55 pins, locks the snapshot
  on the corrected output) → PM gate. Nothing merged, no tag, no `OWNER_APPROVED.md`, no
  code/test/config/git write by PM.
- **DR-61** — Phase 4 **F05 gate: ACCEPT at rework loop 0.** QA **PASS WITH NOTES**, **0 blocker / 0
  major / 0 minor** (no defect at all), **AC-F05-1 … AC-F05-9 PASS**; nothing waived, nothing
  backlogged in place of a fix, no AC/tolerance/threshold/grammar/size/CSV rule/warning code moved, no
  test or guard weakened. **`DR-60 A` landed exactly as authorised** (PM read the guard, not only the
  report: one file, one exact specifier, positive-pinned `['node:fs']`, byte-identical loop elsewhere,
  allowlist arm + `files.length >= 8` floor unchanged); **`DR-55` (1)-(5) confirmed for all seven**
  edited QA files (exact flat sets, nothing lowered, new file in every exact set, no new runtime symbol
  — surface stays **7**, all bite controls kept plus **four** bite proofs, per-assertion before → after
  diffs); the `ALLOWED_PRODUCTION_PATHS` **+3** confirmed additive. Notes ruled: **N-01** → `B-04-14`,
  **N-02** → `B-04-15`, **N-03** → `B-04-16` (all non-blocking, none an AC violation), **N-04** `B-04-12`
  / `B-04-13` confirmed, **N-05** the snapshot is a regression lock with the standing rule that **F06
  must be output-neutral for `generatePlan`** (a legitimate change regenerates it with the reason in the
  F06 gate + before → after), **N-06** the CSV's `format:check` invisibility accepted and folded into
  `B-04-06`. **`B-04-17`** (F05 commit `phase-04: built-in marathon template and owner snapshot [F05]`,
  explicit paths only, never `git add -A`, + the fresh-clone re-check that **closes the whole one-clone
  group** `B-04-01`, `B-04-02` clone half, `B-04-03`, `B-04-04` clone half, `B-04-07`, `B-04-10`,
  `B-04-17`) **AUTHORIZED**; the F05-era expected numbers **supersede** the earlier per-feature ones.
  **F06 is current; F01–F05 do not reopen.** Nothing merged, no tag, no `OWNER_APPROVED.md`, no
  code/test/config/git write by PM, no escalation open.
- **DR-62** — Phase 4 **F06 gate: ACCEPT at rework loop 0.** QA **PASS WITH NOTES**, **0 blocker /
  0 major / 1 minor** (`D-04-F06-1`, QA-owned **pre-existing** F01 arm, not F06 code → **`B-04-19`**),
  **AC-F06-1 … AC-F06-10 all PASS**; nothing waived, nothing backlogged in place of a fix, no
  criterion/tolerance/threshold/grammar/guardrail/test lowered, **no rework round consumed**. Accepted
  `diff.ts` (397 lines) + `rebaseline.ts` (288 lines) + 27 + 66 colocated tests + the additive barrel
  and `index.test.ts` names: `src` **13 → 17**, runtime surface **7 → 9**, `generate-plan.ts`
  **untouched**, `generatePlan` **output-neutral** (F05 snapshot not regenerated, `f05-owner-snapshot`
  22/22). PM re-read the load-bearing facts in the repo (`src` 17, barrel 9, purity of the two new
  modules, `generate-plan.ts:1123` label = source token, the 17-file `tests/f01` pin, the exact 9-name
  QA array, the untouched F01 virtual-module arm); three delivered-code mutants killed (frozen rule,
  version bump, label offset); the frozen-past contract proven at five boundaries **and on the real
  owner plan** (17/30 weeks byte-identical, `changedWeeks` `18…30`). `DR-55` (1)-(5) confirmed for all
  **twelve** extended QA files (exact sets, nothing lowered, both new names in every exact barrel array,
  `f05` correctly carrying none, bite controls biting, per-assertion diffs reported). **`D-04-F06-1`
  BACKLOGGED, not stabilized now** (`B-04-19`): 2/22 exhaustive-isolated full-runner reds, green
  isolated 17/17 ×3 and in 19 later runs, arm byte-unchanged, no AC depends on it, a blind
  timeout/serialization fix would breach DR-55 C(2) — the F03 gate §4 / DR-57 D policy is extended to
  it (isolated runner at the phase regression, QA-only load-headroom fix at that point if it
  reproduces, claims in both forms). Notes N-01…N-06 and dev assumptions 1-10 ruled (no card change;
  whole-week add/remove `changedFields: []` recorded as the PM default; the `version` safe-integer throw
  recorded as REQ-F06-9's own clause so **`B-02-10` stays discharged**; N-03 → **`B-04-20`**).
  **`B-04-18`** (F06 commit `phase-04: diff and rebaseline [F06]`, explicit paths only, never
  `git add -A`, + the fresh-clone re-check that closes the whole one-clone group) **AUTHORIZED**; the
  **F06-era** expected numbers **supersede** the F05-era ones. **F07 is current and is the last Phase 04
  feature; F01–F06 do not reopen.** Nothing merged, no tag, no `OWNER_APPROVED.md`, no
  code/test/config/git write by PM, no escalation open.
- **DR-63** — Phase 4 **F07 gate: ACCEPT at rework loop 0** (the last Phase 04 feature). QA
  **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **AC-F07-1 … AC-F07-8 PASS**; nothing
  waived, nothing backlogged in place of a fix, no criterion/guard/count/path/security assertion
  lowered, no `tests/f07/**` or fixture edit, **no rework round consumed**. Accepted `README.md` only
  (`30 9`, **7 hunks**) inside the three permitted regions, with the capability claims matching the
  delivered surface (planner `src` **17** files, barrel **9** names — PM-read). **The F11 adaptation is
  confirmed in writing as authorized QA-only, scoping-only and stricter** (derived placeholder/real
  inventory, exact remaining-line `deepEqual`, four real package lines + exactly two `templates/`
  lines, derived later range, required missing list, non-empty does-not-exist block, every Phase 1
  bullet verbatim, five other validators + seven helpers unchanged, 12 negative controls kept with
  three anchor re-points that re-pin the new positive fact, fixture and `tests/f07/**` byte-identical,
  DR-55 (1)-(5) satisfied). **Notes N-01 … N-05 ruled:** AC-F07-7's predicted phase-02 denominator
  **264 → 265** as measured (card corrected, no defect); **`D-04-F06-1` (`B-04-19`) DEFERRED to the
  phase regression policy** — reproduced 3 of 6 isolated runs, pre-existing QA-owned F01 arm,
  byte-unchanged by F07, real assertion + bite control kept, no `skip`/retry, red reported in both
  forms, QA-only load-headroom fix authorized at the phase regression if it recurs; dev Known Gaps
  reproduced exactly (N-03); word/digit count wording accepted (N-04); `templates/` = **two** layout
  lines, inside the authorized scope and positively pinned (N-05, card clarified). **`B-03-01`
  CLOSED.** **`B-04-21`** (F07 commit `phase-04: README Phase 4 refresh [F07]`, explicit paths only,
  never `git add -A`, + the fresh-clone re-check that closes the whole one-clone group) **AUTHORIZED**;
  the **F07-era** expected numbers **supersede** the F06-era ones. **All seven Phase 04 features are
  ACCEPT (F01, F02, F05, F06, F07 at loop 0; F03 and F04 at loop 1, both closed) — no feature in
  progress; F01–F06 do not reopen.** Next: F07 commit + clone, then the Phase 04 full regression
  (phase-04 runner isolated), then `phase-report.md` + `phase-gate.md` and `awaiting_owner`. Nothing
  merged, no tag, no `OWNER_APPROVED.md`, no code/test/config/git write by PM, no escalation open.

## Guard Watch (re-checked at phase start; F01 status updated at the F01 gate)

- **Invalidated by F01 (QA-only, pre-authorized in the F01 card / DR-49 §C) — ALL FOUR LANDED and
  confirmed in writing at the F01 gate (DR-52 D):**
  `tests/f01/lib.mjs` (`DR14_PACKAGE_DEPS` gains `planner`),
  `tests/f01/workspace-contract.test.mjs` (`packages/planner` placeholder block retired → positive
  pinning, exact flat **4**-file `src` set; quote-tolerant lockfile key regex = scoping),
  `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs`
  (`DEPENDENCY_FREE_PACKAGES` loses `planner` → four remain; shared manifest key list gains
  `exports` + value pin; positive `packages/planner` importer pin),
  `tests/f04/dependency-contract.test.mjs` (`PACKAGE_IMPORTER_DEPS` gains `packages/planner`).
  Measured: `tests/f01` **78/78**, `tests/f04` **121/121**, Phase 02 `node --test` **265/265**.
- **Added at the F01 gate (PM-doc-side, not a guard adaptation):** `docs/reports/owner-actions.md`
  rows `OA-01`/`OA-02`/`OA-03` restored to `pending` (DR-52 B) → `tests/f05` **89/89** re-measured in
  the next QA pass / the `B-04-01` clone.
- **Invalidated by F02 (QA-only, named in the F02 card — DR-51 B + DR-53 B):** the `tests/f01` planner
  exact `src` set **4 → 8** (`expression{,.test}.ts`, `pace-token{,.test}.ts`); the **dev-owned**
  `packages/planner/src/index.test.ts` runtime names grow **additively 1 → 4** (`parsePaceToken`,
  `parseExpression`, `evaluateExpression` — three new names, corrected at the F01 gate, DR-52 G);
  **the three F01 phase-04 suite files** — `tests/phase-04/f01-planner-skeleton-and-workspace-links/
  f01-package-and-purity.test.ts` (exact `SRC_FILES` **4 → 8**; purity scan scoped to the four
  production modules with the pattern table byte-identical, plus a literal-stripped test-file arm and
  a bite control; the `longestRecentRunKm` literal arm replaced by a behavioural equality pin),
  `f01-barrel.test.ts` (exact runtime surface **1 → 4**), `f01-guard-bite.test.ts` (title text only);
  QA's own `tests/phase-04/f02-*` suite. `tests/f01` is expected to stay **78/78** (the additive
  `src`-set extension changes no test count); `tests/f05` is re-measured at **89/89** (DR-52 B
  closure condition). **Status at the F02 gate: all of these landed; `tests/f01` 78/78 and `tests/f05`
  89/89 (zero `not ok`) measured green.**
- **Added at the F02 gate (QA-only, DR-54 — `D-04-F02-1`):**
  `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-package-and-purity.test.ts` — the
  **import-detection arm** stops scanning raw text (which false-positived on AC-F02-4's own
  `require("fs")`/`import("fs")` string literals) and uses **TypeScript-AST detection** over the same
  exact 8-file set, plus a bite control and the cosmetic "four-file" → "eight-file" describe title.
  Stricter, nothing lowered; closure = F01 phase-04 suite **56/56** + phase-04 runner green, ×3, and
  `tests/f01` **78/78** → `B-04-04`. The standing DR-53 C rule stays in force for F03…F07 (a feature
  that grows `packages/planner/src` or its runtime surface names the `tests/phase-04/f01-…/**` pins
  with exact values too); the **DR-54 bullet is now also in the F03 card** so the next pass can apply
  the fix.
- **Standing guard rule (adopted at the F02 gate-prep, DR-53 C; widened at the F03 QA authorization,
  DR-55):** a feature that grows `packages/planner/src` or its runtime surface invalidates the
  point-in-time exact pins in **every earlier** `tests/phase-04/**` suite **as well as**
  `tests/f01/workspace-contract.test.mjs`. DR-55 supersedes DR-53 C's *enumeration*: QA updates them
  in its own pass (QA-only, scoping-only, stricter — exact sets, nothing deleted/skipped/lowered, new
  symbols pinned, bite controls preserved, diffs reported) with **no further PM round trip**; the
  F03–F06 cards carry the blanket bullet, and their named values stay the expected numbers (src set
  **8 → 10 → 12 → 13 → 17**, runtime surface **4 → 6 → 7 → 7 → 9**). **Status at the F03 round-2 gate:
F03 landed exactly — planner `src` **10** files, runtime surface **6** names; QA extended the six pin
  files (both `f01`/`f02` arms + `tests/f01/workspace-contract.test.mjs`) and re-confirmed (1)-(5) at
  both F03 gates.** The F04 pins therefore start from **10 / 6**. **Status at the F06 gate (DR-62): the
  set is now exactly `src` **17** files and surface **9** names; QA extended the twelve pin files
  (both `f01` arms + `f02`/`f03`/`f04`/`f05` suites + `tests/f01/workspace-contract.test.mjs`) and
  re-confirmed (1)-(5).** **F07 (README only) moves neither, so the planner pins stay at **17** files /
  **9** names and `tests/f01` at **78/78** for the phase gate.**
- **Added at the F04 gate (DR-58 — QA re-baseline, the only authorized F04 test edit):** because
  AC-F04-3's criterion itself gained exception (c) with bounds (c1)/(c2), QA may re-baseline **only**
  `tests/phase-04/f04-generate-plan/f04-volume-rule.test.ts` and the `volumeRuleViolations` +
  `fixedTestKm` checkers in `tests/phase-04/f04-generate-plan/helpers.ts`, under five conditions
  (amended form exactly, the 26 km arm asserts `plannedKm(week 6) ≤ 26.2`, bite controls preserved and
  extended, nothing else touched, before → after diff + red-on-pre-fix / green-on-fix measurement).
  `D-04-F04-1`'s two red tests must flip PASS **unedited**. **No pin churn is expected** in F04's
  rework: `src` stays **12** files and the runtime surface stays **7** names (no new
  export/file/signature/`PLANNER_LIMITS` key, no fifth warning code), so `tests/f01/workspace-contract.test.mjs`
  and every `tests/phase-04/f01…f03/**` pin stay byte-identical — a pin red in the rework means the
  surface moved and QA **stops and reports** instead of extending.
- **Added at the F03 round-2 gate (QA-owned infra, `D-04-F03-2` → `B-04-08`):** the F01
  `f01-guard-bite.test.ts` stale-lockfile subtest copies the tree and spawns a cold `pnpm install`, so it
  can time out at 120 s under a full-parallel phase-04 run (2/13 invocations; 8/8 isolated). Timeout
  unchanged, no skip/retry; the phase-04 runner claims are reported in both forms and the **phase
  regression runs it isolated** (policy in the F03 gate §4).
- **Added at the F05 pre-QA round (QA-only, `DR-60 A`) — LANDED and confirmed in writing at the F05
  gate (DR-61 B):** `tests/f01/workspace-contract.test.mjs` — the
  `packages/planner` `node:`-import guard (`no module in src imports zod, a node builtin or a package
  outside the workspace links`) gains an **exact, positive-pinned exception** for
  `builtin-template.test.ts` and the single specifier `node:fs`; every other file's
  `['node:','zod','dexie','hono']` loop, the `@coach/shared` / `@coach/fitness` / `vitest` allowlist and
  the `files.length >= 8` floor stay byte-identical; bite proofs (`node:path` in the test file,
  `node:fs` in `generate-plan.ts`) and the per-assertion diff go in the QA report. Same pass: the DR-55
  pin extensions (exact `src` **13**, `ALLOWED_PRODUCTION_PATHS` **+3**, `RUNTIME_SURFACE` **7**
  unchanged). **`templates/**` stays unpinned by every other guard** (`tests/f01/scope-boundary` scans
  `src/` only; `tests/f07` README pins stay green until F07).
- **Invalidated by F06 (QA-only, `DR-55`) — LANDED and confirmed in writing at the F06 gate (DR-62):**
  twelve earlier pin files extended for the F06 surface. `tests/f01/workspace-contract.test.mjs`
  (exact flat planner `src` **13 → 17**; `:526` `src contains exactly the seventeen F06 files`);
  `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-package-and-purity.test.ts`
  (`SRC_FILES` **13 → 17** both arms, `PRODUCTION_MODULES` **6 → 8**, `COLOCATED_TEST_FILES` **7 → 9**);
  `f01-barrel.test.ts` (exact runtime surface **7 → 9**); `f01-guard-bite.test.ts` (title text only);
  `tests/phase-04/f02-pace-tokens-and-expressions/f02-barrel.test.ts` (**7 → 9**, both arms) and
  `f02-scope-boundary.test.ts` (`SRC_FILES` **13 → 17**, `ALLOWED_PRODUCTION_PATHS` **14 → 18**);
  `tests/phase-04/f03-parse-template/f03-barrel.test.ts` (**7 → 9** + `toHaveLength(9)`),
  `f03-purity.test.ts` (**6 → 8** / **13 → 17** / **7 → 9**) and `f03-scope-boundary.test.ts`
  (**13 → 17** / **9 → 13**); `tests/phase-04/f04-generate-plan/f04-barrel.test.ts` (**7 → 9** +
  `toHaveLength(9)`) and `f04-determinism-purity.test.ts` (**13 → 17** / **6 → 8** / **7 → 9**);
  `tests/phase-04/f05-builtin-template/f05-scope-seam.test.ts` (`toHaveLength(13)` → `(17)`).
  No exact barrel array in `tests/phase-04/f05-…/**` exists, so F05 correctly carries **no** surface
  edit. All bite controls kept and still biting (`f01-guard-bite` 8/8, `f05-scope-seam` 19/19,
  `f01-package-and-purity` 17/17); per-assertion diffs in the F06 test report; PM spot-read the
  `tests/f01` and `f01-package-and-purity` pins. **No guard-scope omission found (`G-04-F06-01` not
  needed).**
- **F07 (last feature) needs no new pin:** it is `README.md` only — but it **does** invalidate the three
  Phase 02 F11 README assertions named under "Invalidated by F07" below (already pre-authorized in the
  F07 card); `tests/f07/**` and every planner pin stay byte-identical.
- **Invalidated by F07 (QA-only, pre-authorized in the F07 card) — LANDED and confirmed in writing at
  the F07 gate (DR-63):** the three Phase 02 F11 README assertions in
  `tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs` (`checkSummary`,
  `checkLayout`, `checkWhatExists`) — scoping-only adaptation with positive pinning (`+325 −35`; the
  derived placeholder/real inventory, the `deepEqual` over every non-adapted layout line plus exactly
  two `templates/` lines, the derived later range, the required still-missing list, the non-empty
  does-not-exist block, every Phase 1 bullet verbatim; the five other validators and seven helpers
  byte-identical; 19 `it`s before and after; 12 negative controls kept with 3 anchor re-points that
  re-pin the new positive fact); `tests/f07/**` and the fixture stay byte-identical. Measured: adapted
  F11 **19/19 ×3** zero `not ok`, phase-02 **265/265** zero `not ok`, `tests/f07` **56/56**.
- **Not invalidated (PM re-checked):** `packages/shared/src` and `packages/fitness/src` are
  untouched by Phase 4 (no `packages/shared/src` file-count or barrel-symbol pin moves);
  `tests/phase-03/f01…f06/**` (their fitness manifest assertions are per-field, their
  `packages/fitness: {}` importer regex still holds); `tests/phase-02/f02-source-scan` and
  `f04-source-scan` (walk `packages/shared/src` only); `tests/f01/clean-clone.test.mjs` (the
  lockfile must be committed with F01 so `--frozen-lockfile` stays green);
  `tests/f01/scope-boundary.test.mjs` (no forbidden names in the planner `src` file list);
  `tests/f05`/`f06` dependency guards (no new external dependency).

## Working Notes

- No UI, no storage, no network, no secrets in Phase 4 → no manual browser / 375 px / offline /
  privacy check applies; owner review is code + reports.
- `pnpm install` **is** required once in F01 (workspace links) — the developer runs it and commits
  the updated `pnpm-lock.yaml`; afterwards no install is needed.
- Standing gate checks: `pnpm typecheck` **8** `Done`; `pnpm test` ×4 `NODE_ENV`; zero `not ok`
  lines in every `node --test` claim; phase QA runners isolated; build-bearing earlier-phase suites
  sequential; `pnpm build` = pinned baseline; gate numbers recorded **as measured**.
