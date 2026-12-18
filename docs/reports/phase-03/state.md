# Phase 03 State

- Phase: 03
- Title: fitness-model
- Branch: `phase-03-fitness-model` (created from `integration` after the Phase 02 owner approval)
- Status: **awaiting_owner** — **all six features ACCEPT** (F01, F02, F03, F04, F05 at rework loop 0;
  **F06 ACCEPT at rework loop 1, round 2**); **phase complete** — QA Phase 03 full regression
  **PASS** (0 defects, clean clone at `bfc0c0daeecc5f2768ac2b4a09b855f024b5a38b`),
  `phase-report.md` + `phase-gate.md` written (**DR-48**); **stopped for owner review** (owner gate
  **REQUIRED**; **no `OWNER_APPROVED.md`**, nothing merged into `integration`, **no milestone tag** —
  `m1-ready` is only eligible after Phase 11 owner approval)
- Current feature: **none — F06 (`volumeReadiness`) was ACCEPT at rework loop 1 (round 2)**
  (`features/F06-volume-readiness-gate.md`, record **DR-47**); F05 ACCEPT at rework loop 0
  (`features/F05-feasibility-gate.md`), record **DR-45**
- Feature order: F01, F02, F03, F04, F05, F06
- Rework loop: **1** (F01–F05 accepted at rework loop 0; **F06 closed rework loop 1 with
  `D-03-F06-1` CLOSED in QA round 2** — 1 of max 3 used, no further loop needed. F02's round 0 was a
  PM card omission resolved pre-QA by DR-41; F03's `D-03-F03-1` is a minor backlogged as `B-03-06`
  and F04's/F05's `Symbol` notes extend that same item — none of those a rework)
- Blocked: **no**
- Next: **STOP — owner review** (owner gate REQUIRED; `awaiting_owner`). The owner reads
  `docs/reports/phase-03/phase-gate.md`, `phase-report.md` and
  `docs/reports/phase-03/phase-regression-report.md`, then answers **`OA-06`**
  (`docs/reports/owner-actions.md` §"Phase 03 owner review": confirm or override the recorded
  defaults — DR-38 items 1-5, DR-37, DR-41 C/D, DR-46/DR-47, `B-03-01`) and either writes
  `docs/reports/phase-03/OWNER_APPROVED.md` (then the orchestrator merges `phase-03-fitness-model`
  into `integration`, no milestone tag, and `/phase 4` becomes allowed) or records notes in
  `docs/reports/owner-feedback.md`. **PM wrote no `OWNER_APPROVED.md`, merged nothing, tagged
  nothing, ran no deploy and no secret command, and made no code, test or git change.** Owner review
  is the only open step; one feature at a time; no escalation open.
