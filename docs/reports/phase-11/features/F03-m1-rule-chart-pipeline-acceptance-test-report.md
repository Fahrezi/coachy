# F03 — M1 acceptance A test report (rules R01–R22, charts, Accept/Reject/Undo, no network)

**Verdict: PASS.** 0 production defects. All 50 F03 Vitest acceptance tests and all 12 F03
`node --test` assertions pass; the F03 suite ran twice (50/50 both) and the node guards twice
(12/12 both). No production, config, dependency, rule or threshold change was made. Only QA
tests (`tests/phase-11/f03-rule-chart-pipeline/**`), this report, and the DR-135/DR-136
authorized test-only pin re-pins were edited.

## 1. Files delivered

- `tests/phase-11/f03-rule-chart-pipeline/f03-fixtures.ts` — generator fixtures (F01
  `generateDemoData`), the F02 `loadDemoData` seeding path, in-memory `StorageAdapter` double,
  app-path `loadEngineRecords → buildEvaluateContext → evaluate` evidence collector, trimmed
  datasets and chart/ownership helpers.
- `f03-rules-matrix.acceptance.test.ts` — 22 named rule cases + rule-set summary (23 tests).
- `f03-negative-matrix.acceptance.test.ts` — clean window, three trimmed datasets, empty
  history, deterministic repeat ordering (6 tests).
- `f03-pipeline.acceptance.test.ts` — accept, reject, undo (two accepted), guardrail refusal +
  peak/taper/pain invariant (4 tests).
- `f03-charts.acceptance.test.tsx` — 10 Trends charts, Plan/Activity review markers,
  HomeDashboard + StrengthLog, Advice tab advice lines, Accept/Reject/Undo UI, disabled Accept
  violations UI, hostile-note XSS (17 jsdom tests).
- `f03-source-pins.test.mjs` — no-network source scan + AC-F03-7 fixture scan (6 node tests).
- `f03-dist-pins.test.mjs` — root build + built-dist no-network/PWA scan (5 node tests).
- `f03-cross-process-entry.ts` + `f03-determinism-cross-process.test.mjs` — cross-process
  determinism guard (1 node test).
- No `tests/phase-11/vitest.config.ts` change (already the Phase 10 pattern runner).

**Caps:** Vitest **50 / 50** (4 files); `node --test` files **3 / 15** (12 tests). No mutation
suite, no TZ matrix (cross-process uses two host TZs), no fresh clone in F03.

## 2. Rule matrix — fires (AC-F03-2, REQ-F03-4)

Method: the 12-week demo dataset (`DEMO_SEED`, `startDate` 2026-09-07 from the loader at
`DemoNow = 2026-11-30T05:00:00.000Z`, Asia/Jakarta) is scanned across every plan date through
the app path `loadEngineRecords → buildEvaluateContext → evaluate`. Each named test asserts the
rule id is present, a concrete session/date/activity/work/week the dataset owns, and the rule's
own severity + registry `why` (or its own draft type + reason for R18/R19/R20).

| Rule | Fires? | First scenario week (first `now` date) | Output / assertion |
|---|---|---|---|
| R01 | yes | week 6 (`2026-10-17`) | `warn` advice + `reduce_volume`; 10 each; owned date/links, registry why |
| R02 | yes | week 7 (`2026-10-25`, advice date `2026-10-24`) | `warn` advice + `repeat_week`; 7 each |
| R03 | yes | week 8 (`2026-10-26`, advice date `2026-10-25`) | `warn` advice + `repeat_week`; 7 each |
| R04 | yes | week 10 (`2026-11-14`) | `warn`/`info` advice; 17; owned date/links |
| R05 | yes | week 6 (`2026-10-17`) | `warn` advice + `adjust_pace`; 44 each |
| R06 | yes | week 6 (`2026-10-18`) | `warn` advice; 43; owned date/links |
| R07 | yes | week 3 (`2026-09-26`) | `warn` advice; 65; owned date/links |
| R08 | yes | week 8 (`2026-10-31`) | `alert` advice + `reduce_volume`; 30 each |
| R09 | yes | week 6 (`2026-10-18`) | `info` advice; 43; owned date/links |
| R10 | yes | week 3 (`2026-09-24`, advice date `2026-09-26`) | `warn` advice; 72; owned date/links |
| R11 | yes | week 8 (`2026-10-31`) | `info` advice; 8; owned date/links |
| R12 | yes | week 3 (`2026-09-26`) | `info` advice; 30; owned date/links |
| R13 | yes | week 5 (`2026-10-10`) | `warn` advice; 51; owned date/links |
| R14 | yes | week 7 (`2026-10-19`) | `info` advice; 42; owned date/links |
| R15 | yes | week 8 (`2026-10-31`) | `alert`/`warn` advice + `reduce_volume`; 30 each |
| R16 | yes | week 12 (`2026-11-28`) | `info` advice; 4; owned date/links |
| R17 | yes | week 11 (`2026-11-21`) | `info` advice + `repeat_week`; 9 each |
| R18 | yes | week 1 (`2026-09-10`) | draft-only: 36 `strength_increase_weight` drafts into week 2; owned exercise/target |
| R19 | yes | week 1 (`2026-09-10`) | draft-only: 36 `strength_add_set` drafts into week 2; owned exercise/target |
| R20 | yes | week 12 (`2026-11-23`) | draft-only: 7 `strength_reduce` drafts into week 12; owned exercise/target |
| R21 | yes | week 5 (`2026-10-09`, advice date `2026-10-10`) | `warn` advice + 27 drafts; 93 advice |
| R22 | yes | week 11 (`2026-11-19`) | `warn` advice + `extend_recovery`; 11 each |

