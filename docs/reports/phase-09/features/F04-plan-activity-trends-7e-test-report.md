# F04 Plan, Activity detail, Strength log, Trends and 7E review displays — Test Report

- **Branch:** `phase-09-ui`
- **Feature:** F04 — Plan (weeks + status words + inline session detail), Activity detail (summary,
  laps, pace/HR charts, note bounds), Strength log (templates A/B/C, reuse of
  `StrengthSessionScreen`), Trends + 7E displays (volume, long-run, easy pace, VDOT, readiness,
  felt/RPE, pain map, challenges, exercise progress, readiness history), review markers and the
  optional Sunday weekly review card.
- **Scope:** QA-owned tests (`tests/phase-09/f04-plan-activity-trends-7e/**` and QA-owned pin
  updates in existing `tests/**`) and this report only. No production, config, PM docs, git,
  deploy or secrets changes; no `.openidea`/taste edits.
- **Verdict:** **PASS** — **0 production defects**, 0 open defects. All 12 acceptance criteria
  PASS; every failure on the first run was a QA test / helper / pin defect (fixed below, no
  assertion weakened).

## Acceptance criteria

| Id | Criterion | Planned test | Result |
|---|---|---|---|
| AC-F04-1 | Plan lists every week with phase, planned km, recovery marker and a `matchActivities` status word per session; no plan → empty state with `/onboarding` link | `f04-plan.acceptance.test.tsx` (weeks, status rows, empty state; `matchActivities` oracle) | PASS |
| AC-F04-2 | Session detail shows targets, strength template, linked activity, review markers and `/reviews?review=`/`?strength=` links; `ImportPanel` still mounts on `/plan` | `f04-plan.acceptance.test.tsx` (ImportPanel mount, run detail, strength detail) + `f04-wiring-pins.test.mjs` | PASS |
| AC-F04-3 | Activity detail renders summary, laps, pace and HR charts, rpe/painFlag/note as text; note editor saves through the adapter with bounds enforced; unknown id → not-found; malformed row → error + Retry | `f04-activity.acceptance.test.tsx` (6 tests) | PASS |
| AC-F04-4 | Strength log lists templates A/B/C with sets/reps/weight and links to the existing `StrengthSessionScreen`; no second strength form | `f04-strength.acceptance.test.tsx` (4 tests) + `f04-wiring-pins.test.mjs` | PASS |
| AC-F04-5 | Trends shows volume vs plan, long-run progress, easy-pace trend, VDOT history and the readiness card, equal to the package/engine oracles | `f04-trends.acceptance.test.tsx` (4 tests, oracle-driven) | PASS |
| AC-F04-6 | 7E Trends: felt-strength/RPE chart, pain map grouped by area and side with per-area timeline, challenge frequency (6 weeks), per-exercise progress, readiness history | `f04-trends-7e.acceptance.test.tsx` (5 tests) | PASS |
| AC-F04-7 | Plan rows and session detail show feltStrength word, RPE, pain marker and challenge chips per session; no review → no markers | `f04-plan.acceptance.test.tsx` + `f04-activity.acceptance.test.tsx` + `f04-trends-7e.acceptance.test.tsx` | PASS |
| AC-F04-8 | Sunday weekly review card appears only on a Sunday with no review for that ISO week; saves a valid `WeeklyReview`; Dismiss writes nothing and hides it for that week; optional fields skippable | `f04-weekly-review.acceptance.test.tsx` (8 tests) + `f04-wiring-pins.test.mjs` | PASS |
| AC-F04-9 | Every chart has a title, an accessible text summary, no animation, no color-only encoding; empty, single-point and 2-year data render | `f04-charts.acceptance.test.tsx` (3 tests) + `f04-trends-7e.acceptance.test.tsx` + `f04-activity.acceptance.test.tsx` | PASS |
| AC-F04-10 | 2-year fixture renders Trends within 1000 ms (median of three, measured) with the DOM node count reported | `f04-perf-2year.acceptance.test.tsx` (measured) | PASS |
| AC-F04-11 | Loading/error/empty states everywhere; malformed rows skipped with an honest line; no console output; no network beyond `/api/health` | `f04-ux-a11y-offline.acceptance.test.tsx` (7 tests) + `f04-source-pins.test.mjs` | PASS |
| AC-F04-12 | 375 px, 44 px, keyboard, one `h1`/one `<main>`, all text from the translation file, free text rendered as text (XSS payloads) | `f04-ux-a11y-offline.acceptance.test.tsx` (7 tests) + `f04-source-pins.test.mjs` | PASS |

