# Phase 08 Gate

- Feature gates: **all ACCEPT** — **4/4** (F01, F03, F04 at rework loop 0; **F02 at rework loop 1**,
  the phase's single budgeted rework, spent and closed); **0 blocker / 0 major / 0 minor open**
- Regression: **PASS WITH NOTES** — QA full Phase 01–08 regression, **0 product defects**, one
  non-blocking note `D-08-R-01` (pre-existing phase-02 10,000-case test vs Vitest's 5000 ms default on
  a loaded host; assertions pass in 980 ms alone; **no test tuned**), one fresh clone outside the
  repository (`docs/reports/phase-08/phase-regression-report.md`)
- Owner gate: **REQUIRED** — state **`awaiting_owner`**
- Milestone tag: **not yet** (`m1-ready` is only eligible after the Phase 11 owner approval)
- Next: **stop for owner review** (WORKFLOW §3-4); **no `OWNER_APPROVED.md`, no merge, no tag**

## Gate summary

| Item | State |
|---|---|
| Phase / title | 08 — rule engine, adjustment pipeline, 7D review rules |
| Branch / HEAD | `phase-08-engine` / **`e1cc151`** (`phase-08: guard allowlist consolidation and phase regression report [gate]` = the QA re-pin diff + the regression report); features at `51dc69d` F01 · `d6c8c29` F02 · `89f9de7` F03 · `2166311` F04 |
| Phase 08 commits | range `4fdb887..2166311` = **157 files, +30 414 / −108** (69 `packages/**`, 61 `tests/**`, 23 `docs/reports/**`, 2 `memory-bank/**`, `pnpm-lock.yaml`, `README.md`), plus the gate commit (`3 files, +283 / −17`: `tests/f01/lib.mjs` `+8/−0`, `tests/f01/workspace-contract.test.mjs` `+14/−17`, the regression report) |
| Feature order | F01 → F02 → F03 → F04 (one at a time, QA test authoring in parallel) |
| Rework loops | **1** (F02 — spent and closed; the one budgeted rework). F01/F03/F04: 0 |
| Blocked | **no**; escalations open: **none** (DR-95 … DR-105 are recorded, owner-overridable defaults) |
| Records | DR-95 … **DR-106** (`DR-106` = this phase gate) |
| Deliverable | `packages/coach-engine/src` **15** flat + **50** `src/rules` = **65** files: frozen `ENGINE_CONFIG`, pure types, adjustment pipeline (`proposeAdjustment`, `validateAdjustment`, `applyAdjustment`, `undoAdjustment`, `AdjustmentValidationError`) + guardrails, readiness §6.1 (`computeReadiness`), 22 rule modules `r01-volume-jump.ts` … `r22-low-feel-streak.ts` + `rule-helpers.ts` + `strength-helpers.ts`, `evaluate` + `rules/registry.ts`, final **9**-name barrel; `packages/shared/src/domain/adjustment.ts` enum extended to **12** types; `pnpm-lock.yaml` coach-engine importer only; `README.md` three regions. **No** `apps/**`, `db/`, `templates/`, `scripts/`, root manifest/config, `packages/fitness|planner|storage` change (measured 0) |
| Scope | Rule engine + non-AI adjustment pipeline + Review 7D (R15–R22 + readiness). **No AI, no UI, no network, no clock, no unseeded randomness, no new external dependency**, no Strava |
| State file | `docs/reports/phase-08/state.md` → **`awaiting_owner`** |
| Report | `docs/reports/phase-08/phase-report.md` |
| Owner action | **`OA-11`** — accept or override the recorded Phase 08 defaults (`docs/reports/owner-actions.md` §"Phase 08 owner review") |
| Time | **11 h combined Phase 08 + Phase 10 cap not exceeded by wall clock**: measured wall span `2026-12-23T12:29:59` → closeout `2026-12-23T16:52:35` (+07:00) = **4 h 22 min 36 s**, same day, no overnight gap; logged rows `12:29:59` → `16:23:30` = 3 h 53 min 31 s; **active time not certifiable** (PM rows 27 min 36 s from ISO stamps, dev/QA rows wall spans only, 3 rows still `~`, QA phase-end tail unlogged) — phase-report §Time |

## Regression evidence (QA, verdict PASS WITH NOTES, 0 product defects)

- **The committed state and the measured state are the same.** The one permitted re-pin consolidation
  (2 test files, `+22 / −17`, exact and stricter — `tests/f01/lib.mjs` `DR14_PACKAGE_DEPS` gains the
  two-name `coach-engine` entry, the local `COACH_ENGINE_DEPS` / `PACKAGE_DEPENDENCY_ALLOWLIST` pair is
  deleted, allowed sets identical, all `deepStrictEqual` sets kept; `tests/f01` **79/79** before and
  after) is **committed at `e1cc151`**, together with the regression report.
- Fresh clone **outside** the repository (`git clone --no-hardlinks`) at `2166311`,
  `git status --porcelain` **0 lines** before the first command, measured pristine and with the QA-only
  diff applied (exactly 2 `M tests/...` files); no `git` write, no deploy, no secret command, no network
  beyond a store-backed `pnpm install --frozen-lockfile`. `tests/f01/clean-clone.test.mjs` green.
- Root: install 0 · lint 0 · format 0 · **typecheck 8 `Done`** · `pnpm test` **143 files / 2769 tests in
  all four `NODE_ENV` values** (unset, `development`, `test`, `production`) · build 0 (precache 8 /
  **973.70 KiB** — Phase 07 baseline 973.39 KiB, +0.31 KiB from `packages/coach-engine`, no UI) ·
  `pnpm test:e2e` 0 (Phase 9 placeholder).
- Durable guard layer: `tests/f01…f07` = **79 / 38 / 76 / 122 / 89 / 56 / 56 = 516**, `tests/phase-02…08`
  = **271 / 207 / 148 / 57 / 62 / 60 = 805** → **1321 `node --test` assertions, zero `not ok`**.
- Isolated runners: phase-03 **44 / 742**, phase-04 **48 / 1100**, phase-05 **29 / 553**, phase-06
  **27 / 142**, phase-07 **31 / 184**, phase-08 **35 / 164** (F01 50, F02 48, F03 49, F04 17);
  phase-02 **47 / 2372** green in **4 of 6 isolated re-runs** and in the working-tree run — the other two
  hit the pre-existing `f10-merge-property` **5000 ms default timeout** under host load (load avg 12–28);
  the same test run alone finishes in **980 ms** (file 6/6 in 1.01 s). **`D-08-R-01` = note, not a
  defect; no test, config or assertion changed.** QA caps held (50 / 48 / 49 / 17 Vitest tests, 4 guard
  files). No mutation testing; no timezone matrix.
- **All 8 Phase 8 acceptance rows PASS** on independent evidence (`phase-report.md` §"Phase 8 acceptance
  criteria"): R01–R14; the adjustment pipeline + guardrails; R15–R22 + readiness §6.1; `evaluate` + the
  22-entry registry + the 9-name barrel; the 10,000-case seeded property suite; **no strength increase in
  `peak`/`taper`/red readiness/pain**; **no AI, no UI, no network, no new dependency** (workspace links
  only); barrel purity and source pins.
- Out of scope by decision, not omission: AI (`packages/agent`, gateway), UI (Phase 9 dashboard/Advice),
  Strava (Phase 15), real-browser e2e (Phase 9), mutation testing, timezone matrix, per-feature clones.

## Backlog at this gate

**Closed (11):** **`B-08-13`** (the QA diff + the regression report, committed at `e1cc151` — explicit
paths only, `.commandcode/taste/taste.md` and `.openidea/` kept out), **`B-08-12`** (the DR-98 phase-end
pass — QA half plus this report and gate), **`B-08-02`** (`tests/f01/lib.mjs` coach-engine consolidation,
`tests/f01` 79/79), **`B-08-01` / `B-08-08` / `B-08-10` / `B-08-11`** (F01–F04 commits landed; clone halves
discharged by the one clone at `2166311`), **`B-08-03`**, **`B-08-04`**, **`B-08-05`**, **`B-08-07`**
re-verified closed. Defect `D-08-R-01` is a note, not a defect.

**Open, non-blocking (3, each owned by a later phase):** **`B-08-06`** (`ENGINE_CONFIG` threshold gap —
`RULE_THRESHOLDS`, `REVIEW_SERIES_THRESHOLDS`, `STRENGTH_THRESHOLDS` accepted as-is; a later F01/PM config
pass adds the keys), **`B-08-09`** (`LOWER_BODY_EXERCISE_PATTERN` in `rules/strength-helpers.ts`, no
`ENGINE_CONFIG` key; same owner/class), **`B-08-14`** (new — **`README.md` stale**: the summary still says
"no UI flow, local database, activity import, rule engine evaluation or AI ships yet", the coach-engine
bullet says "no rules or `evaluate` yet; Phases 8 F02–F04", and the "What exists after Phase 4" heading
predates Phases 5–8; documentation drift only, owner a later README refresh card). `D-08-R-01` stays a
non-blocking note with its recommendation (explicit per-test timeout or keep the phase-02 runner off a
loaded host; `B-02-22` class). Carried Phase 01–07 items stay open; **no earlier item reopens**.

## Owner review — what to do next

1. Read this gate, `phase-report.md` (incl. **§Time**), `phase-regression-report.md`, `plan.md`,
   `state.md`, `backlog.md` and `decisions.md` (**DR-95 … DR-106**); feature detail as needed
   (`features/F01…F04` cards, dev reports, test reports, gates).
2. Answer **`OA-11`**: accept or override **DR-95** (scope: pure rule engine + non-AI pipeline + 7D;
   four cards; no AI/UI/network), **DR-96** (two workspace links `@coach/shared` + `@coach/fitness` in
   `packages/coach-engine`, no external dependency, lockfile importer only), **DR-97** (contract defaults
   where the specs are silent — 12-type enum mapping, guardrail codes, pace-allowance formula, rule
   boundaries, strength guardrails), **DR-98** (test layout, caps, pre-authorized pins, one re-pin pass,
   one clone, one regression), **DR-99** (F01 amendments), **DR-100** (F01 ACCEPT; `repeat_week`
   pace/intensity exemption bound to the F04 property suite; DR-99 B scope), **DR-101 / DR-102** (F02
   SEND BACK and ACCEPT after rework 1), **DR-103** (F03 pre-gate pins), **DR-104** (F03 ACCEPT;
   `ENGINE_CONFIG` threshold/pattern gap as-is → `B-08-06`/`B-08-09`), **DR-105** (F04 ACCEPT, all four
   features ACCEPT, REQ-F04-3 draft pass-through, `B-08-04` closed), and **DR-106** (this phase gate).
   **Recommended default: accept as recorded.**
3. Acknowledge the **three open non-blocking items** above — in particular the **`ENGINE_CONFIG`
   thresholds/pattern gap** (`B-08-06`, `B-08-09`, owner a later F01/PM config pass) and the **README
   stale note** (`B-08-14`) — plus the **`D-08-R-01`** note and the **time-log result** (§Time of the
   report: wall span 4 h 22 min 36 s, same day, no overnight gap; active time **not certifiable**;
   3 rows still carry `~` estimate starts; the QA phase-end tail has no row).
4. Record the decision: **approve** → write `docs/reports/phase-08/OWNER_APPROVED.md` (date,
   `Decision: APPROVED`, owner notes, `Authorized next phase: 09`), after which the orchestrator merges
   `phase-08-engine` into `integration` (**no milestone tag**) and `/phase 9` becomes allowed;
   **reject / request changes** → write notes in `docs/reports/owner-feedback.md`; the phase stays on
   the branch and PM opens a rework loop from the feedback.

**No `OWNER_APPROVED.md` exists** (PM never creates it), nothing is merged into `integration` or `main`,
no tag exists, no deploy or secret command was run, and no code, test, config or git action was taken by
PM at this gate.
