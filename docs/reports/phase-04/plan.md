# Phase 04 Plan — Template engine and plan generator

## Goal

Replace the `packages/planner` placeholder with the pure plan engine the rest of M1 consumes:
`parseTemplate(json | csv)` (zod schema from `@coach/shared`, 256 KB / 500-char limits, the
regex-only pace grammar and a hand-written `max`/`min`/`round` expression parser — no `eval`,
no `Function`), `generatePlan(template, profile, goal, vdotInfo, now)` per build plan §4.2
(phases, recovery weeks, taper, distance progression under the +10 % rule, paces from the current
VDOT blended toward the goal, `weekPattern` placement, strength days, tests) returning a `Plan`
plus the four warnings, `rebaselinePlan(plan, newVdot, now)` per §4.3 (future weeks only, past
frozen), `diffPlans(a, b)`, and the built-in 30-week marathon template
`templates/marathon-2day-v1.json` + a CSV example. One README refresh covers both packages that
become real in Phase 04 (`B-03-01`). No UI, no storage, no network, no AI.

## Spec Sources

- `COACH_APP_BUILD_PLAN_V2.md` "Phase 3: Template engine and plan generator" (the four deliverable
  items, the CSV format line, the test list and the acceptance line "tests pass; the generated plan
  for the owner passes a snapshot test; malicious templates are rejected").
- `COACH_APP_BUILD_PLAN_V2.md` §4.1 (template file, "declarative data only", reject unknown fields /
  > 256 KB / strings > 500 chars, pace grammar `<token>[+-<N>s]` and the eight tokens, `distanceKm`
  tokens `fill` / `progress` / `progress-<N>`, named functions `max`/`min`/`round` with a
  hand-written parser), §4.2 (the six generation steps), §4.3 (re-baseline: future weeks only, past
  frozen, diff before apply), Appendix A (owner profile; expected VDOT 29.7, `stale`, `ambitious`,
  5K time trial in week 1), Appendix B (Saturday quality, Sunday long, quality types by phase, long
  run +1 km/week to 30 km with a 70 % recovery week every 4th week, 8 km marathon-pace finish in
  peak, 3-week taper, half-marathon test at 55 %, strength Mon A / Wed B / Thu C), Appendix C
  (paces at VDOT 29.7 / 37.9), §3.2/§3.3 (consumed through `packages/fitness`, never re-implemented).
- `docs/workflow/TIMELINE.md` Phase 4 row (v2 Phase 3, 6 h shared with phase 5).
- `docs/reports/decisions.md` DR-17 (strict schemas), DR-18 (sanity bounds), DR-21 (QA test layout),
  DR-27 (`Template` is structure-only; the Phase 4 boundary), DR-37 (structural inputs, `RangeError`
  fail-closed), DR-38 (contract defaults style), DR-39 (test layout / guard terms),
  DR-44 C (pure integer calendar arithmetic), plus the new **DR-49 … DR-51**.
- Precedence: Roadmap (M1 phase 4 = v2 Phase 3) > Review spec (silent) > Build Plan V2. No
  contradiction changes a Phase 4 behavior. The spec-silent spots are recorded as PM contract
  defaults in **DR-50** and listed in §"Owner Decisions Needed" — owner awareness, not a stop.

## Scope In

- `packages/planner` becomes a real pure package: workspace links `@coach/shared` + `@coach/fitness`
  (`workspace:*`) and **no other dependency** (DR-49); `src/config.ts` (frozen limits/vocabularies),
  `src/pace-token.ts`, `src/expression.ts`, `src/parse-template.ts`, `src/generate-plan.ts`,
  `src/diff.ts`, `src/rebaseline.ts`, `src/index.ts` (barrel, `PACKAGE_NAME` retired) + colocated
  Vitest tests. Pure: no I/O, no `Date.now()`, no unseeded randomness, no `eval`/`Function`, no
  `console.`, no `node:` imports — `now` and every seed are passed in.
- `templates/marathon-2day-v1.json` and `templates/marathon-2day-v1.csv` (repository root).
- QA-owned `tests/phase-04/**` (+ `tests/phase-04/vitest.config.ts`), run isolated.
- One `README.md` refresh (three permitted regions) for `packages/fitness` + `packages/planner`.
- Pre-authorized **QA-only** guard adaptations (exact terms in DR-49 §C and the F01/F07 cards):
  `tests/f01/lib.mjs`, `tests/f01/workspace-contract.test.mjs` (planner placeholder → positive
  pinning), `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs`,
  `tests/f04/dependency-contract.test.mjs`, and the three Phase 02 F11 README assertions.
- Pre-authorized **QA-only, scoping-only, stricter** updates to **every earlier phase-04 QA pin**
  (`tests/phase-04/f01-…/**`, `f02-…/**`, … `f0N-…/**`) in each feature's own QA pass, **no PM round
  trip** — five mandatory conditions (exact sets; no deletions/skips/loosening; pin new symbols;
  preserve bite controls; report before → after diffs for PM review), anything outside them → QA stops
  and reports. **DR-55**; the blanket bullet is in the F03, F04, F05 and F06 cards.

## Scope Out

- No Dexie / local DB / export-import (Phase 5), no activity import (Phase 6), no review UI (Phase 7),
  no rule engine / adjustments (Phase 8), no onboarding / dashboard / future-paces screen (Phase 9),
  no `.ics` (Phase 10), no AI coach (M3).
- No change to `packages/shared/src/**`, `packages/fitness/src/**`, `packages/storage/**`,
  `apps/**`, root configs, root scripts or the 11-script README inventory.
- No new external dependency, no `zod` declaration in `packages/planner`, no `zod/mini`, no Dexie,
  no date library, no crypto/hash library, no Playwright.
- No rendering, no HTML, no `dangerouslySetInnerHTML`; free text stays data.
- No milestone tag, no deploy, no secret command.

## Feature List

| Id | Feature | Allowed files (developer) | Depends on |
|---|---|---|---|
| F01 | `packages/planner` skeleton, workspace links, `exports` keys, `PLANNER_LIMITS` | `packages/planner/package.json`, `packages/planner/src/{config,index}{,.test}.ts`, `packages/shared/package.json` (one additive key), `packages/fitness/package.json` (one additive key), `pnpm-lock.yaml` | none |
| F02 | Pace-token grammar + named-function expression parser | `packages/planner/src/{pace-token,expression}.ts` (+ colocated tests), `src/index.ts` | F01 |
| F03 | `parseTemplate(json \| csv)` | `packages/planner/src/parse-template.ts` (+ test), `src/index.ts` | F01, F02 |
| F04 | `generatePlan` + warnings | `packages/planner/src/generate-plan.ts` (+ test), `src/index.ts` | F02, F03 |
| F05 | Built-in template `marathon-2day-v1` (JSON + CSV) + owner snapshot | `templates/marathon-2day-v1.json`, `templates/marathon-2day-v1.csv`, `packages/planner/src/builtin-template.test.ts` | F03, F04 |
| F06 | `diffPlans` + `rebaselinePlan` | `packages/planner/src/{diff,rebaseline}.ts` (+ tests), `src/index.ts` | F04 |
| F07 | `README.md` Phase 4 refresh (`B-03-01`) | `README.md` | F05 |

One feature at a time, in this order. Each card's "Allowed files" is exhaustive; QA-owned files are
listed there as **QA-only** (the developer never edits `tests/**`).

## Interface Contracts

Public surface of `@coach/planner` (exact names are fixed by the cards; the barrel is a list of
relative re-exports, `PACKAGE_NAME` retired):

```ts
// F01
export const PLANNER_LIMITS: PlannerLimits;        // frozen: MAX_TEMPLATE_BYTES 262_144,
                                                   // MAX_STRING_LENGTH 500, MAX_EXPRESSION_DEPTH 8,
                                                   // PACE_TOKENS, EXPRESSION_FUNCTIONS,
                                                   // EXPRESSION_VARIABLES, DISTANCE_TOKENS
// F02
export type PaceBase = 'easy_slow' | 'easy_fast' | 'marathon' | 'threshold' | 'interval' | 'rep'
  | 'goal' | 'current_race';
export interface PaceToken { base: PaceBase; offsetSeconds: number }
export function parsePaceToken(source: string): PaceToken | null;
export type ExpressionNode = /* number | variable | call */ ...;
// closed at SIX variants (DR-53 D): number, variable, max, min, round plus
// { kind: 'binary'; operator: '+' | '-' | '*' | '/'; left: ExpressionNode; right: ExpressionNode }
export function parseExpression(source: string):
  | { ok: true; node: ExpressionNode } | { ok: false; message: string };
export function evaluateExpression(node: ExpressionNode, variables: ExpressionVariables): number;

// F03
export type TemplateFormat = 'json' | 'csv';
export interface TemplateIssue { path: string; message: string }
export class TemplateValidationError extends Error { readonly issues: readonly TemplateIssue[] }
export type TemplateHeader = Omit<Template, 'sessions'>;
export interface ParseTemplateOptions { format?: TemplateFormat; header?: TemplateHeader }
export function parseTemplate(source: string, options?: ParseTemplateOptions): Template;

// F04
export interface VdotInfo { currentVdot: number; confidence: BaselineConfidence }
export type PlanWarningCode = 'compressed_plan' | 'stale_fitness'
  | 'long_run_share_above_limit' | 'volume_ramp_unreachable';
export interface PlanWarning { code: PlanWarningCode; message: string; weekNo?: number }
export function generatePlan(
  template: Template, profile: FitnessProfileLike, goal: GoalLike,
  vdotInfo: VdotInfo, now: string,
): { plan: Plan; warnings: PlanWarning[] };

// F06
export function diffPlans(a: Plan, b: Plan): PlanDiff;
export function rebaselinePlan(plan: Plan, newVdot: number, now: string):
  { newPlan: Plan; diff: PlanDiff };
```

Cross-cutting rules:

- Types come from `@coach/shared` (`Template`, `Plan`, `PlanWeek`, `PlannedSession`, `PlannedTarget`,
  `templateSchema`, `planSchema`, `localDateSchema`, `weekdaySchema`, `isValidLocalDate`,
  `mondayOfWeek`, `weeksBetween`, `createUlid`) and `@coach/fitness` (`trainingPaces`,
  `equivalentTime`, `vdotFromResult`, `volumeReadiness`, `selectBaselineVdot`, `FITNESS_CONFIG`
  types). Never re-implement a fitness formula; never import `zod` directly (validate through the
  shared schemas).
- `generatePlan`/`rebaselinePlan` validate their own inputs and fail closed with a `RangeError`
  naming the argument and the received value; a successful `Plan` must satisfy `planSchema`.
- Determinism: same inputs (including `now`) → byte-identical output, including ULIDs (seeded from
  the canonical input hash) and `inputHash`. No clock, no randomness, no I/O.
- `PlannedTarget.label` is the **source pace token string including its optional `±N s` offset**
  (`threshold+5s`, `goal`, …), so `rebaselinePlan` can re-resolve paces from a new VDOT without the
  original template (DR-50 §A6/§A9).
- Calendar arithmetic inside the planner is pure integer civil-calendar math (module-private), as
  in `packages/fitness/src/baseline.ts` (DR-44 C); `mondayOfWeek`/`weeksBetween` from `@coach/shared`
  may be used for week alignment.

## Acceptance-to-Test Map

| Phase acceptance criterion (prompt) | Feature | Test or command |
|---|---|---|
| `parseTemplate` zod validation, size/string limits | F03 | `tests/phase-04/f03-parse-template/**` (256 KB + 1 byte rejected, 500/501 chars, unknown field, `__proto__`) |
| Pace grammar parsed by regex only, all tokens resolve | F02, F03, F04 | `f02-*` grammar table; `f04` "every target is an integer 1-3600 s/km"; QA source scan for `eval` / `Function` |
| Named-function expression parser (`max`, `min`, `round`), no `eval` | F02 | `f02-*` AST + evaluation cases; reject `eval(`, `constructor`, arrow, unknown function |
| CSV converts to the same `Template` | F03, F05 | `f03` inline CSV fixture + `templates/marathon-2day-v1.csv` with the header |
| `generatePlan` returns `Plan` + warnings | F04 | `f04-generate-plan/**`; `planSchema` validation; four warning cases |
| Owner plan ≈ 30 weeks (`templates/marathon-2day-v1.json` + Appendix A, `now = '2026-11-23'`) | F04, F05 | `f05-builtin-template/**` snapshot test (`weeks.length === 30`) |
| Saturday = quality, Sunday = long | F04, F05 | every week of the owner plan |
| Weekly volume never > +10 % except where allowed | F04, F05 | week-over-week `plannedKm` assertion over the owner plan |
| Recovery weeks every 4th week, taper last | F04, F05 | `isRecovery` / `phase` assertions over the owner plan |
| Malicious template (unknown field, eval-like string, 10 MB) rejected | F03 | `TemplateValidationError` with issue path + code |
| `rebaselinePlan` never changes past weeks | F06 | frozen-week deep-equality; `diffPlans(plan, newPlan).identical === false` only for future weeks |
| `diffPlans(a, b)` | F06 | changed-pace / changed-distance / identical / added-removed cases |
| `B-03-01` README refresh | F07 | `tests/f07/**` unchanged green + the adapted F11 assertions (`tests/phase-02/f11-readme-phase2-refresh`) |
| Workspace links, no new dependency | F01 | `pnpm install --frozen-lockfile`, `tests/f01`, `tests/f04`, `tests/phase-02` manifest guards |

Standing gates on every feature: `pnpm lint` 0, `pnpm typecheck` **8** `Done`, `pnpm test` **×4
`NODE_ENV`**, `pnpm format:check` 0, `pnpm build` = pinned baseline, every `node --test` claim with
**zero `not ok`** lines, the phase-02 and phase-04 Vitest runners **isolated**, build-bearing
earlier-phase suites **sequential** (`--test-concurrency=1`), and all numbers recorded **as measured**.

## Risks

- **Manifest `exports` keys (F01)** — `@coach/shared` / `@coach/fitness` have no entry point field
  today, so `@coach/planner` cannot resolve them under `moduleResolution: Bundler`. F01 adds one
  additive key to each manifest (DR-49). If `tsc` rejects `"exports": { ".": "./src/index.ts" }`
  the developer **stops and reports** — no `paths` alias in `tsconfig.base.json`, no shared `src`
  change.
- **Guard churn (F01)** — four QA-owned guard families pin "the other five packages are
  dependency-free" and "the shared manifest has exactly six keys". All four are named and
  pre-authorized in F01's card to avoid a red-pin round trip; nothing may be deleted or lowered.
- **Spec silence in §4.2/§4.3** — the blend cap, the phase allocation, the recovery-week rule and
  the rebaseline scope are PM contract defaults (DR-50). They are testable and documented; owner
  may override at review.
- **Snapshot brittleness (F05)** — the snapshot locks the exact per-week numbers of the delivered
  implementation. It is a regression lock, not a PM-authored table; QA writes the snapshot after
  reading the delivered output and re-generates it only with a recorded reason.
- **`volumeReadiness` fail-closed model (`B-03-11`)** — the planner must hand it non-degenerate
  values and must not clamp on its behalf (DR-50 §A7).
- **Purity drift** — a `Date`/`random`/`eval` slip in `packages/planner/src` breaks the AGENTS.md
  invariant; QA keeps a source scan with bite controls.

## Owner Decisions Needed

No stop; all items are non-blocking with a recorded default:

- **DR-49** — the planner links `@coach/shared` + `@coach/fitness` (`workspace:*`) and the two
  dependency-free packages gain one additive `"exports"` key; no new external dependency.
- **DR-50** — PM contract defaults where §4.1-§4.3 are silent: `parseTemplate` signature + error
  class (aggregated issues, control characters **rejected**, not stripped — the Phase 4 half of
  `B-02-08`); CSV needs a `header`; `generatePlan` start/weeks rules, phase allocation, recovery
  week definition, pace-blend cap at `FITNESS_CONFIG.realisticMaxRate`, `goal`/`current_race`
  token arithmetic, `inputHash`/ULID determinism, stale-fitness week-1 5K time trial replacing the
  week-1 quality session; `Plan.version` stays unbounded and the progression bounds unchanged
  (`B-02-10` **decided, no code change**); `volumeReadiness` inputs seeded and non-degenerate
  (`B-03-11` **decided**); `rebaselinePlan` 3-argument contract (future weeks only, `version + 1`,
  `inputHash` preserved).
- **`B-03-01`** — README refresh in F07 (three permitted regions; QA-only scoping adaptation of the
  three Phase 02 F11 assertions with positive pinning).
- **`B-03-03`** — unchanged: the Phase 9 predicted-times screen owns display handling; the planner
  lets `equivalentTime`'s `RangeError` propagate (no clamp, no second bisection).

Recommended default for every item: **accept as recorded** (the Phase 02 / Phase 03 precedent).
