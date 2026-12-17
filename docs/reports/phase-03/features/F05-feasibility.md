# F05 — `feasibility`: goal VDOT, needed rate, label and the B-goal table

## Goal
Answer the question the onboarding result screen asks (§3.3): given the athlete's current VDOT and
the goal distance/time, is the goal `realistic`, `ambitious` or `unlikely`, and what would be
achievable at 0.10 … 0.30 VDOT points per week? The function returns numbers and one **label id**
only — no English, no formatting — so Phase 9 can render it and Phase 4 can consume the rate. It is
also the phase's headline acceptance: the owner's example must come back `ambitious`
(neededRate ≈ 0.27 over 30 weeks).

## Spec References
- `COACH_APP_BUILD_PLAN_V2.md` §3.3: "`goalVdot = VDOT(goalDistance, goalTime)`", "`neededGain =
  goalVdot - currentVdot`", "`weeksAvailable = weeks from the plan start to race date`",
  "`neededRate = neededGain / weeksAvailable` // VDOT points per week", the three-row table
  (`<= 0.15` realistic, `0.15 to 0.30` ambitious, `> 0.30` unlikely: suggest a B goal) with
  "make them configurable constants, not scientific facts", and "a **B goal table** (what is
  achievable at 0.10, 0.15, 0.20, 0.25, 0.30 VDOT per week)", plus "Always say the numbers are
  model estimates" (UI text — Phase 9).
- `COACH_APP_BUILD_PLAN_V2.md` Phase 2 prompt: "`feasibility(currentVdot, goalDistance, goalTime,
  weeksAvailable, config)` returning `{goalVdot, neededGain, neededRate, label, bGoalTable[rates
  0.10..0.30]}`" and its acceptance "`feasibility` returns \"ambitious\" for the owner's example".
- `COACH_APP_BUILD_PLAN_V2.md` §3.3b (the owner's working table: 0.10 → 32.7 VDOT → marathon
  4:30:23 … 0.30 → 38.7 → 3:55:49, half/10K/5K columns) and Appendix C row 8 ("Scenarios from
  VDOT 29.72 over 30 weeks | +0.10/wk: marathon 4:30:23; +0.15: 4:20:47; +0.20: 4:11:53;
  +0.25: 4:03:35; +0.30: 3:55:49"), tolerance 1 s.
- `COACH_APP_BUILD_PLAN_V2.md` Appendix A (owner goal: 42195 m in 14 400 s, current VDOT 29.7 →
  `ambitious`).
- `docs/reports/decisions.md` **DR-38** items 1 (composition from the measured VDOT) and 2 (label
  boundaries), **DR-37** (one config object, unrounded rate/gain, integer second times, label ids
  only), **DR-39** (test layout).

## Requirements
- REQ-F05-1: `packages/fitness/src/feasibility.ts` exports `FeasibilityLabel = 'realistic' |
  'ambitious' | 'unlikely'`, `BGoalRow`, `Feasibility` and
  `feasibility(currentVdot: number, goalDistance: number, goalTime: number, weeksAvailable:
  number, config: FitnessConfig = FITNESS_CONFIG): Feasibility` — the prompt's five parameters,
  same order, the config trailing and optional.
- REQ-F05-2: `goalVdot = vdotFromResult(goalDistance, goalTime)` (§3.3, meters and seconds);
  `neededGain = goalVdot - currentVdot`; `neededRate = neededGain / weeksAvailable` — both
  **unrounded** (the UI rounds for display).
- REQ-F05-3: the label comes only from the config thresholds (DR-38 item 2):
  `neededRate <= config.realisticMaxRate` → `'realistic'`; else `neededRate <=
  config.ambitiousMaxRate` → `'ambitious'`; else `'unlikely'`. A negative or zero rate is
  `'realistic'` (the goal is already within reach). The label is an **id**, never a sentence, and
  the module contains no English text.
- REQ-F05-4: `bGoalTable` has exactly `config.bGoalRates.length` rows (5 with the default), in the
  config's ascending order (`0.10, 0.15, 0.20, 0.25, 0.30`); each row is
  `{ ratePerWeek, vdotAfterWeeks, fiveKTime_s, tenKTime_s, halfTime_s, marathonTime_s }` where
  `ratePerWeek` is the configured rate **verbatim**, `vdotAfterWeeks = currentVdot + ratePerWeek *
  weeksAvailable` (unrounded) and each time is `equivalentTime(vdotAfterWeeks, d)` for the four
  `config.predictionDistancesM` (5000, 10 000, 21 097.5, 42 195) — whole seconds. The table is
  independent of the goal: it describes what the *rate* buys, not what the goal needs.
- REQ-F05-5: input guards — `RangeError` naming the value for non-finite `currentVdot`,
  `goalDistance`, `goalTime`; `currentVdot <= 0`; `goalDistance <= 0` or `> 200 000`;
  `goalTime <= 0` or `> 604 800`; `weeksAvailable` not a **positive integer** (so `0`, `-1`,
  `1.5`, `NaN` all throw, and there is no division by zero). No `NaN`/`Infinity` in the output.
- REQ-F05-6: purity/determinism as F01/F02 (no clock, randomness, I/O, `any`); imports only
  `./config`, `./vdot` and `./equivalent-time` (relative); no threshold literal and no
  `0.10/0.15/0.30` list in the module (they come from `config`).
- REQ-F05-7: `src/index.ts` re-exports `feasibility` and the three types.
- REQ-F05-8: a colocated `src/feasibility.test.ts` covers the vectors and boundaries below.

## Scope In
- `packages/fitness/src/feasibility.ts`, `src/feasibility.test.ts`, the barrel lines (+ the three
  exported types).
- QA-owned: `tests/phase-03/f05-feasibility/**` and the exact `src` file-set extension
  **12 → 14** in `tests/f01/workspace-contract.test.mjs`.

## Scope Out
- Any user-facing text: the "model estimates are estimates" caveat, "beginners' marathon
  predictions tend to be optimistic", the "suggest a B goal" advice, the 5K-time-trial
  recommendation → **Phase 9** (translation/copy), where `label` and `confidence` are rendered.
- The `bGoalTimeS` comparison ("should I take my B goal?") and the plan's goal-pace blend → **Phase
  4** (`generatePlan`).
- `Riegel` projections, VO2max in ml/kg/min, weight-based models, medical guidance.
- Volume/long-run readiness → F06; the required weekly rate's realism **beyond** the three labels
  (e.g. a per-week schedule of gains) → Phase 4.

## Interface Contract
```ts
// packages/fitness/src/feasibility.ts
export type FeasibilityLabel = 'realistic' | 'ambitious' | 'unlikely';

export interface BGoalRow {
  ratePerWeek: number;     // the configured rate, verbatim (0.10 … 0.30)
  vdotAfterWeeks: number;  // currentVdot + ratePerWeek * weeksAvailable (unrounded)
  fiveKTime_s: number;     // whole seconds
  tenKTime_s: number;
  halfTime_s: number;
  marathonTime_s: number;
}

export interface Feasibility {
  goalVdot: number;    // unrounded
  neededGain: number;  // goalVdot - currentVdot, may be <= 0
  neededRate: number;  // VDOT points per week, may be <= 0
  label: FeasibilityLabel;
  bGoalTable: BGoalRow[]; // exactly config.bGoalRates.length rows, ascending
}

export function feasibility(
  currentVdot: number,
  goalDistance: number,   // meters
  goalTime: number,       // seconds
  weeksAvailable: number, // whole weeks, positive integer
  config?: FitnessConfig,
): Feasibility;

// packages/fitness/src/index.ts  (added)
export { feasibility } from './feasibility';
export type { BGoalRow, Feasibility, FeasibilityLabel } from './feasibility';
```

## Allowed Files
- `packages/fitness/src/feasibility.ts`
- `packages/fitness/src/feasibility.test.ts`
- `packages/fitness/src/index.ts` (the four added re-export lines)
- `packages/fitness/src/index.test.ts` (**additive only** — pre-authorized by **DR-41 A**'s forward
  rule: the exact runtime-surface array gains the single runtime name `feasibility`; the
  `FeasibilityLabel`/`BGoalRow`/`Feasibility` types are erased. The array stays an exact `toEqual`
  set; no other line of the file changes, nothing deleted/skipped/loosened)
- `docs/reports/phase-03/features/F05-feasibility-dev-report.md`

QA-owned only: `tests/f01/workspace-contract.test.mjs` (file set 12 → **14**),
`tests/phase-03/f05-feasibility/**`, `docs/reports/phase-03/features/F05-*-test-report.md`, **plus
the earlier point-in-time exact pins this feature invalidates** (amended at the F02 gate, **DR-42 D**
— the `D-01-F06-1` class, same rule as DR-40 (c) N4; additive extension only, every pin stays an exact
`deepStrictEqual`/`toEqual` set, nothing deleted/skipped/loosened): the exact flat `packages/fitness/src`
set **12 → 14** in `tests/phase-03/f01-package-skeleton-and-vdot/f01-package-contract.test.mjs` and in
every earlier `tests/phase-03/fNN-*/fNN-package-contract.test.mjs` (each suite's own `F0N_SRC_FILES`
array, plus its `length` assertion), and the exact runtime-surface array in
`tests/phase-03/f01-…/f01-barrel.acceptance.test.ts` and each earlier `tests/phase-03/fNN-…/` barrel
suite gains the single runtime name `feasibility` (**seven** names at F05 — card arithmetic corrected
at the F04 gate; the F04 suite `tests/phase-03/f04-baseline-vdot/` is now one of the four earlier
suites, so its `F04_SRC_FILES` exact set and its `f04-barrel.acceptance.test.ts` runtime-surface
array are extended too).
`packages/fitness/src/index.test.ts` is developer-owned (already in Allowed Files above via DR-41 A's
forward rule); the erased types do not appear in that array.

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F05-1 | Owner acceptance: `feasibility(vdotFromResult(21097.5, 8542), 42195, 14400, 30)` → `label === 'ambitious'`, `goalVdot` within **±0.05** of 37.90, `neededGain` within **±0.1** of 8.18, `neededRate` within **±0.002** of 0.2727, `bGoalTable.length === 5` with `ratePerWeek` exactly `[0.10, 0.15, 0.20, 0.25, 0.30]` | QA owner-scenario test + colocated test |
| AC-F05-2 | Appendix C row 8 / §3.3b, composed from the measured VDOT (`v0 = vdotFromResult(21097.5, 8542)`, DR-38 item 1): the `marathonTime_s` column is within **±1 s** of 16 223 (4:30:23), 15 647 (4:20:47), 15 113 (4:11:53), 14 615 (4:03:35), 14 149 (3:55:49); the `vdotAfterWeeks` column is within **±0.05** of 32.7, 34.2, 35.7, 37.2, 38.7; every row's half/10K/5K times are positive whole integers and strictly ordered `marathon > half > tenK > fiveK` | QA table test |
| AC-F05-3 | Label boundaries (DR-38 item 2): a fixture engineered so `neededRate` is exactly 0.15 → `'realistic'`; 0.15 + ε → `'ambitious'`; exactly 0.30 → `'ambitious'`; 0.30 + ε → `'unlikely'`; `neededGain === 0` → `'realistic'` with `neededRate === 0` | QA boundary tests |
| AC-F05-4 | Goal slower than the current level: `feasibility(v0, 5000, 2400, 30)` (a 40:00 5K when the athlete is faster) → `neededGain < 0`, `neededRate < 0`, `label === 'realistic'`, no throw, five table rows still returned | QA negative-gain test |
| AC-F05-5 | Config override: a config with `realisticMaxRate: 0.30, ambitiousMaxRate: 0.30` classifies the owner's 0.2727 as `'realistic'`; a config with `ambitiousMaxRate: 0.20` classifies it as `'unlikely'`; a config with `bGoalRates: [0.1, 0.2]` yields exactly two rows with those rates — and the arithmetic (`goalVdot`, `neededGain`, `neededRate`) is identical in all three cases | QA config-override tests |
| AC-F05-6 | Invalid input: `weeksAvailable` `0`, `-1`, `1.5`, `NaN`; `currentVdot` `0`/`-1`/`NaN`; `goalDistance` `0`/`200_001`; `goalTime` `0`/`604_801` → `RangeError` naming the argument; no `NaN`/`Infinity` anywhere in a successful result | QA failure-mode tests |
| AC-F05-7 | Determinism, purity and no UI text: identical output across two runs, four `NODE_ENV` values and `TZ=UTC` / `TZ=Europe/Berlin`; source scan shows no clock/randomness/I-O, no threshold literal, and **no quoted English sentence** in the module (only the three label ids) | QA source scan + environment matrix |
| AC-F05-8 | Barrel and package contract: `feasibility` and the three types are reachable from `src/index.ts`; `packages/fitness/src` contains exactly **14** files; `package.json` still declares no dependencies; root gates green with measured counts (`pnpm lint` 0, `pnpm typecheck` **8** `Done`, `pnpm test` ×4 `NODE_ENV`, `pnpm format:check` 0, `pnpm build` = pinned baseline) | QA guard + command table |

## Required Test Coverage
- happy path: the owner's goal (AC-F05-1) plus a second, easier goal (10K target) that lands in
  `realistic`.
- boundaries: the four label boundaries of AC-F05-3; `weeksAvailable === 1` (a single week makes the
  rate large); a 30-week and a 12-week horizon for the same goal.
- invalid input: the guard list of AC-F05-6; a `goalDistance` of 1 m and of 200 km.
- failure modes: no `NaN`; no division by zero; a `null`/`undefined` config argument falls back to
  `FITNESS_CONFIG`.
- security/XSS: numbers and three enum ids only; no text is produced or interpreted.
- privacy invariants: no network, no storage, no `console.`, no clock — source scan.
- offline / 375 px: not applicable.

## Test-Only Requirements (QA-owned, PM-confirmed in DR-39)
`tests/f01/workspace-contract.test.mjs`: the `packages/fitness` exact `src` file set gains
`feasibility.ts` and `feasibility.test.ts` — **12 → 14** files (exact set). The barrel assertion
now also sees the `export type { … } from './feasibility'` line and must accept type-only relative
re-exports (they are relative, so the rule is unchanged; no assertion is loosened). QA reports the
measured `tests/f01` count and PM confirms the arithmetic at the gate.

## Risks / Notes
- **The boundary table in §3.3 overlaps at 0.15 and 0.30.** DR-38 item 2 fixes the reading
  (`<= 0.15` realistic, `<= 0.30` ambitious); AC-F05-3 pins both sides of both boundaries so the
  choice cannot drift, and a later card that wants a different reading must change the config or
  bring its own record.
- **The Appendix C B-goal rows are only reproducible from the measured VDOT**, not from the printed
  29.72 (≈ 2 s drift on the marathon column; DR-38 item 1). The card therefore composes from
  `vdotFromResult(21097.5, 8542)`. The tolerance stays the Appendix's 1 s.
- `neededRate` must stay unrounded: rounding it before the comparison would move a 0.2727 into
  either bucket unchecked, and the UI needs the precise number for its display.
- The table is computed from the **rate**, not from the goal: an `unlikely` goal still gets the same
  five rows (`holding` the current VDOT is row `0.00` only if the config lists it — it does not).
- Feeding a negative `neededRate` into the label logic is the "goal already reached" case; it must
  not produce `'unlikely'` through a sign error.
- `weeksAvailable` is a whole number of weeks by contract (Phase 4 computes it with
  `weeksBetween`); a fractional value is a caller bug and throws instead of being floored silently.
