# Phase 03 State

- Phase: 03
- Title: fitness-model
- Branch: `phase-03-fitness-model` (created from `integration` after the Phase 02 owner approval)
- Status: **in_progress**
- Current feature: **F02**
- Feature order: F01, F02, F03, F04, F05, F06
- Rework loop: **0**
- Blocked: no
- Next: **developer builds F02** — `equivalentTime(vdot, distance_m)` (bisection, 200 iterations;
  card `docs/reports/phase-03/features/F02-equivalent-time.md`, already written and **amended at
  the F01 gate**: its QA-owned line now also names
  `tests/phase-03/f01-package-skeleton-and-vdot/**` for the point-in-time exact-set / barrel
  extensions, F01 QA note N4). Then QA verifies F02, PM gates it. No feature may start before the
  previous one is ACCEPT.
- **F01 is ACCEPT at rework loop 0** (`features/F01-package-skeleton-and-vdot-gate.md`; QA verdict
  **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor, 9/9 ACs PASS, 19/19 mutants killed). F01 is
  **uncommitted** → backlog **`B-03-02`**: orchestrator commit
  `phase-03: fitness package skeleton, FITNESS_CONFIG and vdotFromResult [F01]` is **AUTHORIZED**
  (explicit paths only, never `git add -A`), then QA re-runs the fresh-`git clone` re-check at that
  commit with the numbers in §"F01 fresh-clone re-check" below.

## Phase Basis

- Previous phase: **02 approved by the owner on 2026-12-17**
  (`docs/reports/phase-02/OWNER_APPROVED.md` — "Approved. Continue to next phase. Recorded
  defaults accepted as documented.", `Authorized next phase: 03`); the phase gate
  (`docs/reports/phase-02/phase-gate.md`) is the Phase 02 record and no longer blocks anything.
- Source: `COACH_APP_BUILD_PLAN_V2.md` "Phase 2: Fitness model (plain data to paces and
  feasibility)" + §3.2 + §3.3 + §3.3b + Appendix A/C + §4.1/§4.2 (template constraints), per
  `docs/workflow/TIMELINE.md` phase 3 (5 h, shared with phase 2).
- Phase artifacts written at phase start: `docs/reports/phase-03/plan.md`, this file, six feature
  cards `docs/reports/phase-03/features/F01…F06-*.md`; decisions **DR-37 … DR-39**.
- Owner awareness items (non-blocking, PM proceeds with the recorded defaults):
  `plan.md` §"Owner Decisions Needed" — DR-38 items 1-5 (Appendix C vector composition, label
  boundaries, `now` as a local date, `volumeReadiness` constraint keys and the `stale` fallback),
  DR-37 (no new dependency, structural inputs) and `B-03-01` (README drift deferred to Phase 4).

## Escalations

- **None open.** No behavior-changing spec contradiction was found in Phase 3: the two
  behaviorally relevant silences (§3.3's overlapping label boundaries and the 2-dp VDOT labels in
  Appendix C) are recorded as PM contract defaults with a recommended resolution in **DR-38**, and
  both resolutions keep every Appendix C number inside its own stated tolerance (nothing
  weakened). If QA finds an Appendix C row that misses its tolerance even in the DR-38 form, that
  is a defect report and the phase escalates instead of adjusting the tolerance.

## Guard Watch (checked at every gate)

- Invalidated by Phase 3: `tests/f01/workspace-contract.test.mjs` — the five `packages/fitness`
  placeholder assertions (retired in F01, replaced by positive pinning) and the exact
  `packages/fitness/src` file set (extended 6 → 8 → 10 → 12 → 14 → 16 over F01…F06). Both are
  QA-owned; PM confirms the arithmetic in writing at each gate. **F01 done (DR-40):** five retired
  → six positive pins, measured **77/77** (76 − 5 + 6); the delivered `src` set is exactly **6**
  files, so **F02 must extend it to 8**. The F01 card's own point-in-time pins
  (`tests/phase-03/f01-package-skeleton-and-vdot/f01-package-contract.test.mjs` and the barrel
  surface) are authorized for additive extension by F02's amended QA-owned line (F01 QA note N4).
