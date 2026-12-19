# F06 — `diffPlans(a, b)` and `rebaselinePlan(plan, newVdot, now)`

## Goal

The dynamic part of the plan: compare two plans field by field (`diffPlans`, the diff the UI shows
before applying) and re-resolve **only the future weeks** from a new VDOT (`rebaselinePlan`),
returning `{ newPlan, diff }` with past weeks frozen byte-for-byte.

## Spec References

- `COACH_APP_BUILD_PLAN_V2.md` §4.3 ("Recompute the current VDOT … Regenerate **only future
  weeks**. Past weeks are frozen history. Show the user a **diff** (changed paces and distances) and
  apply it only after they accept. Keep old plan versions in Drive for undo."), §4.2 item 6 ("Output
  a `Plan` object with `version`, `createdAt`, `templateId`, the input hash, the weeks, and a `diff`
  helper to compare two plan versions").
- Phase 3 prompt lines 3-4 (`rebaselinePlan(plan, newVdot, now)` → `{ newPlan, diff }`;
  `diffPlans(a, b)`) and the test line ("rebaselinePlan never changes past weeks").
- `AGENTS.md` (pure functions, `now` passed in), `docs/reports/decisions.md` **DR-50 §A9-§A10**
  (the 3-argument contract, version bump, `inputHash` preservation, the frozen-week rule), DR-49,
  DR-51.

## Requirements

- REQ-F06-1: `diffPlans(a: Plan, b: Plan): PlanDiff` in `packages/planner/src/diff.ts`. It is pure,
  deterministic and non-mutating (`a` and `b` byte-identical after the call). Comparison is by
  `weekNo` and, inside a week, by `(day, slot, id)` in that order; a session present on one side
  only is `added` / `removed`; a session present on both with any difference in `date`, `kind`,
  `title`, `plannedDistanceM`, `targets` or `strengthTemplate` is `changed` with the exact changed
  field list; otherwise `unchanged`. Week-level fields (`phase`, `startDate`, `plannedKm`,
  `isRecovery`) are compared the same way. `identical === true` iff every week and session is
  unchanged.
- REQ-F06-2: `PlanDiff` shape: `{ identical: boolean; changedWeeks: WeekDiff[] }` where
  `changedWeeks` lists only weeks with at least one change (sorted by `weekNo`);
  `WeekDiff = { weekNo; startDate; change: 'changed' | 'added' | 'removed'; changedFields:
  ('phase' | 'startDate' | 'plannedKm' | 'isRecovery')[]; before: PlanWeek | null; after: PlanWeek |
  null; sessions: SessionDiff[] }`; `SessionDiff = { sessionId; day; change: 'added' | 'removed' |
  'changed'; changedFields: ('date' | 'kind' | 'title' | 'plannedDistanceM' | 'targets' |
  'strengthTemplate')[]; before: PlannedSession | null; after: PlannedSession | null }`.
  `before`/`after` are deep copies (mutating the diff never mutates the inputs).
- REQ-F06-3: `rebaselinePlan(plan: Plan, newVdot: number, now: string): { newPlan: Plan; diff:
  PlanDiff }` in `packages/planner/src/rebaseline.ts`. Exactly three arguments (the prompt's
  signature): no template, profile or goal is needed because every target `label` is a pace token
  (REQ-F04-6).
- REQ-F06-4: **Frozen weeks.** A week is **past** when `PlanWeek.startDate <= now` (the current
  in-progress week included) and **future** when `startDate > now`. Past weeks are returned
  **byte-identical** (deep-equal, same session ids, same order, same targets, same `plannedKm`,
  same `isRecovery`, same `phase`) — the +10 % rule and every generator rule are **not** re-applied
  to them. `diffPlans(plan, newPlan)` therefore reports **no** change for any past week.
- REQ-F06-5: **Future weeks.** For a future week, each run session's `targets` are re-resolved from
  `newVdot` using each target's own label (the pace token with its optional offset, REQ-F06-7):
  the six VDOT-derived tokens (`easy_slow`, `easy_fast`, `marathon`, `threshold`, `interval`, `rep`)
  resolve to the `trainingPaces(newVdot)` field plus the label's `±N s` offset (half-up integer in
  `[1, 3600]`, a `RangeError` outside it — no clamp). `goal` and `current_race` targets are **left
  unchanged**: `goal` depends on the goal time, and `current_race` depends on the plan's target
  distance which the 3-argument contract cannot see (no hidden state, no drift). Session
  `plannedDistanceM`, `kind`, `title`, `date`, `day`, `slot`, `templateSessionId` and week
  `phase`/`startDate`/`plannedKm`/`isRecovery` are **not** changed by a rebaseline (only paces
  move); a future week with no target changes is reported `unchanged`.