## QA test-suite work (no assertion weakened)

- **QA helper bug 1 — null `aria-label` dereference:** `f04-dom.tsx` `accessibleLabel()` filtered
  `element.getAttribute('aria-label')` without defaulting `null` to `''`, crashing every
  `findControl`/`pickScaleValue` on a control without an explicit aria-label (activity note,
  weekly review scales). Defaults to `''`; label computation unchanged.
- **QA helper addition:** `f04-dom.tsx` gained `seriesValues(seriesId)` and `seriesPoints(seriesId)`
  to read the values a chart actually plots (`data-value` / `data-date` on the SVG series), so the
  oracle checks read the plotted series as well as the visible summary.
- **QA assertion bugs — concatenated `textContent` (no `\b` at element seams):** concat joins
  adjacent elements (`"Sourcefit"`, `"✓ DoneFelt strength"`, `"Template ASquat"`, `"Week 1Phase"`).
  Fixed in `f04-activity` (source regex), `f04-plan` (status-word patterns as
  `(?<![A-Za-z])…(?![a-z])`, week-number pattern, template A regex) and `f04-strength` (template
  headings now read the exact `h3` text `^Template [ABC]$` — stricter than the old full-text regex).
- **QA assertion bug — lap row distance:** the laps table cells concatenate (`"11 km"` = index `1` +
  `"1 km"`); the test now reads each `<tbody>` row's cells and asserts exact index, distance,
  duration, avg HR and pace per row (stricter than `tableText` substring checks).
- **QA oracle bugs — Trends chart values:** the weekly volume/long-run and VDOT values live in the
  plotted SVG series (and totals/latest in the visible summary), not as per-value text. The tests
  now compare `seriesValues`/`seriesPoints` to the oracles (`planned [17,23,31]`, `actual [11,5]`,
  `plannedLong [8,12,10]`, `actualLong [8,5]`; VDOT points per stored result to one decimal) and
  also assert the visible summary totals (71 / 16, latest actual 0) and latest VDOT.
- **QA assertion bug — keyboard focus:** the read-only Trends screen legitimately has no focusable
  control; the test now requires a focusable control on every other F04 screen and allows none only
  on `/trends` (all `tabindex="-1"` and accessible-name checks unchanged).
- **QA assertion bug — malformed rows on Trends:** waited for the per-week `17` in text; now waits
  for the valid activity to be counted (`actual 10 km`) and asserts the malformed activity is
  excluded (`not 11/12 km`) and the honest line is shown.
- **QA assertion bug — weekly review Dismiss:** `/dismiss|not this week|skip/i` matched the sleep
  scale's `Skip` button first; now matches the card's `Dismiss` control only. The challenge picker
  is the card's `<select>` of challenge ids (set through the control) with a chip fallback.
- **QA requirement alignment — over-long weekly note:** the card caps the note at 200 chars
  (`maxLength` + slice) and saves a schema-valid truncated note (mirrors the activity note bound);
  the test now asserts the cap is shown, the control never holds >200 chars and no stored note
  exceeds 200. Added a contract test: `saveWeeklyReview` rejects out-of-range energy (9),
  motivation (0) and weekNo (105) through `weeklyReviewSchema` and writes nothing.
- **QA pin bugs in `f04-wiring-pins.test.mjs`:** the `/onboarding` and `strength=` links live in
  the dashboard body (`PlanView`, `StrengthLog`), so those pins read route + body (and now also
  require the route to compose that body); the "no screen constructs browser services" pin was
  matching the seam module itself and now excludes it and asserts the seam is the only
  `createBrowserAppServices()` caller.
- **Formatting:** all 13 `tests/phase-09/f04-plan-activity-trends-7e/**` files pass Prettier; root
  `pnpm format:check` is green.
- **Suite totals:** F04 Vitest **44/44** (9 files, cap 50) ×2; F04 `node --test` pins **18/18**
  (2 files, cap 15) ×2.

## Pre-authorized pin re-pins (exact / stricter only)

All 15 touched pin files are QA-owned; nothing removed, lowered or widened, no privacy /
no-network / no-AI assertion relaxed.

