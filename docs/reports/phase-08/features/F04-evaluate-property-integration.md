# F04 — evaluate integration, rule registry, property & determinism

## Goal

Ship the spec entry point `evaluate(newActivity, context) -> { advice[], adjustments[] }` over the rule
registry (R01…R22 in id order), finalise the package barrel, and prove the phase acceptance with seeded
property tests (10,000 random cases) that no valid adjustment ever breaks the guardrails and that no
strength proposal increases load in `peak`/`taper` or after a pain alert, plus determinism/non-mutation.

## Spec References

- Build plan Phase 8 (lines 499–523): `evaluate`, "each rule ≥3 tests", property test, acceptance
  (`evaluate` deterministic, property test passes).
- Review §7 Phase 7D lines 310–315: property tests (no strength proposal increases load in peak/taper or
  after a pain alert), readiness deterministic, 10,000 random cases.
- Addendum 11C lines 318–324: any valid sequence of adjustments keeps the +10% rule and race date;
  at most one adjustment per week unless red.
- DR-95, DR-97, DR-98.

## Requirements

- REQ-F04-1: `src/rules/registry.ts` exports `RULES: readonly Rule[]` with all 22 rules in id order
  R01…R22, each with exact `id`/`code`/non-empty `why`, and a compile/runtime check that ids are unique
  and complete.
- REQ-F04-2: `src/evaluate.ts` exports
  `evaluate(newActivity: Activity | null, context: EvaluateContext): { advice: EngineAdvice[]; adjustments: AdjustmentDraft[] }`.
  It runs every rule in `RULES` order with the same context; output is deterministically ordered (rule id
  order; within a rule, stable by date, then plannedSessionId, activityId, message); it never mutates
  `newActivity`/`context`; it is pure (no clock, randomness, I/O, host TZ). It returns exactly the two
  keys `advice` and `adjustments` (no extra keys).
- REQ-F04-3: `evaluate` validates `context.now` and required context fields fail-closed (`RangeError`
  naming the argument/value) rather than returning partial advice on malformed input; rules'
  `AdjustmentDraft`s are passed through `proposeAdjustment`-equivalent normalization? No — `evaluate`
  returns rule drafts unchanged (already `AdjustmentDraft`); guardrail validation remains the caller's
  `validateAdjustment` step. Document this in the card/dev report.
- REQ-F04-4: `src/index.ts` is the final barrel: relative re-exports only of `config`, `types` (type-only),
  `adjustment-propose`, `adjustment-validate`, `adjustment-apply`, `readiness`, `evaluate`,
  `rules/registry`; runtime surface includes exactly `ENGINE_CONFIG`, `proposeAdjustment`,
  `validateAdjustment`, `applyAdjustment`, `undoAdjustment`, `AdjustmentValidationError`,
  `computeReadiness`, `evaluate`, `RULES` (plus additive rule objects only if F04 exports them — default:
  no individual rule exports from the barrel). `index.test.ts` pins the runtime surface exactly.
- REQ-F04-5: colocated `evaluate.test.ts` and `registry.test.ts` cover: registry completeness/order,
  `evaluate` returns both keys, id-ordered deterministic output, repeated calls deep-equal, deep-frozen
  context not mutated, empty-activity/null `newActivity` path, malformed `now` fails closed.
- REQ-F04-6: QA acceptance suite (`tests/phase-08/f04-evaluate-integration/**`) runs seeded property
  tests (one fixed seed set, e.g. mulberry32) over **10,000** random valid cases:
  1. `evaluate` determinism: same input twice → deep-equal result; input context unchanged.
  2. Any adjustment that passes `validateAdjustment` and is applied via `applyAdjustment` never breaks
     the guardrails: one adjustment per 7 days unless red; each week's planned km ≤ previous non-recovery
     week × max template/10% (+0.11); race date unchanged; past sessions byte-identical; no pace faster
     than the allowance.
  3. No `strength_increase_weight` / `strength_add_set` proposal passes validation when phase is
     `peak` or `taper`, readiness is red, or a pain alert is active; `applyAdjustment` rejects them.
  4. `computeReadiness` is deterministic for the same input.
  5. Sequences of valid adjustments (e.g., up to 12 applied sequentially to the same plan) keep the +10%
     weekly rule, race date and one-per-week rule, and `undoAdjustment` restores the plan at each step.
- REQ-F04-7: property tests must be deterministic (fixed seeds, no unseeded randomness) and complete
  within the normal suite budget; they are asserted in a bounded number of `it` blocks (≤ 10), not one
  test per case.