- REQ-F06-6: **The VDOT rule (PM default, DR-50 §A9).** `effectiveVdot = newVdot` for **every**
  future week — no per-week blend and no reconstructed trend (the blend of REQ-F04-7 needs the goal
  VDOT and the total week count; reconstructing either from a stored plan would be hidden state).
  Past weeks keep their blended paces untouched, so the visible effect is: paces before `now` stay
  as they were, paces after `now` move to the new fitness.
- REQ-F06-7: **Label grammar (PM default, DR-50 §A9, extends REQ-F04-6).** `PlannedTarget.label` is
  the pace token **including its offset**, in the exact F02 grammar the template used
  (`easy_slow`, `threshold+5s`, `marathon-10s`, `goal`, `current_race`), so a target is fully
  self-describing and `rebaselinePlan` can re-resolve it without the template. `generatePlan` (F04)
  must therefore emit the label as the **source token string** (REQ-F04-6 amended by this card's
  gate: the label is the token with its optional `±N s` offset, still ≤ 50 chars and still parsed by
  `parsePaceToken`). A future week's target whose label does not parse via `parsePaceToken` is a
  `RangeError` naming the label (fail closed).
- REQ-F06-8: **Plan envelope.** `newPlan` keeps `id`, `schemaVersion`, `createdAt`, `deletedAt`,
  `templateId` and `inputHash` **verbatim**; `version = plan.version + 1`; `updatedAt` =
  `${now}T00:00:00.000Z`; `weeks` = the frozen past weeks + the re-resolved future weeks, same
  order and count. `newPlan` is validated with `planSchema.parse`. `diff = diffPlans(plan, newPlan)`.
  `rebaselinePlan(plan, plan.version … )` is idempotent in paces for the same `newVdot` and `now`
  (the `version`/`updatedAt` still move — a recorded, documented consequence).
- REQ-F06-9: **Inputs fail closed** with `RangeError` naming the argument and the value (a `typeof`
  check first — `B-03-06`): `plan` not a `Plan` shape, invalid `now` (`isValidLocalDate`), `newVdot`
  not a positive finite number, an unparseable target label, `PlanWeek.startDate` invalid, an
  `equivalentTime`/`trainingPaces` `RangeError` propagated untouched (no clamp — `B-03-03`).
  `plan.version` has no ceiling (`B-02-10`: **decided — no shared-schema change**); a `version` past
  `Number.MAX_SAFE_INTEGER` throws.
- REQ-F06-10: Purity + boundary: imports only `@coach/shared`, `@coach/fitness`, relative modules and
  (tests only) `vitest`; no `zod`, `node:`, `console.`, `eval`, `Function`, clock, randomness,
  `fetch`. The barrel gains `diffPlans`, `rebaselinePlan` + the type exports (`PlanDiff`, `WeekDiff`,
  `SessionDiff`).

## Scope In

- `packages/planner/src/diff.ts`, `packages/planner/src/rebaseline.ts` (+ one colocated test per
  module), the `src/index.ts` re-export lines, `src/index.test.ts` additive names.

## Scope Out

- No change to `generate-plan.ts` beyond the REQ-F06-7 label form (a defect there goes to that
  card); no plan storage, no undo history, no UI diff rendering (Phase 5/7/9), no re-generation of
  future **distances** (only paces move — a distance change needs the template and is a Phase 8
  adjustment, not a rebaseline).

## Interface Contract

```ts
export interface SessionDiff {
  sessionId: string; day: string; change: 'added' | 'removed' | 'changed';
  changedFields: readonly string[]; before: PlannedSession | null; after: PlannedSession | null;
}
export interface WeekDiff {
  weekNo: number; startDate: string; change: 'changed' | 'added' | 'removed';
  changedFields: readonly string[]; before: PlanWeek | null; after: PlanWeek | null;
  sessions: readonly SessionDiff[];
}
export interface PlanDiff { identical: boolean; changedWeeks: readonly WeekDiff[] }
export function diffPlans(a: Plan, b: Plan): PlanDiff;
export function rebaselinePlan(plan: Plan, newVdot: number, now: string):
  { newPlan: Plan; diff: PlanDiff };
```

## Allowed Files

Developer:

