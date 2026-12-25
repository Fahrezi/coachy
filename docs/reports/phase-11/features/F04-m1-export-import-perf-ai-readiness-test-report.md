# F04 — M1 acceptance B test report (export/import, 2-year render budget, AI-readiness)

**Verdict: PASS on the F04 acceptance B suites** — AC-F04-1 (export/import) PASS, AC-F04-2 (2-year
render budget) PASS, AC-F04-3 (AI-readiness checklist items 1–4 verified with evidence) PASS with
**two recorded wording findings** (no production defect), AC-F04-4 (DR-135/136 re-pin audit) PASS —
no further pin edits were needed. **0 production defects; 0 production/config/PM-doc changes.**
This pass is **acceptance B only**: the one fresh clone (AC-F04-5), the full Phase 01–11 regression
(AC-F04-6) and `phase-regression-report.md` are **not** in this pass (phase-end pass, later).

## 1. Files delivered (QA-only)

`tests/phase-11/f04-export-import-perf-ai-readiness/` (6 files):

| File | Tests |
|---|---|
| `f04-fixtures.ts` | fixtures/harnesses/oracles (generator 12-week + 104-week, LocalAdapter/`fake-indexeddb`, Dexie `exportAll`/`importAll` handles, in-memory adapter double, strict deep-equal, field matrix, draft builder) |
| `f04-export-import.acceptance.test.ts` | **12** Vitest (node) |
| `f04-ai-readiness.acceptance.test.ts` | **9** Vitest (node) |
| `f04-perf-2year.acceptance.test.tsx` | **5** Vitest (jsdom) |
| `f04-ui-xss-privacy.acceptance.test.tsx` | **3** Vitest (jsdom) |
| `f04-source-pins.test.mjs` | **1** `node --test` file, **8** tests |

**Caps:** Vitest **29 / 50** tests (4 files); `node --test` **1 / 15** files (8 tests). No mutation
suite, no TZ matrix, no per-feature fresh clone. `tests/phase-11/vitest.config.ts` reused untouched;
`dexie`/`fake-indexeddb` loaded from the one workspace copy in `packages/storage/node_modules`
(DR-65, no alias/manifest/config change).

## 2. Export/import field matrix (AC-F04-1, REQ-F04-2)

Method: a real `LocalAdapter` on a fresh `fake-indexeddb` `IDBFactory` is seeded through its own
`write` path with the F01 12-week generator dataset + **1 `drafts` record** (one `weeklyReview` per
week comes from the generator: 12/12, weekNos 1..12). `exportAll(db, now)` runs on a plain Dexie
handle (`applySchema`), `importAll` into a **fresh empty** database, then `exportAll` at a later
instant (`DEMO_NOW` 2026-11-30T05:00Z → `LATER_NOW` 06:00Z) and a LocalAdapter read of both sides.

Seeded records: `profile` 2 (profile + goal), `plans` 1, `activities` 20, `laps` 62, `strength` 36,
`settings` 1, `runReviews` 22, `strengthReviews` 36, `followUps` 36, `weeklyReviews` 12, `drafts` 1,
`advice` 0, `adjustments` 0, `syncQueue` 0 — **229 total**; generator JSON **207,634 B**
(12-week counts 20/62/36/22/36/36/12/12; 104-week 204/623/312/206/312/312/104/104,
**1,815,134 B**, **2,077 records**, largest round trip + draft = 2,078).

Round-trip result: `importAll` `{added: 229, updated: 0, deleted: 0, skipped: 0}`; every one of the
14 collections **strictly deep-equal** exported vs re-exported and vs the target/source DB reads
(key sets, types, array order, values; **0 mismatches**); all 14 keys present in `COLLECTION_NAMES`
order; checksum stable on re-export, equals `checksumOf(blob)` and an **independent** SHA-256
recomputation over the canonical `{schemaVersion, collections}` JSON (`schemaVersion` 2).

Card-wording → frozen schema mapping and coverage (79 review field paths):

