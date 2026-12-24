# F04 — Plan, Activity detail, Strength log, Trends and the 7E review displays (incl. Sunday weekly review card)

## Goal

Deliver the remaining read surfaces: Plan (every week with its status, session detail per tap),
Activity detail (summary, laps, pace/HR charts, existing review and note), Strength log (templates
A/B/C reusing the Phase 7 strength session UI), Trends (weekly volume vs plan, long-run progress,
easy-pace trend, VDOT history, readiness) and the Review **7E** displays: felt-strength and RPE chart,
pain map with a per-area timeline, challenge frequency for the last 6 weeks, per-exercise strength
progress, readiness history, per-session review markers on Plan and Activity, and the optional Sunday
weekly review card.

## Spec References

- `COACH_APP_BUILD_PLAN_V2.md` Phase 9 screens: Plan (all weeks with status colors, tap for a session
  detail), Activity detail (summary, laps, pace/HR charts, RPE and notes editor), Trends (weekly
  volume vs plan, long-run progress, easy-pace trend, VDOT history, readiness card), Strength log
  (templates A/B/C, sets, reps, weight); Appendix D (strength templates).
- `COACH_APP_REVIEW_SPEC.md` §7 **Phase 7E** (lines 318-328): Plan/Activity show feltStrength, RPE,
  pain markers, challenge chips per session; Trends adds (1) felt-strength and RPE chart, (2) pain map
  listing area, side, severity, date with a timeline per area, (3) challenge frequency for the last 6
  weeks, (4) per-exercise strength progress (weight, reps, repsInReserve), (5) readiness history
  (green, amber, red); optional Sunday weekly review card (energy, motivation, sleep, stress, top
  challenge). Tests: charts render with empty, small and 2-year data; the pain map groups entries by
  area and side; the weekly review is optional and saves. Acceptance: offline, clear empty states,
  2-year dataset renders within 1 second.
- `COACH_APP_REVIEW_SPEC.md` §5 (`WeeklyReview`), §6.1 (`computeReadiness`), §2.3 (challenge ids +
  labels), §3.3/§3.4 (strength session, follow-up).
- DR-84 (`/plan` is the import surface until Phase 9; `/reviews` hosts the review flows), DR-110,
  DR-111, DR-113 (2-year render measurement).

## Requirements

- REQ-F04-1: **Plan** (`/plan`) shows every week of the newest `Plan`: week number, phase, planned km,
  recovery marker, and each session with its title, distance and a **status word** from
  `matchActivities` / `resolvePlannedSessionId` (done / partial / missed / pending) — the status is
  always a word or icon plus color, never color alone. Tapping a session opens a session detail
  (inline or `/plan?session=<id>`), showing date, kind, title, distance, every target pace with its
  label, the strength template when present, the linked activity (link to `/activity/<id>`), the
  linked review summary and a link to log/open the review on `/reviews?review=<id>` or
  `?strength=<id>`. No plan → clear empty state with a link to `/onboarding`.
- REQ-F04-2: The Phase 6 `ImportPanel` stays reachable on `/plan` (labelled "Import an activity"
  section) — its component and tests are unchanged; `/activity/:activityId` is the per-activity page.
- REQ-F04-3: **Activity detail** (`/activity/:activityId`) shows: summary (local date, distance,
  duration, avg/max HR, cadence, elevation, source), laps table (index, distance, duration, avg HR,
  pace), pace and HR charts over laps (`ChartFrame`, no chart lib), the linked activity `rpe`,
  `painFlag`, `note` (read as text) and a note editor that saves `note` through the adapter (truncated
  to the schema bound, control characters stripped, `updatedAt` bumped), and a link to the session's
  review. Unknown id → not-found line; a malformed record → error line with Retry.
- REQ-F04-4: **Strength log** (`/strength`) lists templates A/B/C (`STRENGTH_TEMPLATES`, `templateExercises`)
  with the planned sets, reps and weight per exercise, the planned strength sessions from the newest
  plan, and a link into the existing `StrengthSessionScreen` on `/reviews?strength=<id>` (reuse — no
  second strength form), plus the recent strength sessions with their `strengthFeel` and RPE.
- REQ-F04-5: **Trends** (`/trends`) shows: weekly volume vs plan (planned km vs actual km per week),
  long-run progress (planned vs actual longest run), easy-pace trend (easy-run pace over time from
  activities in the easy range, using the derived easy range — never a hand-typed "zone 2" limit),
  VDOT history (from stored results/baseline via the fitness package), and the readiness card
  (`computeReadiness` status + reason words).
