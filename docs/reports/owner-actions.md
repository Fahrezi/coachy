# Owner Actions

Only the owner performs these. Agents never deploy, set secrets, or use production credentials.

| Id | Phase | Action | Instructions | Result file | Status |
|---|---|---|---|---|---|
| OA-01 | 1 | Confirm health result is visible in the browser | Run `pnpm install`, then `pnpm dev` in the repo root; open `http://localhost:5173`; confirm Home shows `API: ok` with service `coach-api`. | `docs/reports/owner-feedback.md` | **pending — not yet reported by the owner** (was due before Phase 01 approval; automation cannot do this: Phase 01 has no browser harness, DR-07; `tests/f04` evidences the API, the client and the render states). Corrected 2026-12-17 at the Phase 04 F01 gate (**DR-52 B**): the row was marked `discharged — Phase 01 owner approval, 2026-12-15`, but the approval note ("Approved. Continue to next phase.") records no run of this manual check and `docs/reports/owner-feedback.md` has no entry; the check stays open until the owner reports it — optional, non-blocking, report at any owner review |
| OA-02 | 1 | Confirm 375 px usability | With `pnpm dev` running, open devtools device toolbar at 375 px width; check Home, Plan, Reviews, Settings render with no horizontal scroll and nav links are easy to tap. | `docs/reports/owner-feedback.md` | **pending — not yet reported by the owner** (was due before Phase 01 approval; structural evidence is green: `tests/f03`/`tests/f04` fluid-layout and 44 px tap-target checks). Corrected 2026-12-17 at the Phase 04 F01 gate (**DR-52 B**), same basis as `OA-01`: no owner report of the manual check exists; optional, non-blocking |
| OA-03 | 1 | Confirm offline app shell (after F05) | Run `pnpm build`, then `pnpm --filter @coach/web preview`; load the app once, switch devtools to Offline, reload `/plan`; confirm the shell renders and Home shows `API: unreachable (network)`. | `docs/reports/owner-feedback.md` | **pending — not yet reported by the owner** (was due before Phase 01 approval). This is `AC-F05-11`, the only F05 acceptance criterion not evidenced by automation; structural evidence is green (`tests/f05`: 7-entry precache, `navigateFallback` + `/^\/api\//` denylist, `/api/` `NetworkOnly`, no `/api/` URL cached). Corrected 2026-12-17 at the Phase 04 F01 gate (**DR-52 B**, defect `D-04-F01-01`): the row was marked `discharged — Phase 01 owner approval, 2026-12-15`, but the approval note records no run of the check and `docs/reports/owner-feedback.md` is empty, so the row stays pending — the `AC-F05-11` QA guard (`tests/f05/offline-manual.test.mjs`) pins it pending until the owner runs it. Optional, non-blocking; report the result in `owner-feedback.md` at any owner review |
| OA-04 | 1 / 12 | Confirm web hosting target and real D1 id | `deploy:web` default is Cloudflare Pages (`wrangler pages deploy dist`, project `coach-app-web`). Confirm or override at the Phase 01 review. Since DR-09, `wrangler` is also a devDependency of `apps/web` (same `^4.173.1` range as `apps/api`) so the script resolves after `pnpm install`; if `wrangler pages deploy dist` prompts or fails non-interactively, add `--project-name coach-app-web` (owner-only command; agents never run it). Replace the placeholder D1 `database_id` in `apps/api/wrangler.toml` when D1 is created in Phase 12. | `docs/reports/decisions.md` (DR-07, DR-09) | pending — open for **Phase 12** (raised at the Phase 01 review); non-blocking (no Phase 01 code behavior depends on it) |
| OA-05 | 2 | Confirm or override the recorded Phase 02 contract defaults | No command needed — read `docs/reports/phase-02/phase-gate.md` §"Open Items" and `docs/reports/decisions.md` **DR-14**, **DR-18**, **DR-20**, **DR-22**, then confirm the four recorded defaults as-is or record an override: (a) **DR-18** field-level defaults where `COACH_APP_BUILD_PLAN_V2.md` is silent — key-naming rule, `bGoalTimeS`, sanity bounds, `UserSettings` with no secret field, structure-only `Template` validation, `Template` treated as a file document with a **slug `id`** (not a ULID record), `PlannedSession`/`PlanWeek`/`Plan` shapes, `Activity` denormalized `localDate` + embedded `laps`, the four v2 §5.4 adjustment types only, `AgentSnapshot` compact session shape, and a **required `AgentOutput.schemaVersion: 1`**; (b) **DR-20** — `B-01-01` closed by a QA-owned workspace guard, root `typecheck` script unchanged; (c) **DR-22** — three one-line root-config ignore additions (`.gitignore` `.vite/`, `eslint.config.js` `'**/.vite/**'`, `.prettierignore` `.vite/`); (d) **DR-14** — `zod ^4.6.7` in `packages/shared` only, the other five `packages/*` importers dependency-free. | `docs/reports/owner-feedback.md` | **discharged — Phase 02 owner approval, 2026-12-17** ("Approved. Continue to next phase. Recorded defaults accepted as documented.", `docs/reports/phase-02/OWNER_APPROVED.md`; was due at the Phase 02 review). Recommended default was: accept as recorded; non-blocking |
| OA-06 | 3 | Confirm or override the recorded Phase 03 contract defaults | No command needed — read `docs/reports/phase-03/phase-gate.md`, `phase-report.md` and `docs/reports/decisions.md` **DR-37**, **DR-38**, **DR-41 C/D**, **DR-46**, **DR-47**, **DR-48**, then confirm as-is or record an override: (a) **DR-38 item 1** — the Appendix C time/pace rows are asserted as **compositions from the measured VDOT** (`equivalentTime(vdotFromResult(...), d)`) against the printed 2-dp labels, with the Appendix's own tolerances (±1 s times, 0.05 VDOT, ±2 s/km paces); the printed labels lose up to ≈3 s on a marathon equivalent; (b) **DR-38 item 2** — the label boundaries at exactly **0.15** / **0.30** (`<= 0.15` realistic, `<= 0.30` ambitious, `> 0.30` unlikely, zero/negative rate realistic); (c) **DR-38 item 3** — `selectBaselineVdot(results, now)` takes `now` as a **local calendar date** (`YYYY-MM-DD`) with an **inclusive 56-day** window, not an instant, so the package stays clock- and timezone-free; (d) **DR-38 item 4** — `volumeReadiness` takes `peakWeeklyKm`, `peakLongRunKm`, `longRunStepKm` from the caller in addition to the three template `constraints` fields, and reports the long-run-share flag **without applying it** (the +10 % rule is never relaxed); (e) **DR-38 item 5** — the `stale` fallback takes the most recent result of **any** kind, `null` on empty, future-dated results ignored; (f) **DR-37** — `packages/fitness` stays **dependency-free** with structural input types and one frozen `FITNESS_CONFIG` object; (g) **DR-41 C/D** — the F02 inverse tolerance is a **tolerance-free nearest-second optimality** (binding) plus per-distance bands **0.10 at 1 000 m** / **0.05 unchanged from 5 000 m up** (0.05 is arithmetically unattainable at 1 km with whole-second output), and the 48 h bracket endpoint is asserted at **200 000 m** (reachable only from ≈72.7 km up; a 48 h request at 5 km / 42 195 m correctly throws `RangeError`) → `B-03-03`; (h) **DR-46 / DR-47** — F06 fails **closed** with `RangeError` on degenerate magnitudes (no clamp, no `Math.log1p` rewrite, no `1e-14` literal), accepted at rework loop 1; (i) **`B-03-01`** — the README refresh for `packages/fitness` is deferred to the **Phase 4 card**. | `docs/reports/owner-feedback.md` | **discharged — Phase 03 owner approval, 2026-12-17** ("Approved. Continue to next phase. Recorded defaults accepted as documented.", `docs/reports/phase-03/OWNER_APPROVED.md`; was due at the Phase 03 review; record corrected at the Phase 04 F01 gate, **DR-52 E** — the owner's note explicitly answers this item, unlike the generic Phase 01 note). Recommended default was: **accept as recorded**; non-blocking (every item is a recorded PM default that keeps every Appendix C number inside its stated tolerance; a later card may change one with its own record). Optional local re-run: `pnpm install`, `pnpm lint`, `pnpm typecheck`, `pnpm test` — and, if you want to see the model, `pnpm vitest run packages/fitness/src` (all local; never run `deploy:api`/`deploy:web`) |
| OA-07 | 4 | Confirm or override the recorded Phase 04 contract defaults | No command needed — read `docs/reports/phase-04/phase-gate.md`, `phase-report.md` (incl. regression note `N-R-03`) and `docs/reports/decisions.md` **DR-49 … DR-64**, then confirm as-is or record an override: (a) **DR-49** — `packages/planner` links `@coach/shared` + `@coach/fitness` as `workspace:*`, `@coach/shared`/`@coach/fitness` each gain one additive `"exports": { ".": "./src/index.ts" }` key, and no new external dependency is added; (b) **DR-50** — the §4.1-§4.3 contract defaults: `parseTemplate` aggregates issues into `TemplateValidationError`, **rejects** (never strips) control characters (`B-02-08` Phase 4 half), 256 KB / 500-char caps, CSV needs the caller's `header`, the regex-only pace grammar and the named-function-only expression parser (no `eval`); `generatePlan` start-on-next-Monday / whole-weeks / 30-week owner plan / phase allocation / recovery every 4th week at ×0.7 / 3-week taper / +10 % cap with the documented carve-outs / pace blend capped at `FITNESS_CONFIG.realisticMaxRate` / stale-fitness week-1 5K time trial / four warning codes / deterministic `inputHash` + ULIDs; **`B-02-10`** decided with **no** `Plan.version` ceiling and unchanged progression bounds; **`B-03-11`** decided (seed a brand-new runner's volume, non-degenerate constraint inputs, **no clamp** on the model's behalf); `rebaselinePlan(plan, newVdot, now)` re-prices **future weeks only** with **`effectiveVdot = newVdot` for every future week and no reconstructed goal blend** — consequence (`N-R-03`, measured): a rebaseline to a *faster* VDOT makes the late-plan **easy** paces numerically *slower* where the original plan had already blended toward the goal (taper-week `easy_slow` 475 → **498** s/km at `newVdot 32`), while the VDOT-token paces of those weeks get faster relative to week 1 — this is the recorded contract, not a defect, and the owner may override it (an override would be a card + record + re-baselined tests, i.e. a rework, not a doc change); (c) **DR-51** — Phase 04 QA layout `tests/phase-04/**` + the isolated runner, the pre-authorized guard-pin extensions and the standing gate rules; (d) **DR-52 / DR-53 / DR-54 / DR-55 / DR-56 / DR-57 / DR-58 / DR-59 / DR-60 / DR-61 / DR-62 / DR-63** — the F01-F07 gate rulings, each QA-only test adaptation confirmed in writing as **scoping-only and stricter** (exact sets, nothing deleted/skipped/lowered, bite controls kept, diffs reported), the F03 and F04 **SEND BACK** rounds and their **additive** card amendments (exception (c) with bounds (c1)/(c2), `shrinkWeekToCap` shrink-to-floor, new AC-F04-13/AC-F04-14, new AC-F05-9; no factor, tolerance, floor, grammar, size rule or warning code changed), the `node:fs` test-seam allowance, and the two backlogged QA-owned infrastructure arms; (e) **`B-03-01`** — the README refresh is **CLOSED** (four real packages / two placeholders, `Phases 5–11` still missing, `tests/f07` byte-untouched). | `docs/reports/owner-feedback.md` | **pending — Phase 04 review** (opened at the Phase 04 gate, 2026-12-21, **DR-64**; due at the Phase 04 review, non-blocking). Recommended default: **accept as recorded** (the Phase 02 / Phase 03 precedent), with `N-R-03` noted. Optional local verification: `pnpm install`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm vitest run packages/planner` (9 files / 466 tests) — all local; never run `deploy:api` / `deploy:web` |
| OA-08 | 5 | Confirm or override the recorded Phase 05 contract defaults, and acknowledge the time overrun | No command needed — read `docs/reports/phase-05/phase-gate.md`, `phase-report.md` (incl. §"Time") and `docs/reports/decisions.md` **DR-65 … DR-73**, then confirm as-is or record an override: (a) **DR-65** — `dexie` `^4.4.7` (runtime) + `fake-indexeddb` `^6.2.9` (dev) in `packages/storage` **only**, **no** `@coach/shared` link, **no** `zod` there, `tsconfig` gains exactly `lib: ['ES2022','DOM']`; (b) **DR-66** — `LocalAdapter` semantics where the build plan is silent: `read` returns tombstones, soft delete sets `deletedAt === updatedAt === now`, inclusive `updatedSince`, `list` in `id` code-unit order, `includeDeleted` default `false`, one `onChange` per committed write/delete and none for no-ops, fail-closed `RangeError` naming field paths and never values; (c) **DR-67** — the five review tables appended after the nine, `STORAGE_SCHEMA_VERSION` **1 → 2** with a registered data-no-op migration exercised through `applySchema`, the `requestPersistentStorage` matrix, and exactly one `role="status"` banner with fixed text on `'denied'` only; (d) **DR-68 incl. escalation `E-05-01`** — blob/`sha256:` canonical checksum/four import counters/one-transaction atomicity contract, and **import-file validation by hand-written fail-closed guards instead of adding `zod` to `packages/storage`** (recommended and recorded default **B**; an override to **A** changes internals only — every F03 acceptance criterion is mechanism-neutral and no test changes); (e) **DR-69** — test layout, pre-authorized QA-only pin extensions, standing gate rules (four-`NODE_ENV` matrix, isolated phase-02/04 runners, sequential build-bearing suites, zero `not ok` claims); (f) **DR-70 / DR-71 / DR-72 / DR-73** — the three feature gates and this phase gate. **Acknowledge two non-code items:** **`B-05-05`** (React `StrictMode` in a dev build calls `persist()` twice; production once, banner once, advisory API) is a **Phase 09 Settings UI** item, **not** a Phase 05 defect; and the **4 h active-time target was EXCEEDED** (measured span `2026-12-21 19:15:45` → `2026-12-22 10:22:49` = **15 h 07 min** wall clock; the time log carries no per-checkpoint active minutes, so active time is not quantifiable more precisely — recorded, not hidden). | `docs/reports/owner-feedback.md` | **pending — due at the Phase 05 review** (non-blocking; no Phase 05 code behaviour depends on the answer; recommended default **accept as recorded**) |
| OA-09 | 6 | Accept or override the recorded Phase 06 defaults, acknowledge the six open non-blocking items and the time-log result | No command needed — read `docs/reports/phase-06/phase-gate.md`, `phase-report.md` (incl. §Time) and `docs/reports/decisions.md` **DR-74 … DR-82**, then accept as-is or record an override: (a) **DR-74** — `fit-file-parser` + `fast-xml-parser` as **runtime** deps of `apps/web`, `@coach/shared` + `@coach/storage` as `workspace:*`, one additive `"exports"` key in `packages/storage/package.json`, pure parse modules + a thin worker adapter + injected services so no Worker/IndexedDB runs in unit tests; (b) **DR-75** — the contract defaults: duplicate = same lowercase SHA-256 digest **or** (`±300 s` **and** `5 %` distance similarity); `< 30 %` of planned distance counts as `missed`; several same-day activities **sum** for the ratio; session status is **derived on read, never stored**; backfill has no lower bound and rejects a start time > 5 min in the future; `localDate` uses `settings.timezone` when present else the runtime zone; device laps else 1 km auto-splits else `[]`; cadence in spm with no bike doubling; UI lives on the existing `/plan` route with no new nav entry; (c) **DR-76** — test layout `tests/phase-06/**` + `tests/fixtures/phase-06/**`, per-feature caps (≤ 50 Vitest / ≤ 15 guard files), no mutation testing, one guard re-pin pass, one regression, one fresh clone; (d) **DR-77 / DR-78 / DR-79 / DR-80 / DR-81** — the four feature gates (F02's SEND BACK and its one rework, `selectPlan` ratification, the five F03 note rulings); (e) **DR-82** — this phase gate. **Acknowledge:** the six open non-blocking items (`B-06-05` FIT cadence, `B-06-07` truncation classification, `B-06-10` ≤ 5 m preview round-trip, **`B-06-11` Phase 9** e2e + note-render pin, `B-06-14` cap 40/40, `B-06-16` Phase 04 runner 5 s default) **and** the time-log result (measured span 2 h 54 min 04 s, uninstrumented phase-end tail → the 4 h target is not certifiable). Optional local verification (all local; **never** run `deploy:api`/`deploy:web`): `pnpm install && pnpm lint && pnpm typecheck && pnpm test`, `pnpm vitest run --config tests/phase-06/vitest.config.ts` (isolated), and `pnpm build` to see the worker chunk. | `docs/reports/owner-feedback.md` | **pending — due at the Phase 06 review** (`awaiting_owner`). Recommended default: **accept as recorded**; non-blocking |
| OA-10 | 7 | Accept or override the recorded Phase 07 defaults, acknowledge the six open non-blocking items and the time-log result | No command needed — read `docs/reports/phase-07/phase-gate.md`, `phase-report.md` (incl. §Time) and `docs/reports/decisions.md` **DR-83 … DR-94**, then accept as-is or record an override: (a) **DR-83** — scope is **7B + 7C only** (7A was already delivered, DR-03), four cards, and **no `packages/**` change**: every schema, enum, translation string, threshold and the Dexie schema is consumed read-only; (b) **DR-84** — no new route and no new nav entry: `/reviews` hosts both flows via `?review=`/`?strength=`, Home hosts the pending cards; (c) **DR-85** — **Verification is Vitest + jsdom, not Playwright** (the repo has no browser harness by decision): 375 px / 44 px / keyboard / no colour-only are asserted structurally, and the spec's 15 s / 60 s scripted times are carried as interaction counts (≤ 6 taps for a run review, 27 interactions for a three-exercise strength session). **Real-browser e2e stays Phase 9** (`B-07-02` / `B-06-11`); (d) **DR-86** — the `ReviewServices`/`ReviewStore` seam over the existing Phase 5 adapter, the `ReviewDraft` record shape (`targetKey` `run:<id|adhoc>` / `strength:<id|adhoc>`, one row per target), autosave on change, delete on save, malformed draft rows fail closed; (e) **DR-87** — **the pending-review window is anchored on the session's local noon** because `PlannedSession` carries a date but no time of day (pending from local `00:00`, `late` once more than 12 h past the anchor, 7-day window); `STRENGTH_TEMPLATES` (Appendix D) lives in `apps/web`; one chrome translation file + `REVIEW_TRANSLATION_EN` for every option label. **Consequence to note: `late` in the UI and the stored 2-dp `lateByHours` can disagree for under 18 ms** (`B-07-05`), and a DST switch at local midnight can open the window 1 h early (`B-07-06`, no test zone affected); (f) **DR-88 / DR-89** — test layout `tests/phase-07/**` + `tests/fixtures/phase-07/**`, caps (≤ 50 Vitest / ≤ 15 guard files per feature), one guard re-pin pass, one full regression, one fresh clone; the F01 flags (QA-only additive zod-importer re-pin, QA's own lint/format fix, `translation.ts` shared additively by F02-F04); (g) **DR-90 / DR-91 / DR-92 / DR-93** — the four feature gates and their rulings, including **`B-07-07` accepted as-is and moved to Phase 9** (`HomePage.tsx:78` still builds the browser review services in its render body; no AC fails, no user-visible defect), `D-07-F03-1` fixed at F04 (`B-07-10`), the weak route pin tightened (`B-07-11`) and the stale `tests/f03/source-guards.test.mjs` zod pin closed in the phase-end pass (`B-07-14`); (h) **DR-94** — this phase gate. **Acknowledge:** the six open non-blocking items (`B-07-01` noon anchor — Phase 9/10, `B-07-02` **Phase 9** real-browser e2e, `B-07-03` strength weights start empty — Phase 11, `B-07-05`, `B-07-06`, `B-07-07` **Phase 9**) **and** the time-log result (measured wall span 18 h 23 min 47 s incl. an unattended overnight gap, logged span 17 h 37 min 14 s, phase-end tail uninstrumented, **0 of 13 pre-closeout rows carry active minutes** → the 4 h active target is not certifiable; process item `B-07-16` for Phase 08). Optional local look (all local; **never** run `deploy:api`/`deploy:web`): `pnpm install && pnpm dev`, open `/reviews`, complete a run review in ≤ 6 taps, then log a strength session from template A/B/C; or `pnpm install && pnpm lint && pnpm typecheck && pnpm test`, `pnpm vitest run --config tests/phase-07/vitest.config.ts` (isolated, 31 files / 184 tests) and `pnpm build`. | `docs/reports/owner-feedback.md` | **pending — due at the Phase 07 review** (`awaiting_owner`). Recommended default: **accept as recorded**; non-blocking |
| OA-11 | 8 | Accept or override the recorded Phase 08 defaults, acknowledge the three open non-blocking items and the time-log result | No command needed — read `docs/reports/phase-08/phase-gate.md`, `phase-report.md` (incl. §Time) and `docs/reports/decisions.md` **DR-95 … DR-106**, then accept as-is or record an override: (a) **DR-95** — scope is the pure rule engine + non-AI adjustment pipeline + Review 7D (R01–R14, readiness §6.1, R15–R22, `evaluate`), four cards, **no AI, no UI, no network, no clock, no unseeded randomness**; (b) **DR-96** — `packages/coach-engine` links exactly `@coach/shared` + `@coach/fitness` (`workspace:*`), **no new external dependency**, `pnpm-lock.yaml` coach-engine importer only, plus pre-authorized exact/additive QA pins; (c) **DR-97** — the contract defaults where the specs are silent: 12-type `adjustmentTypeSchema` mapping, guardrail codes, pace-allowance formula, rule boundary numbers, strength guardrails, `ENGINE_CONFIG` reusing `REVIEW_CONFIG` by identity; (d) **DR-98** — test layout `tests/phase-08/**`, caps (≤ 50 Vitest / ≤ 15 guard files per feature, no mutation testing, no timezone matrix, no per-feature clone), one guard re-pin pass, one fresh clone, one regression; (e) **DR-99 / DR-100** — F01 amendments and F01 ACCEPT; the **`repeat_week` pace/intensity exemption** (`B-08-04`, closed at F04) and DR-99 B scope; (f) **DR-101 / DR-102** — F02 SEND BACK and ACCEPT after rework loop 1 (both majors closed in `rule-helpers.ts`, all 14 rule modules untouched, 5 red QA tests flipped PASS unedited); (g) **DR-103 / DR-104** — F03 pre-gate pins and F03 ACCEPT; **`B-08-06` / `B-08-09` accepted as-is**: R01–R22 thresholds/patterns live once in frozen module-local objects (`RULE_THRESHOLDS`, `REVIEW_SERIES_THRESHOLDS`, `STRENGTH_THRESHOLDS`) and `LOWER_BODY_EXERCISE_PATTERN` in `rules/strength-helpers.ts` rather than in `ENGINE_CONFIG`, **owner a later F01/PM config pass**; (h) **DR-105** — F04 ACCEPT, all four features ACCEPT, **REQ-F04-3 draft pass-through accepted as documented**, `B-08-04` closed; (i) **DR-106** — this phase gate. **Acknowledge:** the three open non-blocking items (`B-08-06` `ENGINE_CONFIG` threshold gap, `B-08-09` `LOWER_BODY_EXERCISE_PATTERN`, **`B-08-14`** `README.md` stale — still says "no UI flow, local database, activity import, rule engine evaluation … ships yet"; owner a later README refresh card), the note **`D-08-R-01`** (pre-existing phase-02 10,000-case test vs Vitest's 5000 ms default on a loaded host; 980 ms alone; no test tuned), and the time-log result (wall span 4 h 22 min 36 s, same day, no overnight gap; active time not certifiable; 3 rows still carry `~`). **Recommended default: accept as recorded.** No new browser, 375 px or offline check applies (Phase 08 ships no UI). | `docs/reports/owner-feedback.md` | **discharged — Phase 08 owner approval 2026-12-23** (`docs/reports/phase-08/OWNER_APPROVED.md`: "Approved. Continue to next phase. Keep fast execution rules and time logging.") |
| OA-12 | 9 | Accept or override the recorded Phase 09 defaults, acknowledge the eight open non-blocking items and the time-log result | No command needed — read `docs/reports/phase-09/phase-gate.md`, `phase-report.md` (incl. §Time) and `docs/reports/decisions.md` **DR-107 … DR-118**: scope and the four cards (DR-107); the three internal workspace links and **no new external dependency** — no TanStack Query, no chart library (DR-108 / `B-09-01`); **no Playwright**, jsdom smoke tests, `B-06-11`/`B-07-02` re-owned to `B-09-05` (DR-109 / `B-09-05`); the UI plumbing defaults — `AppServices` seam, `profile` collection holding the `Goal` too, the 7-item nav, `ai_coach` false, dark/light via `prefers-color-scheme` only (DR-110 / `B-09-04`); the pre-authorized QA pins and the phase-end pass (DR-111); the backlog posture (DR-112); the jsdom 2-year render measurement (DR-113 / `B-09-02`); plus the four feature-gate records **DR-114 … DR-117** — including the F04 notes: the perf claim is **test-environment only** (QA jsdom median 225.5 ms / 1316 nodes, budget ≤ 1000; real-device stays `B-09-02`), **Trends presentation** (per-week km and VDOT as SVG series + text summary, not a per-value text table) is an owner-overridable presentation choice, and the pre-existing `SettingsPage` timing flake is backlogged (`B-09-13`); plus **DR-118** — the phase-end regression's one deterministic stale Phase 06 `/plan` acceptance pin (`D-09-R-01`) ruled a PM enumeration gap, no production defect, no rework, closed by the QA-only exact/stricter one-file re-pin (phase-06 runner 27 files / 142 tests). Confirm as recorded or write overrides in `docs/reports/owner-feedback.md`. | `docs/reports/owner-feedback.md` | **pending — open at the Phase 09 gate (2026-12-24); PM never self-approves** |
| OA-14 | 11 | **Manual check: measure the 2-year render on a real mid-range phone** (Trends screen) | **Manual check (no device harness exists, DR-113):** `pnpm install && pnpm build`, serve the built app (`pnpm --filter @coach/web preview`) on a mid-range Android phone (or Chrome devtools mid-tier mobile CPU throttle), load the demo data, then load the 2-year dataset (104 weeks) and time the Trends screen render (cold, 3 runs, median). Record the median, device and browser in `docs/reports/owner-feedback.md`. Context: jsdom proxy medians — Trends **228.6 ms** isolated / **269.0–294.8 ms** under parallel suite load, Home 120.2, Plan 145.6, Advice 94.6; all ≤ 1000 ms, headroom ≤ 250 ms met except Trends in the parallel runs (`B-09-02` closed on the proxy evidence; this action carries the device measurement). | `docs/reports/owner-feedback.md` | open — owner, non-blocking (opened at the F04 gate, DR-138) |
| OA-13 | 10 | **Manual check: import the generated `.ics` into Google Calendar and Apple Calendar**, and accept or override the recorded Phase 10 defaults | **Manual check (the one acceptance line that cannot be automated in this repo):** `pnpm install && pnpm dev`, open `/plan` with a saved plan, click **Download .ics** (or use the Calendar section on `/settings`) → `running-coach-plan.ics`; import that file into **Google Calendar** and into **Apple Calendar** and confirm each event lands on the plan's **local date and time** for a long run (two alarms 12 h / 1 h before), an easy/quality run and a strength session. Report the result in `docs/reports/owner-feedback.md`. Then, no command needed, read `docs/reports/phase-10/phase-gate.md`, `phase-report.md` (incl. §Time) and `docs/reports/decisions.md` **DR-120 … DR-128** and accept as-is or record an override: (a) **DR-120** — scope is build plan Phase 10 **option 2 only** (`.ics` download), two cards, **no Google permission / OAuth scope / calendar API / sync** (M2 Phase 14), no network, no new route or nav, no new runtime dependency, no Playwright (DR-109), no README refresh (`B-08-14`); (b) **DR-121** — **`ical.js` `^2.2.1` (resolved 2.2.1) is a root `devDependencies` entry, test-only** (no production import, no `apps/*` or `packages/*` manifest reference); the builder uses `Intl.DateTimeFormat` + `Date.UTC` only; (c) **DR-122** — the `.ics` contract defaults where the spec is silent: `PRODID`/`X-WR-CALNAME`/`X-WR-TIMEZONE`, `UID` `<session.id>@coach-app.local`, `DTSTART` = date + `defaultSessionTimes[slot]` (05:30 / 05:00 / 18:00 fallbacks), `DTEND` = contract duration (420 s/km fallback, 60 s…28 800 s clamp, strength 3 600 s), exactly two `VALARM`s (`-PT12H`, `-PT1H`) on long runs only, `DESCRIPTION` line 1 from `plannedDistanceM`, `no target pace` for a null pace, Appendix D strength names frozen in `ics.ts`, truncation before escaping; (d) **DR-123** — test layout `tests/phase-10/**`, caps (50 Vitest / 15 guard files per feature, no mutation, no TZ matrix, no per-feature clone), pre-authorized pins, the single phase-end pass; (e) **DR-124** — backlog posture; (f) **DR-125 / DR-126** — F01 and F02 ACCEPT at rework loop 0, DR-125 C readings accepted as-is, **`B-10-02` closed**; (g) **DR-127** — `D-10-R-01` (3 deterministic stale exact Phase 05 `storageImporters` pins, 17 → 20) ruled a **PM enumeration gap**, no production defect, no rework, closed by QA-only exact/additive re-pin; (h) **DR-128** — this phase gate. **Acknowledge:** the four open non-blocking items (`B-09-09`, `B-09-13`, `B-09-05`, `B-08-14`) and the time-log result (the 6 h combined Phase 8 + Phase 10 cap is exceeded on the measured clock and cannot be certified either way). | `docs/reports/owner-feedback.md` | **pending — the recorded Phase 10 defaults were accepted by the owner's Phase 10 approval (2026-12-24, "Approved. Continue to Phase 11…"), but the manual Google/Apple `.ics` import check itself has NO owner report in `docs/reports/owner-feedback.md` and stays outstanding — report it at the M1/Phase 11 review (non-blocking; DR-52 B: an owner action is discharged only by an explicit owner report); PM never self-approves** |
| OA-15 | 11 / M1 | **Phase 11 and M1 review — accept or override DR-129 … DR-139, decide `B-09-05`, approve Phase 11 (→ `m1-ready`)** | No command needed. Read `docs/reports/m1-report.md`, `docs/reports/phase-11/phase-gate.md`, `phase-report.md`, `phase-regression-report.md` (incl. §Time) and `docs/reports/decisions.md` **DR-129 … DR-139**. Then accept as-is or record an override: (a) **DR-129 … DR-134** — phase scope and the four cards; **no new dependency** and the generator inside `packages/shared/src/demo/**` (DR-130); the generator contract defaults — `DEMO_SEED`, `DEMO_PROFILE` verbatim Appendix A, `generateDemoData({seed, startDate, weeks})`, 12-week and 104-week datasets, no `advice`/`adjustments`/`drafts` (DR-131); the shipped, non-`DEV`-gated "Load demo data" button with one directory + one import line + one JSX line and 8 additive `settings.demoData*` keys (DR-132); the M1 acceptance measurement rules — jsdom 2-year budget ≤ 1000 ms, headroom target ≤ 250 ms, no tuning, one fresh clone, one regression (DR-133); backlog posture (DR-134); (b) **DR-135 … DR-138** — the four feature gates (F01–F04 all ACCEPT at rework loop 0) incl. the PM-enumeration-gap re-pins (6 cross-phase guard files; `tests/f06/component.test.mjs` `headingCount` 3 → 4; the phase-05 Settings pins found at phase end), **R18/R19/R20 drafts-only** ruled engine design (DR-137 B), the re-pins having been applied in F03 (timing deviation only, accepted — DR-137 C), and the three F04 rulings (checklist wording `'rule'` → `'engine'`; frozen DR-105 pipeline accepted as satisfying AI-readiness item 4 → `B-11-07`; disabled `ai` settings placeholder accepted as "no AI configuration surface"); (c) **DR-139** — this phase gate, the two regression-finding rulings (`D-11-R-01` developer narrowing fix, `D-11-R-02` QA-only exact/stricter pins; 0 production-behaviour defects) and the M1 acceptance verdict. **Decide `B-09-05`** — the real-browser Playwright milestone (sole owner of `B-09-03`, `B-06-11`, `B-07-02`): it stays out of M1 as it stands (DR-109). **Acknowledge** the open non-blocking items (`B-11-07`, `B-09-09`, `B-09-13`, `B-08-14`, `B-07-03` Settings UI half, `B-03-05`, `B-03-06`, `B-02-22`, `B-01-10`), `OA-14` (2-year Trends render on a real mid-range phone) and the **time-log result** (wall span 32 h 43 min 37 s incl. unattended gaps; active time not certifiable). | `docs/reports/owner-feedback.md`; approval → `docs/reports/phase-11/OWNER_APPROVED.md` | open — owner gate **REQUIRED** at the Phase 11 gate (2026-12-26, DR-139); PM never self-approves; **the `m1-ready` tag follows the owner approval only** |

## Phase 11 / M1 owner review

Phase 11 is **complete and awaiting owner approval** (`docs/reports/phase-11/state.md` status
`awaiting_owner`, `DR-139`; branch `phase-11-m1-hardening` at HEAD **`04bb5b0`** — phase-end commit
with the two regression fixes and the Phase 11 reports; features `58e38e6` F01 · `703836c` F02 ·
`4b06d6a` F03 · `bfe3e31` F04). **4/4 features ACCEPT at rework loop 0**; QA full Phase 01–11
regression **PASS**, **0 production-behaviour defects**; owner gate **REQUIRED**. Workflow stops
here (`docs/workflow/WORKFLOW.md` §3-4). Nothing is merged into `integration` or `main`, **no tag
exists** (`m1-ready` is only eligible after this approval), no deploy or secret command was run,
and **no `docs/reports/phase-11/OWNER_APPROVED.md` exists — PM never creates it.**

### 1. Read (in this order)

1. `docs/reports/m1-report.md` — the M1 close: definition of done item by item, phases 1–11
   summary, demo data, R01–R22 on the demo data, charts / 7E, accept / reject / undo, export /
   import, 2-year perf, no-network, AI-readiness checklist, open items, **M1 acceptance verdict**.
2. `docs/reports/phase-11/phase-gate.md` — the gate: 4/4 features ACCEPT, regression PASS, owner
   gate REQUIRED, milestone tag not yet, the time record.
3. `docs/reports/phase-11/phase-report.md` — what was delivered, the acceptance rows, the backlog
   and the review checklist.
4. `docs/reports/phase-11/phase-regression-report.md` — QA's independent full Phase 01–11
   regression (one fresh clone outside the repository, 0 production-behaviour defects,
   `D-11-R-01` / `D-11-R-02` closed).
5. `docs/reports/phase-11/plan.md`, `state.md`, `docs/reports/backlog.md` and
   `docs/reports/decisions.md` (**DR-129 … DR-139**).
6. Feature detail as needed: `docs/reports/phase-11/features/F01…F04` cards, dev reports, QA test
   reports and gates.

### 2. Answer `OA-15` (no mandatory manual check at this gate)

- **Accept or override DR-129 … DR-139** (see the table row).
- **Decide `B-09-05`** — whether the real-browser Playwright milestone enters M2 or earlier work.
- **Optional manual checks** (local only, never `deploy:*`): **`OA-14`** — measure the 2-year
  Trends render on a real mid-range phone or with Chrome devtools mid-tier mobile CPU throttle,
  record median / device / browser in `docs/reports/owner-feedback.md`; **`OA-13`** — the manual
  `.ics` import into Google Calendar and Apple Calendar still has **no recorded owner report**
  (Phase 10 was approved 2026-12-24; the manual check itself is outstanding) — report it here if
  you run it. `OA-01` / `OA-02` / `OA-03` stay optional and pending; `OA-04` stays open for
  Phase 12.

### 3. Record the decision in `docs/reports/owner-feedback.md`

- **Approve:** write `docs/reports/phase-11/OWNER_APPROVED.md` (`docs/workflow/TEMPLATES.md`: date,
  `Decision: APPROVED`, owner notes, `Authorized next phase: 12` or the plan rework the owner
  intends). The orchestrator then merges `phase-11-m1-hardening` into `integration` and writes the
  **`m1-ready`** milestone tag.
- **Reject / request changes:** write the notes in `docs/reports/owner-feedback.md`. Phase 11 stays
  on the branch; PM opens a rework loop from your feedback.

### Notes for the owner

- **0 production-behaviour defects** at the Phase 01–11 regression. The only two findings were a
  compile-compat narrowing in the new generator (`D-11-R-01`, developer fix, identical behaviour)
  and stale exact test pins in one phase-05 banner test (`D-11-R-02`, QA-only exact/stricter) — no
  test was weakened, no fixture, budget or assertion tuned.
- **Perf is a jsdom proxy, not a device claim:** 104-week medians Trends 228.6 ms isolated /
  269.0–294.8 ms under parallel suite load, Home 120.2, Plan 145.6, Advice 94.6 — all ≤ 1000 ms;
  the ≤ 250 ms headroom target was not met for Trends under parallel load (PASS band, recorded).
- **AI-readiness:** items 1–4 verified; `ai_coach: false`, no AI dependency, no gateway URL, no AI
  configuration surface; `proposeAdjustment` has 0 production call sites and a future AI-source
  card must route through it (`B-11-07`).
- **R18 / R19 / R20 emit adjustment drafts only** by engine design (no advice) — ruled not a defect
  at the F03 gate; the QA matrix asserts them on the draft.
- Expected non-fatal pnpm notices remain: `Ignored build scripts: esbuild, workerd` (`B-01-03`) and
  the unmet `@cloudflare/workers-utils` vitest peer (`B-01-05`); `pnpm test:e2e` is still the honest
  Phase 1 placeholder (no Playwright, DR-109 / `B-09-05`).
- The Phase 11 QA layers are `tests/phase-11/**` (19 Vitest files / 161 tests + 9 `node --test`
  files / 50 tests), intentionally **not** wired into the root `pnpm test` (DR-21); run them with
  `pnpm vitest run --config tests/phase-11/vitest.config.ts` and
  `node --test --test-concurrency=1 tests/phase-11/**/*.test.mjs`.

## Phase 10 owner review

Phase 10 is **complete and awaiting owner approval** (`docs/reports/phase-10/state.md` status
`awaiting_owner`, `DR-128`; branch `phase-10-ics` at **`341e580`** —
`phase-10: phase 5 importer pin update and phase regression [gate]`, features at `c5f4702` F01 ·
`9c0762d` F02 = **82 files, `+11 226/−58`**, plus the gate commit: 3 `tests/**` pin files `+4` each,
the regression report, two memory-bank files, 6 files `+291/−1`). Workflow stops here
(`docs/workflow/WORKFLOW.md` §3-4). Nothing is merged into `integration` or `main`, no tag exists
(`m1-ready` is only eligible after the Phase 11 owner approval), no deploy or secret command was
run, and **no `docs/reports/phase-10/OWNER_APPROVED.md` exists — PM never creates it.**

### 1. Read (in this order)

1. `docs/reports/phase-10/phase-gate.md` — the gate: **2/2 feature gates ACCEPT at rework loop 0**
   (phase rework budget unspent), regression **PASS** (**0 product defects**, `D-10-R-01` closed by
   DR-127), owner gate **REQUIRED**, milestone tag **not yet**, and the time record.
2. `docs/reports/phase-10/phase-report.md` — what was delivered (`packages/planner/src/ics.ts`
   `buildPlanIcs`, barrel runtime surface 9 → 10, root `ical.js` test-only;
   `apps/web/src/calendar/{planIcsExport.ts,downloadIcs.ts,IcsDownloadButton.tsx}`, the button on
   `/plan` and the Calendar section on `/settings`), the acceptance rows, the command matrix, the
   backlog, the review checklist and **§Time**.
3. `docs/reports/phase-10/phase-regression-report.md` — QA's independent full Phase 01–10 regression
   (one fresh clone outside the repo, **0 product defects**, `D-10-R-01` closed).
4. `docs/reports/phase-10/plan.md` and `state.md` — the contracted scope and the phase record.
5. `docs/reports/backlog.md` and `docs/reports/decisions.md` (**DR-120 … DR-128**) — the open
   non-blocking items and every PM decision taken during the phase.
6. Feature detail as needed: `docs/reports/phase-10/features/F01…F02` cards, dev reports, QA test
   reports and gates.

### 2. Run the manual check and answer `OA-13` (one manual check IS due)

**This phase carries the one acceptance line that cannot be automated** — "importing the `.ics` into
Google and Apple Calendar shows correct local times". **Manual check (local only; nothing touches
the network or an account):** `pnpm install && pnpm dev`, open `/plan` with a saved plan, click
**Download .ics** (or use the Calendar section on `/settings`) → `running-coach-plan.ics`; import
that file into **Google Calendar** and into **Apple Calendar** and confirm each event lands on the
plan's **local date and time** (long run: two alarms, 12 h and 1 h before; an easy/quality run; a
strength session). Report the outcome in `docs/reports/owner-feedback.md`. (`OA-01` / `OA-02` /
`OA-03` remain **pending — not yet reported by the owner**, optional; `OA-04` stays open for
Phase 12.)

The owner item is **`OA-13`**: accept or override **DR-120 … DR-128** — **recommended default:
accept as recorded** — paying particular attention to:

- **No Google permission, no OAuth scope, no calendar API, no sync** (`DR-120`) — Phase 10 is
  **download only**; Google Calendar sync (option 1) stays M2 Phase 14. No network at all: the only
  fetch site in `apps/web/src` is `/api/health`.
- **`ical.js` is a root devDependency, test-only** (`DR-121`) — `^2.2.1`, resolved 2.2.1; the builder
  uses `Intl.DateTimeFormat` + `Date.UTC` only; no runtime dependency, no production import.
- **The recorded `.ics` contract defaults** (`DR-122`): `PRODID`/`X-WR-*`, `UID`
  `<session.id>@coach-app.local`, `DTSTART` from `session.date` + `defaultSessionTimes[slot]`
  (05:30 / 05:00 / 18:00 fallbacks), `DTEND` from the contract duration (420 s/km fallback, 60 s …
  28 800 s clamp, strength 3 600 s), two `VALARM`s on **long runs only**, `DESCRIPTION` line 1 from
  `plannedDistanceM`, `no target pace` for a null pace, Appendix D exercise names frozen in `ics.ts`.
- **The two pin findings, both ruled PM enumeration gaps** (`DR-125 B` → `B-10-02`; `DR-127` →
  `D-10-R-01`): two Phase 02/04 pins after F01 (fixed at F02 QA) and three Phase 05
  `storageImporters` pins after F02 (fixed by QA-only exact/additive re-pin, 17 → 20). **No product
  defect, no rework, no acceptance criterion moved.**
- **`B-09-09` (`@coach/planner` has no `exports` map)** — F02 imports the planner barrel through the
  same relative bridge as Phase 09; non-blocking, owner a later manifest card.
- **No Playwright** (`B-09-05`) and **no README refresh** (`B-08-14`) in this phase.
- **The time-log result** — measured wall span **2 h 3 min 29 s**; combined with Phase 08's measured
  4 h 22 min 36 s = **6 h 26 min 5 s**, i.e. the **6 h combined cap is exceeded by 26 min 5 s** on
  the measured clock, and active time is **not certifiable**, so the cap can be certified **neither
  way**.

Also acknowledge the four open non-blocking items (`B-09-09`, `B-09-13`, `B-09-05`, `B-08-14`) —
`B-09-13` (`SettingsPage` flake) did not recur in any of the four root runs.

Optional local verification (all local; **never** run `deploy:api`/`deploy:web`):
`pnpm install && pnpm lint && pnpm typecheck && pnpm test` (expect **172 files / 3013 tests**),
`pnpm vitest run --config tests/phase-10/vitest.config.ts` (isolated, **15 files / 91 tests**), and
`pnpm build` (precache 8 / 1300.66 KiB).

### 3. Record the decision in `docs/reports/owner-feedback.md`

- **Approve:** write `docs/reports/phase-10/OWNER_APPROVED.md` (template in
  `docs/workflow/TEMPLATES.md`: date, `Decision: APPROVED`, owner notes, `Authorized next phase: 11`).
  The orchestrator then merges `phase-10-ics` into `integration` (**no milestone tag**) and
  `/phase 11` becomes allowed.
- **Reject / request changes:** write the notes in `docs/reports/owner-feedback.md`. The phase stays
  on the branch; PM opens a rework loop from your feedback.

### Notes for the owner

- **Every Phase 10 number is measured, not tuned.** At the regression: install / lint / format /
  `test:e2e` / `wrangler deploy --dry-run` 0, `pnpm typecheck` **8** `Done`, `pnpm test` **172 files /
  3013 tests** in all four `NODE_ENV` values, build 0 (389 modules; JS 956.81 kB, CSS 12.01 kB;
  precache 8 / **1300.66 KiB**), **1449 / 1449 `node --test` assertions with zero `not ok`**,
  isolated runners 2372 / 742 / 1102 / 553 / 142 / 184 / 164 / 190 / **91**; the fresh clone outside
  the repo was clean before the first command and after all runs.
- **No rework loop was consumed in this phase** (2/2 features at loop 0) and **no acceptance
  criterion, threshold, tolerance or test was weakened** anywhere.
- **One thing was red and is now closed (`D-10-R-01`, DR-127):** the fresh-clone pass failed on three
  deterministic stale Phase 05 source-scan pins (each pinned 17 `@coach/storage` importers while the
  tree had 20 — the three new F02 test files were absent). A **PM enumeration gap**, not a product
  defect; QA's exact/additive re-pin closed it: phase-05 node **148/148**, node guards **1449/1449**,
  committed at `341e580`.
- **No Google permission, no network, no new runtime dependency:** `ical.js` is a root devDependency
  only; `apps/api/**`, `db/**`, `templates/**`, `scripts/**`, the `apps/web` manifest and the root
  config are unchanged; the only fetch site is `/api/health`.
- **The one non-automatable acceptance line is yours**: importing the `.ics` into Google and Apple
  Calendar and confirming local times (`OA-13`).
- **Time**: the Step 5 / **6 h combined with Phase 8** cap is **exceeded on the measured clock** —
  Phase 08 measured 4 h 22 min 36 s, Phase 10 measured 2 h 3 min 29 s = **6 h 26 min 5 s**; active
  time is not certifiable (durations on 3 of 6 rows; both dev+QA rows are wall spans only with `~`
  starts; the QA phase-end tail has no row), so the cap can be certified neither way. Recorded
  honestly.

## Phase 09 owner review

Phase 09 is **complete and awaiting owner approval** (`docs/reports/phase-09/state.md` status
`awaiting_owner`, `DR-119`; branch `phase-09-ui` at **`e67f8ce`** — `phase-09: phase 6 plan-page
acceptance re-pin and phase regression [gate]`, features at `b45c93f` F01 · `dc6cd4e` F02 · `c4aa16e`
F03 · `99fb5af` F04 = **207 files, `+37 688/−796`**, plus the gate commit: the DR-118 one-file re-pin,
the regression report and two memory-bank files, 4 files `+503/−27`). Workflow stops here
(`docs/workflow/WORKFLOW.md` §3-4). Nothing is merged into `integration` or `main`, no tag exists
(`m1-ready` is only eligible after the Phase 11 owner approval), no deploy or secret command was run,
and **no `docs/reports/phase-09/OWNER_APPROVED.md` exists — PM never creates it.**

### 1. Read (in this order)

1. `docs/reports/phase-09/phase-gate.md` — the gate: **4/4 feature gates ACCEPT at rework loop 0**
   (phase rework budget unspent), regression **PASS** (**0 product defects**, `D-09-R-01` closed by
   DR-118), owner gate **REQUIRED**, milestone tag **not yet**, and the time record.
2. `docs/reports/phase-09/phase-report.md` — what was delivered (`apps/web`: onboarding wizard 1-6 +
   Fitness + labelled demo profile, Home / Advice + engine integration, Plan / Activity detail /
   Strength log / Trends + 7E displays, Sunday weekly review card, `AppServices` seam + `useResource`,
   11 routes + 7-link nav, UI primitives + one translation file, `ai_coach: false`), the acceptance
   rows, the command matrix, the backlog, the review checklist and **§Time**.
3. `docs/reports/phase-09/phase-regression-report.md` — QA's independent full Phase 01–09 regression
   (one fresh clone outside the repo, **0 product defects**, `D-09-R-01` closed, `B-09-13` flake note).
4. `docs/reports/phase-09/plan.md` and `state.md` — the contracted scope and the phase record.
5. `docs/reports/backlog.md` and `docs/reports/decisions.md` (**DR-107 … DR-119**) — the open
   non-blocking items and every PM decision taken during the phase.
6. Feature detail as needed: `docs/reports/phase-09/features/F01…F04` cards, dev reports, QA test
   reports and gates.

### 2. Answer `OA-12` (a short local look is worth doing)

This is the first phase with the full app surface, so a short local session is useful (optional,
non-blocking): `pnpm install && pnpm dev`, walk the onboarding wizard at **375 px**, then Home, Plan,
Advice, Trends; `pnpm build` + `pnpm --filter @coach/web preview` for the offline shell (`OA-01`/
`OA-02`/`OA-03` remain **pending — not yet reported by the owner**, optional; `OA-04` stays open for
Phase 12). **Nothing here touches the network, an account or a deployment.**

The owner item is **`OA-12`**: accept or override **DR-107 … DR-118** — **recommended default: accept
as recorded** — paying particular attention to five recorded defaults the owner should consciously
accept:

- **No Playwright** (`DR-109` / **`B-09-05`**) — verification is Vitest + jsdom; `pnpm test:e2e` is
  still the Phase 1 placeholder. `B-09-05` is now the single owner of the real-browser milestone
  (`B-06-11`, `B-07-02`, `B-09-03`); cost if taken: `@playwright/test` + `playwright install`, a
  replaced `test:e2e` script, re-pinned `tests/f07/**` and README lines (PM estimate 1.5–2 h + install).
- **`@coach/planner` has no `exports` map** (**`B-09-09`**) — F02 imports the planner barrel through
  a relative bridge plus one type-only `@coach/planner` import under `@ts-expect-error`; no test
  fails; owner a later `packages/planner` manifest card.
- **Trends presentation** — per-week km and VDOT are SVG series with title/legend/aria-label and a
  text summary, **not** a per-value text table; an owner-overridable presentation choice.
- **The perf claim is test-environment only** (**`B-09-02`**) — 2-year render median **165.0 ms**,
  1316 DOM nodes, jsdom, budget ≤ 1000 ms; a real-device measurement stays Phase 11 hardening.
- **The time-log result** — measured wall span **19 h 28 min 30 s** including an unattended overnight
  gap of **15 h 51 min 59 s**; active time is **not certifiable**, so the Step 7 **10 h** cap cannot
  be certified either way (durations on 2 of 7 rows only).

Also acknowledge the eight open non-blocking items (`B-09-01`, `B-09-02`, `B-09-03`, `B-09-04`,
`B-09-05`, `B-09-09`, `B-09-11`, `B-09-13`) and the `B-09-13` `SettingsPage` flake note.

Optional local verification (all local; **never** run `deploy:api`/`deploy:web`):
`pnpm install && pnpm lint && pnpm typecheck && pnpm test` (expect **168 files / 2964 tests**),
`pnpm vitest run --config tests/phase-09/vitest.config.ts` (isolated, **29 files / 190 tests**), and
`pnpm build` (precache 8 / 1283.41 KiB).

### 3. Record the decision in `docs/reports/owner-feedback.md`

- **Approve:** write `docs/reports/phase-09/OWNER_APPROVED.md` (template in
  `docs/workflow/TEMPLATES.md`: date, `Decision: APPROVED`, owner notes, `Authorized next phase: 10`).
  The orchestrator then merges `phase-09-ui` into `integration` (**no milestone tag**) and `/phase 10`
  becomes allowed.
- **Reject / request changes:** write the notes in `docs/reports/owner-feedback.md`. The phase stays
  on the branch; PM opens a rework loop from your feedback.

### Notes for the owner

- **Every Phase 9 number is measured, not tuned.** At the regression: install / lint / format /
  `test:e2e` / `wrangler deploy --dry-run` 0, `pnpm typecheck` **8** `Done`, `pnpm test` **168 files /
  2964 tests** in all four `NODE_ENV` values, build 0 (385 modules; precache 8 / **1283.41 KiB**),
  **1403 / 1403 `node --test` assertions with zero `not ok`**, isolated runners 2372 / 742 / 1100 /
  553 / 142 / 184 / 164 / **190**; the fresh clone outside the repo was clean before the first
  command and after all runs.
- **No rework loop was consumed in this phase** (4/4 features at loop 0) and **no acceptance
  criterion, threshold, tolerance or test was weakened** anywhere.
- **One thing was red and is now closed (`D-09-R-01`, DR-118):** the fresh-clone pass failed on one
  deterministic stale Phase 06 `/plan` acceptance pin (expected 3 `<p>`; the delivered F04 `PlanPage`
  renders 2). It was a **PM enumeration gap** — the file was not in F04's 15 re-pinned files — not a
  product defect. QA's exact/stricter one-file re-pin (still 2 tests, real `PlanView` content now
  positively pinned) closed it: phase-06 runner **27 files / 142 tests**, exit 0, committed at
  `e67f8ce`.
