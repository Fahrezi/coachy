# F06 — `volumeReadiness`: the +10 % weekly rule, the long-run ramp and the long-run share flag

## Goal
Answer the second half of §3.3's feasibility question: starting from the athlete's current weekly
distance and longest run, can they reach the template's peak weeks in the time available **without
breaking the +10 % weekly volume rule**? If not, report how many weeks are missing. The two-runs-a-
week case (the owner's) puts the long run at a large share of the weekly distance; §3.3 requires
that to be an **explicit template flag**, never a silent breach of the rule — so the function
reports the share, whether it exceeds the template's declared allowance, and lets the Phase 4
planner warn instead of quietly relaxing the rule.

## Spec References
- `COACH_APP_BUILD_PLAN_V2.md` §3.3: "Also check **volume and long-run readiness**: starting from
  the current weekly distance and longest run, with at most +10% weekly volume, can the user reach
  the template's peak weeks in the time available? If not, flag it and say how many weeks are
  missing. With only 2 runs per week, the long run is a large share of the weekly distance; the
  planner must allow this explicitly (a template flag), not silently break the 10% rule."
- `COACH_APP_BUILD_PLAN_V2.md` Phase 2 prompt: "and `volumeReadiness(profile,
  templateConstraints, weeksAvailable)` which checks the +10% weekly rule and the long-run ramp".
- `COACH_APP_BUILD_PLAN_V2.md` §4.1 (`Template.constraints`: `maxWeeklyIncreasePct: 10`,
  `allowLongRunShareAbove: 0.6`, `maxLongRunKm: 30`, `recoveryWeekEvery`, `recoveryWeekFactor`,
  `taperWeeks`; `progression.long: { startKm, peakKm: 30, stepKm: 1 }`), §4.2 step 3 ("obeying
  `maxWeeklyIncreasePct` (unless the template flag `allowLongRunShareAbove` justifies it)"), and
  Appendix B ("Long run: grow by about 1 km per week toward 30 km").
- `COACH_APP_BUILD_PLAN_V2.md` §3.1 (the profile inputs `longestRecentRunKm`, `avgWeeklyKm4w`,
  `runsPerWeek`) and Appendix A (owner: `longestRecentRunKm` 12, `avgWeeklyKm4w` 20, two runs a
  week).
- `docs/reports/decisions.md` **DR-38** item 4 (the caller passes the resolved peak week; the
  long-run share / template-flag semantics), **DR-37** (structural inputs, purity, integer weeks),
  **DR-39** (test layout).

## Requirements
- REQ-F06-1: `packages/fitness/src/volume.ts` exports the structural inputs
  `VolumeReadinessProfile = { avgWeeklyKm4w: number; longestRecentRunKm: number }` (a real
  `FitnessProfile` satisfies it without a cast) and
  `VolumeReadinessConstraints = { maxWeeklyIncreasePct: number; allowLongRunShareAbove: number;
  maxLongRunKm: number; peakWeeklyKm: number; peakLongRunKm: number; longRunStepKm: number }`
  (`maxWeeklyIncreasePct`, `allowLongRunShareAbove`, `maxLongRunKm` come straight from
  `Template.constraints`; `peakLongRunKm` from `Template.progression.long.peakKm`;
  `longRunStepKm` from `Template.progression.long.stepKm`; `peakWeeklyKm` is the peak-week volume
  the Phase 4 caller resolves — DR-38 item 4).
- REQ-F06-2: `volumeReadiness(profile: VolumeReadinessProfile, templateConstraints:
  VolumeReadinessConstraints, weeksAvailable: number): VolumeReadiness` — the prompt's three
  parameters, no config parameter.
- REQ-F06-3: weekly volume ramp (the **+10 % rule**):
  `weeksNeededVolume = ceil(ln(peakWeeklyKm / avgWeeklyKm4w) / ln(1 + maxWeeklyIncreasePct / 100))`,
  and `0` when `peakWeeklyKm <= avgWeeklyKm4w` (nothing to grow). `volumeReady =
  weeksNeededVolume <= weeksAvailable`.
- REQ-F06-4: long-run ramp: `weeksNeededLongRun = ceil((peakLongRunKm - longestRecentRunKm) /
  longRunStepKm)`, and `0` when `peakLongRunKm <= longestRecentRunKm`. `longRunReady =
  weeksNeededLongRun <= weeksAvailable`. The ramp is a **linear km-per-week** growth (the template's
  own `stepKm`, ~1 km/week per Appendix B), not a percentage — the +10 % rule governs the weekly
  total, not the long run.
- REQ-F06-5: reporting: `volumeMissingWeeks = max(0, weeksNeededVolume - weeksAvailable)`,
  `longRunMissingWeeks = max(0, weeksNeededLongRun - weeksAvailable)`,
  `missingWeeks = max(volumeMissingWeeks, longRunMissingWeeks)`, `ready = volumeReady &&
  longRunReady` (§3.3 "flag it and say how many weeks are missing").
- REQ-F06-6: long-run share and the template flag:
  `peakLongRunShare = round(peakLongRunKm / peakWeeklyKm, 3)` (half-up to 3 decimals);
  `longRunShareExceedsLimit = peakLongRunShare > allowLongRunShareAbove` (**strict**, so a share
  exactly at the declared allowance is not flagged); `longRunRampAllowed =
  longRunShareExceedsLimit` — i.e. the template's `allowLongRunShareAbove` is the declared
  allowance above which the template explicitly authorises the long-run ramp (§3.3/§4.2). This is
  **reported, never applied**: `ready` is unaffected by the flag, and the Phase 4 planner decides
  what to warn about (Scope Out).
- REQ-F06-7: the +10 % rule is never silently relaxed: a volume ramp that does not fit returns
  `volumeReady: false` with `volumeMissingWeeks > 0` **even when** `longRunRampAllowed` is true.
- REQ-F06-8: input guards — `RangeError` naming the value for non-finite or negative
  `avgWeeklyKm4w`/`longestRecentRunKm`/`maxLongRunKm`/`allowLongRunShareAbove`; `peakWeeklyKm <= 0`;
  `peakLongRunKm <= 0`; `peakLongRunKm > peakWeeklyKm` (a long run cannot be longer than the week);
  `maxWeeklyIncreasePct <= 0` **when** `peakWeeklyKm > avgWeeklyKm4w`; `longRunStepKm <= 0` **when**
  `peakLongRunKm > longestRecentRunKm`; `weeksAvailable` not a non-negative integer. No `NaN`, no
  `Infinity`, no negative week count.
- REQ-F06-9: purity/determinism as F01 (no clock, randomness, I/O, `any`); the module imports
  nothing (`config.ts` is not even needed — the thresholds come from the caller's constraints);
  no threshold literal and no `1.1`/`10` magic number in the module beyond the documented formula.
- REQ-F06-10: `src/index.ts` re-exports `volumeReadiness` and the three types; a colocated
  `src/volume.test.ts` covers the vectors and boundaries below.

## Scope In
- `packages/fitness/src/volume.ts`, `src/volume.test.ts`, the barrel lines (+ the three exported
  types).
- QA-owned: `tests/phase-03/f06-volume-readiness/**` and the exact `src` file-set extension
  **14 → 16** in `tests/f01/workspace-contract.test.mjs`.

## Scope Out
- Warning text, a compressed plan, dropping base weeks, choosing a recovery week, clamping to
  `weeks.min`/`weeks.max`, or any `Plan`/`PlanWeek` output → **Phase 4** (`generatePlan`).
- Computing `peakWeeklyKm` from the template's progressions (the caller resolves `startKm`/`peakKm`/
  `stepKm`, expressions and `runsPerWeek`) → **Phase 4**; this card takes the resolved numbers.
- Reading `FitnessProfile`/`Template` zod schemas or importing `@coach/shared` (DR-37: structural
  types).
- Injury history, experience, HR, strength days — §3.3's readiness check uses volume and the long
  run only; injury/experience flags belong to the Phase 8 rule engine.

## Interface Contract
```ts
// packages/fitness/src/volume.ts
export interface VolumeReadinessProfile {
  avgWeeklyKm4w: number;       // average weekly distance over the last 4 weeks, km
  longestRecentRunKm: number;  // longest run in the last 4 weeks, km
}

export interface VolumeReadinessConstraints {
  maxWeeklyIncreasePct: number;   // Template.constraints.maxWeeklyIncreasePct (10 in §4.1)
  allowLongRunShareAbove: number; // Template.constraints.allowLongRunShareAbove (0.6 in §4.1)
  maxLongRunKm: number;           // Template.constraints.maxLongRunKm (30 in §4.1)
  peakWeeklyKm: number;           // peak-week volume the caller resolved from the template
  peakLongRunKm: number;          // Template.progression.long.peakKm (30 in §4.1)
  longRunStepKm: number;          // Template.progression.long.stepKm (1 in §4.1/Appendix B)
}

export interface VolumeReadiness {
  ready: boolean;                 // volumeReady && longRunReady
  volumeReady: boolean;
  longRunReady: boolean;
  weeksNeededVolume: number;      // whole weeks, >= 0
  weeksNeededLongRun: number;
  volumeMissingWeeks: number;     // >= 0
  longRunMissingWeeks: number;
  missingWeeks: number;           // max of the two
  peakLongRunShare: number;       // 3 decimals
  longRunShareExceedsLimit: boolean; // strict >
  longRunRampAllowed: boolean;    // the §3.3 template flag (=== longRunShareExceedsLimit)
}

export function volumeReadiness(
  profile: VolumeReadinessProfile,
  templateConstraints: VolumeReadinessConstraints,
  weeksAvailable: number,
): VolumeReadiness;

// packages/fitness/src/index.ts  (added)
export { volumeReadiness } from './volume';
export type {
  VolumeReadiness, VolumeReadinessConstraints, VolumeReadinessProfile,
} from './volume';
```

## Allowed Files
- `packages/fitness/src/volume.ts`
- `packages/fitness/src/volume.test.ts`
- `packages/fitness/src/index.ts` (the added re-export lines)
- `packages/fitness/src/index.test.ts` (**additive only** — pre-authorized by **DR-41 A**'s forward
  rule: the exact runtime-surface array gains the single runtime name `volumeReadiness`; the
  `VolumeReadinessProfile`/`VolumeReadinessConstraints`/`VolumeReadiness` types are erased. The
  array stays an exact `toEqual` set; no other line of the file changes, nothing
  deleted/skipped/loosened)
- `docs/reports/phase-03/features/F06-volume-readiness-dev-report.md`

QA-owned only: `tests/f01/workspace-contract.test.mjs` (file set 14 → **16**),
`tests/phase-03/f06-volume-readiness/**`, `docs/reports/phase-03/features/F06-*-test-report.md`, **plus
the earlier point-in-time exact pins this feature invalidates** (amended at the F02 gate, **DR-42 D**
— the `D-01-F06-1` class, same rule as DR-40 (c) N4; additive extension only, every pin stays an exact
`deepStrictEqual`/`toEqual` set, nothing deleted/skipped/loosened): the exact flat `packages/fitness/src`
set **14 → 16** in `tests/phase-03/f01-package-skeleton-and-vdot/f01-package-contract.test.mjs` and in
every earlier `tests/phase-03/fNN-*/fNN-package-contract.test.mjs` (each suite's own `F0N_SRC_FILES`
array, plus its `length` assertion), and the exact runtime-surface array in
`tests/phase-03/f01-…/f01-barrel.acceptance.test.ts` and each earlier `tests/phase-03/fNN-…/` barrel
suite gains the single runtime name `volumeReadiness` (**eight** names at F06 — arithmetic corrected
at the F05 gate, DR-45 B). **Five** earlier suites are in the set at F06 (the F05 suite's
`F05_SRC_FILES` incl. its `length` assertion and `f05-barrel.acceptance.test.ts` join it).
`packages/fitness/src/index.test.ts` is developer-owned (already in Allowed Files above via DR-41 A's
forward rule); the erased types do not appear in that array.

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F06-1 | Owner scenario (§4.1 template values, Appendix A profile; `peakWeeklyKm` 44 = long 30 + quality 14): profile `{avgWeeklyKm4w: 20, longestRecentRunKm: 12}`, constraints `{maxWeeklyIncreasePct: 10, allowLongRunShareAbove: 0.6, maxLongRunKm: 30, peakWeeklyKm: 44, peakLongRunKm: 30, longRunStepKm: 1}`, `weeksAvailable: 30` → `weeksNeededVolume === 9`, `weeksNeededLongRun === 18`, both ready, `missingWeeks === 0`, `ready === true`, `peakLongRunShare === 0.682`, `longRunShareExceedsLimit === true`, `longRunRampAllowed === true` | QA owner-scenario test + colocated test |
| AC-F06-2 | The +10 % rule bites: the same inputs with `weeksAvailable: 8` → `volumeMissingWeeks === 1`, `longRunMissingWeeks === 10`, `missingWeeks === 10`, `ready === false` — and the result is **unchanged by** `longRunRampAllowed` being true (no silent relaxation); `weeksAvailable: 18` → `ready === true` | QA ramp + flag-interaction tests |
| AC-F06-3 | Boundaries: `peakWeeklyKm === avgWeeklyKm4w` → `weeksNeededVolume === 0`; `peakLongRunKm === longestRecentRunKm` → `weeksNeededLongRun === 0`; `weeksAvailable === weeksNeeded*` → ready; one week less → `missingWeeks === 1` on that side; `weeksAvailable: 0` → ready only when both needs are 0 (otherwise `missingWeeks` equals the larger need) | QA boundary tests |
| AC-F06-4 | Formula exactness on a QA-computed table: 20 → 40 km at 10 % → 8 weeks, at 20 % → 4 weeks; 20 → 25 km at 10 % → 3 weeks; 50 → 60 km at 10 % → 2 weeks; long run 12 → 30 km at `longRunStepKm` 1 → 18, at 2 → 9, at 0.5 → 36 | QA formula table |
| AC-F06-5 | Share edges: a share **exactly** equal to `allowLongRunShareAbove` (e.g. 30/50 with 0.6) → `longRunShareExceedsLimit === false`; 0.601 → `true`; `peakLongRunKm === peakWeeklyKm` (share 1) → `true`; `peakLongRunKm > peakWeeklyKm` → `RangeError` | QA share tests |
| AC-F06-6 | Invalid input: `peakWeeklyKm` `0`/`-1`/`NaN`; negative or non-finite `avgWeeklyKm4w`, `longestRecentRunKm`, `maxLongRunKm`, `allowLongRunShareAbove`; `maxWeeklyIncreasePct` `0` while the volume target rises; `longRunStepKm` `0` while the long-run target rises; `weeksAvailable` `-1`/`1.5`/`NaN` → `RangeError` naming the argument; no `NaN`/`Infinity`/negative week count in a successful result | QA failure-mode tests |
| AC-F06-7 | Determinism, purity, immutability: identical output across two runs, four `NODE_ENV` values and `TZ=UTC` / `TZ=Australia/Sydney`; the two input objects are unchanged (deep-frozen fixtures); source scan shows no clock/randomness/I-O and no `@coach/`/`node:`/`zod` import; `volume.ts` imports no module of the package | QA source scan + environment matrix |
| AC-F06-8 | Barrel and package contract: `volumeReadiness` and the three types are reachable from `src/index.ts`; `packages/fitness/src` contains exactly **16** files; `package.json` still declares no dependencies; root gates green with measured counts (`pnpm lint` 0, `pnpm typecheck` **8** `Done`, `pnpm test` ×4 `NODE_ENV`, `pnpm format:check` 0, `pnpm build` = pinned baseline) | QA guard + command table |

## Required Test Coverage
- happy path: the owner scenario (AC-F06-1) plus a comfortable case (a high current volume, a short
  long run) that is ready with weeks to spare.
- boundaries: the AC-F06-3 set, the exact-share edge, `weeksAvailable` equal to each need, a peak
  week equal to the current week, a fractional `longRunStepKm` (0.5) and a large one (5).
- invalid input: the AC-F06-6 list, including the two conditional guards (`maxWeeklyIncreasePct` and
  `longRunStepKm` are only invalid when the corresponding target rises).
- failure modes: no division by zero (`avgWeeklyKm4w: 0` with a rising target is reported as
  `RangeError`, not `Infinity` weeks); no `NaN`; no negative counts.
- security/XSS: numbers only; no string is produced or interpreted.
- privacy invariants: no network, no storage, no `console.`, no clock — source scan.
- offline / 375 px: not applicable.

## Test-Only Requirements (QA-owned, PM-confirmed in DR-39)
`tests/f01/workspace-contract.test.mjs`: the `packages/fitness` exact `src` file set gains
`volume.ts` and `volume.test.ts` — **14 → 16** files (exact set), which completes the Phase 3
layout (`config`, `vdot`, `equivalent-time`, `paces`, `baseline`, `feasibility`, `volume` + their
colocated tests + `index.ts`/`index.test.ts`). Nothing else changes; QA reports the measured
`tests/f01` count and PM confirms the arithmetic at the gate.

## Risks / Notes
- **`avgWeeklyKm4w: 0`** (a brand-new runner with no four-week history) makes the volume formula
  divide by zero. The card resolves it as a `RangeError` (a caller bug: the profile's own bound
  allows 0, so Phase 4 must decide how to seed a starting volume) rather than inventing an
  infinite-weeks answer. Phase 4 may pre-process the profile with its own card + record.
- **`peakWeeklyKm` is not in `Template`** — the caller passes it (DR-38 item 4). The card's ACs fix
  the §4.1-derived value (44 km) explicitly, so the Phase 4 contract is unambiguous.
- The long-run share flag is **informational** here. If a later card wants `ready` to depend on it,
  that is a behavior change and needs its own record.
- `ceil` on a floating-point log can be off by one at exact powers (e.g. 20 → 40 at exactly
  7.2725… weeks is fine, but 20 → 22 at 10 % gives 1.0007 → 2). AC-F06-4 pins the exact cases; a
  tolerance-free integer comparison is what makes the result deterministic.
- The strict `>` on the share and the inclusive `<=` on `weeksAvailable` are both boundary choices;
  AC-F06-3/AC-F06-5 pin them so they cannot drift.
