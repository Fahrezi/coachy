# F04 — 7C after-session strength review, next-morning follow-up, history + progress chart

## Goal

Close Review spec §3.2-§3.4: the after-session review (`strengthFeel`, `rpe`, `energyBefore`, challenges,
pain, note) that makes the strength record saveable, the "How do your legs feel today?" follow-up card that
appears the next day or at the next app open within 72 hours, and the per-exercise previous values plus a
small weight/reps progress chart.

## Spec References

- Review spec §1.5, §3.2, §3.3, §3.4, §4, §5 (`StrengthReview`, `NextDayFollowUp`), §7C (prompt + acceptance).
- DR-83, DR-84 (follow-up card on Home), DR-86 (store/drafts), DR-87 (translation), DR-88 (tests/pins).

## Requirements

- REQ-F04-1: After-session block per §3.3: `strengthFeel` 1-5 (same face labels as the run meter, starts
  empty), `rpe` 1-10, `energyBefore` 1-5, `challenges` chips from `STRENGTH_CHALLENGE_IDS` with **max 4**,
  the shared pain block (label + up to 3 entries, `painLevel` derived), `note` max 200 with control
  characters stripped and rendered as text.
- REQ-F04-2: Saving composes the F03 exercise payload with this block via `strengthReviewSchema`; the record
  carries `plannedSessionId`, `template`, `date`, `reviewedAt` (injected clock) and `lateByHours` from the
  DR-87 anchor; the record's draft is deleted on save.
- REQ-F04-3: Follow-up eligibility (`deriveDueFollowUps`): a follow-up is due from the **next local day**
  after a saved strength review through the end of **72 hours** after `reviewedAt`; it disappears at/after
  72 h, is skipped when a non-deleted `NextDayFollowUp` already exists for that `strengthReviewId`, and is
  ordered oldest first. Pure: `now`/`timeZone` injected, `RangeError` on an invalid instant.
- REQ-F04-4: Follow-up card — "How do your legs feel today?" with `legSoreness` 0-3 (labelled 0-3 with words)
  and optional area chips (`quads`, `hamstrings`, `glutes`, `calves`, `other`), a Save that writes a
  `NextDayFollowUp` (`strengthReviewId`, local `date`), and a dismiss that writes nothing. It renders on Home
  (below the pending card) and on `/reviews`; 44 px targets, keyboard operable, no color-only state.
- REQ-F04-5: Previous values per exercise: the last two attempts of the same `exerciseId` (reps × weight per
  set, `repsInReserve`, `extraSetsPossible`, form) shown beside each exercise with a "no history yet" state.
- REQ-F04-6: Progress chart per exercise: hand-written inline SVG (no chart dependency) plotting weight (kg)
  and reps over sessions, ascending by date, with an accessible text summary (`<title>`/`<desc>` or a
  visually-hidden table), an empty state, and no fixed width > 320 px so it fits 375 px.
- REQ-F04-7: Accessibility/language — every label from `REVIEW_TRANSLATION_EN` (option text) or
  `REVIEW_UI_EN` (chrome); no color-only meaning (chart series also labelled in text); the screen keeps its
  one `h1` on `/reviews` and adds no `h1` on Home.
- REQ-F04-8: Nothing is logged; no network call; every read goes through the F01 store.

## Scope In

- New: `apps/web/src/reviews/strength/{SessionReviewFields.tsx,followUp.ts,FollowUpCard.tsx,ExerciseChart.tsx,
  ExerciseHistory.tsx}` (+ colocated tests).
- Edit: `apps/web/src/reviews/HomeReviewCards.tsx` (mount the follow-up card),
  `apps/web/src/reviews/strength/StrengthSessionScreen.tsx` +
  `apps/web/src/reviews/strength/sessionForm.ts` (compose + save the full `StrengthReview`),
  `apps/web/src/routes/ReviewsPage.tsx` if the list needs the follow-up entry.
- QA: `tests/phase-07/f04-strength-review-followup/**` + fixtures.

## Scope Out

- Run review (F02), the F03 logging behaviour itself, readiness/rules/advice (7D/7E), the Phase 9 Trends
  charts (this chart is the §7C per-exercise one only), weekly review card, any `packages/**` edit, new
  route/nav, new dependency (no chart library), real-browser e2e.

## Interface Contract

- `<SessionReviewFields value onChange />`; `buildStrengthReview(input) => { review: StrengthReview } |
  { errors }` (F03 exercises + F04 block, validated by `strengthReviewSchema`).
- `deriveDueFollowUps(input: { strengthReviews; followUps; now; timeZone }) => readonly DueFollowUp[]` with
  `DueFollowUp = { strengthReviewId; dueFrom: string; dueUntil: string; sessionDate }`.