Summary test: fired rule-id set = exact `R01…R22` (22 ids), no unregistered id, advice+draft
union covers all 22.

**Observation (no defect):** R18/R19/R20 emit adjustment drafts only by engine design
(`finalizeResult([], adjustments)`); the matrix treats their firing surface as the draft with
the rule's own type/reason and registry `why`. Every other rule emits advice with its severity +
`why`.

## 3. Rule matrix — does not fire (AC-F03-3, REQ-F03-5)

- **Clean window (weeks 1–2, `2026-09-20`):** none of R01, R02, R04, R05, R06, R07, R08, R11,
  R12, R13, R15, R17, R20, R21, R22 in advice or drafts; clean-window advice = 0. Evaluated with
  the app's own windowed context (never editing the demo dataset in place).
- **Trimmed datasets (same generator + seed):**
  - challenges removed → **no R16** across every plan date;
  - skipped/shortened session reviews removed → **no R17**;
  - strength sessions/reviews/follow-ups removed → **no R18, R19, R20, R21**.
- **Empty history (no activity, no review at `2026-09-07`):** 0 advice, 0 drafts; all 22 rule
  ids absent.
- **Determinism (same input → identical output):** two `evaluate(buildEvaluateContext(...))` runs
  at `2026-11-22` are deep-equal JSON (links/ids included) with rule-block ordering stable; same
  seed/start generator calls are byte-identical.
- **Cross-process:** two separate Node processes (`TZ=UTC` vs `TZ=America/New_York`) running
  the generator + app-path evaluate at 3 fixed `now` dates print identical dataset hash, output
  hash, rule-id sets and per-date order hashes.

## 4. Chart / 7E evidence (AC-F03-4, REQ-F03-6)

All screens are the real components in the app route tree, seeded through `loadDemoData`, with
the same model builders (`buildTrendsModel`, `exerciseSessions`, `exerciseAttempts`,
`runReviewMarkerFields`, `feltStrengthWord`) and shared translations.