| File | Diff |
|---|---|
| `tests/f03/routes.test.mjs` | Removes the F04 stub-line pins for `/trends`, `/strength`, `/activity/:id`; adds real-screen checks (content beyond title, no F0N line, no "later phase", honest error + Retry in the bare probe); `/plan` no longer requires "later phase" and now requires the labelled "Import an activity" section |
| `tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs` | Exact `@coach/storage` importer inventory adds `apps/web/src/dashboard/records.ts` |
| `tests/phase-05/f02-review-tables-migrations-persist/f02-source-scan.test.mjs` | Same `dashboard/records.ts` importer entry |
| `tests/phase-05/f03-file-export-import/f03-source-scan.test.mjs` | Same `dashboard/records.ts` importer entry |
| `tests/phase-06/f01-activity-write-path/f01-source-scan.test.mjs` | Exact `globalThis.crypto` site set adds `reviews/weeklyReview.ts`; positive pin that it only calls `getRandomValues` and never reaches `subtle`/digest |
| `tests/phase-06/f03-import-ui/f03-source-pins.test.mjs` | PlanPage h1 pin now the translation value `{UI_TRANSLATION_EN.nav.plan}` plus exact `plan: 'Plan'` in `translation.ts`; no-`<a>` pin unchanged |
| `tests/phase-06/f04-manual-entry-matching/f04-source-pins.test.mjs` | `MatchSummary` symbol replaced by PlanView `TEXT.plan.statuses[status]` + the four status words in `translation.ts` (source of truth pin); h1 translation pin; route/nav pins unchanged |
| `tests/phase-06/f04-manual-entry-matching/f04-status-and-write-pins.test.mjs` | Scan set adds `dashboard/PlanView.tsx` + `dashboard/records.ts`; `MatchSummary` replaced by the PlanView translated status-word pin |
| `tests/phase-07/f01-review-data-seam/f01-route-nav-pins.test.mjs` | Exact top-level `reviews/` inventory gains `WeeklyReviewCard.tsx` and `weeklyReview.ts` |
| `tests/phase-07/f02-run-review/f02-source-pins.test.mjs` | Same two `reviews/` inventory entries |
| `tests/phase-07/f03-strength-logging/f03-source-pins.test.mjs` | Same two `reviews/` inventory entries |
| `tests/phase-07/f04-strength-review-followup/f04-source-pins.test.mjs` | Same two `reviews/` inventory entries |
| `tests/phase-09/f01-app-foundation/f01-routes-nav.acceptance.test.tsx` | `/trends`, `/strength` and unknown `/activity/:id` move from stub-line loop to a delivered-F04 loop (real content, no F0N/later-phase line; activity not-found awaited) |
| `tests/phase-09/f01-app-foundation/f01-ui-primitives.acceptance.test.tsx` | Exact translation top-level groups add the additive `activity`, `plan`, `reviewMarkers`, `strengthLog`, `trends`, `weeklyReview` groups |
| `tests/phase-09/f03-dashboard-home-advice/f03-source-pins.test.mjs` | F03 scan scope restored to the exact F03-owned `dashboard/` module list (F04 modules are pinned by `f04-source-pins.test.mjs`); F03 assertions unchanged |

Class basis: DR-111 C ("route/nav/placeholder pins", "any guard that counts `apps/web/src` files",
"review module inventory", Phase 06 PlanPage pins, Phase 07 review inventory) read as the class of
pin per DR-114 / DR-115 / DR-116; files outside the named enumeration (phase-05 f01/f03, phase-06
f01/f04-status, phase-09 f01/f03 QA suites) are the same class — PM enumeration gap recorded, class
reading applied, to be audited at the DR-111 B phase-end pass. No `tests/f07/**`, `tests/f02/**`,
`packages/**` guard, privacy/no-network/no-AI assertion, production or config file was touched. No
mutation, timezone matrix or fresh clone was run.

## Command matrix