- **One known flake, not a defect (`B-09-13`):** `SettingsPage.test.tsx` failed once in the first
  `NODE_ENV=production` root run; isolated under production it passed **3 × 26/26** and the rerun was
  **168 / 2964**. No test was edited, skipped or retried until green.
- **No AI, no Coach tab, no network, no new dependency:** `apps/web` adds exactly the three internal
  `workspace:*` links; `packages/**`, `apps/api/**`, `db/**`, `templates/**`, `scripts/**` and the
  root manifest/config are unchanged (measured 0); the only fetch site is `/api/health`.
- **Time**: the Step 7 **10 h** cap is **not certifiable** — measured wall span
  `2026-12-23T18:36:57` → `2026-12-24T14:05:27` (+07:00) = **19 h 28 min 30 s**, containing an
  unattended overnight gap of **15 h 51 min 59 s**; logged rows 18 h 46 min 35 s; active time not
  certifiable (durations on 2 of 7 rows; 3 rows still carry `~`; the QA phase-end tail has no row).
  Recorded honestly.

## Phase 08 owner review

Phase 08 is **complete and awaiting owner approval** (`docs/reports/phase-08/state.md` status
`awaiting_owner`, `DR-106`; branch `phase-08-engine` at **`e1cc151`** — `phase-08: guard allowlist
consolidation and phase regression report [gate]`, features at `51dc69d` F01 · `d6c8c29` F02 ·
`89f9de7` F03 · `2166311` F04 = **157 files, `+30 414/−108`**, plus the gate commit: 2 `tests/f01`
files, `+22/−17`, and the regression report). Workflow stops here (`docs/workflow/WORKFLOW.md` §3-4).
Nothing is merged into `integration` or `main`, no tag exists (`m1-ready` is only eligible after the
Phase 11 owner approval), no deploy or secret command was run, and **no
`docs/reports/phase-08/OWNER_APPROVED.md` exists — PM never creates it.**

