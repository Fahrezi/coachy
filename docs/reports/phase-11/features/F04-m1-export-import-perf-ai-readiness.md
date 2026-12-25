# F04 — M1 acceptance B: export/import, 2-year render, AI-readiness, clean-room + regression (QA-led, phase-end pass)

## Goal

Close the M1 definition of done with evidence: export/import preserves every review field; a
2-year dataset (built by the F01 generator) renders the dashboard screens inside the budget; the
roadmap §3 AI-readiness checklist is verified item by item; one clean-room run and one full
Phase 01–11 regression pass; then PM writes `docs/reports/m1-report.md` and the phase stops for the
owner.

## Spec References

- `COACH_APP_CLINE_PLAYBOOK.md` Step 8: "a clean-room run; … 2 years of data render within 1
  second; export and import keep every review field; … the AI-readiness checklist in
  `00-ROADMAP.md` Section 3".
- `COACH_APP_ROADMAP.md` §"M1 definition of done" (lines 51–56), §3 "AI-readiness checklist"
  (lines 95–99), §"Phase 11 prompt (new)" (performance line 48).
- `COACH_APP_REVIEW_SPEC.md` §8 ("Export/import keeps all review data").
- `docs/reports/phase-11/execution-rules.md` (phase-end pass: one guard re-pin pass, one fresh
  clone, one full regression, M1 report, phase gate); DR-109, DR-113, `B-09-02`, `B-03-05` (one
  sequential node process for the repo), `B-09-13`, DR-133.

## Requirements

- **REQ-F04-1 QA-led.** QA owns every file in this card; **no production code in scope**. A defect
  needs a PM assignment (explicit file list, one rework loop).
- **REQ-F04-2 Export/import keeps every review field.** Over a `LocalAdapter` on `fake-indexeddb`
  seeded with the F01 12-week demo data plus one `drafts` record and one `weeklyReview` per week:
  `exportAll(db, now)` → `importAll` into a fresh empty database → for each of `runReviews`,
  `strengthReviews`, `followUps`, `weeklyReviews`, `drafts` (and for `activities`, `laps`,
  `strength`, `plans`, `profile`, `settings`): the imported record set is **deep-equal** to the
  exported one, field by field (no key dropped, no value coerced), including every review field the
  review spec names — `feltStrength`, `rpe`, `pain` entries (area, side, severity, `didWhat`),
  `challenges`, `legSoreness`, `soreness`, `couldKeepGoing`, `note`, the strength per-exercise
  `weightKg`/`reps`/`repsInReserve`/`extraSets`/`form`, `nextMorningSoreness`, `lateByHours`,
  `followUp` answers (`nextDaySoreness`), `weeklyReview` answers and draft payloads. Also: the
  export checksum recomputes identically on the re-export, the collection counts match
  `COLLECTION_NAMES` order, and a corrupt import still leaves the database unchanged (existing
  Phase 05 guarantee re-asserted on the demo data).
- **REQ-F04-3 2-year render budget.** Fixture = `generateDemoData({ seed: DEMO_SEED, startDate,
  weeks: 104 })` (F01), no other fixture. Measure in jsdom with `performance.now()` around the
  render of the dashboard screens fed by the seeded demo services — at minimum `TrendsScreen`
  (the 7E displays), `HomeDashboard`, `PlanView` and `AdviceScreen` — **three runs, median
  reported**, plus DOM node count, dataset record counts and the generator's JSON size.
  **Acceptance (DR-133):** median **≤ 1000 ms** for each screen (the spec line, measured in the
  proxy environment) with a **≤ 250 ms headroom target** (a 4× slower device still fits 1 s). If
  the median is above 250 ms and at or below 1000 ms the criterion passes and the measured number,
  a backlog item and an owner action for a real mid-range-phone measurement (`OA-14`, opened at the
  gate) are recorded; above 1000 ms is a **FAIL** and a backlog item with the measured number —
  the fixture, the budget and the assertion are never tuned (DR-113).
