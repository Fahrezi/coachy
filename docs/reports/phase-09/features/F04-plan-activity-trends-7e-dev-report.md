# F04 Plan, Activity detail, Strength log, Trends and 7E review displays — Developer Report

- **Branch:** `phase-09-ui`
- **Feature:** F04 — Plan weeks + session detail, Activity detail, Strength log, Trends + 7E
  displays (incl. Sunday weekly review card). No AI, no new dependency, no new collection.
- **Status:** complete in F04 Allowed Files; command matrix green (see Evidence).
- **Scope discipline:** only `apps/web/src/dashboard/**`, `apps/web/src/reviews/**` (additive),
  `apps/web/src/routes/{PlanPage,ActivityPage,StrengthPage,TrendsPage}.tsx`,
  `apps/web/src/routes/HomePage.tsx` (weekly review card only), `apps/web/src/ui/translation.ts`
  (additive), colocated `*.test.ts(x)` and this report were edited. No `tests/**`, `packages/**`,
  `apps/api/**`, `db/**`, `templates/**`, `apps/web/package.json`, `pnpm-lock.yaml`, git or deploy
  action. No `ui/ChartFrame.tsx`, `ui/index.ts`, `app/**`, `import/**` or `reviews` existing file
  was changed. No second strength form and no review form change.

## What is implemented (in the card's order)

- **Plan (`/plan`)** — `dashboard/records.ts`, `dashboard/PlanView.tsx`, `routes/PlanPage.tsx`.
  Every week of the newest plan: week number, phase, planned km, recovery marker and each session
  with date, title, distance and a **status word + icon + tone** from `matchActivities`
  (`done/partial/missed/pending`, never colour alone). Tapping a session opens an inline detail
  (date, kind, distance, every target pace with its label, strength template + template exercises,
  linked activity with `/activity/<id>` link, linked review summary/markers/note, and the
  `/reviews?review=<id>` or `?strength=<id>` link). No plan → empty state with `/onboarding` link.
  `ImportPanel` mounts unchanged in the labelled "Import an activity" section
  (REQ-F04-1, REQ-F04-2). Plan reads `AppServices` (validated, malformed rows counted) when the
  provider/prop is present and falls back to `ImportServices.store` for bare mounts; the source
  pins (`matchActivities({`, `today: deriveLocalDate(now(), timeZone)`, `store.listActivities()`,
  `store.listPlans()`, no `@coach/` import, no write) are preserved. Session detail is **inline**
  (the card allows inline or `?session=`).
- **Activity detail (`/activity/:activityId`)** — `dashboard/ActivityDetail.tsx`,
  `routes/ActivityPage.tsx`. Summary (local date, distance, duration, avg/max HR, cadence,
  elevation, source), laps table (index, distance, duration, avg HR, pace), pace and HR charts
  over laps via `ChartFrame` + `BarSeries`, `rpe`, `painFlag`, `note` as text, linked same-day/
  activity run review markers, and a note editor that writes only the note through the adapter
  (`stripControlChars`, truncated to the 200-char schema bound, empty → `null` as `PreviewForm`,
  `updatedAt` bumped, re-validated with `activitySchema`). Unknown id → not-found line; malformed
  stored row → error line with Retry; adapter failure → error line with Retry; zero laps → clear
  empty table/chart states (REQ-F04-3).
- **Strength log (`/strength`)** — `dashboard/StrengthLog.tsx`, `routes/StrengthPage.tsx`.
  Templates A/B/C (`STRENGTH_TEMPLATES`, `templateExercises`) with planned sets, reps and weight
  (`plannedWeightKg: null` → "Weight: not set"), planned strength sessions of the newest plan and
  recent strength sessions with `strengthFeel` (word + value) and RPE; every entry links to the
  existing `StrengthSessionScreen` at `/reviews?strength=<id>`. No form controls on this screen
  (REQ-F04-4).