- `packages/planner/src/diff.ts`, `packages/planner/src/diff.test.ts`
- `packages/planner/src/rebaseline.ts`, `packages/planner/src/rebaseline.test.ts`
- `packages/planner/src/index.ts`, `packages/planner/src/index.test.ts`
- `packages/planner/src/generate-plan.ts` (**label form only**, REQ-F06-7)
- `docs/reports/phase-04/features/F06-diff-and-rebaseline-dev-report.md`

**QA-only (pre-authorized, DR-51):** `tests/f01/workspace-contract.test.mjs` — planner exact `src`
set **13 → 17** files (`diff{,.test}.ts`, `rebaseline{,.test}.ts`); `tests/phase-04/f05-*` snapshot
regenerated **only if** the REQ-F06-7 label form changes labels (recorded in the F06 gate, with the
reason). `tests/phase-04/f06-*` is QA's own suite.

**QA-only (standing rule, DR-53 C — added at the F02 gate-prep):** the F01 phase-04 suite carries the
same point-in-time facts and **must** be extended in this feature's QA pass, additively and exactly,
nothing removed or lowered:

- `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-package-and-purity.test.ts` — exact
  `SRC_FILES` **8 → 17** (both usage arms, still a flat exact `toEqual` set).
- `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-barrel.test.ts` — exact runtime
  surface **7 → 9** names, per this card's REQ/Interface Contract enumeration (`diffPlans`,
  `rebaselinePlan`; the phase-gate total is **9**, not 8 — DR-52 G).
- `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-guard-bite.test.ts` — title/comment
  text only ("eight-file pin" → "seventeen-file pin"); assertions unchanged.

**QA-only (standing rule, DR-55 — added at the F03 QA authorization; supersedes the DR-53 C
enumeration):** **every** earlier phase-04 QA pin file is in scope for this feature's QA pass —
`tests/phase-04/f01-…/**` and `tests/phase-04/f02-…/**`, `f03-…/**`, `f04-…/**`, `f05-…/**` and,
going forward, `tests/phase-0N/f0M-…/**` for every `M < N` — because each carries the same
point-in-time facts this feature invalidates. QA may extend them **additively, exactly and strictly,
without another PM round trip**, under all five of: **(1) exact sets** — each exact `SRC_FILES` /
`src` set / `PRODUCTION_MODULES` / `COLOCATED_TEST_FILES` / `ALLOWED_PRODUCTION_PATHS` /
`RUNTIME_SURFACE` / barrel array extended to the exact post-feature list, still a flat exact
`toEqual` / `deepStrictEqual` / `length` pin, never a wildcard, `>=`, "contains at least", or a set
derived from the filesystem or from the module's own exports; **(2) no deletions, skips or
loosening** — nothing deleted, `skip`/`todo`/`only`, early-returned or swallowed, no
tolerance/threshold/timeout change, no allowlist widened beyond this card's enumerated paths, and no
assertion that is not a point-in-time fact touched; **(3) pin new symbols** — every runtime symbol
this card's Interface Contract enumerates added to every exact surface/barrel array, every new file to
every exact file set; **(4) preserve bite controls** — every negative control, bad sample and
guard-bite/mutant proof kept and still biting on a removed **or** extra entry; **(5) report diffs** —
the QA test report lists each edited file with the before → after value per assertion and states that
(1)-(4) hold, and the PM gate reviews that diff. Anything that cannot be done under (1)-(4) — a
genuine loosening, a production-behaviour dispute, or a red caused by delivered code — is **not**
edited: QA **stops and reports** it. Production code, `tests/f01/**`, `tests/f02…f07/**`,
`tests/f04/**`, `tests/phase-02/**`, `tests/phase-03/**`, the F05 snapshot (regenerated only if the
REQ-F06-7 label form changes labels, with the reason recorded in the F06 gate) and every
AC/tolerance/threshold are **out of scope**.

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F06-1 | `diffPlans(a, a).identical === true` with `changedWeeks === []`; a changed pace → `identical: false` with exactly the changed session, `changedFields` containing `'targets'`, `before`/`after` deep copies; a changed `plannedDistanceM` → `'plannedDistanceM'`; a week-level change (phase) → the week's `changedFields`; an added/removed session → `added`/`removed` with the correct side `null` | `diff.test.ts` + QA |
| AC-F06-2 | Diff determinism and order: weeks sorted by `weekNo`, sessions by `(day, slot, id)`; `before`/`after` deep copies (mutating the diff leaves both plans byte-identical); inputs never mutated | QA |
| AC-F06-3 | **Past weeks frozen:** for a plan generated from the built-in template, `rebaselinePlan(plan, 32, now)` with `now` inside the plan leaves **every week with `startDate <= now` byte-identical** (deep-equal, ids, order, `plannedKm`, targets), and `diffPlans(plan, newPlan).changedWeeks` contains **no** such week | QA (`f06`) — the prompt's headline test |
| AC-F06-4 | Future weeks move: every week with `startDate > now` has its six VDOT-derived run targets re-resolved from `newVdot` (`trainingPaces(newVdot)` field + label offset, integer in `[1, 3600]`), `goal` and `current_race` targets unchanged; distances, `kind`, `title`, `date`, `day`, `slot`, `plannedKm`, `phase`, `isRecovery` unchanged | QA |
| AC-F06-5 | Envelope: `newPlan.id`, `createdAt`, `schemaVersion`, `deletedAt`, `templateId`, `inputHash` verbatim; `version === plan.version + 1`; `updatedAt === `${now}T00:00:00.000Z``; `weeks.length` unchanged; `planSchema.safeParse(newPlan).success === true`; `diff` equals `diffPlans(plan, newPlan)` | QA |
| AC-F06-6 | A rebaseline after the race (`now` after the last week) changes **nothing** in the weeks (`diff.identical === true`) while still bumping `version`/`updatedAt`; a rebaseline before the first week re-paces **all** weeks | QA |
| AC-F06-7 | Labels: every `PlannedTarget.label` emitted by `generatePlan` parses via `parsePaceToken` (token + offset form) and round-trips through `rebaselinePlan`; a hand-edited plan with an unparseable label → `RangeError` naming the label | QA |
| AC-F06-8 | Fail-closed inputs: invalid `now`, `newVdot` `0`/negative/`NaN`/`Infinity`, a `null`/`undefined`/`Symbol` cast, a plan whose week `startDate` is invalid → `RangeError` naming the argument and value (never `TypeError`); a model `RangeError` propagates; inputs not mutated | QA matrix |
| AC-F06-9 | Determinism: two rebaselines with the same `newVdot`/`now` give byte-identical `newPlan` and `diff`; `NODE_ENV` × `TZ` byte-identity (8 combinations); purity scan over all planner `src` files (no `Date`, `Math.random`, `eval`, `Function`, `console.`, `node:`, `zod`); no `any` | QA |
| AC-F06-10 | Barrel gains `diffPlans`, `rebaselinePlan` + the three types; `packages/planner/src/index.test.ts` runtime surface grows by exactly two names; `tests/f01` measured **78/78** after the additive `src`-set extension (78 measured at the F01 gate, DR-52 G) | `index.test.ts` + `tests/f01` |