- **F06 — ACCEPT at rework loop 1 (round 2)** (`features/F06-volume-readiness-gate.md`; QA verdict
  **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **`D-03-F06-1` CLOSED**, **8/8 ACs PASS**;
  `D-03-F06-2` closed in the round-1 QA pass and accepted at the round-1 gate). Delivered
  `packages/fitness/src/volume.ts` (283 lines, imports nothing: `VolumeReadinessProfile`,
  `VolumeReadinessConstraints`, `VolumeReadiness`, `volumeReadiness`, module-private
  `weeksForVolume` / `weeksForLongRun` / `roundShare` / `assertFiniteNumber` /
  `assertFiniteNonNegative` / `assertPositiveFinite` / `assertWeeksAvailable`, `PERCENT_SCALE`,
  `SHARE_SCALE`, `HALF_UNIT`, `NO_WEEKS`, plus the rework's four guards), `src/volume.test.ts`
  (**88** colocated tests, was 79), two barrel lines and the additive `'volumeReadiness'` name in
  `src/index.test.ts` (**eight** names); `packages/fitness/src` = exactly **16** files. **Rework 1
  (DR-46 R-01) landed exactly its allowed scope:** guard (a) `1 + maxWeeklyIncreasePct /
  PERCENT_SCALE === 1` in `weeksForVolume` (tolerance-free, **no `1e-14` literal**), guard (b)
  `!Number.isFinite(peakWeeklyKm / avgWeeklyKm4w)`, guard (c)
  `!Number.isFinite((peakLongRunKm - longestRecentRunKm) / longRunStepKm)`, and the final
  finite-result invariant on both week counts — all `RangeError` naming argument and value; **no
  export / signature / file-set change**, no `Math.log1p`, no formula rewrite, no clamp (grep for
  `1e-14|log1p|1.1|1e-15|1e-13|MAX_VALUE|MAX_SAFE` → no matches), conditional guards still accept
  `0`/negative/`Number.MIN_VALUE`/`1e-15` while the target is flat. Two-sided repro (QA round 2):
  the three repro calls **returned `Infinity`** against the pre-rework mirror of `volume.ts`, and
  **throw `RangeError`** naming the argument and value against the delivered code (QA pin file
  8 failed / 9 passed on the mirror → 17/17 delivered). Boundary is **finiteness, not magnitude**:
  `maxWeeklyIncreasePct` `1e-13` succeeds, `avgWeeklyKm4w` `1e-9` → `peakWeeklyKm` `1e9` @10 %
  → **435** weeks, `longRunStepKm` `1e-9` → **18e9** weeks, `1e300 / 1e-8` finite succeeds /
  `1e300 / 1e-9` throws. Finite invariant: **175**-call valid grid + **10 000** seeded
  extreme-magnitude cases → 0 non-finite fields, guard counters (a)/(b)/(c) 2 801 / 1 797 / 819,
  0 unexpected throws. Evidence (QA round 2, as measured): owner scenario `toEqual` (9 / 18 weeks,
  `missingWeeks` 0, `ready` true, share **0.682**, flag true), the 8-week case (`missingWeeks` 10
  with the flag true — the +10 % rule never relaxed), AC-F06-3 boundaries, the AC-F06-4 table, the
  AC-F06-5 share edges, the **72**-row invalid-input matrix, determinism + 8-combination
  `NODE_ENV` × `TZ` byte-identity, purity/source scans **14/14** with bite samples, the round-1
  10 000-case oracle unchanged, barrel identity + exact eight-name surface, `tsc` probes; **F06 QA
  8 files / 148 tests** ×3 isolated, **Phase 3 QA 44 files / 742 tests** ×3 isolated, `node --test`
  **71 suites / 207 tests** ×3 with **zero `not ok`** (**38** F06); `tests/f01` **77/77**,
  `tests/f02` 38/38, `tests/f03…f07` **398/398** sequential (Phase 01 total **513/513**),
  `tests/phase-02` 2371 Vitest + **264/264** `node --test`; `pnpm test` **56 files / 1486 tests** ×4
  `NODE_ENV` (`packages/fitness` **8 files / 347 tests**), `pnpm typecheck` **8** `Done`, `pnpm lint`
  / `format:check` 0, build = pinned baseline. **Mutation controls: targeted 7-control set only —
  6 killed (guard (a)/(b)/(c) removed, the forbidden `1e-14` tolerance form, a magnitude ceiling),
  1 equivalent survivor (M05, the defensive final invariant; note N8) — no overall F06 mutation
  score is claimed** (the round-1 28-mutant harness has no complete run). Accepted in this pass: the
  seven QA-owned pin adaptations and the dev-owned `index.test.ts` additive name (round 1,
  confirmed in writing), QA's new `f06-nonfinite-guard.acceptance.test.ts` (17 tests), notes N7-N12
  ruled. **F06 is uncommitted → `B-03-10` now AUTHORIZED** (commit + fresh-clone re-check); forward
  note **`B-03-11`** stays open non-blocking. **F01–F05 do not reopen.** No owner approval implied.
  *Round-1 record (superseded): the gate was SEND BACK on `D-03-F06-1` (DR-46) — three guard-valid
  classes returned `Infinity` week counts, breaching REQ-F06-8 / AC-F06-6 / `volume.ts:110` — with
  the ruling fail closed by `RangeError`, no clamp, no `Math.log1p` rewrite, allowed files
  `volume.ts` + `volume.test.ts` + the dev report.*
- **F05 is ACCEPT at rework loop 0** (`features/F05-feasibility-gate.md`; QA verdict **PASS WITH
  NOTES**, 0 blocker / 0 major / 0 minor, **8/8 ACs PASS**, **20/20 mutation controls killed**).
  Delivered `packages/fitness/src/feasibility.ts` (`FeasibilityLabel = 'realistic' | 'ambitious' |
  'unlikely'`, `BGoalRow`, `Feasibility`, `feasibility(currentVdot, goalDistance, goalTime,
  weeksAvailable, config = FITNESS_CONFIG)` — `goalVdot = vdotFromResult(goalDistance, goalTime)`,
  `neededGain = goalVdot - currentVdot`, `neededRate = neededGain / weeksAvailable` all unrounded,
  `classifyRate` with `neededRate <= 0 → 'realistic'` then `<= config.realisticMaxRate` →
  `'realistic'`, `<= config.ambitiousMaxRate` → `'ambitious'`, else `'unlikely'`, `buildBGoalTable`
  over `config.bGoalRates` at the four `config.predictionDistancesM` via `equivalentTime`, module-private
  `resolveConfig` / `assertCurrentVdot` / `assertGoalDistance` / `assertGoalTime` /
  `assertWeeksAvailable` throwing `RangeError` naming argument and value, `MAX_DISTANCE_M = 200_000`
  and `MAX_TIME_S = 604_800` as the DR-18 sanity bounds mirroring `vdot.ts`), `src/feasibility.test.ts`
  (54 colocated tests), two barrel lines (one value + one typed line for the three types) and the
  **DR-41 A** additive name in `src/index.test.ts` (`'feasibility'`; runtime surface now exactly
  `['FITNESS_CONFIG','equivalentTime','feasibility','selectBaselineVdot','smoothVdot','trainingPaces',
  'vdotFromResult']`, seven names). `packages/fitness/src` = exactly **14** files;
  `package.json`/`tsconfig.json`/`pnpm-lock.yaml` unchanged. Evidence (QA-run): the Phase 3 headline
  — `feasibility(vdotFromResult(21097.5, 8542), 42195, 14400, 30)` → `label === 'ambitious'`,
  `goalVdot` 37.904316 (Δ 0.004 vs 37.90, band 0.05), `neededGain` 8.179544 (Δ 0.00046 vs 8.18, band
  0.1), `neededRate` 0.272651 (Δ 0.00005 vs 0.2727, band 0.002), five rows at `[0.1, 0.15, 0.2, 0.25,
  0.3]`; Appendix C row 8 marathon column **16 223 / 15 647 / 15 113 / 14 615 / 14 149** (Δ 0 s) and
  `vdotAfterWeeks` 32.7248 … 38.7248 (Δ ≤ 0.025), half/10K/5K columns Δ 0 s, strict per-row ordering,
  table independent of the goal; the four label boundaries on both sides (exactly 0.15 → realistic,
  0.1500000012 → ambitious — the **unrounded** comparison proven, exactly 0.30 → ambitious, 0.30001 →
  unlikely, zero gain → realistic), negative gain (`v0, 5000, 2400, 30` → −8.048) → realistic with
  five finite rows; three config overrides change only the label/row count (`goalVdot`/`neededGain`/
  `neededRate` identical by `toBe`), `null` cast and `undefined` fall back to `FITNESS_CONFIG`; the
  full AC-F05-6 `RangeError` matrix (weeks `0/-1/1.5/2.5/-0.5/-0/NaN/±Infinity`, distance `200 001`/
  `1e9`, time `604 801`, script payloads, `null`/`undefined`/boolean casts) with endpoints **1 m** /
  **200 000 m** / **604 800 s** accepted; fresh objects, mutating a result does not leak, **8**-
  combination `NODE_ENV` × `TZ` byte-identity, source scan (no threshold literal, no rate-list array
  literal, only the three label ids as quoted literals) and purity scan over all 14 src files, **10 000**
  seeded property cases against an independent oracle with 0 failures; Phase 3 QA **36 files / 594
  tests** ×3 isolated (F05 **8 files / 100 tests**) + `node --test` **169/169** ×3 (**38** F05), zero
  `not ok`; `tests/f01` **77/77**, `tests/phase-02` / `tests/f02…f07` not re-measured and **not
  invalidated** (only `packages/fitness/src`, `tests/f01/workspace-contract.test.mjs` and
  `tests/phase-03/**` changed); `pnpm test` **55 files / 1398 tests** ×4 `NODE_ENV` (`packages/fitness`
  7 files / 259 tests), `pnpm typecheck` **8** `Done`, `pnpm lint` / `format:check` 0, build = pinned
  baseline. Records **DR-45** (A accept evidence; B the nine QA-owned pin adaptations confirmed in
  writing, no barrel-line regex edit needed, F06 card arithmetic **eight** names + **five** earlier
  suites; C assumptions 1-7 and gaps ruled, incl. the forward notes that Phase 4 keeps the four
  ascending prediction distances and that `equivalentTime`'s no-config signature is F02's contract; D
  notes N1-N3 ruled — N1 → **`B-03-06` extended** to the four `feasibility.ts` guard sites, N2 →
  **`B-03-03` updated** (F05 discharged it, no clamp added), N3 → `B-03-05` covers the `tests/f01`
  clean-copy timing; E **`B-03-09` authorized**). **F05 is uncommitted → `B-03-09`** (commit
  `phase-03: feasibility label and B-goal table [F05]`, explicit paths only, **AUTHORIZED**, then
  QA's fresh-clone re-check — one clone recommended to close `B-03-02`, `B-03-04`, `B-03-07`,
  `B-03-08` and `B-03-09`; the F04 commit landed at `7683733`). **F05 does not reopen.**
- **F04 is ACCEPT at rework loop 0** (`features/F04-baseline-vdot-gate.md`; QA verdict **PASS WITH
  NOTES**, 0 blocker / 0 major / 0 minor, **8/8 ACs PASS**, **20/20 mutation controls killed**).
  Delivered `packages/fitness/src/baseline.ts` (`RunResultLike`, `BaselineConfidence`, `BaselineVdot`,
  `selectBaselineVdot(results, now)` — inclusive 56-day window from `FITNESS_CONFIG.baselineWindowWeeks`,
  highest VDOT among in-window all-out results wins, tie chain VDOT → later date → earlier index,
  `stale` fallback to the most recent result **of any kind** with tie chain later date → higher VDOT →
  earlier index, `null` on an empty or all-future list, future-dated results ignored, unrounded VDOT,
  chosen result by reference — and `smoothVdot(oldVdot, measuredVdot, isRace)` — race replaces exactly,
  otherwise the configured 0.7/0.3 blend; module-private `keepHigherVdot` / `keepMoreRecent` /
  `assertPositiveFinite` / `dayNumberOf` / `isLeapYear` / `lengthOfMonth` / `daysBeforeYear` throwing
  `RangeError` naming the value, date validated **component by component** with pure integer
  civil-calendar day arithmetic and **no `Date` token** — DR-44 C), `src/baseline.test.ts` (69
  colocated tests), four barrel lines (two values + three types) and the DR-41 A additive names in
  `src/index.test.ts` (runtime surface now exactly `['FITNESS_CONFIG','equivalentTime',
  'selectBaselineVdot','smoothVdot','trainingPaces','vdotFromResult']`). `packages/fitness/src` =
  exactly **12** files; `package.json`/`tsconfig.json`/`pnpm-lock.yaml` unchanged. Evidence (QA-run):
  the Appendix A owner result → `stale` with `vdot === vdotFromResult(21097.5, 8542)` inside ±0.05 of
  **29.72** and `result` by identity; the inclusive window (`'2026-10-22'` in, `'2026-10-21'` out,
  both directions) plus `now` / `now + 1` / leap-day / year-boundary edges and 50 candidates;
  **10 000/10 000** seeded property cases against an independent oracle; future-dated results ignored
  (older valid candidate → `measured`, future-only → `null`, future corrupt numbers never read);
  63 date-validation tests (all seven AC vectors + 15 further invalid strings, `RangeError` naming the
  value for `now` **and** `result.date`, empty list still validates `now`, 48-check month sweep for
  leap 2024 and common 2026, century rule, `'2026-02-30'` rejected with the real `'2026-03-02'`
  accepted, `9999-12-31` accepted / `0000-12-31` rejected); `smoothVdot(30, 33, false)` = **30.9** and
  `(30, 33, true)` = **33** exactly, with the full `RangeError` matrix on both sides and both
  `isRace` values; deep-frozen immutability, `Object.is` determinism, **8**-combination `NODE_ENV` ×
  `TZ` identity, purity scan over all 12 src files; Phase 3 QA **28 files / 494 tests** ×3 isolated +
  `node --test` **131/131** ×3 (**34** F04), zero `not ok`; `tests/f01` **77/77**, `tests/f02` 38/38,
  `tests/f03…f07` **436/436** (`--test-concurrency=1`); `pnpm test` **54 files / 1344 tests** ×4
  `NODE_ENV`, `pnpm typecheck` **8** `Done`, build = pinned baseline. Records **DR-44** (A accept
  evidence; B seven QA-owned pin adaptations confirmed, card arithmetic corrected; C dev assumption
  rulings incl. the no-`Date` arithmetic confirmation; D notes N1-N3 ruled, `B-03-06` extended;
  E `B-03-08` authorized). **F04 is uncommitted → `B-03-08`** (commit `phase-03: baseline VDOT
  selection and smoothing [F04]`, explicit paths only, **AUTHORIZED**, then QA's fresh-clone re-check
  — recommended as one clone closing `B-03-02`, `B-03-04`, `B-03-07` and `B-03-08`). **F04 does not
  reopen.**
- **F03 is ACCEPT at rework loop 0** (`features/F03-training-paces-gate.md`; QA verdict **PASS WITH
  NOTES**, 0 blocker / 0 major / **1 minor `D-03-F03-1` → `B-03-06`**, **8/8 ACs PASS**, **10/10
  mutation controls killed**). Delivered `packages/fitness/src/paces.ts` (`TrainingPaces` +
  `trainingPaces` — the four fraction paces solved from §3.2's quadratic with the fractions read
  only from `FITNESS_CONFIG`, `1000 / v * 60` in one `paceFromVelocity` helper, half-up
  `Math.floor(x + 0.5)` in one `roundHalfUp`, `marathon = roundHalfUp(equivalentTime(vdot, 42_195)
  / 42.195)` reusing F02 and never bisecting again, module-private `assertVdot` / `assertWholePace`
  guards throwing `RangeError`), `src/paces.test.ts` (28 colocated tests), two barrel lines (value +
  `TrainingPaces` type) and the DR-41 A additive name in `src/index.test.ts` (`'trainingPaces'`;
  runtime surface now exactly `['FITNESS_CONFIG','equivalentTime','trainingPaces','vdotFromResult']`).
  `packages/fitness/src` = exactly **10** files; `package.json`/`tsconfig.json`/`pnpm-lock.yaml`
  unchanged. Evidence (QA-run): `trainingPaces(29.7)` = 526 / 443 / 415 / 387 / **356** / **337**
  (deviations 0/0/0/0/+1/+1 vs printed row 3, all inside **±2 s/km**); `trainingPaces(37.9)` =
  437 / 366 / 341 / 319 / 293 / 277 **exact**; the §3.3b composition at `vdotFromResult(21097.5,
  8542)` = 29.72 ±0.05; strict ordering on the `{15,20,29.7,37.9,50,70}` grid **and** 10 000 seeded
  VDOTs; monotonicity 40 vs 30 + 10 000 `vdot → vdot+0.25` pairs; the full AC-F03-6 `RangeError`
  matrix plus 10 non-number casts, script payloads and extreme finite VDOTs (`1e21`,
  `Number.MAX_VALUE`); `NODE_ENV` × `TZ` **8**-combination byte-identity; Phase 3 QA **22 files /
  365 tests** ×3 isolated + F03 `node --test` **31/31** ×3 (F01+F02 **66/66**), zero `not ok`;
  `tests/f01` **77/77**, `tests/f02` 38/38, `tests/f03…f07` **398/398** (`--test-concurrency=1`),
  `tests/phase-02` **264/264**; `pnpm test` **53 files / 1275 tests** ×4 `NODE_ENV`, `pnpm typecheck`
  **8** `Done`, build = pinned baseline. Records **DR-43**. **F03 is uncommitted → `B-03-07`**
  (commit `phase-03: training paces from VDOT [F03]`, explicit paths only, **AUTHORIZED**, then QA's
  fresh-clone re-check — recommended as one clone closing `B-03-02`, `B-03-04` and `B-03-07`).
  **F03 does not reopen.**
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

## Phase 03 completion (gate written, `awaiting_owner` — **DR-48**)

QA's full Phase 03 regression (`docs/reports/phase-03/phase-regression-report.md`, verdict **PASS**,
**0 defects**, clean clone at `bfc0c0daeecc5f2768ac2b4a09b855f024b5a38b`) matched every expected
number: clone `git status --porcelain` 0 lines before and after every command; `pnpm install
--frozen-lockfile` 0; `pnpm lint` 0; `pnpm typecheck` **8** `Done`; `pnpm test` **56 files / 1486
tests** ×4 `NODE_ENV` (`packages/fitness` **8 / 347**); `pnpm format:check` 0; `pnpm build` = pinned
baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7 entries
/ 347.71 KiB); `pnpm test:e2e` 0 (Phase 9 notice); `wrangler deploy --dry-run` 0 (**no deploy, no
secret command**); Phase 01 suites **513/513** (`tests/f01` **77/77** with the exact flat **16**-file
`src` set and 8 runtime names, f02 38, f03 76, f04 121, f05 89, f06 56, f07 56; `tests/f03…f07`
**398/398** sequential); Phase 02 `node --test` **264/264** ×3 with zero `not ok` and isolated
Phase 02 Vitest **47 files / 2371 tests** ×3 (+ production); Phase 03 `node --test` **71 suites /
207 tests** ×3 with zero `not ok`; isolated Phase 03 Vitest **44 files / 742 tests** ×3 (+
production); `pnpm exec vitest run packages/fitness/src` 8 / 347; **95 independent spec-derived
probe assertions / 0 failures** across four host timezones and four `NODE_ENV` values (owner example
`ambitious` at `neededRate` 0.27265; Appendix C rows exact or within tolerance — VDOT Δ 0.0048 /
0.0043, times Δ 0 s, paces 0/0/0/0/+1/+1 inside ±2 s/km, B-goal marathon column Δ 0 s).

