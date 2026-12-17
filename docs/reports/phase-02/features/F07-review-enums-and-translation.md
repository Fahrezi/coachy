# F07 — Review enums (versioned constants) + English translation file

## Goal
Add the Review Spec Phase 7A option lists as **versioned constants** in `packages/shared`
(felt strength, RPE descriptors, body areas, pain character/when/side/effect, pain label,
completion values and reasons, run challenge ids with tips, strength challenge ids, tank,
leg soreness, strength form/difficulty, next-morning areas, reps-in-reserve and
extra-sets scales) plus **one English translation file** keyed by enum id. Later screens
(Phase 7B/7C/9, M3 AI) read their labels from here and never hardcode strings.

## Spec References
- `COACH_APP_REVIEW_SPEC.md` Phase 7A prompt: "add the review enums (felt-strength labels,
  RPE descriptors, body areas, pain character, effect, challenge ids with their tips,
  completion reasons, strength challenge ids) as versioned constants with an English
  translation file".
- Review Spec §1.7 ("All option lists below are constants in `packages/shared` with a
  `schemaVersion`, so exported data and the later AI snapshot stay stable"), §4
  ("all labels come from one translation file (English first, Indonesian-ready)").
- Tables: §2.1 (felt strength 1-5, RPE descriptors, completion values/reasons, leg soreness
  0-3, tank, sleep 1-5), §2.2 (body areas, side, character, when, effect, pain label),
  §2.3 (challenge ids + labels + tips), §3.1 (skip reasons), §3.2 (reps-in-reserve 0-4,
  extra sets 0-3, form, difficulty), §3.3 (strength challenges), §3.4 (next-morning areas).
- `docs/reports/decisions.md` DR-19 (constant/translation split, tips in the translation
  file, exhaustive typing), DR-18 (English labels for ids the spec gives without text).

## Requirements
- REQ-F07-1: `packages/shared/src/review/enums.ts` exports
  `REVIEW_ENUMS_SCHEMA_VERSION = 1` and, as `as const` readonly arrays, the id lists:
  - `FELT_STRENGTH_VALUES = [1, 2, 3, 4, 5]`,
    `FELT_STRENGTH_IDS = ['very_weak','weak','ok','strong','very_strong']`;
  - `RPE_DESCRIPTORS` = `[{ id: 'very_easy', min: 1, max: 2 }, { id: 'easy', min: 3,
    max: 4 }, { id: 'moderate', min: 5, max: 6 }, { id: 'hard', min: 7, max: 8 },
    { id: 'very_hard', min: 9, max: 9 }, { id: 'maximal', min: 10, max: 10 }]`;
  - `BODY_AREAS` (13 ids, §2.2 order), `PAIN_SIDES` (`left`, `right`, `both`),
    `PAIN_CHARACTERS` (`ache`, `sharp`, `burning`, `tightness`, `stiffness`, `other`),
    `PAIN_WHEN` (`before`, `during`, `after`, `next_morning`),
    `PAIN_EFFECTS` (`none`, `changed_form`, `slowed`, `stopped`),
    `PAIN_LABELS` (`none`, `niggle`, `pain`);
  - `COMPLETION_VALUES` (5 ids, §2.1 order), `COMPLETION_REASONS` (10 ids, §2.1 order);
  - `CHALLENGE_IDS` (16 ids, §2.3 order, from `legs_heavy` to `other`);
  - `STRENGTH_CHALLENGE_IDS` (12 ids, §3.3 order, from `low_energy` to `other`);
  - `TANK_VALUES` (`empty`, `little`, `plenty`), `LEG_SORENESS_VALUES = [0, 1, 2, 3]`,
    `STRENGTH_FORM_VALUES` (`clean`, `ok`, `breaking_down`),
    `STRENGTH_DIFFICULTY_VALUES` (`easier`, `as_expected`, `harder`),
    `NEXT_DAY_AREAS` (`quads`, `hamstrings`, `glutes`, `calves`, `other`),
    `REPS_IN_RESERVE_VALUES = [0, 1, 2, 3, 4]`,
    `EXTRA_SETS_POSSIBLE_VALUES = [0, 1, 2, 3]`.
- REQ-F07-2: `review/enums.ts` exports zod schemas derived from those constants
  (`bodyAreaSchema`, `painSideSchema`, `painCharacterSchema`, `painWhenSchema`,
  `painEffectSchema`, `painLabelSchema`, `completionValueSchema`,
  `completionReasonSchema`, `challengeIdSchema`, `strengthChallengeIdSchema`,
  `tankSchema`, `legSorenessSchema` (0-3 integer), `strengthFormSchema`,
  `strengthDifficultySchema`, `nextDayAreaSchema`, `feltStrengthSchema` (1-5 integer),
  `rpeSchema` (integer 1-10), `repsInReserveSchema` (0-4 integer),
  `extraSetsPossibleSchema` (0-3 integer), `sleepQualitySchema` (integer 1-5)) and the
  matching `type` aliases. **`oneToFiveSchema`** (integer 1-5) is the shared base: it is
  exported and `feltStrengthSchema` and `sleepQualitySchema` are defined from it (same
  constraint, one definition); F09 uses `oneToFiveSchema` for `energyBefore`, `energy`,
  `motivation`, `sleepAvg` and `stress`. Each schema accepts only the listed values — no
  coercion from strings.
- REQ-F07-3: `review/enums.ts` exports `describeRpe(rpe: number): RpeDescriptorId | null`
  mapping an integer 1-10 to the descriptor id whose `[min, max]` range contains it, and
  `null` for anything else (0, 11, 5.5, `NaN`, non-integer).
- REQ-F07-4: `review/enums.ts` exports the versioned bundle `REVIEW_ENUMS = Object.freeze({
  schemaVersion: REVIEW_ENUMS_SCHEMA_VERSION, feltStrength, rpeDescriptors, bodyAreas,
  painSides, painCharacters, painWhen, painEffects, painLabels, completionValues,
  completionReasons, challengeIds, strengthChallengeIds, tankValues, legSorenessValues,
  strengthFormValues, strengthDifficultyValues, nextDayAreas, repsInReserveValues,
  extraSetsPossibleValues })` so an export can carry the enum version.
- REQ-F07-5: `packages/shared/src/review/translation.en.ts` exports
  `REVIEW_TRANSLATION_EN` with `schemaVersion: REVIEW_ENUMS_SCHEMA_VERSION`, `locale: 'en'`
  and one label map per enum, **typed as `Record<EnumId, string>`** so a missing or extra id
  is a compile error, plus:
  - `challenges: Record<ChallengeId, { label: string; tip: string | null }>` — labels and
    tips copied **verbatim** from the §2.3 table; `other` has `tip: null` (the table's tip
    cell is empty);
  - `strengthChallenges: Record<StrengthChallengeId, string>` (no tips in the spec);
  - `feltStrength: Record<FeltStrengthId, string>` (`Very weak`, `Weak`, `OK`, `Strong`,
    `Very strong`);
  - `rpeDescriptors: Record<RpeDescriptorId, string>` (`very easy`, `easy`, `moderate`,
    `hard`, `very hard`, `maximal`);
  - `legSoreness: Record<'0'|'1'|'2'|'3', string>` (`None`, `Mild`, `Moderate`, `Heavy`);
    `tank: Record<TankId, string>` (`No`, `A little`, `Plenty`); the remaining maps in the
    same shape.
- REQ-F07-6: The file is the **only** place English review text lives: `enums.ts` contains
  ids, numeric ranges and schemaVersion only — no user-facing sentence, no tip text.
- REQ-F07-7: `enums.ts` does **not** re-declare or re-export `strengthTemplateSchema` or
  `strengthSkipReasonSchema` (they belong to `domain/strength.ts`, F04, and are exported
  from the barrel exactly once).
- REQ-F07-8: `packages/shared/src/index.ts` re-exports every constant, schema, type and
  `describeRpe` above plus `REVIEW_TRANSLATION_EN`.

## Scope In
- `review/enums.ts`, `review/translation.en.ts`, the barrel update, colocated tests.

## Scope Out
- `REVIEW_CONFIG` and the derived helpers (`derivePainLevel`, `computeLateByHours`) — F08.
- The review zod **record** schemas — F09.
- Any Indonesian translation (the structure must allow a second file later; none is added
  now), any UI component, any i18n library.
- Copy changes to the English labels beyond what §2.3/§2.1/§3.x print.

## Interface Contract
```ts
// packages/shared/src/review/enums.ts
export const REVIEW_ENUMS_SCHEMA_VERSION = 1;
export const CHALLENGE_IDS: readonly ['legs_heavy', …, 'other'];
export type ChallengeId = (typeof CHALLENGE_IDS)[number];
export const challengeIdSchema: z.ZodEnum<…>;
export function describeRpe(rpe: number): RpeDescriptorId | null;
export const REVIEW_ENUMS: Readonly<{ schemaVersion: 1; …all id lists and ranges… }>;

// packages/shared/src/review/translation.en.ts
export const REVIEW_TRANSLATION_EN: {
  schemaVersion: 1;
  locale: 'en';
  feltStrength: Record<FeltStrengthId, string>;
  rpeDescriptors: Record<RpeDescriptorId, string>;
  bodyAreas: Record<BodyArea, string>;
  painSides: Record<PainSide, string>;
  painCharacters: Record<PainCharacter, string>;
  painWhen: Record<PainWhen, string>;
  painEffects: Record<PainEffect, string>;
  painLabels: Record<PainLabel, string>;
  completionValues: Record<CompletionValue, string>;
  completionReasons: Record<CompletionReason, string>;
  challenges: Record<ChallengeId, { label: string; tip: string | null }>;
  strengthChallenges: Record<StrengthChallengeId, string>;
  tank: Record<TankValue, string>;
  legSoreness: Record<'0' | '1' | '2' | '3', string>;
  strengthForm: Record<StrengthForm, string>;
  strengthDifficulty: Record<StrengthDifficulty, string>;
  nextDayAreas: Record<NextDayArea, string>;
};
```

## Allowed Files
- `packages/shared/src/review/enums.ts`, `packages/shared/src/review/translation.en.ts`
- `packages/shared/src/index.ts`
- colocated tests `packages/shared/src/review/*.test.ts`
- `docs/reports/phase-02/features/F07-review-enums-and-translation-dev-report.md`

QA-owned only: `tests/phase-02/f07-*/**`, `docs/reports/phase-02/features/F07-*-test-report.md`,
`tests/f01/workspace-contract.test.mjs` (F07 adds `review/enums.ts`, `review/translation.en.ts`
and their colocated `review/*.test.ts` files under `packages/shared/src`, so the recursive exact
`packages/shared/src` pin grows **39 → 43/44** files — the exact set is the one the dev report
lists — and the file-count floor follows: DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A / DR-27 A /
DR-28 A, scoping-only, exact set, stricter), and
`tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (extend the exact barrel-symbol pin
**48 → 93** with the 45 REQ-F07 runtime exports: `REVIEW_ENUMS_SCHEMA_VERSION`, the 20 id/range
arrays, the 21 zod schemas incl. `oneToFiveSchema`, `describeRpe`, `REVIEW_ENUMS` and
`REVIEW_TRANSLATION_EN`; the `type` aliases are erased at runtime. QA confirms the measured exact
set; PM re-confirms at the F07 gate). **F07 gate confirmation (DR-29 A): the measured exact set
is 43 files (the card's conditional "43/44" is 43) and 93 barrel symbols.** **No further `tests/f04/dependency-contract.test.mjs`
action** — its DR-14 adaptation landed in F05 QA and `B-02-06` is closed (DR-27 A).

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F07-1 | `CHALLENGE_IDS` is exactly the 16 §2.3 ids in table order; `STRENGTH_CHALLENGE_IDS` exactly the 12 §3.3 ids; `BODY_AREAS` the 13 §2.2 ids; `COMPLETION_VALUES` 5; `COMPLETION_REASONS` 10; `NEXT_DAY_AREAS` 5 | unit + QA list-equality tests |
| AC-F07-2 | Every challenge label and tip equals §2.3 verbatim (15 tips), and `other` has `tip: null`; strength challenges have labels and no tip field | unit + QA verbatim comparison against the spec table |
| AC-F07-3 | `describeRpe` maps 1-2 → `very_easy`, 3-4 → `easy`, 5-6 → `moderate`, 7-8 → `hard`, 9 → `very_hard`, 10 → `maximal`; 0, 11, 5.5, `NaN` → `null` | unit + QA boundary table |
| AC-F07-4 | Each zod schema accepts only its ids (`challengeIdSchema.parse('unknown')` fails, `bodyAreaSchema.parse('knee')` passes, `feltStrengthSchema.parse('3')` fails, `legSorenessSchema.parse(4)` fails, `rpeSchema.parse(0)` and `(11)` fail) | unit + QA invalid tables |
| AC-F07-5 | Translation coverage is exhaustive and exact: every enum id has a non-empty label, and no translation map has a key outside its enum (checked at runtime by comparing `Object.keys`) | unit + QA exhaustive coverage test |
| AC-F07-6 | `REVIEW_ENUMS.schemaVersion === 1` and `REVIEW_TRANSLATION_EN.schemaVersion === 1`; `REVIEW_ENUMS` is frozen | unit + QA tests |
| AC-F07-7 | `enums.ts` contains no English sentence or tip text (translation lives only in `translation.en.ts`), and the A/B/C plus skip-reason literals are not duplicated | QA source scan |
| AC-F07-8 | No label or tip contains HTML/markup, a control character, or exceeds 200 characters | QA text-hygiene test |
| AC-F07-9 | Barrel exports every constant/schema/type, `describeRpe` and `REVIEW_TRANSLATION_EN`; root `pnpm lint`, `pnpm typecheck` (8 `Done`), `pnpm test` ×4 `NODE_ENV`, `pnpm format:check`, `pnpm build` pass | developer + QA command runs |

## Required Test Coverage
- happy path: look up one label per map; `REVIEW_TRANSLATION_EN.challenges.legs_heavy`.
- boundaries: `describeRpe` at every range edge (1, 2, 3, 4, 5, 6, 7, 8, 9, 10) plus
  out-of-range; empty-string label rejection; the 200-character limit.
- invalid input: each schema with an unknown id, wrong type, numeric string, out-of-range
  number.
- failure modes: `challengeIdSchema.safeParse(undefined)` returns failure (no throw);
  `describeRpe` never throws (returns `null`).
- security/XSS: labels/tips are plain text, contain no markup, and are never rendered as
  HTML by this package.
- privacy invariants: no I/O, no network, no `console.`.
- offline / 375 px: not applicable (no UI).

## Risks / Notes
- English labels for ids the spec gives **without** text (body areas, completion reasons,
  pain character/effect/side/when, strength challenges, next-day areas) are PM choices
  (DR-19); they are plain Title-case English derived from the id and can be corrected in
  one file later without touching data.
- The spec's §2.3 tip for `other` is empty → `tip: null` (no invented tip).
- Translation file naming (`translation.en.ts`) is designed so an Indonesian file can be
  added later without touching the constants (Review §4 "English first, Indonesian-ready").
- `describeRpe` reads the `RPE_DESCRIPTORS` table; changing the ranges is a single edit.
