# F01 — coach-engine foundation, adjustment pipeline, guardrails

## Goal

Give `packages/coach-engine` its real package contract (workspace links + `exports`), frozen engine
config and shared types, and the pure adjustment pipeline every later source must use:
`proposeAdjustment`, `validateAdjustment`, `applyAdjustment` (diff + undo), with the build-plan and
Addendum 11C guardrails. Extend the shared adjustment type enum with the Review/addendum types and
refresh `README.md` for the placeholder → real package change.

## Spec References

- Build plan Phase 8 (lines 495–523): `evaluate` contract, guardrails, "no accepted adjustment ever breaks
  the guardrails".
- Addendum 11C (lines 313–324) non-AI parts: `applyAdjustment`, action types, past sessions frozen,
  next-14-day horizon, weekly +10%, race date, one adjustment per week unless red.
- Review §6.2 guardrails, §6.3 `REVIEW_CONFIG`, §7 Phase 7D adjustment types lines 307–310.
- Roadmap §3: `Adjustment`/`Advice` source `'rule'|'ai'`, one `proposeAdjustment` entry point.
- DR-02, DR-50, DR-58, DR-95, DR-96, DR-97, DR-98, DR-99.

## Requirements

- REQ-F01-1: `packages/coach-engine/package.json` keeps name/private/type/scripts and declares exactly
  `dependencies: { "@coach/shared": "workspace:*", "@coach/fitness": "workspace:*" }`,
  `exports: { ".": "./src/index.ts" }`; no dev/peer/optional dependency, no external dependency. The
  `pnpm-lock.yaml` coach-engine importer lists exactly those two `link:` entries.
- REQ-F01-2: no `PACKAGE_NAME` remains; `src/index.ts` is a barrel of relative re-exports (no default
  export, no side effects). Package is pure: no node builtin, no I/O, no `Date.now()`, no argless
  `new Date()`, no `Math.random()`, no `fetch`/storage/DOM, no `any` without a comment.
- REQ-F01-3: `src/types.ts` defines the contracts in `plan.md` §Interface Contracts (`EvaluateContext`,
  `StrengthContext`, `FitnessContext`, `PastAdvice`, `EngineAdvice`, `AdjustmentDraft`, `RuleResult`,
  `Rule`, `ReadinessResult`, `ValidationResult`, `AdjustmentContext`, `AppliedAdjustment`). Types only.
- REQ-F01-4: `src/config.ts` exports one deep-frozen `ENGINE_CONFIG` containing every engine threshold
  (ranges and defaults per `plan.md` and DR-97). Review thresholds are read from shared `REVIEW_CONFIG`
  and never duplicated.
- REQ-F01-5: `packages/shared/src/domain/adjustment.ts` `adjustmentTypeSchema` gains exactly the eight
  new types (`swap_quality_for_easy`, `add_rest_day`, `extend_recovery`, `strength_increase_weight`,
  `strength_add_set`, `strength_hold`, `strength_reduce`, `strength_move_earlier`) — 12 total; the
  existing four stay; no new file, no new export symbol, no file-count change under `packages/shared/src`.
- REQ-F01-6: `proposeAdjustment(input, context)` returns `{ adjustment: AdjustmentDraft, validation }`;
  it normalizes `source: 'engine'`, validates `ruleId` presence and the flat `params` shape (shared
  `adjustmentParamsSchema` limits: ≤ 20 keys, values string ≤ 200 / number / boolean / null), keeps a
  bounded plain-text `reason` (≤ 400) and never mutates `input` or `context`. Invalid input is
  fail-closed (violation code, no repair/clamp).
- REQ-F01-7: `validateAdjustment(adjustment, context)` returns `{ ok, violations }` with stable code
  strings. It enforces all guardrails in `plan.md` §Guardrails: max one adjustment per 7 days ending at
  `now` unless readiness red; weekly volume never above previous non-recovery week × template
  `maxWeeklyIncreasePct` (default 10%, +0.11 km floor); no intensity/pace/set/weight increase after a
  pain alert or while readiness red; race date never moves; only sessions with `localDate > localDate(now)`
  and `<= now + 14 days` may change; paces never faster than the goal-pace/VDOT-trend allowance
  (`ENGINE_CONFIG`); strength proposals never increase in `peak`/`taper`, respect the 10-day pre-race
  last-heavy-session rule, at most one progression per exercise per week, plate rounding, and
  `strength_reduce` bounds (5–10% or −1 set). Deterministic, no input mutation.
- REQ-F01-8: `applyAdjustment(plan, adjustment, context)` throws `AdjustmentValidationError` (name +
  `violations`) when validation fails, else returns `{ plan, diff, previous, adjustment }` for all 12
  types. The original `plan` is untouched (structural deep copy), past sessions are byte-identical,
  only mutable sessions change, affected weeks' `plannedKm` is recomputed, `plan.version`/`updatedAt`
  untouched (no clock) — or per DR-97 exact rule, and `diff` lists changed weeks and session `field`
  before/after values in deterministic order. `undoAdjustment(applied)` returns a plan deep-equal to
  `applied.previous`.
