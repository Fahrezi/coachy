# F04 Developer Report

## Task
F04 — Schemas: `Activity` (+ `ActivityLap`), `StrengthSession` (+ sets/exercises, strength templates)

Branch `phase-02-shared-schemas`. Implemented the card's interface contract exactly: two new
strict-schema modules (`domain/activity.ts`, `domain/strength.ts`), the `src/index.ts` barrel
re-export, and colocated Vitest tests. Every schema is `z.strictObject` at every nesting level,
the two record schemas embed the F01 envelope (`recordBaseShape`), the only imports are `zod`
plus relative F01 modules, and both modules are pure (no clock, randomness, I/O, network or
`console.`). No file outside the card's Allowed Files was touched: `tests/**`, PM docs, specs,
`.openidea/`, `.commandcode/taste/taste.md` (pre-existing modification) and
`packages/shared/src/units/barrel.test.ts` / `src/index.test.ts` are untouched. `git status
--short` shows only the two new domain modules, their two test files, the modified
`packages/shared/src/index.ts` and this report.

## Files Changed
- `packages/shared/src/domain/activity.ts` — new (84 lines): `activityLapSchema` (strict, no
  envelope: `index` int 1-500, `distanceM` > 0 ≤ 200000, `durationS` 0-604800, `avgHr` int
  25-250 or `null`) + `type ActivityLap`; `activitySchema` (strict) = envelope +
  `source` (`'manual'|'fit'|'gpx'|'tcx'|'strava'`, module-private enum), `startTime`
  (`isoDateTimeSchema`), `localDate` (`localDateSchema`), `distanceM` > 0 ≤ 500000,
  `movingTimeS` 0-604800, optional `elapsedTimeS` 0-604800, `avgHr`/`maxHr` int 25-250 or
  `null`, `cadence` 0-300 or `null` (steps per minute), `elevationGainM` 0-10000 or `null`,
  `rpe` int 1-10 or `null`, `painFlag` boolean, `note` `safeTextSchema(200)` or `null`,
  `plannedSessionId` `ulidSchema` or `null`, `fileSha256` `^[0-9a-f]{64}$` or `null`, `laps`
  `activityLapSchema[]` max 500 (may be empty). No `laps` sub-type is defined elsewhere
  (REQ-F04-7: `laps` is embedded; the Phase 5 collection indexes the same shape).
- `packages/shared/src/domain/strength.ts` — new (107 lines): `strengthTemplateSchema =
  z.enum(['A','B','C'])` + `type StrengthTemplate` (**the single A/B/C definition**);
  `strengthSkipReasonSchema = z.enum(['pain','no_equipment','time','tired','other'])`;
  `strengthSetSchema` (strict, the Review §5 `StrengthSet` shape verbatim: `setNo` int 1-20,
  `plannedReps` int 0-100 or `null`, `plannedWeightKg` 0-500 or `null`, `reps` int 0-100,
  `weightKg` 0-500, `done` boolean) + `type StrengthSet`; `strengthExerciseSchema` (strict:
  `exerciseId` 1-100, `name` 1-200, `skipped`, `skipReason` or `null`, `sets` max 20) with a
  `.superRefine` cross-field rule reporting on the `skipReason` path + `type StrengthExercise`;
  `strengthSessionSchema` (strict) = envelope + `date`, `template`
  (`strengthTemplateSchema`), `plannedSessionId` (`ulidSchema` or `null`), `exercises` max 30,
  optional `note` (`safeTextSchema(200).optional()`) + `type StrengthSession`.