| Collection (paths) | Demo-data coverage | Full-field boundary record | Card names mapped |
|---|---|---|---|
| `runReviews` (18) | **18/18 present** | 18/18 | `didWhat` → `pain[].effect`; `soreness` → `legSoreness`; `couldKeepGoing` → `tank` |
| `strengthReviews` (26) | **18/26** present (demo emits no strength pain entries, `note`, `skipped`/`skipReason`, `jointDiscomfort`) | 26/26 | `extraSets` → `exercises[].extraSetsPossible`; per-exercise `weightKg`/`reps`/`repsInReserve`/`form` present on demo |
| `followUps` (4) | **4/4** | 4/4 | `nextMorningSoreness`/`nextDaySoreness` → `legSoreness` (+ `areas`) |
| `weeklyReviews` (7) | **7/7** | 7/7 | answers (`weekNo`, `energy`, `motivation`, `sleepAvg`, `stress`, `topChallenge`, `note`) |
| `drafts` (24) | **16/24** (half-filled run draft) | 24/24 | draft payload (`targetKey`, `kind`, `form.*`) |

All present demo paths and all 79 full-field paths are deep-equal after import. Boundaries:
empty DB round-trip (all 14 empty, checksum stable); a **single** run review with every field;
all five review collections with every field (5 records, 5/5 added, 0 dropped keys); largest
**104-week** dataset round trip (2,078 added, checksum stable, deep-equal, ~720 ms).
Invalid input: wrong checksum, unknown collection, non-array rows, missing collection key,
not an object (null/string), `exportedAt` not an instant → each rejected with
`ImportValidationError` + field-path issue and the demo target DB **unchanged** (snapshot
deep-equal before/after, 7 cases). Merge semantics: import into a held DB with 2 id conflicts +
1 new id → `{added: 1, updated: 1, deleted: 1, skipped: 227}`, counters sum to 230; only the
newer live review (`updated`), newer tombstone activity (`deleted`) and new draft (`added`) changed;
unmodified rows byte-equal. XSS: hostile `<img src=x onerror=alert(1)> <script>alert(1)</script>`
note on an activity + a run review survives verbatim through the round trip (data test) and renders
as literal text on `/activity/:id` with no `img`/`script`/`onerror` node and no HTML in `innerHTML`
(jsdom test). Privacy: export JSON has no `http(s)://`/`www.`, no email, no Bearer/token/api-key/
secret/password/gateway, no sensitive key names, only the 14 local collections (`syncQueue` empty),
settings `ai` is exactly `{enabled: false, monthlyCallBudget: 20}` (no provider/model/credential).

## 3. 2-year render budget (AC-F04-2, REQ-F04-3, DR-133 B4, DR-113)

Fixture: **only** `generateDemoData({ seed: DEMO_SEED, startDate: '2024-12-09', weeks: 104 })`
(F01; week 104 starts on `DEMO_TODAY` 2026-11-30). Dataset: 104 weeks, 204 activities, 623 laps,
312 strength sessions, 206 run reviews, 312 strength reviews, 312 follow-ups, 104 weekly reviews
(2,077 records; generator JSON **1,815,134 B**). Seeded into a fresh real `LocalAdapter` over
`fake-indexeddb` per screen (seed measured separately and excluded from render timing: 217–647 ms).
jsdom, `performance.now()` around each screen render + its data settle, **3 runs per screen**,
median reported, DOM node count, record counts and JSON size; network stubbed to reject every
non-`/api/health` URL (0 non-health URLs in every run).

Measured numbers (ms) — isolated perf-file run vs the two full-F04-suite runs:

| Screen | Isolated: runs / median | Suite run 1: runs / median | Suite run 2: runs / median | DOM nodes | ≤1000 ms | ≤250 ms headroom |
|---|---|---|---|---|---|---|
| **TrendsScreen** (base + 5 7E displays) | 335.2 / 228.6 / 171.8 → **228.6** | 580.5 / 269.0 / 172.3 → **269.0** | 483.4 / 294.8 / 173.3 → **294.8** | **4,979** | PASS | met isolated; above 250 in full-suite runs |
| **HomeDashboard** | 120.5 / 107.6 / 120.2 → **120.2** | 120.8 / 104.9 / 122.5 → **120.8** | 125.3 / 107.1 / 139.7 → **125.3** | **45** | PASS | met |
| **PlanView** (104 weeks) | 178.8 / 145.6 / 107.9 → **145.6** | 179.5 / 155.2 / 139.9 → **155.2** | 171.7 / 152.6 / 110.9 → **152.6** | **4,602** | PASS | met |
| **AdviceScreen** | 100.1 / 93.1 / 94.6 → **94.6** | 100.9 / 94.2 / 94.6 → **94.6** | 101.0 / 95.6 / 94.0 → **95.6** | **35** | PASS | met |