- **REQ-F04-4 AI-readiness checklist verification (roadmap §3).** Every item verified with
  evidence on the demo data, table in the QA report:
  1. **`source` on Advice and Adjustment.** Every `Advice` and `Adjustment` record produced on the
     demo data carries `source: 'engine'` (the frozen DR-17/DR-18 schema value; the `'ai'` branch
     exists in the schema and is never produced in M1), plus `status`, `reason`, `createdAt` and —
     for an accepted adjustment — a diff. Also: no M1 module writes `source: 'ai'` (source scan).
     *(PM wording correction, DR-138 / D-F04-1: the card and roadmap §3 said `'rule'`; the frozen
     schema is `'engine' | 'ai'` — no production change.)*
  2. **Check-ins stored per session and readable by the aggregation module.** Every executed
     session in the demo data has its check-in stored under the session's own ids
     (`activityId`/`plannedSessionId` links) and the aggregation reads
     (`buildTrendsModel`, `readinessHistory`, `feltRpeModel`, `painEntryRows`,
     `challengeFrequency`) read them without a bespoke query.
  3. **Readiness over time.** Verified as **derived and reproducible**: for every checkpoint in
     `readinessHistory` over the demo data, recomputing `computeReadiness` from the stored records
     at that date returns the same `status` and `reasons` (deterministic; no clock). PM ruling
     (DR-133): M1 stores per-session check-ins and recomputes readiness deterministically rather
     than storing a readiness snapshot record; no new collection/schema/migration is added in
     Phase 11 — recorded as owner-overridable.
  4. **One proposal function.** Every `Adjustment` record on the demo data comes from the frozen
     DR-105 rule pipeline (`makeDraft` → `evaluate` → `runEngine`) and is written only by
     `writeAdjustmentRecord` — pinned by a source scan (no second producer, no second writer).
     `proposeAdjustment` is defined and exported once; it has **0** production call sites in M1
     (PM wording correction, DR-138 / D-F04-2; a future AI-source card must route through it —
     `B-11-07`).
- **REQ-F04-5 Phase-end pass (execution rules) — one of each.**
  1. **One cross-phase guard re-pin pass**: every point-in-time pin Phase 11 moved (the F01/F02
     pins in DR-133) audited exact/additive; anything still stale **inside the DR-133 scope**
     re-pinned exact/stricter; nothing deleted, skipped, lowered or widened. Anything outside that
     scope: report to PM.
  2. **One fresh `git clone` outside the repository** at the phase HEAD (clone
     `git status --porcelain` empty before and after install): `pnpm install --frozen-lockfile`,
     `pnpm lint`, `pnpm typecheck` (**8** `Done` lines), `pnpm test` in **all four `NODE_ENV`
     values** (unset, `development`, `test`, `production`), `pnpm format:check`, `pnpm build`,
     `pnpm test:e2e` (Phase 9/1 placeholder notice), `wrangler deploy --dry-run`; all
     `tests/f01…f07` + `tests/phase-02…11` node families with **zero `not ok`** (build-bearing
     suites sequential, `B-03-05`); every isolated Vitest runner (phase-02 … phase-11) reported
     **as measured**; `tests/f01/clean-clone.test.mjs` green.
  3. **One full Phase 01–11 regression** with a written report
     `docs/reports/phase-11/phase-regression-report.md` (per-family counts, the fresh-clone
     evidence, every defect with its ruling).
- **REQ-F04-6 M1 report inputs.** The QA report
  `docs/reports/phase-11/features/F04-m1-export-import-perf-ai-readiness-test-report.md` carries
  the evidence tables (export/import field matrix, perf numbers with median/DOM nodes/dataset size,
  AI-readiness checklist, clean-room numbers, regression summary). PM folds it into
  `docs/reports/m1-report.md` at the gate; QA does not write `m1-report.md`.