### 1. Read (in this order)

1. `docs/reports/phase-08/phase-gate.md` — the gate: **4/4 feature gates ACCEPT** (F02 at rework
   loop 1, spent and closed; F01/F03/F04 at loop 0), regression **PASS WITH NOTES** (**0 product
   defects**, one non-blocking note `D-08-R-01`), owner gate **REQUIRED**, milestone tag **not yet**,
   and the time record.
2. `docs/reports/phase-08/phase-report.md` — what was delivered (`packages/coach-engine/**`: frozen
   `ENGINE_CONFIG`, the adjustment pipeline + guardrails, 22 rule modules R01–R22, `computeReadiness`,
   `evaluate` + the 22-entry registry, the 9-name barrel; shared 12-type adjustment enum; narrow README
   refresh), the 8 acceptance rows, the command matrix, the backlog, the review checklist and **§Time**.
3. `docs/reports/phase-08/phase-regression-report.md` — QA's independent full Phase 01–08 regression
   (one guard re-pin pass, one fresh clone outside the repo, **0 product defects**, `D-08-R-01` note).
4. `docs/reports/phase-08/plan.md` and `state.md` — the contracted scope and the phase record.
5. `docs/reports/backlog.md` and `docs/reports/decisions.md` (**DR-95 … DR-106**) — the open
   non-blocking items and every PM decision taken during the phase.
