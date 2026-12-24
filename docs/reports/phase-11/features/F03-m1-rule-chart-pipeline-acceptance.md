# F03 — M1 acceptance A: rules R01–R22, charts, accept/reject/undo, no network (QA-led)

## Goal

Prove on the F01 demo data — through the app's own wiring, not a private harness — that every rule
R01–R22 fires when expected and nothing fires when it should not, that every dashboard chart
renders, that a proposed adjustment can be accepted, rejected and undone, and that the M1 build
makes no network call beyond the same-origin `/api/health`.

## Spec References

- `COACH_APP_CLINE_PLAYBOOK.md` Step 8 checks: "every rule R01-R22 fires at least once on the demo
  data and nothing fires when it should not"; "no network calls in the M1 build".
- `COACH_APP_ROADMAP.md` §"Phase 11 prompt (new)": "Verify every dashboard chart, every rule
  R01-R14, and every adjustment accept/reject/undo path against the demo data"; §"M1 definition of
  done" (lines 51–56).
- `COACH_APP_REVIEW_SPEC.md` §7D (R15–R22), §7E (chart list), §"Phase 11 addition: Demo data".
- `docs/reports/phase-09/phase-report.md` + `tests/phase-09/f04-…/**` (the chart set that already
  ships), DR-109 (jsdom, no Playwright), DR-133.

## Requirements

- **REQ-F03-1 QA-led.** QA owns every file in this card. **No production code is in scope.**
  Developers touch production code only for a defect PM assigns in a gate (explicit file list, one
  rework loop).
- **REQ-F03-2 Runner.** Add `tests/phase-11/vitest.config.ts` (the Phase 10 pattern: the five
  `@coach/*` source-barrel aliases, `zod`, React/testing-library aliases to `apps/web/node_modules`,
  `env: { NODE_ENV: 'test' }`, per-file `// @vitest-environment jsdom` for UI suites, `root` =
  `tests/phase-11`), so `pnpm vitest run --config tests/phase-11/vitest.config.ts` runs only
  `tests/phase-11/**`. Root `vitest.config.ts`, the root `test` script and the 11-script inventory
  stay untouched.
- **REQ-F03-3 Fixtures come from the generator.** Every phase-11 suite builds its records with
  `generateDemoData` from the `@coach/shared` barrel (F01) — no hand-written parallel fixture for
  the demo dataset. A `services` double (`AppServices` = in-memory `StorageAdapter`, `now`,
  `timeZone`) is seeded by the same loader path the button uses (`apps/web/src/demoData/loadDemoData.ts`)
  or by an equivalent adapter write loop in the test helper.
- **REQ-F03-4 Rule matrix — fires.** `evaluate` (via the app's `loadEngineRecords` +
  `buildEvaluateContext` + `runEngine` path where practical, else `evaluate(buildEvaluateContext(...))`)
  over the 12-week demo data emits advice with every `ruleId` **R01 … R22 at least once across the
  dataset**. Per rule: one named test asserting the rule id is present, at least one advice asking
  for a concrete session/date the dataset owns, and the rule's own `severity`/`why` present. A rule
  that cannot fire is a **generator defect (F01) reported by QA**, never worked around in F03.
- **REQ-F03-5 Rule matrix — does not fire.** On the demo data, the negative assertions:
  - the clean normal-block weeks produce **none** of the alert-type rules the scenario data shows
    elsewhere (assert per rule on the clean window: R01, R02, R04, R05, R06, R07, R08, R11, R12,
    R13, R15, R17, R20, R21, R22 absent in the clean window, evaluated with a context windowed to
    those weeks);
  - the demo dataset produces **no** advice from a rule whose trigger is absent by construction
    (e.g. no R16 when the challenge subset is removed, no R17 when the skipped-session subset is
    removed, no R18/R19/R20/R21 when the strength subset is removed) — asserted by generating a
    trimmed dataset with the same generator and seed;
  - every rule emits nothing for an empty history (no activity, no review) and the engine returns
    a deterministic, stable ordering on repeat runs (same input → identical output, ids included).
- **REQ-F03-6 Every dashboard chart on the demo data.** Rendered through the real screens
  (`HomeDashboard`, `PlanView`, `ActivityDetail`, `TrendsScreen`, `AdviceScreen`,
  `StrengthLog`) against the seeded demo services: planned vs actual weekly volume, long-run
  progress, easy-pace trend, VDOT trend, load ratio, readiness green/amber/red with reasons, the
  7E displays (felt-strength and RPE over time, pain map grouped by area + side with per-area
  timeline, 6-week challenge frequency, per-exercise strength progress with weight/reps/RIR,
  readiness history), review markers on Plan/Activity, and the Advice tab's advice lines with
  their why and proposed adjustments with Accept / Reject / Undo. Each chart renders a series (not
  the empty state) whose length matches the model built from the same records; the pain map shows
  the left-calf pain entry; the strength progress shows the RIR-bearing exercises.
