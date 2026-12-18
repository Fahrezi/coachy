# F05 Developer Report — `feasibility`

## Task

F05 — goal VDOT, needed rate, label and the B-goal table
(`docs/reports/phase-03/features/F05-feasibility.md`), Phase 3 `COACH_APP_BUILD_PLAN_V2.md` §3.3 /
§3.3b / Appendix A / Appendix C row 8, DR-37 / DR-38 items 1-2 / DR-39 / DR-41 A forward rule.

Implemented to the card's exact Interface Contract: `FeasibilityLabel`, `BGoalRow`, `Feasibility`
and `feasibility(currentVdot, goalDistance, goalTime, weeksAvailable, config = FITNESS_CONFIG)`,
the four barrel re-export lines (one value + three types) and the single additive runtime name
`feasibility` in the developer-owned `src/index.test.ts` exact runtime-surface array (now seven
names, DR-41 A forward rule / card Allowed Files). Root gates (`install --frozen-lockfile`, `lint`,
`typecheck` 8 `Done`, `test` ×4 `NODE_ENV`, `format:check`, `build` = pinned baseline) are green.
The QA-owned point-in-time pins the card names are red as expected and were not touched
(Known Gaps 1-2).

## Files Changed

| File | Change |
|---|---|
| `packages/fitness/src/feasibility.ts` | **new** (201 lines) — `FeasibilityLabel`, `BGoalRow`, `Feasibility`, `feasibility`, module-private `classifyRate` / `buildBGoalTable` / `resolveConfig` / `assertCurrentVdot` / `assertGoalDistance` / `assertGoalTime` / `assertWeeksAvailable` / `MAX_DISTANCE_M` / `MAX_TIME_S` |
| `packages/fitness/src/feasibility.test.ts` | **new** (626 lines) — **54** colocated Vitest tests |
| `packages/fitness/src/index.ts` | **+2 lines** — `export { feasibility } from './feasibility';` and `export type { BGoalRow, Feasibility, FeasibilityLabel } from './feasibility';` (card Interface Contract form) |
| `packages/fitness/src/index.test.ts` | **+1 line** — the exact runtime-surface array gains `'feasibility'` (now seven names, exact `toEqual` set, additive only per card Allowed Files / DR-41 A); no other line changes (`git diff --stat`: `1 +`) |
| `docs/reports/phase-03/features/F05-feasibility-dev-report.md` | this report |

Not touched: every other `packages/fitness/src/*` file, `packages/fitness/package.json`,
`packages/fitness/tsconfig.json`, `pnpm-lock.yaml`, `tests/**` (QA-owned), root configs/scripts,
PM docs/memory-bank, `.openidea/`, `.commandcode/`, specs, `.env`. No git commit/push/rebase,
deploy or secret command was run.

### Implementation notes (requirement by requirement)

- **REQ-F05-1** — `feasibility.ts` exports `FeasibilityLabel = 'realistic' | 'ambitious' |
  'unlikely'`, `BGoalRow`, `Feasibility` and
  `feasibility(currentVdot, goalDistance, goalTime, weeksAvailable, config = FITNESS_CONFIG)`,
  the prompt's five parameters in order with the config trailing and optional.
- **REQ-F05-2** — `goalVdot = vdotFromResult(goalDistance, goalTime)`,
  `neededGain = goalVdot - currentVdot`, `neededRate = neededGain / weeksAvailable`; gain and
  rate are **unrounded** (the composition is pinned with `toBe` against `vdotFromResult` and the
  arithmetic).
- **REQ-F05-3** — `classifyRate`: negative/zero rate → `'realistic'`; else
  `neededRate <= config.realisticMaxRate` → `'realistic'`; else
  `neededRate <= config.ambitiousMaxRate` → `'ambitious'`; else `'unlikely'` (DR-38 item 2).
  The module returns only the three label ids; no English copy, no formatting.
- **REQ-F05-4** — `bGoalTable` maps `config.bGoalRates` in order; each row is
  `{ ratePerWeek, vdotAfterWeeks, fiveKTime_s, tenKTime_s, halfTime_s, marathonTime_s }` where
  `ratePerWeek` is the configured rate verbatim, `vdotAfterWeeks = currentVdot + ratePerWeek *
  weeksAvailable` (unrounded), and each time is `equivalentTime(vdotAfterWeeks, d)` for the four
  `config.predictionDistancesM` in order (5000, 10 000, 21 097.5, 42 195) — whole seconds. The
  table is computed from the rate, not the goal, so two goals at the same current VDOT/horizon
  share one table.