Feature gates: **6/6 ACCEPT** (F01–F05 at rework loop 0, **F06 at rework loop 1**); **0 blocker / 0
major / 0 minor open**; rework loop **1** of 3 used; `D-03-F03-1` backlogged as `B-03-06`,
`D-03-F06-1` and `D-03-F06-2` closed. Regression notes **N-R-01 … N-R-10 ruled** in DR-48 C:
**N-R-01** (the missing `DR-46` / `DR-47` sections in `docs/reports/decisions.md`) is **FIXED at this
gate** — both records written from the F06 gate file and the `state.md` records, nothing else in
`decisions.md` changed; every other note is a non-blocking observation accepted as recorded. **Six
backlog items CLOSED** on the clone at `bfc0c0d`: `B-03-02` (F01 `59dbb3a`), `B-03-04` (F02
`377ecd8`), `B-03-07` (F03 `ee437ba`), `B-03-08` (F04 `7683733`), `B-03-09` (F05 `20631fb`),
`B-03-10` (F06 `bfc0c0d`) — one clone closed them together; **five non-blocking items stay open**
with later-card owners: `B-03-01` (Phase 4 README card), `B-03-03` (Phase 9 predicted-times screen),
`B-03-05` (sequential build-bearing suites — standing procedure), `B-03-06` (`Symbol`/`TypeError`
class, minor, backlogged not reworked), `B-03-11` (Phase 4 `generatePlan` starting-volume seeding /
non-degenerate constraints, no clamp).

Artifacts written at this gate: `docs/reports/phase-03/phase-report.md`,
`docs/reports/phase-03/phase-gate.md`, this file (`awaiting_owner`), `docs/reports/status.md`,
`docs/reports/backlog.md` (six closures), `docs/reports/decisions.md` (**DR-46**, **DR-47**,
**DR-48**), `docs/reports/owner-actions.md` (**OA-06** + the Phase 03 owner-review pack),
`memory-bank/activeContext.md`, `memory-bank/progress.md`. **Owner gate REQUIRED**; milestone tag
**not yet**; no `OWNER_APPROVED.md` (the owner writes it), nothing merged, nothing tagged. Stopped for
owner review (WORKFLOW §3-4). No escalation open.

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
  **77/77**. **F03 done (DR-43):** the set moved **8 → 10** (measured `tests/f01` **77/77**, same
  count — the red pins flipped green, no test added) and the three QA-owned barrel-line regexes
  gained **only** an optional `(?:type\s+)?` before the `{…}` re-export set (scoping, confirmed in
  writing, DR-43 C; the fourth, in the new `f03-package-contract.test.mjs`, was written type-aware).
  **F04 done (DR-44):** the set moved **10 → 12** and the runtime surface **4 → 6**
  (`selectBaselineVdot`, `smoothVdot`) across the seven QA-owned pins (`tests/f01/workspace-contract.test.mjs`
  + the three earlier `f0N-package-contract.test.mjs` exact sets incl. their `length` assertions +
  the three earlier barrel runtime-surface arrays), measured `tests/f01` **77/77** (same count — the
  red pins flip green, no test added) and **no barrel-line regex edit was needed** (DR-43 C held).
  **F05 done (DR-45):** the set moved **12 → 14** and the runtime surface **6 → 7** (`feasibility`)
  across the **nine** QA-owned pins — `tests/f01/workspace-contract.test.mjs` (file 56/57 → 57/57),
  the four earlier `f0N-package-contract.test.mjs` exact sets (the f04 suite's `F04_SRC_FILES` incl.
  `length === 14` **and** its `RUNTIME_SURFACE` 6 → 7; 68/73 → 73/73) and the four earlier barrel
  runtime-surface arrays (22/26 → 26/26) — measured `tests/f01` **77/77** (same count — the red pins
  flip green, no test added) and **no barrel-line regex edit was needed** (DR-43 C held a second
  time; DR-44 B's predicted F04 pins were exactly the reds).
  **F06 done (DR-47), last feature:** the set moved **14 → 16** and the runtime surface **7 → 8**
  (`volumeReadiness`) across **five** earlier suites — the F05 suite's `F05_SRC_FILES` (incl. its
  `length` assertion) and `f05-barrel.acceptance.test.ts` joined the set (F06 card amended at the
  F05 gate: **eight** names, **five** suites). Measured `tests/f01` **77/77**, nothing
  deleted/skipped/loosened, **no barrel-line regex edit needed** (DR-43 C held a third time); the
  rework moved nothing (no new module, no new export). After F06 the `src` set is **16** files, the
  runtime surface **8** names and the six `tests/phase-03/f01…f06/**` suites become the
  point-in-time suites the Phase 4 cards must name.
