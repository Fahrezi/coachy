# F04 — `generatePlan(template, profile, goal, vdotInfo, now)`

## Goal

Generate the whole `Plan` from a validated template plus the owner profile, goal and current VDOT:
weeks from `now` to the race, phase split, recovery weeks every 4th week, a taper at the end,
distances resolved from the progression under the +10 % weekly rule, paces resolved from the current
VDOT and blended toward the goal, sessions placed on the `weekPattern` days with strength days
added, tests placed (plus the stale-fitness 5K time trial in week 1) — and the four warnings.

## Spec References

- `COACH_APP_BUILD_PLAN_V2.md` §4.2 items 1-6 (start date, weeks + clamp + compressed/extra base
  weeks, phase split + recovery + taper, distance resolution under `maxWeeklyIncreasePct` and the
  long-run share flag, pace resolution with the linear VDOT blend "capped by the progression the
  user's VDOT trend supports", session/strength/test placement incl. the week-1 5K time trial when
  stale, the `Plan` output fields), §4.3 (what a rebaseline consumes), §3.2 (pace fractions via
  `packages/fitness`), §3.3 (the +10 % rule, the long-run share flag, the 0.10-0.30 rate table),
  Appendix A (owner profile; expected VDOT 29.7, `stale`, `ambitious`, 5K TT week 1), Appendix B
  (Saturday quality, Sunday long, quality types by phase, +1 km/week long run to 30 km, 70 %
  recovery week every 4th week, 8 km marathon-pace finish in peak, 3-week taper, half test at 55 %,
  strength A/B/C on Mon/Wed/Thu), Appendix C (paces at VDOT 29.7 / 37.9).
- Phase 3 prompt test list (≈30 weeks, Saturday quality, Sunday long, volume ≤ +10 % except where
  allowed, recovery every 4th week, taper last, all pace tokens resolve to numbers).
- `docs/reports/decisions.md` **DR-50 §A5-§A8** (the PM defaults below), DR-37 (`RangeError`
  fail-closed), DR-44 C (integer calendar math), DR-49, DR-51.
- `packages/fitness` public API (never re-implemented): `trainingPaces`, `equivalentTime`,
  `vdotFromResult`, `volumeReadiness`, `selectBaselineVdot`, `smoothVdot`, `feasibility`,
  `FITNESS_CONFIG`.

## Requirements

- REQ-F04-1: `generatePlan(template, profile, goal, vdotInfo, now)` in
  `packages/planner/src/generate-plan.ts` returns `{ plan, warnings }`. Input types are **structural**
  so a real `FitnessProfile` / `Goal` satisfies them without a cast:
  `FitnessProfileLike = { longestRecentRunKm; avgWeeklyKm4w; runsPerWeek; runDays; strengthDays }`,
  `GoalLike = { distance_m; time_s; raceDate }`, `VdotInfo = { currentVdot; confidence:
  'measured' | 'stale' }`. `now` is a **local calendar date** (`YYYY-MM-DD`, `isValidLocalDate`).
  Invalid inputs fail closed with a `RangeError` naming the argument and the received value
  (`template` shape, `now`, `raceDate`, `currentVdot > 0` finite, `time_s`, `distance_m`,
  `avgWeeklyKm4w ≥ 0`, `longestRecentRunKm ≥ 0`); the checker uses `typeof` before interpolating
  (`B-03-06` lesson). The inputs are never mutated.
- REQ-F04-2: **Weeks.** `startMonday = mondayOfWeek(now)` if `now` is a Monday, otherwise
  `mondayOfWeek(now) + 7 days` (pure integer day arithmetic); `raceWeekMonday =
  mondayOfWeek(goal.raceDate)`; `available = weeksBetween(startMonday, raceWeekMonday) + 1` (the
  race week is included). `totalWeeks = clamp(available, weeks.min, weeks.max)`.
  `available < 1` → `RangeError` (the race is in the past or before the first week).
  `available < weeks.min` → the plan has **`available` weeks** (base weeks dropped first) and the
  warning `compressed_plan`. `available > weeks.max` → the plan has `weeks.max` weeks ending at the
  race week, the earliest weeks being additional easy `base` weeks; **no warning**. Week 1 starts on
  `startMonday`; week `n` starts `7 × (n − 1)` days later; `PlanWeek.startDate` is that Monday.
