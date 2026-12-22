# F01 — Review data seam, draft records, pending derivation, Home pending card

## Goal

Stand up the one seam between the review UI and local storage, the draft/autosave record shape, the
pending-review derivation that decides what the Home card shows, and the Home "Review: <title>" card with
its pending badge — so F02 and F03 only build forms. Nothing here is visible on `/reviews` yet.

## Spec References

- Review spec §1.3, §1.4, §4 ("Trigger", "Draft autosave", "Mobile first", "Language"), §5 (`RunReview`,
  `StrengthReview`, `NextDayFollowUp`, `drafts`), §6.3 (`REVIEW_CONFIG.lateReviewMaxDays = 7`,
  `lateAfterHours = 12`).
- DR-03 (7A already delivered), DR-83 (scope), DR-84 (mounting), DR-86 (seam/drafts), DR-87 (noon anchor,
  translation split), DR-88 (tests/pins).

## Requirements

- REQ-F01-1: `ReviewServices` seam with an injected `ReviewStore`, `now` and `timeZone`; a missing provider
  throws; browser wiring built lazily (no IndexedDB on import).
- REQ-F01-2: `ReviewStore` exposes exactly the eleven methods of the plan's Interface Contracts, each a
  single `StorageAdapter` call on the matching collection; adapter rejections propagate unchanged; nothing
  is logged.
- REQ-F01-3: `ReviewDraft` strict zod schema (ULID envelope, `targetKey`, `kind`, sanitized partial form);
  one draft per `targetKey`, resolved by scan; a malformed row fails closed (`null`, no crash).
- REQ-F01-4: `zonedInstantFromLocalDate(date, time, timeZone)` pure and two-pass `Intl`; `RangeError` on an
  invalid date or unknown zone; no `Date.now()`.
- REQ-F01-5: `derivePendingReviews` implements DR-87: pending from local `00:00` of the session date,
  available for `lateReviewMaxDays` (7), excluded once a run **or** strength review exists for that
  `plannedSessionId` (tombstones ignored), future sessions excluded, `isLate` from the noon anchor +
  `lateAfterHours` (12, exactly 12 is **not** late), ordered `dueInstant` desc then id; run vs strength by
  `slot === 'strength'`; `RangeError` on an invalid `now`/zone; never mutates input.
- REQ-F01-6: Home renders `Review: <session title>` for every pending session with a pending badge whose
  accessible name reports the count, a `late` text label (never color-only), and a link into
  `/reviews?review=<id>` or `?strength=<id>`; card copy from `REVIEW_UI_EN`; tap targets ≥ 44 px; empty
  state renders nothing but an honest "No reviews pending" line; the page keeps one `h1` and its health
  probe.
- REQ-F01-7: `REVIEW_UI_EN` is the only new English file; every option label comes from
  `REVIEW_TRANSLATION_EN` (no second copy of an enum label, ids only).
- REQ-F01-8: review notes are rendered as text and never logged (`console.` stays 0 in `apps/web/src`).

## Scope In

- New: `apps/web/src/reviews/{store.ts,draft.ts,pending.ts,services.tsx,translation.ts,HomeReviewCards.tsx}`
  and colocated tests.
- Edit: `apps/web/src/routes/HomePage.tsx` (mount the cards; keep contract), `HomePage.test.tsx`,
  `pages.test.tsx` (dev-owned pins), `apps/web/src/source-scan.test.ts` (additive entries).
- QA: `tests/phase-07/f01-review-data-seam/**`.

## Scope Out

- The run review form (F02), strength screens (F03/F04), `/reviews` page body, readiness/rules (7D),
  dashboard/Trends (7E), any `packages/**` edit, route/nav change, new dependency, `PlanPage.tsx`.

## Interface Contract

- `ReviewServices`, `ReviewStore`, `ReviewDraft`, `draftTargetKey(kind, plannedSessionId)`,
  `derivePendingReviews`, `PendingReview`, `countPendingReviews`, `zonedInstantFromLocalDate`, `REVIEW_UI_EN`,
  `<HomeReviewCards services?: ReviewServices>`.
