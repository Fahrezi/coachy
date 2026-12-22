# Phase 07 Plan — reviews (7B run review UI, 7C strength logging and review UI)

## Goal

Ship the local-first review UI the owner asked for: a 15-second run review (felt strength + RPE, both
starting empty) with an optional details layer, and a strength session log/review built from templates
A/B/C with per-set confirm, per-exercise effort answers, an after-session review, a next-morning
follow-up, and a small per-exercise progress chart — all on existing Dexie storage and the Phase 2
review schemas/enums, with no network, no AI, and no new dependency. Roadmap Phase 7 is replaced by
Review spec §7; **7A is already delivered** (DR-03), so this phase is **7B + 7C only**.

## Spec Sources

- `COACH_APP_REVIEW_SPEC.md` §2 (run review fields, pain block, challenge chips), §3 (strength
  logging/review, next-morning follow-up), §4 (trigger card, quick path, drafts, edit, 375 px/44 px,
  keyboard, no color-only, one translation file), §5 (record shapes — already implemented), §6.3
  (`REVIEW_CONFIG` thresholds), §7B and §7C (prompts + acceptance), §8 (DoD lines in scope).
- **Precedence.** `COACH_APP_ROADMAP.md` (phase order) → this review spec (Phase 7 group) → build plan
  (everything else: Appendix D strength templates, Phase 9 screen inventory) → playbook (process).
- Delivered contracts reused read-only: `packages/shared/src/review/{enums,translation.en,config,pain,late,schemas}.ts`,
  `packages/shared/src/domain/{strength,plan}.ts`, `packages/storage` (`StorageAdapter`,
  `REVIEW_COLLECTION_NAMES` incl. `drafts`), `apps/web/src/import/match.ts` (`matchActivities`).
- Records written at phase start: **DR-83** (scope + card split), **DR-84** (mounting/routes),
  **DR-85** (jsdom verification), **DR-86** (data seam, drafts, save), **DR-87** (pending window,
  template library, translation split), **DR-88** (test layout, caps, pre-authorized pins), **DR-89** (F01
  flags: QA-only exact additive zod-importer re-pin in `tests/f04/source-guards.test.mjs`, QA lint/format fix
  on its own F01 assets, `translation.ts` shared additively by F02-F04).

## Scope In

- `apps/web` review data seam over the Phase 5 adapter: run reviews, strength reviews, follow-ups,
  drafts, plus read-only access to `plans` and `activities`.
- Pending-review derivation (run and strength sessions), the 7-day window and the `late` label; Home
  "Review: <session title>" card + pending badge.
- Run review screen: quick layer (`feltStrength` 1-5, `rpe` 1-10, both empty at start, Save), "Add
  details" layer (completion + reason, pain block, leg soreness, challenges max 4, tank, sleep, note),
  skipped-session path (reason only), draft autosave, later edit.
- Strength session screen: templates A/B/C per Appendix D, prefilled sets/reps/weight, confirm/edit a
  set, add/remove a set, skip exercise with reason, per-exercise `repsInReserve` 0-4, `extraSetsPossible`
  0-3, `form`, `difficulty`, optional joint discomfort; after-session `strengthFeel`, `rpe`,
  `energyBefore`, challenges, pain, note; draft autosave/late/edit.
- Next-morning follow-up card (`legSoreness` 0-3 + area chips) shown next day or at the next app open
  within 72 h; previous values and a per-exercise weight/reps progress chart.
- 375 px layout, ≥ 44 px tap targets, keyboard operability, no color-only meaning, all text from the
  translation files (DR-87).

## Scope Out

- **7D** derived signals and rules R15-R22, `readiness` updates, strength adjustments (DR-02 → Phase 8).
- **7E** dashboard/Trends/pain map/challenge charts/Advice tab, weekly review card (Phase 9).
- Demo reviews (Phase 11), AI coach and snapshots (M3), Strava (Phase 15), Drive/Calendar, network,
  server, `db/`, `templates/`, `scripts/`.
- **Any change to `packages/shared/**` or `packages/storage/**`** (DR-83): schemas, enums, translation
  text, thresholds and the Dexie schema are consumed as delivered. A genuine gap → stop and report.
