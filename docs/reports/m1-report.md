# M1 Report — Monitor MVP (Phases 1–11)

- **M1 definition of done: MET on the recorded QA + PM evidence** — every item below has a measured
  verdict **PASS** (`docs/reports/phase-11/phase-regression-report.md` §3, one fresh clone outside
  the repository at `bfe3e31` plus the two regression fixes; **0 production-behaviour defects**).
- **M1 acceptance verdict (PM): PASS on evidence — milestone acceptance is the owner's.**
  Phases 01–10 are owner-approved; Phase 11 is **complete and `awaiting_owner`**
  (`docs/reports/phase-11/phase-gate.md`, `OA-15`). **The `m1-ready` tag is written by the
  orchestrator only AFTER `docs/reports/phase-11/OWNER_APPROVED.md`** — no tag exists, nothing is
  merged, no deploy or secret command was run.
- Branch `phase-11-m1-hardening`, HEAD `04bb5b0` (phase-end commit carrying the two regression
  fixes and the Phase 11 reports); base `integration` at Phase 10 merge `e7ad9e7`.
- Phase 11: **4/4 features ACCEPT at rework loop 0** (rework budget unspent), 0 open defects.

## 1. M1 definition of done (roadmap §"M1 definition of done")

| DoD item | Evidence | Verdict |
|---|---|---|
| Onboarding from plain race results → VDOT, predicted times, easy-pace range, goal feasibility, generated plan | runners phase-02 **2376**, phase-03 **742**, phase-04 **1102** green; node guards `tests/phase-02` **271/271**, `tests/phase-03` **207/207**, `tests/f03` **83/83**, `tests/f04` **129/129** | **PASS** |
| Log a run (manual or file), complete a check-in, see planned vs actual, weekly volume, long-run progress, easy-pace trend, VDOT trend, load ratio and readiness (green, amber, red) with reasons | runners phase-06 **142**, phase-07 **184**, phase-08 **164**, phase-09 **190** green; F03 chart suite renders every chart and 7E display with series equal to its model (13 readiness checkpoints: green 2 / amber 8 / red 3, reasons in `reasonWords`) | **PASS** |
| Rule-based advice and proposed adjustments after each session; accept or reject with a diff; undo | F03 `AC-F03-2/3/5`: R01–R22 fire on the demo data, negatives stay silent; Accept writes a new plan version + diff (`accepted`), Reject leaves the plan byte-unchanged, `undoLastAccepted` restores the previous plan (`proposed`), Undo offered for the most recent accepted only, R22 refusal disables Accept with violations listed | **PASS** |
| Re-baseline (new race or time-trial result) regenerates only future weeks | runner phase-04 **48 files / 1102** green (F05/F06 diff and re-baseline, 8 `NODE_ENV` × `TZ` byte-identity probes) | **PASS** |
| Everything works offline; export/import round-trip; no account, no server data, no network call except the optional page load | export/import **229 records / 14 collections** deep-equal, checksum stable and independently recomputed, 7 corrupt inputs rejected with the DB unchanged; only fetch site `apps/web/src/api/health.ts` (`/api/health`), built `dist/**` endpoints `['/api/health']`, 0 alternate transports, 0 AI/coach routes, PWA runtime rules = the Phase 01 set, XSS notes render as text | **PASS** |
| Phase 11 prompt additions: deterministic seeded demo-data generator, "Load demo data" button, every rule and chart verified on demo data, 2 years of data renders within 1 second | F01–F04 all ACCEPT (§4–§10); 2-year medians ≤ 1000 ms per screen (worst 294.8 ms) with the honest jsdom caveat and `OA-14` for the real-device measurement | **PASS** |
| AI-readiness checklist (roadmap §3), verified at the end of M1 | `AC-F04-3` items 1–4 verified (§11); `ai_coach` false, no AI dependency, no gateway URL, no AI configuration surface | **PASS** |

## 2. Phases 1–11 summary

