# F02 — 7B run review flow (quick, details, pain, skipped, draft/edit)

## Goal

Build Review spec §2/§4's run review: a quick screen with only `feltStrength` and `rpe` (both empty at
start) and a Save button, an "Add details" layer with completion + reason, the pain block, leg soreness,
challenge chips (max 4), tank, sleep and note, the skipped-session path (reason only), draft autosave,
and later editing — mounted inside `/reviews` (no new route, DR-84).

## Spec References

- Review spec §1.1, §1.5, §1.6, §2.1, §2.2, §2.3, §4 (quick path, drafts, edit, 375 px, 44 px, keyboard,
  no color-only, labels from one translation file), §5 (`RunReview`, `PainEntry`), §7B (prompt + acceptance).
- DR-19/F09 (schema already enforces the cross-field rules), DR-84, DR-86, DR-87, DR-88.

## Requirements

- REQ-F02-1: Quick layer — five `feltStrength` face buttons (labels from `REVIEW_TRANSLATION_EN`) and ten RPE
  buttons 1-10 each showing its descriptor; **both start empty** (no preselected value, no anchoring); the
  quick path is completable in **≤ 6 taps** (counted: one rating, one RPE, one Save, plus the taps needed to
  reach the screen).
- REQ-F02-2: `Save` is disabled until both required fields are set; the saved record is validated by
  `runReviewSchema` before it leaves the screen; a schema refusal shows a text error and writes nothing.
- REQ-F02-3: Details layer — `completion` (five values) with `completionReason` shown only when not
  `as_planned` (and required then), pain block per §2.2 (label none/niggle/pain → up to 3 entries with
  area, side, severity 0-10 slider with descriptors, character, when, effect), `legSoreness` 0-3,
  `challenges` chips with **max 4** enforced in the UI (extra chips disabled/announced), `tank`, `sleepQuality`
  1-5, `note` (max 200, control characters stripped, rendered as text).
