# F04 — Schemas: `Activity` (+ `ActivityLap`), `StrengthSession` (+ sets/exercises, strength templates)

## Goal
Add the two "what actually happened" records: a run activity with its laps (manual entry,
FIT/GPX/TCX/Strava source, heart rate, cadence, elevation, RPE, pain flag, untrusted note,
planned-session link, file hash for duplicate detection) and a strength session log
(template A/B/C, per-exercise sets with planned vs actual reps/weight, skip reasons,
untrusted note). This feature owns the single `strengthTemplateSchema` (`'A' | 'B' | 'C'`)
that `PlannedSession` (F05) and the review enums (F07) reuse.

## Spec References
- `COACH_APP_BUILD_PLAN_V2.md` Phase 1 prompt schema list (`Activity (+laps)`,
  `StrengthSession`).
- `COACH_APP_BUILD_PLAN_V2.md` Phase 7 prompt (manual entry: date/time, distance, duration,
  avg HR, RPE 1-10, pain flag, notes; file upload: start time, distance, moving time,
  avg/max HR, cadence, elevation gain, laps or 1 km auto-splits; duplicate detection by
  sha256 of the file plus (start time, distance); match to the planned session on the same
  local date).
- Appendix D (strength templates A/B/C and their loading phases).
- `COACH_APP_REVIEW_SPEC.md` §3.1 ("Skip exercise with a reason (`pain`, `no_equipment`,
  `time`, `tired`, `other`)"), §3.3 (`note` text, max 200 chars, untrusted), §5
  (`StrengthSet = { setNo, plannedReps, plannedWeightKg, reps, weightKg, done }`).
- `AGENTS.md`: units in meters/seconds; free text is untrusted (truncate, strip control
  characters); validate all external input with zod.
- `docs/reports/decisions.md` DR-17 (strict objects, envelope split), DR-18 (PM field
  defaults: `ActivityLap` shape, denormalized `localDate`, embedded `laps`, naming).

## Requirements
- REQ-F04-1: `packages/shared/src/domain/strength.ts` exports
  `strengthTemplateSchema = z.enum(['A','B','C'])` and `type StrengthTemplate`. It is the
  only definition of the A/B/C set in the package (F05 and F07 import it; nobody re-declares
  the literal).
- REQ-F04-2: `strength.ts` exports `strengthSkipReasonSchema = z.enum(['pain',
  'no_equipment','time','tired','other'])` and `strengthSetSchema` (strict object):
  `setNo` integer 1-20, `plannedReps` integer 0-100 or `null`, `plannedWeightKg` number
  0-500 or `null`, `reps` integer 0-100, `weightKg` number 0-500, `done` boolean — the
  Section 5 `StrengthSet` shape, untouched.
- REQ-F04-3: `strength.ts` exports `strengthExerciseSchema` (strict object):
  `exerciseId` (string 1-100), `name` (string 1-200), `skipped` (boolean),
  `skipReason` (`strengthSkipReasonSchema` or `null`), `sets` (array of `strengthSetSchema`,
  ≤ 20). Cross-field rule: `skipped: true` requires a non-null `skipReason`; `skipped:
  false` requires `skipReason: null`.
- REQ-F04-4: `strength.ts` exports `strengthSessionSchema` (strict object) and
  `type StrengthSession`: the F01 record envelope plus `date` (`localDateSchema`),
  `template` (`strengthTemplateSchema`), `plannedSessionId` (`ulidSchema` or `null`),
  `exercises` (array of `strengthExerciseSchema`, ≤ 30) and an optional `note`
  (`safeTextSchema(200)`).
- REQ-F04-5: `packages/shared/src/domain/activity.ts` exports `activityLapSchema` (strict
  object) and `type ActivityLap`: `index` integer 1-500, `distanceM` number > 0 ≤ 200000,
  `durationS` number 0-604800, `avgHr` integer 25-250 or `null`.