6. Feature detail as needed: `docs/reports/phase-08/features/F01…F04` cards, dev reports, QA test
   reports and gates.

### 2. Answer `OA-11` (no manual browser check applies)

Phase 08 ships no UI (pure TypeScript packages only), so there is **nothing new to open in a browser** —
no 375 px, offline or manual check is due (`OA-01`/`OA-02`/`OA-03` remain **pending — not yet reported
by the owner**, optional; `OA-04` stays open for Phase 12). The owner item is **`OA-11`**: accept or
override **DR-95 … DR-106** — **recommended default: accept as recorded** — paying particular attention
to three recorded defaults: the **`ENGINE_CONFIG` threshold/pattern gap** (`B-08-06` / `B-08-09`: R01–R22
thresholds live once in frozen module-local objects and `LOWER_BODY_EXERCISE_PATTERN` in
`rules/strength-helpers.ts`, not in `ENGINE_CONFIG`; **owner a later F01/PM config pass**), the
**`repeat_week` pace/intensity exemption** (DR-100 A, closed at F04) and the **REQ-F04-3 draft
pass-through** (DR-105: rule `AdjustmentDraft`s returned unchanged; `validateAdjustment` /
`applyAdjustment` remain the caller's step). Also acknowledge the three open non-blocking items, the
**README stale note `B-08-14`**, the `D-08-R-01` note and the time record.

Optional local verification (all local; **never** run `deploy:api`/`deploy:web`):
`pnpm install && pnpm lint && pnpm typecheck && pnpm test` (expect **143 files / 2769 tests**),
`pnpm vitest run --config tests/phase-08/vitest.config.ts` (isolated, **35 files / 164 tests**), and
`pnpm build` (precache 8 / 973.70 KiB).

### 3. Record the decision in `docs/reports/owner-feedback.md`

- **Approve:** write `docs/reports/phase-08/OWNER_APPROVED.md` (template in
  `docs/workflow/TEMPLATES.md`: date, `Decision: APPROVED`, owner notes, `Authorized next phase: 09`).
  The orchestrator then merges `phase-08-engine` into `integration` (**no milestone tag**) and
  `/phase 9` becomes allowed.
- **Reject / request changes:** write the notes in `docs/reports/owner-feedback.md`. The phase stays on
  the branch; PM opens a rework loop from your feedback.

### Notes for the owner

- **Every Phase 8 number is measured, not tuned.** At the regression: install / lint / format / e2e 0,
  `pnpm typecheck` **8** `Done`, `pnpm test` **143 files / 2769 tests in all four `NODE_ENV` values**,
  build 0 (precache 8 / **973.70 KiB**), **1321 `node --test` assertions with zero `not ok`**, isolated
  runners 2372 / 742 / 1100 / 553 / 142 / 184 / **164**; the fresh clone outside the repo was clean
  before the first command and reproduced the whole matrix.
- **One price of the phase:** F02 was sent back once (rework loop 1) for two real production defects in
  `rule-helpers.ts` (slot-first classification and the R10 follow-up link); both were fixed inside the
  allowed files and the 5 red QA tests flipped PASS unedited. F01/F03/F04 needed no rework.
- **One note, not a defect (`D-08-R-01`):** the pre-existing phase-02 `f10-merge-property` 10,000-case
  test can exceed Vitest's default 5000 ms budget on a loaded host (2 of 6 isolated attempts); the same
  test finishes in **980 ms** alone and the suite is 47 / 2372 green when the host is quiet. No test,
  config or assertion was changed.
- **No AI, no UI, no network, no new dependency**: `packages/coach-engine` links exactly `@coach/shared`
  + `@coach/fitness`; `apps/**`, `db/`, `templates/`, `scripts/` and the root manifest/config are
  unchanged (measured 0).
- **`README.md` is now stale (`B-08-14`, non-blocking):** it still says "no UI flow, local database,
  activity import, rule engine evaluation … ships yet" and "no rules or `evaluate` yet" — a later README
  refresh card owns it.
- **Time**: the 11 h combined Phase 08 + Phase 10 cap was **not exceeded** — measured wall span
  `2026-12-23 12:29:59` → `16:52:35` (+07:00) = **4 h 22 min 36 s**, same day, no overnight gap; logged
  rows 3 h 53 min 31 s. Active time is **not certifiable** (PM rows 27 min 36 s from ISO stamps;
  dev/QA rows wall spans only; 3 rows still carry `~`; the QA phase-end tail has no row). Recorded
  honestly.

## Phase 07 owner review

Phase 07 is **complete and awaiting owner approval** (`docs/reports/phase-07/state.md` status
`awaiting_owner`, `DR-94`; branch `phase-07-reviews` at **`aa7a82e`** — `phase-07: cross-phase guard re-pins
[gate]`, features at `c8beae6` F01 · `c88d96f` F02 · `2ed6803` F03 · `d3cc381` F04 = **121 files,
`+31 057/−23`**, plus the gate commit: 5 `tests/**` files, `+30/−6`, and the regression report). Workflow
stops here (`docs/workflow/WORKFLOW.md` §3-4). Nothing is merged into `integration` or `main`, no tag
exists (`m1-ready` is only eligible after the Phase 11 owner approval), no deploy or secret command was
run, and **no `docs/reports/phase-07/OWNER_APPROVED.md` exists — PM never creates it.**

### 1. Read (in this order)

1. `docs/reports/phase-07/phase-gate.md` — the gate: **4/4 feature gates ACCEPT at rework loop 0**,
   regression **PASS WITH NOTES** (**0 product defects**, 1 minor QA-owned guard-debt defect closed in the
   pass), owner gate **REQUIRED**, milestone tag **not yet**, and the time record.
2. `docs/reports/phase-07/phase-report.md` — what was delivered (`apps/web/src/reviews/**`: the run review
   flow, the strength session/review flow, the next-morning follow-up, the progress chart, the pending
   cards; `routes/HomePage.tsx` + `routes/ReviewsPage.tsx`), the 16 acceptance rows, the command matrix,
   the backlog, the review checklist and **§Time**.
3. `docs/reports/phase-07/phase-regression-report.md` — QA's independent full Phase 01–07 regression (one
   guard re-pin pass, one fresh clone outside the repo, **0 product defects**, `D-07-R-01`).