| Chart / display / screen | Model length (demo data) | DOM assertion |
|---|---|---|
| Weekly volume vs plan | 12 weeks (planned 12 bars; actual 11 positive bars, week 7 missed = 0) | BarSeries `planned`/`actual` values equal model; summary "12 weeks compared"; not empty |
| Long-run progress | planned 12, actual 11 (week 7 missed null) | `plannedLong`/`actualLong` values equal rounded model; no empty state |
| Easy-pace trend | 15 easy points | 15 line points with dates/values equal model; derived easy range text present |
| VDOT trend | 1 profile result (`2026-08-23`) | 1 line point matching model; "VDOT from 1 race results" summary |
| Readiness + load ratio + reasons | current `red` (`low_feel_high_rpe`), counts green 2 / amber 8 / red 3, 13 weekly checkpoints | card `data-status="red"`, every current reason text, load-ratio "weekly average" reason in history reasons, all three status words present |
| Felt strength / RPE over time | runFelt 20, runRpe 20, strengthFelt 36 (22 run reviews) | three series point lists equal model; aria label exact; not empty |
| Pain map + per-area timeline | 2 pain rows, 1 group (`calf:left`), 1 timeline (`calf:2`) | `[data-area="calf"][data-side="left"]` shows left calf entries (severities 3 & 5); timeline dots dates/values equal model |
| 6-week challenge frequency | 3 entries: strength `low_energy` 6, run `heat_humidity` 4, run `stomach` 4; 10 reviews | histogram counts/ids equal model; labels + counts lines; summary total/reviews |
| Per-exercise strength progress | 15 RIR-bearing exercises (e.g. `back_squat`) | per exercise heading, weight/reps point dates equal `exerciseSessions`, "Reps in reserve: {n}" present |
| Readiness history | 13 weekly checkpoints, statuses green/amber/red | dots count/dates/statuses equal model; per-status counts, "Reasons seen" with every reason |
| Review markers on Plan | demo pain review + strength review + challenge review | `Pain marker: … Calf (Left), severity 5`, `Felt strength`, `RPE`, `Challenges:` chip labels on plan rows |
| Review markers on Activity | demo pain review linked to activity | same marker lines in Activity detail + its charts; 1 h1; read-only |
| HomeDashboard + StrengthLog | demo plan/advice/adjustments/strength | Today (2026-11-22 long run), Last activity link, Advice cards with message/why, proposed adjustments Accept/Reject; StrengthLog templates A/B/C, planned sessions, recent felt/RPE; read-only |
| Advice tab advice lines | all stored demo advice at `2026-11-22` | every message, rule id, severity word and registry `why` shown; no engine error |
| Advice Accept / Reject / Undo | demo proposals | Accept writes new plan version + rendered `Before → after` diff + status accepted; Reject status rejected/plan unchanged; Undo restores initial plan as new version, status proposed, Undo button leaves after undo; Undo offered only for latest accepted |
| Refused proposal UI | R22 `extend_recovery` refused at `2026-11-22` | disabled Accept, `aria-describedby` alert = "Accept is unavailable…", violation code `param_out_of_range` shown; plan rows 1 |
| XSS hostile note | hostile strings injected into demo-seeded advice/adjustment rows | hostile `<img …>` / `<script>` render as literal text; no `img`/`script`/`onerror` element; `Before → after` diff present |

Offline/375: every render ran with the fetch double answering only same-origin `/api/health`
and rejecting every other URL; `nonHealthUrls` was always empty (volume/Home checks), and
no screen wrote to storage on read-only charts/plan/activity/strength.

## 5. Accept / Reject / Undo evidence (AC-F03-5, REQ-F03-7)

At `ACTION_NOW = 2026-11-22T05:00:00.000Z` (week 11, future week 12 readable/mutable), through
`runEngine(services, null)`:
- stored proposals: R01, R05, R08, R15, R17, R21, R22 (7); advice 10.
- **Accept** R08 (`reduce_volume` week 12): `previewAdjustment` valid, diff weeks 1 / sessions 2
  (`Week 12: 18.9 km → 17 km`, 2 sessions changed), accept returns the same diff, writes plan
  version 2 (previous v1 byte-equal), status `accepted`, `appliedAt = ACTION_NOW`; only
  `plans` + `adjustments` written, 0 deletes.
- **Reject** R05: status `rejected`, `appliedAt` null, plan byte-unchanged, only `adjustments`
  written.
- **Undo latest only:** two accepted across two services (R05 at `2026-11-08`, R08 at
  `2026-11-22`) → `mostRecentAccepted` = R08; `undoLastAccepted` restores the post-R05 plan
  (v2) as v4, R08 → `proposed`/`appliedAt:null`, R05 stays `accepted`; UI likewise showed one
  Undo button on R08 only, and after undo on a single-accepted flow the Undo button leaves.
- **Guardrail refusal:** R22 `extend_recovery` → `validateAdjustment` false with
  `param_out_of_range` ("Week 12 is already a recovery week"); `previewAdjustment.diff` null;
  `acceptAdjustment` returns `ok:false` with that code, plan unchanged, R22 stays proposed; UI
  renders disabled Accept + its violation list.
- **No acceptance into peak/taper/pain:** scanning every plan date, every valid demo proposal of
  type `strength_increase_weight`/`strength_add_set` targets only base/build phases (no valid
  proposal targets peak/taper or is accepted while readiness is red); checked count > 0.

## 6. No-network proof (AC-F03-6, REQ-F03-8)

Source (`f03-source-pins`, 6/6): 124 non-test modules under `apps/web/src` scanned with comments
stripped — `fetch(` call sites = exactly `apps/web/src/api/health.ts` (`'/api/health'`); 0
XMLHttpRequest / WebSocket / EventSource / sendBeacon / importScripts / service-worker
registration tokens outside it; 0 external `http(s)://` URLs. Demo modules: 3 production files in
`packages/shared/src/demo` + 2 production files in `apps/web/src/demoData` → 0 URLs, 0 network
tokens. Scan bite self-controls green.

