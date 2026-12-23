# Phase 08 Report — rule engine, adjustment pipeline, 7D review rules

## Summary

Phase 08 turns `packages/coach-engine` into the pure browser rule engine: a frozen `ENGINE_CONFIG`,
the pure adjustment pipeline (`proposeAdjustment`, `validateAdjustment`, `applyAdjustment` with
deterministic diff, `undoAdjustment`) and its hard guardrails (weekly +10 %/template cap, race date
immutable, past sessions frozen, one adjustment per 7 days unless red, no faster-than-allowance
target, no strength increase in `peak`/`taper` or after a red readiness / pain alert), **22 rule
modules** `r01-volume-jump.ts` … `r22-low-feel-streak.ts` with exact ids/codes and plain-English
`why`, `computeReadiness` (Review §6.1 red/amber/green with exact reason codes), and `evaluate`
over the frozen 22-entry `RULES` registry. The public barrel exposes exactly **9** runtime names
(`ENGINE_CONFIG`, `proposeAdjustment`, `validateAdjustment`, `applyAdjustment`, `undoAdjustment`,
`AdjustmentValidationError`, `computeReadiness`, `evaluate`, `RULES`); no individual rule export.
`packages/shared/src/domain/adjustment.ts` extends `adjustmentTypeSchema` to the **12** types (4
existing unchanged + 8 review/addendum types); `README.md` got the narrow coach-engine refresh.
**No AI, no UI, no network, no clock, no unseeded randomness, no new external dependency**
(`packages/coach-engine` lists exactly `@coach/shared` + `@coach/fitness`, `workspace:*`; the only
lockfile delta in the phase is the coach-engine importer).

Delivered in `packages/coach-engine/src` (**15** flat + **50** `src/rules` = 65 files) +
`packages/shared/src/domain/{adjustment.ts,adjustment.test.ts,agent.test.ts}` + `pnpm-lock.yaml`
(coach-engine importer) + `README.md` (three regions). **No change** to `apps/**`, `db/`,
`templates/`, `scripts/`, root `package.json`, root `vitest.config.ts`, `packages/fitness`,
`packages/planner`, `packages/storage` (measured in the range diff).

Phase record: branch `phase-08-engine`, HEAD **`e1cc151`** (`phase-08: guard allowlist
consolidation and phase regression report [gate]` — the QA re-pin diff + the regression report).
Feature commits `51dc69d` F01 · `d6c8c29` F02 · `89f9de7` F03 · `2166311` F04; range
`4fdb887..2166311` = **157 files, +30 414 / −108**; gate commit 3 files, `+283 / −17`.
**4/4 feature gates ACCEPT — F02 at rework loop 1 (spent and closed), F01/F03/F04 at rework loop 0**;
**QA full Phase 01–08 regression PASS WITH NOTES — 0 product defects**. Decisions **DR-95 … DR-105**
(+ **DR-106** = this phase gate); plan `plan.md`; state `state.md` (**`awaiting_owner`**); regression
`phase-regression-report.md`; time log `time-log.md`.

## Features Accepted

