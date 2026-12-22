# Phase 06 Execution Rules

Owner-approved changes for Phase 6. These override slower Phase 5 habits where they conflict.

## 1. Per-Agent Time Log

Orchestrator appends one row to `docs/reports/phase-06/time-log.md` for every agent call:

| Start | End | Agent/task | Duration | Notes |
|---|---|---|---|---|

Use the tool-returned duration. No estimating. Include retries and errored runs. Phase 6 report must state total active time and per-phase-portion totals.

## 2. Capped Feature QA

Each feature QA suite:

- Maximum **50 Vitest acceptance tests** and **15 `node --test` guards**.
- No mutation testing.
- No cross-timezone matrix.
- No full root gauntlet on every feature; run feature suite plus directly affected tests.
- One QA verify pass; one rework max per feature inside the budget.

## 3. One Guard Re-Pin Pass Per Phase

- PM pre-authorizes exact pin extensions in the feature cards.
- Feature QA only updates pins directly broken by that feature and runs its feature suite.
- All remaining cross-phase guard re-pins happen in **one QA pass after the last feature**, before the phase regression.
- Do not re-pin earlier-phase guards repeatedly per feature. List known stale pins in the feature report.

## 4. Parallel Test Authoring

After PM writes a feature card:

1. Launch developer and QA test-authoring in parallel.
2. QA writes tests only, stops.
3. After developer finishes, QA runs the tests and reports.

## 5. Phase End Only

- Fresh clone: once, at final Phase 6 commit.
- Full regression: once.
- PM phase report/gate: once.
- Stop for owner review.

## 6. Scope Control

- Max 4 feature cards for Phase 6.
- No mutation tests, no extra matrix sweeps, no long report histories.
- If a feature passes with 0 blocker/major, PM gates it in one short call.
- Overrun: continue to finish, record exact overrun.
