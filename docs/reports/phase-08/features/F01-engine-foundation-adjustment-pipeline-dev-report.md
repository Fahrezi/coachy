# F01 Developer Report

## Task

F01 — coach-engine foundation, adjustment pipeline, guardrails
(`docs/reports/phase-08/features/F01-engine-foundation-adjustment-pipeline.md`).

Delivered: `packages/coach-engine` package contract (two workspace links + `exports`), frozen
`ENGINE_CONFIG`, shared engine types, pure `proposeAdjustment` / `validateAdjustment` /
`applyAdjustment` / `undoAdjustment` + `AdjustmentValidationError` + deterministic diff,
`adjustmentTypeSchema` 4 → 12, updated shared/colocated tests, narrow README refresh, lockfile
coach-engine importer update, and this report.

## Files Changed

- `packages/coach-engine/package.json` — added exactly
  `dependencies: { "@coach/shared": "workspace:*", "@coach/fitness": "workspace:*" }` and
  `exports: { ".": "./src/index.ts" }`; name/private/type/scripts unchanged.
- `packages/coach-engine/src/types.ts` (new) — contracts from `plan.md` §Interface Contracts plus
  `RuleSeverity`, `ReadinessStatus`, `ReadinessReason`, `ValidationViolation`, `AdjustmentDiff`,
  `WeekDiffEntry`, `SessionFieldDiff`, `AdjustmentDiffValue`.
- `packages/coach-engine/src/config.ts` (new) — deep-frozen `ENGINE_CONFIG`; `review: REVIEW_CONFIG`
  reused by identity and derived aliases read from it (plate step, max sets, reduce-weight bounds).
- `packages/coach-engine/src/adjustment-validate.ts` (new) — normalization + all guardrails + pure
  simulation/diff; shared `isValidLocalDate` grammar and pure civil-calendar arithmetic (no host
  clock/TZ, no rollover parser).
- `packages/coach-engine/src/adjustment-propose.ts` (new) — one `proposeAdjustment` entry point.
- `packages/coach-engine/src/adjustment-apply.ts` (new) — `applyAdjustment`,
  `undoAdjustment`, `AdjustmentValidationError`.
- `packages/coach-engine/src/index.ts` — relative barrel with exactly 6 runtime exports and all
  `types.ts` types type-only; `PACKAGE_NAME` removed.
- `packages/coach-engine/src/index.test.ts` — replaced placeholder test with barrel surface pins.
- `packages/coach-engine/src/config.test.ts`, `adjustment-propose.test.ts`,
  `adjustment-validate.test.ts`, `adjustment-apply.test.ts` (new) — 44 colocated tests.
- `packages/shared/src/domain/adjustment.ts` — `adjustmentTypeSchema` now has 12 types (existing 4
  unchanged + 8 Review/Addendum types); comment updated; no new symbol/file.
- `packages/shared/src/domain/adjustment.test.ts` — enum/round-trip/barrel assertions updated 4 → 12.
- `pnpm-lock.yaml` — `packages/coach-engine` importer now lists exactly the two `link:` deps.
- `README.md` — only the three narrow regions: opening summary (one placeholder `agent`,
  coach-engine rule-engine package), `coach-engine/` layout line, "Exists now" workspace count
  2 → 1 placeholder + short coach-engine bullet.

Unchanged (not touched): `packages/fitness`, `packages/planner`, `packages/storage`, `apps/**`,
`db/`, `templates/`, `tests/**`, PM docs, `.openidea/`, `.commandcode/taste/`.

## How To Run

```sh
pnpm install --frozen-lockfile
pnpm vitest run --project packages/coach-engine   # 5 files, 44 tests
pnpm lint && pnpm typecheck && pnpm format:check
env -u NODE_ENV pnpm test
NODE_ENV=production pnpm test
pnpm build
```

## Tests Added

- `config.test.ts` (4): recursive deep-freeze; `ENGINE_CONFIG.review === REVIEW_CONFIG` and
  derived strength aliases; DR-97 adjustment defaults/ranges; readiness defaults + expected RPE.
- `adjustment-propose.test.ts` (9): source normalization; reason sanitization; missing ruleId;
  unknown/malformed drafts fail-closed; nested/oversized/over-key params; 401-char reason not
  truncated; input/context non-mutation; guardrail propagation; `RangeError` naming `now` + value.
- `adjustment-validate.test.ts` (14): compliant draft deterministic/non-mutating; weekly limit +
  red exception + 7-day boundary; volume cap; pain alert/red intensity; race-date immutability;
  past freeze + 14-day horizon boundaries; slower-only pace 5/20 + faster rejection; reduce pct
  5–30; peak/taper strength; plate rounding; strength_reduce bounds; 10-day race boundary;
  per-exercise progression limit; empty-week rest day; invalid `now`/plan dates + offset instant.
- `adjustment-apply.test.ts` (14): all 12 types apply with input untouched and undo deep-equal;
  past session byte-identical + week recompute; deterministic diff; swap_quality_for_easy;
  adjust_pace; repeat_week deterministic 26-char ULIDs; swap_days dates/days; extend_recovery
  0.7 factor; add_rest_day; strength empty diff; strength_move_earlier; validation error;
  detached undo; invalid `now` RangeError.
