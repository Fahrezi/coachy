# Phase 08 Execution Rules

Carry forward fast rules. Phase 8 adds strict time-log discipline.

## Time Log

Every agent call row in `docs/reports/phase-08/time-log.md` must have exact ISO start, exact ISO end, tool-returned duration, and notes. No `~` timestamps. Include failed/interrupted runs.

## Feature Limit

- Max **4 feature cards**.
- Concise PM planning and short gates.
- Max one rework per feature inside the budget.

## Parallel Test Authoring

After each card: developer and QA test-authoring run in parallel. QA writes tests only, stops. QA verifies after developer finishes.

## QA Caps

Per feature:

- Max **50 Vitest acceptance tests**.
- Max **15 `node --test` guard files**.
- No mutation testing.
- No timezone matrix.
- No per-feature fresh clone or full gauntlet.
- Feature suite plus directly affected tests only.

## One Guard Re-Pin Pass

- PM pre-authorizes pin extensions in cards.
- Feature QA updates only pins the feature breaks.
- One cross-phase guard re-pin pass after the last feature.
- Then one fresh clone, one full regression, one PM phase report/gate, stop.

## Scope Note

Phase 8 = rule engine R01-R14 + adjustment pipeline + 7D review rules R15-R22. No AI, no UI.