- REQ-F04-3: **Phases, recovery, taper.** The last `constraints.taperWeeks` weeks are `taper`. The
  remaining `R = totalWeeks − taperWeeks` weeks are split over the non-taper template phases in
  declaration order by their fractions (proportional allocation, largest-remainder, deterministic;
  a phase whose fraction is `0` gets 0 weeks; every positive-fraction phase gets ≥ 1 week when `R`
  allows). `PlanWeek.phase` is the assigned phase (`base|build|peak|taper`). Recovery weeks: every
  `recoveryWeekEvery`-th week counting from week 1 (`weekNo % recoveryWeekEvery === 0`), **never a
  taper week**; `isRecovery: true` and that week's run distances are scaled by
  `recoveryWeekFactor` (rounded half-up to 0.1 km, never below 0.1 km).
  **Recovery base (clarified at the rework-1 gate, DR-58; AC-F04-4 / AC-F04-13):** the base of that
  scale is the nearest earlier week **P** with `isRecovery === false`, measured on **P's delivered
  template-derived run sessions** (`templateSessionId !== null`) — not on the recovery week's own
  ramped targets and not on P's slot targets. Fixed test / time-trial sessions
  (`templateSessionId === null`, `slot !== 'strength'`) are excluded: REQ-F04-9 fixes their
  `distance_m`, so they can be neither scaled nor re-introduced. A slot P did not deliver as a
  template session (its quality day carried a test or the stale week-1 5K TT) is **not** re-added on
  top of the scale: the recovery week still carries one quality and one long session (AC-F04-2) and
  its total is reconciled down to `base(P) × recoveryWeekFactor`. Per-segment rounding must not
  accumulate — the residual goes to the last variable segment so the week lands on the 0.1 km grid.
- REQ-F04-4: **Distances.** Long-run target for week `w`: start at `progression.long.startKm`
  (a number, or the F02 expression evaluated over the profile variables, rounded half-up to 0.1 km),
  then grow by `progression.long.stepKm` per progression week toward `progression.long.peakKm`
  (never exceeding it, never exceeding `constraints.maxLongRunKm`); `stepKm === 0` holds the start
  value (no ramp, no division by zero). Quality target: `progression.quality.startKm` → `peakKm`
  with the same rule (`stepKm` optional, `0`/absent holds the start value). A `progress` segment
  distance is that week's slot target; `progress-<N>` is `max(0.1, target − N)`; `fill` is the
  remaining km of the session after the fixed segments (never below 0.1 km). A recovery week's
  targets are multiplied by `recoveryWeekFactor` **after** the ramp.
- REQ-F04-5: **Weekly volume rule.** `PlanWeek.plannedKm` is the sum of the week's run-session
  `plannedDistanceM` divided by 1000, rounded half-up to 0.1 km. Two consecutive non-recovery weeks
  may not rise by more than `constraints.maxWeeklyIncreasePct` — the +10 % rule is enforced while
  the ramp is built (a required rise the template's step asks for but the cap forbids is achieved by
  holding/adjusting the targets rather than by exceeding the cap); the allowed exceptions are
  (a) the return from a recovery week to the prior level and (b) a rise justified by the template's
  long-run share flag (`constraints.allowLongRunShareAbove`) and **(c) a rise attributable to a
  template-declared fixed test / time-trial distance** (`tests[].distance_m`, and the stale week-1
  5K TT) — added at the rework-1 gate, DR-58, with two bounds that are part of the rule:
  (c1) the cap still applies to everything the planner chooses,
  `plannedKm(w) − fixedTestKm(w) ≤ maxWeeklyIncreasePct/100 × plannedKm(prev non-recovery week) + 0.11`;
  (c2) `plannedKm(w) ≤ cap × plannedKm(prev) + fixedTestKm(w) + 0.11` — the week may exceed the cap
  by at most the fixed distance itself. **Shrink first:** the shrinkable run sessions (long run, then
  quality, 0.1 km steps) are reduced toward the 0.1 km floor and the shrink **stops as soon as the
  week fits**; only when the floor is reached and the week still cannot fit may (c) be used. A
  planner-caused overshoot is always a violation. No fifth warning code (spike signalling is Phase 8
  rule R01, backlog `B-04-09`). Strength sessions contribute 0 km.
  **Clarified at the gate round 2 (DR-59; AC-F04-14):** "the floor" is the **reachable** minimum
  (0.1 km for a pure `fill`/`progress` session, more when the session's own template-declared fixed
  segments bind), "fits" is the **(c1)** test, and the shrink stops at the first point where the week
  fits — a week whose template targets already satisfy (c1)/(c2) is **not** shrunk further, and no
  session is ever shrunk below the template's own declared segments.