- **REQ-F05-5** — guards throw `RangeError` naming the argument and the offending value:
  non-finite/non-positive `currentVdot`; non-finite/`<= 0`/`> 200 000` `goalDistance`;
  non-finite/`<= 0`/`> 604 800` `goalTime`; `weeksAvailable` not a positive integer (`0`, `-1`,
  `1.5`, `2.5`, `NaN`, `Infinity` all throw — no division by zero). No `NaN`/`Infinity` in any
  successful result (asserted on a varied grid and on the guard endpoints 1 m / 200 000 m).
- **REQ-F05-6** — imports only `./config`, `./vdot`, `./equivalent-time` (relative); no clock,
  `Date`, randomness, I/O, storage, `console`, `process`, `any`, loop or threshold literal.
  Thresholds and the B-goal rate list come only from `config`; `200_000`/`604_800` are named
  module-private DR-18 sanity constants mirroring `vdot.ts`.
- **REQ-F05-7** — `src/index.ts` re-exports `feasibility` and the three types exactly as the card
  Interface Contract shows; the owned runtime-surface pin gains only `'feasibility'`.
- **REQ-F05-8** — the colocated `src/feasibility.test.ts` covers the owner acceptance, the
  Appendix C / §3.3b table, all four label boundaries plus zero gain, negative gain, horizons,
  config overrides, null/undefined config fallback, invalid inputs, endpoints, determinism,
  purity/output invariants and the barrel.

## How To Run

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck                     # expect 8 "typecheck: Done" lines
pnpm test                          # 55 files / 1398 tests measured
env -u NODE_ENV pnpm test
NODE_ENV=development pnpm test
NODE_ENV=test pnpm test
NODE_ENV=production pnpm test
pnpm format:check
pnpm build                         # pinned baseline