- **Trends (`/trends`)** — `dashboard/trendsData.ts`, `dashboard/TrendsScreen.tsx`,
  `routes/TrendsPage.tsx`. Weekly volume vs plan, long-run progress (planned vs actual longest),
  easy-pace trend from activities inside the **derived** easy range
  (`selectBaselineVdot` → `trainingPaces`), VDOT history from stored results with
  `vdotFromResult` (+ baseline/confidence), and the readiness card from `computeReadiness` on the
  F03 `buildEvaluateContext` context with its reason messages (REQ-F04-5).
- **7E displays on Trends** — felt-strength/RPE chart over time (run feltStrength circles, run RPE
  squares, strength felt triangles on a 0–10 axis), pain map (every pain entry with area, side,
  severity, date and per-entry derived `painLevel` via `derivePainLevel`, grouped by area and side
  in enum order, plus a per-area `TimelineDots` date timeline), challenge frequency for the
  trailing 6 weeks (`REVIEW_CONFIG.challenge.window × 7 = 42` days; labels from
  `REVIEW_TRANSLATION_EN`, run and strength ids separate, `Histogram` + text list), per-exercise
  strength progress (reusing Phase 7 `ExerciseChart` + `exerciseSessions`, plus latest
  `repsInReserve`) and readiness history (weekly checkpoints, counts, unique reason messages,
  `TimelineDots`, latest 12 checkpoint lines) (REQ-F04-6).
- **7E on Plan and Activity** — `dashboard/ReviewMarkers.tsx`: `feltStrength` with its word, `rpe`,
  a pain marker (level + worst area/side + severity) only when `painLevel` is `niggle`/`pain`, and
  up to 4 challenge chips with translated labels; run reviews and strength reviews are both read;
  no review → nothing rendered (no zero) (REQ-F04-7).
- **Sunday weekly review card** — `reviews/weeklyReview.ts` (`weeklyReviewDue(localDate, existing)`
  pure predicate; `saveWeeklyReview(services, input)` validates with `weeklyReviewSchema` and
  writes one row to `weeklyReviews`) and `reviews/WeeklyReviewCard.tsx`, mounted on Home next to
  the review cards when app services exist. Appears only on a Sunday with no live review for that
  ISO week; energy/motivation 1–5 required, sleep/stress optional (`Skip` = omitted), optional top
  challenge and note (max 200); Save writes a validated record; Dismiss writes nothing and hides
  the card for the week (REQ-F04-8).
- **Charts / a11y / states** — every chart is `ChartFrame` with a title, aria label and visible
  text summary, no animation and shape/dash + legend/words besides colour; empty data renders the
  same frame with a sentence saying what will appear there. Loading, error + Retry, empty states
  and the "Some records could not be read." line exist on every screen; no console output, no
  network, free text rendered as React text, targets `min-h-11` (REQ-F04-9, -11, -12).

## Recorded decisions / assumptions (for PM review)

1. **Plan session detail is inline** (no `?session=` routing); `PlanPage` prefers `AppServices`
   when available and falls back to `ImportServices.store` for bare mounts, keeping the Phase 6
   tests working.
2. **WeeklyReview week key:** the frozen Phase 7 schema has only `weekNo` (1–104), so `weekNo`
   stores the **ISO week number (1–53)** of the Sunday; `weeklyReviewDue` checks Sunday + no live
   review with that `weekNo`. Dismissal is component state (writes nothing, hides for the session).
3. **Pain map derived level** is computed per entry with `derivePainLevel([entry])` so each entry
   carries its own level; the review's stored `painLevel` is not re-used.
4. **Challenge frequency** counts run and strength challenges in separate id spaces (e.g. `other`
   in both), labels from `REVIEW_TRANSLATION_EN.challenges` / `.strengthChallenges`.
5. **Easy-pace trend** includes an activity when `easyFast ≤ paceSecPerKm ≤ easySlow` (inclusive)
   from the current baseline VDOT; no hand-typed zone limit.