4. `docs/reports/phase-07/plan.md` and `state.md` — the contracted scope and the phase record.
5. `docs/reports/backlog.md` and `docs/reports/decisions.md` (**DR-83 … DR-94**) — the open non-blocking
   items and every PM decision taken during the phase.
6. Feature detail as needed: `docs/reports/phase-07/features/F01…F04` cards, dev reports, QA test reports
   and gates.

### 2. Answer `OA-10` (a short local look is worth doing)

This is the first phase with the review surfaces the owner asked for, so a short local session is useful
(optional, non-blocking): `pnpm install`, `pnpm dev`, open **`/reviews`** — complete a run review in the
quick layer (felt strength + RPE, Save) and confirm it takes about five taps; then log a strength session
from template A/B/C (confirm a set, answer the effort block, save the after-session review) and check the
Home card + badge and the late label. Mobile: devtools device toolbar at **375 px**. Offline: `pnpm build`,
`pnpm --filter @coach/web preview`, load once, go Offline, reload — the shell must render (`OA-01`/`OA-02`/
`OA-03` remain **pending — not yet reported by the owner**, optional; `OA-04` stays open for Phase 12).
**Nothing here touches the network, an account or a deployment.**

The owner item is **`OA-10`**: accept or override **DR-83 … DR-94** — **recommended default: accept as
recorded** — paying particular attention to three recorded defaults the owner should consciously accept:
the **noon anchor** for a session's review window (`DR-87` / `B-07-01`), **jsdom instead of Playwright**
as the verification for §7B/§7C (`DR-85` / `B-07-02`), and **`B-07-07` parked to Phase 9** (`DR-93` A).
Also acknowledge the six open non-blocking items and the time record.

### 3. Record the decision in `docs/reports/owner-feedback.md`

- **Approve:** write `docs/reports/phase-07/OWNER_APPROVED.md` (template in
  `docs/workflow/TEMPLATES.md`: date, `Decision: APPROVED`, owner notes, `Authorized next phase: 08`).
  The orchestrator then merges `phase-07-reviews` into `integration` (**no milestone tag**) and
  `/phase 8` becomes allowed.
- **Reject / request changes:** write the notes in `docs/reports/owner-feedback.md`. The phase stays on
  the branch; PM opens a rework loop from your feedback.

### Notes for the owner

- **Every Phase 7 number is measured, not tuned.** At the regression: install 0, lint 0, format 0,
  `pnpm typecheck` **8** `Done`, `pnpm test` **112 files / 2607 tests in all four `NODE_ENV` values**,
  build 0 (worker **362.21 kB**, CSS **9.14 kB**, main **624.70 kB** │ gzip 194.20 — Vite's >500 kB
  advisory — precache 8 / **973.39 KiB**), **1258 `node --test` assertions with zero `not ok`**,
  phase runners 2372 / 742 / 1100 / 553 / 142 / **184**; the fresh clone was clean before the first
  command and reproduced identical build hashes.