**Result:** every screen median is **≤ 1000 ms** in every measured run (worst median 294.8 ms,
TrendsScreen, under parallel-suite CPU contention; isolated median 228.6 ms). Per DR-133 B4 the
criterion passes: the 250 ms headroom target is met for Home/Plan/Advice and for Trends in the
isolated run; it is **not** met for Trends in the two parallel full-suite runs (269.0 / 294.8 ms) —
that is still PASS (250–1000 ms band), and the measured number is recorded here for the gate to
open the backlog item + owner action **OA-14** (real mid-range-phone measurement). Environment
stated honestly (DR-113): macOS host, jsdom + fake-indexeddb + LocalAdapter proxy — **not a phone
claim**; no fixture, budget or assertion tuned. Empty-state guard: each test fails loudly if the
screen is loading/error, renders its empty sentence, or shows `NaN`/`undefined`/`Infinity`; the
fixture renders real data (Trends ≥ 8 figures + `104 weeks compared`; Home today session, last
activity link, 3 stored advice rows; Plan `Week 1`…`Week 104`, 0 skipped rows; Advice all 3 stored
advice rows, no engine error; engine at the 2-year end state produced 3 advice, 0 adjustments —
Home/Advice still non-empty).

## 4. AI-readiness checklist on the demo data (AC-F04-3, REQ-F04-4, roadmap §3)

Method: 12-week generator dataset seeded through the app's own F02 `loadDemoData` onto a real
`LocalAdapter` at `DEMO_NOW`; engine run at `ACTION_NOW` 2026-11-22 via `runEngine`; aggregation
through `loadDashboardRecords` → `buildTrendsModel`/`readinessHistory`/`feltRpeModel`/
`painEntryRows`/`challengeFrequency`; 9 Vitest tests + 8 node source pins.