- **REQ-F04-7 Caps and honesty.** ≤ **50 Vitest tests**, ≤ **15 `node --test` files** for this
  card. Every number reported as measured; a failure is reported, not tuned.

## Scope In

- `tests/phase-11/f04-*/**` (QA-owned); reuse `tests/phase-11/vitest.config.ts` from F03.
- `docs/reports/phase-11/phase-regression-report.md`,
  `docs/reports/phase-11/features/F04-m1-export-import-perf-ai-readiness-test-report.md`.

## Scope Out

- No production change, no new fixture replacing the Phase 09 one, no device-lab or browser
  harness (DR-109), no new dependency, no `m1-report.md` (PM), no tag/merge/approval.

## Allowed Files

- `tests/phase-11/f04-*/**`
- `docs/reports/phase-11/phase-regression-report.md`
- `docs/reports/phase-11/features/F04-m1-export-import-perf-ai-readiness-test-report.md`

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F04-1 | Export → import into a fresh DB round-trips the demo data with every review field deep-equal, checksum stable, counts equal, corrupt import rejected | QA round-trip suite (`fake-indexeddb`, `exportAll`/`importAll`) |
| AC-F04-2 | A 2-year dataset built by `generateDemoData({ weeks: 104 })` renders Home, Trends, Plan and Advice with median ≤ 1000 ms each; median, DOM nodes, record counts and JSON size reported; ≤ 250 ms headroom target noted | QA perf suite (`performance.now()`, 3 runs, median) |
| AC-F04-3 | AI-readiness items 1–4 verified with evidence | QA checklist suite (source scans + behaviour on demo data) |
| AC-F04-4 | One guard re-pin pass done (within DR-133 scope only), nothing lowered | QA pass note in the regression report |
| AC-F04-5 | One fresh clone outside the repo: install/lint/typecheck **8** `Done`/test ×4/format/build/e2e/wrangler dry-run all green; every node family zero `not ok`; every isolated runner reported | `docs/reports/phase-11/phase-regression-report.md` |
| AC-F04-6 | Full Phase 01–11 regression verdict PASS (or the defects listed and ruled) | Regression report |
| AC-F04-7 | Every number reported as measured; no fixture, budget or assertion tuned | Report review at the gate |
| AC-F04-8 | Caps respected (≤ 50 Vitest, ≤ 15 `node --test` files) | Report counts |

## Required Test Coverage

- happy path (round trip, 2-year render, checklist items); boundaries (empty DB import, a single
  review record round trip, the largest dataset size, a 2-year dataset with zero strength sessions);
  invalid input (corrupt export JSON, wrong checksum, unknown collection → rejected, DB unchanged);
  failure modes (import into a non-empty DB with id conflicts → merge semantics unchanged);
  security/XSS (a hostile note string survives the round trip as data and renders as text);
  offline (the render runs with the network unavailable); privacy invariants (export contains only
  local records, no identifier, no token — re-asserted on the demo data).
- Perf: report the median, min, max of three runs; fail loudly if any run throws or the empty
  state renders (the fixture must be the generator's, never a stub).

## Pins

- No earlier pin may be edited in this card except under the DR-133 pre-authorization, and only
  exact/additive (the phase-end pass audits the F01/F02 pins). Everything else red: QA stops and
  reports (DR-133). `tests/f07/**`, `tests/f02/**`, any no-network/no-AI/privacy guard: never.

## Risks / Notes

- jsdom is a proxy, not a phone: the report states the measured environment explicitly and the
  real-device check is the owner action `OA-14` opened at the gate (DR-113 precedent).
- The 2-year fixture is ~4× the Phase 09 one; if the generator's own build time dominates, measure
  it separately and report both numbers (generation vs render) — the budget applies to the render.
- The phase gate cannot claim regression PASS while any QA suite is red (`B-01-06` precedent).
