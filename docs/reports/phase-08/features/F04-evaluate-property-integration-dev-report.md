# F04 Developer Report — evaluate integration, registry, final barrel

## Outcome

Implemented F04 developer scope: `evaluate`, the 22-rule `RULES` registry, the final 9-name
package barrel, and colocated tests. No F01/F02/F03 rule or pipeline file was changed.

## Files

- Added `packages/coach-engine/src/evaluate.ts`, `evaluate.test.ts`
- Added `packages/coach-engine/src/rules/registry.ts`, `registry.test.ts`
- Updated `packages/coach-engine/src/index.ts`, `index.test.ts`
- Added this report

## Implementation notes

- **REQ-F04-1 (`rules/registry.ts`)**: `RULES` is the frozen 22-entry `readonly Rule[]` in exact
  `R01…R22` order, built from the real rule modules. A module-load runtime check rejects missing,
  reordered, duplicate or malformed entries (exact id sequence, unique ids/codes/why texts,
  non-empty code/why, callable `evaluate`).
- **REQ-F04-2 (`evaluate`)**: runs every rule in `RULES` order with the same context and
  `newActivity`, returns exactly `{ advice, adjustments }`, never mutates inputs, and is pure
  (no clock, randomness, I/O or host TZ). Output is grouped by rule id order; within a rule,
  advice is stably ordered by `date, plannedSessionId, activityId, message` and drafts by the
  existing rule-local deterministic key (`type, targetWeekNo, targetSessionId, reason`).
- **REQ-F04-3 (fail-closed + draft pass-through)**: `evaluate` validates `context.now` through the
  existing `parseNow` grammar and validates every required context field/null `newActivity` shape
  up front, throwing `RangeError` naming the field path and received value before any rule runs.
  As ruled in the card, rule `AdjustmentDraft`s are returned **unchanged** (no
  `proposeAdjustment`-equivalent normalization); guardrail validation remains the caller's
  `validateAdjustment` / `applyAdjustment` step.
- **REQ-F04-4 (barrel)**: `src/index.ts` re-exports relative modules only (`config`, type-only
  `types`, `adjustment-propose`, `adjustment-validate`, `adjustment-apply`, `readiness`,
  `evaluate`, `rules/registry`). Runtime surface is exactly the nine contracted names:
  `ENGINE_CONFIG`, `proposeAdjustment`, `validateAdjustment`, `applyAdjustment`,
  `undoAdjustment`, `AdjustmentValidationError`, `computeReadiness`, `evaluate`, `RULES`.
  No individual rule object is exported.
- **REQ-F04-5 (colocated tests)**: `evaluate.test.ts` covers exact keys, null/empty path,
  id-ordered deterministic output, repeated-call equality, deep-frozen non-mutation, malformed
  `now`/required-field/`newActivity` `RangeError` fail-closed. `registry.test.ts` covers
  completeness/order, unique non-empty metadata, frozen registry and real-module wiring.
  `index.test.ts` pins the final runtime surface and identities.

## Checks (run on this branch)

- `pnpm install --frozen-lockfile`: pass
- `pnpm lint`: pass
- `pnpm typecheck`: pass, **8** `Done`
- `pnpm test` with `NODE_ENV` unset: **143 files / 2769 tests** pass
- `pnpm test` with `NODE_ENV=production`: **143 files / 2769 tests** pass
- `pnpm format:check`: pass
- `pnpm build`: pass (precache 8 / 973.70 KiB)

## QA-owned / carried items

- **Not authored by developer (out of Allowed Files / `tests/**` forbidden)**:
  `tests/phase-08/f04-evaluate-integration/**` seeded 10,000-case property suite and
  `tests/fixtures/phase-08/**`. QA owns those; source exposes the contracted `evaluate`/`RULES`
  surface and determinism/non-mutation guarantees.
- **B-08-04 carried per card note**: `repeat_week` copies remain an accepted exemption from the
  pace-allowance/intensity comparison in the F04 property suite (new ULIDs replicate existing
  plan targets); all other guardrails are still asserted. F01 validation was not changed.
- **Expected QA-owned guard pins currently red (not edited)**:
  `tests/f01/workspace-contract.test.mjs` 57/59 (pre-authorized coach-engine `src` file-set +
  import allowlist extension for `evaluate{,.test}.ts`, `rules/registry{,.test}.ts`);
  `f01`/`f02`/`f03` phase-08 source pins 44/50 (stale barrel 7 → 9 names, flat `src` + evaluate
  pair, rules 48 → 50 files, and F02's “no `./rules` re-export” superseded by F04's required
  `rules/registry` re-export). QA applies those pins.
- No new external dependency, no config/rule threshold change, no AI/UI/network/logging.