- Route tree or nav expansion, `PlanPage.tsx` changes, real-browser e2e (Phase 9, `B-06-11`), new
  runtime/dev dependency, chart library, i18n library, mutation testing, per-feature clone.

## Feature List

| Id | Feature | Allowed files (see card for the exact list) | Depends on |
|---|---|---|---|
| F01 | Review data seam, draft records, pending derivation, Home pending card + badge | `apps/web/src/reviews/{store,draft,pending,services.tsx,translation,HomeReviewCards}.ts*`, `routes/HomePage.tsx`, colocated tests | none |
| F02 | 7B run review flow on `/reviews` (quick + details + pain + skipped + draft/edit) | `apps/web/src/reviews/run/*`, `apps/web/src/reviews/components/*`, `routes/ReviewsPage.tsx` | F01 |
| F03 | 7C strength session logging (templates A/B/C, sets, skip, per-exercise answers) | `apps/web/src/reviews/strength/{templates,sessionForm,StrengthSessionScreen,ExerciseCard}.ts*`, `routes/ReviewsPage.tsx` | F01 |
| F04 | 7C after-session review, next-morning follow-up, previous values + progress chart | `apps/web/src/reviews/strength/{SessionReviewFields,followUp,FollowUpCard,ExerciseChart,ExerciseHistory}.ts*`, `reviews/HomeReviewCards.tsx` | F02, F03 |

Both screens are independent, which is why the phase uses **4 cards** (execution rules cap) rather
than 3: one card per screen would have broken the small-card rule.

## Interface Contracts

- `ReviewServices` (DR-86): `{ store: ReviewStore; now: () => string; timeZone: string }` + provider/hook;
  browser wiring lazily built; missing provider throws.
- `ReviewStore`: `listRunReviews(): Promise<RunReview[]>` · `saveRunReview(review: RunReview)` ·
  `listStrengthReviews()` · `saveStrengthReview(review: StrengthReview)` · `listFollowUps()` ·
  `saveFollowUp(followUp: NextDayFollowUp)` · `listDrafts(): Promise<ReviewDraft[]>` ·
  `saveDraft(draft: ReviewDraft)` · `deleteDraft(id: string)` · `listPlans(): Promise<Plan[]>` ·
  `listActivities(): Promise<Activity[]>` — every method one adapter call, rejections propagate.
- `ReviewDraft` (DR-86): ULID envelope (`recordBaseShape`, `schemaVersion: 1`) + `targetKey`
  (`run:<id|adhoc>`, `strength:<id|adhoc>`), `kind`, sanitized partial `form`; one row per `targetKey`.
- `derivePendingReviews(input: { sessions; runReviews; strengthReviews; now; timeZone }) =>
  readonly PendingReview[]` with `PendingReview = { plannedSessionId, title, kind: 'run'|'strength',
  sessionDate, dueInstant, lateByHours, isLate }`, ordered by `dueInstant` desc then id (DR-87 anchors,
  `REVIEW_CONFIG` windows, reviewed sessions excluded).
- `zonedInstantFromLocalDate(date: LocalDate, time: '00:00'|'12:00', timeZone: string): string` — pure,
  `Intl`-based two-pass, `RangeError` on an invalid date or zone.
- Run form mapping: `buildRunReview(form, ctx) => RunReview | { errors }` — fills `painLevel` with
  `derivePainLevel`, `lateByHours` with `computeLateByHours(dueInstant, now)`, `activityId` from
  `matchActivities(...).activityIds[0] ?? null`, then validates with `runReviewSchema`.
- `STRENGTH_TEMPLATES: Record<'A'|'B'|'C', StrengthTemplateSpec>` (Appendix D; `plannedWeightKg: null`),
  prefill last-review-first (DR-87).
- `REVIEW_UI_EN` (chrome) + `REVIEW_TRANSLATION_EN` (every option label; no second copy).

## Acceptance-to-Test Map