# F05 in isolation
pnpm vitest run --project packages/fitness
pnpm vitest run packages/fitness/src/feasibility.test.ts
```

## Tests Added

`packages/fitness/src/feasibility.test.ts` — **54 tests** (measured), all green:

| Group | Coverage |
|---|---|
| Appendix A owner scenario (AC-F05-1) | `feasibility(vdotFromResult(21097.5, 8542), 42195, 14400, 30)` → `label === 'ambitious'`, `goalVdot` within ±0.05 of 37.90, `neededGain` within ±0.1 of 8.18, `neededRate` within ±0.002 of 0.2727, 5 rows with rates exactly `[0.1, 0.15, 0.2, 0.25, 0.3]`; exact unrounded composition with `vdotFromResult` and `neededGain / weeks`; exactly the five contracted result keys in order |
| Appendix C row 8 / §3.3b (AC-F05-2) | Marathon column within ±1 s of **16 223 / 15 647 / 15 113 / 14 615 / 14 149** (4:30:23 … 3:55:49); `vdotAfterWeeks` within ±0.05 of **32.7 / 34.2 / 35.7 / 37.2 / 38.7**; every row positive whole integers strictly ordered `marathon > half > tenK > fiveK`; exact six row keys in order; `ratePerWeek` is the config rate by identity and `vdotAfterWeeks = current + rate * weeks`; times equal `equivalentTime(vdotAfterWeeks, distance)` for each configured distance; table independent of the goal (two goals share it) |
| Easier goal | `feasibility(ownerVdot, 10 000, 3720, 12)` → positive gain and rate at or below `realisticMaxRate`, `label === 'realistic'`, full 5-row table |
| Label boundaries (AC-F05-3, DR-38 item 2) | Engineered exact fixtures at a 10-week horizon: rate exactly **0.15** → `'realistic'`; 0.15 + ε → `'ambitious'`; rate exactly **0.30** → `'ambitious'`; 0.30 + ε → `'unlikely'`; `neededGain === 0` → `neededRate === 0` and `'realistic'` |
| Goal slower than current level (AC-F05-4) | `feasibility(ownerVdot, 5000, 2400, 30)` (40:00 5K) → `neededGain < 0`, `neededRate < 0`, `label === 'realistic'`, no throw, 5 finite rows |
| Config override / fallback (AC-F05-5) | `{ realisticMaxRate: 0.3, ambitiousMaxRate: 0.3 }` → `'realistic'`; `{ ambitiousMaxRate: 0.2 }` → `'unlikely'`; `{ bGoalRates: [0.1, 0.2] }` → 2 rows with those rates verbatim; `goalVdot`/`neededGain`/`neededRate` identical in all three cases; explicit `undefined` and a `null` cast fall back to `FITNESS_CONFIG`; a supplied config is not mutated |
| Horizons | `weeksAvailable === 1` → rate above `ambitiousMaxRate`, `'unlikely'`; same goal at 12 vs 30 weeks → same `neededGain`, lower rate and 30-week `'ambitious'` vs 12-week `'unlikely'`, higher `vdotAfterWeeks` at 30 weeks |
| Invalid input (AC-F05-6) | `currentVdot` `0` / `-1` / `NaN` / `Infinity`; `goalDistance` `0` / `-1` / `200 001` / `NaN` / `Infinity`; `goalTime` `0` / `-1` / `604 801` / `NaN` / `Infinity`; `weeksAvailable` `0` / `-1` / `1.5` / `2.5` / `NaN` / `Infinity` — each `RangeError` naming the argument **and** the value; non-number casts on `currentVdot` and `weeksAvailable` → `RangeError`; endpoints **1 m** and exactly **200 000 m** accepted; `604 800 s` ceiling accepted |
| Determinism / output invariants (AC-F05-7) | Varied grid (owner, 10K, negative goal, 1 m, 200 km, time ceiling, fast 5K, weeks 1 and 30) yields finite numbers, only the three label ids, 5 rows, positive whole times ordered per row; identical arguments → `toEqual` values and fresh object/table/row instances; no state between calls; a copy of `FITNESS_CONFIG` produces the identical result |
| Barrel (REQ-F05-7) | `barrel.feasibility` is the module export by identity and serves the owner scenario through the barrel; `Feasibility`, `BGoalRow`, `FeasibilityLabel` type annotations compile |

No test is skipped, focused or `todo`; expected values are the card's Appendix A/C numbers,
contracted rates/dates/keys, or compositions of `vdotFromResult`/`equivalentTime` — no vector is
copied from implementation output.

## Commands Run

Environment: macOS, Node **v22.19.0**, pnpm **10.18.0**, branch `phase-03-fitness-model` (F05 is
**uncommitted working-tree evidence**, Known Gap 3). All commands from the repo root.

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | **PASS** (exit 0) | `Already up to date` / `Done in 936ms using pnpm v10.18.0` (no dependency change) |
| `pnpm lint` | **PASS** (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | **PASS** (exit 0), **8** `Done` | `packages/fitness typecheck: Done` / `packages/storage typecheck: Done` / `packages/shared typecheck: Done` / `apps/web typecheck: Done`; `pnpm typecheck 2>&1 \| grep -c "typecheck: Done"` → **`8`** |
| `env -u NODE_ENV pnpm test` | **PASS** (exit 0) | `Test Files  55 passed (55)` / `Tests  1398 passed (1398)` |
| `NODE_ENV=development pnpm test` | **PASS** (exit 0) | `Test Files  55 passed (55)` / `Tests  1398 passed (1398)` |
| `NODE_ENV=test pnpm test` | **PASS** (exit 0) | `Test Files  55 passed (55)` / `Tests  1398 passed (1398)` |
| `NODE_ENV=production pnpm test` | **PASS** (exit 0) | `Test Files  55 passed (55)` / `Tests  1398 passed (1398)` |
| `pnpm format:check` | **PASS** after formatting own files (exit 0) | First run: `[warn] packages/fitness/src/feasibility.ts`, `[warn] packages/fitness/src/feasibility.test.ts`; ran `pnpm prettier --write packages/fitness/src/feasibility.ts packages/fitness/src/feasibility.test.ts`; re-run: `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | **PASS** (exit 0) = pinned baseline | `dist/index.html                   0.57 kB │ gzip: 0.34 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB │ gzip: 2.29 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache  7 entries (347.71 KiB)` / `Done` |
| `pnpm vitest run --project packages/fitness` | **PASS** 7 files / **259** tests | `✓ \|packages/fitness\| src/feasibility.test.ts (54 tests)` / `✓ \|packages/fitness\| src/index.test.ts (4 tests)` / `Tests  259 passed (259)` |
| `ls packages/fitness/src` | **14 files** | `baseline.test.ts`, `baseline.ts`, `config.test.ts`, `config.ts`, `equivalent-time.test.ts`, `equivalent-time.ts`, `feasibility.test.ts`, `feasibility.ts`, `index.test.ts`, `index.ts`, `paces.test.ts`, `paces.ts`, `vdot.test.ts`, `vdot.ts` |
| `git diff --stat -- packages/fitness` | tracked edits only | `packages/fitness/src/index.test.ts \| 1 +` / `packages/fitness/src/index.ts \| 2 ++` / `2 files changed, 3 insertions(+)` (the two new files are untracked additions) |