- `packages/shared/src/index.ts` — added two `export *` lines (`./domain/activity` and
  `./domain/strength`, alphabetical; the eleven pre-existing lines are byte-identical). New
  runtime barrel symbols: `activityLapSchema`, `activitySchema`, `strengthTemplateSchema`,
  `strengthSkipReasonSchema`, `strengthSetSchema`, `strengthExerciseSchema`,
  `strengthSessionSchema` (**7**; the four types `Activity`, `ActivityLap`, `StrengthTemplate`,
  `StrengthSession` — plus `StrengthSet`/`StrengthExercise` — are erased at runtime, so the
  exact runtime surface is 27 → **34**, matching the card's QA guard line).
- `packages/shared/src/domain/activity.test.ts` — new (580 lines, 37 tests).
- `packages/shared/src/domain/strength.test.ts` — new (647 lines, 46 tests).
- `docs/reports/phase-02/features/F04-activity-and-strength-schemas-dev-report.md` — this report.

No dependency, config, lockfile, root script, `tests/**` or root-config change.
`pnpm install --frozen-lockfile` reports nothing to install.

## How To Run
```sh
# from repo root, Node v22.19.0, pnpm 10.18.0 (pinned packageManager)
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test                          # and with NODE_ENV=development|test|production
pnpm format:check
pnpm build
# focused shared package run
pnpm exec vitest run --project packages/shared
# focused F04 files
pnpm exec vitest run --project packages/shared src/domain/activity.test.ts src/domain/strength.test.ts
```

## Tests Added
83 new colocated Vitest tests (shared package 406 → 489; root suite 607 → 690):

- `domain/activity.test.ts` (37) — exact 21-key shape (envelope + 16 activity fields) and
  identity of the five embedded `recordBaseShape` schemas; AC-F04-1 minimal manual activity
  parses and returns unchanged; AC-F04-1 imported activity (`source: 'fit'`, 3 laps, every
  metric set) parses and returns unchanged; all five `source` values; optional `elapsedTimeS`
  (absent → `undefined`, `null` rejected); full numeric-bound grid (`distanceM` 0.5 / 8000 /
  42195.5 / 500000, `movingTimeS` 0 / 604800, `elapsedTimeS` 0 / 604800, `avgHr`/`maxHr` 25 /
  150 / 250, `cadence` 0 / 182 / 300, `elevationGainM` 0 / 312 / 10000, `rpe` 1 / 5 / 10,
  non-null `deletedAt`, `painFlag: true`). AC-F04-2 rejections: `source: 'garmin'` / `'MANUAL'`
  / `''` / `null` / `1`; `startTime` `+07:00`, `+07:00` with millis, zone-less, date-only,
  `2026-02-30T05:30:00Z`, `24:00:00`, lowercase `t`/`z`, `''`, number; `localDate`
  `2026-12-06T00:00:00Z`, `2026-02-30`, `2026-12-6`, `20261206`, `''`, `null`; `distanceM`
  0 / -1 / -0.5 / 500000.01 / `NaN` / `Infinity`; `movingTimeS` -1 / 604800.01 / `NaN` /
  `Infinity`; `elapsedTimeS` -1 / 604800.01; `avgHr` and `maxHr` 24 / 251 / 150.5 / -1 /
  `NaN`; `cadence` -1 / 301 / `NaN` / `Infinity`; `elevationGainM` -1 / 10000.01 / `NaN`;
  `rpe` 0 / 11 / 5.5 / -1 / `NaN`; `fileSha256` `'abc'`, `''`, 64 uppercase hex, 63/65 chars,
  `'g'`-padded, 32 chars, embedded space, number (and `'a'.repeat(64)`,
  `'0123456789abcdef'.repeat(4)` accepted); `plannedSessionId` `'not-a-ulid'`, lowercase ULID,
  25-char ULID, `''`, `42`; non-boolean and missing `painFlag`; broken/missing envelope
  (non-ULID id, `schemaVersion: 2`, offset `createdAt`, date-only `updatedAt`,
  `deletedAt: undefined` / `'yesterday'` / missing); extra top-level keys (`paceSecPerKm`,
  `extra`, `start_time`) and an own `__proto__` key from parsed JSON; multi-field failure
  reports every path. AC-F04-3 note: `null`, `''`, 200 chars accepted; 201 chars, number and
  explicit `undefined` rejected; control characters (`\u0000`, `\u0007`, `\u007f`, `\u009b`)
  stripped while `\n`/`\t` survive; HTML (`<b>`, `<script>`, `&amp;`) kept verbatim as text.
  Laps (AC-F04-4, REQ-F04-7): empty, 200 and 500 laps accepted, 501 rejected on path `laps`
  (lap fields stay in range so only the array bound can fail); nested lap field failures on
  `laps.0.distanceM` and `laps.1.avgHr`; extra key in a lap reported on parent `laps.0`.
  `activityLapSchema` standalone: exact 4-key shape, no envelope, `avgHr: null` accepted,
  bounds (index 1/500, distance 0.5/200000, duration 0/604800, `avgHr` 25/250), rejections
  (index 0 / 501 / -1 / 1.5 / `NaN`, distance 0 / -1 / 200000.01, duration -1 / 604800.01,
  `avgHr` 24 / 300 / 150.5, missing field, extra key, non-object). Failure modes: non-objects
  fail without throwing; `safeParse` never throws on `{}`, `'{'` or `laps: 'none'`. Barrel: both
  schemas re-exported as the exact module bindings and validate through the barrel.
- `domain/strength.test.ts` (46) — `strengthTemplateSchema`: `options` pinned to `['A','B','C']`,
  each accepted, and `'D'`, `'a'`, `'b'`, `'AB'`, `''`, `' A'`, `'A '`, `1`, `null`,
  `undefined`, `{}` rejected. `strengthSkipReasonSchema`: `options` pinned to the five reasons,
  each accepted, and `'PAIN'`, `'no equipment'`, trailing space, `'illness'`, `''`, `0`, `null`
  rejected. `strengthSetSchema`: exact 6-key shape (`setNo`, `plannedReps`, `plannedWeightKg`,
  `reps`, `weightKg`, `done`), no envelope; completed set and null-planned set parse unchanged;
  bounds (`setNo` 1/20, `plannedReps` 0/100/`null`, `plannedWeightKg` 0/500/42.5/`null`, `reps`
  0/100, `weightKg` 0/42.5/500, `done: false`); rejections (`setNo` 0/21/-1/1.5/`NaN`/`'1'`/
  `null`, `reps` -1/8.5/101/`NaN`/`'8'`/`null`, `plannedReps` -1/8.5/101, `weightKg` -1/-0.5/
  500.01/`NaN`/`'40'`/`null`, `plannedWeightKg` -1/500.01, non-boolean `done`, missing field);
  extra key `rpe` reported on the root path with the key in `keys` and the message; non-object
  input fails without throwing. `strengthExerciseSchema` (AC-F04-6): exact 5-key shape;
  completed and skipped exercises parse unchanged; `skipped: true` with each of the five reasons
  accepted; `skipped: true` + `skipReason: null` rejected with the issue on path `skipReason`
  and `skipReason` in the message; `skipped: false` + any of the five reasons rejected the same
  way; `exerciseId` 1/100 and `name` 1/200 accepted, empty/101/201/non-string rejected;
  `sets` empty and 20 accepted, **21 rejected on path `sets`**; nested set failure on
  `sets.1.reps`; extra key on the exercise (`note`) and nested in a set (`tempo`, parent path
  `sets.0`); non-object input fails without throwing. `strengthSessionSchema` (AC-F04-5):
  exact 10-key shape (envelope + `date`, `template`, `plannedSessionId`, `exercises`, `note`),
  envelope identity, `shape.template` **is** `strengthTemplateSchema`; template A session with
  three exercises and one skipped exercise parses and returns unchanged; all three templates;
  optional note absent → `undefined`; `plannedSessionId` `null` and valid ULID; non-null
  `deletedAt`; empty exercises and **30 accepted, 31 rejected on path `exercises`**; rejections
  (`template` `'D'`/`'a'`/`''`/`null`/`1`, non-ULID `plannedSessionId`, malformed `date`, broken
  or missing envelope); cross-field violation nested inside a session reported on
  `exercises.0.skipReason`; extra keys on the root (`rpe`), in an exercise (`form`, parent
  `exercises.0`) and in a set (`tempo`, parent `exercises.0.sets.0`); own `__proto__` key;
  multi-field report. AC-F04-8 note: 200 chars accepted, 201 rejected, `null` and number
  rejected (optional, not nullable), control characters stripped, HTML kept as text. Failure
  modes: non-objects fail without throwing, `safeParse` never throws. Barrel: the five schemas
  re-exported as the exact module bindings and a session validates through the barrel.

Test-harness note: every helper asserts a non-empty `issue.message` and the exact `issue.path`;
unknown-key assertions check the **parent** path plus the key name in `issue.keys` and in
`issue.message` (DR-25 B), never a key path. No test was skipped, focused, weakened, and no
expected vector was hardcoded from output.

## Commands Run
Environment: macOS (Darwin), Node v22.19.0, pnpm 10.18.0, repo root, branch
`phase-02-shared-schemas`.

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 515ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (exit 0) | `> eslint .` then no problems reported |
| `pnpm typecheck` | PASS (exit 0) | `packages/storage typecheck: Done` / `packages/shared typecheck: Done` — `grep -c "typecheck: Done"` = **8** |
| `pnpm test` (`NODE_ENV` unset) | PASS (exit 0) | `Test Files  35 passed (35)` / `Tests  690 passed (690)` |
| `NODE_ENV=development pnpm test` | PASS (exit 0) | `Test Files  35 passed (35)` / `Tests  690 passed (690)` |
| `NODE_ENV=test pnpm test` | PASS (exit 0) | `Test Files  35 passed (35)` / `Tests  690 passed (690)` |
| `NODE_ENV=production pnpm test` | PASS (exit 0) | `Test Files  35 passed (35)` / `Tests  690 passed (690)` |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) | `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `PWA v2.0.0 … precache 7 entries (347.71 KiB)` / `apps/web build: Done` (identical to the F03 baseline) |
| `pnpm exec vitest run --project packages/shared src/domain/activity.test.ts src/domain/strength.test.ts` | PASS (exit 0) | `strength.test.ts (46 tests)` / `activity.test.ts (37 tests)` / `Test Files  2 passed (2)` / `Tests  83 passed (83)` |
| `pnpm exec vitest run --project packages/shared` | PASS (exit 0) | `Test Files  15 passed (15)` / `Tests  489 passed (489)` (F01/F02/F03 files unchanged: pace 65, duration 49, local-date 50, week 22, primitives 68, records 12, text 15, ulid 37, index 6, units/barrel 5, goal 20, profile 30, settings 27) |
| purity grep over `domain/activity.ts` and `domain/strength.ts` (`Date.now`, `Math.random`, `console.`, `fetch(`, `crypto`, `new Date()`, `process.env`, `node:`) | PASS | no matches (`grep` exit 1) |
| A/B/C literal scan (`grep -rn "'A', 'B', 'C'" packages/shared/src/domain/*.ts \| grep -v test`) | PASS | exactly one match: `packages/shared/src/domain/strength.ts:43:export const strengthTemplateSchema = z.enum(['A', 'B', 'C']);` |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` (QA suite, read-only) | 918 pass / **1 fail** — expected, QA-owned | See Known Gaps 2 |
| `node --test tests/f01/workspace-contract.test.mjs` (QA guard, read-only) | 54 pass / **1 fail** — expected, QA-owned | See Known Gaps 1 |
| `node --test` on the six phase-02 `*.test.mjs` guards (read-only) | PASS ×6 | `f01-source-scan` 10/0, `f02-source-scan` 8/0, `f03-source-scan` 20/0, `f01-workspace-manifest` 9/0, `f01-vite-ignore-config` 14/0, `f02-timezone-sweep` 3/0 |

## Assumptions
1. **`weightKg` / `plannedWeightKg` accept fractional kilograms** (AC-F04-7 vs REQ-F04-2 wording
   tension, flagged). AC-F04-7 reads "`reps`/`weightKg` reject negatives and non-integers
   (`reps: 8.5`)", while REQ-F04-2 — the field contract — says "`reps` **integer** 0-100,
   `weightKg` **number** 0-500", and Review §5 prints `weightKg: number` with no integer
   annotation (the spec writes `// 0-10 integer` when it means an integer, as on `severity`).
   I implemented the requirement: `reps`/`plannedReps` are integers (so `reps: 8.5` fails),
   `weightKg`/`plannedWeightKg` are plain numbers (so `42.5` and `7.5` kg parse, `-1` and
   `500.01` fail). Fractional plates are real (2.5 / 7.5 kg). If PM wants integer weights, it
   is a one-token change in `strengthSetSchema` plus its bounds tests; flagged for QA/PM rather
   than decided silently.
2. **`exerciseId` and `name` are plain bounded strings, not `safeTextSchema`** (REQ-F04-3 gives
   `string 1-100` and `string 1-200`; REQ-F04-4 names `safeTextSchema(200)` only for the
   session `note`). No control-character stripping or HTML handling is applied to `name`; the
   UI must still render it as text. A later card can tighten it if the PM wants.
3. **`strengthExerciseSchema` cross-field rule is a `.superRefine`**, so the failure is a
   `custom` issue on path `['skipReason']` (and `['exercises', '0', 'skipReason']` inside a
   session) with a message that names the field (`skipReason must be one of the skip reasons
   when skipped is true` / `skipReason must be null when skipped is false`). `.superRefine`
   returns the same `ZodObject`, so `.shape` and the strict unknown-key check still apply
   (both asserted).
4. **`Activity.note` is `safeTextSchema(200).nullable()`** — `null` is a valid value (the
   manual form may leave notes empty), a string is length-checked **before** transformation
   (so 201 characters fail, never truncate), then control characters are stripped. Same helper
   semantics as F01.
5. **`Activity` and `ActivityLap` share one heart-rate schema** (int 25-250, nullable) — the
   card gives the same bounds for `avgHr`, `maxHr` and the lap `avgHr`, so one module-private
   schema keeps them from drifting. Not exported (the barrel surface must stay exactly the
   contracted 34 runtime symbols).
6. **The `source` enum is module-private** (`activitySourceSchema`) for the same reason — the
   card contracts no `activitySourceSchema` export, and QA's barrel pin is an exact set.
7. **`laps`, `sets`, `exercises` lower bounds are 0** — "may be empty" for `laps`, and a skipped
   exercise legitimately has `sets: []`; the card pins only the upper bounds (500 / 20 / 30).
8. **`strengthSessionSchema.note` is optional, not nullable** (REQ-F04-4 "optional `note`"), so
   `note: null` fails and an absent `note` parses to `undefined`; `Activity.note` is the
   opposite (`… or null`, required).
9. **`rpe` and `cadence`/`elevationGainM`/`avgHr`/`maxHr` are required keys that accept `null`**
   (`undefined` is rejected), and `elapsedTimeS` is the only optional key on `Activity`.
10. **No source scan from the colocated tests.** `tests/f01/workspace-contract.test.mjs` forbids
    `node:` imports in every file under `packages/shared/src` (tests included), so the
    purity/no-`any`/single-enum checks are QA source scans (the grep evidence above). The
    colocated tests pin the runtime shape instead.

## Known Gaps
1. **`tests/f01/workspace-contract.test.mjs` needs the F04 file-set extension (expected,
   QA-owned).** 54 pass / 1 fail on "src contains only .ts files in the Phase 02 plan layout
   (F01 + F02 + F03 set, extended per feature)": the pinned 25-file list now sees
   `domain/{activity,strength}{,.test}.ts`. This is the point-in-time guard the F04 card's
   "QA-owned only" line (DR-14 item 3 / DR-24 A / DR-25) tells QA to extend to **29** files
   (still exact, recursive, with the matching floor). The developer did not edit `tests/**`
   (DR-10 rule 1 / DR-14 item 5).
2. **`tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` needs the F04 barrel
   extension (expected, QA-owned).** 918 pass / 1 fail on "exports exactly the contracted runtime
   surface (plus ULID_LENGTH), nothing extra"; the diff is **exactly** the seven contracted
   symbols from REQ-F04-9 (`activityLapSchema`, `activitySchema`, `strengthExerciseSchema`,
   `strengthSessionSchema`, `strengthSetSchema`, `strengthSkipReasonSchema`,
   `strengthTemplateSchema`) — 27 → 34, with **no** unexpected export (the module-private
   `activitySourceSchema` and the helper schemas never leak). Same DR-14 / DR-24 / DR-25 pattern
   as F02 and F03.
3. **Phase 01 regression suites (`tests/f02`…`tests/f07`) were not run here** — the phase-end
   regression in `WORKFLOW.md` §3 covers them (same scope as the F02/F03 dev reports).
4. **`weightKg` fractional decision (Assumption 1)** and **`name` not stripped (Assumption 2)**
   are the two places where the card's wording leaves room; both are implemented literally from
   the Requirements section and flagged for QA/PM.

## Safety-Critical Code To Review
- **Bounds on untrusted input (adversarial class).** Every numeric field has both bounds and
  rejects `NaN`, `±Infinity`, wrong types, `null` (where non-nullable) and fractions where the
  contract says integer: `distanceM` 0 / 500000.01, `movingTimeS` -1 / 604800.01, `avgHr`/
  `maxHr` 24 / 251 / 150.5, `cadence` -1 / 301, `elevationGainM` -1 / 10000.01, `rpe` 0 / 11 /
  5.5, lap `index` 0 / 501 / 1.5, lap `distanceM` 0 / 200000.01, lap `durationS` -1 / 604800.01,
  lap `avgHr` 24 / 300, `setNo` 0 / 21 / 1.5, `reps` -1 / 101 / 8.5, `weightKg` -1 / 500.01.
  Array ceilings are enforced too: **laps ≤ 500 (501 rejected)**, **sets ≤ 20 (21 rejected)**,
  **exercises ≤ 30 (31 rejected)** — the array-bound tests keep the element fields in range so
  only the ceiling can fail.
- **Duplicate-detection hash is strict.** `fileSha256` accepts lowercase hex only, exactly 64
  characters (uppercase, truncated, padded, short and non-hex vectors all rejected) — the
  Phase 6 importer must normalize case before parse, as the card notes.
- **Untrusted free text.** `Activity.note` (nullable) and `StrengthSession.note` (optional) go
  through `safeTextSchema(200)`: control characters `\u0000`, `\u0007`, `\u007f`, `\u009b` are
  stripped, `\n`/`\t` survive, a 201-character note **fails** (never silently truncates), and
  HTML markup (`<b>`, `<script>`, `&amp;`) is stored and returned **verbatim** with no escaping
  or evaluation in the schema — the UI must render it as text. Asserted for both schemas.
- **Strict objects at every nesting level.** Unknown keys are rejected on the activity root, a
  lap (`laps.0`), the session root, an exercise (`exercises.0`) and a set
  (`exercises.0.sets.0`), including an own `__proto__` key created by `JSON.parse` (no
  prototype-pollution surface, no silent extra-field acceptance). No `.passthrough()`, no
  `.default()`, no coercion, no `any`, no ts suppression.
- **Cross-field integrity of skip logging.** `skipped: true` without a reason and
  `skipped: false` with a reason are both rejected (the engine must never read a skip with no
  reason, nor a completed exercise flagged with a skip cause), and the issue path is
  `skipReason` at each nesting level.
- **Single enum definitions.** `strengthTemplateSchema` (A/B/C) exists once, in
  `domain/strength.ts` — verified by grep, one match in the whole package — so F05's
  `PlannedSession` and F07's review enums cannot drift from the template set; the session
  schema's `template` field is asserted to be that exact schema object. `strengthSkipReasonSchema`
  is likewise defined once.
- **Envelope reuse, not re-declaration.** Both record schemas spread `recordBaseShape` and the
  five envelope schemas are asserted to be the *same* objects (`toBe`), so the ULID /
  `schemaVersion: 1` / UTC-instant / required-`deletedAt` rules cannot drift.
- **Pure modules / privacy boundary.** Only `zod` plus relative F01 modules are imported; the
  grep over both modules finds no clock, randomness, `crypto`, `process`, network, `console.`
  or filesystem access. Nothing in these schemas performs I/O or moves health data anywhere.
- **QA flag:** both modules are data-contract code (a pain flag, heart rate, RPE and health
  notes live in these records) — please add adversarial/property coverage on the untrusted-text
  and bounds surfaces above.
