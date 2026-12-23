# F04 Developer Report

## Task

F04 — 7C after-session strength review, next-morning follow-up, previous values and progress chart,
including the bound DR-92 A / AC-F04-9 stale `/reviews` copy fix (`D-07-F03-1`) and the
`B-07-11` positive `href` test tightening. Branch `phase-07-reviews`.

## Files Changed

New (`apps/web/src/reviews/strength/`, card §Scope In):

- `SessionReviewFields.tsx` — §3.3 after-session block: `strengthFeel` 1-5 (run meter's shared
  faces, starts empty), `rpe` 1-10 (descriptors from `REVIEW_TRANSLATION_EN`), `energyBefore` 1-5,
  strength challenge chips capped at 4 with an announced refusal, the shared `PainBlock` (label +
  up to 3 entries; `painLevel` derived, never typed), `NoteField` (max 200, control characters
  stripped). Also re-exports `buildStrengthReview`/`emptySessionReviewForm` for convenience.
- `followUp.ts` — pure `deriveDueFollowUps({ strengthReviews, followUps, now, timeZone }) =>
  readonly DueFollowUp[]` (`dueFrom` = local midnight of the next local day after `reviewedAt`,
  `dueUntil` = `reviewedAt` + 72 h exclusive; skips live follow-ups/tombstoned reviews, honours
  tombstoned follow-ups, oldest first, `RangeError` on invalid instant/zone), plus
  `localDateInTimeZone` and `buildNextDayFollowUp` (shared `nextDayFollowUpSchema`, local `date`,
  deterministic id).
- `FollowUpCard.tsx` — "How do your legs feel today?" with `legSoreness` 0-3 (number + shared
  soreness word) and optional area chips from `NEXT_DAY_AREAS`/shared labels; Save writes one
  `NextDayFollowUp` through the injected store, Dismiss hides locally and writes nothing, renders
  nothing when no follow-up is due/while reading/on read failure. Oldest due is shown first.
- `ExerciseChart.tsx` — hand-written inline SVG (viewBox 300×160, fluid width, no chart
  dependency), weight (kg) and reps per session ascending by date, `<title>`/`<desc>` accessible
  summary naming both series and every point, visible text legend, empty state, total on malformed
  history.
- `ExerciseHistory.tsx` — last two attempts of the same `exerciseId` (newest `reviewedAt` first),
  per-set `reps x weight kg`, `repsInReserve`, `extraSetsPossible` and `form`, with "No history
  yet"; exports `exerciseAttempts`/`exerciseSessions`.

Colocated dev tests (new, 26): `SessionReviewFields.test.tsx` (6),
`followUp.test.ts` (9), `FollowUpCard.test.tsx` (4), `ExerciseChart.test.tsx` (4),
`ExerciseHistory.test.tsx` (3).

Edited:

- `sessionForm.ts` — added `SessionReviewFormState`/`emptySessionReviewForm`/
  `isSessionReviewUntouched`/`sessionReviewFromReview`, the optional `afterSession` on
  `StrengthSessionFormState` (F03 literals without it behave exactly as before), draft persistence
  of after-session answers (fields already supported by the F01 draft schema), and
  `buildStrengthReview` (F03 exercises + F04 block, derived `painLevel`, injected clock, DR-87
  anchor, validated by `strengthReviewSchema`). `sessionFormToReview` keeps F03 behaviour and now
  composes the block when present; no F03 pure helper was changed.
- `StrengthSessionScreen.tsx` — mounts `SessionReviewFields` after the exercises, saves through
  `buildStrengthReview`, deletes the draft on success (F03 behaviour preserved), and mounts
  `ExerciseHistory` + `ExerciseChart` beside each exercise. An untouched after-session block still
  takes the F03 staged path; any touched-but-invalid block shows the schema error instead.
- `HomeReviewCards.tsx` — mounts `FollowUpCard` below the pending card (same services seam).
- `ReviewsPage.tsx` — removed the stale `reviewsPage.strengthPending` `<p>` (DR-92 A) and mounts
  `FollowUpCard` below the flow. One `h1`, `intro`, pending list and `?review=`/`?strength=` routing
  unchanged.