- REQ-F04-6: **Paces and tokens.** Every `PlannedTarget.label` is the **source pace token string
  including its optional `±N s` offset** exactly as the template spelled it (`easy_slow`,
  `threshold+5s`, `marathon-10s`, `goal`, `current_race`; it parses via `parsePaceToken` and is
  ≤ 50 chars) so a later `rebaselinePlan` (F06) can re-resolve it without the template; the eight
  bases are the `PLANNER_LIMITS.paceTokens`. `paceSecPerKm` is an integer in `[1, 3600]` (half-up
  rounding). Resolution for week `w` from the week's effective VDOT
  `v(w)`: `easy_slow|easy_fast|marathon|threshold|interval|rep` → `trainingPaces(v(w))` fields
  (`easySlow`, `easyFast`, `marathon`, `threshold`, `interval`, `repetition`); `goal` →
  `roundHalfUp(goal.time_s / (goal.distance_m / 1000))`; `current_race` →
  `roundHalfUp(equivalentTime(v(w), template.target.distance_m) / (template.target.distance_m /
  1000))`. A token's `+Ns` / `-Ns` offset adds/subtracts those seconds. A resolved pace outside
  `[1, 3600]` → `RangeError` (no clamp). `equivalentTime`'s own `RangeError` propagates untouched
  (no clamp, no second bisection — `B-03-03`).
- REQ-F04-7: **VDOT blend (PM default, DR-50 §A6).** `goalVdot = vdotFromResult(goal.distance_m,
  goal.time_s)`. For week `w` (`1..totalWeeks`) the target line is
  `currentVdot + (goalVdot − currentVdot) × (w − 1) / max(1, totalWeeks − 1)` when
  `goalVdot > currentVdot`; the effective VDOT is `min(targetLine, currentVdot +
  FITNESS_CONFIG.realisticMaxRate × (w − 1))` — i.e. the linear blend capped by the fitness model's
  own realistic rate. When `goalVdot ≤ currentVdot` the effective VDOT stays `currentVdot` for every
  week (no invented decline). Early weeks therefore use current fitness; the race week uses the
  capped goal fitness.
- REQ-F04-8: **Sessions.** For a week of phase `p`: the **quality** slot takes a template session
  with `slot === 'quality'` and `phase === p`, choosing deterministically by cycling over the
  matching sessions with the week's index inside its phase (`index % count`); the **long** slot
  likewise from `slot === 'long'`. Each template session becomes one `PlannedSession`:
  `day = weekPattern.quality | weekPattern.long`, `date` = that weekday's date inside the week
  (Monday-based weekday index), `slot`, `kind` = the template session `kind`, `title` = a fixed
  English label built from the kind and the distance (`"<kind> <km> km"`, ≤ 200 chars, no user
  text), `plannedDistanceM` = the session's resolved km × 1000 (rounded half-up to whole meters),
  `targets` = one `PlannedTarget` per distinct pace token string used by its segments (label =
  that source string, REQ-F04-6; declaration order,
  ≤ 10, no duplicates), `strengthTemplate: null`, `templateSessionId` = the template session `id`.
  Strength: one session per weekday in `profile.strengthDays`, in the given order, skipping any day
  that already carries a run session in that week; template = `'A'`, `'B'`, `'C'` by position
  (index 0/1/2, cycling beyond 2); `slot: 'strength'`, `kind: 'strength'`, `title: 'Strength <X>'`,
  `plannedDistanceM: 0`, `targets: []`, `templateSessionId: null`.
- REQ-F04-9: **Tests.** Each `template.tests[]` entry becomes one extra `PlannedSession` in the
  resolved week: an integer `week` is that week number (clamped to `totalWeeks`); a `fraction:<f>`
  string resolves to `max(1, min(totalWeeks, roundHalfUp(f × totalWeeks)))`. `day =
  weekPattern.quality`, `slot: 'quality'`, `kind` = the test `kind`, `title` = the test `label`,
  `plannedDistanceM` = `distance_m`, `targets` = one `goal` target (if the test distance equals the
  goal distance) or one `current_race` target, `strengthTemplate: null`, `templateSessionId: null`.
  When `vdotInfo.confidence === 'stale'` the planner adds a **5K time trial in week 1**
  (`kind: 'time_trial'`, `title: '5K time trial'`, `plannedDistanceM: 5000`, one `current_race`
  target, on the quality day), **replacing** the week-1 quality session, and emits `stale_fitness`.
  When the quality day of a week already carries a test, the template quality session is dropped for
  that week (one session per day). At most `14` sessions per week (schema bound) — handled
  deterministically (strength sessions beyond the bound are not added).