- **REQ-F03-7 Accept / Reject / Undo on the demo data.** Through `runEngine` → `acceptAdjustment`,
  `rejectAdjustment`, `undoLastAccepted`: at least one proposed adjustment is accepted (plan
  changes, diff rendered, status `accepted`), at least one is rejected (plan unchanged, status
  `rejected`), and the accepted one is undone (`undoLastAccepted` restores the plan; Undo is
  offered for the most recent accepted adjustment only). A guardrail refusal path is exercised
  too: a proposal `validateAdjustment` refuses renders a disabled Accept with its violation list
  (no adjustment from the demo data may be accepted into a peak/taper/pain block).
- **REQ-F03-8 No network in the M1 build.** Scanning assertions: `apps/web/src/**` (non-test
  modules) calls `fetch(` from exactly one site (`apps/web/src/api/health.ts`, same-origin
  `/api/health`), and contains no `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`,
  `importScripts`, `navigator.serviceWorker.register` beyond the existing PWA registration, and no
  external `http(s)://` URL; `packages/shared/src/demo/**` and `apps/web/src/demoData/**` contain no
  URL and no network call; the built `dist/**` (after `pnpm build`, run sequentially per `B-03-05`)
  contains no second endpoint, no AI/coach route, no external origin, and the PWA runtime rules
  stay the Phase 01 set (no new caching route for `/api/`).
- **REQ-F03-9 No assertion lowered.** No existing guard is edited in this card. Any earlier pin
  that is red: **QA stops and reports** to PM.
- **REQ-F03-10 Report.** `tests/phase-11/f03-*/**` plus the QA test report
  `docs/reports/phase-11/features/F03-m1-rule-chart-pipeline-acceptance-test-report.md` with the
  rule matrix table (R01–R22: fires yes/no, the scenario week, the assertion), the chart table, the
  accept/reject/undo evidence and the no-network scan output. Caps: **≤ 50 Vitest tests,
  ≤ 15 `node --test` files**.

## Scope In

- `tests/phase-11/vitest.config.ts`, `tests/phase-11/f03-*/**` (QA-owned).
- QA report `docs/reports/phase-11/features/F03-m1-rule-chart-pipeline-acceptance-test-report.md`.

## Scope Out

- No production change (unless PM assigns a defect), no rule/threshold/config change, no
  Playwright, no new dependency, no change to Phase 08/09/10 suites, no 2-year performance run or
  export/import round trip (F04), no `m1-report.md` (PM, at the gate).

## Allowed Files

- `tests/phase-11/vitest.config.ts`, `tests/phase-11/f03-*/**`
- `docs/reports/phase-11/features/F03-m1-rule-chart-pipeline-acceptance-test-report.md`

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F03-1 | The phase-11 runner runs only `tests/phase-11/**`; root config/scripts untouched | Runner command + `tests/f01`/`tests/f07` root-script pins green |
| AC-F03-2 | Every rule R01–R22 fires at least once on the 12-week demo data through the app's engine path | QA rule matrix (22 named cases + a summary assertion on the rule-id set) |
| AC-F03-3 | Nothing fires when it should not: clean-window absence set, trimmed-dataset absence set, empty history, deterministic ordering | QA negative matrix |
| AC-F03-4 | Every dashboard chart and 7E display renders from the demo data with the right series and no empty state | QA chart suite (one test per chart + pain map and strength-progress specifics) |
| AC-F03-5 | Accept, reject and undo each work on the demo data; Undo is offered for the most recent accepted only; a refused proposal disables Accept with its violations | QA pipeline suite through `runEngine` / `acceptAdjustment` / `rejectAdjustment` / `undoLastAccepted` |
| AC-F03-6 | No network call beyond the same-origin `/api/health`, in `apps/web/src`, in the demo modules and in `dist/**`; the PWA runtime rules are unchanged | QA scan + built-dist scan (sequential with the build-bearing suites) |
| AC-F03-7 | Every fixture is generated by `generateDemoData`; no parallel hand-written demo fixture | QA source scan of `tests/phase-11/**` |
| AC-F03-8 | Determinism: the same seed and `now` produce identical advice ids and ordering across two runs and two processes | QA determinism case |

## Required Test Coverage

- happy path (rule fires, chart series, accept); boundaries (exactly the threshold values, the
  6-week challenge window edge, the 4-week strength window edge, the 84-day activity window edge,
  the last-week boundary); invalid input (a malformed context → `evaluate` `RangeError`, no partial
  advice); failure modes (engine throw → the screen's roll-call error line, stored records still
  shown); security/XSS (a hostile note string renders as text in the advice/diff rows);
  offline / 375 px (chart screens render with the network off; class pins from the Phase 09
  pattern where the suite touches layout); privacy invariants (no data leaves the page, the adapter
  recorder shows local writes only).

## Pins

- No earlier pin is expected to move in this card. **Nothing is pre-authorized for edit here** —
  a red earlier pin means QA stops and reports (DR-133).

## Risks / Notes

- The negative-control halves need a context windowed to the clean weeks; build it with the same
  `buildEvaluateContext` (its windows are contract constants), never by editing the demo dataset in
  place.
- jsdom renders: use the Phase 09 DOM helpers where they exist; do not re-implement chart oracles.