- `<FollowUpCard services? onSaved? />` (renders nothing when nothing is due),
  `<ExerciseChart sessions={{ date; sets; }[] exerciseId />`,
  `<ExerciseHistory reviews={…} exerciseId />`.

## Allowed Files

- `apps/web/src/reviews/strength/SessionReviewFields.tsx`, `SessionReviewFields.test.tsx`, `followUp.ts`,
  `followUp.test.ts`, `FollowUpCard.tsx`, `FollowUpCard.test.tsx`, `ExerciseChart.tsx`,
  `ExerciseChart.test.tsx`, `ExerciseHistory.tsx`, `ExerciseHistory.test.tsx`,
  `StrengthSessionScreen.tsx`, `sessionForm.ts` (compose/save only — F03 behaviour unchanged)
- `apps/web/src/reviews/HomeReviewCards.tsx` (+ its colocated test), `apps/web/src/routes/ReviewsPage.tsx`
- `apps/web/src/reviews/translation.ts` — **additive keys only** (DR-89 C: after-session block headings,
  follow-up card copy "How do your legs feel today?", soreness words, chart/history labels and their
  accessible summary text). No existing key renamed, removed, re-typed or re-valued; no enum label duplicated
  (`REVIEW_TRANSLATION_EN` stays the only option-label source); no second chrome file; `formatReviewUi` for
  any interpolated value.
- `docs/reports/phase-07/features/F04-strength-review-followup-dev-report.md`
- QA-owned: `tests/phase-07/f04-strength-review-followup/**`, `tests/fixtures/phase-07/**`, plus the DR-88
  pre-authorized pins only if this feature breaks them, **plus `tests/f04/source-guards.test.mjs` only if this
  feature adds another `apps/web/src/reviews/**` zod importer (DR-89 A.4: exact additive set,
  `deepStrictEqual` kept, before → after reported)**.

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F04-1 | After-session block fields, ranges 1-5 / 1-10, challenges cap 4, pain label+entries, note 200/sanitized | render + schema |
| AC-F04-2 | Save composes a schema-valid `StrengthReview` with derivation, `lateByHours`, injected `reviewedAt`; draft deleted | unit + fake store |
| AC-F04-3 | Follow-up matrix: 0 h (not due), next local day (due), 71 h 59 m (due), 72 h (not due), existing follow-up (not due), tombstoned follow-up (due) | unit table |
| AC-F04-4 | Follow-up card saves `legSoreness` + areas, dismiss writes nothing, renders nothing when nothing is due | render + fake store |
| AC-F04-5 | Previous values: last two attempts per exercise; "no history yet" on a first session | unit + render |
| AC-F04-6 | Chart: 0 / 1 / 3 sessions; ascending dates; weight and reps both encoded and named in text; accessible summary present | render |
| AC-F04-7 | Labels come from the translation files; no color-only encoding; 44 px / 375 px / keyboard | structural assertions |
| AC-F04-8 | No `console.`, no network, all data through the injected store | source pins |

## Required Test Coverage

- happy path (full session saved, follow-up answered), boundaries (72 h exact, next-day boundary across a
  month/leap day, soreness 0 and 3, max 4 challenges, empty history), invalid input (bad instants/zone,
  out-of-range values), failure modes (store rejection keeps the draft, chart with malformed history),
  security/XSS (note and exercise name as text), 375 px/offline, privacy (no logging).

## Risks / Notes

- The follow-up window is measured from `reviewedAt` (the review's own clock) — the only instant the record
  carries; recorded here, owner-overridable.
- **"Next morning" reading**: §3.4 says "the next morning (or the next time the app opens within 72 hours)"
  while §7C's acceptance says the card "appears the next day and not after 72 hours". Read as **from the next
  local day until 72 h after `reviewedAt`** — the reading the spec's own test pins; an open on the same
  evening does not show it. Recorded, owner-overridable.
- The chart is the smallest honest implementation: no dependency, no interaction, text summary required so it
  is never color-only.
- If F03 and F04 both edit `sessionForm.ts`, F04 is the only allowed editor of the save path — keep the F03
  pure helpers untouched and re-run the F03 suite.

## Amendment Log

- **DR-89 C** (PM, F01 dev report): `apps/web/src/reviews/translation.ts` added to Allowed Files,
  **additive keys only** (F01 owns the file and its shape; its single-chrome-file and no-duplicate-enum-label
  pins stay in force). **DR-89 A.4**: `tests/f04/source-guards.test.mjs` named in the QA-owned line for an
  exact-additive zod-importer re-pin if `followUp.ts` adds a zod site. No REQ or AC changed.