- REQ-F04-8: no AI, no UI, no network, no logging; source scan passes; `pnpm lint`, `pnpm typecheck`
  (8 `Done`), `pnpm test` green; only allowed files changed.

## Scope In

- `evaluate.ts`, `rules/registry.ts`, their colocated tests, final barrel + `index.test.ts`.
- QA acceptance suite and fixtures at `tests/phase-08/f04-evaluate-integration/**`,
  `tests/fixtures/phase-08/**`.

## Scope Out

- Any rule logic change (F02/F03 own their files; a defect → report, not edit), pipeline changes (F01),
  UI/AI/network.

## Interface Contract

```ts
export function evaluate(
  newActivity: Activity | null,
  context: EvaluateContext,
): { advice: EngineAdvice[]; adjustments: AdjustmentDraft[] };
export const RULES: readonly Rule[]; // 22 entries, id order R01..R22
```

Barrel runtime surface (exact): `ENGINE_CONFIG`, `proposeAdjustment`, `validateAdjustment`,
`applyAdjustment`, `undoAdjustment`, `AdjustmentValidationError`, `computeReadiness`, `evaluate`, `RULES`.

## Allowed Files

- `packages/coach-engine/src/evaluate.ts` and `evaluate.test.ts`
- `packages/coach-engine/src/rules/registry.ts` and `registry.test.ts`
- `packages/coach-engine/src/index.ts` and `index.test.ts`
- `docs/reports/phase-08/features/F04-evaluate-property-integration-dev-report.md`

QA-owned only: `tests/phase-08/f04-evaluate-integration/**`, `tests/fixtures/phase-08/**`; plus the
coach-engine `src` file-set arm extension in `tests/f01/workspace-contract.test.mjs` (exact/additive).

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F04-1 | `RULES` has 22 entries in R01…R22 order with unique ids/codes/why | `registry.test.ts` + QA |
| AC-F04-2 | `evaluate` returns exactly `{ advice, adjustments }`; deterministic order; non-mutating; null-activity path works | `evaluate.test.ts` + QA |
| AC-F04-3 | Determinism: same input twice deep-equal; deep-frozen context accepted unchanged | QA determinism test |
| AC-F04-4 | 10,000 seeded random cases: every validated+applied adjustment keeps all guardrails | QA property suite |
| AC-F04-5 | 10,000 seeded random cases: no strength increase in `peak`/`taper`, red readiness, or after pain alert | QA property suite |
| AC-F04-6 | Applied sequences keep +10% weekly volume, race date, one-per-week; `undoAdjustment` restores each step | QA property suite |
| AC-F04-7 | `computeReadiness` deterministic for the same input | QA property suite |
| AC-F04-8 | Final barrel runtime surface exact (9 names); relative re-exports only; no forbidden imports | barrel test + source scan |
| AC-F04-9 | No AI/UI/network/logging; `pnpm lint`, `pnpm typecheck` (8 Done), `pnpm test` green | root checks |

## Required Test Coverage

- Happy path: full evaluate over a synthetic context; each rule fires in registry order.
- Boundaries: empty lists; `newActivity` null; context at window edges; invalid `now` fail-closed.
- Failure modes: malformed context; adjustment validation failure inside sequence; undo after each.
- Security/privacy: source scan for network/IO/clock/randomness/logging; bounded plain text.
- Determinism/property: fixed-seed 10,000 cases (≤ 10 `it` blocks); repeat-run identical.

## Pre-authorized QA Pins

- `tests/f01/workspace-contract.test.mjs` — extend only the coach-engine `src` file-set arm
  exact/additively for `evaluate.ts`, `evaluate.test.ts`, `rules/registry.ts`, `rules/registry.test.ts`
  (F01's positive pin); nothing else.
- No other guard file is expected to change at F04.

## Risks / Notes

- Property generators must produce **valid** contexts/adjustments (schema-valid shapes) or the test
  proves nothing; include explicit generator validity assertions.
- If `evaluate` needs a rule change for ordering, report to PM — do not edit F02/F03 rule files.
- **PM note from the F01 gate (DR-100 A):** in the property suite (AC-F04-4) treat `repeat_week` copies as
  an **accepted exemption** from the pace-allowance / intensity comparison — copied sessions carry new
  ULIDs and replicate existing plan targets rather than making a target faster — while still asserting
  every other guardrail (weekly volume, race date, one-per-week, past freeze). If a copied target can be
  shown faster than the allowance, report to PM; F01 does not reopen.
