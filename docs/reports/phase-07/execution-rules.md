# Phase 07 Execution Rules

Carry forward the Phase 6 fast rules. These bind PM, developer, and QA.

## Time Log

Append every agent call to `docs/reports/phase-07/time-log.md`: start, end, agent/task, tool-returned duration, notes. Include retries and failed runs.

## Feature Limit

- Maximum **4 feature cards**.
- PM plans concisely; one short gate per feature.
- One rework maximum per feature inside the budget.

## Parallel Test Authoring

After each PM card: launch developer and QA test-authoring together. QA writes only tests, stops. After developer finishes, QA runs the tests.

## QA Caps

Per feature:

- Max **50 Vitest acceptance tests**.
- Max **15 `node --test` guard files**.
- No mutation testing.
- No timezone matrix.
- No per-feature fresh clone or full gauntlet.
- Feature suite + directly affected tests only.

## One Guard Re-Pin Pass

- PM pre-authorizes pins in cards.
- Feature QA updates only pins its feature breaks.
- One full cross-phase guard re-pin pass after the last feature.
- List stale pins in feature reports; do not repeatedly re-pin per feature.

## Phase End

- One fresh clone.
- One full regression.
- One PM phase report/gate.
- Stop for owner review.