- REQ-F04-10: **Output `Plan`** (validated with `planSchema.parse` before returning — a planner bug
  fails closed): `id` = a deterministic ULID, `schemaVersion: 1`, `createdAt` = `updatedAt` =
  `${now}T00:00:00.000Z`, `deletedAt: null`, `templateId: template.id`, `version: 1`,
  `inputHash` = a deterministic pure hash (≤ 128 chars, e.g. `fnv1a32:<8 hex>` over the canonical
  JSON of `{ template.id, profile fields, goal, vdotInfo, now }` — no crypto import), and `weeks`.
  `PlannedSession.id` is a deterministic ULID derived from `inputHash` + `weekNo` + `day` + `slot`
  (via `createUlid` from `@coach/shared` with seeded bytes) so the whole plan is byte-identical for
  identical inputs — no clock, no randomness, no I/O.
- REQ-F04-11: **Warnings** — `PlanWarning = { code; message; weekNo? }`, deterministic order,
  fixed English messages (no user text): `compressed_plan` (when REQ-F04-2 drops base weeks),
  `stale_fitness` (when the week-1 time trial is added), `long_run_share_above_limit` (when the
  peak-week long-run share exceeds `constraints.allowLongRunShareAbove`, computed through
  `volumeReadiness` with the resolved `peakWeeklyKm` / `peakLongRunKm`), `volume_ramp_unreachable`
  (when `volumeReadiness` reports `volumeMissingWeeks > 0` or `longRunMissingWeeks > 0`, i.e. the
  +10 % rule or the long-run step cannot reach the peak inside the plan's weeks). `volumeReadiness`
  is called with **non-degenerate** inputs (DR-50 §A7 / `B-03-11`): `avgWeeklyKm4w` = `max(profile.
  avgWeeklyKm4w, week-1 planned km)` so a brand-new runner never passes `0`; `peakWeeklyKm` = the
  plan's peak week (≥ that average); `peakLongRunKm` = the plan's peak long run; `longRunStepKm` =
  `progression.long.stepKm` when it is `> 0`, else `peakLongRunKm = the held start value` (no zero
  divisor); `maxWeeklyIncreasePct === 0` → a needed rise is reported as `volume_ramp_unreachable`
  **without** calling the model. The planner never clamps on the model's behalf and lets a
  `RangeError` from `volumeReadiness` propagate (it is a caller bug).
- REQ-F04-12: Purity + boundary: imports only `@coach/shared`, `@coach/fitness`, relative modules and
  (tests only) `vitest`; no `zod` import, no `node:`, no `console.`, no `eval`, no `new Function`,
  no `Date.now`, no `new Date`, no `Math.random`, no `fetch`. The barrel gains `generatePlan` + the
  type exports (`VdotInfo`, `PlanWarning`, `PlanWarningCode`, `FitnessProfileLike`, `GoalLike`,
  `GeneratePlanResult`).

## Scope In

- `packages/planner/src/generate-plan.ts` (+ colocated `generate-plan.test.ts`), the `src/index.ts`
  re-export lines, `src/index.test.ts` additive names.

## Scope Out

- The built-in template files (F05), `diffPlans`/`rebaselinePlan` (F06), README (F07). No change to
  `packages/shared`, `packages/fitness`, `templates/**` or any `tests/**` file.

## Interface Contract

```ts
export interface VdotInfo { currentVdot: number; confidence: 'measured' | 'stale' }
export interface FitnessProfileLike {
  longestRecentRunKm: number; avgWeeklyKm4w: number; runsPerWeek: number;
  runDays: readonly string[]; strengthDays: readonly string[];
}
export interface GoalLike { distance_m: number; time_s: number; raceDate: string }
export type PlanWarningCode = 'compressed_plan' | 'stale_fitness'
  | 'long_run_share_above_limit' | 'volume_ramp_unreachable';
export interface PlanWarning { code: PlanWarningCode; message: string; weekNo?: number }
export interface GeneratePlanResult { plan: Plan; warnings: PlanWarning[] }
export function generatePlan(
  template: Template, profile: FitnessProfileLike, goal: GoalLike,
  vdotInfo: VdotInfo, now: string,
): GeneratePlanResult;
```

## Allowed Files

Developer:

- `packages/planner/src/generate-plan.ts`, `packages/planner/src/generate-plan.test.ts`
- `packages/planner/src/index.ts`, `packages/planner/src/index.test.ts`
- `docs/reports/phase-04/features/F04-generate-plan-dev-report.md`

**QA-only (pre-authorized, DR-51):** `tests/f01/workspace-contract.test.mjs` — planner exact `src`
set **10 → 12** files (`generate-plan{,.test}.ts`), additive and exact. `tests/phase-04/f04-*` is
QA's own suite; the owner-plan snapshot belongs to F05.

**QA-only (standing rule, DR-53 C — added at the F02 gate-prep):** the F01 phase-04 suite carries the
same point-in-time facts and **must** be extended in this feature's QA pass, additively and exactly,
nothing removed or lowered:

- `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-package-and-purity.test.ts` — exact
  `SRC_FILES` **8 → 12** (both usage arms, still a flat exact `toEqual` set).
- `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-barrel.test.ts` — exact runtime
  surface **4 → 7** names, per this card's REQ/Interface Contract enumeration.
- `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-guard-bite.test.ts` — title/comment
  text only ("eight-file pin" → "twelve-file pin"); assertions unchanged.

**QA-only (standing rule, DR-55 — added at the F03 QA authorization; supersedes the DR-53 C
enumeration):** **every** earlier phase-04 QA pin file is in scope for this feature's QA pass —
`tests/phase-04/f01-…/**`, `tests/phase-04/f02-…/**`, `tests/phase-04/f03-…/**` and, going forward,
`tests/phase-0N/f0M-…/**` for every `M < N` — because each carries the same point-in-time facts this
feature invalidates. QA may extend them **additively, exactly and strictly, without another PM round
trip**, under all five of: **(1) exact sets** — each exact `SRC_FILES` / `src` set /
`PRODUCTION_MODULES` / `COLOCATED_TEST_FILES` / `ALLOWED_PRODUCTION_PATHS` / `RUNTIME_SURFACE` /
barrel array extended to the exact post-feature list, still a flat exact `toEqual` / `deepStrictEqual`
/ `length` pin, never a wildcard, `>=`, "contains at least", or a set derived from the filesystem or
from the module's own exports; **(2) no deletions, skips or loosening** — nothing deleted,
`skip`/`todo`/`only`, early-returned or swallowed, no tolerance/threshold/timeout change, no allowlist
widened beyond this card's enumerated paths, and no assertion that is not a point-in-time fact
touched; **(3) pin new symbols** — every runtime symbol this card's Interface Contract enumerates
added to every exact surface/barrel array, every new file to every exact file set; **(4) preserve bite
controls** — every negative control, bad sample and guard-bite/mutant proof kept and still biting on a
removed **or** extra entry; **(5) report diffs** — the QA test report lists each edited file with the
before → after value per assertion and states that (1)-(4) hold, and the PM gate reviews that diff.
Anything that cannot be done under (1)-(4) — a genuine loosening, a production-behaviour dispute, or a
red caused by delivered code — is **not** edited: QA **stops and reports** it. Production code,
`tests/f01/**`, `tests/f02…f07/**`, `tests/f04/**`, `tests/phase-02/**`, `tests/phase-03/**`, the F05
snapshot (regenerated only under this card's/F06's own terms, with the reason recorded in the gate) and
every AC/tolerance/threshold are **out of scope**.

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F04-1 | With the Appendix A profile, a valid template, `now = '2026-11-23'` and `raceDate = '2027-06-20'` the plan has **30 weeks** starting Monday `2026-11-23` and ending with the race week `2027-06-14`; `planSchema.safeParse(plan).success === true`; the same inputs give a byte-identical plan | QA (`f04`) |
| AC-F04-2 | Every week carries one `quality` session on `weekPattern.quality` (Saturday) and one `long` session on `weekPattern.long` (Sunday), except a week whose quality day is replaced by a test/5K TT (still exactly one session on that day) | QA |
| AC-F04-3 | No two consecutive non-recovery weeks rise by more than `maxWeeklyIncreasePct` (+10 %) in `plannedKm`, except the return from a recovery week, a rise justified by the long-run share flag, and — since the rework-1 gate (DR-58) — exception **(c)**: a rise attributable to a template-declared fixed test/time-trial distance, bounded by REQ-F04-5 (c1) `plannedKm − fixedTestKm ≤ cap × prev + 0.11` and (c2) `plannedKm ≤ cap × prev + fixedTestKm + 0.11` — asserted over the owner plan, over a 500-case seeded grid, and over the fixed-test arm | QA |
| AC-F04-4 | Recovery weeks: `isRecovery === true` exactly at every `recoveryWeekEvery`-th week that is not a taper week; their `plannedKm` ≈ the previous non-recovery week × `recoveryWeekFactor` (within the 0.1 km rounding), where — since the rework-1 gate (DR-58) — the base is the previous non-recovery week's **delivered template-derived** run distance (fixed test/TT distances excluded, never scaled or re-introduced), and a recovery week never exceeds the week it recovers | QA |
| AC-F04-5 | Taper: the last `taperWeeks` weeks have `phase === 'taper'`, the plan ends exactly at the race week, and every earlier week has `base|build|peak` | QA |
| AC-F04-6 | All pace tokens resolve: every run session has ≥ 1 target, each `label` parses via `parsePaceToken` (token + optional offset, the template's own string), each `paceSecPerKm` is an integer in `[1, 3600]`; `trainingPaces(29.7)`-derived values appear at week 1 and the goal-line values at the race week; the VDOT blend is monotone non-decreasing within the realistic cap (`FITNESS_CONFIG.realisticMaxRate`) | QA |
| AC-F04-7 | Strength sessions: one per `profile.strengthDays` day that is not a run day, templates `A`/`B`/`C` by position, `plannedDistanceM === 0`, `targets === []`, `strengthTemplate` non-null (the shared cross-field rule holds) | QA |
| AC-F04-8 | Tests: the `fraction:0.55` half-marathon test lands in week `roundHalfUp(0.55 × totalWeeks)`; a `stale` VDOT adds the week-1 5K time trial (replacing the week-1 quality session) and emits `stale_fitness`; a `measured` VDOT adds no time trial | QA |
| AC-F04-9 | Warnings: `compressed_plan` when `available < weeks.min` (and the plan has `available` weeks), no warning when `available > weeks.max` (and the plan has `weeks.max` weeks, extra easy base weeks first); `long_run_share_above_limit` when the peak long-run share exceeds the template flag; `volume_ramp_unreachable` when the peak cannot be reached (incl. `maxWeeklyIncreasePct === 0`, `stepKm === 0` hold, a too-short plan, and a brand-new runner with `avgWeeklyKm4w === 0` — **no `RangeError` from `volumeReadiness`**, `B-03-11`) | QA |
| AC-F04-10 | Fail-closed inputs: invalid `now`, `raceDate` before the first week, `currentVdot` ≤ 0 / `NaN` / `Infinity`, `time_s`/`distance_m` non-positive, non-object casts, a `Symbol` cast → `RangeError` naming the argument and value (never `TypeError`); inputs not mutated | QA matrix |
| AC-F04-11 | Determinism and purity: 8-combination `NODE_ENV` × `TZ` byte-identity of `JSON.stringify(plan)`; purity scan over all planner `src` files (no `Date`, `Math.random`, `eval`, `Function`, `console.`, `node:`, `zod`, `fetch`); no `any` | QA |
| AC-F04-12 | Barrel gains `generatePlan` + the six types; `packages/planner/src/index.test.ts` runtime surface grows by exactly one name; `tests/f01` measured **78/78** after the additive `src`-set extension (78 measured at the F01 gate, DR-52 G) | `index.test.ts` + `tests/f01` |
| AC-F04-13 | Recovery reconciliation (added at the rework-1 gate, DR-58): for every generated plan, `scalable(recovery) ≈ base(previous non-recovery) × recoveryWeekFactor` within **0.11 km** in every case — same phase, phase boundary, and directly after a test/5K time-trial week; the recovery week still carries one quality and one long session (AC-F04-2); every run session stays ≥ 0.1 km; `plannedKm` stays `roundHalfUp(sum/1000)` to 0.1 km; the measured pins do not move (week 1 = 18.0, week 4 = 14.7, week-17 long 15.2, `longKm(recovery)` = `roundToTenth(longKm(P) × factor)`, `qualityKm(recovery)` = 4.2 where P has no test) | QA (`recoveryViolations` + the 500-case grid) |
| AC-F04-14 | Fixed-test carve-out (added at the rework-1 gate, DR-58; **floor clause clarified at the gate round 2, DR-59**): the +10 % cap holds on `plannedKm − fixedTestKm` (c1) and the week exceeds the cap by at most `fixedTestKm` (c2); when the shrink is required the other run sessions of that week are delivered at their **reachable minimum** (shrink long run then quality, 0.1 km steps, **stopping at the first point where (c1) holds**; a session is never shrunk below its template-declared fixed segments), so a template-declared fixed distance never lets the planner add volume of its own — a week whose template targets already satisfy (c1)/(c2) is **not** shrunk further (see §"Gate round 2", `B-04-11`); the four warning codes and their fixed messages are unchanged | QA (amended `volumeRuleViolations` + the shrink assertion + the bite controls) |

## Required Test Coverage

- happy path: the Appendix A owner scenario at `now = '2026-11-23'` (30 weeks); a 26-week horizon
  (`now = '2026-12-17'`); a template with two quality sessions per phase (cyclic choice).
- boundaries: `available` = `weeks.min − 1` (compressed), `weeks.min`, `weeks.max`,
  `weeks.max + 5` (extra base weeks), `available = 1`, `taperWeeks = 0`, `taperWeeks =
  weeks.max − 1`, `recoveryWeekEvery = 1`, `stepKm = 0`, `maxWeeklyIncreasePct = 0`, a template
  whose tests land in week 1 and week `totalWeeks`.
- invalid input: every input field one at a time (bad `now`, bad `raceDate`, `0`/negative/`NaN`/
  `Infinity` VDOT, negative profile km, `null`/`undefined`/`Symbol` casts, a template that is not a
  `Template`).
- failure modes: `volumeReadiness` degenerate inputs avoided (brand-new runner `avgWeeklyKm4w = 0`);
  a genuine model `RangeError` propagates; the output `planSchema` check; `MAX_SESSIONS_PER_WEEK`
  overflow handled.
- security/XSS: template strings appear only inside `title`/`kind`/`label` as data (no HTML, no
  eval); a `<script>` label stays a plain string; fixed warning messages carry no user text.
- privacy invariants: no I/O, no network, no logging, no clock, no randomness.
- offline / 375 px: not applicable (no UI).

## Risks / Notes

- The exact per-week distances and paces are the delivered implementation's choice within
  REQ-F04-2…REQ-F04-11; the F05 snapshot locks them. QA asserts the **invariants** in this card, not
  a PM-authored table (no invented numbers in the card).
- The phase allocation, the blend cap and the recovery-week rule are PM defaults (DR-50 §A5); if
  the owner or QA finds a contradicting reading of §4.2, it is a defect report and the phase
  escalates rather than silently changing an AC.
- `volumeReadiness` is fail-closed since Phase 3 F06: the planner must never feed it `0`, a
  collapsing `maxWeeklyIncreasePct`, or a zero step (`B-03-11`, DR-50 §A7).
- `equivalentTime` may throw for unphysical inputs; the planner lets it propagate (no clamp —
  `B-03-03`).
- Performance: a 40-week, 14-session-per-week plan is ~500 sessions — the generator must stay
  linear (no re-validating the plan per week; one `planSchema.parse` at the end).

## Rework 1 (SEND BACK at the F04 gate — DR-58, 2026-12-17)

QA verdict **FAIL**, **0 blocker / 2 major / 0 minor**; AC-F04-1, 2, 5, 6, 7, 8, 9, 10, 11, 12 PASS;
**AC-F04-3 / AC-F04-4 FAIL**. Gate and full reasoning:
`features/F04-generate-plan-gate.md` (§2 R-01, §3 R-02, §5 closure, §4 QA re-baseline
authorization).

**Developer Allowed Files (this rework only):**
`packages/planner/src/generate-plan.ts`, `packages/planner/src/generate-plan.test.ts`, and the dev
report's `## Rework 1` section. **Out of scope:** `packages/planner/src/index.ts`,
`index.test.ts`, `config.ts` (no new `PLANNER_LIMITS` key, no fifth warning code), `parse-template.ts`,
everything under `tests/**`, and every other package.

**R-01 (`D-04-F04-1`, AC-F04-4 / REQ-F04-3 / AC-F04-13).** Derive a recovery week from the previous
non-recovery week's **delivered template-derived** run distance (`templateSessionId !== null`), exclude
fixed test/TT distances (never scaled, never re-introduced), reconcile the week total to the 0.1 km grid
at the last variable segment, and hit `|scalable(recovery) − base(P) × factor| ≤ 0.11 km` in every case
(same phase, phase boundary, after a test/TT week). Factor, tolerance, floors, session selection,
`plannedKm` definition and determinism unchanged; no new export/file/signature (`src` **12**, runtime
surface **7**).

**R-02 (`D-04-F04-2`, AC-F04-3 / REQ-F04-5 / AC-F04-14).** The +10 % cap applies to
`plannedKm − fixedTestKm` (c1), the week may exceed it by at most `fixedTestKm` (c2), and
`shrinkWeekToCap` must shrink the shrinkable sessions to the **0.1 km floor** (stopping as soon as the
week fits) instead of keeping the template targets — the QA fixture must yield week 6 = 26.0 + 0.1 =
**26.1 km**, not 44.0. The two original exceptions, the four warning codes, the shrink order and the
0.1 km floor are unchanged.

**Preserved pins (must stay green, measured):** week 1 = 18.0, week 4 = 14.7, week-17 long run = 15.2,
`longKm(recovery) = roundToTenth(longKm(P) × factor)`, `qualityKm(recovery)` = 4.2 where P has no test,
every other week of the default plan and of the QA fixtures unchanged, and the dev-side stricter rule
that compares a post-recovery week with the previous **non-recovery** week.

**Stop-and-report:** if a template shape makes R-01's equality or the 0.1 km floors arithmetically
unreachable, stop and report the fixture — do not clamp the factor and do not deviate silently.

## Gate round 2 — ACCEPT at rework loop 1 (DR-59, 2026-12-17)

QA round 2: **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor** (`D-04-F04-3`), **AC-F04-1 …
AC-F04-14 PASS**; gate `features/F04-generate-plan-gate.md` §R2. `D-04-F04-1` and `D-04-F04-2` are
**CLOSED**; rework loop **1/3** is spent and closed. **No rework loop 2, no code change, no test
change at this gate.**

**The one ruling (PM):** `D-04-F04-3` — the "retained class" of `shrinkWeekToCap` (a template session
whose own fixed segments hold it above 0.1 km keeps the template targets when the floor build still
exceeds the cap: `stepKm = 0` week 17 **34.1 km / long 13.0**, `40 km test` week 17 **69.0 / long
29.0**) — is **ACCEPTED as a clarification**, not fixed. Both amended bounds hold in that class
(c1 `13.0 ≤ 20.9` and `29.0 ≤ 36.3`; c2 `34.1 ≤ 42.11` and `69.0 ≤ 76.41`), the shrink **stops as soon
as the week fits**, and the 0.1 km floor read literally would (a) contradict that stop rule,
(b) require 4.1 km where the template declared 13 km, and (c) contradict AC-F04-13's own pinned
default-plan week 17 (long **15.2** km — the same fixture shape). AC-F04-14's floor clause therefore
means the **reachable** minimum, reached only while the week does not fit (see REQ-F04-5's
clarification above). Nothing binding moved: the cap, (c1), (c2), the 0.11 km tolerance, the 0.1 km
floors, the two original exceptions, the four warning codes and the 26 km arm (`26.1`, floor list,
`fixedTestKm 26.0`, `≤ 26.2`, both bite controls) are byte-unchanged, and a planner-caused overshoot
is still a violation. Residual scope → backlog **`B-04-11`** (non-blocking; owner: the owner at the
Phase 04 review, or a later planner/hardening card).

**Measured (QA round 2):** F04 suite **11 files / 217 tests** green ×3; phase-04 runner **34 files /
837 tests** green ×3; `pnpm test` **61 files / 1844 tests** ×4 `NODE_ENV` (planner **6 / 359**);
install/lint/format 0; `pnpm typecheck` **8** `Done`; `pnpm build` = pinned baseline; `tests/f01`
**78/78**, `tests/f04` **121/121**, `tests/f05` **89/89**, `tests/f02` 38/38, `tests/f03…f07`
**398/398** sequential; `tests/phase-02` **265/265** zero `not ok` + isolated **47 / 2371**; isolated
Phase 03 **44 / 742** + `node --test` **71 suites / 207 tests** zero `not ok`. Surface: `src` **12**
files, runtime surface **7** names, no new export/file/signature/`PLANNER_LIMITS` key, no fifth
warning code, `tests/**` untouched by the developer. **`B-04-10`: F04 commit AUTHORIZED**
(`phase-04: generate plan [F04]`, explicit paths only, never `git add -A`) + QA fresh-clone re-check.