- REQ-F01-9: action semantics per DR-97: `reduce_volume` pct 5–30; `adjust_pace` slower-only
  `slowBySecondsPerKm` 5–20 applied to future targets; `swap_quality_for_easy` rewrites a future quality
  session to easy kind + easy pace; `repeat_week` copies the previous week into the target week with
  deterministic ULIDs; `extend_recovery` marks the next future non-recovery week as recovery at the
  configured factor; `add_rest_day` removes a named future session but never empties a week; strength
  weight/set types validate and carry params with an empty plan diff; `strength_move_earlier` re-dates a
  future strength session earlier; `swap_days` swaps two future sessions' dates.
- REQ-F01-10: `cards`/dates: every date comparison uses validated calendar components (shared
  `isoDateTimeSchema` / `localDateSchema` grammar), never `Date.parse` rollover; invalid `now`/dates throw
  `RangeError` naming the argument and value.
- REQ-F01-11: `README.md` is refreshed narrowly for the tree fact: summary states one placeholder
  (`agent`) and the coach-engine rule-engine package; layout line for `packages/coach-engine`; "What
  exists" count 2 → 1 placeholder with a short coach-engine bullet. No other README section changes.
- REQ-F01-12: no AI, no UI, no network, no new external dependency; `packages/fitness`, `packages/planner`,
  `packages/storage`, `apps/**`, `db/`, `templates/` unchanged.

## Scope In

- `packages/coach-engine` package foundation, config, types, adjustment pipeline (`proposeAdjustment`,
  `validateAdjustment`, `applyAdjustment`, `undoAdjustment`, diff), `index.ts`/`index.test.ts`.
- Shared `adjustmentTypeSchema` extension + its colocated test.
- `pnpm-lock.yaml` coach-engine importer; narrow `README.md` refresh.

## Scope Out

- Rules R01–R22, readiness, `evaluate` (F02–F04).
- Any UI, route, network, AI, storage, planner/fitness/storage source change.
- New external dependencies.

## Interface Contract

See `plan.md` §Interface Contracts verbatim. Barrel exports at this card:
`ENGINE_CONFIG`, `proposeAdjustment`, `validateAdjustment`, `applyAdjustment`, `undoAdjustment`,
`AdjustmentValidationError`, and all types from `src/types.ts` (type-only). Rule/readiness exports arrive
in F03/F04.

`AdjustmentValidationError extends Error` with `name = 'AdjustmentValidationError'` and readonly
`violations: ValidationViolation[]`.

## Allowed Files

- `packages/coach-engine/package.json`
- `packages/coach-engine/src/index.ts`
- `packages/coach-engine/src/index.test.ts`
- `packages/coach-engine/src/types.ts`
- `packages/coach-engine/src/config.ts`
- `packages/coach-engine/src/config.test.ts`
- `packages/coach-engine/src/adjustment-propose.ts`
- `packages/coach-engine/src/adjustment-propose.test.ts`
- `packages/coach-engine/src/adjustment-validate.ts`
- `packages/coach-engine/src/adjustment-validate.test.ts`
- `packages/coach-engine/src/adjustment-apply.ts`
- `packages/coach-engine/src/adjustment-apply.test.ts`
- `packages/shared/src/domain/adjustment.ts`
- `packages/shared/src/domain/adjustment.test.ts`
- `packages/shared/src/domain/agent.test.ts` (**DR-99 A** — stale four-type expectations only: the
  `agentSnapshotSchema` `allowedAdjustmentTypes` arms and the `proposedAdjustmentSchema` out-of-scope
  type arms, each re-pinned to a genuinely unknown id, "unknown id rejected" kept in every arm; the
  "all four v2 types" acceptance arm stays as-is; no other assertion or fixture)
- `pnpm-lock.yaml` (coach-engine importer only)
- `README.md` (only the three narrow regions named in REQ-F01-11)
- `docs/reports/phase-08/features/F01-engine-foundation-adjustment-pipeline-dev-report.md`