Root `pnpm test` arithmetic: F04 baseline **54 files / 1344 tests** → now **55 files / 1398
tests** (+1 file / +54 tests = `feasibility.test.ts`; no existing test removed). Root
`packages/fitness` arithmetic: F04 baseline 6 files / **205** tests → now 7 files / **259** tests.
`tests/f01` and QA `tests/phase-03` were not run or edited by the developer; the card-named pins
they must extend are listed in Known Gaps 1-2.

## Assumptions

1. **Null config fallback is handled inside the function, with the contracted signature intact.**
   The signature keeps `config: FitnessConfig = FITNESS_CONFIG` (REQ-F05-1), so an explicit
   `undefined` uses the default. To make the card's Required Test Coverage "a `null`/`undefined`
   config argument falls back to `FITNESS_CONFIG`" true without weakening the public type, a
   module-private `resolveConfig(config: FitnessConfig | null | undefined)` applies
   `config ?? FITNESS_CONFIG`; a caller-side `null` cast is the only way to reach it and is tested
   with a `null as unknown as FitnessConfig` cast. No `any` is used.
2. **Zero and negative `neededRate` are explicitly classified `'realistic'` before threshold
   comparison.** REQ-F05-3 states both "label comes only from the config thresholds" and "a
   negative or zero rate is `'realistic'`". With the default positive thresholds the two readings
   coincide; the explicit `neededRate <= 0` first branch guarantees the second sentence even if a
   caller supplies an unusual (negative) `realisticMaxRate`. Normal configs (including all AC-F05-5
   overrides) are unaffected.
3. **Thresholds are read only from the config; only the DR-18 sanity bounds are module constants.**
   `MAX_DISTANCE_M = 200_000` and `MAX_TIME_S = 604_800` mirror `vdot.ts`'s module-private bounds
   and are named constants, not threshold literals. No config value (rates, fractions, window,
   bisection count, bracket, distances) appears in code; the module docstring quotes §3.3 verbatim
   including the rate list, the same pattern as `baseline.ts` and `config.ts` (comments are stripped
   by the standing scan rule, DR-40 (b)).
4. **`bGoalTable` reads the four configured prediction distances by position.** The contract fixes
   `config.predictionDistancesM` as the four ascending distances (5000, 10 000, 21 097.5, 42 195),
   mapped in order to `fiveKTime_s`, `tenKTime_s`, `halfTime_s`, `marathonTime_s`. A custom config
   that changes thresholds or `bGoalRates` (AC-F05-5) keeps the default distances; a malformed
   config with fewer distances fails closed through `vdotFromResult`'s `RangeError`.
5. **`equivalentTime` is called without a config argument** (its contracted signature is
   `(vdot, distance_m)`), so the bisection always uses `FITNESS_CONFIG`'s iteration count and
   bracket; the passed `config` supplies classification thresholds, rates and prediction distances.
6. **`RangeError` messages name the argument and the value** in the style of `vdot.ts` /
   `baseline.ts` (e.g. `Expected weeksAvailable to be a positive integer number of weeks, received
   1.5`), so a QA assertion may match either the argument name or the value.
7. **No extra export is invented.** The module exports exactly the four contracted names; helpers
   and constants are module-private, so the barrel runtime surface is unchanged apart from
   `'feasibility'` (seven names).

## Known Gaps

1. **QA-owned `src`-set pins are red as designed (card-named, no developer action):**
   `tests/f01/workspace-contract.test.mjs` (`packages/fitness` exact set 12 → **14**) and the
   `F0N_SRC_FILES` exact sets (plus `length` assertions) in
   `tests/phase-03/f01-…/f01-package-contract.test.mjs`, `f02-…`, `f03-…`, and
   `tests/phase-03/f04-baseline-vdot/f04-package-contract.test.mjs` (12 → **14**). The developer
   did not edit `tests/**` (DR-10 rule 1 / DR-14 item 5).