- REQ-F04-6: `activity.ts` exports `activitySchema` (strict object) and `type Activity`:
  the F01 record envelope plus `source` (`'manual' | 'fit' | 'gpx' | 'tcx' | 'strava'`),
  `startTime` (`isoDateTimeSchema`, UTC), `localDate` (`localDateSchema`, the calendar date
  of `startTime` in the user's timezone — denormalized for same-local-date matching),
  `distanceM` (number > 0 ≤ 500000), `movingTimeS` (number 0-604800), optional
  `elapsedTimeS` (number 0-604800), `avgHr` and `maxHr` (integer 25-250 or `null`),
  `cadence` (number 0-300 or `null`, steps per minute), `elevationGainM` (number 0-10000 or
  `null`), `rpe` (integer 1-10 or `null`), `painFlag` (boolean), `note`
  (`safeTextSchema(200)` or `null`), `plannedSessionId` (`ulidSchema` or `null`),
  `fileSha256` (`^[0-9a-f]{64}$` or `null`) and `laps` (array of `activityLapSchema`,
  ≤ 500, may be empty).
- REQ-F04-7: `laps` is embedded in the activity document (`Activity.laps`); the separate
  `laps` storage collection (Phase 5) indexes the same `ActivityLap` shape. No second lap
  type is defined.
- REQ-F04-8: Every schema is strict (unknown keys rejected at every level), record schemas
  embed the F01 envelope, and parse errors carry the offending field path.
- REQ-F04-9: `packages/shared/src/index.ts` re-exports `strengthTemplateSchema`,
  `StrengthTemplate`, `strengthSkipReasonSchema`, `strengthSetSchema`,
  `strengthExerciseSchema`, `strengthSessionSchema`, `StrengthSession`,
  `activityLapSchema`, `ActivityLap`, `activitySchema`, `Activity`.

## Scope In
- `domain/activity.ts`, `domain/strength.ts`, the barrel update, colocated tests.

## Scope Out
- FIT/GPX/TCX/Strava parsing, Web Worker, duplicate detection, matching, "missed" marking —
  `apps/web` (Phase 6). This feature defines only the record shape.
- `StrengthReview` / `StrengthExerciseReview` (the post-session review, Review §3.2-3.4) →
  F09; this card's `StrengthSession` is the logged session (`template`, `sets`, `reps`,
  `weightKg`, per §3.1) and carries no review fields.
- `PlannedSession` and `Plan` (F05); `Advice`, `Adjustment`, agent schemas (F06); review enums for
  the whole review surface (F07) — F07 imports the two enums defined here.

## Interface Contract
```ts
// packages/shared/src/domain/strength.ts
export const strengthTemplateSchema: z.ZodEnum<{ A: 'A'; B: 'B'; C: 'C' }>;
export type StrengthTemplate = 'A' | 'B' | 'C';
export const strengthSkipReasonSchema: z.ZodEnum<{ pain: 'pain'; no_equipment: 'no_equipment'; time: 'time'; tired: 'tired'; other: 'other' }>;
export const strengthSetSchema: z.ZodObject<...>;        // strictObject, no envelope
export type StrengthSet = z.infer<typeof strengthSetSchema>;
export const strengthExerciseSchema: z.ZodObject<...>;   // strictObject, no envelope
export type StrengthExercise = z.infer<typeof strengthExerciseSchema>;
export const strengthSessionSchema: z.ZodObject<...>;    // strictObject + recordBaseShape
export type StrengthSession = z.infer<typeof strengthSessionSchema>;

// packages/shared/src/domain/activity.ts
export const activityLapSchema: z.ZodObject<...>;        // strictObject, no envelope
export type ActivityLap = z.infer<typeof activityLapSchema>;
export const activitySchema: z.ZodObject<...>;           // strictObject + recordBaseShape
export type Activity = z.infer<typeof activitySchema>;
```

## Allowed Files
- `packages/shared/src/domain/activity.ts`, `packages/shared/src/domain/strength.ts`
- `packages/shared/src/index.ts`
- colocated tests `packages/shared/src/domain/*.test.ts`
- `docs/reports/phase-02/features/F04-activity-and-strength-schemas-dev-report.md`