- `index.test.ts` (2): exact 6-name runtime surface; `ENGINE_CONFIG` identity.
- `packages/shared/src/domain/adjustment.test.ts` (35): 12-type exact order/round-trip; unknown
  ids rejected; barrel validation updated.

## Commands Run

| Command | Result | Evidence |
|---|---|---|
| `pnpm install` | PASS | `Already up to date`; lockfile importer now two `link:` entries |
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` |
| `pnpm lint` | PASS | `eslint .` no output |
| `pnpm typecheck` | PASS | 8 × `Done` (api, agent, fitness, shared, storage, web, coach-engine, planner) |
| `pnpm format:check` | PASS | `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `apps/web build: Done` |
| `pnpm vitest run --project packages/coach-engine` | PASS | 5 files, 44 tests passed |
| `env -u NODE_ENV pnpm test` | 2646 pass / 3 fail | only `packages/shared/src/domain/agent.test.ts` stale 4-type arms (see Known Gaps 1) |
| `NODE_ENV=production pnpm test` | 2646 pass / 3 fail | same 3 out-of-scope shared colocated assertions |
| `node --test tests/f01/workspace-contract.test.mjs` | 52/58 | 6 expected pre-authorized placeholder-block failures |
| `node --test tests/f04/dependency-contract.test.mjs` | 8/9 | 1 expected pre-authorized manifest/importer pin failure |
| `node --test tests/phase-02/f01-.../f01-workspace-manifest.test.mjs` | 9/11 | 2 expected pre-authorized placeholder/dependency pin failures |
| `vitest tests/phase-02/f06-advice-adjustment-agent-schemas` | 123/132 | 9 expected enum-pin failures; see Known Gaps 2 for `f06-property.test.ts` |
| `node --test tests/phase-02/f11-...` | 15/19 | 4 expected README placeholder-inventory pin failures |
| `node --test tests/phase-04/f07-...` | 0/1 | expected README placeholder pin failure |

## Assumptions

- **Scope discipline:** existing colocated `packages/shared/src/domain/agent.test.ts` is not in
  F01's allowed files; it was left untouched (see Known Gap 1).
- **Weekly limit boundary:** "one adjustment per rolling 7-day window ending at `now`" is treated
  as `< 7 × 24 h`; an adjustment exactly 7 days old is allowed; readiness `red` skips the limit.
- **Horizon boundary:** mutable sessions are `localDate > localDate(now)` and
  `<= localDate(now) + 14 days`; `now` accepts the shared `Z` form plus `±HH:MM` per DR-97 and its
  written calendar date is the local date (no host TZ).
- **Pace allowance:** `max(goalPaceSecPerKm, context.fitness.paces.threshold)`; applied to targets
  that become faster in place or are rewritten by `swap_quality_for_easy`; `repeat_week` copies are
  exempt because they replicate existing plan targets rather than making a target faster.
- **Strength params:** accepted aliases are read for target weight (`weightKg`, `newWeightKg`,
  `targetWeightKg`), sets (`sets`, `newSets`, `setCount`, `targetSets`, `addSets`), exercise
  (`exerciseId`), reduce (`reducePct`, `deltaSets: -1`, `reduceSets: 1`, `currentWeightKg` pair),
  and `daysEarlier`/`days`/`shiftDays` (default 1). Plate step is `REVIEW_CONFIG.strength.upperStepKg`
  (2.5 kg); max sets is `maxSetsDefault` (4); reduce bounds are `REVIEW_CONFIG.strength.reduceWeightPct`
  (5–10).
- **Diff shape:** `{ weeks: [{ weekNo, beforePlannedKm, afterPlannedKm }], sessions: [{ weekNo,
  sessionId, field, before, after }] }`; added/removed whole sessions use `field: 'session'`.
  Sorted deterministically by week, session id and fixed field order.
- **`extend_recovery` factor:** `context.template.constraints.recoveryWeekFactor` when valid,
  else `ENGINE_CONFIG.recoveryWeekFactorDefault` (0.7).
- **`repeat_week` IDs:** deterministic 26-char canonical ULID from FNV-1a seed material
  `${source.id}#${targetWeekNo}`; copies use the target week start-date offset.

## Known Gaps

1. **Root test suite: 3 failing assertions in `packages/shared/src/domain/agent.test.ts` (265–268,
   482, 639, 661).** Those phase-2 colocated tests hard-code the old four-type enum expectations
   (`strength_hold`, `extend_recovery`, `strength_add_set` must fail; `proposedAdjustmentSchema`
   out-of-scope). Extending `adjustmentTypeSchema` to 12 per REQ-F01-5 necessarily breaks them.
   The file is **not** in F01's Allowed Files (`tests/**` and shared allowed list cover only
   `adjustment.ts` / `adjustment.test.ts`), so it was not edited; it needs either an Allowed Files
   amendment or a QA/PM pin update. Everything else in `pnpm test` passes (2646/2649).
