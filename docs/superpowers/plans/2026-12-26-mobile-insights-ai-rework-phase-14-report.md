# Mobile Insights Rework — Deferred Phase 14 Report

Date: 2026-12-27
Plan: `docs/superpowers/plans/2026-12-26-mobile-insights-ai-rework.md`
Branch: `phase-11-m1-hardening`
Base commit: `6ac5b9e` (end of rework v3; the old Phase 14 card was deferred, not deleted)

## Outcome

The deferred Phase 14 card — **Actual Averages + Expected Race Times** — is implemented. The pure
`@coach/fitness` insights module produces deterministic actual summaries and display-only expected
race times, and the new `ExpectedTimesCard` renders them on Home and Trends with beginner-friendly
explanation lines and an honest empty state.

## Tasks

- **Task 9 — Pure actual averages and deltas (`packages/fitness/src/insights.ts`)**
  - `summarizeActuals({ plan, activities, runReviews, nowLocalDate })` returns per-session actuals
    (pace, distance delta, faster/slower/on-target status), weekly averages and a plan average
    (`planAvg`, `null` when no completed sessions).
  - Uncompleted, unmatched, strength, future, deleted and unusable activity records are ignored.
  - Weekly/plan pace delta compares the same targeted sessions on both sides, weighted by actual
    distance; actual average pace remains overall duration over actual distance.
  - Structural input types keep `@coach/fitness` dependency-free; pure, no I/O, clock or randomness.
  - Tests: `insights.actuals.test.ts` (6 tests).
- **Task 10 — Expected race-times engine**
  - `estimateRaceTimes(input)` returns `vdotEstimate`, `confidence` (`low`/`medium`/`high`),
    reason codes and 5K / 10K / half marathon / marathon predictions via `equivalentTime`.
  - No sessions returns baseline predictions with low confidence and `no_sessions`.
  - Faster/slower sessions move predictions with weighted rolling adjustment; session-kind weights
    and recency decay apply; high RPE / low felt strength and heavy recent strength work dampen
    upward adjustments.
  - Tests: `insights.expected.test.ts` (10 tests).
- **Task 11 — Race anchors, decay window, fatigue damping**
  - Frozen `INSIGHTS_CONFIG` holds the 42-day rolling window, 56-day race-anchor window, ±5 s/km
    on-target tolerance, kind weights, fatigue thresholds/damping, adjustment caps and confidence
    thresholds.
  - A recent all-out race/time trial within the anchor window overrides rolling adjustments;
    stale/future/non-all-out/invalid results are ignored and the latest valid anchor wins.
  - Tests: `insights.anchors.test.ts` (5 tests), including a 10,000-case seeded invariant sweep
    (4s under load) with no NaN/Infinity and increasing positive integer times.
- **Task 12 — Home/Trends expected-times UI**
  - `apps/web/src/dashboard/ExpectedTimesCard.tsx` (`{ estimate, actualAvg }`) shows VDOT with
    confidence, distance/time rows, plain-language reasons, actual average pace/distance, a
    caveat line and an honest empty state.
  - `apps/web/src/dashboard/expectedTimes.ts` builds the view from validated records via
    `selectBaselineVdot` + `summarizePlanActuals`-free pure insights; no plan writes.
  - Mounted on Home (`HomeDashboard`, which now carries profile/goal/strengthReviews in its
    snapshot) and Trends (`TrendsScreen`).
  - Additive `dashboard.expectedTimes` translation keys; shadcn `Card` primitives only.
  - Tests: `ExpectedTimesCard.test.tsx` (4), `expectedTimes.test.ts` (5),
    `expectedTimes.integration.test.tsx` (3, Home + Trends mounts + empty state).

## Verification

- `npx vitest run`: **221 files / 3,313 tests passed** (full workspace).
- `npx tsc -p packages/fitness/tsconfig.json --noEmit`: clean.
- `npx tsc -p apps/web/tsconfig.json --noEmit`: clean.
- Focused `npx eslint ...` on all changed/added files: clean.
- `npx vite build` in `apps/web`: passed (PWA precache generated).
- Hallmark `sloplint` on `ExpectedTimesCard.tsx --scope component`: **0 FAIL, 0 REFLEX, 0 WARN**.
- Existing two-year Trends render budget test passes with the slimmer `<dl>` card and trimmed copy.
  (When the build and full suite are run concurrently, timing-sensitive tests can exceed their
  budgets; the suite passes cleanly when run alone.)

## Decisions

- Expected-times engine is display-only; no planner mutation and no schema changes.
- Reason codes are emitted by the pure package and mapped to beginner copy in the web translation
  layer (keeps `@coach/fitness` copy-free and deterministic).
- Weekly/plan pace-delta weighting uses actual distance of targeted sessions to avoid skew from
  sessions with no pace target.
- Card uses a semantic definition list instead of a table to keep the Trends 2-year render within
  budget and remain readable at 375 px.

## Carryover / next

- Deferred Phase 15 (Plan Editing + Regeneration) is next, pending owner approval.
- Historical `SettingsPage` parallel-load timing flake remains an existing non-Phase-14 note; it
  passed in the final full-suite run.
