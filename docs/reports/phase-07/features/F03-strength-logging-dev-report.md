# F03 Developer Report

## Task

F03 — 7C strength session logging (templates A/B/C, sets, skip, per-exercise answers, draft/late/edit)
(`docs/reports/phase-07/features/F03-strength-logging.md`: REQ-F03-1..10, AC-F03-1..11; DR-83..89).
Branch `phase-07-reviews`.

## Files Changed

New (`apps/web/src/reviews/strength/`, card §Scope In):

- `templates.ts` — `STRENGTH_TEMPLATES` (A/B/C, Appendix D, frozen end to end), `StrengthTemplateSpec`,
  `StrengthTemplateExercise`, `STRENGTH_TEMPLATE_IDS`, `templateExercises`, `isStrengthTemplate`,
  `findTemplateExercise`, `exerciseName`.
- `sessionForm.ts` — pure form ↔ record seam: `prefillExercises`, `sessionFormToReview`,
  `buildStrengthDraft`, `canRecordEffort`, `isSetConfirmable`, `toggleSetDone`, `addSet`, `removeSet`,
  `skipExercise`, `markExerciseSkipped`, `exerciseReviewFromForm`, `sessionExercisesFromForm`,
  `strengthFormFromReview`, `strengthFormFromDraft`, `exerciseFormFromReview`, `setFormFromReview`,
  `isAfterSessionOnly`, `strengthDueInstant`, `isValidReps`, `isValidWeight`, `emptyStrengthForm`,
  `AFTER_SESSION_FIELD_PATHS`, `MAX_SETS_PER_EXERCISE`, types `StrengthSetForm`, `StrengthExerciseForm`,
  `JointDiscomfortForm`, `StrengthSessionFormState`, `StrengthReviewBuildInput/Result`, `StrengthSkipReason`.
- `ExerciseCard.tsx` — one exercise: planned line, sets (reps/weight inputs, confirm toggle, remove),
  add set, skip control + five reasons + un-skip, effort block (reps in reserve, extra sets, form,
  difficulty, joint discomfort).
- `StrengthSessionScreen.tsx` — the session screen mounted on `/reviews?strength=<id>`.

Colocated tests (dev-owned): `templates.test.ts` (8), `sessionForm.test.ts` (21),
`ExerciseCard.test.tsx` (8), `StrengthSessionScreen.test.tsx` (11) — 48 tests.

Edited:

- `apps/web/src/reviews/translation.ts` — **additive only**: one new `strengthSession` group on
  `ReviewUiEn` + `REVIEW_UI_EN` (31 keys). No existing key renamed, removed, re-typed or re-valued;
  no second chrome file; every option label still comes from `REVIEW_TRANSLATION_EN`; every
  interpolated value goes through `formatReviewUi`. F01's `'No reviews pending'`/`'Review: {title}'`
  pins and F02's `'Add details'`/`'Save'` pins untouched.
- `apps/web/src/routes/ReviewsPage.tsx` — the pending list links strength sessions to
  `/reviews?strength=<plannedSessionId>` (with the `late` word), and `?strength=<id>` opens the
  strength screen. The run/strength lookup is now one `ReviewRoute` + `isOpenToReview(kind)` (same
  rules: a live review of that kind stays editable, an unreviewed session only while the DR-87
  window lists it; wrong-kind, foreign and closed-window ids still render the existing honest line
  and no form). Route table, nav array and page count byte-identical; `ReviewsPage` still carries
  the one `h1`; the intro `reviewsPage.strengthPending` line is unchanged (see Known Gaps 3).
- Report: this file.