## Required Test Coverage

- happy path: the owner plan rebaselined at mid-plan with `newVdot = 32` (improved) and with a lower
  VDOT; `diffPlans` on the pair.
- boundaries: `now` exactly equal to a week `startDate` (that week is frozen); `now` one day before
  and one day after a week start; `now` = plan start − 1 day (all weeks future); `now` = last week's
  Sunday (all weeks past); a session with no targets (strength) unaffected; `goal` target unchanged;
  offset labels (`threshold+5s`, `marathon-10s`) re-resolved; `version` increment at a large value.
- invalid input: every fail-closed case in AC-F06-8, plus a plan with a missing `weeks` field, a
  week with an invalid `startDate`, a target with an empty label.
- failure modes: `equivalentTime` `RangeError` propagation for an unphysical target distance;
  `trainingPaces` `RangeError` for a non-positive `newVdot`; unparseable label.
- security/XSS: labels are data only, no HTML, no eval; a `<script>` label is rejected by
  `parsePaceToken`.
- privacy invariants: no I/O, no network, no logging, no clock, no randomness.
- offline / 375 px: not applicable (no UI).

## Risks / Notes

- **REQ-F06-7 is pre-aligned with the F04 card** (REQ-F04-8 emits the label as the **source token
  string including its offset**, e.g. `threshold+5s`): without the offset in the label a 3-argument
  `rebaselinePlan` cannot re-resolve an offset token. `generate-plan.ts` is in this card's allowed
  files for that one form only; if F04's delivered labels differ, the delta is this change and the
  F05 snapshot is regenerated with the reason recorded in the F06 gate.
- Rebaseline re-paces **only**; distance re-generation needs the template (Phase 8 adjustment), so
  this keeps the prompt's 3-argument signature without hidden state.
- The frozen-week rule uses `startDate <= now`, i.e. the in-progress week is history — a mid-week
  pace change would move a session the runner may already have run.
- `B-02-10`: `Plan.version` stays unbounded (integer ≥ 1) — the planner does not add a ceiling; only
  a non-safe increment throws.