- REQ-F02-4: `painLevel` is **derived** with `derivePainLevel` and never typed; choosing "Pain" (or "Slight
  niggle") without at least one complete entry (area + side + severity + effect) blocks Save.
- REQ-F02-5: Skipped path — a session marked `skipped` saves with only `completionReason` (+ optional pain when
  the reason is `pain`, + optional note); `feltStrength`/`rpe` are stored `null` (F09/DR-19 rule), and the
  quick fields are hidden on that path.
- REQ-F02-6: Draft autosave — every change persists a draft through the F01 store (one row per `targetKey`),
  the draft is restored on mount after a full unmount/remount, and saving the review deletes the draft.
- REQ-F02-7: Edit — an existing review opens prefilled; saving keeps its `id`/`createdAt` and advances
  `updatedAt`; `lateByHours` is recomputed at each save from the DR-87 anchor via `computeLateByHours`.
- REQ-F02-8: Linking — the record carries `plannedSessionId` and `activityId` from
  `matchActivities(...).activityIds[0] ?? null`; `sessionDate` is the planned session's local date;
  `reviewedAt` is the injected `now`.
- REQ-F02-9: Accessibility/layout — every control has a visible text label, ≥ 44 px tap target, keyboard
  operable (native controls or `role`+keys), state announced with `aria-pressed`/`aria-describedby`, never
  color-only; the screen fits 375 px with no fixed width > 320 px and no horizontal scroll.
- REQ-F02-10: §4 card entry — `/reviews` with `?review=<id>` opens this session's review; without a query it
  lists pending reviews (title, date, `late` label) with links; a hidden or foreign id renders an honest error
  and no form.

## Scope In

- New: `apps/web/src/reviews/run/{runForm.ts,RunReviewScreen.tsx,RunReviewDetails.tsx}`,
  `apps/web/src/reviews/components/{ChipGroup.tsx,ScaleRow.tsx,PainBlock.tsx,NoteField.tsx}` (+ colocated tests).
- Edit: `apps/web/src/routes/ReviewsPage.tsx` (list + flow mount), `pages.test.tsx` if its copy pin changes.
- QA: `tests/phase-07/f02-run-review/**` + fixtures.

## Scope Out

- Strength screens (F03/F04), Home card (F01), follow-up card (F04), readiness/advice (7D/7E), weekly review
  (Phase 9), charts, any `packages/**` edit, new route/nav, new dependency, `PlanPage.tsx`.

## Interface Contract

- `buildRunReview(form: RunReviewFormState, ctx: { services; session; activityId }) => { review: RunReview } |
  { errors: readonly { path: string; message: string }[] }` — pure; fills `painLevel`, `lateByHours`,
  `reviewedAt`, envelope; validates with `runReviewSchema`.
- `canSaveQuick(form) => boolean`; `toggleChallenge(ids, id, max = 4)`; `painBlockIssues(block)` — pure and
  total (never throws on partial input).
- `<RunReviewScreen session services onSaved?>`, `<RunReviewDetails value onChange />`,
  `<PainBlock value onChange />`, `<ChipGroup max options … />`, `<ScaleRow … />`, `<NoteField max={200} />`.

## Allowed Files

- `apps/web/src/reviews/run/runForm.ts`, `runForm.test.ts`, `RunReviewScreen.tsx`,
  `RunReviewScreen.test.tsx`, `RunReviewDetails.tsx`, `RunReviewDetails.test.tsx`
- `apps/web/src/reviews/components/ChipGroup.tsx`, `ScaleRow.tsx`, `PainBlock.tsx`, `NoteField.tsx`
  (+ `.test.tsx` beside each)
- `apps/web/src/routes/ReviewsPage.tsx`, `apps/web/src/routes/pages.test.tsx`
- `apps/web/src/routes/HomePage.tsx` + `HomePage.test.tsx` — **only** to move the browser review-services
  wiring out of the render body (`B-07-07`, DR-90 C); the one `h1`, the health probe and the F01 mount stay.
- `apps/web/src/reviews/translation.ts` — **additive keys only** (DR-89 C: "Add details", "Save", the
  details/pain/challenge headings, error and empty copy). No existing key renamed, removed, re-typed or
  re-valued; no enum label duplicated (`REVIEW_TRANSLATION_EN` stays the only option-label source); no second
  chrome file; `formatReviewUi` for any interpolated value.
- `docs/reports/phase-07/features/F02-run-review-dev-report.md`
- QA-owned: `tests/phase-07/f02-run-review/**`, `tests/fixtures/phase-07/**`, plus the DR-88 pre-authorized
  pins only if this feature breaks them, **plus `tests/f04/source-guards.test.mjs` only if this feature adds
  another `apps/web/src/reviews/**` zod importer (DR-89 A.4: exact additive set, `deepStrictEqual` kept,
  before → after reported)**.

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F02-1 | Quick path saves with two taps of rating + Save; interaction count ≤ 6 pinned in the test name | render + counter |
| AC-F02-2 | Both rating fields start empty; Save disabled on empty/partial, enabled only with both set | render |
| AC-F02-3 | "Pain" with no area/side/severity/effect blocks Save; Save disabled and no record written; completing one entry enables it | render + store |
| AC-F02-4 | `painLevel` is derived (severity 3 ache → `niggle`; severity 4 → `pain`; severity 2 sharp → `pain`; effect `slowed` → `pain`) even when the label says niggle | unit (delegates to shared) |
| AC-F02-5 | Challenges cap at 4: a fifth is refused and announced; 4 are stored | render |
| AC-F02-6 | A note containing `<script>alert(1)</script>` renders as text and stores verbatim up to 200 chars; 201 chars refused/truncated per `safeTextSchema` | render + schema |
| AC-F02-7 | Draft restore: change → unmount → remount shows the same values; saving deletes the draft row | render + fake store |
| AC-F02-8 | Skipped session saves with reason only; `feltStrength`/`rpe` `null`; quick fields hidden | render + schema |
| AC-F02-9 | Edit: an existing review is prefilled, keeps `id`/`createdAt`, advances `updatedAt`, recomputes `lateByHours` | unit + store |
| AC-F02-10 | Record fields: `plannedSessionId`, matched `activityId` (or `null`), local `sessionDate`, `reviewedAt` from the injected clock | unit |
| AC-F02-11 | 375 px / 44 px / keyboard / no color-only / labels from the translation files | structural assertions |
| AC-F02-12 | `?review=` with an unknown id renders an error and no form; no route or nav change | render + source pin |

## Required Test Coverage

- happy path (quick and full), boundaries (RPE 1/10, severity 0/10, 4 vs 5 challenges, 200 vs 201 chars,
  3 pain entries vs a 4th), invalid input (no rating, pain label without entry, bad ids), failure modes
  (store rejection surfaces a message and keeps the draft), security/XSS (note and session title as text),
  375 px/offline, privacy (no logging, no network).

## Risks / Notes

- Tap counting is the recorded proxy for the spec's "6 taps / 15 s" (DR-85); keep the count pinned.
- The RPE control must not become a 10-way color gradient (no color-only); descriptors carry the meaning.
- `PainBlock`/`ChipGroup`/`ScaleRow` are shared with F04 — build them generic, not run-specific.

## Amendment Log

- **DR-89 C** (PM, F01 dev report): `apps/web/src/reviews/translation.ts` added to Allowed Files,
  **additive keys only** (F01 owns the file and its shape; its single-chrome-file and no-duplicate-enum-label
  pins stay in force). **DR-89 A.4**: `tests/f04/source-guards.test.mjs` named in the QA-owned line for an
  exact-additive zod-importer re-pin if this feature adds a zod site. No REQ or AC changed.
- **DR-90 C** (PM, F01 gate `ACCEPT`): `apps/web/src/routes/HomePage.tsx` + `HomePage.test.tsx` added to
  Allowed Files **for one scoped edit** — moving `getBrowserReviewServices()` out of the render body into the
  provider/effect (F01 QA note N-3 → **`B-07-07`**). The page keeps its one `h1`, the health probe, the F01
  card mount and the `pages.test.tsx` pins; if the destination is the `ReviewsPage` composition root only, the
  `HomePage` touch may be skipped, and either way the change is reported in the dev report. No REQ/AC changed.
