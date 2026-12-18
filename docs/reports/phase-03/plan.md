# Phase 03 Plan — Fitness model (plain race results → VDOT, paces, feasibility)

## Goal

Replace the `packages/fitness` placeholder with the plain-data fitness model every later phase
consumes: the Daniels-Gilbert VDOT from a race result (`vdotFromResult`), equivalent race times
by bisection (`equivalentTime`), the six training paces (`trainingPaces` in s/km),
baseline selection with the 8-week / all-out rule and the `stale` confidence
(`selectBaselineVdot`), the 0.7/0.3 smoothing rule with race replacement (`smoothVdot`), the
goal feasibility classification with the configurable 0.15 / 0.30 thresholds and the B-goal
table (`feasibility`), and the volume/long-run readiness check against the +10 % weekly rule and
the template's long-run ramp (`volumeReadiness`). Everything is a pure function with no I/O, no
clock and no randomness, every threshold lives in one frozen config object, and the Appendix C
vectors (tolerance: 1 s for times, 0.05 for VDOT, 2 s/km for paces) are the acceptance evidence.
No UI, no storage, no planner, no network: this phase is arithmetic plus tests.

## Spec Sources

- `COACH_APP_BUILD_PLAN_V2.md` Section "Phase 2: Fitness model (plain data to paces and
  feasibility)" — the function list, the config-object requirement, the test-vector tolerances
  and the edge-case list, plus its acceptance line ("all Appendix C vectors pass; `feasibility`
  returns `ambitious` for the owner's example; deterministic output").
- `COACH_APP_BUILD_PLAN_V2.md` §3.1 (the plain inputs: `results[]` with `distance_m`, `time_s`,
  `date`, `allOut`, `longestRecentRunKm`, `avgWeeklyKm4w`, `runsPerWeek`), §3.2 (the VDOT
  formulas, equivalent-time bisection with 200 iterations, the pace fractions 59-74 % easy /
  88 % threshold / 98 % interval / 105 % repetition, marathon pace = marathon equivalent time /
  42.195 km, `1000 / v * 60`, the 8-week all-out baseline rule, `new = 0.7 * old + 0.3 *
  measured` with race replacement), §3.3 (goal VDOT / needed gain / needed rate, the
  `<= 0.15` / `0.15-0.30` / `> 0.30` labels, the B-goal table at 0.10…0.30, the +10 % weekly
  rule and the long-run ramp, the explicit "template flag" for the two-runs-a-week long-run
  share), §3.3b (the owner worked example), Appendix A (the owner profile and its expected
  `VDOT 29.7`, `stale`, `ambitious`), Appendix B (long run grows ~1 km/week toward 30 km),
  Appendix C (the nine verified vector rows), Appendix D (not in scope: strength), §4.1/§4.2
  (`Template.constraints` — `maxWeeklyIncreasePct`, `allowLongRunShareAbove`, `maxLongRunKm`,
  `recoveryWeekEvery`, `taperWeeks` — and `progression.long.{startKm,peakKm,stepKm}`, which the
  Phase 4 caller resolves), "Agent rules" (meters/seconds/seconds-per-km, pure packages, every
  module has Vitest tests, Appendix C vectors), and the Riegel row of Appendix C ("for
  comparison only; the app uses VDOT").
- `docs/reports/decisions.md` **DR-17** (one definition per enum / strict conventions), **DR-18**
  (PM contract defaults, key-naming rule, numeric sanity bounds), **DR-21** (test layout and the
  QA-owned Vitest runner), **DR-33 C** (zero `not ok` lines in every `node --test` claim),
  **DR-35 C** (run the phase Vitest runner isolated), plus the new **DR-37 … DR-39**.
- `docs/workflow/TIMELINE.md` Phase 3 row (v2 Phase 2, "use the Appendix C test vectors",
  5 h shared with Phase 2).
- Precedence used: Roadmap > Review spec > Build Plan V2 > Addendum > Playbook. Roadmap phase 3
  is "Fitness model (plain race results to VDOT, paces, feasibility) — v2 Phase 2 — use the
  Appendix C test vectors", identical in scope to the v2 prompt; the Review spec says nothing
  about the fitness model. No contradiction between sources changes a Phase 3 behavior. The
  spec-silent and 2-dp-rounded spots are recorded as PM contract defaults in **DR-38** and
  listed in §"Owner Decisions Needed" — they need owner awareness, not a stop.

## Scope In

- `packages/fitness` becomes a real, **dependency-free** TypeScript package (no `zod`, no
  `@coach/shared`, no `node:` builtins — inputs are structural types, DR-37):
  - `config.ts`: the single frozen `FITNESS_CONFIG` threshold object (8-week window, 0.15 /
    0.30, the five B-goal rates, the six pace fractions, the 0.7/0.3 smoothing weights, the
    bisection iteration count and bracket bounds, the four prediction distances).
  - `vdot.ts`: `vdotFromResult(distance_m, time_s)` — §3.2 exactly.
  - `equivalent-time.ts`: `equivalentTime(vdot, distance_m)` — bisection, 200 iterations.
  - `paces.ts`: `trainingPaces(vdot)` → `{easySlow, easyFast, marathon, threshold, interval,
    repetition}` in integer s/km.
  - `baseline.ts`: `selectBaselineVdot(results, now)` (8-week all-out rule, `stale` fallback,
    `null` on empty) and `smoothVdot(old, measured, isRace)`.
  - `feasibility.ts`: `feasibility(currentVdot, goalDistance, goalTime, weeksAvailable,
    config)` → `{goalVdot, neededGain, neededRate, label, bGoalTable}`.
  - `volume.ts`: `volumeReadiness(profile, templateConstraints, weeksAvailable)` — +10 % weekly
    rule, long-run ramp, long-run share flag, missing weeks.
  - `index.ts`: a public barrel of relative re-exports; `PACKAGE_NAME` retired.
- Colocated Vitest unit tests (`packages/fitness/src/*.test.ts`) written by the developer.
- QA acceptance suites under `tests/phase-03/fNN-<slug>/` with a QA-owned
  `tests/phase-03/vitest.config.ts` (DR-21 pattern, run **isolated** per DR-35 C).
- QA-owned guard adaptation in `tests/f01/workspace-contract.test.mjs`: the
  `packages/fitness` placeholder assertions retire and are replaced by positive pinning with an
  exact `src` file set, extended by one feature at a time (DR-14 item 3 / DR-34 A pattern) —
  6, 8, 10, 12, 14, 16 files over F01…F06.

## Scope Out

- Any UI, string label or number formatting: `feasibility` returns the `label` **id**
  (`realistic` | `ambitious` | `unlikely`), never a sentence; the result screen (current VDOT,
  predicted 5K/10K/half/marathon, B-goal table, the "model estimates" caveat, the HR check) is
  **Phase 9**.
- A `predictedTimes()` helper: the four predicted times are `equivalentTime(vdot, d)` calls; no
  extra export is invented (Phase 9 composes them).
- The **Riegel** formula: Appendix C lists it "for comparison only; the app uses VDOT".
- Plan generation, template parsing, pace-token resolution, progression/warning production
  (`generatePlan`, `rebaselinePlan`, `diffPlans`) → **Phase 4**. Phase 3 only supplies the
  numbers those functions call.
- Storing VDOT on a record, `Plan`/`AgentSnapshot` fields, or a `VDOT` schema: the fitness model
  returns plain numbers; the schemas stay as Phase 2 fixed them.
- The planner's use of `volumeReadiness`'s flags (warning text, compressed plan, dropping base
  weeks) → **Phase 4**.
- New dependencies (none needed — DR-37), root `package.json` / `vitest.config.ts` /
  `tsconfig.base.json` changes, `apps/**`, `apps/api/**`, `scripts/**`, `db/**`, `templates/**`,
  `.commandcode/**`, secrets/`.env`.
- The `README.md` refresh: the README still says "four placeholder packages" / "no training
  logic" and `tests/phase-02/f11-readme-phase2-refresh/**` pins those literals, so refreshing it
  in Phase 3 would force an authorized adaptation of a **previous** phase's QA suite inside a
  fitness-math phase. Deferred to the **Phase 4 card**, which makes a second package real, and
  recorded as backlog **`B-03-01`** with the three invalidated assertions named.

## Interface Contracts

### File layout in `packages/fitness/src`

| File | Contents | Feature |
|---|---|---|
| `config.ts` | `FITNESS_CONFIG`, `FitnessConfig` | F01 |
| `vdot.ts` | `vdotFromResult` | F01 |
| `equivalent-time.ts` | `equivalentTime` | F02 |
| `paces.ts` | `trainingPaces`, `TrainingPaces` | F03 |
| `baseline.ts` | `RunResultLike`, `BaselineConfidence`, `BaselineVdot`, `selectBaselineVdot`, `smoothVdot` | F04 |
| `feasibility.ts` | `FeasibilityLabel`, `BGoalRow`, `Feasibility`, `feasibility` | F05 |
| `volume.ts` | `VolumeReadinessProfile`, `VolumeReadinessConstraints`, `VolumeReadiness`, `volumeReadiness` | F06 |
| `index.ts` | public barrel (edited by every feature) | F01+ |

Every module except `index.ts` has a colocated `*.test.ts`; the file set is therefore
`index.ts` + `index.test.ts` + 2 files per feature after F01 (F01 = 6 files, F02 = 8, F03 = 10,
F04 = 12, F05 = 14, F06 = 16) and is pinned exactly by the QA-owned `tests/f01` guard.

### The single config object (DR-37)

```ts
// packages/fitness/src/config.ts
export interface FitnessConfig {
  /** §3.2 baseline window: results from the last 8 weeks. */
  readonly baselineWindowWeeks: number;
  /** §3.3 classification thresholds, VDOT points per week. */
  readonly realisticMaxRate: number;
  readonly ambitiousMaxRate: number;
  /** §3.3 B-goal table rates, ascending. */
  readonly bGoalRates: readonly number[];
  /** §3.2 training-pace fractions of VDOT. */
  readonly easyFastFraction: number;
  readonly easySlowFraction: number;
  readonly thresholdFraction: number;
  readonly intervalFraction: number;
  readonly repetitionFraction: number;
  /** §3.2 smoothing: new = oldWeight * old + measuredWeight * measured. */
  readonly smoothingOldWeight: number;
  readonly smoothingMeasuredWeight: number;
  /** §3.2 equivalent-time solve: bisection, 200 iterations. */
  readonly bisectionIterations: number;
  readonly equivalentTimeMinSeconds: number;
  readonly equivalentTimeMaxSeconds: number;
  /** §3.3/§3.3b display distances: 5K, 10K, half, marathon. */
  readonly predictionDistancesM: readonly number[];
}

export const FITNESS_CONFIG: FitnessConfig = Object.freeze({
  baselineWindowWeeks: 8,
  realisticMaxRate: 0.15,
  ambitiousMaxRate: 0.3,
  bGoalRates: Object.freeze([0.1, 0.15, 0.2, 0.25, 0.3]),
  easyFastFraction: 0.74,
  easySlowFraction: 0.59,
  thresholdFraction: 0.88,
  intervalFraction: 0.98,
  repetitionFraction: 1.05,
  smoothingOldWeight: 0.7,
  smoothingMeasuredWeight: 0.3,
  bisectionIterations: 200,
  equivalentTimeMinSeconds: 1,
  equivalentTimeMaxSeconds: 172_800,
  predictionDistancesM: Object.freeze([5000, 10_000, 21_097.5, 42_195]),
});
```

The values above are the contract (F01 pins them); the **types** are deliberately widened
(`number`, `readonly number[]`) so a caller — in `feasibility`, and in the QA suites — can pass a
modified config (`{ ...FITNESS_CONFIG, ambitiousMaxRate: 0.2 }`) and still typecheck. The object
itself is frozen at every level.

One object, frozen at every level (`Object.freeze` on the object and on its arrays), no second
threshold literal anywhere in the package (source-scanned). Every function signature the prompt
fixes is kept **exactly**: only `feasibility` takes a trailing optional
`config: FitnessConfig = FITNESS_CONFIG` (the prompt names `config` there, and it is what makes the
classification thresholds overridable); `selectBaselineVdot`, `trainingPaces` and
`volumeReadiness` read `FITNESS_CONFIG` (or, for `volumeReadiness`, the caller's template
constraints) with no injection seam — their boundaries stay testable because the tests construct
inputs exactly on the boundary (e.g. a result dated exactly 56 and 57 days before `now`).

### Function contracts

```ts
// packages/fitness/src/vdot.ts  (§3.2; v in m/min, t in minutes)
export function vdotFromResult(distance_m: number, time_s: number): number;

// packages/fitness/src/equivalent-time.ts  (§3.2 bisection, 200 iterations)
export function equivalentTime(vdot: number, distance_m: number): number; // whole seconds

// packages/fitness/src/paces.ts  (§3.2; quadratic solve + marathon equivalent time / 42.195)
export interface TrainingPaces {
  easySlow: number; easyFast: number; marathon: number;
  threshold: number; interval: number; repetition: number; // integer s/km
}
export function trainingPaces(vdot: number): TrainingPaces;

// packages/fitness/src/baseline.ts  (§3.2 baseline rule + smoothing)
export interface RunResultLike {
  distance_m: number; time_s: number; date: string; allOut: boolean; // date = local 'YYYY-MM-DD'
}
export type BaselineConfidence = 'measured' | 'stale';
export interface BaselineVdot {
  vdot: number; confidence: BaselineConfidence; result: RunResultLike;
}
export function selectBaselineVdot(
  results: readonly RunResultLike[], now: string,
): BaselineVdot | null;
export function smoothVdot(oldVdot: number, measuredVdot: number, isRace: boolean): number;

// packages/fitness/src/feasibility.ts  (§3.3)
export type FeasibilityLabel = 'realistic' | 'ambitious' | 'unlikely';
export interface BGoalRow {
  ratePerWeek: number; vdotAfterWeeks: number;
  fiveKTime_s: number; tenKTime_s: number; halfTime_s: number; marathonTime_s: number;
}
export interface Feasibility {
  goalVdot: number; neededGain: number; neededRate: number;
  label: FeasibilityLabel; bGoalTable: BGoalRow[];
}
export function feasibility(
  currentVdot: number, goalDistance: number, goalTime: number, weeksAvailable: number,
  config?: FitnessConfig,
): Feasibility;

// packages/fitness/src/volume.ts  (§3.3 volume + long-run readiness)
export interface VolumeReadinessProfile { avgWeeklyKm4w: number; longestRecentRunKm: number; }
export interface VolumeReadinessConstraints {
  maxWeeklyIncreasePct: number;    // Template.constraints.maxWeeklyIncreasePct (10 in §4.1)
  allowLongRunShareAbove: number;  // Template.constraints.allowLongRunShareAbove (0.6 in §4.1)
  maxLongRunKm: number;            // Template.constraints.maxLongRunKm (30 in §4.1)
  peakWeeklyKm: number;            // peak-week volume the caller resolved from the template
  peakLongRunKm: number;           // Template.progression.long.peakKm (30 in §4.1)
  longRunStepKm: number;           // Template.progression.long.stepKm (1 in §4.1/Appendix B)
}
export interface VolumeReadiness {
  ready: boolean; volumeReady: boolean; longRunReady: boolean;
  weeksNeededVolume: number; weeksNeededLongRun: number;
  volumeMissingWeeks: number; longRunMissingWeeks: number; missingWeeks: number;
  peakLongRunShare: number;            // 3 decimals
  longRunShareExceedsLimit: boolean;   // share > allowLongRunShareAbove (strict)
  longRunRampAllowed: boolean;         // the §3.3 template flag (=== longRunShareExceedsLimit)
}
export function volumeReadiness(
  profile: VolumeReadinessProfile, templateConstraints: VolumeReadinessConstraints,
  weeksAvailable: number,
): VolumeReadiness;
```

Conventions:

- **Units and rounding**: inputs in meters/seconds/kilometers exactly as the prompt names them;
  `vdotFromResult` and `neededGain`/`neededRate`/`smoothVdot` return **unrounded** numbers (the
  UI rounds); `equivalentTime` and every `*Time_s`/pace field returns a **whole number** of
  seconds (round half-up); every pace field is an **integer** s/km. Formatting is UI-only
  (AGENTS.md).
- **Key naming** (DR-18 rule): the prompt's parameter names are kept verbatim
  (`vdotFromResult(distance_m, time_s)`, `equivalentTime(vdot, distance_m)`,
  `feasibility(currentVdot, goalDistance, goalTime, weeksAvailable, config)`,
  `volumeReadiness(profile, templateConstraints, weeksAvailable)`); everything the prompt never
  names is camelCase, with a `_s` unit suffix on stored second values (`fiveKTime_s`) and `M`/`Km`
  on distances.
- **Errors**: `RangeError` for non-finite, non-positive or out-of-range numbers and for invalid
  dates, with the offending value named in the message; never `NaN`, never `Infinity`, never a
  silent `0`. Sanity bounds follow DR-18 (distance ≤ 200 km, time ≤ 604 800 s).
- **Purity** (AGENTS.md, DR-37): no `Date.now`, no `new Date()` without an explicit argument, no
  `Math.random`, no `crypto`, no `fetch`, no `console.`, no `node:` import, no ambient read of
  `NODE_ENV`/`TZ`/locale; `now` is always passed in. Inputs are never mutated.
- **Determinism**: identical inputs → identical output bytes, on every host timezone and every
  `NODE_ENV` value; there is no iteration whose count depends on the data (the bisection is
  always `bisectionIterations` steps).

### Dates for `selectBaselineVdot`

`now` and `result.date` are local calendar dates (`YYYY-MM-DD`, the `localDateSchema` grammar
from Phase 2), not instants: the fitness model must not depend on a clock or a timezone. The
8-week window is inclusive on both ends — a result dated exactly `now - 56 days` is inside it, a
result dated `now - 57 days` is not — and is computed by validating the calendar components and
then using `Date.UTC` arithmetic (no `Date.parse` rollover, the `D-01-F08-1` / F10 lesson).

### Test/tooling conventions (DR-21 pattern, extended to Phase 3)

- Developer colocated tests: `packages/fitness/src/*.test.ts`, discovered by the root
  `pnpm test` (`packages/*` project) — no root config change.
- QA acceptance suites: `tests/phase-03/fNN-<slug>/*.test.ts` with a QA-owned
  `tests/phase-03/vitest.config.ts`, run as
  `pnpm vitest run --config tests/phase-03/vitest.config.ts` **isolated** (DR-35 C); the suites
  import the modules under test by **relative path** (`packages/fitness/src/...`) because
  `@coach/*` is not a root dependency. File/registry guards, if any, are `*.test.mjs` under
  `node --test` and must report **zero `not ok`** lines (DR-33 C).
- QA never edits `packages/fitness/**`; the developer never edits `tests/**`. Guard adaptations
  are QA-only, scoping-only, PM-confirmed in writing (DR-10 pattern), and must add positive
  pinning rather than delete an assertion.

## Feature List

| Id | Feature | Allowed files | Depends on |
|---|---|---|---|
| F01 | Package skeleton, `FITNESS_CONFIG`, `vdotFromResult`; `packages/fitness` placeholder retirement | `packages/fitness/src/{config,vdot,index}.ts`, `packages/fitness/src/{config,vdot,index}.test.ts`; QA-owned `tests/f01/**`, `tests/phase-03/f01-*/**` | none |
| F02 | `equivalentTime` (bisection, 200 iterations) | `packages/fitness/src/{equivalent-time,index}.ts`, `packages/fitness/src/equivalent-time.test.ts`; QA-owned `tests/f01/workspace-contract.test.mjs` (6 → 8 files), `tests/phase-03/f02-*/**` | F01 |
| F03 | `trainingPaces` (six paces, s/km) | `packages/fitness/src/{paces,index}.ts`, `packages/fitness/src/paces.test.ts`; QA-owned `tests/f01/workspace-contract.test.mjs` (8 → 10), `tests/phase-03/f03-*/**` | F01, F02 (marathon pace) |
| F04 | `selectBaselineVdot` + `smoothVdot` | `packages/fitness/src/{baseline,index}.ts`, `packages/fitness/src/baseline.test.ts`; QA-owned `tests/f01/workspace-contract.test.mjs` (10 → 12), `tests/phase-03/f04-*/**` | F01 |
| F05 | `feasibility` (+ B-goal table) | `packages/fitness/src/{feasibility,index}.ts`, `packages/fitness/src/feasibility.test.ts`; QA-owned `tests/f01/workspace-contract.test.mjs` (12 → 14), `tests/phase-03/f05-*/**` | F01, F02 |
| F06 | `volumeReadiness` (+10 % rule, long-run ramp, share flag) | `packages/fitness/src/{volume,index}.ts`, `packages/fitness/src/volume.test.ts`; QA-owned `tests/f01/workspace-contract.test.mjs` (14 → 16), `tests/phase-03/f06-*/**` | F01 |

Ordering notes:

- F01 first: the config object and `vdotFromResult` are what every later function calls, and the
  barrel/guard adaptation has to land before the file set grows.
- F02 before F03 (marathon pace is the marathon equivalent time) and before F05 (the B-goal
  table is four equivalent times).
- F04 is independent of F02/F03 (it only needs `vdotFromResult`) and can run in id order.
- F06 depends only on F01; it is last because it is the only function whose inputs come from a
  template rather than from §3.2/§3.3 arithmetic.
- One feature at a time, in id order, unless the orchestrator says otherwise.
- Each card names **every** guard it invalidates: `tests/f01/workspace-contract.test.mjs` for the
  exact `src` file set, and PM re-checks the two Phase 02 package-wide source scans
  (`tests/phase-02/f02-source-scan`, `tests/phase-02/f04-activity-and-strength-schemas/
  f04-source-scan`) and the `tests/f04/dependency-contract.test.mjs` lockfile guard — all three
  walk `packages/shared/src` or the lockfile importers, so Phase 3 touches none of them
  (`packages/fitness` must simply stay `{}` in the lockfile, which the no-dependency rule keeps).

## Acceptance-to-Test Map

| Phase acceptance criterion (v2 Phase 2 / Roadmap 3) | Feature | Test or command |
|---|---|---|
| all Appendix C vectors pass — VDOT 29.72 (half 2:22:22) and 37.90 (marathon 4:00:00), tolerance 0.05 | F01 | QA vector suite: `vdotFromResult(21097.5, 8542)`, `vdotFromResult(42195, 14400)` |
| all Appendix C vectors pass — equivalent times at both VDOTs (5K/10K/half/marathon), tolerance 1 s | F02 | QA vector suite, composed from the measured VDOT (DR-38 item 1) |
| all Appendix C vectors pass — training paces at VDOT 29.7 and 37.9 (easy range, marathon, threshold, interval, repetition), tolerance 2 s/km | F03 | QA pace suite, both rows plus the §3.3b composition |
| feasibility returns `ambitious` for the owner's example | F05 | QA: `feasibility(vdotFromResult(21097.5, 8542), 42195, 14400, 30)` → `neededRate ≈ 0.27`, `label === 'ambitious'` |
| Appendix C B-goal scenarios (+0.10…+0.30 per week marathon times) | F05 | QA `bGoalTable` marathon column against 4:30:23 / 4:20:47 / 4:11:53 / 4:03:35 / 3:55:49 ±1 s |
| deterministic output | F01-F06 | every suite runs twice (`NODE_ENV` unset/development/test/production, two `TZ` values) with byte-identical results; no data-dependent loop count |
| thresholds (0.15, 0.30, 8-week window) are named constants in one config object | F01 | config test + source scan: no threshold literal outside `config.ts`; a config override changes behavior without touching code |
| pure functions: no I/O, no `Date.now()`, no unseeded randomness | F01-F06 | QA source scan over `packages/fitness/src/**` (no `fetch`, `console.`, `Date.now`, `new Date()`, `Math.random`, `crypto`, `process`, `node:`) |
| edge cases: very short / very long distances, empty results, a result newer than the goal, a goal slower than the current level | F01, F02, F04, F05 | per-card edge ACs (400 m, 200 km, `[]`, goal time slower than the current level, future-dated results) |
| `packages/fitness` stays dependency-free and imports nothing outside itself | F01 | `tests/f01` positive pinning + `tests/f04/dependency-contract.test.mjs` (importer still `{}`) |
| root gates stay green (`pnpm lint`, `pnpm typecheck` **8** `Done`, `pnpm test` ×4 `NODE_ENV`, `pnpm format:check`, `pnpm build` = pinned baseline) | F01-F06 | each gate's command table (measured numbers, never predicted) |
| learning outcomes are honest to the owner (no training-data, privacy or security surface added) | F01-F06 | privacy invariants: no network/storage/console; no real training data in fixtures (synthetic vectors only) |

## Risks

- **Appendix C's 2-dp VDOT labels vs the exact bisection.** The marathon equivalent of the
  half-marathon result is 4:51:56 at the *measured* VDOT 29.7247, but 4:51:59 if the rounded
  29.72 is fed in (≈ 3 s at 415 s/km; the same effect is ≈ 2 s on the 4:30:23 B-goal row).
  Mitigation: **DR-38 item 1** fixes the vector form — every Appendix C time row is asserted as a
  *composition* (`equivalentTime(vdotFromResult(...), d)`) against the Appendix number with the
  Appendix tolerance (±1 s), and the measured VDOT is separately asserted within ±0.05 of the
  printed value. Nothing is loosened; if a row still misses by more than 1 s, that is a real
  defect report, not a tolerance change.
- **Boundary ambiguity in §3.3's label table.** `<= 0.15 / 0.15-0.30 / > 0.30` overlaps at
  exactly 0.15 and 0.30. **DR-38 item 2** fixes it: `rate <= 0.15` realistic (the table's own
  `<=`), `rate <= 0.30` ambitious, otherwise unlikely; a negative rate is `realistic`.
- **`volumeReadiness`'s inputs are not in `Template`.** `Template` (Phase 2) carries
  `constraints` and the two progressions but no resolved peak week, so `peakWeeklyKm` /
  `peakLongRunKm` / `longRunStepKm` are passed by the Phase 4 caller (DR-38 item 4). The card
  keeps the prompt's three-parameter signature and documents the subset.
- **Guard drift (`D-01-F06-1` class).** `packages/fitness` is currently pinned as a Phase 01
  placeholder by five assertions in `tests/f01/workspace-contract.test.mjs`. Every card names
  that file; QA retires the placeholder assertions once (F01) and extends the exact `src` set
  per feature, PM confirming the arithmetic in writing at each gate. The developer never edits
  `tests/**` and must stop and report a red point-in-time pin instead.
- **Rounding choices.** Integer paces mean the Appendix rows can differ by 1 s/km from a
  half-up rounding (e.g. interval 355.65 → 356 = 5:56 vs the printed 5:55); the 2 s/km tolerance
  covers it, and the rounding rule is fixed in the contract so the numbers are stable.
- **Float determinism.** Bisection on `Number` is deterministic across engines, but summing an
  exponential sum is not associative; tests must not compare bit-exact floats, only the stated
  tolerances, and no test may assert a printed decimal string.
- **Scope creep toward Phase 4.** The temptation is to add `generatePlan` helpers, pace tokens or
  warning text here. Mitigation: the Scope Out list and the cards' negative requirements (no
  strings, no warnings, no plan shapes).
- **`pnpm install` is not needed** (no dependency change), so the phase does not need registry
  access; the standing expected non-fatal notices (`B-01-03`, `B-01-05`) stay as recorded.
- No Phase 3 feature runs a deploy, reads a secret, or sends training data anywhere; test data is
  synthetic (Appendix A/C values).

## Owner Decisions Needed

No behavior-changing contradiction blocks Phase 3. The items below are recorded defaults
(**DR-37 … DR-39**); PM proceeds with them, and the owner may override any of them at the phase
review. They are awareness items, not a hard stop:

- **DR-38 item 1 — Appendix C vector composition.** The Appendix's VDOT labels are printed to two
  decimals, which loses up to ~3 s on a marathon equivalent. Recommended default: assert the time
  rows as compositions from the measured VDOT with the Appendix's own ±1 s tolerance (the VDOT is
  separately pinned to ±0.05). Alternative the owner may prefer: round VDOT to 2 dp before
  every downstream call — that would make the printed 4:51:56 unreachable by ~3 s, so the
  tolerance would have to change; PM recommends against it.