| Feature | Gate | Evidence |
|---|---|---|
| F01 — package foundation, adjustment pipeline, guardrails, shared 12-type enum, README refresh | **ACCEPT** (rework loop 0) — `features/F01-engine-foundation-adjustment-pipeline-gate.md`, **DR-100** | QA **PASS**, 0 blocker / 0 major / 0 minor, **AC-F01-1 … AC-F01-11 PASS**; F01 Vitest **50/50 ×2** (5 files, cap 50) + 1 guard file 11/11 ×2; deep-frozen `ENGINE_CONFIG` reusing `REVIEW_CONFIG` by identity; `proposeAdjustment` fail-closed and non-mutating; `validateAdjustment` rejects every guardrail breach with its stable code and accepts compliant boundaries; all 12 types apply + undo with deterministic diff; invalid dates `RangeError` naming argument + value; pins exact/additive only (`workspace-contract` 59/59, `dependency-contract` 9/9, phase-02 f06 132/132, f11 19/19, phase-04 f07 15/15); `tests/f01/lib.mjs` untouched. `B-08-01` commit authorized. |
| F02 — rules R01–R14, one file each with id/code/why + colocated tests | **ACCEPT** (rework loop **1** spent and closed) — `features/F02-rules-r01-r14-gate.md`, **DR-101** SEND BACK → **DR-102** ACCEPT | Round 1 **FAIL**: 0 blocker / **2 major** — `D-08-F02-1` (slot-first session/activity classification → R04/R06/R12 silent, R02/R05/R10/R13 same root), `D-08-F02-2` (R10 follow-up linked via the logged `StrengthSession.id` instead of the planned session id), **5 deterministic red QA tests**. Rework 1 closed both inside the allowed files (`rule-helpers.ts` + 8 allowed dev colocated tests; **all 14 rule modules untouched**; no threshold/barrel/config move): kind-first `classifySession` (strength → long → quality → easy, `slot` fallback only for unrecognised kinds) + `followUpsForStrengthSession` by equal non-null `plannedSessionId` (else `null` + same date + template). **The 5 red QA tests flipped PASS unedited** — F02 acceptance **48/48** (15 files, cap 50) + 1 guard file 22/22; every pinned boundary green (R01 110 % + recovery weeks … R14 56 days); determinism, non-mutation, plain text ≤ 400, no clock/random/host-TZ. `B-08-08` commit authorized. |
| F03 — readiness §6.1 + rules R15–R22 + shared strength helpers, additive barrel | **ACCEPT** (rework loop 0) — `features/F03-readiness-and-r15-r22-gate.md`, **DR-104** | QA **PASS**, 0 blocker / 0 major / 0 minor, **AC-F03-1 … AC-F03-9 PASS**; F03 acceptance **12 files / 49 tests ×2** (cap 50) + 1 guard file 17/17 ×2; `computeReadiness` red/amber/green with exact reason codes/order; the eight rules `r15-pain-escalation.ts` … `r22-low-feel-streak.ts` with exact ids/codes/plain `why`; R16 shared tip + inclusive 14-day cooldown (null-tip `other` silent); R18/R19 phase + green-readiness gates and plate rounding; R20 hold → 3rd-occurrence reduce (peak/taper reduce-only); amber/red suppress every load increase while R20 still lowers; DR-103 pits applied exact/stricter (barrel 6 → 7, flat `src` 11 → 13, `src/rules` 48-file exact inventory). `B-08-10` commit authorized. |
| F04 — `evaluate` + 22-entry rule registry + 10,000-case seeded property suite + final barrel | **ACCEPT** (rework loop 0) — `features/F04-evaluate-property-integration-gate.md`, **DR-105** | QA **PASS**, 0 blocker / 0 major / 0 minor, **AC-F04-1 … AC-F04-9 PASS**; F04 acceptance **3 files / 17 tests ×2** (cap 50) + 1 guard file 10/10 ×2; `RULES` frozen **22** entries in exact `R01…R22` order with unique non-empty id/code/why and a module-load completeness check; `evaluate` returns exactly `{ advice, adjustments }`, id-ordered, deterministic, pure, non-mutating, fails closed with `RangeError` naming the field/value, and returns rule drafts unchanged (REQ-F04-3 as ruled); final barrel = exactly the **9** runtime names; **10,000-case** seeded property suite (mulberry32, fixed seeds): every accepted draft applied keeps every guardrail, 12-step red sequences keep them with `undoAdjustment` restoring each step, `computeReadiness` deterministic, repeated `evaluate` deep-equal; **no `strength_increase_weight`/`strength_add_set` survives `peak`/`taper`, red readiness or a pain alert**. `B-08-11` commit authorized; all four features ACCEPT. |

