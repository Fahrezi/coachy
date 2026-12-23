# Phase 08 Plan — rule engine, adjustment pipeline, 7D review rules

## Goal

Turn `packages/coach-engine` into the pure browser rule engine: `evaluate(newActivity, context)` over
R01–R14 (build plan Phase 8), the pure adjustment pipeline (`proposeAdjustment`, `validateAdjustment`,
`applyAdjustment` with diff + undo, hard guardrails) from Addendum 11C non-AI parts, and Review 7D —
readiness status (§6.1), rules R15–R22 (§6.2), strength adjustment types, and the R10 next-day-soreness
update. No AI, no UI, no network, no clock, no unseeded randomness.

## Spec Sources

- `COACH_APP_BUILD_PLAN_V2.md` — Phase 8 (lines 495–523): `evaluate`, context shape, R01–R14, guardrails,
  rule tests + 10,000-case property test, determinism.
- `COACH_APP_REVIEW_SPEC.md` — §2.3 tip table, §6.1 readiness, §6.2 R15–R22 + R10 update + strength
  guardrails, §6.3 `REVIEW_CONFIG`, §7 Phase 7D (lines 303–315).
- `COACH_APP_AI_COACH_ADDENDUM.md` — Phase 11C (lines 313–324) non-AI parts: `applyAdjustment`, action
  types, past sessions frozen, next-14-day horizon, weekly +10%, race date, one adjustment per week unless
  red.
- `COACH_APP_ROADMAP.md` §2 (phase 8 row), §3 (adjustment pipeline, `proposeAdjustment`, `source`).
- `docs/workflow/TIMELINE.md` — phase 8 (v2 Phase 8 + Addendum 11C non-AI + Review 7D, DR-02; 11 h shared
  with phase 10).
- Decisions in force: DR-02 (7D after phase 8), DR-30 (`ReviewConfig` literal typing), DR-38 (date/paces
  defaults), DR-50 (planner defaults), DR-58 (fail-closed threshold rules), DR-65 (no unnecessary links),
  DR-83…DR-94 (Phase 7 scope, guard-pin discipline).
- `docs/reports/phase-08/execution-rules.md` — max 4 cards, time-log discipline, QA caps, parallel test
  authoring, one guard re-pin pass, one fresh clone + full regression at phase end.

## Scope In

- `packages/coach-engine`: package contract (`exports`, workspace links), frozen `ENGINE_CONFIG`, pure
  types, adjustment pipeline, 22 rule files (R01–R14, R15–R22), readiness, `evaluate`, property/determinism
  tests.
- `packages/shared/src/domain/adjustment.ts`: extend `adjustmentTypeSchema` with the Review/addendum
  adjustment types (no new file, no new export symbol).
- Narrow `README.md` refresh for the coach-engine placeholder → real package fact.
- `pnpm-lock.yaml` coach-engine importer only (workspace links).

## Scope Out

- No AI (`packages/agent`, CoachOutput, gateway), no UI, no routes/nav, no network, no Strava.
- No new route or component in `apps/web`; 7E dashboard/Advice display is Phase 9.
- No new external dependency; no new dependency in any other package.
- No mutation testing, no timezone matrix, no per-feature fresh clone or full gauntlet.
- No change to `packages/fitness`, `packages/planner`, `packages/storage`, `apps/**`, `db/`, `templates/`.

## Feature List

| Id | Feature | Allowed files | Depends on |
|---|---|---|---|
| F01 | Package foundation + adjustment pipeline + guardrails + shared adjustment types + README refresh | `packages/coach-engine/{package.json,src/{index,index.test,types,config,config.test,adjustment-propose,adjustment-propose.test,adjustment-validate,adjustment-validate.test,adjustment-apply,adjustment-apply.test}.ts}`, `packages/shared/src/domain/adjustment{.test}.ts`, `pnpm-lock.yaml`, `README.md` | none |
| F02 | Rules R01–R14, one file each with id/why/tests | `packages/coach-engine/src/rules/{r01-volume-jump … r14-stale-fitness}{,.test}.ts`, `packages/coach-engine/src/rules/rule-helpers{,.test}.ts` (optional helper) | F01 |
| F03 | Readiness §6.1 + rules R15–R22 + R16 tip wiring + strength helpers; additive barrel export | `packages/coach-engine/src/readiness{,.test}.ts`, `packages/coach-engine/src/rules/{r15-pain-escalation … r22-low-feel-streak}{,.test}.ts`, `packages/coach-engine/src/rules/strength-helpers{,.test}.ts` (optional), `packages/coach-engine/src/index.ts`, `index.test.ts` | F01 |
| F04 | `evaluate` integration + rule registry/order + property/determinism acceptance + final barrel | `packages/coach-engine/src/evaluate{,.test}.ts`, `packages/coach-engine/src/rules/registry{,.test}.ts`, `packages/coach-engine/src/index.ts`, `index.test.ts` | F01–F03 |

