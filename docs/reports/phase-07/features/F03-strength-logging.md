# F03 — 7C strength session logging (templates A/B/C, sets, skip, per-exercise answers)

## Goal

Build Review spec §3.1-§3.2: a session screen from templates A/B/C with each exercise prefilled from the
last session (else the template), tap-to-confirm sets with editable reps and weight, add/remove a set,
skip an exercise with a reason, and the two-question effort block plus form, difficulty and optional joint
discomfort — with draft autosave, late review and edit behaviour identical to the run review. The
after-session review, follow-up card and chart are F04.

## Spec References

- Review spec §1.6, §3.1, §3.2, §4, §5 (`StrengthExerciseReview`, `StrengthSet`, `StrengthSession`),
  §7C (prompt + acceptance), build plan Appendix D (template content + loading phases).
- DR-83, DR-84, DR-87 (template library + prefill order), DR-86 (draft/save), DR-88.

## Requirements

- REQ-F03-1: `STRENGTH_TEMPLATES` covers A, B and C from Appendix D with stable slug `exerciseId`s, English
  names, planned sets/reps and `plannedWeightKg: null`; frozen; no duplicate ids; every id usable by the
  shared `strengthExerciseReviewSchema`.
- REQ-F03-2: The session screen resolves its template from the planned session's `strengthTemplate`
  (`'A'|'B'|'C'`), defaulting to a visible A/B/C picker when there is none; the review stores the chosen
  `template`.
- REQ-F03-3: Prefill per exercise: last non-deleted `StrengthReview` containing that `exerciseId` → its last
  completed set's `reps`/`weightKg`; else template `plannedReps` with an **empty** weight input. Planned
  values stay visible as `planned N x R @ W kg` when known.
- REQ-F03-4: Set rows: tap-to-confirm toggles `done`; `reps` and `weight` are editable per set; a set cannot
  be confirmed while its weight field is empty or non-numeric; `setNo` renumbers 1..n after add/remove;
  add and remove a set are both available up to the schema ceiling (20).
- REQ-F03-5: Skip exercise: choosing a reason (`pain`, `no_equipment`, `time`, `tired`, `other`) marks the
  exercise `skipped` and persists `skipReason`; a skipped exercise hides its sets/effort block and clears
  them on save; un-skipping restores the previous values.
- REQ-F03-6: Per-exercise effort block: `repsInReserve` 0-4 (4 = "4 or more"), `extraSetsPossible` 0-3
  (3 = "3 or more"), `form` (clean/ok/breaking_down), `difficulty` (easier/as_expected/harder), optional
  joint discomfort (area from the pain list + severity 0-10). `repsInReserve`/`extraSetsPossible` are
  **disabled until at least one set is `done`** (shared schema refuses otherwise) with a visible reason.
- REQ-F03-7: Draft autosave/restore/edit reuse the F01 store and `reviewDraftSchema`: one draft per
  `strength:<id|adhoc>` target, restored after unmount, deleted after save; reopening a saved
  `StrengthReview` prefills the screen and keeps `id`/`createdAt` while advancing `updatedAt`.
- REQ-F03-8: Accessibility/layout: every control labelled, ≥ 44 px, keyboard operable, state announced
  (`aria-pressed` on confirm/skip), never color-only; 375 px with no fixed width > 320 px; no horizontal
  scroll; wording from `REVIEW_TRANSLATION_EN`/`REVIEW_UI_EN`.
- REQ-F03-9: A three-exercise session is completable in **about a minute** — interaction count pinned
  (taps to confirm three sets of three exercises + the two quick answers + Save ≤ 40 taps).
- REQ-F03-10: `/reviews?strength=<id>` opens this session; the F02 pending list links strength sessions here.

## Scope In

- New: `apps/web/src/reviews/strength/{templates.ts,sessionForm.ts,StrengthSessionScreen.tsx,ExerciseCard.tsx}`
  (+ colocated tests).
- Edit: `apps/web/src/routes/ReviewsPage.tsx` (route the strength query to this screen).
- QA: `tests/phase-07/f03-strength-logging/**` + fixtures.

## Scope Out

- After-session fields (`strengthFeel`, `rpe`, `energyBefore`, challenges, pain, note), follow-up card,
  history/chart (F04). Run review (F02). Readiness/rules/advice (7D/7E), Phase 9 Strength log screen, any
  `packages/**` edit, new route/nav, new dependency.

## Interface Contract

- `STRENGTH_TEMPLATES: Record<StrengthTemplate, StrengthTemplateSpec>` where
  `StrengthTemplateSpec = { template; exercises: readonly { exerciseId; name; plannedSets; plannedReps;
  plannedWeightKg: null }[] }`; `templateExercises(template)`.
- `prefillExercises(input: { template; lastReviews; }) => readonly StrengthExerciseReview[]` — pure.
- `sessionFormToReview(input: { form; session; previous?; now; timeZone; dueInstant }) => { review:
  StrengthReview | null; errors }` — validates with `strengthReviewSchema`; F04 supplies the after-session
  fields, F03 saves a review with the F04 fields still absent **only if the schema accepts its own shape**
  (otherwise F03 stages the form and F04 owns the save — see Risks).