- **Not** invalidated (PM re-checked at phase start): `tests/phase-02/f02-source-scan` and
  `tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan` (both walk
  `packages/shared/src` only), `tests/f04/dependency-contract.test.mjs` (the `packages/fitness`
  lockfile importer must stay `{}` — guaranteed by the no-dependency rule, DR-37),
  `tests/f01/clean-clone.test.mjs` (counts "at least one test file per package" — file count only
  grows), `tests/f01/scope-boundary.test.mjs` (forbids stray `negative|scratch|tmp|probe` names
  in `src/`), the Phase 01 README/root-script guards (no README or script change in Phase 3) and
  `tests/phase-02/f11-readme-phase2-refresh/**` (README untouched — `B-03-01` defers the
  refresh).
- The developer never edits `tests/**`; a red point-in-time pin must be stopped and reported
  (DR-10 rule 1 / DR-14 item 5), not patched.

## Phase 03 Records In Force

- **DR-40** — F01 gate **ACCEPT at rework loop 0** (all nine ACs PASS, QA **PASS WITH NOTES**,
  0 defects, 19/19 mutants). **(a)** The `tests/f01` adaptation is confirmed in writing
  (DR-10 / DR-39 terms: five `packages/fitness` placeholder `it`s retired → six positive pins,
  +117/−4, measured **77/77** = 76 − 5 + 6, other packages byte-identical, mutants MG1/MG2/MV11
  bite). **(b)** The AC-F01-5 `0.8` resolution is confirmed as **scoping, not weakening**: a spec
  formula constant is not a threshold, excluded only via digit-aware boundaries
  (`(?<![\w.])8(?![\w.])`, `(?<![\w.])200(?![\w.])`) with 12 positive / 7 negative bite controls,
  comments stripped, no pattern removed. **(c)** Notes N1-N6 ruled: N2 confirms the DR-18 bounds
  stay module-private (not config-overridable); N3 accepts the `PACKAGE_NAME` absence pin; N4
  authorizes the **F02 amendment** naming `tests/phase-03/f01-…/**`; N5/N6 accepted. **(d)**
  **`B-03-02`** opened — F01 uncommitted, commit + fresh-clone re-check **AUTHORIZED**.
- **DR-37** — `packages/fitness` stays dependency-free and takes structural input types
  (`RunResultLike`, `VolumeReadinessProfile`, `VolumeReadinessConstraints`); one frozen
  `FITNESS_CONFIG` object holds every threshold; units and rounding rules fixed (unrounded VDOT /
  gain / rate, whole-second times, integer s/km, `RangeError` on invalid input, no `NaN`).
- **DR-38** — PM contract defaults where the prompt is silent or the Appendix is 2-dp rounded:
  vector composition from the measured VDOT (item 1), label boundaries `<= 0.15` / `<= 0.30`
  (item 2), `now` as a local calendar date with an inclusive 56-day window (item 3),
  `volumeReadiness` constraint keys and the long-run-share/template-flag semantics (item 4),
  `stale` fallback scope, `null` on empty results and ignored future-dated results (item 5),
  equivalent-time bracket `[1 s, 172 800 s]` with `RangeError` outside it, `equivalentTime`
  returning whole seconds, no Riegel function, no `predictedTimes` export, baseline tie-breaks.
- **DR-39** — Phase 3 test layout (QA-owned `tests/phase-03/**` + `tests/phase-03/vitest.config.ts`,
  run isolated, QA imports `packages/fitness/src/**` by relative path; developer colocated tests
  run under the root `pnpm test`), the guard-adaptation terms for
  `tests/f01/workspace-contract.test.mjs` (positive pinning, exact file set, no assertion
  deleted), the standing gate checks (`pnpm typecheck` **8** `Done`, `pnpm test` ×4 `NODE_ENV`,
  zero `not ok` lines in any `node --test` claim, phase runner isolated) and the rule that gate
  numbers are recorded as **measured**, never predicted.

## Feature Status