- Draft `targetKey` grammar: `run:<ulid>` | `run:adhoc` | `strength:<ulid>` | `strength:adhoc`; drafts are
  per target, never per field.

## Allowed Files

- `apps/web/src/reviews/store.ts`, `draft.ts`, `pending.ts`, `services.tsx`, `translation.ts`,
  `HomeReviewCards.tsx` (+ `.test.ts`/`.test.tsx` beside them)
- `apps/web/src/routes/HomePage.tsx`, `apps/web/src/routes/HomePage.test.tsx`,
  `apps/web/src/routes/pages.test.tsx`, `apps/web/src/source-scan.test.ts`
- `docs/reports/phase-07/features/F01-review-data-seam-dev-report.md`
- QA-owned: `tests/phase-07/f01-review-data-seam/**`, `tests/fixtures/phase-07/**`, plus the DR-88
  pre-authorized pin edits only if this feature breaks them, **plus `tests/f04/source-guards.test.mjs`
  (DR-89 A: exact additive zod-importer re-pin — `apps/web/src/reviews/draft.ts` added to the four-path
  exact set, `deepStrictEqual` kept)**.
- QA also fixes its own F01 test assets so `pnpm lint` and `pnpm format:check` exit 0 (DR-89 B; the
  control-character coverage stays, only its spelling may change). No `tests/f01`/`f05`/`f07` edit.

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F01-1 | Seam wiring: a fake store drives the cards; a missing provider throws; importing the module opens no DB | unit + render test |
| AC-F01-2 | Store maps each method to one adapter call on the right collection; a rejection propagates by identity | fake adapter |
| AC-F01-3 | Draft round-trip: save → list → restore; one row per `targetKey`; 200-char/control-char sanitation; malformed row → `null` | schema + store tests |
| AC-F01-4 | `zonedInstantFromLocalDate`: Jakarta/UTC/Kathmandu noon, DST-zone edges, leap day, invalid date/zone → `RangeError` | table test |
| AC-F01-5 | Pending matrix: today, 1 day ago (late), exactly 7 days, 7 days + 1 s (gone), reviewed (gone), tombstoned review (still pending), strength vs run kind, ordering | table test |
| AC-F01-6 | Card renders title + badge count + `late` label + correct link; nothing when empty; 44 px classes; no color-only state | render test |
| AC-F01-7 | Every rendered label exists in `REVIEW_TRANSLATION_EN`/`REVIEW_UI_EN`; no literal enum label in a component | source pin + render |
| AC-F01-8 | `console.` count 0 in `apps/web/src`; a `<script>` title from a plan renders as text | source pin + render |

## Required Test Coverage

- happy path, boundaries (7 days, exactly 12 h, exactly 0), invalid input (bad dates/zones/`now`, malformed
  draft rows), failure modes (adapter rejection, missing provider), security/XSS (title/note as text),
  375 px + offline structure (no fixed width > 320 px, no network call), privacy (no logging, Dexie-only).

## Risks / Notes

- The noon anchor is a recorded default (DR-87) — one function, owner-overridable.
- `PlannedSession` carries no time and strength sessions have no distance: the card must not imply a
  session was "missed"; it only asks for a review.
- Keep `HomePage.tsx` edits to a mount + import so the Phase 01/05/06 page pins stay narrow (DR-88).

## Amendment Log

- **DR-89** (PM, after the F01 dev report, before the QA round; no REQ/AC changed): the QA-owned line gains
  `tests/f04/source-guards.test.mjs` for an exact-additive zod-importer re-pin (Known Gap 1), QA fixes its own
  `tests/phase-07/f01-review-data-seam/**` lint/format reds (Known Gap 2), and
  `apps/web/src/reviews/translation.ts` is declared **shared additively** with F02-F04 (Known Gap 3) — F01
  still creates it, owns its shape, and its single-chrome-file pins stay in force.