- **One thing was red and is now fixed**: at the committed F04 HEAD alone the guard layer failed in 5
  files / 8 subtests. Every red was a **stale QA-owned test pin** caused by Phase 07's own additions, not
  a product defect (`D-07-R-01`); the one permitted re-pin pass fixed all of them additively and is
  committed at `aa7a82e`, so the branch HEAD is green.
- **No rework loop was consumed in this phase** (the budget is unspent) and **no acceptance criterion,
  threshold, tolerance or test was weakened anywhere**.
- The bundle main chunk grew to **624.70 kB** (F02–F04 screens); it is under the size review carried by
  `B-01-10`, and no test pins a byte count.
- **Time**: the 4 h active target is **not certifiable** — measured wall span 18 h 23 min 47 s (with an
  unattended overnight gap), logged span 17 h 37 min 14 s, no active minutes on any row. Recorded
  honestly, process item `B-07-16` for Phase 08.

## Phase 06 owner review

Phase 06 is **complete and awaiting owner approval** (`docs/reports/phase-06/state.md` status
`awaiting_owner`; branch `phase-06-activity-import` at **`baecac0`**, features at `91ad39b`; commits
`f9db360` F01 · `d34a271` F02 · `2d829d1` F03 · `91ad39b` F04 = **125 files, `+26 895/−29`**, plus the QA
re-pin commit, 12 `tests/**` files, `+348/−48`). Workflow stops here (`docs/workflow/WORKFLOW.md` §3-4).
Nothing is merged into `integration` or `main`, no tag exists (`m1-ready` is only eligible after the
Phase 11 owner approval), no deploy or secret command was run, and **no
`docs/reports/phase-06/OWNER_APPROVED.md` exists — PM never creates it.**

### 1. Read (in this order)

1. `docs/reports/phase-06/phase-gate.md` — the gate: **4/4 feature gates ACCEPT** (F01, F03, F04 at
   rework loop 0; **F02 at rework loop 1**, round 2, spent and closed), regression **PASS WITH NOTES**
   (**0 product defects**, 4 minor all QA test assets), owner gate **REQUIRED**, milestone tag
   **not yet**, and the time record.
2. `docs/reports/phase-06/phase-report.md` — what was delivered (manual entry; FIT/GPX/TCX parsers in a
   Web Worker with an editable preview and save; SHA-256 + similarity duplicate refusal; same-local-date
   matching with the 70 %/30 % thresholds; `missed` on open, derived not persisted; backfill), the 14
   acceptance criteria, the command matrix, the backlog, the review checklist and **§Time**.
3. `docs/reports/phase-06/phase-regression-report.md` — QA's independent full regression (one guard
   re-pin pass, one fresh clone outside the repo, **0 product defects**, the `D-06-R-01…04` notes).
4. `docs/reports/phase-06/plan.md` and `state.md` — the contracted scope and the phase record.
5. `docs/reports/backlog.md` and `docs/reports/decisions.md` (**DR-74 … DR-82**) — the open non-blocking
   items and every PM decision taken during the phase.
6. Feature detail as needed: `docs/reports/phase-06/features/F01…F04` cards, dev reports, QA test
   reports and gates (F02 carries the round-1 SEND BACK and the rework instruction).

### 2. Answer `OA-09` (one manual browser check is worth doing)

Phase 6 is the first phase with a real interactive surface, so unlike Phases 2-5 a short local look is
useful (optional, non-blocking): `pnpm install`, `pnpm dev`, open `/plan` at **375 px** — upload a
`.gpx`/`.tcx`/`.fit`, edit the preview, save, re-upload the same file (expect
`Already imported for …` with no second activity), then use `Enter a run manually` and confirm a past
planned run flips to `done`. Offline: `pnpm build` then `pnpm --filter @coach/web preview`, load once,
switch devtools to Offline, reload — the shell must render (`OA-01`/`OA-02`/`OA-03` remain **pending —
not yet reported by the owner**, optional; `OA-04` stays open for Phase 12). The one owner item is
**`OA-09`**: accept or override **DR-74 … DR-82** — **recommended default: accept as recorded** — and
acknowledge the six open non-blocking items and the time record.

### 3. Record the decision in `docs/reports/owner-feedback.md`

- **Approve:** write `docs/reports/phase-06/OWNER_APPROVED.md` (template in
  `docs/workflow/TEMPLATES.md`: date, `Decision: APPROVED`, owner notes, `Authorized next phase: 07`).
  The orchestrator then merges `phase-06-activity-import` into `integration` (**no milestone tag**) and
  `/phase 7` becomes allowed.
- **Reject / request changes:** write the notes in `docs/reports/owner-feedback.md`. The phase stays on
  the branch; PM opens a rework loop from your feedback.

### Notes for the owner

- **Every Phase 6 number is measured, not tuned.** At the regression: install 0, lint 0, format 0,
  `pnpm typecheck` **8** `Done`, `pnpm test` **90 files / 2352 tests** in all four `NODE_ENV` values,
  build 0 (worker **362.21 kB**, CSS **8.41 kB**, main **551.86 kB** │ gzip 174.29, precache
  8 / **901.53 KiB**), **1196 `node --test` assertions with zero `not ok`** (`tests/f01…f07` **515** +
  `tests/phase-02…06` **681**), runners `2372 / 742 / 1100 / 553 / 142`.
- **The one rework was the right call.** F02 round 1 shipped a parser that read **truncated/malformed
  XML as a complete activity** (`distanceM 56`, `distanceM 1100`) and dropped TCX `ns3:hr` — a FAIL with
  2 major. The rework landed exactly its allowed files (well-formedness via `XMLValidator`, DOCTYPE
  refused before the root sniff, `Extensions` HR/cadence) and the four QA reds flipped **PASS unedited**;
  an 810-cut sweep now shows **zero silent imports**.
- **No acceptance criterion, tolerance, threshold, guardrail or test was weakened** anywhere in the
  phase; nothing was retried until green and no timeout was raised. `selectPlan` (which plan wins when
  several exist) was ratified as a card clarification, not a silent behaviour change.
- **The 4 minor regression findings are all QA test assets, not product code:** three were fixed inside
  the verify pass (`D-06-R-01` 9 un-enumerated stale pins + 1 more found, `D-06-R-02` the AC-F01-10
  detector, `D-06-R-03` the Phase 04 knock-on of `B-06-03`), and the fourth (`D-06-R-04`) is a
  pre-existing 5 s-timeout load flake in the Phase 04 runner → `B-06-16`.
- **`B-06-15` is closed** — the QA re-pin diff is committed, which was the only thing blocking the gate;
  the working tree, the pristine clone and the clone + re-pin are all reported so the delta is isolated.
- The Phase 06 QA layers are `tests/phase-06/**` (27 Vitest files / 142 tests + 3 guard files) and
  `tests/fixtures/phase-06/**` (synthetic, deterministic). They are intentionally **not** wired into the
  root `pnpm test`; run them with `pnpm vitest run --config tests/phase-06/vitest.config.ts` (isolated)
  and `node --test tests/phase-06/f*/*.test.mjs`. Keep the phase-02/phase-04 runners isolated and the
  build-bearing earlier suites sequential.
- Expected non-fatal pnpm notices remain: `Ignored build scripts: esbuild, workerd` (`B-01-03`), and
  `pnpm test:e2e` is still the honest Phase 1 placeholder (Phase 9 arrival).
- **Non-blocking backlog carried to later cards:** `B-06-05` (FIT cadence — library drops
  `avg_running_cadence`), `B-06-07` (1-4-byte / partial-root truncations classify `unsupported-format`),
  `B-06-10` (≤ 5 m preview display round-trip), **`B-06-11` (Phase 9** e2e + note-render pin),
  `B-06-14` (cap 40/40, no seeded sweep), `B-06-16` (Phase 04 runner timeout headroom), plus the carried
  Phase 01-05 items.
- **Time:** the 4 h active target is **not certifiable** — the log shows a measured span
  `2026-12-22 10:53:39` → `13:47:43` (**2 h 54 min 04 s**) and the phase-end tail (re-pin, regression,
  clone, closeout) is uninstrumented; active minutes were recorded for only 2 of 7 checkpoints. No check
  or test was skipped because of it; the process fix (log active minutes per checkpoint, no overlapping
  rows) carries into Phase 07.

## Phase 05 owner review

Phase 05 is **complete and awaiting owner approval** (`docs/reports/phase-05/state.md` status
`awaiting_owner`; branch `phase-05-local-database` at **`a959b4c`**; three commits `3f1a117` F01 ·
`cdef174` F02 · `a959b4c` F03, range **92 files, `+19 300/−148`**). Workflow stops here
(`docs/workflow/WORKFLOW.md` §3-4). Nothing is merged into `integration` or `main`, no tag exists
(`m1-ready` is only eligible after the Phase 11 owner approval), no deploy or secret command was run,
and **no `docs/reports/phase-05/OWNER_APPROVED.md` exists — PM never creates it.**

### 1. Read (in this order)

1. `docs/reports/phase-05/phase-gate.md` — the gate: **3/3 feature gates ACCEPT** (F01, F02, F03, each
   at rework loop 0), regression **PASS WITH NOTES** (fresh clone at `a959b4c`, **0 product defects**,
   2 minor QA-owned runner flakes), owner gate **REQUIRED**, milestone tag **not yet**, and the
   **time overrun** recorded.
2. `docs/reports/phase-05/phase-report.md` — what was delivered (`packages/storage`: Dexie schema +
   `LocalAdapter` over fourteen collections, five review tables + v1→v2 migration registry,
   `requestPersistentStorage` + the one Settings banner, and FileExport with `sha256:` checksum,
   validated import, dry-run counters and all-or-nothing rejection), per-feature evidence, the command
   matrix, the backlog, the owner checklist and the **§Time overrun** record.
3. `docs/reports/phase-05/phase-regression-report.md` — QA's independent full regression (fresh clone
   outside the repo, **0 product defects**, **15** spec-derived probe assertions ×3 runs).
4. `docs/reports/phase-05/plan.md` and `state.md` — the contracted scope and the phase record.
5. `docs/reports/backlog.md` and `docs/reports/decisions.md` (**DR-65 … DR-73**) — the open non-blocking
   items and every PM decision taken during the phase.
6. Feature detail as needed: `docs/reports/phase-05/features/F01…F03` cards, dev reports, QA test
   reports and gate reports.

### 2. Answer `OA-08` (no manual browser check applies)

Phase 5 delivers a data layer plus **one** Settings banner — no route, nav entry, page or flow — so
there is **no** new 375 px / offline / manual browser check to run: the banner is jsdom-invisible
without `navigator.storage` (so `tests/f03` 76/76 and `tests/f06` 56/56 stay green) and the offline
posture is pinned by the source scans (**no** `fetch`/`XMLHttpRequest`/`WebSocket`/`console` in
`packages/storage/src`; **no network in any suite**). `OA-01`/`OA-02`/`OA-03` remain **pending — not yet
reported by the owner** (optional, non-blocking); `OA-04` stays open for Phase 12; the other rows are
as recorded in the table above. The one item is **`OA-08`**: confirm the recorded Phase 05 defaults
(**DR-65**, **DR-66**, **DR-67**, **DR-68** incl. **`E-05-01`**, **DR-69**, **DR-70/71/72/73**) as-is or
record an override — **recommended default: accept as recorded** — and acknowledge `B-05-05` (Phase 09)
and the **time overrun**. Optional local verification (all local; never run `deploy:api` or
`deploy:web`): `pnpm install && pnpm lint && pnpm typecheck && pnpm test`, and
`pnpm vitest run --project packages/storage` to see the adapter/export suite.

### 3. Record the decision in `docs/reports/owner-feedback.md`

- **Approve:** write `docs/reports/phase-05/OWNER_APPROVED.md` (template in
  `docs/workflow/TEMPLATES.md`: date, `Decision: APPROVED`, owner notes, `Authorized next phase: 06`).
  The orchestrator then merges `phase-05-local-database` into `integration` (**no milestone tag**) and
  `/phase 6` becomes allowed.
- **Reject / request changes:** write the notes in `docs/reports/owner-feedback.md`. The phase stays on
  the branch; PM opens a rework loop from your feedback.

### Notes for the owner

- **Every Phase 5 number is measured on a clean clone, not tuned.** At `a959b4c`: install 0, lint 0,
  format 0, `pnpm typecheck` **8** `Done`, `pnpm test` **69 files / 2094 tests** in all four
  `NODE_ENV` values, build = the `DR-71` baseline **unchanged** (348.71 kB │ gzip 108.40 kB, precache
  7 / 348.36 KiB), `test:e2e` 0, `wrangler deploy --dry-run` 0, Phase 01 suites **515/515** sequential
  (`tests/f04` **whole 122/122**), phase-02 node **269/269** + isolated vitest **47 / 2372**, phase-03
  **207** + **44 / 742**, phase-04 isolated **48 / 1100**, phase-05 **29 / 553** ×3 + `node --test`
  **148 / 148** ×2, `packages/storage` **8 / 169**, and **15 independent probe assertions ×3**.
- **The headline behaviours:** fourteen collections after F02 (nine Phase-2 names frozen in place + the
  five review tables); a **genuine raw-Dexie v1 database** with rows in all nine stores reopened to v2
  with every row preserved and the five new tables empty; the `sha256:` checksum re-derived
  **independently** with `node:crypto` over canonical JSON; a corrupt/mismatched/schemaVersion-3 file
  rejected with the export **byte-identical** afterwards; a 7 000-record volume boundary; and export →
  empty → import giving the same checksum over all fourteen collections.