- **Point-in-time pins (standing, DR-42 D; five QA-owned suites at F06):** every feature from F03 on
  invalidates the exact `src`-set pin in **each** earlier `tests/phase-03/fNN-…` contract suite
  (`F0N_SRC_FILES`, incl. its `length` assertion) **and** the exact runtime-surface array in each
  earlier barrel suite (`f01-barrel.acceptance.test.ts:21`, `f02-barrel.acceptance.test.ts:20`, …).
  The F03–F06 cards name all of them (amended at the F02 gate; F06's set stated as **five** suites at
  the F05 gate, DR-45 B), additive extension only, always exact `deepStrictEqual`/`toEqual` sets.
  Measured growth: `src` **8 → 10 → 12 → 14 → 16**; runtime surface
  **3 → 4** (`trainingPaces`) **→ 6** (`selectBaselineVdot`, `smoothVdot`) **→ 7** (`feasibility`)
  **→ 8** (`volumeReadiness`). **F05 measured 14 / 7 across nine QA-owned files** (DR-45 B).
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

- **DR-47** — F06 gate **round 2 = ACCEPT at rework loop 1** (`features/F06-volume-readiness-gate.md`;
  QA **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **`D-03-F06-1` CLOSED**, **8/8 ACs
  PASS**). **(A)** Rework 1 landed exactly R-01's scope in `packages/fitness/src/volume.ts`
  (249 → 283 lines): guard (a) `1 + maxWeeklyIncreasePct / PERCENT_SCALE === 1` in `weeksForVolume`
  (tolerance-free — **no `1e-14` literal**), guard (b) `!Number.isFinite(peakWeeklyKm /
  avgWeeklyKm4w)`, guard (c) `!Number.isFinite((peakLongRunKm - longestRecentRunKm) /
  longRunStepKm)`, and the final finite-result invariant on both week counts — all `RangeError`
  naming the argument and the received value; **no export, no new file, no signature or config
  change** (`src` still **16** files, runtime surface still **8** names), no `Math.log1p`/formula
  rewrite, no clamp/saturation/ceiling (`grep 1e-14|log1p|1.1|1e-15|1e-13|MAX_VALUE|MAX_SAFE` → no
  matches), the two conditional guards still accept `0`/negative/`Number.MIN_VALUE`/`1e-15` while
  the target is flat, nothing in `tests/**` touched by the developer, no manifest/lockfile/root-config
  change. **(B)** Closure evidence accepted: the two-sided repro (the three R-01 calls returned
  `Infinity` against the pre-rework mirror, throw `RangeError` naming argument + value against the
  delivered code; QA's new pin file 8 failed / 9 passed on the mirror → **17/17** delivered), the
  finiteness-not-magnitude boundaries (`1e-13` succeeds; `avgWeeklyKm4w` `1e-9` → `peakWeeklyKm` `1e9`
  @10 % → **435** weeks; `longRunStepKm` `1e-9` → **18e9** weeks; `1e300 / 1e-8` finite succeeds,
  `1e300 / 1e-9` throws), the **175**-call valid-grid sweep and the **10 000**-case seeded
  extreme-magnitude sweep (**0** non-finite fields, guard counters 2 801 / 1 797 / 819, **0**
  unexpected throws), the round-1 10 000-case oracle unchanged (pools bounded, counters not
  weakened, unexpected throw is a recorded failure), every previously accepted F06 value re-measured
  **unchanged**, root gates **as measured** (`pnpm test` **56 files / 1486 tests** ×4 `NODE_ENV`,
  `packages/fitness` **8 / 347**, `pnpm typecheck` **8** `Done`, `pnpm lint`/`format:check` 0,
  build = pinned baseline, `tests/f01` **77/77**, `tests/f02` 38/38, `tests/f03…f07` **398/398**
  sequential, `tests/phase-02` 2371 Vitest + **264/264** `node --test`, Phase 3 QA Vitest **44 files
  / 742 tests** ×3 isolated, `node --test` **71 suites / 207 tests** ×3 with **zero `not ok`**).
  **(C)** Mutation controls: a **targeted 7-control set** for the rework hunks — **6 killed** (guards
  (a)/(b)/(c) removed; the forbidden `1e-14` tolerance form; a magnitude ceiling instead of
  finiteness) and **1 equivalent survivor** (M05, the final invariant removed — unreachable by
  analysis, 0 invariant throws in 10 000 extreme cases); **no overall F06 mutation score is
  claimed** (the round-1 28-mutant harness has no complete run). **(D)** Notes ruled: N7 (bounded
  property generator, no counter weakened; degenerate class covered by the new extreme sweep whose
  oracle expects the `RangeError`) accepted; N8 (the final invariant is defensive / M05 equivalent)
  accepted as the contract, not a coverage hole; N9 (QA's new `f06-nonfinite-guard.acceptance.test.ts`,
  17 tests; F06 **8 files / 148** Vitest + **38** `node --test`) accepted and added to the commit
  paths; N10 (targeted set only) accepted and recorded; N11 (F06 uncommitted at round 2, HEAD
  `20631fb`) confirmed; N12 (`B-03-11` forward note re-confirmed) accepted, stays open
  non-blocking. **(E)** **`B-03-10` AUTHORIZED** — orchestrator commits F06
  (`phase-03: volume readiness [F06]`, **explicit paths only, never `git add -A`**), then QA's
  fresh-clone re-check (§"F06 fresh-clone re-check", which also closes `B-03-02`, `B-03-04`,
  `B-03-07`, `B-03-08` and `B-03-09`), then the Phase 03 completion (QA full regression +
  `phase-report.md` + `phase-gate.md` + `awaiting_owner`). **All six Phase 03 features are ACCEPT;
  no owner approval implied; no milestone tag.** **F06 does not reopen; F01–F05 do not reopen.**
- **DR-46** — F06 gate **SEND BACK at rework loop 1** (`features/F06-volume-readiness-gate.md`; QA
  **PASS WITH NOTES**, 0 blocker / 0 major / **1 minor open `D-03-F06-1`**). **(A)** SEND BACK, not
  ACCEPT-with-backlog: the defect is a **breach of the stated invariant**, not a note on an edge —
  REQ-F06-8 "No `NaN`, no `Infinity`, no negative week count", AC-F06-6 "no `NaN`/`Infinity`/negative
  week count in a successful result", `volume.ts:110`. Three guard-valid input classes return
  **successfully** with `Infinity`: (a) `maxWeeklyIncreasePct` in `(0, ≈1.11e-14]` → `1 + pct/100
  === 1` → `Math.log(1) === 0`; (b) `avgWeeklyKm4w: Number.MIN_VALUE` → `peakWeeklyKm /
  avgWeeklyKm4w` overflows; (c) `longRunStepKm: Number.MIN_VALUE` → `remainingKm / longRunStepKm`
  overflows. Unlike the backlogged `B-03-06` class the inputs are inside the accepted domain and the
  failure is **open** (returns `Infinity` instead of throwing); accepting would downgrade an AC to a
  note (rule 2), and Phase 4 `generatePlan` consumes `missingWeeks` directly. **(B)** Ruling: fail
  closed with **`RangeError`** — the three guards above plus the finite-result invariant; **not** a
  clamp/saturation (F05 `B-03-03` "no clamp" precedent; the card's own `avgWeeklyKm4w: 0` →
  `RangeError` ruling), **not** a `Math.log1p`/formula rewrite (REQ-F06-3 states the formula
  literally; developer must stop and report if they prefer it), condition expressed tolerance-free
  (`1 + pct/PERCENT_SCALE === 1`), **no `1e-14` literal** (REQ-F06-9 / QA threshold scan), no new
  upper bounds, the two conditional guards unchanged, finite-but-huge answers still accepted (QA's
  `1e-9 → 1e9` → 435 / 1e9 pair is the bite proof that the boundary is finiteness, not magnitude).
  **(C)** Allowed Files (developer): `volume.ts`, `volume.test.ts`, the dev report's "## Rework 1"
  section only; **not** `index.ts`/`index.test.ts` (no export change — `src` stays **16** files,
  runtime surface stays **8** names), nothing in `tests/**`, no manifest/lockfile/root-config change.
  **(D)** Closure conditions: the three two-sided repro pins (fail before / throw after), the
  finite-invariant sweep over the grid + the 10 000 seeded cases, every previously accepted F06
  evidence re-measured unchanged, `D-03-F06-1` **CLOSED**, root gates reported **as measured**
  (`pnpm test` ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `tests/f01` **77/77**, Phase 3 QA
  Vitest isolated + `node --test` with **zero `not ok`**), verdict PASS/PASS WITH NOTES with no
  blocker/major. **(E)** Accepted in this pass, no action: `D-03-F06-2` (QA closed the
  `peakWeeklyKm: 0` / `peakLongRunKm: 0` assertion gap with discriminating tests + negative control,
  no production change, **CLOSED**), the **seven QA-owned pin adaptations** (`tests/f01` exact `src`
  set **14 → 16**; the five `f0N-package-contract.test.mjs` suites at **16** with their `length`
  assertions; the five barrel arrays **7 → 8** names — additive, exact, nothing lowered), the
  dev-owned `index.test.ts` additive name (eight names, exact), the QA note N2 comment-only
  docblock correction. **(F)** Mutation controls **not run** (tool permission denial) — accepted as
  an honest limitation; no mutation score may be claimed for F06. **(G)** Notes ruled: N1/N2/N3/N4
  accepted; **N5** `avgWeeklyKm4w: 0` → `RangeError` confirmed, how Phase 4 seeds a brand-new
  runner's starting volume is a Phase 4 card decision → **`B-03-11`** (with the forward note that the
  planner must resolve non-degenerate `maxWeeklyIncreasePct`/`longRunStepKm`/`avgWeeklyKm4w`/
  `peakWeeklyKm` because the model now fails closed rather than returning an infinite horizon);
  **N6** the share flag reported-never-applied confirmed as the contract. **(H)** **`B-03-10`** opened
  (F06 uncommitted; **commit NOT authorized while the gate is SEND BACK** — the commit + fresh-clone
  re-check are authorized only at an ACCEPT gate, and that clone should also close `B-03-02`,
  `B-03-04`, `B-03-07`, `B-03-08`, `B-03-09`). **F06 is not accepted; F01–F05 do not reopen.** No
  owner approval implied.