- **DR-38 item 2 — label boundaries.** Recommended default: `<= 0.15` realistic, `<= 0.30`
  ambitious, `> 0.30` unlikely, negative rate realistic.
- **DR-38 item 3 — `now` for the baseline rule.** `selectBaselineVdot(results, now)` takes a
  local calendar date (`YYYY-MM-DD`, inclusive 56-day window), not an instant, so the package
  stays clock- and timezone-free.
- **DR-38 item 4 — `volumeReadiness` constraint keys.** The caller (Phase 4) passes
  `peakWeeklyKm`, `peakLongRunKm` (`progression.long.peakKm`) and `longRunStepKm`
  (`progression.long.stepKm`, ~1 km/week per Appendix B) in addition to the three template
  `constraints` fields the spec names.
- **DR-38 item 5 — baseline fallback scope and empty input.** The `stale` fallback takes the most
  recent result of *any* kind (the spec says "the most recent result"); no results at all →
  `null`; results dated after `now` are ignored.
- **DR-37 — no new dependency, structural inputs.** `packages/fitness` stays dependency-free
  (no `zod`, no `@coach/shared`) so the `tests/f04` lockfile guard and the F01 dependency
  contract stay true; inputs are minimal structural types that a real `FitnessProfile` /
  `Template` satisfies without a cast. Recommended default: accept (a later card may add the
  link only with its own decision record).
- **`B-03-01` — README drift deferred.** The README still describes `packages/fitness` as a
  placeholder and says "no training logic ships yet"; refreshing it here would force an
  authorized adaptation of `tests/phase-02/f11-readme-phase2-refresh/**`. Recommended default:
  defer to the Phase 4 card, which makes the second package real, and close it there.
- **DR-41 C/D — F02 inverse-tolerance correction (awareness, non-blocking).** The F02 card's
  `<= 0.05` VDOT round-trip bound is **arithmetically unattainable at 1 000 m** because
  `equivalentTime` returns whole seconds (a half second is worth ≈0.30 VDOT at 1 km/VDOT 50);
  PM replaced it with a **tolerance-free nearest-second criterion** (binding) plus per-distance
  bands (0.05 from 5 000 m up — unchanged; 0.10 at 1 000 m), and qualified the 48 h bracket
  endpoint (reachable only from ≈72.7 km up → asserted at 200 000 m; backlog **`B-03-03`**).
  Appendix C's own 0.05 tolerance is a **value** tolerance and is untouched; no higher spec is
  contradicted, so this is a recorded PM ruling, not an escalation. The owner may review it at the
  phase gate.
