# F09 — Review schemas: `PainEntry`, `RunReview`, `StrengthExerciseReview`, `StrengthReview`, `NextDayFollowUp`, `WeeklyReview`

## Goal
Add the six review records exactly as Review Spec Section 5 defines them, with the Section
5 validation rules enforced (integer RPE/severity, ≤ 4 challenges, ≤ 3 pain entries, ≤ 200
char notes with control characters stripped, `niggle`/`pain` labels requiring entries,
reps-in-reserve/extra-sets requiring a completed set) and the stored `painLevel` checked
against `derivePainLevel` (F08) so the derived pain table can never drift.

## Spec References
- `COACH_APP_REVIEW_SPEC.md` Phase 7A prompt: "the zod schemas from Section 5 (`RunReview`,
  `StrengthReview`, `StrengthExerciseReview`, `PainEntry`, `NextDayFollowUp`,
  `WeeklyReview`)"; tests: "valid and invalid cases for each schema (rpe 0 and 11, 4
  challenges vs 5, 4 pain entries, niggle without entries, note with 500 chars, HTML in
  notes)".
- Review Spec §5 (`PainEntry`, `RunReview`, `StrengthSet`,
  `StrengthExerciseReview`, `StrengthReview`, `NextDayFollowUp`, `WeeklyReview` type
  sketches + "Rules for validation" paragraph), §2.1 (required/skipped fields), §2.2 (pain
  block, "If the user picked 'Pain' but entered no area and severity, the form must not
  save"), §3.2-3.4, §1.4 (late reviews, `lateByHours`).
- F04 (`strengthSetSchema`, `strengthTemplateSchema`, `strengthSkipReasonSchema`), F07
  (enums + schemas), F08 (`derivePainLevel`, `computeLateByHours`).
- `docs/reports/decisions.md` DR-17 (record envelope, strict objects), DR-18/DR-19 (PM
  resolution of the skipped-session required fields, `completionReason` requirement,
  `topChallenge` restricted to challenge ids, `painLevel` consistency refine).

## Requirements
- REQ-F09-1: `packages/shared/src/review/schemas.ts` exports `painEntrySchema` (strict
  object) and `type PainEntry` per §5: `area` (`bodyAreaSchema`), `side`
  (`painSideSchema`), `severity` (integer 0-10), optional `character`
  (`painCharacterSchema`), optional `when` (`painWhenSchema`), `effect` (`painEffectSchema`).
  `character` and `when` are optional (absent) and `null` is rejected.
- REQ-F09-2: `schemas.ts` exports `runReviewSchema` (refined strict object) and
  `type RunReview`: the F01 record envelope plus
  `plannedSessionId` (`ulidSchema` or `null`), `activityId` (`ulidSchema` or `null`),
  `sessionDate` (`localDateSchema`), `reviewedAt` (`isoDateTimeSchema`), `lateByHours`
  (number 0-8760), `feltStrength` (`feltStrengthSchema` **or `null`**), `rpe` (`rpeSchema`
  **or `null`**), optional `completion` (`completionValueSchema`), optional
  `completionReason` (`completionReasonSchema`), `painLabel` (`painLabelSchema`), `pain`
  (array of `painEntrySchema`, ≤ 3), `painLevel` (`painLabelSchema`), optional
  `legSoreness` (`legSorenessSchema`), `challenges` (array of `challengeIdSchema`, ≤ 4, no
  duplicates), optional `tank` (`tankSchema`), optional `sleepQuality`
  (`sleepQualitySchema`), optional `note` (`safeTextSchema(200)`).
- REQ-F09-3: `runReviewSchema` cross-field rules (each with a readable message and the
  offending `path`):
  1. `completion !== 'skipped'` (including absent) → `feltStrength` and `rpe` must be
     non-null (Review §1.1/§2.1 "Required"); `completion === 'skipped'` → both may be `null`
     (§2.1 footnote: a skipped review asks only `completionReason`, `pain`, `note`).
  2. `completion` present and `!== 'as_planned'` → `completionReason` must be present
     (§2.1 "shown if not `as_planned`").
  3. `painLabel` is `'niggle'` or `'pain'` → `pain.length >= 1` (§5 rule; path `pain`).
  4. `painLevel === derivePainLevel(pain)` (path `painLevel`) — the derived level overrides
     the label (§2.2).
- REQ-F09-4: `schemas.ts` exports `strengthExerciseReviewSchema` (refined strict object) and
  `type StrengthExerciseReview`: `exerciseId` (string 1-100), optional `skipped` (boolean),
  optional `skipReason` (`strengthSkipReasonSchema`), `sets` (array of F04
  `strengthSetSchema`, ≤ 20), optional `repsInReserve` (`repsInReserveSchema`), optional
  `extraSetsPossible` (`extraSetsPossibleSchema`), optional `form` (`strengthFormSchema`),
  optional `difficulty` (`strengthDifficultySchema`), optional+nullable `jointDiscomfort`
  (`{ area: bodyAreaSchema, severity: integer 0-10 }`, strict object).
  Cross-field rules: `repsInReserve` or `extraSetsPossible` present → at least one set with
  `done: true` (§5 rule); `skipped: true` → `skipReason` present (§3.1).
- REQ-F09-5: `schemas.ts` exports `strengthReviewSchema` (refined strict object) and
  `type StrengthReview`: envelope plus `plannedSessionId` (`ulidSchema` or `null`), `date`
  (`localDateSchema`), `template` (F04 `strengthTemplateSchema`), `exercises` (array of
  `strengthExerciseReviewSchema`, ≤ 30), `strengthFeel` (`feltStrengthSchema`), `rpe`
  (`rpeSchema`), optional `energyBefore` (`oneToFiveSchema`), `challenges` (array of
  `strengthChallengeIdSchema`, ≤ 4, no duplicates), `painLabel`, `pain` (≤ 3),
  `painLevel`, optional `note` (`safeTextSchema(200)`), `reviewedAt` (`isoDateTimeSchema`),
  `lateByHours` (number 0-8760). Cross-field rules: `painLabel` `niggle`/`pain` →
  `pain.length >= 1`; `painLevel === derivePainLevel(pain)`.
- REQ-F09-6: `schemas.ts` exports `nextDayFollowUpSchema` (refined strict object) and
  `type NextDayFollowUp`: envelope plus `strengthReviewId` (`ulidSchema`), `date`
  (`localDateSchema`), `legSoreness` (`legSorenessSchema`), optional `areas` (array of
  `nextDayAreaSchema`, ≤ 5, no duplicates).
- REQ-F09-7: `schemas.ts` exports `weeklyReviewSchema` (strict object) and
  `type WeeklyReview`: envelope plus `weekNo` (integer 1-104), `energy` (`oneToFiveSchema`),
  `motivation` (`oneToFiveSchema`), optional `sleepAvg` (`oneToFiveSchema`), optional
  `stress` (`oneToFiveSchema`), optional `topChallenge` (`challengeIdSchema`), optional
  `note` (`safeTextSchema(200)`).
- REQ-F09-8: No schema validates the 7-day pending window or auto-computes `lateByHours`
  from a session end — the caller supplies both (7B UI / 8 engine); `lateByHours` is stored
  as given and must be ≥ 0.
- REQ-F09-9: `packages/shared/src/index.ts` re-exports `painEntrySchema`, `PainEntry`,
  `runReviewSchema`, `RunReview`, `strengthExerciseReviewSchema`, `StrengthExerciseReview`,
  `strengthReviewSchema`, `StrengthReview`, `nextDayFollowUpSchema`, `NextDayFollowUp`,
  `weeklyReviewSchema`, `WeeklyReview`.

## Scope In
- `review/schemas.ts`, the barrel update, colocated tests.

## Scope Out
- Dexie tables (`runReviews`, `strengthReviews`, `followUps`, `weeklyReviews`, `drafts`) and
  their upgrade function → **Phase 5** (DR-03).
- `derivePainLevel`, `computeLateByHours`, `REVIEW_CONFIG` internals (F08) — imported, not
  re-implemented; enums/translation (F07) — imported.
- Draft/autosave state, UI forms, the 7-day window, "late" badge (Phase 7B/7C).
- Any strength-progression or pain-escalation logic (Phase 8 / 7D).

## Interface Contract
```ts
// packages/shared/src/review/schemas.ts
export const painEntrySchema: z.ZodObject<...>;                 // strictObject
export type PainEntry = z.infer<typeof painEntrySchema>;
export const runReviewSchema: z.ZodType<RunReview>;             // refined strictObject + envelope
export type RunReview = { /* envelope + §5 RunReview fields */ };
export const strengthExerciseReviewSchema: z.ZodType<StrengthExerciseReview>;
export type StrengthExerciseReview = { /* §5 fields */ };
export const strengthReviewSchema: z.ZodType<StrengthReview>;
export type StrengthReview = { /* envelope + §5 fields */ };
export const nextDayFollowUpSchema: z.ZodType<NextDayFollowUp>;
export type NextDayFollowUp = { /* envelope + §5 fields */ };
export const weeklyReviewSchema: z.ZodObject<...>;              // strictObject + envelope
export type WeeklyReview = z.infer<typeof weeklyReviewSchema>;
```
`PainEntry` must be assignable to F08's `PainEntryLike` (`severity`, `character?`, `effect`)
so `derivePainLevel(review.pain)` type-checks without a cast.

## Allowed Files
- `packages/shared/src/review/schemas.ts`
- `packages/shared/src/index.ts`
- colocated tests `packages/shared/src/review/schemas.test.ts` (and any `*.test.ts` beside it)
- `docs/reports/phase-02/features/F09-review-schemas-dev-report.md`

QA-owned only: `tests/phase-02/f09-*/**`, `docs/reports/phase-02/features/F09-*-test-report.md`,
`tests/f01/workspace-contract.test.mjs` (F09 adds `review/schemas.ts` and its colocated
`review/schemas.test.ts` under `packages/shared/src`, so the recursive exact `packages/shared/src`
pin grows **49 → 51** files and the file-count floor follows — the exact set is the one the dev
report lists; DR-14 item 3 / DR-24 A … / DR-30 A / DR-31 D, scoping-only, exact set, stricter),
and `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (extend the exact barrel-symbol pin
**97 → 103** with the six REQ-F09-9 runtime schema values `painEntrySchema`, `runReviewSchema`,
`strengthExerciseReviewSchema`, `strengthReviewSchema`, `nextDayFollowUpSchema`,
`weeklyReviewSchema`; the six `*` types are erased and must not appear in the runtime surface; QA
confirms the measured exact set, PM re-confirms at the F09 gate), and
`tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs` — **added at the F09
gate (DR-32) after the dev report flagged the card omission**: the `AC-F04-9` leaf at `:111-124`
scans **every** non-test module under `packages/shared/src` for `/\bstrengthReview/i` and
`/\bRunReview\b/` and asserts `[]`, which F09 legitimately breaks by creating both names in
`review/schemas.ts`. Authorized adaptation, **QA-only, scoping-only, stricter, nothing deleted or
lowered**: scope only those two patterns to the two F04 modules (`domain/activity.ts`,
`domain/strength.ts`) keeping the `deepStrictEqual(..., [])` shape; leave `/\blapSchema\b/` and
`/\bLapSchema\b/` **package-wide and byte-identical**; and add the mandatory positive ownership pin
`deepStrictEqual(modulesMatching(/export\s+(?:const|type)\s+(?:strengthReviewSchema|StrengthReview|runReviewSchema|RunReview)\b/), ['review/schemas.ts'])`
inside the same `it(...)` so `node --test tests/f04/*.test.mjs` stays **121/121** and the Phase-02
guard run returns to **186/186** (a separate `it` is allowed → 122 / 187, QA reports the numbers).
QA reports the measured before/after diff; PM reviews it at the F09 gate. **No
`tests/f04/dependency-contract.test.mjs` action** (`B-02-06` closed at the F05 gate).

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F09-1 | A minimal quick `RunReview` (envelope, `plannedSessionId: null`, `activityId: null`, `sessionDate`, `reviewedAt`, `lateByHours: 0`, `feltStrength: 3`, `rpe: 6`, `painLabel: 'none'`, `pain: []`, `painLevel: 'none'`, `challenges: []`) parses; a full review with completion, reason, one pain entry, leg soreness, tank, sleep and note parses | unit + QA happy path |
| AC-F09-2 | Required-field rules: `rpe: 0` and `rpe: 11` fail; `feltStrength: 0` and `6` fail; `feltStrength: null`/`rpe: null` fail **unless** `completion: 'skipped'` (then they pass, and a skipped review with `completionReason` and `note` only parses) | unit + QA boundary tests |
| AC-F09-3 | `completion: 'shortened'` without `completionReason` fails (path `completionReason`); `completion: 'as_planned'` without a reason passes; `completion` absent passes | unit + QA cross-field tests |
| AC-F09-4 | `challenges`: 4 valid ids pass, 5 fail, a duplicate id fails, an unknown id (`'legs_heavy_2'`) fails | unit + QA max/membership tests |
| AC-F09-5 | `pain`: 3 entries pass, 4 fail; `painLabel: 'niggle'` with `pain: []` fails (path `pain`), `painLabel: 'pain'` with `pain: []` fails, `painLabel: 'none'` with `pain: []` and `painLevel: 'none'` passes | unit + QA §5 rule tests |
| AC-F09-6 | `painLevel` must equal `derivePainLevel(pain)`: severity 4 entry with `painLevel: 'niggle'` fails; severity 3 + `ache` + `none` with `painLevel: 'niggle'` passes; any entry with `character: 'sharp'` or `effect: 'slowed'` requires `painLevel: 'pain'` | unit + QA table tests |
| AC-F09-7 | Note rules: a 200-char note passes, 500 chars fail, control characters are stripped, an HTML note (`<script>alert(1)</script>`) is accepted as plain text and returned unchanged; `note` absent passes | unit + QA untrusted-text tests |
| AC-F09-8 | `PainEntry` rejects `severity: 11`, `severity: -1`, `severity: 4.5`, `area: 'elbow'`, a missing `effect`, `character: null`, an extra key; accepts each of the 13 areas and 4 effects | unit + QA accept/reject tests |
| AC-F09-9 | `StrengthExerciseReview`: `repsInReserve`/`extraSetsPossible` with no `done: true` set fails (path `sets`); with one completed set both pass; `repsInReserve: 5` and `extraSetsPossible: 4` fail; `skipped: true` without `skipReason` fails; `jointDiscomfort` accepts `null`, absent, and `{ area: 'knee', severity: 5 }`; `jointDiscomfort: { area: 'knee', severity: 11 }` fails | unit + QA cross-field tests |
| AC-F09-10 | `StrengthReview` parses with template `'A'`, two exercises and `energyBefore: 2`; rejects `template: 'D'`, `energyBefore: 0` and `6`, 5 strength challenges, a duplicate challenge, a non-ULID `plannedSessionId`, `lateByHours: -1`, and a `painLabel: 'pain'` with `pain: []` | unit + QA accept/reject tests |
| AC-F09-11 | `NextDayFollowUp` parses with `legSoreness: 2` and `areas: ['quads','calves']`; rejects `legSoreness: 4`, `areas: ['quad']` (wrong vocabulary), 6 areas, duplicate areas, a non-ULID `strengthReviewId` | unit + QA tests |
| AC-F09-12 | `WeeklyReview` parses with `weekNo: 12`, `energy: 3`, `motivation: 4`; rejects `weekNo: 0`, `energy: 6`, `motivation: 0`, `stress: 5.5`, `topChallenge: 'not_a_challenge'`, a 500-char note; `sleepAvg`, `stress`, `topChallenge`, `note` may be absent | unit + QA tests |
| AC-F09-13 | Every rejection reports the offending `path` and a non-empty message (spot-checked for each refine above) | QA error-shape tests |
| AC-F09-14 | Barrel exports all twelve names in REQ-F09-9; no Dexie/IndexedDB import anywhere; root `pnpm lint`, `pnpm typecheck` (8 `Done`), `pnpm test` ×4 `NODE_ENV`, `pnpm format:check`, `pnpm build` pass | developer + QA command runs |

## Required Test Coverage
- happy path: quick review, full review, skipped review, strength review template A, next-day
  follow-up, weekly review.
- boundaries: RPE 1/10 and 0/11, felt strength 1/5 and 0/6, 3 vs 4 pain entries, 4 vs 5
  challenges, severity 0/3/4/10/11, `repsInReserve` 0/4/5, `extraSetsPossible` 0/3/4,
  `legSoreness` 0/3/4, 200 vs 500-char note, `lateByHours` 0 and -1, `weekNo` 1/104/0,
  `energy` 1/5/0/6.
- invalid input: every rejection vector above, wrong types (`rpe: '6'`), unknown enum ids,
  duplicate challenge/area ids, extra keys at every level, missing envelope fields.
- failure modes: `safeParse(null)`, `safeParse({})`, `safeParse('x')` return failure without
  throwing; refine message paths are stable for the UI (`pain`, `painLevel`,
  `completionReason`, `sets`).
- security/XSS: HTML notes in `RunReview.note`, `StrengthReview.note`,
  `WeeklyReview.note` are accepted as plain text (≤ 200 chars), control characters
  stripped, never escaped into markup or executed.
- privacy invariants: no I/O, no network, no Dexie/IndexedDB, no `console.` in the module.
- offline / 375 px: not applicable (no UI).

## Risks / Notes
- The skipped-session tension between §5 (`feltStrength`/`rpe` required) and §2.1 ("for
  skipped sessions only `completionReason`, `pain`, `note` are asked") is resolved by
  making both nullable with a conditional refine (DR-19). A skipped review therefore saves
  with `feltStrength: null` and `rpe: null`; the UI (Phase 7B) must send those nulls.
- Requiring `completionReason` when `completion !== 'as_planned'`, requiring `skipReason`
  when `skipped: true`, restricting `WeeklyReview.topChallenge` to known challenge ids, and
  the `lateByHours` upper bound (8760) are PM defaults (DR-18/DR-19).
- `painLevel` is validated against `derivePainLevel(pain)` and never trusted from the user;
  a stored review whose pain entries change must recompute `painLevel` before saving.
- Dexie tables and their upgrade function are Phase 5 (DR-03) — do not add a storage
  dependency here.
- **Card omission closed at the F09 gate (DR-32):** the third QA-owned file
  (`tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs`) was missing from
  the original "QA-owned only" line, so the developer correctly stopped and reported it instead of
  editing `tests/**` (Known Gap 3). It is now named with its authorized scoping-only adaptation and
  the mandatory positive ownership pin; no developer action and no production change follows from
  it. Standing rule restated: a card must name **every** QA guard the feature invalidates, including
  `tests/phase-02/**` source scans that walk all of `packages/shared/src`.
- **F09 is uncommitted** (working-tree evidence) — backlog `B-02-16`; the commit is **not**
  authorized until the gate is ACCEPT.