Built dist (`f03-dist-pins`, 5/5, after root `pnpm build` exit 0, precache 8 entries /
1325.06 KiB):
- JS bundle API endpoints = exactly `['/api/health']`, occurrence count 1; 0 AI/coach/provider
  route strings (`/api/ai`, `/api/coach`, `/api/chat`, `/api/me`, `/api/templates`,
  `/api/strava`, `/api/reviews`, `/coach/token`, `/ai`, `/coach`, `openai`, `anthropic`,
  `gemini`, `generativelanguage`);
- 0 alternate transports (`XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`,
  `importScripts`); every `fetch(...)` argument has no `http(s)://`; bundle registers no service
  worker;
- built HTML/CSS/manifest/`registerSW.js` carry 0 external origins; registration calls
  `serviceWorker.register('/sw.js', { scope: '/' })` exactly once;
- `sw.js`: `NetworkOnly` count 1, 0 caching strategies (`CacheFirst`, `CacheOnly`,
  `NetworkFirst`, `StaleWhileRevalidate`, `ExpirationPlugin`), precache URLs (8) none `/api/` and
  all same-origin, navigation denylist covers `/api/`, no external origin.

Fixture generation (AC-F03-7): every `*fixtures*.ts` under `tests/phase-11` (F01, F02, F03)
imports/calls `generateDemoData` from `@coach/shared`; no fixture carries a hand-written copy of
the Appendix A profile values (`21_097.5`/`8_542`/`2026-08-23`/`maxHr 188`).

## 7. Authorized pin re-pins (DR-135 C / DR-136 B) — exact, test-only

All re-pins are exact values; no assertion deleted, skipped, focused, regex widened or allowlist
opened beyond the named consumer file. Each exact array/equality is the bite control: any third
definition site or count change still fails.

| File / assertion | Before | After |
|---|---|---|
| `tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs` A/B/C literal | `['domain/strength.ts']` | `['demo/generator.ts', 'domain/strength.ts']` |
| same file `activityLapSchema` | `['domain/activity.ts']` | `['demo/generator.ts', 'domain/activity.ts']` |
| `tests/phase-02/f05-template-plan-session-schemas/f05-source-scan.test.mjs` A/B/C literal | `['domain/strength.ts']` | `['demo/generator.ts', 'domain/strength.ts']` |
| `tests/phase-02/f07-review-enums-and-translation/f07-source-scan.test.mjs` A/B/C literal | `['domain/strength.ts']` | `['demo/generator.ts', 'domain/strength.ts']` |
| `tests/phase-02/f08-review-config-pain-late-helpers/f08-source-scan.test.mjs` escalating ids | `['review/enums.ts', 'review/pain.ts']` | `['demo/generator.ts', 'review/enums.ts', 'review/pain.ts']` for `'sharp'` **and** `'stopped'` (synthetic scenario week 8 consumer); `['review/enums.ts', 'review/pain.ts']` unchanged for `'burning'`/`'slowed'` |
| `tests/phase-02/f09-review-schemas/f09-source-scan.test.mjs` escalating ids | same as above | same exact change for `'sharp'` and `'stopped'`; others unchanged |
| `tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs` shared src count | 51 | 57 |
| `tests/f06/component.test.mjs` Settings `headingCount` | 3 | 4 |

DR-135 wording named `'sharp'`; the generator also legitimately holds the synthetic `'stopped'`
effect/status value (3 occurrences, scenario week 8), the same class of single-definition pin
covered by DR-135 C's same-class authorization. Reported here for PM review.

## 8. Commands run (all exit 0 unless noted)

- `pnpm install --frozen-lockfile` — up to date.
- F03 Vitest (`pnpm vitest run --config tests/phase-11/vitest.config.ts f03-rule-chart-pipeline`)
  **2×**: 4 files, **50/50** passed each run.
- F03 `node --test --test-concurrency=1 tests/phase-11/f03-rule-chart-pipeline/*.test.mjs`
  **2×**: **12/12** passed each run (source 6, cross-process 1, dist 5). Dist test runs root
  `pnpm build` sequentially per B-03-05.
- Affected guards (the 6 DR-135 files + `tests/f06/component.test.mjs`): **144/144** passed.
- `pnpm lint` — 0; `pnpm format:check` — 0; `pnpm typecheck` — **8 Done**; `pnpm build` — 0.
- `pnpm test` with `NODE_ENV` unset — **177 files / 3080 tests** passed.
- `NODE_ENV=production pnpm test` — **177 files / 3080 tests** passed.
- No mutation suite; no git, deploy, secret, `.openidea` or taste write; no production/config/PM
  doc change.