QA-owned only: `tests/phase-08/f01-engine-foundation/**`, `tests/fixtures/phase-08/**`, and the
pre-authorized pins below (including the **DR-99 B** `f06-property.test.ts` extension).

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F01-1 | Manifest/lockfile contract: two workspace links, `exports`, no external/dev/peer/optional; frozen lockfile install passes; root `typecheck` 8 `Done` | `pnpm install --frozen-lockfile`, manifest pins, `pnpm typecheck` |
| AC-F01-2 | Purity: no `PACKAGE_NAME`, no node builtin / I/O / clock / randomness / DOM / network in `src`; barrel relative only | source scan + QA guard |
| AC-F01-3 | `ENGINE_CONFIG` deep-frozen with all thresholds; `REVIEW_CONFIG` reused not duplicated | `config.test.ts` + scan |
| AC-F01-4 | Shared enum has the 12 types; the 4 existing unchanged; schema round-trip for each new type; no new symbol/file | `adjustment.test.ts` + QA pin |
| AC-F01-5 | `proposeAdjustment` normalizes, validates flat params/reason, fail-closed, non-mutating | colocated + QA acceptance |
| AC-F01-6 | `validateAdjustment` rejects each guardrail (one per case) with its stable code and accepts compliant drafts; non-mutating | colocated + QA acceptance |
| AC-F01-7 | `applyAdjustment` returns new plan + deterministic diff, leaves input plan untouched, past sessions identical, throws `AdjustmentValidationError` on invalid; `undoAdjustment` returns previous deep-equal | colocated + QA acceptance |
| AC-F01-8 | All 12 types apply per REQ-F01-9; `strength_increase_weight`/`add_set` rejected in `peak`/`taper` and after pain alert | colocated + QA acceptance |
| AC-F01-9 | Dates: invalid `now`/dates fail closed with `RangeError`; no host-TZ/clock dependency; same input → same output | colocated + determinism test |
| AC-F01-10 | README reflects one placeholder (`agent`) and coach-engine real; pre-authorized README pins green | README pins |
| AC-F01-11 | Affected guard pins updated exactly/additively (see below); no other guard touched; lint/format/typecheck green | guard suite |

## Required Test Coverage

- Happy path: each adjustment type applied with a valid draft; undo; propose → validate → apply.
- Boundaries: one adjustment per week at 7 days; 10% weekly volume (+ 0.11 floor); 14-day horizon/past
  freeze at `now` and `now + 14`; plate rounding 2.5/5 kg; reduce 5/10%; pace 5/20 s/km; sets 1 → 4 max;
  race date exactly 10 days away; readiness `red` exception to the weekly limit.
- Invalid input: malformed draft, unknown type, extra/oversized params, missing ruleId, invalid `now`,
  negative pct, faster pace, empty-week rest day, non-multiple plate weight — all fail closed, no mutation.
- Failure modes: `applyAdjustment` on invalid draft throws with violations; `undoAdjustment` never
  mutates the applied result.
- Security/privacy: free text (`reason`) bounded/plain; no logging; no network; no storage.
- Determinism: repeated calls deep-equal; no `Date.now`/randomness.

## Pre-authorized QA Pins (F01; exact, additive/stricter, before → after in QA report; DR-99 amendments marked)

- `tests/f01/workspace-contract.test.mjs` — retire the `packages/coach-engine` placeholder block and add
  the positive pinning block (manifest with the two workspace links + `exports`, tsconfig, relative
  barrel, delivered `src` file set, no node/zod/external imports beyond the workspace links).
- `tests/f04/dependency-contract.test.mjs` — `PACKAGE_IMPORTER_DEPS` gains
  `'packages/coach-engine': ['@coach/shared', '@coach/fitness']`; lockfile importer exact arm for
  `packages/coach-engine` (two `link:` dependencies, no dev/external); all other arms byte-identical.
- `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs` —
  `DEPENDENCY_FREE_PACKAGES` becomes `['agent', 'fitness']` with a positive arm for coach-engine's two
  workspace links and its lockfile importer; agent/fitness arms byte-identical.
- `tests/phase-02/f06-advice-adjustment-agent-schemas/{advice-adjustment.acceptance.test.ts,barrel.acceptance.test.ts,agent-output.acceptance.test.ts,agent-snapshot.acceptance.test.ts,f06-fixtures.ts}`
  — only the adjustment-type enum list arms (4 → 12; replace `strength_hold`-must-fail with a genuinely
  unknown id; `agentSchema.limits.max(4)` stays). Nothing else in those files changes.
- `tests/phase-02/f06-advice-adjustment-agent-schemas/f06-property.test.ts` (**DR-99 B**, QA only) —
  only the two generated bad-id pick lists: `engine.proposedAdjustments.0.type` (`strength_reduce`,
  `extend_recovery`) and `limits.allowedAdjustmentTypes` (`strength_hold`, `swap_quality_for_easy`),
  each re-pointed to a genuinely unknown id; seeded case counts, families, bounds, `issueAt` paths and
  determinism arms byte-identical. Developer must not edit this file.
- `tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs` and
  `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts` — only the placeholder-inventory
  arms (2 → 1 placeholder: `agent`) and the coach-engine layout/summary wording; negative controls kept.

Everything else must stay green unedited; anything outside this list → QA stops and reports.

## Risks / Notes

- `packages/shared/src/domain/adjustment.ts` comment text mentions Phase 8 extension; update comment only.
- The developer runs `pnpm install` to update the lockfile importer (workspace links only, no network
  fetch of new packages expected); report the resolved diff.
- **DR-99:** `packages/shared/src/domain/agent.test.ts` is a developer-owned colocated test now in Allowed
  Files for its stale four-type assertions only; `tests/phase-02/f06-.../f06-property.test.ts` is a
  QA-only exact pin extension. Developer edits `packages/**` tests, QA edits `tests/**` pins.