Feature gate totals: **4/4 ACCEPT**, **0 blocker / 0 major**, **1 rework loop consumed (F02 — the
phase's single budgeted rework, spent and closed)**; F01/F03/F04 budgets unspent. No acceptance
criterion, threshold, tolerance, guardrail or test was weakened, skipped or deleted anywhere in the
phase. QA caps held: F01 50 / F02 48 / F03 49 / F04 17 Vitest tests (cap 50 each) and 1 guard file
per feature (4 total, cap 15). No mutation testing, no timezone matrix, no per-feature clone
(DR-98).

## Regression (QA, verdict PASS WITH NOTES — `phase-regression-report.md`)

The single DR-98 phase-end pass (`B-08-12`): **one** cross-phase guard re-pin consolidation, **one**
fresh `git clone` outside the repository (`git clone --no-hardlinks … $SCRATCHPAD/clone-p08`, at
`2166311`, `git status --porcelain` **0 lines** before the first command), and **one** full Phase
01–08 regression, measured in the clone (with the QA diff applied) and in the working tree. All
regression logs live in the session scratchpad, outside the repository.

- **Guard re-pin consolidation (the only test change; `B-08-02`):** **2 files, test-only, +22 / −17** —
  `tests/f01/lib.mjs` `+8 / −0` (the `coach-engine: ['@coach/shared', '@coach/fitness']` entry moves
  into the shared `DR14_PACKAGE_DEPS` map) and `tests/f01/workspace-contract.test.mjs` `+14 / −17`
  (the local `COACH_ENGINE_DEPS` / `PACKAGE_DEPENDENCY_ALLOWLIST` pair deleted; the four consumer arms
  read the one exact map). Allowed sets **identical** before and after, all `deepStrictEqual` exact
  sets kept, no arm deleted, lowered, skipped or widened; `tests/f01` **79/79** before and after;
  **committed at `e1cc151`**, so the branch HEAD is the state the regression measured green. No
  production, config, lockfile or PM file was touched by the pass.
- **Fresh clone:** clean at `2166311`, checked out at the F04 HEAD; after applying the 2-file QA diff
  `git status --porcelain` shows exactly those 2 `M tests/...` files and nothing else; no `git` write,
  no deploy, no secret command, no network beyond a store-backed `pnpm install --frozen-lockfile`.
  `tests/f01/clean-clone.test.mjs` (13 assertions) ran and is green (it had been deferred to the
  phase-end pass at every feature gate).

| Command / layer | Result |
|---|---|
| `pnpm install --frozen-lockfile` · `pnpm lint` · `pnpm format:check` · `pnpm test:e2e` | 0 each (clone and working tree) |
| `pnpm typecheck` | 0 — **8** `Done` (`packages/{agent,coach-engine,fitness,planner,shared,storage}`, `apps/api`, `apps/web`) |
| `pnpm test` (`env -u NODE_ENV`, `development`, `test`, `production`) | **143 files / 2769 tests** in **all four** `NODE_ENV` values (clone and working tree) |
| `pnpm build` | 0 — precache **8 entries / 973.70 KiB** (Phase 07 baseline 973.39 KiB; F01's `packages/coach-engine` accounts for +0.31 KiB, no UI added; no test pins a byte count) |
| `tests/f01…f07` node guards (`--test-concurrency=1`) | **79 / 38 / 76 / 122 / 89 / 56 / 56 = 516**, zero `not ok` |
| `tests/phase-02…08` node guards | **271 / 207 / 148 / 57 / 62 / 60 = 805**, zero `not ok` |
| Guard total | **1321 `node --test` assertions, zero `not ok`** |
| Isolated Vitest runners | phase-03 **44 / 742**, phase-04 **48 / 1100**, phase-05 **29 / 553**, phase-06 **27 / 142**, phase-07 **31 / 184**, phase-08 **35 / 164** (F01 50, F02 48, F03 49, F04 17) |
| Phase-02 isolated runner | **47 files / 2372 tests** green in **4 of 6 isolated re-runs** and in the working-tree run — **PASS WITH NOTE `D-08-R-01`** (below) |

**Phase-02 note (`D-08-R-01`, note only — QA test asset / host contention, NOT a product defect):**
2 of 6 isolated attempts reported `1 failed | 46 passed (47)` / `1 failed | 2371 passed (2372)` —
`f10-storage-adapter-and-merge/f10-merge-property.test.ts > REQ-F10-6 — 10,000 seeded property cases
match the card oracle` **"Test timed out in 5000ms"** (Vitest's default per-test budget) while the
host load average was 12–28 (unrelated GUI processes). **The assertions pass**: run alone with a
longer CLI timeout the test finishes in **980 ms** and the file **6/6 in 1.01 s**. Pre-existing
phase-02 F10 test, untouched by Phase 08; **no test, config or assertion was changed or tuned**.
Recommendation for a later QA/config pass (out of scope here): give that one test an explicit
per-test timeout, or keep phase-02 runners off a loaded host (`B-02-22` class).

**0 product defects. 0 blocker / 0 major / 0 minor.** No Phase 08 production file
(`packages/coach-engine/**`, `packages/shared/src/domain/adjustment.ts`) failed any acceptance test,
guard, pin or property assertion at any point in this pass; every Phase 8 acceptance criterion below
is **PASS** on evidence measured in the fresh clone. Out of scope by decision, not omission: mutation
testing, timezone matrix, real-browser e2e (Phase 9 placeholder), AI, Strava.

## Phase 8 acceptance criteria (all PASS — `phase-regression-report.md` §4)

| # | Criterion | Result |
|---|---|---|
| 1 | **R01–R14** — 14 rule modules, one file each, exact ids/codes, non-empty plain `why`, `evaluate`, `Rule` from `../types`; ≥ 3 colocated tests each; triggers fire and no-trigger fixtures stay silent; every pinned boundary (R01 110 % + recovery weeks … R14 56 days); determinism, non-mutation, plain text ≤ 400, no clock/random/host-TZ (`AC-F02-1…7`) | **PASS** — phase-08 runner F02 48/48; `f02-source-pins` 22/22; rework loop 1 closed both majors (`D-08-F02-1`, `D-08-F02-2`), 5 red QA tests flipped PASS unedited (DR-102) |
| 2 | **Adjustment pipeline + guardrails** — `proposeAdjustment` fail-closed and non-mutating; `validateAdjustment` rejects every guardrail breach with its stable code and accepts compliant boundaries; `applyAdjustment` applies all 12 types with deterministic diff and untouched input; `undoAdjustment` restores each step; invalid dates `RangeError` naming argument + value; deep-frozen `ENGINE_CONFIG` reusing `REVIEW_CONFIG` by identity; exact 12-type shared enum (`AC-F01-1…11`) | **PASS** — phase-08 runner F01 50/50; `f01-source-pins` 11/11; guardrails carried into the F04 sweep; `repeat_week` pace/intensity exemption accepted as-is (`B-08-04`, closed) |
| 3 | **R15–R22 + readiness §6.1** — `computeReadiness` red/amber/green matrix with exact reason codes and stable order; the eight rule modules with exact ids/codes/plain `why`; shared pure `strength-helpers.ts`; R15–R22 boundaries; amber/red suppress every load increase while R20 still lowers; determinism, non-mutation, purity, advice ≤ 400 chars (`AC-F03-1…9`) | **PASS** — phase-08 runner F03 49/49; `f03-source-pins` 17/17 (DR-104) |
| 4 | **`evaluate` + 22-entry registry** — `RULES` frozen 22 entries in exact `R01…R22` order, unique non-empty id/code/why, module-load completeness check; `evaluate` returns exactly `{ advice, adjustments }`, runs every rule in registry order, id-ordered, deterministic, pure, non-mutating, fails closed `RangeError` on malformed `now`/context/`newActivity`; rule drafts returned unchanged; final barrel exactly **9** runtime names, no individual rule export (`AC-F04-1…3`, `AC-F04-6…9`) | **PASS** — phase-08 runner F04 17/17; `f04-source-pins` 10/10 (DR-105) |
| 5 | **10,000-case seeded property suite** — every `validateAdjustment`-accepted draft applied via `applyAdjustment` keeps every guardrail (weekly +10 %/template cap + 0.11 km, race date immutable, past/horizon sessions byte-identical, mutable-window containment, one-per-7-day `weekly_limit` unless red, no faster-than-allowance target); 12-step red sequences keep every guardrail with `undoAdjustment` restoring each step; `computeReadiness` deterministic; repeated `evaluate` deep-equal with deep-frozen inputs unchanged (`AC-F04-4/5`) | **PASS** — `f04-property.acceptance.test.ts` 5 `it` blocks, mulberry32, fixed seeds, green |
| 6 | **No strength increase in `peak`/`taper` or after a pain alert / red readiness** — no `strength_increase_weight` / `strength_add_set` proposal survives `peak`, `taper`, red readiness or a pain alert, in the evaluated pipeline and over the seeded sweep (`AC-F04-4`, `DR-97 §6`) | **PASS** — `f04-property` (10,000 cases), `f04-guardrails.ts`, `f03-strength-proposals`, `f03-readiness-raise-not-lower` |
| 7 | **No AI, no UI, no network, no new dependency** — `packages/coach-engine` lists exactly its two internal workspace links (`@coach/shared`, `@coach/fitness`, `workspace:*`; no external package, no `zod`, no dev/peer/optional); lockfile delta = coach-engine importer only (`+8 / −1`); the range touches no `apps/**`, `db/`, `templates/`, `scripts/`, root `package.json` or root `vitest.config.ts`; `grep -rnE "fetch\(|axios|openai|anthropic|llm|WebSocket|Math\.random|Date\.now|console\." packages/coach-engine/src` → **0 hits** | **PASS** — `tests/f01/workspace-contract` 59/59 incl. the consolidated allowlist map, `tests/f04/dependency-contract` 9/9, source pins 60/60 (DR-96/DR-95) |
| 8 | **Barrel purity and source pins** — relative barrel re-exports only, relative imports only, exact inventories (`src` 15 flat + `src/rules` 50), exact 9-name runtime surface, `./rules/registry` exporting only `RULES` | **PASS** — `f01…f04-source-pins` 11 + 22 + 17 + 10 = **60/60**, `scope-boundary` 7/7; `tests/f01` 79/79 |

## Backlog at this gate

**Closed (11):** **`B-08-13`** (the QA diff — `tests/f01/lib.mjs` `+8/−0`, `tests/f01/workspace-contract.test.mjs`
`+14/−17` — plus the regression report, committed at `e1cc151`; explicit paths only, `.commandcode/taste/taste.md`
and `.openidea/` kept out, **not** `git add -A`); **`B-08-12`** (the DR-98 phase-end pass — QA half plus
this report and gate); **`B-08-02`** (`tests/f01/lib.mjs` coach-engine consolidation executed in the one
re-pin pass, `tests/f01` 79/79, allowed sets identical); **`B-08-01` / `B-08-08` / `B-08-10` / `B-08-11`**
(F01–F04 commits landed `51dc69d` / `d6c8c29` / `89f9de7` / `2166311`; the fresh-clone half of each
discharged by the one clone at `2166311` — suites, pins and the full matrix green); **`B-08-03`**,
**`B-08-04`**, **`B-08-05`**, **`B-08-07`** re-verified closed. Defect **`D-08-R-01`** is a note, not a defect
(§Regression).

**Open, non-blocking (3):** **`B-08-06`** (`ENGINE_CONFIG` threshold gap — `RULE_THRESHOLDS`,
`REVIEW_SERIES_THRESHOLDS`, `STRENGTH_THRESHOLDS` accepted as-is; one edit point each; owner a later
F01/PM config pass), **`B-08-09`** (`LOWER_BODY_EXERCISE_PATTERN` in `rules/strength-helpers.ts`, no
`ENGINE_CONFIG` key; same owner, same class), **`B-08-14`** (new — **`README.md` is stale**: the opening
summary still says "no UI flow, local database, activity import, rule engine evaluation or AI ships yet"
and the coach-engine bullet says "no rules or `evaluate` yet; Phases 8 F02–F04", and the "What exists
after Phase 4" heading predates Phases 5–8; documentation drift only, no behaviour; owner a later README
refresh card — the Phase 02 `f11` / Phase 04 `f07` / Phase 02 `f11` README pins would need the usual
QA-only exact adaptation). **`D-08-R-01`** stays a non-blocking note with its recommendation for a later
QA/config pass. Carried Phase 01–07 items stay open with their later-phase owners; **no earlier item
reopens**.

## Owner Review Checklist

- [ ] branch reviewed (`phase-08-engine` @ `e1cc151`; four feature commits + the guard re-pin/report commit)
- [ ] reports reviewed (`phase-gate.md`, this report, `phase-regression-report.md`, `plan.md`,
      `state.md`, the four feature gates, `backlog.md`, `decisions.md` **DR-95 … DR-106**)
- [ ] **`OA-11`** answered — accept or override the recorded Phase 08 defaults (**DR-95 … DR-105**,
      `docs/reports/owner-actions.md` §"Phase 08 owner review"; recommended default: **accept as
      recorded**), in particular the **`ENGINE_CONFIG` threshold/pattern gap** (`B-08-06` / `B-08-09`,
      accepted as-is with a later F01/PM config pass as owner), the **`repeat_week` pace/intensity
      exemption** (DR-100 A), the **REQ-F04-3 draft pass-through** (DR-105) and the **`D-08-R-01` note**
- [ ] three open non-blocking items acknowledged (`B-08-06`, `B-08-09`, **`B-08-14`** README stale note)
      and the **time-log result** acknowledged (§Time below)
- [ ] approve (only the **owner** writes `docs/reports/phase-08/OWNER_APPROVED.md`,
      `Authorized next phase: 09`) or reject with notes in `docs/reports/owner-feedback.md`

## Time

- Target: **11 h combined with Phase 10** (`TIMELINE.md`, playbook steps 5 + 6; Phase 08's own share
  is the ~5 h Step 5 side). The 11 h combined cap is **not exceeded**.
- **Measured wall span: `2026-12-23T12:29:59+07:00` → closeout `2026-12-23T16:52:35+07:00` (+07:00)**
  = **4 h 22 min 36 s**, same day, **no overnight gap**. Phase start = the first `time-log.md` row and
  the branch-point commit `4fdb887`; milestones: F01 `51dc69d` 13:47:42, F02 `d6c8c29` 14:44:02,
  F03 `89f9de7` 15:34:22, F04 `2166311` 16:23:30, gate `e1cc151` 16:46:51. The **logged** rows cover
  `12:29:59` → `16:23:30` = **3 h 53 min 31 s**; the phase-end tail (QA pass + gate commit,
  `16:23:30` → `16:46:51` = 23 min 21 s) and this PM closeout had no row until closeout.
- **The wall span is not certifiable active time.** `time-log.md` kept the strict TZ-stamped form for
  most rows, but the result is mixed and is recorded honestly: **5 PM rows** carry exact ISO
  start/end with durations computed from the stamps (**27 min 36 s** total), the **dev/QA family rows
  carry wall spans only** (no per-agent active minutes), **3 of 12 pre-closeout rows still carry `~`
  estimate starts** (the F02 dev row, the F03 and F04 dev+QA rows — an `execution-rules.md` deviation,
  same class as `B-07-16`, recorded not hidden), the **QA phase-end pass has no row**, and the PM
  closeout row is added at closeout, not at the time of work (its start is the gate-commit lower bound
  `16:46:51`). **No smaller active figure is claimed** (standing rule: report what is measured, never
  infer). No check, test or command was skipped because of time, and no overrun is hidden.

**No `docs/reports/phase-08/OWNER_APPROVED.md` exists** (PM never creates it), nothing is merged into
`integration` or `main`, no tag exists (`m1-ready` is only eligible after the Phase 11 owner
approval), no deploy or secret command was run, and PM made no code, test, config or git write in this
phase.