- `canRecordEffort(exercise) => boolean`; `toggleSetDone(set)`; `addSet(sets)`; `removeSet(sets, setNo)`;
  `skipExercise(exercise, reason | null)` — pure.

## Allowed Files

- `apps/web/src/reviews/strength/templates.ts`, `templates.test.ts`, `sessionForm.ts`, `sessionForm.test.ts`,
  `StrengthSessionScreen.tsx`, `StrengthSessionScreen.test.tsx`, `ExerciseCard.tsx`, `ExerciseCard.test.tsx`
- `apps/web/src/routes/ReviewsPage.tsx`
- `apps/web/src/reviews/translation.ts` — **additive keys only** (DR-89 C: template picker, sets/reps/weight,
  confirm/skip/effort labels, save/error copy). No existing key renamed, removed, re-typed or re-valued; no
  enum label duplicated (`REVIEW_TRANSLATION_EN` stays the only option-label source); no second chrome file;
  `formatReviewUi` for any interpolated value (exercise names).
- `docs/reports/phase-07/features/F03-strength-logging-dev-report.md`
- QA-owned: `tests/phase-07/f03-strength-logging/**`, `tests/fixtures/phase-07/**`, plus the DR-88
  pre-authorized pins only if this feature breaks them, **plus `tests/f04/source-guards.test.mjs` only if this
  feature adds another `apps/web/src/reviews/**` zod importer (DR-89 A.4: exact additive set,
  `deepStrictEqual` kept, before → after reported)**.

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F03-1 | Templates A/B/C match Appendix D (exercise counts, sets, reps); ids unique and slug-shaped; spec frozen | unit |
| AC-F03-2 | Template resolved from `strengthTemplate`; picker shown when absent; the chosen value is stored | render |
| AC-F03-3 | Prefill from the last review when present, else template reps with empty weight; planned values shown | unit + render |
| AC-F03-4 | Confirm/edit: `done` toggles, edited reps/weight persist, an empty weight blocks confirm, add/remove renumbers `setNo` | render |
| AC-F03-5 | Skip with each of the five reasons sets `skipped`+`skipReason` and clears sets; un-skip restores | render + schema |
| AC-F03-6 | `extraSetsPossible`/`repsInReserve` disabled with no `done` set (with a visible reason), enabled after one; both bounds 0-4 / 0-3 exact | render + schema |
| AC-F03-7 | Joint discomfort optional; area from `BODY_AREAS` + severity 0-10; `null` when untouched | render |
| AC-F03-8 | Draft written on every change, restored after remount, deleted on save; saved review editable with `updatedAt` advanced | render + fake store |
| AC-F03-9 | Interaction count for a three-exercise session pinned ≤ 40 and named in the test | render + counter |
| AC-F03-10 | 375 px / 44 px / keyboard / no color-only / labels from the translation files | structural assertions |
| AC-F03-11 | `?strength=` renders the session; no route or nav change | render + source pin |

## Required Test Coverage

- happy path (confirm planned sets, save), boundaries (`repsInReserve` 0 and 4, `extraSetsPossible` 0 and 3,
  zero done sets, 20-set ceiling, weight 0 and 500), invalid input (non-numeric weight, unknown template,
  unknown exercise id), failure modes (store rejection keeps the draft and shows a message), security/XSS
  (exercise name/note as text), 375 px/offline, privacy (no logging, no network).

## Risks / Notes

- **Save split with F04**: the shared `strengthReviewSchema` requires `strengthFeel`, `rpe`, `challenges` and
  `painLabel`. F03 therefore **stages** a schema-valid `StrengthExerciseReview[]` + draft and F04 owns the
  record write (after-session fields). If F03 can save a partial record without weakening the schema it may,
  but it must not invent nullable after-session fields — the schema is not editable in this phase.
- Weights start empty by decision (DR-87): the first session needs one numeric weight per confirmed set.
- Template content is PM-owned data from Appendix D — not a new schema, no `packages/**` edit.
- Keep the effort block generic so F04 can reuse the same chips/scales for the session-level questions.

## Amendment Log

- **DR-89 C** (PM, F01 dev report): `apps/web/src/reviews/translation.ts` added to Allowed Files,
  **additive keys only** (F01 owns the file and its shape; its single-chrome-file and no-duplicate-enum-label
  pins stay in force). **DR-89 A.4**: `tests/f04/source-guards.test.mjs` named in the QA-owned line for an
  exact-additive zod-importer re-pin if `sessionForm.ts` adds a zod site. No REQ or AC changed.
- **DR-92** (PM, F03 gate — `D-07-F03-1`, QA note N-1): the stale `/reviews` intro line
  (`REVIEW_UI_EN.reviewsPage.strengthPending`, `ReviewsPage.tsx:52`) is **not** an F03 change; it is fixed
  in **F04** (bound, `B-07-10`) with its pins re-pinned there. No REQ or AC changed; F03 stays ACCEPT at
  rework loop 0.