QA test authoring runs in parallel with each developer build (`tests/phase-08/fNN-*/**`,
`tests/fixtures/phase-08/**`). One guard re-pin pass, one full Phase 01–08 regression and one fresh clone
after F04 (DR-98).

## Interface Contracts

### Context and result (F01, `src/types.ts`)

```ts
export type RuleSeverity = 'info' | 'warn' | 'alert';

export interface FitnessContext { baseline: BaselineVdot; paces: TrainingPaces }
export interface StrengthContext {
  sessions: readonly StrengthSession[];   // last 4 weeks
  reviews: readonly StrengthReview[];     // last 4 weeks
  followUps: readonly NextDayFollowUp[];  // last 4 weeks
}
export interface PastAdvice { ruleId: string; date: string; key: string | null }

export interface EvaluateContext {
  profile: FitnessProfile;
  goal: Goal;
  fitness: FitnessContext;
  plan: Plan;
  activities: readonly Activity[];   // last 12 weeks; any order, sorted deterministically inside
  strength: StrengthContext;         // last 4 weeks
  runReviews: readonly RunReview[];  // last 12 weeks
  recentAdvice?: readonly PastAdvice[]; // optional, for R16 cooldown
  now: string;                       // ISO-8601 instant with Z or ±HH:MM (shared isoDateTime grammar)
}

export interface EngineAdvice {
  ruleId: string; severity: RuleSeverity; message: string; why: string;
  date: string; plannedSessionId: string | null; activityId: string | null;
}
export interface AdjustmentDraft {
  type: AdjustmentType;
  params: Record<string, string | number | boolean | null>;
  reason: string;
  ruleId: string | null;
  source: 'engine';
  targetWeekNo: number | null;
  targetSessionId: string | null;
}
export interface RuleResult { advice: EngineAdvice[]; adjustments: AdjustmentDraft[] }
export interface Rule { id: string; code: string; why: string;
  evaluate(context: EvaluateContext, newActivity: Activity | null): RuleResult }
```

### Public API (`@coach/coach-engine` barrel)

- `evaluate(newActivity: Activity | null, context: EvaluateContext): { advice: EngineAdvice[]; adjustments: AdjustmentDraft[] }`
  — runs every rule in id order R01…R22, deterministic output order, never mutates inputs.
- `RULES`: readonly registry of all 22 rules (`id`, `code`, `why`, `evaluate`), id-ordered.
- `computeReadiness(context: EvaluateContext): ReadinessResult` — `{ status: 'green'|'amber'|'red'; reasons: ReadinessReason[] }`.
- `proposeAdjustment(input, context): { adjustment: AdjustmentDraft; validation: ValidationResult }`.
- `validateAdjustment(adjustment, context): ValidationResult` — `{ ok: boolean; violations: ValidationViolation[] }`.
- `applyAdjustment(plan, adjustment, context): AppliedAdjustment` — `{ plan, diff, previous, adjustment }`;
  throws `AdjustmentValidationError` (with `violations`) when validation fails.
- `undoAdjustment(applied: AppliedAdjustment): Plan` — returns a plan deep-equal to `applied.previous`.
- `ENGINE_CONFIG` — deep-frozen engine thresholds (reads review thresholds from shared `REVIEW_CONFIG`;
  never duplicates them).

`AdjustmentContext = EvaluateContext & { readiness: ReadinessResult; existingAdjustments: readonly Adjustment[]; template?: Template | null }`.

### Adjustment types (shared, F01)

`adjustmentTypeSchema` gains `swap_quality_for_easy`, `add_rest_day`, `extend_recovery`,
`strength_increase_weight`, `strength_add_set`, `strength_hold`, `strength_reduce`,
`strength_move_earlier` — total **12** (existing `repeat_week`, `adjust_pace`, `swap_days`,
`reduce_volume` unchanged). Mapping defaults (`DR-97`): `adjust_pace` is slower-only
(`slowBySecondsPerKm` 5–20); Addendum `adjust_pace_slower` maps to `adjust_pace`; `keep` is a no-op and
emits no adjustment. `agentSchema.limits.allowedAdjustmentTypes` keeps its `max(4)`.

### Guardrails (`validateAdjustment`, F01)

All failures are violations with stable `code` strings; no clamp, no silent repair:
- `weekly_limit` — at most **1** adjustment in any 7-day window ending at `now`, unless
  `context.readiness.status === 'red'`.
- `volume_increase` — a week's planned km never exceeds the previous non-recovery week ×
  (`template.constraints.maxWeeklyIncreasePct` or 10)% (+0.11 km rounding floor, DR-58).
- `intensity_after_pain` — no intensity/pace/set/weight increase when `context.readiness.status === 'red'`
  or a pain alert is active (derived `pain` in any review of the last 7 days).