- **No rework loop was needed** (3/3 features at loop 0/3) and **no acceptance criterion, tolerance,
  threshold, guardrail or test was weakened** anywhere in the phase. Three minors were backlogged:
  `B-05-01` (dev-owned vacuous `@ts-expect-error`) **closed at F03** with an independent bite proof,
  `B-05-05` (**Phase 09** owner, dev-StrictMode double `persist()`), `B-05-06` (QA-owned aggregate
  flake, **not reproduced** at this regression).
- **The two regression reds are QA-owned harness flakes, not product defects** (`D-05-R-01` →
  `B-05-08` phase-02 runner 5 s default timeout, slowest test 3 444 ms; `D-05-R-02` → `B-05-09`
  phase-04 runner load flake, both arms green standalone). Nothing was retried until green, no timeout
  was bumped and no assertion changed — the fix belongs to a later QA-infra card.
- **`B-05-07` is CLOSED** — the F03 commit landed and the single phase-end fresh clone discharged every
  commit/clone item in one pass.
- The Phase 05 QA layers are `tests/phase-05/**` (29 Vitest files / 553 tests + 5 `node --test` scan
  files / 148 tests). They are intentionally **not** wired into the root `pnpm test`; run them with
  `npx vitest run --config tests/phase-05/vitest.config.ts` (**isolated**) and
  `node --test tests/phase-05/f*/*.test.mjs`. Keep the phase-02/phase-04 runners isolated and the
  build-bearing earlier suites sequential.
- Expected non-fatal pnpm notices remain: `Ignored build scripts: esbuild, workerd` (`B-01-03`), and
  `pnpm test:e2e` is still the honest Phase 1 placeholder (Phase 9 arrival).
- **Non-blocking backlog carried to later cards:** `B-05-03` (Phase-02 runner timeout), `B-05-04`
  (Dexie `backendDB()` seam — watch item only), `B-05-05` (**Phase 09**), `B-05-06` (QA harness),
  `B-05-08`, `B-05-09` (QA harness), plus the carried Phase 01-04 items (`B-02-18` — the `mergeRecords`
  instant-grammar leniency got **no separate ruling** in Phase 5 and stays with the **Phase 13** Drive-sync
  card, `B-02-12` → Phase 8, `B-03-06`, `B-04-09` → Phase 8 R01, `B-04-11`, `B-04-19`, `B-04-20`, …).
- **Time:** the 4 h active target was **exceeded** — 15 h 07 min measured span (`19:15:45` →
  `10:22:49` next day) with per-checkpoint active minutes missing from `time-log.md`. No check or test
  was skipped because of it; the process fix is to log active minutes per checkpoint in Phase 06.

## Phase 04 owner review

Phase 04 is **complete and awaiting owner approval** (`docs/reports/phase-04/state.md` status
`awaiting_owner`; branch `phase-04-planner` at **`e0862d4`**). Workflow stops here
(`docs/workflow/WORKFLOW.md` §3-4). Nothing is merged into `integration` or `main`, no tag exists
(`m1-ready` is only eligible after the Phase 11 owner approval), no deploy or secret command was run,
and **no `docs/reports/phase-04/OWNER_APPROVED.md` exists — PM never creates it.**

### 1. Read (in this order)

1. `docs/reports/phase-04/phase-gate.md` — the gate: **7/7 feature gates ACCEPT** (F03 and F04 at
   rework loop 1, both closed), regression **PASS** (clean clone at `e0862d4`, 0 defects), owner gate
   **REQUIRED**, milestone tag **not yet**.
2. `docs/reports/phase-04/phase-report.md` — what was delivered (`packages/planner`: `PLANNER_LIMITS`,
   `parsePaceToken`, `parseExpression`/`evaluateExpression`, `parseTemplate` (JSON + CSV),
   `generatePlan` + four warnings, `diffPlans`, `rebaselinePlan`; `templates/marathon-2day-v1.{json,csv}`
   + the owner snapshot; the `README.md` refresh), per-feature evidence, the command matrix, the open
   non-blocking backlog and the review checklist.
3. `docs/reports/phase-04/phase-regression-report.md` — QA's independent full regression (clean clone,
   **0 defects**, plus **43** spec-derived probe assertions ×3 runs across four `NODE_ENV` values and
   six timezones).
4. `docs/reports/phase-04/plan.md` and `state.md` — the contracted scope and the phase record.
5. `docs/reports/backlog.md` and `docs/reports/decisions.md` (**DR-49 … DR-64**) — the open
   non-blocking minors and every PM decision taken during the phase (DR-56/DR-57 = the F03 SEND BACK
   and rework; DR-58/DR-59 = the F04 SEND BACK and rework; DR-64 = this phase gate).
6. Feature detail as needed: `docs/reports/phase-04/features/F01…F07` cards, dev reports, QA test
   reports and gate reports (the F03 and F04 gate files carry their round-1 **SEND BACK** and the
   rework instructions in §History).

### 2. Answer `OA-07` (no manual browser check applies)

Phase 4 is pure library code plus data files — no UI, no storage, no network, no secrets, no training
data leaving the device — so there is **no** new browser, 375 px or offline check to run (`OA-01`/
`OA-02`/`OA-03` are **pending — not yet reported by the owner**, corrected at the Phase 04 F01 gate,
DR-52 B; they were due at the Phase 01 review and remain optional and non-blocking; `OA-04` stays open
for Phase 12; `OA-05` was discharged with the Phase 02 approval; `OA-06` was discharged with the Phase
03 approval). The one item is **`OA-07`**: confirm the recorded Phase 04 defaults (DR-49, DR-50, DR-51
and the F01-F07 gate rulings DR-52 … DR-63, incl. `B-03-01` closed) as-is or record an override —
recommended default **accept as recorded**. Optional local verification:
`pnpm install && pnpm lint && pnpm typecheck && pnpm test`, and `pnpm vitest run packages/planner` to
see the engine's colocated suite (all local; never run `deploy:api` or `deploy:web`).

### 3. Record the decision in `docs/reports/owner-feedback.md`

- **Approve:** write `docs/reports/phase-04/OWNER_APPROVED.md` (template in
  `docs/workflow/TEMPLATES.md`: date, `Decision: APPROVED`, owner notes, `Authorized next phase: 05`).
  The orchestrator then merges `phase-04-planner` into `integration` (**no milestone tag**) and
  `/phase 5` becomes allowed.
- **Reject / request changes:** write the notes in `docs/reports/owner-feedback.md`. The phase stays on
  the branch; PM opens a rework loop from your feedback.

### Notes for the owner

- **Every Phase 4 acceptance number is measured, not tuned.** The Phase 3 acceptance line is met on a
  clean clone at `e0862d4`: the owner plan is **30 weeks** (`2026-11-23` → `2027-06-14`, race Sunday
  `2027-06-20`), Saturday quality + Sunday long in **30/30** weeks, recovery weeks **4/8/12/16/20/24** at
  ≈ ×0.7 of the week they recover, taper weeks **28–30** with long runs **14 / 10 / 6** km and
  `plannedKm` **18 / 14 / 10**, no unexplained > +10 % week, every target an integer in `[1, 3600]`
  s/km, the half test in week **17** (21 097 m), the owner `{plan, warnings}` **byte-identical** to the
  committed 75 222 B snapshot, malicious templates rejected (unknown fields, > 256 KB, control
  characters, `eval`-like strings, `__proto__`), and `rebaselinePlan` leaving the **10** past weeks
  byte-identical and out of `changedWeeks` while re-pricing the 20 future weeks.
- **Two rework loops were used** (F03 and F04, one each of max 3, both closed at round 2): F03 — the CSV
  `distance_km` cell had to be validated unconditionally; F04 — the recovery week had to track the
  previous non-recovery week's delivered volume, and a template-declared fixed test distance had to be
  bounded instead of bypassing the +10 % rule. **No acceptance criterion, tolerance or threshold was
  ever weakened**; both card amendments were **additive** (new AC-F03-12, AC-F04-13/AC-F04-14,
  AC-F05-9).
- **`N-R-03` is the one item worth a deliberate read:** `rebaselinePlan` re-prices future weeks from
  `trainingPaces(newVdot)` with **no reconstructed goal blend** (DR-50 A9). Consequence: rebaselining
  to a *faster* VDOT makes the late-plan **easy** paces numerically *slower* where the original plan
  had blended toward the goal (measured taper-week `easy_slow` 475 → **498** s/km at `newVdot 32`),
  while the VDOT-token paces of the same weeks get faster relative to week 1. That is the recorded
  contract, not a QA-invented requirement, and not a defect — but if you want rebaseline to preserve
  the blend, say so and PM will scope a card + record (it would re-baseline the F06 tests, i.e. a
  rework, not a doc change).
- The two load-sensitive QA-owned F01 arms (`B-04-19` / `D-04-F06-1` and `B-04-08` / `D-04-F03-2`)
  **did not reproduce** in the phase regression (isolated runner **1100/1100 ×3**), so **nothing was
  changed** in either — no timeout bump, no serialization, no `skip`, no retry; both stay open
  non-blocking with a later QA-infra card.
- The Phase 04 QA layers are `tests/phase-04/**` (48 Vitest files / 1100 tests). They are intentionally
  **not** wired into the root `pnpm test` (DR-51 / DR-21); run them with
  `pnpm vitest run --config tests/phase-04/vitest.config.ts` (**isolated** — DR-57 D / DR-62) and
  `node --test tests/phase-0{2,3}/f*/*.test.mjs`; run the build-bearing Phase 01 suites
  (`tests/f03…f07`) **sequentially** (`--test-concurrency=1`, DR-42 C / `B-03-05`).
- Expected non-fatal pnpm notices remain: `Ignored build scripts: esbuild, workerd` (`B-01-03`).
  `pnpm test:e2e` is still the honest Phase 1 placeholder (DR-13 C).
- **Non-blocking backlog carried to later cards:** `B-04-05`, `B-04-06`, `B-04-08`, `B-04-09` (**Phase 8
  R01**), `B-04-11` (**owner at this review** or a later planner card), `B-04-12`, `B-04-13` (Phase 8
  race-week handling), `B-04-14` (Phase 9 plan display), `B-04-15` (**owner at this review** or a
  template-data card), `B-04-16` (Phase 8), `B-04-19`, `B-04-20` (Phase 9 diff display), plus the
  carried Phase 01/02/03 items (`B-03-03` → Phase 9, `B-03-05` procedure, `B-03-06`, `B-02-12` →
  Phase 8, `B-02-18` → Phase 5/13, …). `B-02-08`'s **Phase 8 half** (`Adjustment.params` string
  values) is still open with the Phase 8 rule-engine / diff-undo UI card.
- **`B-04-01`, `B-04-02`, `B-04-03`, `B-04-04`, `B-04-07`, `B-04-10`, `B-04-17`, `B-04-18` and
  `B-04-21` are CLOSED** — the single clean clone at `e0862d4` discharged all nine commit + fresh-clone
  re-checks together, and **`B-03-01`** closed at the F07 gate.



Phase 03 is **complete and awaiting owner approval** (`docs/reports/phase-03/state.md` status
`awaiting_owner`; branch `phase-03-fitness-model` at **`bfc0c0d`**). Workflow stops here
(`docs/workflow/WORKFLOW.md` §3-4). Nothing is merged into `integration` or `main`, no tag exists
(`m1-ready` is only eligible after Phase 11 owner approval), no deploy or secret command was run, and
**no `docs/reports/phase-03/OWNER_APPROVED.md` exists — PM never creates it.**

### 1. Read (in this order)

1. `docs/reports/phase-03/phase-gate.md` — the gate: **6/6 feature gates ACCEPT** (F06 at rework
   loop 1), regression **PASS** (fresh clone at `bfc0c0d`, 0 defects), owner gate **REQUIRED**,
   milestone tag **not yet**.
2. `docs/reports/phase-03/phase-report.md` — what was delivered (`packages/fitness`:
   `FITNESS_CONFIG`, `vdotFromResult`, `equivalentTime`, `trainingPaces`, `selectBaselineVdot` +
   `smoothVdot`, `feasibility`, `volumeReadiness`), per-feature evidence, the command matrix, the
   open non-blocking backlog and the review checklist.
3. `docs/reports/phase-03/phase-regression-report.md` — QA's independent full regression (clean
   clone, **0 defects**, plus **95** spec-derived probe assertions across four timezones and four
   `NODE_ENV` values).
4. `docs/reports/phase-03/plan.md` and `state.md` — the contracted scope and the phase record.
5. `docs/reports/backlog.md` and `docs/reports/decisions.md` (**DR-37 … DR-48**) — the open
   non-blocking minors and every PM decision taken during the phase (DR-46 = the F06 SEND BACK and
   rework instruction R-01; DR-47 = the round-2 ACCEPT; DR-48 = this phase gate).
6. Feature detail as needed: `docs/reports/phase-03/features/F01…F06` cards, dev reports, QA test
   reports and gate reports (the F06 gate file carries the round-1 **SEND BACK** and rework
   instruction R-01 in its §History).

### 2. Answer `OA-06` (no manual browser check applies)

