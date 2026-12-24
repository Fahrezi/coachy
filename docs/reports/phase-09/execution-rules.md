# Phase 09 Execution Rules

Fast rules carried forward from Phase 6-8.

- Max **4 feature cards**.
- Exact ISO start/end/duration in `time-log.md` for every agent call.
- Developer and QA test-authoring run in parallel after each card; QA writes tests only, stops; QA verifies after build.
- Per feature QA caps: **50 Vitest** acceptance tests, **15 `node --test` guard files**, no mutation, no timezone matrix, no per-feature fresh clone.
- Feature QA updates only pins its feature breaks; PM pre-authorizes pins in cards.
- One cross-phase guard re-pin pass after last feature, one fresh clone, one full regression, one phase report/gate, stop for owner review.
- Phase 9 scope: onboarding, dashboard/Home, Plan, Trends, Advice (rule-based), Strength UI, Settings, 7E review displays. No Coach/AI tab, no AI calls, no gateway URL.