Not changed: `tests/**`, `packages/**`, `apps/web/src/routes/pages.test.tsx` (its F02 pins still
pass: they assert `textContent`, and `strength=` lives in an `href`), `HomePage.tsx`, route/nav,
dependencies, lockfile, config. No `console.`, no network, no HTML sink, no `any`.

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
node --test --test-concurrency=1 tests/phase-07/f01-review-data-seam/*.test.mjs
node --test --test-concurrency=1 tests/f04/source-guards.test.mjs
```

## Commands Run

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Done in 493ms` |
| `pnpm lint` | PASS | no output (clean) |
| `pnpm typecheck` | PASS | `apps/web`, `apps/api`, `packages/{agent,coach-engine,fitness,planner,shared,storage}` — all `Done` (8) |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 107 passed (107)` / `Tests 2580 passed (2580)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 107 passed (107)` / `Tests 2580 passed (2580)` |
| `pnpm format:check` | PASS | `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `apps/web build: precache 8 entries (956.11 KiB)` / `apps/web build: Done` |
| `npx vitest run --config tests/phase-07/vitest.config.ts f03-strength-logging` | PASS | `Test Files 11 passed (11)` / `Tests 49 passed (49)` |
| `node --test tests/phase-07/f03-strength-logging/*.test.mjs` | PASS | `# tests 16` / `# pass 16` / `# fail 0` |
| `node --test tests/phase-07/f01-review-data-seam/*.test.mjs` | PASS | `# tests 16` / `# pass 16` |
| `node --test tests/f04/source-guards.test.mjs` | PASS | `# tests 21` / `# pass 21` (no new zod importer: `sessionForm.ts` imports only `@coach/shared` + `../draft`) |
| `node --test tests/phase-07/f02-run-review/*.test.mjs` | **1 stale QA pin** | `# tests 12` / `# pass 11` / `# fail 1` — see Known Gaps 1 |

## Assumptions / Recorded Defaults

1. **Template content (Appendix D).** A = 5 exercises (squat-or-leg-press 3x8, romanian-deadlift 3x8,
   bulgarian-split-squat 3x8, calf-raise 3x12, plank-or-side-plank 3x30), B = 6 (3x10, 3x10, 3x8, 3x10,
   3x10, 3x10), C = 5 (hip-mobility, band-walks, standing-calf-raise, core-circuit, foam-rolling, each
   3x10). `plannedWeightKg: null` everywhere. Where Appendix D gives a range (`12-15`, `30-45 sec`) the
   **lower bound** is stored; Appendix D gives template C no sets/reps, so the recorded default is the
   loading-phase base prescription (3 sets of 8-12) as 3x10. All 16 ids are unique slugs across the
   whole library.
2. **Prefill order (REQ-F03-3).** `prefillExercises({ template, lastReviews })` returns
   `StrengthExerciseReview[]`: per template exercise, the newest non-deleted review by `reviewedAt`
   (ties `updatedAt`, then `id`) that logged it **and completed a set**, taking its last completed set
   by `setNo`; else the template `plannedReps`. `weightKg: 0` in that result is the screen's **empty**
   weight input (nothing is `done`, so a zero is never a logged weight); a non-zero weight is shown in
   the input. Every set is `done: false`, `plannedWeightKg: null`.
3. **Form names vs record names.** `StrengthSetForm` is the shared `StrengthSet` with the two editable
   values possibly unanswered: `reps`/`weightKg` are `number | null` (`null` = empty input, never
   zero), so a QA/helper that passes a shared `StrengthSet` works unchanged. A set is confirmable only
   with integer reps 0-100 **and** a finite weight 0-500 (`isSetConfirmable`); `toggleSetDone` refuses
   by returning the **same object**, and editing a confirmed set to an unusable value un-confirms it.
4. **Unanswered vs out-of-range on save.** An unanswered (`null`/non-finite) weight or reps stages as
   `0` / `plannedReps ?? 0` with `done: false` (the repository's existing convention for an unconfirmed
   set). Numbers that are merely **out of range** (501 kg, -1, 101 reps, `repsInReserve` 5,
   `extraSetsPossible` 4, 21 sets, an over-long `exerciseId`) are passed through untouched so the
   shared schema refuses the record — nothing is silently clamped or truncated (DR-86).
5. **Add/remove.** `addSet` appends `setNo = n + 1` copying the last **confirmed** set's values (else
   the last row's), never confirmed itself, and refuses at the 20-set ceiling (same array reference).
   `removeSet(sets, setNo)` drops the set, renumbers the rest 1..n, keeps the last remaining set and
   ignores an unknown `setNo` (same reference). Neither mutates its input.
6. **Effort block (REQ-F03-6).** `repsInReserve` 0-4 (label `4 or more`), `extraSetsPossible` 0-3
   (`3 or more`), `form`/`difficulty` from `REVIEW_TRANSLATION_EN`, joint discomfort = area `<select>`
   over `BODY_AREAS` (labels from `REVIEW_TRANSLATION_EN.bodyAreas`, "not answered" option) + severity
   number 0-10. Both quick answers are `disabled` with the visible line "Confirm at least one set to
   answer this." until `canRecordEffort(exercise)` (a `done` set, **false for a skipped exercise**).
   `jointDiscomfort` is `null` unless both halves are answered; the two effort answers are omitted from
   the record/draft while no set is done (the schema's own rule), never coerced.
7. **Skip (REQ-F03-5).** A `Skip exercise` button (`aria-pressed`) marks the exercise skipped and
   reveals the five reason chips (`aria-pressed`, each also toggling un-skip) plus an
   `Un-skip exercise` button. The form keeps sets/effort, so un-skip restores them; the record and the
   draft store the skip **cleared** (`skipped: true`, `skipReason`, `sets: []`, no effort answers,
   `jointDiscomfort: null`). A reason-less skip is never stored or drafted (the shared schema refuses
   `skipped: true` without `skipReason`). Skip-reason chrome labels are deliberately not the shared
   enum strings: `Pain or injury`, `No equipment`, `Not enough time`, `Too tired`, `Other reason`
   (DR-89 C: no `REVIEW_TRANSLATION_EN` label duplicated).
8. **Save split with F04 (card §Risks).** `sessionFormToReview` validates with the shared
   `strengthReviewSchema`. The §3.3 after-session block belongs to F04, so:
   - with **`previous`** (reopening a saved review) that block is carried over unchanged and the
     result is a schema-valid `StrengthReview`: `id`/`createdAt` kept, `updatedAt`/`reviewedAt` from the
     injected `now`, exercises/template from the form, `lateByHours` from `computeLateByHours` over the
     DR-87 noon anchor (`dueInstant`, or local noon of the session date in `timeZone`);
     the screen saves it through `store.saveStrengthReview` and **deletes the draft**;
   - **without** `previous` the after-session fields are absent, the schema refuses the record and the
     result is `{ review: null, errors }` whose paths are exactly `strengthFeel`, `rpe`, `challenges`,
     `painLabel`, `pain`, `painLevel` (`isAfterSessionOnly`). The screen then **stages**: it writes
     nothing, deletes no draft and says "Session log kept on this device." (`role="status"`). No
     after-session value is ever invented and no nullable field was added to the schema.
9. **Drafts (REQ-F03-7).** One row per `strength:<plannedSessionId|adhoc>` target (`kind: 'strength'`),
   id derived from the target so autosaves upsert one row, `createdAt` kept, `form` = `{ template?,
   exercises? }` in record shape (the F01 web-local strict schema). Writes are coalesced by one
   in-flight write (no timers, no wall clock). Restore order on mount: a live review of this session →
   the newest draft row for the target → a fresh prefill of the resolved template. A rejected draft
   write is not a form error (the form stays usable); a rejected review write shows its own line and
   keeps the draft. A draft row that fails the schema fails closed (`buildStrengthDraft` → `null`).
10. **Template picker (REQ-F03-2).** Resolved from the stored review, else the draft, else
    `session.strengthTemplate`; only when all three are empty is the visible A/B/C picker shown, and
    the chosen letter is prefilled from the last reviews and stored as `template`.
11. **Labels/scoping.** Set controls are named per set (`Set 1 reps`, `Set 1 weight (kg)`,
    `Confirm set 1`, `Remove set 1`) and the effort legends carry their keywords (`Reps in reserve`,
    `Extra sets possible`, with the Review §3.2 questions as hint text) so a control and its group are
    identifiable; the exercise name is the card's own `h3`, not repeated inside control labels.

## Tests Added

Dev-owned colocated only (48): `templates.test.ts` (Appendix D counts/sets/reps, unique slug ids
accepted by `strengthExerciseReviewSchema`, frozen, helpers), `sessionForm.test.ts` (prefill order and
tombstones, set rules incl. the 20 ceiling and weight 0/500, effort gating, skip/restore, record
mapping, `sessionFormToReview` staged vs edited, draft round-trip), `ExerciseCard.test.tsx` (planned
line, set rows, confirm/edit/block, add/remove renumber, skip + un-skip, disabled effort with the
visible reason, effort bounds, joint discomfort), `StrengthSessionScreen.test.tsx` (template resolution
and picker, prefill on screen, draft autosave/restore, staged save, saved-review edit with `updatedAt`
advanced and draft deleted, store rejection, unreadable store, a11y/44 px/XSS-text, interaction count
pinned at **25 ≤ 40**). No test in `tests/**` was edited.

## Known Gaps

1. **Stale QA-owned pin (reported, not edited).**
   `tests/phase-07/f02-run-review/f02-source-pins.test.mjs`, "adds no top-level module under reviews/
   beyond run/ and components/": F03 legitimately adds the `strength/` directory, so the exact sorted
   list must gain one entry — **before**
   `['HomeReviewCards.tsx','components','draft.ts','pending.ts','run','services.tsx','store.ts','translation.ts']`
   → **after**
   `['HomeReviewCards.tsx','components','draft.ts','pending.ts','run','services.tsx','store.ts','strength','translation.ts']`.
   Exact additive set, comparison kept (`deepStrictEqual`). Evidence: `node --test
   tests/phase-07/f02-run-review/*.test.mjs` → `# tests 12 # pass 11 # fail 1` (only that test);
   `tests/phase-07/f01-review-data-seam/*.test.mjs` 16/16 and `tests/f03/source-guards` 21/21 pass
   unchanged (no new zod importer, no sink in the new modules).
2. **Save split (by design, card §Risks).** In F03 a **new** session cannot be written as a
   `StrengthReview`: the shared schema requires the F04 after-session block, so Save stages and keeps
   the draft (Assumption 8). F04 composes and writes the record; F03's exercise payload, helpers and
   draft are unchanged by that.
3. **Stale chrome copy (needs a PM ruling / phase-end re-pin).**
   `REVIEW_UI_EN.reviewsPage.strengthPending` ("Strength reviews arrive in a later phase.") is still
   rendered as the `/reviews` intro line: `apps/web/src/routes/pages.test.tsx:214` pins it and DR-89 C
   forbids re-valuing an existing key, so F03 neither removed nor reworded it. Strength rows now link
   to `?strength=` and no longer show that line. Removing/replacing the sentence needs a card line.
4. **Accessible-name granularity.** Set controls repeat per exercise (`Confirm set 1` exists once per
   exercise card); the exercise name is the card heading. A future pass could bind `aria-labelledby`
   to the heading for a globally unique name; it is not a color-only or keyboard defect.
5. **Wall clock / real browser** stay Phase 9 (`B-06-11`): 44 px, 375 px and tap counts are asserted
   structurally in jsdom (DR-85).

## Safety-Critical Code To Review (QA)

- `ReviewsPage.tsx` — `?strength=<id>`: a run id in `?strength=`, a strength id in `?review=`, a
  foreign id and a closed-window unreviewed session all render the honest error line and **no** form;
  an existing live review of the matching kind stays editable; read failure renders the unavailable
  line without echoing storage errors; both query params present → the run flow wins.
- `sessionForm.ts` — `sessionFormToReview` is pure (no clock, no store, no randomness; the ULID bytes
  are seeded, `Date.parse` only), validates with `strengthReviewSchema` only, never returns an
  invalid record, never invents an after-session value, and reports an unusable anchor/clock as an
  issue instead of throwing. `exerciseReviewFromForm` is total on record-shaped input from a restored
  draft/older review (absent fields read as "not answered") and clears a skipped exercise.
- `StrengthSessionScreen.tsx` — draft coalescing (one in-flight write), restore order (review > draft
  > prefill), draft deletion only after a successful `saveStrengthReview`, staged save writing
  nothing, store rejections surfaced in one translated line with the draft kept.
- All F03 modules: no `console.`, no network, no `innerHTML`/`dangerouslySetInnerHTML`, no
  `localStorage`/`indexedDB`, no `any`; exercise names/ids and the session title render as React text
  (`stripControlChars` + length cap on the title).