| Id | Feature | Gate | Rework loop | Notes |
|---|---|---|---|---|
| F01 | Package skeleton, `FITNESS_CONFIG`, `vdotFromResult`; `packages/fitness` placeholder retirement | **ACCEPT** | 0 | gate `features/F01-package-skeleton-and-vdot-gate.md`; QA **PASS WITH NOTES**, 0/0/0, 9/9 ACs, 19/19 mutants, Phase 3 QA **99** Vitest + **39** `node --test`, `tests/f01` **77/77**, `pnpm test` **51 files / 1190 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, build = pinned baseline, `packages/fitness/src` = exactly **6** files. **Uncommitted → `B-03-02`** |
| F02 | `equivalentTime` (bisection, 200 iterations) | pending | 0 | card written + **amended at the F01 gate** (QA-owned line now names `tests/phase-03/f01-…/**` for the N4 point-in-time pins); next to build |
| F03 | `trainingPaces` (six paces, s/km) | pending | 0 | card written |
| F04 | `selectBaselineVdot` + `smoothVdot` | pending | 0 | card written |
| F05 | `feasibility` (+ B-goal table) | pending | 0 | card written |
| F06 | `volumeReadiness` (+10 % rule, long-run ramp, share flag) | pending | 0 | card written |

## F01 fresh-clone re-check (QA, after the orchestrator commit — `B-03-02`)

F01 evidence is **working-tree evidence** at HEAD `3ba2602` (QA "Clean clone: no"). After the commit
`phase-03: fitness package skeleton, FITNESS_CONFIG and vdotFromResult [F01]`, QA re-runs from a
fresh `git clone` at that HEAD and expects:

- clone `git status --porcelain` empty before and after; `pnpm install --frozen-lockfile` 0
  (no dependency change — DR-37);
- `pnpm lint` 0; `pnpm typecheck` 0 with **8** `Done`; `pnpm format:check` 0;
- `pnpm test` **51 files / 1190 tests** with `NODE_ENV` unset, `development`, `test` and
  `production`; `packages/fitness` **3 files / 51 tests**;
- `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip
  108.18 kB, precache 7 entries / 347.71 KiB);
- `pnpm test:e2e` 0 with the one-line Phase 9 notice (not re-measured in F01 — no README/script
  change, expected unchanged);
- `tests/f01` **77/77** (`packages/fitness` positive pinning, exact flat **6**-file `src` set),
  `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` 121/121, `tests/f05` 89/89, `tests/f06` 56/56,
  `tests/f07` 56/56 (**513/513**);
- `tests/phase-02` **264/264 with zero `not ok`**;
- Phase 3 QA Vitest **7 files / 99 tests** (isolated, ×3) and Phase 3 QA `node --test`
  **3 files / 39 tests** with zero `not ok`.

Commit paths (explicit only): `packages/fitness/src/{config,vdot,index}{,.test}.ts`,
`tests/f01/workspace-contract.test.mjs`, `tests/phase-03/vitest.config.ts` +
`tests/phase-03/f01-package-skeleton-and-vdot/**` (incl. `fixtures/`), the F01 reports (card, dev
report, test report, gate) and the PM doc updates. `packages/fitness/package.json`,
`packages/fitness/tsconfig.json` and `pnpm-lock.yaml` are **unchanged and must stay out**;
`apps/web/.vite/`, `.openidea/` and the pre-existing `.commandcode/taste/taste.md` modification stay
out (never `git add -A`).

## Working Notes

- Phase 3 has **no UI, no storage, no network and no secrets**, so no manual browser / 375 px /
  offline / privacy check applies; the owner actions for this phase will be assigned at the phase
  gate (the pattern of `OA-05` in Phase 02: confirm the recorded defaults, non-blocking).
- `pnpm install` is not required (no dependency change); expected non-fatal notices
  (`B-01-03`, `B-01-05`) stay as recorded in `docs/reports/decisions.md` DR-08.
- Pre-existing local material `apps/web/.vite/` (gitignored per DR-22) and `.openidea/` are not
  Phase 3 work, appear in no card, no commit and no evidence.
- Standing gate checks carried from Phases 01-02: `pnpm typecheck` prints **8** `Done` lines;
  `pnpm test` from the repo root runs with `NODE_ENV` unset / `development` / `test` /
  `production`; every `node --test` claim reports **zero `not ok`** lines (DR-33 C); the phase
  Vitest runner runs **isolated** (DR-35 C).