| Phase | Title | Features | Headline delivery | State |
|---|---|---|---|---|
| 01 | Workspace, root tooling, health API, PWA shell | 7 | pnpm workspace + root scripts, `apps/api` Hono `/api/health`, PWA manifest/icons/service worker, DEV-only demo stub, `test:e2e` placeholder, README | owner-approved |
| 02 | Shared schemas and primitives | 11 | record envelope + ULID, units/date helpers, goal/profile/settings/activity/plan/advice/adjustment/review schemas, review enums + EN translation, `StorageAdapter` + `mergeRecords` | owner-approved |
| 03 | Fitness model | 6 | `vdotFromResult`, `equivalentTime`, `trainingPaces`, baseline VDOT selection, goal feasibility, volume readiness | owner-approved |
| 04 | Planner | 7 | pace tokens + expression parser, `parseTemplate` (JSON/CSV), `generatePlan` + warnings, built-in `marathon-2day-v1` template, `diffPlans` + `rebaselinePlan`, README refresh | owner-approved |
| 05 | Local database | 3 | Dexie `LocalAdapter` over the nine base collections, five review tables + v1→v2 migration + persist helper, `exportAll`/`importAll` with `sha256:` checksum | owner-approved |
| 06 | Activity import (no Strava) | 4 | activity write path + duplicate detection, pure FIT/GPX/TCX parsers, worker upload/preview/save, manual entry + matching + backfill | owner-approved |
| 07 | Reviews 7B + 7C | 4 | review data seam + drafts + pending derivation, run review flow, strength session logging, strength review + next-morning follow-up + progress chart | owner-approved |
| 08 | Rule engine | 4 | adjustment pipeline + guardrails, rules R01–R14, readiness §6.1 + rules R15–R22, `evaluate` + 22-entry registry (10,000-case property suite) | owner-approved |
| 09 | Onboarding + dashboard UI + 7E | 4 | `AppServices` seam, 11 routes + 7-link nav, onboarding wizard + Fitness, Home + Advice (engine integration, Accept/Reject/Undo), Plan/Activity/Strength/Trends + 7E review displays | owner-approved |
| 10 | Calendar `.ics` download | 2 | `buildPlanIcs` (RFC 5545, stable UIDs, `VTIMEZONE`, `VALARM` on long runs) + download button on `/plan` and in Settings; `ical.js` test-only | owner-approved |
| 11 | Demo data + M1 hardening | 4 | deterministic seeded demo generator (12-week + 104-week), "Load demo data" button, M1 acceptance A (rules R01–R22, charts, accept/reject/undo, no network), M1 acceptance B (export/import, 2-year budget, AI-readiness, clean-room regression) | **`awaiting_owner`** |

**56 features** delivered across the eleven phases; **7 rework loops** used in total, one each
(Phase 01 F06, Phase 02 F08, Phase 03 F06, Phase 04 F03 and F04, Phase 06 F02, Phase 08 F02);
every other feature at rework loop 0; **0 production-behaviour defects at the Phase 01–11
regression**.

## 3. State at the M1 close (Phase 01–11 regression, one fresh clone)

Root: install `--frozen-lockfile` 0 · lint 0 · **typecheck 8 `Done`** · **`pnpm test` 177 files /
3080 tests under `NODE_ENV` unset, `development`, `test` and `production`** · format 0 · build 0
(394 modules; JS 981.38 kB gzip 290.90; CSS 12.01 kB; PWA precache **8 entries / 1325.06 KiB** —
record only) · `pnpm test:e2e` 0 (placeholder) · `wrangler deploy --dry-run` 0.

Durable node guards: **1499 / 1499 assertions across 122 files in 16 families, zero `not ok`**
(`tests/f01…f07` 533 + `tests/phase-02` 271 + `phase-03` 207 + `phase-05` 148 + `phase-06` 57 +
`phase-07` 62 + `phase-08` 60 + `phase-09` 65 + `phase-10` 46 + `phase-11` 50).

Isolated Vitest runners (all green): phase-02 **2376** · phase-03 **742** · phase-04 **1102** ·
phase-05 **553** · phase-06 **142** · phase-07 **184** · phase-08 **164** · phase-09 **190** ·
phase-10 **91** · phase-11 **161** (F01 49, F02 33, F03 50, F04 29) — 324 files / 5705 tests.

## 4. Demo data (Phase 11 F01 + F02)