- `race_date_moved` — any adjustment naming/changing the race date is rejected; `goal.raceDate` immutable.
- `past_session` / `target_outside_window` — only sessions with `localDate > localDate(now)` and
  `localDate <= now + 14 days` may change; past sessions are frozen.
- `pace_too_fast` — a pace target may never become faster than the goal pace + VDOT trend allowance
  (`ENGINE_CONFIG.paceAllowance*`; default: never faster than `paces.threshold`-bounded goal pace —
  DR-97 exact formula in F01 card).
- Strength: `strength_in_peak_or_taper` (no weight/set increases in `peak`/`taper`), `strength_too_close_to_race`
  (last heavy session ≥ 10 days before race), `strength_progression_weekly_limit` (one progression per
  exercise per week), `plate_rounding` (multiples of the plate step, default 2.5 kg), `param_out_of_range`.
  `strength_reduce` weight cut is 5–10% or −1 set.

`applyAdjustment` supports all 12 types; only mutable sessions change; week `plannedKm` is recomputed;
`diff` lists changed weeks and session fields (`before`/`after`). Plan carries no per-exercise weight or
set count, so weight/set prescriptions validate and carry params with an empty plan diff; only
`strength_move_earlier` / `swap_days` / `repeat_week` re-date or copy sessions (deterministic ULIDs for
copied sessions).

### Rules (F02/F03)

Each rule lives in its own file with `id`, `code`, plain-English `why`, and at least 3 colocated tests
(trigger / no-trigger / edge). R01–R14 from the build plan Phase 8 prompt; R15–R22 + R10 next-day
soreness update from Review §6.2. R16 tips come from `REVIEW_TRANSLATION_EN.challenges[id].tip` (shared,
not duplicated); `challenges[id].tip === null` (`other`) produces no tip advice. R16 cooldown uses
`context.recentAdvice` (same challenge within 14 days suppressed).

## Acceptance-to-Test Map

| Phase acceptance criterion | Feature | Test or command |
|---|---|---|
| R01–R14 each in own file, id + why, ≥3 tests each | F02 | colocated `*.test.ts` + `tests/phase-08/f02-r01-r14/**` |
| readiness §6.1 red/amber/green matrix, deterministic | F03 | `readiness.test.ts` + `tests/phase-08/f03-readiness-r15-r22/**` |
| R15–R22 each own file, id + why, ≥3 tests; R10 uses next-day soreness | F02/F03 | colocated tests + QA acceptance |
| pipeline: `proposeAdjustment`, `validateAdjustment`, `applyAdjustment` pure + diff + undo | F01 | colocated + `tests/phase-08/f01-engine-foundation/**` |
| guardrails: 1/week, +10% weekly volume, no intensity after pain/alert, race date fixed, past frozen, paces not faster | F01/F04 | F01 acceptance + F04 seeded property (10,000) |
| no strength increase in peak/taper or after pain alert | F01/F04 | F01 unit + F04 property |
| `evaluate` deterministic, ordered, non-mutating | F04 | `evaluate.test.ts` + QA determinism/property suite |
| 10,000 seeded random cases: no accepted adjustment breaks guardrails | F04 | `tests/phase-08/f04-evaluate-integration/**` |
| shared adjustment enum extended with 5 strength types + review/addendum types | F01 | `adjustment.test.ts` + QA pin updates |
| no AI, no UI, no network, no clock/randomness, no new external dependency | all | QA source scan + dependency guards |
| README matches tree (one placeholder: agent) | F01 | README pins (pre-authorized) |

## Risks

- **Guard pins**: replacing the coach-engine placeholder and adding workspace links breaks
  `tests/f01/workspace-contract.test.mjs`, `tests/f04/dependency-contract.test.mjs`,
  `tests/phase-02/f01-.../f01-workspace-manifest.test.mjs`, the README inventory pins
  (`tests/phase-02/f11-...`, `tests/phase-04/f07-...`) and the adjustment-enum pins in
  `tests/phase-02/f06-...`. All are pre-authorized for the affected feature's QA (DR-96/DR-98) —
  exact, additive/stricter, nothing removed/lowered.
- **Spec-silent thresholds**: §6.1 "expected RPE", R04 easy HR, R05 quality pace, R11 race/test
  detection, R12 trend window, R18–R21 exercise classification, plus plan-apply mechanics are PM
  defaults recorded in DR-97; each is overridable by a single config/fixture change.
- **Adjustment application on a template-only plan**: weights/sets are not stored in `Plan`; those
  adjustments carry params only. Recorded in DR-97 so no card invents a schema change.
- **Time**: 11 h shared with Phase 10; strict per-call time-log discipline per execution rules
  (`B-07-16` is owned by these rules).

## Owner Decisions Needed

- None blocking. Recorded defaults **DR-95 … DR-98** are owner-overridable at the phase review.