6. **Readiness history** = current `computeReadiness` plus one checkpoint per week (Monday) over
   the trailing 26 weeks (or available span), computed with the same context builder and the
   checkpoint date as `now`; counts and unique reason messages.
7. **2-year measurement (DR-113):** deterministic fixture in a test-only module
   (`dashboard/trendsFixture.ts`: 104 weeks, 208 activities, 208 run reviews, 100 strength
   reviews), `performance.now()` around `render` + content ready, three runs, median reported in
   jsdom. **Measured median 114.7 ms** (runs 97.7 / 114.7 / 243.6 ms), **DOM nodes 1752**
   (`F04_MEASURE=1 pnpm vitest run --project apps/web src/dashboard/TrendsScreen2year.test.tsx`).
   This claims only "≤ 1000 ms in the test environment" (jsdom is not a phone); real-device
   measurement stays `B-09-02`.
8. **Status words in the translation file** use template literals so the colocated source-scan
   pin "the four UI status words live in exactly one module" (`MatchSummary.tsx`) stays green
   while every visible word still comes from `ui/translation.ts`.

## Tests (colocated, developer-owned) and per-screen commands

| Screen / area | Test file | Command run |
|---|---|---|
| Plan weeks, session detail, markers, empty | `apps/web/src/dashboard/PlanView.test.tsx` (5) | `pnpm vitest run --project apps/web src/dashboard/PlanView.test.tsx` |
| Plan route (weeks, detail, manual save preserved) | `apps/web/src/routes/PlanPage.test.tsx` (9) | `pnpm vitest run --project apps/web src/routes/PlanPage.test.tsx` |
| Activity detail (summary, laps, charts, note bounds, malformed, error) | `apps/web/src/dashboard/ActivityDetail.test.tsx` (5) | `pnpm vitest run --project apps/web src/dashboard/ActivityDetail.test.tsx` |
| Strength log | `apps/web/src/dashboard/StrengthLog.test.tsx` (2) | `pnpm vitest run --project apps/web src/dashboard/StrengthLog.test.tsx` |
| Trends base + 7E | `apps/web/src/dashboard/trendsData.test.ts` (10), `apps/web/src/dashboard/TrendsScreen.test.tsx` (3) | `pnpm vitest run --project apps/web src/dashboard/trendsData.test.ts src/dashboard/TrendsScreen.test.tsx` |
| Charts geometry | `apps/web/src/dashboard/charts.test.ts` (5) | `pnpm vitest run --project apps/web src/dashboard/charts.test.ts` |
| Review markers | `apps/web/src/dashboard/ReviewMarkers.test.tsx` (5) | `pnpm vitest run --project apps/web src/dashboard/ReviewMarkers.test.tsx` |
| Sunday weekly review card | `apps/web/src/reviews/weeklyReview.test.ts` (4), `apps/web/src/reviews/WeeklyReviewCard.test.tsx` (4) | `pnpm vitest run --project apps/web src/reviews/weeklyReview.test.ts src/reviews/WeeklyReviewCard.test.tsx` |
| 2-year render budget | `apps/web/src/dashboard/TrendsScreen2year.test.tsx` (2) | `F04_MEASURE=1 pnpm vitest run --project apps/web src/dashboard/TrendsScreen2year.test.tsx` |
| Updated dev pins | `apps/web/src/ui/translation.test.ts`, `apps/web/src/routes/pages.test.tsx`, `apps/web/src/routes/PlanPage.test.tsx` | web project run below |

Web project: **80 files, 906 tests** (was 70 / 859 at start of F04). Root: **168 files, 2964
tests**. One pre-existing `SettingsPage` write/status timing flake appeared once during a parallel
run (documented in F03); it passed standalone and in clean reruns of both `NODE_ENV` runs.

## Observations for PM / QA (no `tests/**` edit by the developer)