- REQ-F04-6: **7E on Trends**: (1) felt-strength and RPE chart over time from `runReviews` (and
  `strengthReviews` as a separate series or marker), (2) pain map: a list of every pain entry with
  area, side, severity, date, derived `painLevel`, grouped by area and side, plus a timeline per area
  (dates and severity), (3) challenge frequency for the last 6 weeks (counts per challenge id, label
  from `REVIEW_TRANSLATION_EN`), (4) per-exercise strength progress (weight, reps, `repsInReserve` per
  exercise from `strengthReviews`, reusing the Phase 7 `ExerciseChart` pattern), (5) readiness history
  (green/amber/red over time with counts and the reason words).
- REQ-F04-7: **7E on Plan and Activity**: each session row and the session detail show the review
  markers — `feltStrength` (1-5 with its word), `rpe`, a pain marker (severity + area text) when
  `painLevel` is `niggle` or `pain`, and the challenge chips (labels, max 4) — for the session's
  `RunReview` (and `StrengthReview` on strength sessions). No review → no markers, never a zero.
- REQ-F04-8: **Sunday weekly review card**: on Home (extending the F03 Home) an optional card appears
  when the local date is a Sunday and no `WeeklyReview` exists for that ISO week; it asks energy 1-5,
  motivation 1-5, optional sleep 1-5, optional stress 1-5, optional top challenge (chip ids) and an
  optional note (max 200 chars), with Save and Dismiss (also optional, "not this week" writes nothing
  and hides the card for that week). Saves a `WeeklyReview` record validated by the Phase 7 schema.
- REQ-F04-9: Charts: every chart is drawn with `ChartFrame` (no chart library), has a title, an
  accessible text summary/table, no animation, and no color-only encoding (patterns/labels/series
  names in text). Empty, single-point and 2-year datasets each render without error with a clear
  state; the empty state says what data will appear here.
- REQ-F04-10: **2-year render budget**: with a deterministic 2-year fixture (104 weeks, ~200
  activities, ~200 run reviews, ~100 strength reviews), Trends renders in **≤ 1000 ms** measured in the
  QA test environment (performance.now around the render, three runs, median reported) and the DOM
  node count is reported; the measurement method and the actual numbers go in the test report. No
  claim beyond that measurement is made (jsdom is not a phone — DR-113).
- REQ-F04-11: Loading / error / empty states on every screen; all record reads validate with the
  package zod schemas and malformed rows are skipped with an honest "some records could not be read"
  line; no console output; no network call other than the existing `/api/health` probe.
- REQ-F04-12: 375 px, ≥ 44 px targets, keyboard operable, one `h1` per page, one `<main>`, all text
  from the translation file; free text (titles, notes, challenge labels) rendered as text.

## Scope In

- `apps/web/src/dashboard/**` (Plan, session detail, Activity detail, Trends + 7E chart components),
  `apps/web/src/reviews/**` (additive: weekly review card, review-marker helpers, reuse of
  `StrengthSessionScreen` / `ExerciseChart`), `apps/web/src/routes/{PlanPage,ActivityPage,StrengthPage,TrendsPage}.tsx`,
  additive `apps/web/src/ui/translation.ts`, additive `apps/web/src/app/**`.

## Scope Out

- No change to the review forms themselves (`/reviews` flows from Phase 7), no second strength form.
- No new dependency, no chart library, no new storage collection, no migration, no `packages/**`.
- No AI, no `.ics`, no Drive/Calendar/Strava, no Phase 11 generator.
- No real-browser performance certification beyond the measurement in REQ-F04-10.

## Interface Contract

- Status derivation: reuse `matchActivities` and `resolvePlannedSessionId` from
  `apps/web/src/import/match.ts` — no second status rule.
- Pending/overdue review lookup: reuse `derivePendingReviews` (`apps/web/src/reviews/pending.ts`).
- Readiness: `computeReadiness(context)` from `@coach/coach-engine` on the context built by
  `apps/web/src/advice/context.ts` (F03) — one context builder for Home, Advice and Trends.
- Charts: `ChartFrame` props from F01 plus one small series component per chart
  (`BarSeries`, `LineSeries`, `Histogram`-style counts, `TimelineDots`), pure functions from
  `(series, dimensions)` to SVG path data so they are unit-testable.
- Weekly review: `saveWeeklyReview(services, input)` validates with `weeklyReviewSchema` and writes
  to `weeklyReviews`; `weeklyReviewDue(localDate, existing)` is a pure predicate.

## Allowed Files

