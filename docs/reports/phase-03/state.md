# Phase 03 State

- Phase: 03
- Title: fitness-model
- Branch: `phase-03-fitness-model` (created from `integration` after the Phase 02 owner approval)
- Status: **in_progress**
- Current feature: **F03** — `trainingPaces(vdot)` (`features/F03-training-paces.md`); F02 gate
  written, **F02 ACCEPT at rework loop 0** (`features/F02-equivalent-time-gate.md`)
- Feature order: F01, F02, F03, F04, F05, F06
- Rework loop: **0** (F01 and F02 both accepted at rework loop 0; F02's round 0 was a PM card
  omission resolved pre-QA by DR-41 — **not** a rework)
- Blocked: **no**
- Next: **developer builds F03** (`packages/fitness/src/paces.ts` + `src/paces.test.ts`, two barrel
  lines — value + `TrainingPaces` type — and the single additive name `'trainingPaces'` in the
  developer-owned `packages/fitness/src/index.test.ts` exact array, already pre-authorized by
  DR-41 A). Expected headline evidence: Appendix C row 3 (`trainingPaces(29.7)`: 526 / 443 / 415 /
  387 / 355 / 336) and row 6 (`trainingPaces(37.9)`: 437 / 366 / 341 / 319 / 293 / 277) each ±2
  s/km; the §3.3b composition at the measured owner VDOT; the strict ordering `easySlow > easyFast >
  marathon > threshold > interval > repetition` on the VDOT grid; `src` exactly **10** files; root
  `pnpm test` expected **53 files / ~1300 tests** ×4 `NODE_ENV` (measured, never predicted — DR-39).
  Then **QA verifies F03** against the card (its own `tests/phase-03/f03-training-paces/**` plus the
  four earlier point-in-time pin extensions the amended QA-owned line now names, DR-42 D) → PM gate.
  One feature at a time; no escalation open.
- **F02 is ACCEPT at rework loop 0** (`features/F02-equivalent-time-gate.md`; QA verdict **PASS
  WITH NOTES**, 0 blocker / 0 major / 0 minor, **8/8 ACs PASS**, **21 mutants / 20 killed / 1
  equivalent (M09)**). Delivered `packages/fitness/src/equivalent-time.ts` (`equivalentTime` — pure
  200-step bisection over the config bracket `[1, 172 800]`, half-up whole seconds, explicit
  `RangeError` on both bracket failures naming `vdot` and `distance_m`; distance guards delegated to
  `vdotFromResult`, no second validation path), `src/equivalent-time.test.ts` (57 colocated tests),
  one barrel line, and the DR-41 A additive name in `src/index.test.ts` (`+5 / −1`; runtime surface
  now exactly `['FITNESS_CONFIG','equivalentTime','vdotFromResult']`). `packages/fitness/src` =
  exactly **8** files; `package.json`/`tsconfig.json`/`pnpm-lock.yaml` unchanged. Evidence: Appendix
  C rows 2 and 5 land **exactly** (1855 / 3859 / 8542 / 17 516 and 1514 / 3142 / 6966 / 14 400, Δ 0
  s); 36-cell grid **0** nearest-second violations, worst deviations 0.07266 (1 km, band 0.10) and
  0.04311 (5 km, band **0.05 unchanged**); real bracket failures `equivalentTime(30, 1)` /
  `(5, 200_000)`; independent 200-step reference equality on 36 cells + 14 cases + 10 000 seeded
  pairs; `NODE_ENV` × `TZ` 8-combination byte-identity; Phase 3 QA **15 files / 277 tests** ×3
  isolated + **66/66** node ×3 with zero `not ok`; `tests/f01` **77/77**, `tests/f02` 38/38,
  `tests/f03…f07` **398/398** (`--test-concurrency=1`), `tests/phase-02` **264/264**; `pnpm test`
  **52 files / 1247 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, build = pinned baseline.
  **F02 is uncommitted → `B-03-04`** (commit `phase-03: equivalent race times by bisection [F02]` +
  fresh-clone re-check, **AUTHORIZED**; §"F02 fresh-clone re-check" below).