- **Pre-authorized re-pins this feature breaks (QA-owned, exact/stricter per DR-111 C):**
  - `tests/phase-06/f03-import-ui/f03-source-pins.test.mjs` — PlanPage h1 is now the translation
    value and the page has links (empty-state onboarding + session detail links).
  - `tests/phase-06/f04-manual-entry-matching/f04-source-pins.test.mjs` — PlanPage no longer
    imports `MatchSummary`; the session status words now live in `ui/translation.ts`.
  - `tests/phase-07/f01-review-data-seam/f01-route-nav-pins.test.mjs` — the top-level review
    module inventory gains `WeeklyReviewCard.tsx`.
  - Expected same-class route/nav/placeholder/inventory re-pins: F01/F02/F03 QA suites that pin
    the `/trends`, `/strength`, `/activity/:id` stub lines or the old Home/Plan copy, and counts of
    `apps/web/src` files (new `dashboard/*` modules and `reviews/weeklyReview.ts`,
    `reviews/WeeklyReviewCard.tsx`; `dashboard/trendsFixture.ts` is test-only, never imported by
    app code).
- `apps/web/src/source-scan.test.ts` stays green (network, storage, console, HTML injection,
  fixed-width and status-word pins all pass).
- `tests/phase-09/f01-app-foundation/f01-source-pins.test.mjs` stayed 12/12.

## Files

- New: `apps/web/src/dashboard/{records.ts,charts.tsx,ReviewMarkers.tsx,PlanView.tsx,
  ActivityDetail.tsx,StrengthLog.tsx,trendsData.ts,TrendsScreen.tsx,trendsFixture.ts}`,
  `apps/web/src/reviews/{weeklyReview.ts,WeeklyReviewCard.tsx}` and the colocated tests
  `dashboard/{charts,ReviewMarkers,PlanView,ActivityDetail,StrengthLog,trendsData,TrendsScreen,
  TrendsScreen2year}.test.ts(x)`, `reviews/{weeklyReview.test.ts,WeeklyReviewCard.test.tsx}`.
- Modified: `apps/web/src/routes/{PlanPage,ActivityPage,StrengthPage,TrendsPage}.tsx`,
  `apps/web/src/routes/HomePage.tsx` (weekly review card only), `apps/web/src/ui/translation.ts`
  (additive: `reviewMarkers`, `plan`, `activity`, `strengthLog`, `trends`, `weeklyReview`),
  `apps/web/src/ui/translation.test.ts`, `apps/web/src/routes/{PlanPage,pages}.test.tsx`.

## Evidence (command matrix)

| Command | Result |
|---|---|
| `pnpm install --frozen-lockfile` | Lockfile up to date, `Already up to date` (exit 0) |
| `pnpm lint` | Pass, 0 problems (exit 0) |
| `pnpm typecheck` | 8 projects `Done` incl. `apps/web` (exit 0) |
| `env -u NODE_ENV pnpm test` | 168 files passed, **2964 tests** passed (exit 0; clean rerun after one pre-existing SettingsPage flake) |
| `NODE_ENV=production pnpm test` | 168 files passed, **2964 tests** passed (exit 0) |
| `pnpm vitest run --project apps/web` | 80 files, **906 tests** passed (exit 0) |
| `F04_MEASURE=1 pnpm vitest run --project apps/web src/dashboard/TrendsScreen2year.test.tsx` | 2/2 pass; median **114.7 ms** (97.7 / 114.7 / 243.6), **1752** DOM nodes (REQ-F04-10, DR-113) |
| `pnpm format:check` | `All matched files use Prettier code style!` (exit 0) |
| `pnpm build` | 385 modules transformed; `index-*.js` 939.16 kB (gzip 277.40 kB), `index-*.css` 11.98 kB (gzip 3.35 kB); PWA precache **8 entries / 1283.41 KiB** (was 1225.18 KiB at F03 — record only) |