- **DR-45** — F05 gate **ACCEPT at rework loop 0** (QA **PASS WITH NOTES**, **0 blocker / 0 major /
  0 minor**, **8/8 ACs PASS**, **20/20 mutants killed**, scratch mirror only). **(A)** Accepted on the
  QA evidence in §"F05 is ACCEPT" above (the owner scenario → `ambitious` at `neededRate` 0.272651
  inside 0.002, Appendix C row 8 marathon column Δ 0 s, the four label boundaries with the
  **unrounded** comparison proven by 0.1500000012 → `ambitious`, negative and zero gain →
  `realistic`, three config overrides leaving the arithmetic untouched, the full AC-F05-6
  `RangeError` matrix with 1 m / 200 000 m / 604 800 s accepted, 8-combination `NODE_ENV` × `TZ`
  identity, purity scan over 14 files, 10 000 oracle cases, `src` exactly 14, seven-name barrel, root
  gates green). **(B)** The **nine QA-owned pin adaptations confirmed in writing** (DR-10 / DR-42 D /
  DR-43 C / DR-44 B — additive, exact sets, red-before measured): `tests/f01/workspace-contract.test.mjs`
  `src` **12 → 14** (56/57 → 57/57), `F01_`/`F02_`/`F03_`/`F04_SRC_FILES` **12 → 14** (the latter three
  incl. `length === 14`), the f04 suite's `RUNTIME_SURFACE` **6 → 7**, the four earlier barrel arrays
  **6 → 7** (`feasibility`), 68/73 → 73/73 and 22/26 → 26/26, measured `tests/f01` **77/77**, and **no
  barrel-line regex edit was needed** (DR-43 C held). The dev-owned `index.test.ts` carries exactly
  the one additive name (DR-41 A). **F06 card amended:** "seven names at F06" → **eight** and the
  earlier-suite set stated as **five** (the F05 suite's two pins join it). No card arithmetic
  correction was needed for F05 itself. **(C)** Assumptions 1-7 confirmed (module-private
  `resolveConfig` without widening the signature; zero/negative rate short-circuited to `'realistic'`
  per the literal REQ-F05-3 sentence; thresholds/rates/distances only from the config with
  `200_000`/`604_800` as the named DR-18 bounds; `predictionDistancesM` read **by position** —
  forward note for Phase 4; `equivalentTime` called without a config argument because that is F02's
  contract; message naming; no extra export); Known Gaps 1-2 correct, 3 → `B-03-09`, 4 covered by
  QA's `tsc` probes, 5 out of scope; QA's over-strict `<script>`-in-message assertion self-corrected
  and M13 re-applied to code (comment-stripping rule working). **(D)** Notes ruled: **N1** verbatim
  value echo in `RangeError` messages **confirmed as the contract** → **`B-03-06` EXTENDED** to the
  four `feasibility.ts` guard sites; **N2** unphysical guard-valid inputs fail closed through
  `equivalentTime` **confirmed, no clamp** → **`B-03-03` updated** (F05 discharged its expectation);
  **N3** `tests/f01` clean-copy timing accepted → covered by the DR-42 C sequential rule (`B-03-05`);
  the red-first note accepted. **(E)** **`B-03-09` AUTHORIZED** (commit `phase-03: feasibility label
  and B-goal table [F05]`, explicit paths only, never `git add -A`,
  `package.json`/`tsconfig.json`/`pnpm-lock.yaml` out) + QA fresh-clone re-check (§"F05 fresh-clone
  re-check" below); the F03 commit recorded as landed at `ee437ba` and the F04 commit at `7683733`.
  `tests/phase-02` guards **not re-measured and not invalidated** by F05 — re-measured at the Phase 03
  regression. **F05 does not reopen; F04, F03, F02 and F01 do not reopen.** No owner approval implied.
- **DR-44** — F04 gate **ACCEPT at rework loop 0** (QA **PASS WITH NOTES**, **0 blocker / 0 major /
  0 minor**, **8/8 ACs PASS**, **20/20 mutants killed**, scratch mirror only). **(A)** Accepted on the
  QA evidence in §"F04 is ACCEPT" above (owner result → `stale` at 29.72 ±0.05 with `result` by
  identity, inclusive 56/57-day window edges, the composite selection fixture with anti-vacuity
  checks, 10 000/10 000 seeded property cases vs an independent oracle, future-dated results ignored
  in both directions, 63 date tests with **no rollover** and the century rule, `smoothVdot(30, 33,
  false)` = 30.9 / `(30, 33, true)` = 33, deep-frozen immutability, 8-combination `NODE_ENV` × `TZ`
  identity, purity scan over 12 files, `src` exactly 12, root gates green). **(B)** The **seven
  QA-owned pin adaptations confirmed in writing** (DR-10 / DR-42 D / DR-43 C — all additive, exact
  sets, red-before measured in a scratch mirror): `tests/f01/workspace-contract.test.mjs` `src`
  **10 → 12**; `F01_`/`F02_`/`F03_SRC_FILES` **10 → 12** (the latter two incl. `length === 12`); the
  three earlier barrel runtime-surface arrays **4 → 6** (`selectBaselineVdot`, `smoothVdot`);
  measured `tests/f01` **77/77**, 3 package-contract suites 52/52, 3 barrel suites 19/19, and **no
  barrel-line regex edit was needed** (DR-43 C held). The dev-owned `index.test.ts` pin carries
  exactly the two additive names (DR-41 A). **Card arithmetic corrected:** the F04 card's "five
  names at F04" → **six** and the F05 card's "six names at F05" → **seven** (no scope or criterion
  change; the F05 card also now names the F04 suite's two pins among the four earlier suites).
  **(C)** Dev assumption/gap rulings: day arithmetic is **pure integer civil-calendar math with no
  `Date` token** rather than the `Date.UTC` the card §Risks suggested — confirmed, because `Date.UTC`
  remaps years `0…99` to `1900…1999` and would contradict REQ-F04-3's `1…9999` range; the §Risks
  line is mechanism guidance, not a requirement; **forward rule: no later QA scan may require a
  `Date.UTC` literal in `packages/fitness`**; assumptions 2-8 confirmed (fail-closed measurement, `now`
  validated before the empty-list short-circuit, message naming, literal `isRace` replacement,
  integer day-number window start, no threshold literal, typed `isRace` boundary); Known Gap 3 (a
  doc comment containing `": any"` tripping the `explicit any` pattern — reworded, scans green)
  accepted as informational. **(D)** Notes ruled: **N1** `Symbol` casts throwing `TypeError` instead
  of `RangeError` is the `B-03-06` class — **not a defect, not a rework** (typed signatures, fail
  closed, outside AC-F04-5/6 as written) → **`B-03-06` EXTENDED** to the two `baseline.ts` guard
  sites (four sites, one class-wide decision, QA source scan intact); **N2** a future-dated result's
  `date` is validated before its numbers are ignored — **confirmed as the contract** (literal
  REQ-F04-2 item 6 + REQ-F04-3, fail closed), no card change; **N3** F04 uncommitted → `B-03-08`;
  the **red-first note accepted** (implementation pre-existed QA; bite proven by 20/20 mutants plus
  the red-before pin measurement). **(E)** **`B-03-08` AUTHORIZED** (commit `phase-03: baseline VDOT
  selection and smoothing [F04]`, explicit paths only, never `git add -A`,
  `package.json`/`tsconfig.json`/`pnpm-lock.yaml` out) + QA fresh-clone re-check (§"F04 fresh-clone
  re-check" below); `B-03-07`'s F03 commit recorded as **landed at `ee437ba`**. `tests/phase-02`
  guards **not re-measured and not invalidated** (only `packages/fitness/src` changed) — re-measured
  at the Phase 03 regression. **F04 does not reopen; F03, F02 and F01 do not reopen.**
- **DR-43** — F03 gate **ACCEPT at rework loop 0** (QA **PASS WITH NOTES**, **0 blocker / 0 major /
  1 minor `D-03-F03-1`**, **8/8 ACs PASS**, **10/10 mutants killed**). **(A)** Accepted on the QA
  evidence in §"F03 is ACCEPT" above (Appendix C row 6 exact, row 3 within ±2 s/km with +1 on
  interval/repetition, the §3.3b composition, strict ordering + monotonicity on 10 000 seeded VDOTs,
  the full `RangeError` matrix, 8-combination `NODE_ENV` × `TZ` identity, `src` exactly 10 files,
  root gates green). **(B)** `D-03-F03-1` (`trainingPaces(Symbol())` → `TypeError`) **BACKLOGGED as
  `B-03-06`, not reworked**: outside REQ-F03-5 / AC-F03-6 as written, unreachable through the typed
  `(vdot: number)` signature (no untyped entry point in `packages/fitness`, DR-37), fail-closed, a
  `paces.ts`-only fix would patch the wrong scope (the same interpolation-before-type-check hazard
  is latent in `vdot.ts` and `equivalent-time.ts`), and no QA suite was red. Owner: the Phase 3
  phase-regression card / a later hardening card; recommended form a `typeof vdot !== 'number'`
  early guard naming `typeof value` with the QA source scan intact. **(C)** The five QA-owned guard
  adaptations **confirmed in writing** (DR-10 / DR-42 D, additive, every pin still exact): exact
  `src` set **8 → 10** in `tests/f01/workspace-contract.test.mjs`, `F01_SRC_FILES` **8 → 10**,
  `f01-barrel.acceptance.test.ts:21` gains `trainingPaces` (four names), `F02_SRC_FILES` **8 → 10**
  incl. `length === 10`, `f02-barrel.acceptance.test.ts:20` gains `trainingPaces`; measured
  `tests/f01` **77/77** with zero `not ok`. The **barrel-line regex extension**
  (`(?:type\s+)?` before the `{…}` set in three QA files) is **scoping, not weakening** — the card's
  Interface Contract mandates the `export type` line; relative-only specifiers, `PACKAGE_NAME` and
  identity pins unchanged. Forward: all four QA barrel-line regexes are type-aware, so F04 needs no
  regex edit. **(D)** QA-test corrections `D-03-F03-2` … `D-03-F03-5` accepted as informational (ICU
  `TZ` alias with anti-vacuity preserved; the source-scan template allowance scoped to
  `throw new RangeError(...)` with a negative control; the vectors negative control; 7 files
  Prettier-formatted) — no tolerance or delivered assertion lowered. **(E)** Notes N1-N6 ruled
  (N1 tiny-VDOT plateau accepted, no minimum-VDOT guard invented; N2 extreme finite VDOTs throw
  rather than clamp, confirmed; N3 marathon-pace bracket propagation correct → `B-03-03`; N4
  `MARATHON_DISTANCE_M` as a named constant confirmed; N5 the concurrent Phase 02 property-suite
  timeouts are covered by the isolated-runner rule → `B-02-22` stays open; N6 10/10 mutants, scratch
  mirror only). **(F)** **`B-03-07` AUTHORIZED** (F03 commit `phase-03: training paces from VDOT
  [F03]`, explicit paths only, never `git add -A`, `package.json`/`tsconfig.json`/`pnpm-lock.yaml`
  out) + QA fresh-clone re-check (§"F03 fresh-clone re-check" below); **`B-03-06`** opened
  non-blocking. **F03 does not reopen; F02 and F01 do not reopen.**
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

*(Per-feature gate-time record. The six "Uncommitted → `B-03-0N`" notes in the Notes column were
the gate-time state; **all six items are CLOSED** — commits `59dbb3a … bfc0c0d`, fresh-clone re-check
discharged by the regression clone at `bfc0c0d` (DR-48 D). See §"Phase 03 completion" above.)*

| Id | Feature | Gate | Rework loop | Notes |
|---|---|---|---|---|
| F01 | Package skeleton, `FITNESS_CONFIG`, `vdotFromResult`; `packages/fitness` placeholder retirement | **ACCEPT** | 0 | gate `features/F01-package-skeleton-and-vdot-gate.md`; QA **PASS WITH NOTES**, 0/0/0, 9/9 ACs, 19/19 mutants, Phase 3 QA **99** Vitest + **39** `node --test`, `tests/f01` **77/77**, `pnpm test` **51 files / 1190 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, build = pinned baseline, `packages/fitness/src` = exactly **6** files. **Committed at `59dbb3a`; fresh-clone re-check outstanding → `B-03-02`** |
| F02 | `equivalentTime` (bisection, 200 iterations) | **ACCEPT** | 0 | gate `features/F02-equivalent-time-gate.md`; QA **PASS WITH NOTES**, 0/0/0, **8/8 ACs PASS**, **21 mutants / 20 killed / 1 equivalent (M09)**, Appendix C rows 2 + 5 exact (Δ 0 s), 36-cell grid 0 nearest-second violations (worst 0.07266 @1 km band 0.10, 0.04311 @5 km band **0.05**), Phase 3 QA **15 files / 277 tests** ×3 isolated + **66/66** node ×3 (zero `not ok`), `tests/f01` **77/77** (red before → green after), `tests/f03…f07` 398/398 sequential, `tests/phase-02` 264/264, `pnpm test` **52 files / 1247 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, build = pinned baseline, `packages/fitness/src` = exactly **8** files. Card amended at the F01 gate and at DR-41 (discharged). **Uncommitted → `B-03-04`** |
| F03 | `trainingPaces` (six paces, s/km) | **ACCEPT** | 0 | gate `features/F03-training-paces-gate.md`; QA **PASS WITH NOTES**, 0 blocker / 0 major / **1 minor `D-03-F03-1` → `B-03-06`**, **8/8 ACs PASS**, **10/10 mutants killed**; `trainingPaces(29.7)` = 526 / 443 / 415 / 387 / 356 / 337 (±2 s/km, worst +1), `trainingPaces(37.9)` exact (437 / 366 / 341 / 319 / 293 / 277), §3.3b composition at 29.72 ±0.05, strict ordering on the grid + 10 000 seeded VDOTs, monotonicity, full `RangeError` matrix, 8-combination `NODE_ENV` × `TZ` identity; Phase 3 QA **22 files / 365 tests** ×3 isolated + F03 `node --test` **31/31** ×3, zero `not ok`; `tests/f01` **77/77**, `tests/f03…f07` 398/398 sequential, `tests/phase-02` 264/264; `pnpm test` **53 files / 1275 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, build = pinned baseline; `packages/fitness/src` = exactly **10** files. Records **DR-43**. **Uncommitted → `B-03-07`** (commit AUTHORIZED) |
| F04 | `selectBaselineVdot` + `smoothVdot` | **ACCEPT** | 0 | gate `features/F04-baseline-vdot-gate.md`; QA **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor, **8/8 ACs PASS**, **20/20 mutants killed**; owner result → `stale` at 29.72 ±0.05 (`vdot === vdotFromResult(21097.5, 8542)`), inclusive 56-day window (10-22 in / 10-21 out), 10 000/10 000 property cases vs an independent oracle, 63 date tests with no rollover, `smoothVdot(30, 33, false)` = 30.9 and `(30, 33, true)` = 33, deep-frozen immutability, 8-combination `NODE_ENV` × `TZ` identity; Phase 3 QA **28 files / 494 tests** ×3 isolated + `node --test` **131/131** ×3 (F04 **34/34**), zero `not ok`; `tests/f01` **77/77**, `tests/f03…f07` 436/436 sequential; `pnpm test` **54 files / 1344 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, build = pinned baseline; `packages/fitness/src` = exactly **12** files. Records **DR-44**. **Uncommitted → `B-03-08`** (commit AUTHORIZED) |
| F05 | `feasibility` (+ B-goal table) | **ACCEPT** | 0 | gate `features/F05-feasibility-gate.md`; QA **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor, **8/8 ACs PASS**, **20/20 mutants killed**; owner scenario → `ambitious` (`goalVdot` 37.904316 ±0.05 of 37.90, `neededGain` 8.179544 ±0.1 of 8.18, `neededRate` 0.272651 ±0.002 of 0.2727, five rows `[0.1,0.15,0.2,0.25,0.3]`), Appendix C row 8 marathon column **16 223 / 15 647 / 15 113 / 14 615 / 14 149** (Δ 0 s) and `vdotAfterWeeks` 32.7248 … 38.7248 (±0.05), four label boundaries on both sides (unrounded comparison proven), negative/zero gain → `realistic`, three config overrides, full AC-F05-6 `RangeError` matrix, 8-combination `NODE_ENV` × `TZ` identity, purity scan over 14 src files, 10 000 oracle cases; Phase 3 QA **36 files / 594 tests** ×3 isolated (F05 **8 / 100**) + `node --test` **169/169** ×3 (**38** F05), zero `not ok`; `tests/f01` **77/77**; `pnpm test` **55 files / 1398 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, build = pinned baseline; `packages/fitness/src` = exactly **14** files, runtime surface seven names. Records **DR-45**. **Uncommitted → `B-03-09`** (commit AUTHORIZED) |
| F06 | `volumeReadiness` (+10 % rule, long-run ramp, share flag) | **ACCEPT** | **1** | gate `features/F06-volume-readiness-gate.md` (round 2 ACCEPT, **DR-47**); QA **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **8/8 ACs PASS**, **`D-03-F06-1` CLOSED** (two-sided repro: three calls returned `Infinity` against the pre-rework mirror, throw `RangeError` naming argument + value after; QA pin file 8 fail → 17/17), `D-03-F06-2` closed in round 1; rework 1 in scope (no export/signature/file-set change, no `1e-14` literal, no `log1p`, no clamp; `src` **16**, runtime surface **8** names); finiteness-not-magnitude boundaries (`1e-13` ok, `1e-9 → 1e9` → **435**, `1e-9` step → **18e9**, `1e308` ratio ok / `1e309` throws), **175**-call grid + **10 000**-case extreme sweep with 0 non-finite fields, the 10 000-case oracle unchanged; targeted mutation set **7 controls: 6 killed / 1 equivalent (M05)** — **no overall F06 mutation score claimed**; F06 QA **8 files / 148 tests** ×3 isolated, Phase 3 QA **44 / 742** ×3 isolated + `node --test` **71 suites / 207 tests** ×3 (**38** F06, zero `not ok`), `tests/f01` **77/77**, `tests/f02` 38/38, `tests/f03…f07` **398/398** sequential, `tests/phase-02` 2371 Vitest + **264/264** `node --test`, `pnpm test` **56 files / 1486 tests** ×4 `NODE_ENV` (`packages/fitness` **8 / 347**), `pnpm typecheck` **8** `Done`, `pnpm lint`/`format:check` 0, build = pinned baseline; `packages/fitness/src` = exactly **16** files, runtime surface **8** names. **Uncommitted → `B-03-10` (commit AUTHORIZED at this gate)**; forward note **`B-03-11`** |

## F06 fresh-clone re-check (QA, after the orchestrator commit — `B-03-10`, **AUTHORIZED at the round-2 ACCEPT gate**; one clone also closes `B-03-02`, `B-03-04`, `B-03-07`, `B-03-08` and `B-03-09`)

F06 evidence is **working-tree evidence** at HEAD `20631fb` (the **F05 commit**; QA "Clean clone: no";
`packages/fitness/src/volume.ts` (283 lines), `volume.test.ts` and
`tests/phase-03/f06-volume-readiness/**` are uncommitted). After the commit
`phase-03: volume readiness [F06]` (**explicit paths only, never `git add -A`** —
`apps/web/.vite/`, `.openidea/` and the pre-existing `.commandcode/taste/taste.md` modification stay
out), QA re-runs from a fresh `git clone` at that HEAD and expects:

- clone `git status --porcelain` empty before and after; `pnpm install --frozen-lockfile` 0 (no
  dependency change — DR-37); `pnpm lint` 0; `pnpm format:check` 0;
- `pnpm typecheck` 0 with **8** `Done`;
- `pnpm test` **56 files / 1486 tests** with `NODE_ENV` unset, `development`, `test` and
  `production`; `packages/fitness` **8 files / 347 tests** (`src/volume.test.ts` **88**);
- `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip
  108.18 kB, precache 7 entries / 347.71 KiB); `pnpm test:e2e` 0 with the Phase 9 notice;
- `tests/f01` **77/77** (exact flat **16**-file `src` set; the barrel-line regex is type-aware),
  `tests/f02` 38/38, `tests/f03…f07` **398/398** run **sequentially** (`--test-concurrency=1` —
  DR-42 C note N4; Phase 01 total **513/513**), all with zero `not ok`;
- `tests/phase-02` **264/264 with zero `not ok`** (not re-measured in F06 and **not invalidated** —
  only `packages/fitness/src`, `tests/f01/workspace-contract.test.mjs` and `tests/phase-03/**`
  changed);
- Phase 3 QA Vitest **44 files / 742 tests** (isolated, ×3; **148** F06 incl. the new
  `f06-nonfinite-guard.acceptance.test.ts` 17) and Phase 3 QA `node --test` **71 suites / 207 tests**
  ×3 (**38** F06) with zero `not ok`; runtime surface exactly **8** names.

Commit paths (explicit only): `packages/fitness/src/volume.ts`, `packages/fitness/src/volume.test.ts`,
`packages/fitness/src/index.ts`, `packages/fitness/src/index.test.ts`,
`tests/f01/workspace-contract.test.mjs`, the five earlier
`tests/phase-03/f01…f05` `f0N-package-contract.test.mjs` + barrel acceptance suites,
`tests/phase-03/f06-volume-readiness/**`, the F06 reports (card, dev report incl. "## Rework 1", test
report incl. the round-2 addendum, gate) and the PM doc updates. `packages/fitness/package.json`,
`packages/fitness/tsconfig.json` and `pnpm-lock.yaml` are **unchanged and must stay out**. **One
clone after this commit discharges `B-03-02` (F01, `59dbb3a`), `B-03-04` (F02), `B-03-07` (F03,
`ee437ba`), `B-03-08` (F04, `7683733`), `B-03-09` (F05) and `B-03-10` (F06)**; the earlier-only
expected numbers remain recorded in the five sections below.

## F06 rework 1 — terms and expected evidence (`D-03-F06-1`, **DR-46**; rework loop 1 of 3) — **DISCHARGED by the round-2 ACCEPT gate (DR-47)**: the four guards landed in `volume.ts` (283 lines), QA round 2 closed `D-03-F06-1` two-sided, `src` stayed **16** / runtime surface **8** names. Historical record:

The gate file **is** the rework instruction: `features/F06-volume-readiness-gate.md` §2 (R-01), §3
(Allowed Files), §4 (closure conditions). Summary:

- **Required outcome: fail closed with `RangeError`** (not a clamp, not a saturation) on the three
  non-finite classes — (a) `maxWeeklyIncreasePct` whose compounded factor collapses to 1
  (`1 + pct/PERCENT_SCALE === 1`, tolerance-free, **no `1e-14` literal**); (b) non-finite
  `peakWeeklyKm / avgWeeklyKm4w` (near-zero divisor); (c) non-finite `(peakLongRunKm -
  longestRecentRunKm) / longRunStepKm` (near-zero `longRunStepKm`) — plus the invariant that no
  non-finite number appears in any of the eleven result fields on a successful call.
- **Allowed Files (developer):** `packages/fitness/src/volume.ts`, `packages/fitness/src/volume.test.ts`
  and a "## Rework 1" section in `docs/reports/phase-03/features/F06-volume-readiness-dev-report.md`.
  **Not** allowed: `src/index.ts`, `src/index.test.ts` (no export changes), every other
  `packages/fitness/src/*`, all of `tests/**`, manifests/lockfile/root configs.
- **Not authorized:** `Math.log1p`/formula rewrite (REQ-F06-3 states the formula literally — stop and
  report instead), any clamp/saturation/`Number.MAX_VALUE` ceiling, any new upper bound on
  `weeksAvailable`/`peakWeeklyKm`/`avgWeeklyKm4w`, any change to the two conditional guards (still
  accept `0`/negative while the target is flat), the share rounding/strict `>`/flag semantics, the
  eleven-field key order, or the "+10 % never relaxed" behaviour.
- **Bite proof required:** the accepted/≠rejected boundary is **finiteness, not magnitude** — QA's
  oversized pair (`avgWeeklyKm4w` `1e-9` → `peakWeeklyKm` `1e9`, 10 %) must still return **435 /
  1e9** weeks, and `maxWeeklyIncreasePct` `1e-13` (factor > 1) must still succeed; the three repros
  (`1e-15`, `avgWeeklyKm4w: Number.MIN_VALUE`, `longRunStepKm: Number.MIN_VALUE`, everything else at
  §4.1 / Appendix A) must each throw `RangeError` naming the argument and the value.
- **Unchanged evidence to re-measure:** owner-scenario `toEqual`, 8/18-week cases, boundaries, the
  AC-F06-4 table, share edges, the 72-row invalid-input matrix, determinism + 8-combination
  `NODE_ENV` × `TZ`, purity/source scans (**no new threshold literal**), barrel/package contract
  (`src` exactly **16** files, runtime surface exactly **8** names) and every root gate **as
  measured** (`pnpm test` was **56 files / 1477 tests**, `packages/fitness` **8 / 338**, Phase 3 QA
  Vitest **43 files / 725 tests**, `node --test` **71 suites / 207 tests**, `tests/f01` **77/77**,
  `pnpm typecheck` **8** `Done`, `pnpm lint`/`format:check` 0, build = pinned baseline).
- **No file-set or runtime-surface movement** in the rework → no QA-owned pin edit, no barrel-line
  regex edit. **No commit is authorized while the gate is SEND BACK** (`B-03-10`).
- Mutation controls **not run** (tool permission denial) — accepted as an honest limitation; QA
  states it again in the round-2 addendum and no mutation score may be claimed for F06.

## F05 fresh-clone re-check (QA, after the orchestrator commit — `B-03-09`; one clone also closes `B-03-02`, `B-03-04`, `B-03-07` and `B-03-08`)

F05 evidence is **working-tree evidence** at HEAD `7683733` (the **F04 commit**; QA "Clean clone: no";
`packages/fitness/src/feasibility.ts`, `feasibility.test.ts` and `tests/phase-03/f05-feasibility/**`
are uncommitted). After the commit `phase-03: feasibility label and B-goal table [F05]`, QA re-runs
from a fresh `git clone` at that HEAD and expects:

- clone `git status --porcelain` empty before and after; `pnpm install --frozen-lockfile` 0 (no
  dependency change — DR-37); `pnpm lint` 0; `pnpm format:check` 0;
- `pnpm typecheck` 0 with **8** `Done`;
- `pnpm test` **55 files / 1398 tests** with `NODE_ENV` unset, `development`, `test` and
  `production`; `packages/fitness` **7 files / 259 tests**;
- `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip
  108.18 kB, precache 7 entries / 347.71 KiB); `pnpm test:e2e` 0 with the Phase 9 notice;
- `tests/f01` **77/77** (exact flat **14**-file `src` set; the barrel-line regex is type-aware),
  `tests/f02` 38/38, `tests/f03…f07` **436/436** run **sequentially** (`--test-concurrency=1` —
  DR-42 C note N4; total **513/513**);
- `tests/phase-02` **264/264 with zero `not ok`** (not re-measured in F05 and **not invalidated** —
  only `packages/fitness/src`, `tests/f01/workspace-contract.test.mjs` and `tests/phase-03/**`
  changed);
- Phase 3 QA Vitest **36 files / 594 tests** (isolated, ×3) and Phase 3 QA `node --test`
  **169/169** ×3 (**38** F05) with zero `not ok`.

Commit paths (explicit only, never `git add -A`; `apps/web/.vite/`, `.openidea/` and the pre-existing
`.commandcode/taste/taste.md` modification stay out): `packages/fitness/src/feasibility.ts`,
`packages/fitness/src/feasibility.test.ts`, `packages/fitness/src/index.ts`,
`packages/fitness/src/index.test.ts`, `tests/f01/workspace-contract.test.mjs`,
`tests/phase-03/f01-package-skeleton-and-vdot/{f01-package-contract.test.mjs,f01-barrel.acceptance.test.ts}`,
`tests/phase-03/f02-equivalent-time/{f02-package-contract.test.mjs,f02-barrel.acceptance.test.ts}`,
`tests/phase-03/f03-training-paces/**`, `tests/phase-03/f04-baseline-vdot/**`,
`tests/phase-03/f05-feasibility/**`, the F05 reports (card, dev report, test report, gate) and the PM
doc updates. `packages/fitness/package.json`, `packages/fitness/tsconfig.json` and `pnpm-lock.yaml`
are **unchanged and must stay out**. **One clone after this commit discharges `B-03-02` (F01,
`59dbb3a`), `B-03-04` (F02), `B-03-07` (F03, `ee437ba`), `B-03-08` (F04, `7683733`) and `B-03-09`
(F05)**; the earlier-only expected numbers remain recorded in the four sections below.

## F04 fresh-clone re-check (QA, after the orchestrator commit — `B-03-08`; **commit landed at `7683733`**, re-check discharged by the clone in `B-03-09`; one clone also closes `B-03-02`, `B-03-04` and `B-03-07`)

F04 evidence is **working-tree evidence** at HEAD `ee437ba` (the **F03 commit**; QA "Clean clone: no";
`packages/fitness/src/baseline.ts`, `baseline.test.ts` and `tests/phase-03/f04-baseline-vdot/**` are
uncommitted). After the commit `phase-03: baseline VDOT selection and smoothing [F04]`, QA re-runs
from a fresh `git clone` at that HEAD and expects:

- clone `git status --porcelain` empty before and after; `pnpm install --frozen-lockfile` 0 (no
  dependency change — DR-37); `pnpm lint` 0; `pnpm format:check` 0;
- `pnpm typecheck` 0 with **8** `Done`;
- `pnpm test` **54 files / 1344 tests** with `NODE_ENV` unset, `development`, `test` and
  `production`; `packages/fitness` **6 files / 205 tests**;
- `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip
  108.18 kB, precache 7 entries / 347.71 KiB); `pnpm test:e2e` 0 with the Phase 9 notice;
- `tests/f01` **77/77** (exact flat **12**-file `src` set; the barrel-line regex is type-aware),
  `tests/f02` 38/38, `tests/f03…f07` **436/436** run **sequentially** (`--test-concurrency=1` —
  DR-42 C note N4; total **513/513**);
- `tests/phase-02` **264/264 with zero `not ok`** (not re-measured in F04 and **not invalidated** —
  only `packages/fitness/src` changed);
- Phase 3 QA Vitest **28 files / 494 tests** (isolated, ×3) and Phase 3 QA `node --test`
  **131/131** ×3 (**34** F04) with zero `not ok`.

Commit paths (explicit only, never `git add -A`; `apps/web/.vite/`, `.openidea/` and the pre-existing
`.commandcode/taste/taste.md` modification stay out): `packages/fitness/src/baseline.ts`,
`packages/fitness/src/baseline.test.ts`, `packages/fitness/src/index.ts`,
`packages/fitness/src/index.test.ts`, `tests/f01/workspace-contract.test.mjs`,
`tests/phase-03/f01-package-skeleton-and-vdot/f01-package-contract.test.mjs`,
`tests/phase-03/f01-package-skeleton-and-vdot/f01-barrel.acceptance.test.ts`,
`tests/phase-03/f02-equivalent-time/f02-package-contract.test.mjs`,
`tests/phase-03/f02-equivalent-time/f02-barrel.acceptance.test.ts`,
`tests/phase-03/f03-training-paces/**` (the two adapted pins), `tests/phase-03/f04-baseline-vdot/**`,
the F04 reports (card, dev report, test report, gate) and the PM doc updates.
`packages/fitness/package.json`, `packages/fitness/tsconfig.json` and `pnpm-lock.yaml` are
**unchanged and must stay out**. **One clone after this commit discharges `B-03-02` (F01, `59dbb3a`),
`B-03-04` (F02), `B-03-07` (F03, `ee437ba`) and `B-03-08` (F04)**; the F01-only and F02-only expected
numbers remain recorded in the two sections below for a clone pinned at those earlier commits, and
the F03-only numbers remain in the F03 section (F03's commit landed at `ee437ba`, so only its
re-check was outstanding).

## F03 fresh-clone re-check (QA, after the orchestrator commit — `B-03-07`; **commit landed at `ee437ba`**, re-check discharged by the clone in `B-03-08`)

F03 evidence is **working-tree evidence** at HEAD `59dbb3a` (the F01 commit; QA "Clean clone: no";
`packages/fitness/src/paces.ts`, `paces.test.ts` and `tests/phase-03/f03-training-paces/**` are
untracked). After the commit `phase-03: training paces from VDOT [F03]`, QA re-runs from a fresh
`git clone` at that HEAD and expects:

- clone `git status --porcelain` empty before and after; `pnpm install --frozen-lockfile` 0
  (no dependency change — DR-37); `pnpm lint` 0; `pnpm format:check` 0 (the 7 F03 test files are
  now Prettier-clean, `D-03-F03-5`);
- `pnpm typecheck` 0 with **8** `Done`;
- `pnpm test` **53 files / 1275 tests** with `NODE_ENV` unset, `development`, `test` and
  `production`; `packages/fitness` **5 files / 136 tests** (derived 108 + 28);
- `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip
  108.18 kB, precache 7 entries / 347.71 KiB); `pnpm test:e2e` 0 with the Phase 9 notice;
- `tests/f01` **77/77** (exact flat **10**-file `src` set; the barrel-line regex is now type-aware),
  `tests/f02` 38/38, `tests/f03…f07` **398/398** run **sequentially** (`--test-concurrency=1` —
  DR-42 C note N4; total **513/513**);
- `tests/phase-02` **264/264 with zero `not ok`**;
- Phase 3 QA Vitest **22 files / 365 tests** (isolated, ×3) and Phase 3 QA `node --test`
  **f03 31/31** plus **f01+f02 66/66** (×3) with zero `not ok`.

Commit paths (explicit only, never `git add -A`; `apps/web/.vite/`, `.openidea/` and the pre-existing
`.commandcode/taste/taste.md` modification stay out): `packages/fitness/src/paces.ts`,
`packages/fitness/src/paces.test.ts`, `packages/fitness/src/index.ts`,
`packages/fitness/src/index.test.ts`, `tests/f01/workspace-contract.test.mjs`,
`tests/phase-03/f01-package-skeleton-and-vdot/f01-package-contract.test.mjs`,
`tests/phase-03/f01-package-skeleton-and-vdot/f01-barrel.acceptance.test.ts`,
`tests/phase-03/f02-equivalent-time/f02-package-contract.test.mjs`,
`tests/phase-03/f02-equivalent-time/f02-barrel.acceptance.test.ts`,
`tests/phase-03/f03-training-paces/**`, the F03 reports (card, dev report, test report, gate) and the
PM doc updates. `packages/fitness/package.json`, `packages/fitness/tsconfig.json` and
`pnpm-lock.yaml` are **unchanged and must stay out**. **One clone after this commit discharges
`B-03-02` (F01, `59dbb3a`), `B-03-04` (F02) and `B-03-07` (F03)**; the F01-only and F02-only
expected numbers remain recorded in the two sections below for a clone pinned at those earlier
commits.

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