- **F01 is ACCEPT at rework loop 0** (`features/F01-package-skeleton-and-vdot-gate.md`; QA **PASS
  WITH NOTES**, 0 blocker / 0 major / 0 minor, 9/9 ACs, 19/19 mutants). **Committed at `59dbb3a`**
  (`phase-03: fitness package skeleton, FITNESS_CONFIG and vdotFromResult [F01]`; QA's F02
  environment records that HEAD). Backlog **`B-03-02`**: the commit is **done**; the fresh-clone
  re-check at that commit is still outstanding and is covered by the clone in §"F02 fresh-clone
  re-check" (numbers for the F01-only commit remain in §"F01 fresh-clone re-check" below).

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

## F02 round 1 — DR-41 rulings (2026-12-17, pre-QA; rework loop stays 0) — **DISCHARGED by the F02
ACCEPT gate (DR-42)**

All four rulings were applied and verified at the F02 gate: the DR-41 A edit landed exactly (`+5 /
−1`, exact three-name array), the three QA-owned pins were extended additively (red before → green
after: 56/57 → 57/57, 38/39 → 39/39, 98/99 → 277/277, `tests/f01` **77/77**), and the amended AC-F02-3
(tolerance-free nearest-second + per-distance bands 0.05 / 0.10) and AC-F02-5 (48 h asserted at
200 000 m) were the criteria QA verified. Historical record below.

The F02 round-0 developer report stopped on **one card omission** and flagged **two card-vs-math
conflicts**. PM ruled all three; none is a QA defect (no QA round has run), so the rework counter
is untouched and the developer resumes in the same build round. Record: **DR-41**.

- **A — Allowed Files extended (AUTHORIZATION).** `packages/fitness/src/index.test.ts` (a
  **developer-owned** F01 colocated barrel pin) must gain exactly one name, `'equivalentTime'`, in
  its exact `toEqual` runtime-surface array at `:28`. Nothing else in that file changes; the pin
  stays exact (it becomes **stricter**). REQ-F02-8 amended. Root cause: a PM card omission
  (`D-01-F06-1` class, DR-40 (c) N4 precedent) — the developer correctly refused to edit it.
- **B — QA-owned pin extensions re-confirmed in writing:** `tests/f01/workspace-contract.test.mjs`
  exact `src` set **6 → 8**; `f01-package-contract.test.mjs` `F01_SRC_FILES` **6 → 8** (PM
  **correction** of dev Known Gap 5: the exact-set assertion at `:170-171` *is* red at 8 files);
  `f01-barrel.acceptance.test.ts:21` array gains `equivalentTime`. QA applies them; the developer
  never edits `tests/**`. PM confirms the measured arithmetic at the F02 gate.
- **C — AC-F02-3 amended (justified, not weakened):** (a) **binding, tolerance-free** nearest-second
  optimality (no in-bracket whole second may be closer in VDOT than the returned one) — holds in all
  36 cells; (b) tolerance bands **per distance** — `>= 5 000 m` **0.05 unchanged** (measured worst
  0.0431), `1 000 m` **0.10** (measured worst 0.0727; 0.05 is arithmetically unattainable at 1 km
  with whole-second output — §3.2 gradient ≈0.30 VDOT/s at VDOT 50, ≈0.56 at VDOT 70); (c) the
  "two combinations outside the bracket" clause is **retired as vacuous** (measured 0 of 36) and
  replaced by the two **real** bracket-failure cases `equivalentTime(30, 1)` and
  `equivalentTime(5, 200_000)`.
- **D — AC-F02-5 amended:** the **48 h** endpoint is reachable only from ≈72.7 km up (§3.2's
  `vo2(v)` is negative below ≈25.2 m/min), so it is asserted at **200 000 m** with a target VDOT
  just inside the measured slow limit; a 48 h attempt at 5 000 m / 42 195 m must throw `RangeError`
  from the `vdot > 0` guard — correct behaviour, not a defect. Forward note: backlog **`B-03-03`**.