QA-owned only: `tests/phase-02/f04-*/**`, `docs/reports/phase-02/features/F04-*-test-report.md`,
`tests/f01/workspace-contract.test.mjs` (F04 adds `domain/{activity,strength}.ts` + their
colocated tests, so the recursive exact `packages/shared/src` pin grows **25 → 29** files and
the file-count floor follows — DR-14 item 3 / DR-24 A / DR-25, scoping-only, exact set,
stricter), `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (extend the exact
barrel-symbol pin **27 → 34** with the seven REQ-F04-9 runtime symbols:
`strengthTemplateSchema`, `strengthSkipReasonSchema`, `strengthSetSchema`,
`strengthExerciseSchema`, `strengthSessionSchema`, `activityLapSchema`, `activitySchema`).

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F04-1 | A minimal manual activity (`source: 'manual'`, UTC `startTime`, `localDate`, distance, moving time, `avgHr: null`, `maxHr: null`, `cadence: null`, `elevationGainM: null`, `rpe: null`, `painFlag: false`, `note: null`, `plannedSessionId: null`, `fileSha256: null`, `laps: []`, envelope) parses; a file-imported activity with 3 laps and all metrics set parses | unit + QA happy path |
| AC-F04-2 | `Activity` rejects `source: 'garmin'`, a non-UTC `startTime` (`+07:00`), `localDate: '2026-12-06T00:00:00Z'`, `distanceM: 0`, `movingTimeS: -1`, `rpe: 0`, `rpe: 11`, `cadence: 301`, `elevationGainM: -1`, `fileSha256: 'abc'` (not 64 lowercase hex), `plannedSessionId: 'not-a-ulid'`, an unknown key, and a missing `deletedAt` | unit + QA invalid table |
| AC-F04-3 | `Activity.note` strips control characters, accepts HTML as plain text, rejects 201 chars; `note: null` is accepted | unit + QA untrusted-text tests |
| AC-F04-4 | `ActivityLap` rejects `index: 0`, `distanceM: 0`, `durationS: -1`, `avgHr: 300`, an extra key; accepts `avgHr: null`; a 201-lap activity parses and a 501-lap activity fails | unit + QA boundary tests |
| AC-F04-5 | `strengthTemplateSchema` accepts exactly `A`, `B`, `C` (and nothing else); `strengthSessionSchema` rejects `template: 'D'`, a non-ULID `plannedSessionId`, 31 exercises, and an extra key | unit + QA accept/reject tests |
| AC-F04-6 | `strengthExerciseSchema` rejects `skipped: true` with `skipReason: null` (error path names `skipReason`) and `skipped: false` with a non-null `skipReason`; accepts `skipped: true` with each of the five reasons and `skipped: false` with `null` | unit + QA cross-field tests |
| AC-F04-7 | `strengthSetSchema` matches the Section 5 shape: `plannedReps`/`plannedWeightKg` accept `null`, `reps`/`weightKg` reject negatives and non-integers (`reps: 8.5`), `done: false` is accepted, an extra key fails | unit + QA tests |
| AC-F04-8 | `StrengthSession.note` is optional and, when present, obeys `safeTextSchema(200)` (control chars stripped, 201 chars rejected) | unit + QA untrusted-text tests |
| AC-F04-9 | The A/B/C literal appears in exactly one module (`domain/strength.ts`); `index.ts` re-exports all eleven names in REQ-F04-9 | QA source scan + export check |
| AC-F04-10 | Readable errors for every rejection in AC-F04-2/4/5/6/7 (issue path + non-empty message); root `pnpm lint`, `pnpm typecheck` (8 `Done`), `pnpm test` ×4 `NODE_ENV`, `pnpm format:check`, `pnpm build` pass | QA error-shape tests + command runs |

## Required Test Coverage
- happy path: manual activity, imported activity with laps, strength session template A with
  three exercises and one skipped exercise.
- boundaries: empty `laps`, 500 laps, `rpe` 1 and 10, `avgHr`/`maxHr` bounds, 200-char note,
  `plannedSessionId: null`, `setNo` 1 and 20, `reps: 0`, `weightKg: 0`, 30 exercises.
- invalid input: every rejection vector above, wrong types, `undefined` vs `null` where the
  contract says `null`, extra keys nested in laps/sets/exercises.
- failure modes: `safeParse` of `null`/`[]`/`'x'` returns failure, never throws.
- security/XSS: HTML note stored verbatim as text; control characters stripped; no HTML
  produced by the schema.
- privacy invariants: no I/O, no network, no `console.` in the two modules; no health data
  leaves the package.
- offline / 375 px: not applicable (no UI).

## Risks / Notes
- `ActivityLap` field names, the embedded `laps` array, the denormalized `localDate` and the
  `cadence` unit (steps per minute) are PM defaults (DR-18); the Phase 6 import card must
  fill them exactly and may extend the lap shape only with its own card + record.
- `Activity.rpe` (quick manual RPE) and the later `RunReview.rpe` (F09) are separate fields
  by spec; the review is the richer record.
- `fileSha256` is lowercase hex only; the Phase 6 parser must normalize case before parse.
- Bounds (500 km, 604800 s, 500 laps) are sanity limits, not plausibility judgements.