- `translation.ts` — removed the single authorised key `reviewsPage.strengthPending`; added only
  additive frozen groups `afterSession`, `followUp`, `strengthHistory`, `exerciseChart`. No existing
  key renamed/re-valued/re-typed, no shared enum label duplicated, no second chrome file.
- `HomeReviewCards.test.tsx` — added the follow-up mount/order pin (16 → 17 tests).
- `pages.test.tsx` — `ReviewsPage` paragraph count 2 → 1, `/later phase/` arm scoped (Home still
  asserts its `HomePage.tsx:108` overview line; `/plan`, `/settings`, not-found unchanged), `/reviews`
  asserts `reviewsPage.intro` and no `later phase`, and the old `:215` textContent negative became a
  positive href assertion for both `/reviews?review=<id>` and `/reviews?strength=<id>` (`B-07-11`).
- Report: this file.

Not changed: `tests/**` (QA-owned F04 suite untouched), `packages/**`, `HomePage.tsx`
(see Known Gaps 3), route tree/nav, dependencies, lockfile, configs. No `console.`, no network, no
HTML sink, no `any`.

## How To Run

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
env -u NODE_ENV pnpm test
NODE_ENV=production pnpm test
pnpm format:check
pnpm build
npx vitest run --config tests/phase-07/vitest.config.ts f03-strength-logging
node --test --test-concurrency=1 tests/phase-07/f03-strength-logging/*.test.mjs
```

## Commands Run

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Done in 501ms` |
| `pnpm lint` | PASS | no output |
| `pnpm typecheck` | PASS | `apps/web` + 7 workspace packages — 8 `Done` |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 112 passed (112)` / `Tests 2607 passed (2607)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 112 passed (112)` / `Tests 2607 passed (2607)` |
| `pnpm format:check` | PASS | `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `precache 8 entries (973.39 KiB)` / `Done` |
| `npx vitest run --config tests/phase-07/vitest.config.ts f03-strength-logging` | PASS | `11 passed (11)` / `49 passed (49)` — F03 suite green unedited |
| `... f01-review-data-seam f02-run-review` | PASS | `13 passed (13)` / `97 passed (97)` |
| `node --test tests/phase-07/f01,f02 node guards + tests/f04/source-guards` | PASS | `# tests 49 / # pass 49 / # fail 0` |
| `node --test tests/phase-07/f03-strength-logging/*.test.mjs` | **1 stale QA pin** | `# tests 16 / # pass 15 / # fail 1` — see Known Gaps 1 |
| `node --test tests/f03/routes.test.mjs` | **1 stale QA pin** | `# tests 22 / # pass 21 / # fail 1` — see Known Gaps 2 |

## Assumptions / Recorded Defaults

1. **Follow-up window from `reviewedAt`** (card §Risks): `dueFrom` is local `00:00` of the local
   calendar day after `reviewedAt`'s local date in the injected zone; `dueUntil` is `reviewedAt` +
   72 h, exclusive (`now >= dueUntil` is not due, `now >= dueFrom && now < dueUntil` is due).
   Verified across a month end and a leap day.
2. **NextDayFollowUp build**: `date` is the local date of the injected `now`; `areas` is omitted when
   empty; a deterministic ULID derived from the review id (no randomness/clock); schema refusals do
   not repair values.
3. **Follow-up card** shows the oldest due review only; Save removes it from the local due list and
   calls `onSaved`, Dismiss hides it locally with zero writes; read failures render nothing because
   the Home card owns the one honest unavailable line.
4. **History attempts**: any live review whose exercise entry is not skipped and has at least one
   set; last two by `reviewedAt`/`updatedAt`/id; sets sorted by `setNo`; `4` reps-in-reserve shown
   as "4 or more" and `3` extra sets as "3 or more" (existing chrome strings); `form` via
   `REVIEW_TRANSLATION_EN.strengthForm`.
5. **Chart aggregation**: per session, max weight and max reps over the completed sets (falling back
   to all usable sets when none is marked `done`, so unconfirmed fixture rows still plot); sessions
   with an invalid date or no usable sets are skipped; dates ascending left-to-right; distinct
   marker shapes (circle vs square/dashed line) plus text labels and `<title>`/`<desc>` so nothing
   is colour-only.
6. **Save split**: the after-session answers are carried in the existing draft schema fields
   (already present in `draft.ts`, no draft schema edit). A completely untouched block keeps the F03
   staged behaviour; touched-but-invalid (e.g. Pain with no entry, note > 200, challenge > 4)
   surfaces the schema error and writes nothing.
7. **Labels**: `legSoreness`, `nextDayAreas`, `strengthChallenges`, `feltStrength`, `strengthForm`
   and RPE descriptors all come from `REVIEW_TRANSLATION_EN`; no enum label was copied into a
   component or a new chrome key.

## Known Gaps / Stale Pins (QA-owned, not edited)

1. **`tests/phase-07/f03-strength-logging/f03-source-pins.test.mjs` — module list pin.**
   F04 legitimately adds five production modules under `reviews/strength/`. Before:
   `['ExerciseCard.tsx','StrengthSessionScreen.tsx','sessionForm.ts','templates.ts']` → After:
   `['ExerciseCard.tsx','ExerciseChart.tsx','ExerciseHistory.tsx','FollowUpCard.tsx',
   'SessionReviewFields.tsx','StrengthSessionScreen.tsx','followUp.ts','sessionForm.ts',
   'templates.ts']`. Exact additive set; `deepStrictEqual` should be kept. Evidence:
   `# tests 16 / # pass 15 / # fail 1` (only this pin).
2. **`tests/f03/routes.test.mjs:165-176` — `/reviews` arm (DR-88/DR-92 pre-authorised QA re-pin).**
   The test still asserts `/later phase/i` for every route including `/reviews`; the stale sentence
   is now removed per AC-F04-9. `/`, `/plan`, `/settings`, not-found and the route/nav pins stay
   byte-identical. Evidence: `# tests 22 / # pass 21 / # fail 1`.
3. **`B-07-07` (`HomePage.tsx:78` browser services in render body) not moved.** DR-91 B names F04 as
   owner, but the F04 card's Allowed Files do **not** include `apps/web/src/routes/HomePage.tsx`
   (nor `HomePage.test.tsx`), so F04 edited only its allowed files. The card's Scope In says
   `HomeReviewCards.tsx`; if the PM wants `B-07-07` closed here, add `HomePage.tsx` to Allowed
   Files in a card amendment.
4. **`tests/phase-07/f04-strength-review-followup/**`** is QA-owned and was left untouched.
5. **Build precache grew** from 956.11 KiB to 973.39 KiB with the new UI; stays a phase-end
   re-pin/backlog note (`B-07-09` class), not a command failure.
6. **F03 suite green unedited:** `f03-strength-logging` 49/49 under the phase-07 Vitest runner;
   the only F03 failure is the static module-list pin above (Known Gaps 1). F01+F02 97/97 and the
   F04 source guard 49/49 combined pass.

## Safety-Critical Code To Review (QA)

- `followUp.ts` — `deriveDueFollowUps`: `now`/`timeZone`/`reviewedAt` validated as UTC instants and
  an IANA zone (`RangeError`, never a fallback); boundary `dueFrom` inclusive / `dueUntil` exclusive;
  no mutation; tombstoned follow-up does not suppress, tombstoned review does not appear.
- `FollowUpCard.tsx` — no write without a valid `legSoreness`; Dismiss has zero store calls; read
  failure renders nothing and never echoes/logs the storage error; store rejection shows one
  translated line and keeps the card.
- `SessionReviewFields.tsx` — starts empty, challenge refusal is announced and never mutates the
  list, pain entries are never turned into a typed `painLevel`, note strips control characters and
  renders as text.
- `sessionForm.ts` — `buildStrengthReview` never returns a schema-invalid record, never invents an
  after-session value, and out-of-range/duplicate values reach `strengthReviewSchema` untouched.
- `StrengthSessionScreen.tsx` — draft deletion only after a successful save; staged path still
  writes nothing; history/chart render only through the injected review data, no store/network/log.
- All new modules: no `console.`, no network, no `innerHTML`/`dangerouslySetInnerHTML`, no
  `localStorage`/`indexedDB`, no `any`, no wall-clock `new Date()`/`Date.now()`/`Math.random()`.