| Item | Evidence | Verdict |
|---|---|---|
| 1. `source` on Advice/Adjustment + status/reason/createdAt/diff | `runEngine` at `ACTION_NOW` produced **17 advice** and **7 adjustments** (rules R01, R05, R08, R15, R17, R21, R22). Every stored Advice/Adjustment parses with the frozen schema, `source: 'engine'` (the schema's rule-engine value; never `'ai'`), a registered rule id, severity/type, non-empty `message`/`reason`, `createdAt` = `ACTION_NOW`; 0 `'ai'` rows. Accepted R08 (`acceptAdjustment`) returns a diff (weeks+sessions > 0) equal to `previewAdjustment.diff`; stored status `accepted`, `appliedAt` set, `reason`/`createdAt` preserved. Source scan: **no** production module assigns `source: 'ai'` or `source: 'rule'`; the `'engine' \| 'ai'` enum + `source === 'ai'` cross-field branch live only in `packages/shared/src/domain/{advice,adjustment}.ts`; `source: 'engine'` sites are the 5 allow-listed producer/type modules. | **PASS** (wording finding D-F04-1) |
| 2. Check-ins stored per session, readable by aggregation | Every demo activity (20) has its `runReviews` check-in with `activityId` = the activity's own id, `plannedSessionId` = the plan's session id, `sessionDate` = `localDate`; every run review links to an owned session/activity. Every strength session (36) matches a strength review by `plannedSessionId`+`date`+`template`; 36 follow-ups each link `strengthReviewId` to one review (bijective). Aggregation reads them without a bespoke query: `feltRpeModel`/`painEntryRows`/`challengeFrequency`/`readinessHistory` on the stored rows equal the model (`runFelt` 20, `runRpe` 20, `strengthFelt` 36, 22 run + 36 strength reviews; pain rows 2, group `calf:left=2`; challenges `low_energy=6`, `heat_humidity=4`, `stomach=4`, 10 reviews; 13 readiness checkpoints), `records.skipped === 0`. | **PASS** |
| 3. Readiness over time derived + reproducible | For every one of the **13** checkpoints (2026-09-07 … 2026-11-30; green 2 / amber 8 / red 3), recomputing `computeReadiness(buildEvaluateContext(servicesAtDate = dateT12:00Z, loaded))` from the stored records returns the **same status** and deterministic reasons (run twice → deep-equal); every reason message is in `reasonWords`; current readiness (`red`, `low_feel_high_rpe`) equals a fresh recomputation at `DEMO_NOW`. Derived, not stored: `COLLECTION_NAMES` has **14** names and no `readiness`; `STORAGE_SCHEMA_VERSION = 2`; migrations only `2`; no readiness table/migration in storage source. PM ruling DR-133 B7 recorded (owner-overridable): no snapshot collection/schema added in Phase 11. | **PASS** |
| 4. One proposal function + one writer | `proposeAdjustment` is defined once (`packages/coach-engine/src/adjustment-propose.ts`) and exported once by the barrel; **measured production call sites: 0** (`proposeAdjustment(` occurs once, its own definition) — the M1 rule path builds drafts via `makeDraft` (`rule-helpers.ts`; 12 rule modules use it, no rule module holds a `source:` literal) and `evaluate` returns them unchanged (DR-105). Every demo Adjustment record (7/7) is the `runEngine` output record (same id/type/params/reason/ruleId/target, status `proposed`); a rerun dedups (0 new); accept changes only that record's status (no extra row). `writeAdjustmentRecord` defined once (`apps/web/src/advice/store.ts`), referenced only by `engine.ts` (4 call sites), and the **only** writer of the `adjustments` collection (1 direct `adapter.write` site, in the store). | **PASS on the frozen pipeline; card's literal "single `proposeAdjustment` call site in `engine.ts`/`runEngine`" is not met** (finding D-F04-2) |
| Flag / no AI deps / no gateway | `FLAGS` = frozen `{ ai_coach: false }`; only `config/flags.ts` mentions `ai_coach`; no `/coach`, `/ai`, `/coach/token`, `/api/{ai,coach,chat}` route token in production; no AI/provider dependency in root/apps/packages manifests or `pnpm-lock.yaml`; no gateway/provider string in production source (comments stripped); no CSP defined and no CSP/connect-src gateway mention in `index.html`/source; Settings shows only the static "AI coach is not part of this build." line with no provider/model control and no AI link; Advice screen shows 3 engine-source rows on demo data with no AI surface (jsdom, fetch double 0 non-health URLs). Settings/demo `ai` = `{enabled:false, monthlyCallBudget:20}`, no provider/model/credential. | **PASS** (settings note D-F04-3) |

### Findings (no production defect; F04 is QA-led with no production scope)

- **D-F04-1 (card/roadmap wording vs frozen schema):** the card (REQ-F04-4.1) and roadmap §3 say
  `source: 'rule' | 'ai'`; the frozen DR-17/DR-18 and Phase 02 F06 schema is `'engine' | 'ai'`
  (`packages/shared/src/domain/{advice,adjustment}.ts`). M1 produces `'engine'` only; `'rule'` is
  rejected by the schema. Evidence above; **PM ruling: correct the checklist wording `'rule'` →
  `'engine'`** (no production change; schema is frozen / scope-out).
- **D-F04-2 (checklist item 4 literal architecture):** the card/roadmap say every adjustment goes
  through `proposeAdjustment` with a single call site in `apps/web/src/advice/engine.ts` (`runEngine`);
  measured reality (accepted earlier in DR-105): `proposeAdjustment` has **0** production call
  sites; rules use `makeDraft` → `evaluate` → `runEngine` → `writeAdjustmentRecord` (single writer,
  4 call sites). The "one public proposal function for all future sources" exists (defined/exported
  once) but the M1 rule source bypasses it. **PM ruling needed:** either record the checklist item
  as satisfied by the frozen DR-105 pipeline (wording correction), or assign a future defect/card
  to route rule drafts through `proposeAdjustment` (no production change in F04).
- **D-F04-3 (note only):** roadmap §3 says "no AI settings in M1"; the frozen `userSettingsSchema`
  retains the Phase 02 `ai` sub-object as a disabled placeholder (`enabled: false`,
  `monthlyCallBudget: 20`; no provider/model/credential; no UI control). Evidenced as "no AI
  configuration surface"; wording nuance for the gate, no defect.

## 5. DR-135 / DR-136 authorized pin pass (AC-F04-4) — exact/stricter audit

The DR-135 C / DR-136 B re-pins were already applied in F03 (DR-137 C, timing deviation accepted)
and sit uncommitted in the working tree; **no further pin edits were needed** in this pass.
Audited read-only: every arm is exact/stricter (exact arrays/equality, `deepStrictEqual`, bite
controls intact: a third definition site still fails; nothing deleted, skipped, focused or
regex-widened):

| File / assertion | Before | After (working tree, verified) |
|---|---|---|
| `tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs` A/B/C literal | `['domain/strength.ts']` | `['demo/generator.ts', 'domain/strength.ts']` |
| same file `activityLapSchema` | `['domain/activity.ts']` | `['demo/generator.ts', 'domain/activity.ts']` |
| `tests/phase-02/f05-template-plan-session-schemas/f05-source-scan.test.mjs` A/B/C literal | `['domain/strength.ts']` | `['demo/generator.ts', 'domain/strength.ts']` |
| `tests/phase-02/f07-review-enums-and-translation/f07-source-scan.test.mjs` A/B/C literal | `['domain/strength.ts']` | `['demo/generator.ts', 'domain/strength.ts']` |
| `tests/phase-02/f08-review-config-pain-late-helpers/f08-source-scan.test.mjs` `'sharp'`/`'stopped'` | `['review/enums.ts', 'review/pain.ts']` | `['demo/generator.ts', 'review/enums.ts', 'review/pain.ts']`; `'burning'`/`'slowed'` unchanged |
| `tests/phase-02/f09-review-schemas/f09-source-scan.test.mjs` `'sharp'`/`'stopped'` | same | same exact change; others unchanged |
| `tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs` shared `src` count | 51 | 57 |
| `tests/f06/component.test.mjs` Settings `headingCount` | 3 | 4 |

Affected guards re-run: **144/144** pass (the 6 DR-135 files 123 + `tests/f06/component.test.mjs`
21); plus `tests/phase-11/f03-rule-chart-pipeline/f03-source-pins.test.mjs` **6/6** (its fixture
scan covers the new `f04-fixtures.ts`: `generateDemoData` + `@coach/shared`, no hand-written
Appendix A values). No pin outside DR-135/DR-136 scope was found red.

## 6. Commands run (all exit 0 unless noted)

| Command | Result |
|---|---|
| F04 Vitest ×2 (`pnpm vitest run --config tests/phase-11/vitest.config.ts f04-export-import-perf-ai-readiness`) | PASS both — **4 files / 29 tests** each (export 12, AI 9, perf 5, UI 3) |
| F04 `node --test --test-concurrency=1 tests/phase-11/f04-export-import-perf-ai-readiness/f04-source-pins.test.mjs` ×2 | PASS both — **8 tests / 4 suites, 0 fail** |
| Affected `tests/phase-11/f03-rule-chart-pipeline/f03-source-pins.test.mjs` | PASS — **6/6** |
| Affected DR-135/DR-136 guards (6 files + `tests/f06/component.test.mjs`, sequential) | PASS — **144/144** |
| `pnpm install --frozen-lockfile` | PASS — lockfile up to date (Done in 530 ms) |
| `pnpm lint` | PASS — exit 0 |
| `pnpm typecheck` | PASS — **8 `Done`**: `apps/api`, `apps/web`, `packages/{agent,coach-engine,fitness,planner,shared,storage}` |
| `env -u NODE_ENV pnpm test` | PASS — **177 files / 3080 tests** |
| `NODE_ENV=production pnpm test` | first run **176/177 files, 3079/3080** — 1 fail = known `B-09-13` `SettingsPage` timing flake ("rejects an invalid timezone…"); **rerun 177 files / 3080 tests PASS**; standalone `SettingsPage.test.tsx` **31/31 ×3** |
| `pnpm format:check` | PASS — all matched files use Prettier code style |
| `pnpm build` | PASS — Vite `✓ built in 2.67s`, PWA precache 8 entries / 1325.06 KiB (record only) |

Per this task's scope: **no fresh clone, no full Phase 01–11 regression, no
`phase-regression-report.md`, no mutation suite, no TZ matrix, no git/deploy/secret write, no
`.openidea`/taste write, no production/config/PM-doc write**.

## 7. Assumptions / notes

- The 12-week export/import fixture is exactly the F01 generator dataset + one drafts record; the
  generator supplies one weeklyReview per week (12). Optional review fields the generator never
  emits (strength pain entries/note/skip/joint-discomfort, full strength draft payload) are covered
  by the full-field boundary records, not by altering the demo data.
- Perf screens were rendered directly (`TrendsScreen`, `HomeDashboard`, `AdviceScreen`) and
  `PlanView` with its own `loadPlanRecords` + `matchActivities` data work inside the timed window;
  one seeded real `LocalAdapter` per screen; seed time reported separately and excluded from render
  timing. `HomeDashboard`/`AdviceScreen` render non-empty at the 2-year end state (3 advice, 0
  adjustments; the empty-state guard is on the fixture's data-bearing sections).
- F03/F02/F01 source-scan guard files were not edited; the new F04 tests only added fixtures that
  comply with the existing `tests/phase-11` fixture scan.