- **Unchanged:** AC-F02-1/AC-F02-2 (±1 s Appendix C vectors, composed per DR-38 item 1), AC-F02-4,
  AC-F02-6, AC-F02-7, AC-F02-8; the bisection contract (bracket `[1, 172 800]`, exactly 200 steps,
  no clamp, no early exit); the DR-37 purity/dependency-free rules.
- **Forward rule (new, standing):** every card from now on names **developer-owned colocated
  point-in-time pins** (`packages/*/src/*.test.ts` whose exact assertions a new export or file
  invalidates) in Allowed Files, in addition to the QA-owned guard files — F03…F06 each add a
  barrel export and grow the `src` set.


## Guard Watch (checked at every gate)

- Invalidated by Phase 3: `tests/f01/workspace-contract.test.mjs` — the five `packages/fitness`
  placeholder assertions (retired in F01, replaced by positive pinning) and the exact
  `packages/fitness/src` file set (extended 6 → 8 → 10 → 12 → 14 → 16 over F01…F06). Both are
  QA-owned; PM confirms the arithmetic in writing at each gate. **F01 done (DR-40):** five retired
  → six positive pins, measured **77/77** (76 − 5 + 6); the delivered `src` set was **6** files.
  **F02 done (DR-42):** the set was extended **6 → 8** and the two F01 point-in-time pins
  additively with it (red before → green after: 56/57 → 57/57, 38/39 → 39/39), measured `tests/f01`
  **77/77**. **F03 next:** the set moves **8 → 10** (DR-42 D amended the F03 card's QA-owned line).
- **Point-in-time pins, all five of them (standing, DR-42 D):** every feature from F03 on invalidates
  the exact `src`-set pin in **each** earlier `tests/phase-03/fNN-…` contract suite (`F0N_SRC_FILES`,
  incl. its `length` assertion) **and** the exact runtime-surface array in each earlier barrel suite
  (`f01-barrel.acceptance.test.ts:21`, `f02-barrel.acceptance.test.ts:20`, …). The F03–F06 cards now
  name all of them (amended at the F02 gate), additive extension only, always exact
  `deepStrictEqual`/`toEqual` sets. Measured growth: `src` **8 → 10 → 12 → 14 → 16**; runtime surface
  **3 → 4** (`trainingPaces`) **→ 6** (`selectBaselineVdot`, `smoothVdot`) **→ 7** (`feasibility`)
  **→ 8** (`volumeReadiness`).
- **New at DR-41 A:** the **developer-owned** colocated pin `packages/fitness/src/index.test.ts:28`
  (exact runtime-surface array) is invalidated by every barrel export a later card adds. It is
  **not** a QA file; each card names it in Allowed Files with the single additive name (F02:
  `equivalentTime` — delivered at `+5 / −1`; F03: `trainingPaces`; F04: `selectBaselineVdot` +
  `smoothVdot`; F05: `feasibility`; F06: `volumeReadiness`) — and it stays an exact `toEqual` set,
  never a length/`≥` check.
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

- **DR-42** — F02 gate **ACCEPT at rework loop 0** (QA **PASS WITH NOTES**, **0 blocker / 0 major /
  0 minor**, **8/8 ACs PASS**, **21 mutants / 20 killed / 1 equivalent M09**). **(A)** The DR-41 A
  edit and the three QA-owned pin adaptations are confirmed in writing (additive, scoping-only,
  stricter; red before → green after 56/57 → 57/57, 38/39 → 39/39, 98/99 → 277/277; measured
  `tests/f01` **77/77**). **(B)** DR-41 C and D were the criteria QA verified (0 nearest-second
  violations of 36, 0.10 at 1 km / 0.05 unchanged from 5 km up, the two real bracket-failure cases;
  48 h at 200 000 m with `RangeError` at 5 km / 42 195 m). **(C)** Notes N1-N5 ruled: N1
  (nearest-second optimality grid-scoped) confirmed as the contract, no card change; N2 M09
  recorded as an **equivalent** mutant, iteration count enforced structurally; N3 QA's own fixture
  corrections accepted; N4 **new standing rule — build-bearing earlier-phase suites run sequentially**
  (`--test-concurrency=1`; 398/398, `tests/f05` alone 15/15) → **`B-03-05`**; N5 F02 uncommitted →
  **`B-03-04`** (commit AUTHORIZED, expected fresh-clone numbers in the gate §7); `B-03-02`'s commit
  landed at `59dbb3a`, only its re-check remains. **(D)** **F03–F06 cards amended**: their QA-owned
  lines now name every earlier `tests/phase-03/**` point-in-time exact-set/barrel pin (five QA-owned
  pins at F03) — the `D-01-F06-1` class, prevented for four features at once.
- **DR-41** — F02 **pre-QA card rulings** (round-0 dev report; **rework loop stays 0** — no QA round
  has run, so there is nothing to rework; the omission is a PM card defect). **(A)** AUTHORIZED: the
  developer-owned F01 barrel pin `packages/fitness/src/index.test.ts:28` gains exactly the name
  `'equivalentTime'` (exact `toEqual` array kept, stricter; nothing else in the file changes);
  REQ-F02-8 and the Allowed Files amended. **(B)** QA-owned pin extensions re-confirmed with exact
  terms (exact `src` set 6 → 8 in `tests/f01/workspace-contract.test.mjs`; `F01_SRC_FILES` 6 → 8 in
  `f01-package-contract.test.mjs` — **expected red at 8 files**, correcting dev Known Gap 5;
  `f01-barrel.acceptance.test.ts:21` array gains `equivalentTime`). **(C)** AC-F02-3 amended — the
  binding criterion is now **tolerance-free nearest-second optimality** in all 36 cells; tolerance
  bands are per distance (`>= 5 000 m` **0.05 unchanged**, `1 000 m` **0.10**, justified by the
  whole-second quantization floor: §3.2 gradient ≈0.30 VDOT/s at 1 km/VDOT 50); the vacuous "two
  combinations outside the bracket" clause is retired and replaced by `equivalentTime(30, 1)` and
  `equivalentTime(5, 200_000)`. **(D)** AC-F02-5 amended — the 48 h endpoint is reachable only from
  ≈72.7 km up and is asserted at 200 000 m; `RangeError` at 5 000 m / 42 195 m is correct. **(E)**
  Forward standing rule: cards must name developer-owned colocated point-in-time pins as well as
  QA-owned guard files. Backlog **`B-03-03`** opened (48 h bracket reachability, Phase 9 / F05
  callers). **DISCHARGED (DR-42).**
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
| F01 | Package skeleton, `FITNESS_CONFIG`, `vdotFromResult`; `packages/fitness` placeholder retirement | **ACCEPT** | 0 | gate `features/F01-package-skeleton-and-vdot-gate.md`; QA **PASS WITH NOTES**, 0/0/0, 9/9 ACs, 19/19 mutants, Phase 3 QA **99** Vitest + **39** `node --test`, `tests/f01` **77/77**, `pnpm test` **51 files / 1190 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, build = pinned baseline, `packages/fitness/src` = exactly **6** files. **Committed at `59dbb3a`; fresh-clone re-check outstanding → `B-03-02`** |
| F02 | `equivalentTime` (bisection, 200 iterations) | **ACCEPT** | 0 | gate `features/F02-equivalent-time-gate.md`; QA **PASS WITH NOTES**, 0/0/0, **8/8 ACs PASS**, **21 mutants / 20 killed / 1 equivalent (M09)**, Appendix C rows 2 + 5 exact (Δ 0 s), 36-cell grid 0 nearest-second violations (worst 0.07266 @1 km band 0.10, 0.04311 @5 km band **0.05**), Phase 3 QA **15 files / 277 tests** ×3 isolated + **66/66** node ×3 (zero `not ok`), `tests/f01` **77/77** (red before → green after), `tests/f03…f07` 398/398 sequential, `tests/phase-02` 264/264, `pnpm test` **52 files / 1247 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, build = pinned baseline, `packages/fitness/src` = exactly **8** files. Card amended at the F01 gate and at DR-41 (discharged). **Uncommitted → `B-03-04`** |
| F03 | `trainingPaces` (six paces, s/km) | **current** — pending developer round 1 | 0 | card written; **QA-owned line amended at the F02 gate (DR-42 D)** to name the four earlier `tests/phase-03/**` point-in-time pins (src set 8 → 10 ×2, runtime surface + `trainingPaces` ×2) plus `tests/f01/workspace-contract.test.mjs` (8 → 10); dev-owned `index.test.ts` addition pre-authorized |
| F04 | `selectBaselineVdot` + `smoothVdot` | pending | 0 | card written (QA-owned line amended at the F02 gate, DR-42 D) |
| F05 | `feasibility` (+ B-goal table) | pending | 0 | card written (QA-owned line amended at the F02 gate, DR-42 D) |
| F06 | `volumeReadiness` (+10 % rule, long-run ramp, share flag) | pending | 0 | card written (QA-owned line amended at the F02 gate, DR-42 D) |

## F02 fresh-clone re-check (QA, after the orchestrator commit — `B-03-04`, also closes `B-03-02`)

F02 evidence is **working-tree evidence** at HEAD `59dbb3a` (the F01 commit; QA "Clean clone: no").
After the commit `phase-03: equivalent race times by bisection [F02]`, QA re-runs from a fresh
`git clone` at that HEAD and expects:

- clone `git status --porcelain` empty before and after; `pnpm install --frozen-lockfile` 0
  (no dependency change — DR-37); `pnpm lint` 0; `pnpm format:check` 0;
- `pnpm typecheck` 0 with **8** `Done`;
- `pnpm test` **52 files / 1247 tests** with `NODE_ENV` unset, `development`, `test` and
  `production`; `packages/fitness` **4 files / 108 tests**;
- `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip
  108.18 kB, precache 7 entries / 347.71 KiB); `pnpm test:e2e` 0 with the Phase 9 notice;
- `tests/f01` **77/77** (exact flat **8**-file `src` set), `tests/f02` 38/38, `tests/f03…f07`
  **398/398** run **sequentially** (`--test-concurrency=1` — DR-42 C note N4; total **513/513**);
- `tests/phase-02` **264/264 with zero `not ok`**;
- Phase 3 QA Vitest **15 files / 277 tests** (isolated, ×3) and Phase 3 QA `node --test`
  **66/66** (×3) with zero `not ok`.

Commit paths (explicit only, never `git add -A`; `apps/web/.vite/`, `.openidea/` and the pre-existing
`.commandcode/taste/taste.md` modification stay out): `packages/fitness/src/equivalent-time{,.test}.ts`,
`packages/fitness/src/index.ts`, `packages/fitness/src/index.test.ts`,
`tests/f01/workspace-contract.test.mjs`,
`tests/phase-03/f01-package-skeleton-and-vdot/f01-package-contract.test.mjs`,
`tests/phase-03/f01-package-skeleton-and-vdot/f01-barrel.acceptance.test.ts`,
`tests/phase-03/f02-equivalent-time/**`, the F02 reports (card, dev report, test report, gate) and
the PM doc updates. `packages/fitness/package.json`, `packages/fitness/tsconfig.json` and
`pnpm-lock.yaml` are **unchanged and must stay out**. This one clone also discharges `B-03-02`
(the F01 commit `59dbb3a`, whose own expected numbers are in the next section and apply only to a
clone pinned at that earlier commit).

## F01 fresh-clone re-check (QA, after the orchestrator commit — `B-03-02`; commit landed at `59dbb3a`)

F01 evidence is **working-tree evidence** at HEAD `3ba2602` (QA "Clean clone: no"). After the commit
`phase-03: fitness package skeleton, FITNESS_CONFIG and vdotFromResult [F01]` (now at `59dbb3a`), QA
re-runs from a fresh `git clone` at that HEAD and expects:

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
  Vitest runner runs **isolated** (DR-35 C). **Added at the F02 gate (DR-42 C, note N4): build-bearing
  earlier-phase suites are run sequentially** (`--test-concurrency=1`) in every regression and
  fresh-clone claim and reported as measured — `tests/f03/build.test.mjs` and
  `tests/f05/build-artifacts.test.mjs` both build into the shared `dist` and race in one concurrent
  `node --test` process (`tests/f05` alone 15/15; sequential **398/398**, zero `not ok`) → `B-03-05`.