| Phase acceptance criterion (spec) | Feature | Test or command |
|---|---|---|
| 7B: quick review in ≤ 6 taps / < 15 s scripted | F02 | jsdom tap/event counter pinned in the test name |
| 7B: Save disabled until both required fields set | F02 | disabled-state assertions on empty/partial/full |
| 7B: "Pain" without area+severity blocks Save | F02 | blocked-save + no record written |
| 7B: note with a `<script>` tag renders as text | F02 | `textContent` assertion + no `innerHTML` |
| 7B: closing/reopening restores the draft | F02 | unmount → remount from the same fake store |
| 7B: skipped session saves with only a reason | F02 | schema-valid record, `feltStrength`/`rpe` null |
| 7B: Home card + badge, 7-day window, `late` after 12 h | F01 | window boundary matrix on `derivePendingReviews` |
| §4: 375 px, 44 px, keyboard, no color-only, translated labels | F01-F04 | class/aria/label assertions per feature |
| 7C: three-exercise session in about a minute | F03 | interaction count pinned (DR-85) |
| 7C: prefilled values editable | F03 | prefill + edit assertions |
| 7C: `extraSetsPossible` blocked until a set is done | F03 | disabled until `done: true`, schema also refuses |
| 7C: follow-up next day, not after 72 h | F04 | eligibility matrix at 0 h/23 h/24 h/71 h/72 h/73 h |
| 7C: chart shows logged history | F04 | SVG point/coordinate assertions over 3 sessions |
| §1/§5: drafts, edit with `updatedAt`, schema-validated saves | F01-F04 | store round-trip + schema parse |
| No network/AI/new dep, no package edit | all | source pins + `git diff --stat` in the gate |

## QA Test Authoring (per execution rules)

- Layout `tests/phase-07/<fNN>-<slug>/**`, fixtures `tests/fixtures/phase-07/**`; caps ≤ 50 Vitest
  acceptance tests and ≤ 15 `node --test` guard files per feature; no mutation, no timezone matrix, no
  per-feature clone; feature suite + directly affected tests only.
- Pre-authorized pins are enumerated in **DR-88** (Home/Reviews placeholder copy in
  `tests/f03/routes.test.mjs`, `tests/f06/component.test.mjs`, the two probe tables, and the dev-owned
  `pages.test.tsx`/`HomePage.test.tsx`/`source-scan.test.ts`), extended by **DR-89** (the exact additive
  zod-importer re-pin in `tests/f04/source-guards.test.mjs` for `apps/web/src/reviews/draft.ts` and any
  further `apps/web/src/reviews/**` zod site, plus QA's own lint/format clean-up of its F01 assets). Exact and
  additive/stricter only; stale pins are listed in the feature report and re-pinned once at the phase end.
- Real-browser e2e stays Phase 9 (`B-06-11`); `B-06-11` is extended with these two screens at the phase
  gate.

## Risks

- **jsdom, not a browser** (DR-85): tap/44 px/offline claims are asserted structurally (DOM + class/aria
  pins), so a real pointer/visual pass is Phase 9 work — recorded, not waived.
- **Spec's "15 s / 60 s scripted time"** cannot be measured honestly in jsdom → interaction counts;
  the wall-clock claim is carried to Phase 9 (`B-06-11`).
- **Pending anchor is spec-silent** (no session time in `PlannedSession`): DR-87 noon anchor is a
  recorded default and must be replaced when Phase 9/10 introduce real session times.
- **Strength weights start empty** (no owner weight exists): a set cannot be confirmed without a weight,
  so a first-ever session needs one numeric entry per set — an accepted friction, noted for the owner.
- Draft rows in a generic `drafts` table are validated by a **web-local** schema; a malformed row must
  fail closed (restore nothing) rather than crash the screen.
- Scope creep risk: 7D/7E surfaces (readiness, advice, Trends, pain map, weekly review) are explicitly
  out; any temptation to render them goes to `docs/reports/backlog.md`.

## Owner Decisions Needed

None to start. Recorded defaults DR-83 … DR-88 are presented for accept/override at the **phase gate**
(recommended: accept as recorded). Two items deserve the owner's eye there: DR-87's noon anchor for a
session's review window, and DR-85's jsdom-instead-of-Playwright reading of §7B/§7C.