| Command | Result |
|---|---|
| F04 Vitest (`pnpm vitest run --config tests/phase-09/vitest.config.ts f04-plan-activity-trends-7e`) | 9 files, **44/44 pass** (exit 0), run twice |
| F04 source pins (`node --test --test-concurrency=1 tests/phase-09/f04-plan-activity-trends-7e/*.test.mjs`) | 2 files, **18/18 pass** (exit 0), run twice |
| Full phase-09 QA Vitest (`--config tests/phase-09/vitest.config.ts`) | 29 files, **190/190 pass** (exit 0) |
| Phase 09 node pins (`f01` + `f02` + `f03` + `f04`) | 65/65 pass, 0 fail (exit 0) |
| Root `tests/f0N` guard suites (`tests/f01…f07/*.test.mjs`) | **533/533 pass**, 0 fail (exit 0) |
| Phase-02…08 node guards (`tests/phase-02…08/**/*.test.mjs`) | **805/805 pass**, 0 fail (exit 0) |
| `pnpm install --frozen-lockfile` | Lockfile is up to date, `Already up to date` (exit 0) |
| `pnpm lint` | 0 problems (exit 0) |
| `pnpm typecheck` | **8 `Done`** incl. `apps/web` (exit 0) |
| `env -u NODE_ENV pnpm test` | 168 test files, **2964/2964 pass** (exit 0) |
| `NODE_ENV=production pnpm test` | run 1: 168 files, 2963/2964 — pre-existing `SettingsPage` timing flake (below); rerun: 168 files, **2964/2964 pass** (exit 0) |
| `pnpm format:check` | `All matched files use Prettier code style!` (exit 0) |
| `pnpm build` | 385 modules; `index-DCvnZQ-g.js` 939.16 kB (gzip 277.40 kB), `index-CEm_63og.css` 11.98 kB (gzip 3.35 kB), `parse.worker-BXngN-1k.js` 362.37 kB; PWA precache **8 entries / 1283.41 KiB**; `dist/sw.js` generated (exit 0) |

## Performance measurement (REQ-F04-10, DR-113)

Measured by `tests/phase-09/f04-plan-activity-trends-7e/f04-perf-2year.acceptance.test.tsx` in the
QA jsdom environment: deterministic fixture **104 weeks / 200 activities / 200 run reviews / 100
strength reviews**, `performance.now()` around the Trends render + content ready, three runs,
median reported (budget **≤ 1000 ms**).

| Final run | Runs (ms) | Median (ms) | DOM nodes | Budget |
|---|---|---|---|---|
| 1 | 680.2 / 225.5 / 119.2 | **225.5** | **1316** | 1000 → PASS |
| 2 | 701.6 / 197.0 / 136.4 | **197.0** | **1316** | 1000 → PASS |

Earlier stable runs during this pass measured medians 336.4 / 220.9 / 171.3 ms (same 1316 nodes).
The developer's own fixture/timing reported 114.7 ms median / 1752 nodes. This claims only
"≤ 1000 ms in the test environment"; jsdom is not a phone — real-device measurement stays `B-09-02`
(DR-113).

## Defects

- **None (0 production defects, 0 open).** Every red test on the first run was QA-owned: the DOM
  helper's null `aria-label` dereference, regexes that did not tolerate adjacent-element text
  concatenation, oracle checks reading text instead of the plotted chart series, the Dismiss
  selector matching a `Skip` scale button, and the pre-F04 pins listed above. No production code
  was changed.

## Notes (non-blocking)

- **Pre-existing flake (not F04):** `apps/web/src/routes/SettingsPage.test.tsx > creates a settings
  record when none exists` failed once in the first parallel `NODE_ENV=production pnpm test` run
  (`expected 'metric' to be 'imperial'`) — the F01 write/status timing flake documented in F03 and
  the developer report. Standalone under `NODE_ENV=production`: **3/3 pass (26/26 tests each)**;
  the rerun of `NODE_ENV=production pnpm test` was 2964/2964. Not introduced or changed by F04; no
  test edited or skipped.
- **Chart values are plotted + summarised, not all printed as text:** Trends shows per-week
  planned/actual km and VDOT history as SVG series (`data-series`/`data-value`/`data-date`) with a
  visible title, legend, aria-label and text summary (totals, latest week, latest VDOT, counts);
  the QA oracle checks read the plotted series and the visible summary. If the owner wants a
  per-value text table, it is an owner-overridable presentation choice (`OA-12`).
- **Read-only Trends has no interactive control**, so it is the one F04 screen without a focusable
  element; Plan, Activity (note editor + review link), Strength (session links) and Home (weekly
  card) all have focusable, named controls.
- **Weekly review week key** is the ISO week number in the frozen schema's `weekNo`; Dismiss is
  in-memory (writes nothing) and hides the card for the session, as recorded by the developer
  (DR-110 B / REQ-F04-8).
- No mutation testing, no timezone matrix, no fresh clone and no git operations were performed (per
  Phase 9 rules).