Phase 3 is pure arithmetic — no UI, no storage, no network, no secrets, no training data leaving the
device — so there is **no** new browser, 375 px or offline check to run (`OA-01`/`OA-02`/`OA-03` are
**pending — not yet reported by the owner**, corrected at the Phase 04 F01 gate, DR-52 B; they were
due at the Phase 01 review and remain optional; `OA-04` stays open for Phase 12; `OA-05` was
discharged with the Phase 02 approval; `OA-06` was discharged with the Phase 03 approval,
"Recorded defaults accepted as documented"). The one item is **`OA-06`**: confirm the recorded
Phase 03 defaults (DR-38 items
1-5, DR-37, DR-41 C/D, DR-46/DR-47, `B-03-01`) as-is or record an override. Optional local
verification: `pnpm install && pnpm lint && pnpm typecheck && pnpm test`, and
`pnpm vitest run packages/fitness/src` to see the model's colocated suite (all local; never run
`deploy:api` or `deploy:web`).

### 3. Record the decision in `docs/reports/owner-feedback.md`

- **Approve:** write `docs/reports/phase-03/OWNER_APPROVED.md` (template in
  `docs/workflow/TEMPLATES.md`: date, `Decision: APPROVED`, owner notes, `Authorized next phase:
  04`). The orchestrator then merges `phase-03-fitness-model` into `integration` (**no milestone
  tag**) and `/phase 4` becomes allowed.
- **Reject / request changes:** write the notes in `docs/reports/owner-feedback.md`. The phase stays
  on the branch; PM opens a rework loop from your feedback.

### Notes for the owner

- Every Phase 3 acceptance number is measured, not tuned: Appendix C rows 1 & 4 → 29.7248 (Δ 0.0048)
  and 37.9043 (Δ 0.0043) against ±0.05; equivalent times Δ 0 s against ±1 s; `trainingPaces(29.7)` =
  526 / 443 / 415 / 387 / 356 / 337 (worst deviation **+1 s/km** against ±2 s/km — the mandated
  half-up integer rounding, `trainingPaces(37.9)` exact); the B-goal marathon column 4:30:23 …
  3:55:49 Δ 0 s; the owner example returns **`ambitious`** at `neededRate` 0.27265.
- **One rework loop was used** (F06, rework loop 1 of max 3): round 1 was SEND BACK because three
  guard-valid input classes returned `Infinity` week counts, breaching the criterion's own "no
  `Infinity`" invariant; rework 1 added fail-closed `RangeError` guards and QA round 2 closed the
  defect two-sided. **No acceptance criterion, tolerance or threshold was ever weakened** — the two
  documented autojudgments are DR-41 C/D (whole-second quantization at 1 km) and DR-38 (Appendix C
  2-dp composition), both recorded in `OA-06`.
- **F06 mutation evidence is a targeted 7-control set** (6 killed / 1 equivalent) — no overall F06
  mutation score is claimed (tool permission denial on the round-1 28-mutant harness). F01–F05 each
  have a complete mutation set. Recorded as an honest limitation (DR-47 C).
- **One PM documentation issue was found by QA and fixed at the gate (N-R-01):**
  `decisions.md` cited `DR-46` / `DR-47` without the sections; both were written from the F06 gate
  file and the state record, plus **DR-48** for this gate. No product, config or test effect.
- The Phase 03 QA layers are `tests/phase-03/**` (44 Vitest files / 742 tests + 18 `node --test` guard
  files / 207 tests). They are intentionally **not** wired into the root `pnpm test` (DR-21 / DR-39);
  run them with `pnpm vitest run --config tests/phase-03/vitest.config.ts` (**isolated** — DR-35 C)
  and `node --test tests/phase-03/f*/*.test.mjs`. Run the build-bearing Phase 01 suites
  (`tests/f03…f07`) **sequentially** (`--test-concurrency=1`, DR-42 C / `B-03-05`).
- Expected non-fatal pnpm notices remain: `Ignored build scripts: esbuild, workerd` (`B-01-03`) and
  the `@cloudflare/workers-utils` unmet vitest peer (`B-01-05`, DR-08). `pnpm test:e2e` is still the
  honest Phase 1 placeholder (DR-13 C).
- **Non-blocking backlog carried to later cards:** `B-03-01` (README still calls `packages/fitness` a
  placeholder → **Phase 4 card**, which must name the three pinned
  `tests/phase-02/f11-readme-phase2-refresh` assertions), `B-03-03` (48 h bracket endpoint → **Phase
  9** predicted-times screen), `B-03-05` (sequential build suites — procedure), `B-03-06` (a `Symbol`
  cast throws `TypeError` instead of `RangeError` — minor, unreachable through the typed signatures,
  fail-closed, closeable as "no code change"), `B-03-11` (**Phase 4 `generatePlan` card** — seed a
  brand-new runner's starting volume and keep the four constraint inputs non-degenerate; no clamp).
- `B-03-02`, `B-03-04`, `B-03-07`, `B-03-08`, `B-03-09` and `B-03-10` are **closed** — the single
  clean clone at `bfc0c0d` discharged all six commit + fresh-clone re-checks.

## Phase 02 owner review

Phase 02 is **complete and awaiting owner approval** (`docs/reports/phase-02/state.md` status
`awaiting_owner`; branch `phase-02-shared-schemas` at commit `1984cef`). Workflow stops here
(`docs/workflow/WORKFLOW.md` §3-4). Nothing is merged into `integration` or `main` and no tag
exists; `m1-ready` is only eligible after Phase 11 owner approval. **No
`docs/reports/phase-02/OWNER_APPROVED.md` exists — PM never creates it.**

### 1. Read (in this order)

1. `docs/reports/phase-02/phase-gate.md` — the gate: 11/11 feature gates ACCEPT (F08 at rework
   loop 1), regression **PASS** (fresh clone at `1984cef`), owner gate **REQUIRED**, milestone
   tag **not yet**.
2. `docs/reports/phase-02/phase-report.md` — what was delivered, per-feature evidence, the
   command matrix, the open non-blocking backlog and the review checklist.
3. `docs/reports/phase-02/phase-regression-report.md` — QA's independent full regression
   (clean clone, 0 defects, plus 213 spec-derived probe assertions across four timezones).
4. `docs/reports/phase-02/plan.md` and `state.md` — the contracted scope (DR-03 split) and the
   phase record.
5. `docs/reports/backlog.md` and `docs/reports/decisions.md` (**DR-14 … DR-36**) — the open
   non-blocking minors and every PM decision taken during the phase.
6. Feature detail as needed: `docs/reports/phase-02/features/F01…F11` cards, dev reports, QA
   test reports and gate reports (F08 includes the round-1 SEND BACK and the rework instruction).

### 2. Answer `OA-05` (no manual browser check applies)

Phase 02 is pure data code — no network, no UI, no Dexie, no secrets, no training data leaving the
device — so there is **no** new browser, 375 px or offline check to run (the Phase 01 checks
`OA-01`/`OA-02`/`OA-03` are **pending — not yet reported by the owner** (corrected at the Phase 04
F01 gate, DR-52 B; they were due at the Phase 01 review and remain optional); `OA-04` stays open
for Phase 12).
The one item is `OA-05`: confirm the four recorded contract defaults (DR-18, DR-20, DR-22,
DR-14) as-is or record an override. Optional local verification:
`pnpm install && pnpm lint && pnpm typecheck && pnpm test` (all local; never run `deploy:api` or
`deploy:web`).

### 3. Record the decision in `docs/reports/owner-feedback.md`

- **Approve:** write `docs/reports/phase-02/OWNER_APPROVED.md` (template in
  `docs/workflow/TEMPLATES.md`: date, `Decision: APPROVED`, owner notes, `Authorized next phase:
  03`). The orchestrator then merges `phase-02-shared-schemas` into `integration` (no milestone
  tag) and `/phase 3` becomes allowed.
- **Reject / request changes:** write the notes in `docs/reports/owner-feedback.md`. The phase
  stays on the branch; PM opens a rework loop from your feedback.

### Notes for the owner

- Two feature-era counts were superseded by PM-accepted, **stricter** guard adaptations:
  `tests/f01` 75 → **76** and `tests/f04` 120 → **121**. No test was removed, skipped or
  loosened anywhere in the phase (regression notes `N-R-01`/`N-R-02`, DR-36 D).
- The Phase 02 QA layers are `tests/phase-02/**` (47 Vitest files / 2371 tests + 15 `node --test`
  guard files / 264 tests). They are intentionally **not** wired into the root `pnpm test`
  (DR-21); run them with `pnpm vitest run --config tests/phase-02/vitest.config.ts` and
  `node --test tests/phase-02/f*/*.test.mjs` — and run the Vitest runner **isolated**
  (DR-35 C / `B-02-22`).
- Expected non-fatal pnpm notices remain: `Ignored build scripts: esbuild, workerd` (`B-01-03`)
  and the `@cloudflare/workers-utils` unmet vitest peer (`B-01-05`, DR-08).
- `pnpm test:e2e` is still the honest Phase 1 placeholder (exit 0, one notice line); real
  browser e2e arrives in Phase 9 (DR-13 C).
- Review scope by decision (**DR-03**): the Review 7A Dexie tables, the storage round-trip and
  export/import live in **Phase 5**; template grammar/semantics in the Phase 4 `parseTemplate`
  card. They are not Phase 02 gaps.

## Phase 01 owner review

**Status: closed — the owner approved Phase 01 on 2026-12-15**
(`docs/reports/phase-01/OWNER_APPROVED.md`, "Approved. Continue to next phase.", authorized
Phase 02). The section below is the historical review pack. **Record corrected 2026-12-17 at the
Phase 04 F01 gate (DR-52 B):** `OA-01`/`OA-02`/`OA-03` were due before that approval but the
approval note records no run of these manual checks (`docs/reports/owner-feedback.md` is empty),
so the three rows are **pending — not yet reported by the owner** in the table above. This does
**not** reopen Phase 01: the phase stays closed and approved, none of the three checks gates a
phase, and the `AC-F05-11` QA guard requires `OA-03` to stay pending until the owner runs it.
`OA-04` (hosting target / real D1 id) stays open for Phase 12. Any of the three can still be
reported in `docs/reports/owner-feedback.md` at any owner review.

Phase 01 was completed on branch `phase-01-scaffold` at commit `dcc4404` and reviewed by the
owner, who approved it (so this pack is kept for the record only). Nothing was tagged; `m1-ready`
is only eligible after Phase 11 owner approval.

### 1. Read (in this order)

1. `docs/reports/phase-01/phase-gate.md` — the gate: 7/7 feature gates ACCEPT, regression PASS
   (506/506 QA tests, fresh clone at `dcc4404`, root commands, PWA build, dry-run, prod stub
   absent), owner gate REQUIRED.
2. `docs/reports/phase-01/phase-report.md` — what was delivered, per-feature evidence, commands,
   backlog, review checklist.
3. `docs/reports/phase-01/phase-regression-report.md` — QA's independent full regression.
4. `docs/reports/phase-01/plan.md` and `state.md` — the contracted scope and the phase record.
5. `docs/reports/backlog.md`, `docs/reports/decisions.md` (DR-06…DR-13) — open minors and every
   PM decision taken during the phase.
6. Feature detail as needed: `docs/reports/phase-01/features/F01…F07` cards, dev reports, QA
   test reports and gate reports (F06 includes the round-0 SEND BACK and rework-1 instruction).

### 2. Run the manual checks (`OA-01`, `OA-02`, `OA-03`)

These three are the only Phase 01 acceptance halves not evidenced by automation. Steps are in
the table above. Copy the exact commands from `README.md`; `pnpm install` and `pnpm build` are
safe, `pnpm dev`/`preview` are local-only. Do **not** run `pnpm deploy:api` or `pnpm deploy:web`
unless you intend to deploy.

### 3. Answer `OA-04`

Confirm or override the web hosting default (Cloudflare Pages, `wrangler pages deploy dist`,
project `coach-app-web`) and confirm the placeholder D1 `database_id` will be replaced when D1
is created in Phase 12. Non-blocking — no Phase 01 behavior depends on it.

### 4. Record the decision in `docs/reports/owner-feedback.md`

- **Approve:** write `docs/reports/phase-01/OWNER_APPROVED.md` (use the template in
  `docs/workflow/TEMPLATES.md`: date, `Decision: APPROVED`, owner notes, `Authorized next phase:
  02`). The orchestrator then merges `phase-01-scaffold` into `integration` (no milestone tag)
  and `/phase 2` becomes allowed.
- **Reject / request changes:** write the notes in `docs/reports/owner-feedback.md`. The phase
  stays on the branch; PM opens a rework loop from your feedback.

### Notes for the owner

- Optional: set `WRANGLER_SEND_METRICS=false` to silence the wrangler CLI telemetry notice.
- `pnpm install` prints two expected non-fatal warnings: `Ignored build scripts: esbuild,
  workerd` (`B-01-03`) and an unmet peer `vitest@"^4.1.0 || ^5.0.0": found 3.2.7` from
  `@cloudflare/workers-utils` (`B-01-05`, disposition in DR-08). Neither affects any check.
- `pnpm test:e2e` is an honest placeholder in Phase 1: it prints one notice line and exits 0.
  Real browser e2e (Playwright) arrives in Phase 9 (DR-13 C).
- `pnpm deploy:web` uses `wrangler pages deploy dist`; if it prompts or fails non-interactively,
  add `--project-name coach-app-web` (see `OA-04`).