- **Generator** `packages/shared/src/demo/**` (`DEMO_SEED`, `DEMO_PROFILE`, `generateDemoData`,
  `demoDatasetCounts`): deterministic, seeded, synthetic only — same input → deep-equal dataset,
  different seed → different dataset, no clock/`Math.random`/`node:*`/I/O; every record validated
  by its shared schema with fail-closed `RangeError`; canonical ULIDs. 12-week dataset:
  20 activities / 62 laps / 36 strength sessions / 22 run reviews / 36 strength reviews /
  36 follow-ups / 12 weekly reviews / 12 plan weeks; 104-week (2-year): 204 / 623 / 312 / 206 /
  312 / 312 / 104 / 104 (1,815,134 B). No `advice` / `adjustments` / `drafts` in the data — the
  app's own engine run produces them.
- **"Load demo data"** button on `/settings` (accessible name "Load demo data", "Demo data" `<h2>`):
  shipped in the production build (no `DEV` gate), single click on an empty store writes the ten
  collections through `services.adapter` only (228 writes), two-step confirm on a non-empty store,
  idempotent upsert, nothing written to `advice`/`adjustments`/`drafts`/`syncQueue`; removal
  surface = one directory + one import line + one JSX line.

## 5. Rules R01–R22 on the demo data

- **All 22 rules R01–R22 fire at least once** on the 12-week demo data through the app path
  `loadEngineRecords → buildEvaluateContext → evaluate`; the fired rule-id set is exactly
  `R01…R22` (no unregistered id).
- **Nothing fires when it should not:** a clean two-week window carries none of R01, R02, R04,
  R05, R06, R07, R08, R11, R12, R13, R15, R17, R20, R21, R22 and 0 advice; trimmed datasets
  (same generator + seed) drop R16 (no challenges), R17 (no skipped reviews) and R18–R21 (no
  strength subset); empty history gives 0 advice / 0 drafts; repeat runs and two processes
  (`TZ=UTC` vs `America/New_York`) are identical.
- **Engine design note (ruled at the F03 gate):** R18 / R19 / R20 emit adjustment **drafts only**
  (`strength_increase_weight` 36, `strength_add_set` 36, `strength_reduce` 7); R21 emits advice and
  drafts. Not a defect, no card change.

## 6. Charts and 7E displays

Every chart and 7E display renders on the demo data through the real screens, each series equal to
its model: weekly volume (12 weeks), long-run progress (12/11), easy pace (15 points), VDOT trend,
readiness card (red) with 13 weekly checkpoints and reasons, felt/RPE (20/20/36), pain map
(`calf:left` with the left-calf entry), 6-week challenge frequency (3 entries), per-exercise
progress (15 RIR-bearing exercises), readiness history, review markers on Plan and Activity, Home
and Strength log, Advice lines with their why — no empty state, XSS note rendered as text.

## 7. Accept / reject / undo

Through `runEngine` on the demo data: **Accept** writes a new plan version + diff + `accepted`;
**Reject** leaves the plan byte-unchanged; **Undo** (`undoLastAccepted`) restores the previous plan
and returns `proposed`; Undo is offered for the most recent accepted adjustment only; R22
`extend_recovery` is refused by `validateAdjustment` (`param_out_of_range`), the plan stays
unchanged and the Accept control is disabled with its violation list rendered. No valid demo
proposal targets peak, taper or a red day.

## 8. Export / import

`exportAll` → `importAll` into a fresh database: **229 records across all 14 collections strictly
deep-equal** (12-week demo + 1 draft), checksum stable and independently recomputed, 79 full-field
review paths covered, 7 corrupt inputs rejected with the database unchanged, merge semantics,
XSS-as-text and the privacy invariants green; 104-week boundary: 2,078 records / 1,815,134 B.

## 9. Two-year performance (jsdom proxy — not a device claim)

| Screen (104-week dataset, 3 runs, median ms) | Isolated | Under parallel suite load | Budget ≤ 1000 | Headroom ≤ 250 |
|---|---|---|---|---|
| Trends | **228.6** | **269.0–294.8** | PASS | met isolated; **not met** in the two parallel runs → PASS band, recorded |
| Home | **120.2** | — | PASS | met |
| Plan | **145.6** | — | PASS | met |
| Advice | **94.6** | — | PASS | met |

Measured in jsdom + fake-indexeddb; no fixture, budget or assertion was tuned. The real-device
measurement is owner action **`OA-14`** (non-blocking).

## 10. No-network proof