2. **Affected QA-owned pins not updated (expected, pre-authorized):** `tests/f01/workspace-contract`
   placeholder block, `tests/f04/dependency-contract` importer arm, `tests/phase-02/f01` manifest
   arm, `tests/phase-02/f06` enum-list arms, `tests/phase-02/f11` / `tests/phase-04/f07` README
   inventory arms. Additionally, `tests/phase-02/f06-advice-adjustment-agent-schemas/f06-property.test.ts`
   fails on generated `strength_reduce` (9 failures across 5 files) but is **not** in F01's
   pre-authorized pin list — flagged for QA/PM.
3. **No rules/readiness/`evaluate`** (F02–F04 per card). `types.ts` reserves their contracts only.
4. **No `README.md` edits outside the three cards regions**; other sections remain Phase 4 wording
   except the summary/layout/Exists-now facts required by REQ-F01-11.

## Safety-Critical Code To Review

- **Fail-closed validation:** structural normalization treats unknown types, missing fields,
  nested/oversized params and 401-char reasons as violations with no truncation/clamp; malformed
  dates and `now` throw `RangeError` naming the argument and value.
- **Guardrails:** weekly limit (red exception), +10%/+0.11 volume cap, pain/red intensity block,
  immutable race date, past-session freeze, 14-day horizon, pace allowance, strength peak/taper,
  10-day pre-race, per-exercise weekly progression limit, plate rounding, reduce bounds.
- **Purity:** input plan/context never mutated; date math is pure civil-calendar arithmetic; no
  clock/randomness/I/O/network/DOM/`any`; deterministic ULID/diff ordering.
- **Undo/isolation:** `previous` is a detached deep copy; `undoAdjustment` never mutates the
  applied result and returns a deep-equal plan.
- **Privacy:** reason/params remain bounded plain data; no logging, storage or network calls.

## DR-99 A Amendment (stale shared `agent.test.ts` enum expectations)

DR-99 A amended the F01 Allowed Files to include the developer-owned colocated test
`packages/shared/src/domain/agent.test.ts`, scoped to the stale four-type assertions only. Known Gap 1
is closed; Known Gap 2 (QA-owned pins, incl. `f06-property.test.ts` per DR-99 B) is untouched and
still QA's.

Files changed in this amendment (one file, 5 insertions / 5 deletions):

- `packages/shared/src/domain/agent.test.ts` — three stale "old four-type enum" arms replaced with the
  same shape asserting a genuinely unknown id `'unknown_type'`; paths, issue checks and case count
  unchanged (52 tests, 3 failures → 52 passed):
  - `agentSnapshotSchema` `allowedAdjustmentTypes` (~481–492): `['strength_hold']` →
    `['unknown_type']` at path `limits.allowedAdjustmentTypes.0`, `['adjust_pace', 'extend_recovery']`
    → `['adjust_pace', 'unknown_type']` at path `limits.allowedAdjustmentTypes.1`; that case's title
    now reads "rejects an unknown adjustment type id in the allowlist" (the "four v2 types" wording
    described the stale assertion).
  - `proposedAdjustmentSchema` out-of-scope type arm (~639): `type: 'strength_add_set'` →
    `type: 'unknown_type'`, path `type`.
  - shared `outOfScope` fixture (~649, used by `proposedAdjustmentSchema` / `agentSnapshotSchema` /
    `agentOutputSchema` at ~661–669): `type: 'extend_recovery'` → `type: 'unknown_type'`.
- Unchanged as required: the "accepts an all-four adjustment type allowlist" acceptance (~368–375),
  every other assertion/fixture/snapshot/description, `packages/shared/src/domain/adjustment.ts` and
  `adjustment.test.ts`, `README.md`, and all `tests/**` pins (no QA file touched).

Commands re-run (this amendment):

| Command | Result | Evidence |
|---|---|---|
| `pnpm vitest run packages/shared/src/domain/agent.test.ts` (before fix) | 3 failed / 49 passed | stale arms at 482, 639, 661 |
| `pnpm vitest run packages/shared/src/domain/agent.test.ts` (after fix) | PASS | 52/52 tests, 1 file |
| `pnpm lint` | PASS | `eslint .`, exit 0, no output |
| `pnpm typecheck` | PASS | 8 × `Done` (api, agent, fitness, shared, storage, web, coach-engine, planner) |
| `env -u NODE_ENV pnpm test` | PASS | 116 files, 2649/2649 tests |
| `NODE_ENV=production pnpm test` | PASS | 116 files, 2649/2649 tests |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts f06-advice-adjustment-agent-schemas` | 9 failed / 123 passed (read-only confirmation) | QA pins still red as expected; 1 failure in `f06-property.test.ts` (DR-99 B, QA-owned, untouched) |

Note: the repo `pnpm test` script is `vitest run`, which collects only the `packages/*` / `apps/*`
projects; the `tests/phase-0N/**` acceptance suites are run through their own
`tests/phase-0N/vitest.config.ts` and stay QA-owned, so "shared green" = the two
`packages/shared/src/domain/agent.test.ts` + whole-suite 2649/2649 results above, and "QA pins red" =
the 9 pre-existing `f06` enum/property pin failures recorded in Known Gap 2.