2. **QA-owned barrel runtime-surface pins are red as designed (card-named):** the exact runtime
   arrays in `tests/phase-03/f01-…/f01-barrel.acceptance.test.ts` and the earlier `f02` / `f03` /
   `f04` barrel suites gain the single runtime name `feasibility` (**six → seven** names). The
   developer-owned `src/index.test.ts` array was updated additively (seven names, exact set) per
   the card Allowed Files / DR-41 A forward rule.
3. **F05 is uncommitted** — every number above is working-tree evidence at branch
   `phase-03-fitness-model`; the orchestrator owns git and QA's fresh-clone re-check.
4. **No colocated test asserts the type-level barrel exports** (`FeasibilityLabel`, `BGoalRow`,
   `Feasibility` are erased at runtime); `pnpm typecheck` compiles the `export type` line and the
   colocated test's type annotations, and QA owns the formal barrel surface/type probes.
5. **Not in scope and untouched:** any user-facing copy ("model estimates", "suggest a B goal",
   5K time-trial recommendation) → Phase 9; the `bGoalTimeS` comparison and goal-pace blend →
   Phase 4; `Riegel` projections/VO2max ml/kg/min/weight-based models; volume/long-run readiness →
   F06; README refresh (`B-03-01`).

## Safety-Critical Code To Review

- **Label boundaries (a misclassification drives the onboarding verdict) — flagged for QA
  adversarial testing.** With default thresholds: `neededRate <= 0.15` is `'realistic'`,
  `0.15 < neededRate <= 0.30` is `'ambitious'`, `> 0.30` is `'unlikely'`, and zero/negative gain
  is `'realistic'` (never `'unlikely'` through a sign error). The comparison uses the **unrounded**
  `neededRate`; QA should re-derive the boundaries with independent fixtures, both sides of both
  thresholds and both signs of gain, plus config-override configurations (e.g. `realisticMaxRate:
  0.30, ambitiousMaxRate: 0.30` → realistic; `ambitiousMaxRate: 0.20` → unlikely) and confirm the
  arithmetic (`goalVdot`, `neededGain`, `neededRate`) does not move with the config.
- **Input guards and fail-closed arithmetic.** Every `RangeError` names the argument and value;
  `weeksAvailable` must be a positive integer so there is no division by zero; non-finite,
  non-positive and over-bound `currentVdot`/`goalDistance`/`goalTime` are rejected before any
  arithmetic. QA should sweep `0`, `-0`, negatives, `NaN`, `±Infinity`, fractions, numeric strings,
  `null`/`undefined` casts, one boundary over each limit (`200 001`, `604 801`), and the exact
  accepted endpoints (1 m, 200 000 m, 604 800 s), asserting only `RangeError` escapes and no path
  returns `NaN`, `Infinity`, or a partially built result.
- **B-goal table arithmetic (the table is shown to the user next to the goal verdict).**
  `ratePerWeek` is echoed verbatim from `config.bGoalRates`; `vdotAfterWeeks` is unrounded
  `currentVdot + rate * weeksAvailable`; the four times are `equivalentTime` at the configured
  distances (whole seconds). The table is computed from the rate, never the goal, so an `unlikely`
  goal still gets the full five rows and two different goals share one table. QA should pin the
  Appendix C row 8 marathon column (±1 s) and VDOT column (±0.05) composed from the measured VDOT,
  the row count/order, and that custom `bGoalRates` changes only the table, not the goal numbers.
- **Config handling is read-only.** The config object is never mutated; a supplied config with
  custom thresholds/rates affects only its own call; `null`/`undefined` falls back to
  `FITNESS_CONFIG`. No threshold literal or rate-list literal exists in the module (only the doc
  comment quotes §3.3, stripped by the scan rule); the `200_000`/`604_800` DR-18 bounds mirror
  `vdot.ts`.
- **Purity / determinism.** No clock, `Date`, randomness, I/O, storage, `console`, `process`, `any`
  or loop; inputs are numbers only, so no untrusted text is produced, parsed, rendered or
  executed. Identical calls return equal values in fresh objects across all four `NODE_ENV` values;
  QA owns the source scan and environment matrix.