`apps/web/src` (124 non-test modules): `fetch(` call sites = exactly `apps/web/src/api/health.ts`
(`/api/health`), 0 alternate transports (`XMLHttpRequest`/`WebSocket`/`sendBeacon`), 0 external
URLs; the 5 demo modules carry no URL or network token; built `dist/**` endpoints =
`['/api/health']` only, 0 AI/coach route strings, precache 8 entries none under `/api/`, `sw.js`
runtime rules = the Phase 01 set.

## 11. AI-readiness checklist (roadmap §3, verified at the end of M1)

| Item | Evidence | Verdict |
|---|---|---|
| 1. Advice and adjustments carry a source discriminator | 17 advice / 7 adjustments all `source: 'engine'`, 0 `'ai'` (frozen schema value `'engine' \| 'ai'`, wording corrected in the card) | **PASS** |
| 2. Review inputs are structured for a future model | per-session check-ins linked to their session and read by the aggregation path | **PASS** |
| 3. Derived values are computed, never stored | 13 readiness checkpoints recomputed identically from the records; readiness derived, not stored | **PASS** |
| 4. One adjustment path and single writer | frozen DR-105 pipeline (`makeDraft → evaluate → runEngine → writeAdjustmentRecord`, single writer, 4 call sites); `proposeAdjustment` has 0 production call sites — a future AI-source card must route through it (**`B-11-07`**) | **PASS as ruled** |

Supporting: flag `ai_coach: false`, no AI dependency, no gateway URL, no AI route, no AI
configuration surface (the frozen disabled `ai` settings placeholder accepted as such).

## 12. Phase 11 findings (no production defect)

The fresh clone at `bfe3e31` was FAIL on two findings, both fixed and re-verified → regression
**PASS**:

- **`D-11-R-01`** — the two Phase 04 out-of-tree CommonJS compile probes could not compile the new
  generator (`TS2339` at the `result.success` narrowing without `strictNullChecks`). Developer fix:
  narrow on `'error' in result`; identical behaviour and error; both specs **24/24**, phase-04
  runner **1102/1102**.
- **`D-11-R-02`** — stale exact Settings pins in one phase-05 banner test (new "Demo data" `<h2>`
  and the shipped "Load demo data" button). QA-only exact/stricter re-pin: phase-05 node
  **148/148, exit 0**.

**Production-behaviour defects: 0.** No test weakened, no fixture, budget or assertion tuned.

## 13. Open items and owner actions at the M1 close

**Owner actions** (`docs/reports/owner-actions.md`):

- **`OA-15` (new, the M1 review)** — accept or override **DR-129 … DR-139**, confirm or overrule
  **`B-09-05`** (the real-browser Playwright milestone stays out of M1), and write
  `docs/reports/phase-11/OWNER_APPROVED.md`. The `m1-ready` tag follows that file only.
- **`OA-14`** — real mid-range-phone measurement of the 2-year Trends render (manual, non-blocking).
- **`OA-13`** — the manual `.ics` import into Google Calendar / Apple Calendar has **no recorded
  owner report** in `docs/reports/owner-feedback.md`; Phase 10 was approved 2026-12-24, the
  manual check itself is still outstanding — report it at this M1 review (non-blocking).
- **`OA-01` / `OA-02` / `OA-03`** still pending (optional, never reported); **`OA-04`** (hosting
  target + real D1 id) open for Phase 12.

**Backlog, open and non-blocking:** `B-09-05` (Playwright milestone; sole owner of `B-09-03`,
`B-06-11`, `B-07-02`), `B-11-07` (a future AI-source card routes proposals through
`proposeAdjustment`), `B-09-09` (`@coach/planner` has no `exports` map), `B-09-13` (pre-existing
`SettingsPage` test timing flake), `B-08-14` (README stale), `B-07-03` (Settings "current weights"
UI half), `B-03-05`, `B-03-06`, `B-02-22`, `B-01-10`, and every earlier carried item. **No Phase
11 item is open.**

## 14. M1 acceptance verdict

**M1 — Monitor MVP: definition of done MET; acceptance PASS on QA + PM evidence; owner acceptance
pending.** Eleven phases, 56 features, 0 production-behaviour defects at the final Phase 01–11
regression; root **177 files / 3080 tests** green under four `NODE_ENV` values, **1499 / 1499**
node-guard assertions with zero `not ok`, ten isolated Vitest runners green, one fresh clone
outside the repository, build and wrangler dry-run green. **No `m1-ready` tag, no merge, no deploy
until the owner approves Phase 11.**