- `apps/web/src/dashboard/**`
- `apps/web/src/reviews/**` (additive only; existing files only when the card names them in the dev
  report)
- `apps/web/src/routes/PlanPage.tsx`, `apps/web/src/routes/ActivityPage.tsx`,
  `apps/web/src/routes/StrengthPage.tsx`, `apps/web/src/routes/TrendsPage.tsx`,
  `apps/web/src/routes/HomePage.tsx` (weekly review card only)
- `apps/web/src/app/**` (additive only), `apps/web/src/ui/translation.ts` (additive only),
  `apps/web/src/ui/ChartFrame.tsx` (additive only), `apps/web/src/ui/index.ts` (additive only)
- Colocated `*.test.ts(x)` next to any file above

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F04-1 | Plan lists every week with phase, planned km, recovery marker and a status word per session derived from `matchActivities`; no plan → empty state with the onboarding link | jsdom acceptance |
| AC-F04-2 | Session detail shows targets, strength template, linked activity, review markers and the review links; `ImportPanel` still mounts on `/plan` | jsdom acceptance + existing import tests |
| AC-F04-3 | Activity detail renders summary, laps, pace and HR charts, rpe/painFlag/note as text; the note editor saves through the adapter with bounds enforced; unknown id → not-found; malformed row → error + Retry | jsdom acceptance |
| AC-F04-4 | Strength log lists templates A/B/C with sets/reps/weight and links to the existing `StrengthSessionScreen`; no second strength form exists | jsdom acceptance + source pin |
| AC-F04-5 | Trends shows volume vs plan, long-run progress, easy-pace trend, VDOT history and the readiness card, equal to the package/engine oracles | oracle-driven acceptance |
| AC-F04-6 | 7E Trends: felt-strength/RPE chart, pain map grouped by area and side with per-area timeline, challenge frequency (6 weeks), per-exercise progress, readiness history | jsdom acceptance (grouping cases) |
| AC-F04-7 | Plan rows and session detail show feltStrength word, RPE, pain marker and challenge chips per session; no review → no markers | jsdom acceptance |
| AC-F04-8 | Sunday weekly review card appears only on a Sunday with no review for that ISO week; saves a valid `WeeklyReview`; Dismiss writes nothing and hides it for that week; optional fields are skippable | jsdom acceptance (date via `AppServices`) |
| AC-F04-9 | Every chart has a title, an accessible text summary, no animation, no color-only encoding; empty, single-point and 2-year data render | jsdom acceptance |
| AC-F04-10 | 2-year fixture renders Trends within 1000 ms (median of three, measured) with the DOM node count reported | measured acceptance, honest numbers |
| AC-F04-11 | Loading/error/empty states everywhere; malformed rows skipped with an honest line; no console output; no network beyond `/api/health` | jsdom acceptance + source scan |
| AC-F04-12 | 375 px, 44 px, keyboard, one `h1`/one `<main>`, all text from the translation file, free text rendered as text (XSS payloads) | jsdom acceptance + source pins |

## Required Test Coverage

- Happy path: a populated plan + activities + reviews renders every screen and every 7E display.
- Boundaries: empty data (every screen's empty state), one data point (single-point charts), 2-year
  fixture, a session with no target paces, an activity with zero laps, a review with 3 pain entries
  across 2 areas and both sides, 4 challenges, a `niggle` vs `pain` boundary.
- Invalid input: malformed activity/lap/review rows, an unknown activity id, a `WeeklyReview` with
  out-of-range values (rejected, clear message).
- Failure modes: adapter read failing → error line + Retry; a chart series with a null value.
- Security/XSS: activity note, session title, review note and challenge labels with markup render as
  text; no inline handlers.
- Offline / 375 px: no network; no horizontal scroll at 375 px; targets ≥ 44 px.
- Privacy invariants: read-only screens write nothing except the activity note and the weekly review;
  no logging of health data.

## Risks / Notes

- **Size**: this is the largest card (4 screens + 7E). The developer is asked to land it in the order
  Plan → Activity detail → Strength log → Trends → 7E → weekly review card, and the dev report must
  list each screen with its commands; QA verifies in the same order.
- `B-07-07` (HomePage render body) was closed in F01; F04's Home touch is limited to the weekly review
  card and must not re-introduce render-time service construction.
- The 1 s / 2-year acceptance is measured in jsdom and reported as measured; a real phone measurement
  stays a Phase 11 hardening item if the owner wants it (DR-113).
- Pins: `/plan` copy pins and `apps/web/src` inventories are re-pinned exact/stricter under DR-111.
