# F03 Developer Report

## Task
F03 — Schemas: `Goal`, `FitnessProfile` (+ `RunResult`), `UserSettings`

Branch `phase-02-shared-schemas`. Implemented the card's interface contract exactly, including
the card's barrel note (the shared barrel/binding assertions live in
`packages/shared/src/units/barrel.test.ts`, which is **not** in this card's Allowed Files, so
F03's barrel assertions were placed in the colocated `packages/shared/src/domain/*.test.ts`
files instead and that file was **not** edited).

Three new strict-schema modules, the `src/index.ts` barrel re-export, and colocated Vitest
tests. All schemas are `z.strictObject` at every nesting level, embed the F01 record envelope
(`recordBaseShape`) where the card requires one, import only `zod` plus relative F01 modules,
and are pure (no clock, no randomness, no I/O, no `console.`, no HTML handling, no credential
field). No file outside the card's Allowed Files was edited: `tests/**`, PM docs, specs,
`.openidea/`, `.commandcode/taste/taste.md`, `apps/web/.vite/`, `packages/shared/src/units/barrel.test.ts`
and `packages/shared/src/index.test.ts` are untouched (`git status --short` shows only
`packages/shared/src/index.ts` modified plus the new `packages/shared/src/domain/` directory,
besides the pre-existing `.commandcode/taste/taste.md` modification and `.openidea/`).

## Files Changed
- `packages/shared/src/domain/goal.ts` — new (28 lines): `goalSchema` (`z.strictObject`) =
  envelope + `distance_m` (`z.number().gt(0).lte(200000)`), `time_s`
  (`z.number().int().gt(0).lte(604800)`), `raceDate` (`localDateSchema`), `bGoalTimeS`
  (`z.number().int().gt(0).lte(604800).optional()`); `type Goal = z.infer<typeof goalSchema>`.
- `packages/shared/src/domain/profile.ts` — new (64 lines): `runResultSchema` (strict, no
  envelope: `distance_m`, `time_s`, `date`, `allOut`) + `type RunResult`; the single
  `injuryHistorySchema = z.enum(['none','minor','recurring'])` (reused by the agent snapshot in
  F06); `fitnessProfileSchema` (strict) = envelope + `results` (`runResultSchema[]`, max 50),
  `longestRecentRunKm` (0-200), `avgWeeklyKm4w` (0-500), `runsPerWeek` (int 0-7), `runDays` /
  `strengthDays` (weekday arrays, max 7, **no duplicate weekday** via a `.refine` that reports
  on the array path), `experienceMonths` (0-1200), `injuryHistory`, and optional `restingHr`
  (int 25-120), `maxHr` (int 60-250), `age` (int 5-120); `type FitnessProfile`.
- `packages/shared/src/domain/settings.ts` — new (50 lines): `DEFAULT_AI_MONTHLY_CALL_BUDGET =
  20`; `userSettingsSchema` (strict) = envelope + `timezone` (string 1-64), `units`
  (`'metric' | 'imperial'`), `defaultSessionTimes` (`{ quality, long, strength }` all
  `hhmmSchema`, strict) and `ai` (`{ enabled, monthlyCallBudget int 0-1000, provider? ≤ 100,
  model? ≤ 100 }`, strict); `type UserSettings`. No `.default()` anywhere, no default timezone
  constant, and no credential field or credential-word identifier/comment (grep below).
- `packages/shared/src/index.ts` — added three `export * from './domain/…'` lines (now eleven
  relative re-exports; the F01/F02 lines are byte-identical). New runtime barrel symbols:
  `goalSchema`, `runResultSchema`, `injuryHistorySchema`, `fitnessProfileSchema`,
  `userSettingsSchema`, `DEFAULT_AI_MONTHLY_CALL_BUDGET` (**6**; types `Goal`, `RunResult`,
  `FitnessProfile`, `UserSettings` are erased at runtime, as `Weekday` already was in F01).
- `packages/shared/src/domain/goal.test.ts` — new (247 lines, 20 tests).
- `packages/shared/src/domain/profile.test.ts` — new (415 lines, 30 tests).
- `packages/shared/src/domain/settings.test.ts` — new (362 lines, 27 tests).
- `docs/reports/phase-02/features/F03-goal-profile-settings-schemas-dev-report.md` — this
  report.

No dependency, config, lockfile, root script or `tests/**` change. `pnpm install
--frozen-lockfile` reports nothing to install.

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
# focused F03 files
pnpm exec vitest run --project packages/shared src/domain
```

## Tests Added
77 new colocated Vitest tests (shared package 329 → 406; root suite 530 → 607):

- `domain/goal.test.ts` (20) — exact shape (envelope + 4 fields) and identity of the five
  embedded `recordBaseShape` schemas; minimal card goal parses and returns unchanged;
  `bGoalTimeS` absent and positive-int; fractional distance + non-null `deletedAt`; boundary
  grid (`distance_m` 1…200000 × `time_s` 1…604800) and a leap-day race date; rejects
  `distance_m` 0 / negative / `NaN` / `Infinity` / `200000.01` / `200001` / string / `null` /
  missing; rejects `time_s` 0 / negative / fractional / `NaN` / `604801` / string / `null` /
  missing; rejects `raceDate` `2027-06-31`, `2027-02-30`, `2027-02-29`, `2027-13-20`,
  `2027-6-20`, `2027-06-20T00:00:00Z`, `2027-06-20T00:00:00+07:00`, trailing space, `''`,
  `20270620`, missing; rejects invalid `bGoalTimeS`; rejects broken/missing envelope (non-ULID
  and lowercase ULID id, `schemaVersion` 2 and `'1'`, offset `createdAt`, date-only `updatedAt`,
  `deletedAt: undefined`, `'yesterday'`, missing `deletedAt`, missing `id`); rejects extra keys
  (`vdot`, `extra`, `b_goal_time_s`) and an own `__proto__` key from parsed JSON; multi-field
  failure reports every path; non-object inputs (`null`, `undefined`, `42`, `'goal'`, `[]`,
  `true`, function) fail without throwing; barrel identity + validation through the barrel.
- `domain/profile.test.ts` (30) — `runResultSchema` exact shape, happy path, `allOut: false`,
  no record envelope, rejections (`distance_m` 0 / negative / `NaN` / `200000.01`; `time_s`
  0 / negative / fractional / `604801`; missing and non-boolean `allOut`; local-offset /
  impossible / malformed / numeric `date`; unknown keys `note`, `id`; non-object input).
  `injuryHistorySchema` accepts exactly `none`/`minor`/`recurring` (`options` pinned) and
  rejects case variants, `major`, empty, padded, `null`, `0`, `true`. `fitnessProfileSchema`:
  exact 16-key shape and envelope identity; `injuryHistory` field **is** `injuryHistorySchema`;
  the Appendix A profile parses unchanged; empty `results` and all three injury values; HR/age
  bounds (25/60/5 and 120/250/120) and absence; lower and upper numeric bounds with empty and
  full weekday lists; **0 and 50 results accepted, 51 rejected** on path `results`; **duplicate
  weekdays rejected** in `runDays` and `strengthDays` (2- and 4-entry lists) plus an 8-entry
  list on both fields; non-weekday entries (`monday`, `MON`, `1`) reported as
  `runDays.0`; non-array weekday fields; unknown `injuryHistory`; `runsPerWeek` 8 / -1 / 2.5 /
  `NaN` / string; `avgWeeklyKm4w` -1 / 500.1; `longestRecentRunKm` -0.1 / 200.1;
  `experienceMonths` -1 / 1200.1; `restingHr` 24 / 121 / 60.5, `maxHr` 59 / 251 / 180.5, `age`
  4 / 121 / 30.5; extra key on the profile (`vdot`) and on a result (`results.0.raceName`);
  result field paths `results.0.distance_m` and `results.1.date`; broken/missing envelope;
  non-object inputs; barrel identity + validation through the barrel.
- `domain/settings.test.ts` (27) — exact top-level shape, envelope identity, exact nested
  shapes of `defaultSessionTimes` (`long`/`quality`/`strength`) and `ai`
  (`enabled`/`model`/`monthlyCallBudget`/`provider`), identity of all three time fields with
  `hhmmSchema`; the AC-F03-6 settings object parses and returns unchanged; both `units` values;
  `ai` with `monthlyCallBudget` 0 / 20 / 1000 and provider+model; length bounds for `timezone`
  (1 and 64) and provider/model (100 each); `00:00`/`23:59` session times; non-null `deletedAt`.
  Rejections: `units: 'kilometers'` / `'METRIC'` / `'miles'` / `''` / `null` / `0` / missing;
  `timezone: ''` / 65 chars / number / `null` / long padded; `defaultSessionTimes.quality`
  `'5:30'`, `'05:3'`, `'24:00'`, `'23:60'`, `'0530'`, `'05:30 '`, `''`, `530`; missing/malformed
  session-time block (`null`, string, missing `strength`, missing block); extra key `easy`
  inside `defaultSessionTimes`; `monthlyCallBudget` 1001 / -1 / 20.5 / `NaN` / `'20'` / `null`
  / missing; missing and non-boolean `enabled`; provider/model 101 chars, number, `null`;
  missing / `null` / `[]` `ai` block; extra key `temperature` inside `ai` and `theme` at the
  top level; own `__proto__` key from parsed JSON; broken/missing envelope. Module contract:
  `DEFAULT_AI_MONTHLY_CALL_BUDGET === 20`, the budget is **required** (no zod default), the
  exact three-level key sets (no credential field can be added without failing), non-object
  input fails without throwing; barrel identity + validation through the barrel.

Test-harness note (fixed, no assertion lowered): zod v4 reports an unknown key as an
`unrecognized_keys` issue on the **parent** object path (`[]` at the root, `['ai']`,
`['defaultSessionTimes']`, `['results','0']`) with the key in `issue.keys` and in the message
(`Unrecognized key: "extra"`). The first run asserted `path === ['vdot']` and failed; the
helper now asserts the parent path **and** that the key is named in `keys` and in the message,
which is stricter than the original assertion. No test was skipped, focused or weakened, and no
expected vector was hardcoded from output.

## Commands Run
Environment: macOS (Darwin), Node v22.19.0, pnpm 10.18.0, repo root, branch
`phase-02-shared-schemas`.

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 487ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (exit 0) | `> eslint .` then no problems reported |
| `pnpm typecheck` | PASS (exit 0) | `packages/planner typecheck: Done` / `apps/web typecheck: Done` / `packages/storage typecheck: Done` / `packages/shared typecheck: Done` — `grep -c "typecheck: Done"` = **8** |
| `pnpm test` (`NODE_ENV` unset) | PASS (exit 0) | `Test Files  33 passed (33)` / `Tests  607 passed (607)` |
| `NODE_ENV=development pnpm test` | PASS (exit 0) | `Test Files  33 passed (33)` / `Tests  607 passed (607)` |
| `NODE_ENV=test pnpm test` | PASS (exit 0) | `Test Files  33 passed (33)` / `Tests  607 passed (607)` |
| `NODE_ENV=production pnpm test` | PASS (exit 0) | `Test Files  33 passed (33)` / `Tests  607 passed (607)` |
| `pnpm exec vitest run --project packages/shared` | PASS (exit 0) | `Test Files  13 passed (13)` / `Tests  406 passed (406)` (`domain/goal.test.ts` 20, `domain/profile.test.ts` 30, `domain/settings.test.ts` 27; F01/F02 files unchanged: pace 65, duration 49, local-date 50, week 22, barrel 5, primitives 68, records 12, text 15, ulid 37, index 6) |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) | `dist/registerSW.js 0.13 kB` / `dist/manifest.webmanifest 0.43 kB` / `dist/index.html 0.57 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `PWA v2.0.0 … precache 7 entries (347.71 KiB)` / `apps/web build: Done` (identical to the F02 gate baseline) |
| purity grep over `packages/shared/src/domain/*.ts` (`Date.now`, `Math.random`, `console.`, `fetch(`, `crypto`, `new Date()`, `process.env`) | PASS | no matches (`grep` exit 1) |
| credential-word grep over `settings.ts` (`apikey`, `token`, `secret`, `password`, `\bkey\b`, case-insensitive) | PASS | no matches (`grep` exit 1) |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` (QA suite, read-only) | 517 pass / **1 fail** — expected, QA-owned | See Known Gaps 2 |
| `node --test tests/f01/workspace-contract.test.mjs` (QA guard, read-only) | 54 pass / **1 fail** — expected, QA-owned | See Known Gaps 1 |
| `node --test` on the five `tests/phase-02/**/*.test.mjs` guards (read-only) | PASS ×5 | `f01-source-scan` 10/0, `f01-vite-ignore-config` 14/0, `f01-workspace-manifest` 9/0, `f02-source-scan` 8/0, `f02-timezone-sweep` 3/0 |

## Assumptions
1. **Unknown-key issue shape (zod 4.6.7).** A strict-object violation is reported as an
   `unrecognized_keys` issue on the **parent** object path (`[]` at the root, `['ai']`,
   `['defaultSessionTimes']`, `['results','0']`), with the offending key in `issue.keys` and in
   `issue.message` (`Unrecognized key: "<key>"`). Every field-level violation (bounds, type,
   enum, duplicate weekday, envelope) reports the field's own path, e.g. `results.0.distance_m`,
   `injuryHistory`, `defaultSessionTimes.quality`, `runDays`. This is zod's standard behavior
   and matches F01's `records.test.ts` extra-key test, which only asserts a non-empty message.
2. **Duplicate weekday reporting.** The `runDays` / `strengthDays` duplicate check is a
   `.refine` on the array schema, so the issue path is the array field itself (`runDays`,
   `strengthDays`) with the message `Expected each weekday at most once`. A non-weekday entry is
   reported per index (`runDays.0`).
3. **Number guards reject non-finite and fractional values without coercion.** `z.number()`
   rejects `NaN`; `lte(...)` rejects `±Infinity`; `z.number().int()` rejects fractional and
   unsafe integers; no `z.coerce` anywhere, so `'42195'`, `'14400'`, `'2'`, `'60'`, `530` are
   rejected as wrong types.
4. **`provider` / `model` are plain bounded strings, not `safeTextSchema`.** The card's
   Required Test Coverage states there is no free-text field in these three schemas and
   REQ-F03-4 asks for `string ≤ 100` with no minimum, so an empty string is accepted here; a
   later Settings/Phase 21 card may tighten it with its own contract.
5. **`timezone` is a bounded string only** (1-64 characters); IANA validity is deliberately not
   checked in the schema — the card puts it on `toLocalDate` (F02 throws `RangeError`). A
   trailing space or a valid-length nonsense zone therefore parses here.
6. **`bGoalTimeS: undefined`** is accepted by zod (`.optional()`), like every optional field;
   the card's rule is "may be absent or a positive integer", and `undefined`/absent both parse
   while `null` is rejected.
7. **Schema constants are module-private.** `defaultSessionTimesSchema` and `aiSettingsSchema`
   are not exported (the card's Interface Contract and the pinned barrel surface name only
   `userSettingsSchema`, `UserSettings` and `DEFAULT_AI_MONTHLY_CALL_BUDGET`); their shapes are
   pinned through `userSettingsSchema.shape.*.shape` in the tests.
8. **No source scan from the colocated tests.** `tests/f01/workspace-contract.test.mjs`
   forbids `node:` imports in **every** file under `packages/shared/src` (tests included), so
   the no-credential-field unit test asserts the exact key sets at all three nesting levels
   instead of reading the module file. QA's privacy test does the source scan.

## Known Gaps
1. **`tests/f01/workspace-contract.test.mjs` needs the F03 file-set extension (expected,
   QA-owned).** 54 pass / 1 fail on "src contains only .ts files in the Phase 02 plan layout
   (F01 + F02 set, extended per feature)" (nested under `REQ-F01-7 placeholder packages`): the
   pinned 19-file list now sees the new `domain` directory and its six files. This is the
   point-in-time guard the F03 card's "QA-owned only" section (DR-14 item 3 / DR-24 A) tells QA
   to extend to `domain/{goal,profile,settings}{.ts,.test.ts}` (25 files total, still exact).
   The developer did not edit `tests/**` (DR-10 rule 1 / DR-14 item 5).
2. **`tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` needs the F03 barrel
   extension (expected, QA-owned).** 14 pass / 1 fail on "exports exactly the contracted runtime
   surface (plus ULID_LENGTH), nothing extra": the six new F03 runtime symbols
   (`DEFAULT_AI_MONTHLY_CALL_BUDGET`, `fitnessProfileSchema`, `goalSchema`,
   `injuryHistorySchema`, `runResultSchema`, `userSettingsSchema`) are reported as `+` lines.
   Same DR-14 / DR-24 pattern as F02; the full `tests/phase-02` Vitest suite is therefore
   517 pass / 1 fail until QA extends that exact-set pin. All five `node --test` phase-02
   guards pass unchanged (including `f01-source-scan`, so the new files satisfy the purity /
   no-`any` / relative-import scan).
3. **Phase 01 regression suites (`tests/f02`…`tests/f07`) were not run here** — the phase-end
   regression in `WORKFLOW.md` §3 covers them (same scope as the F02 dev report).
4. **`UserSettings.timezone` is not validated as an IANA zone id** (Assumption 5) and
   `provider`/`model` accept the empty string (Assumption 4) — both are literal card contracts,
   flagged for QA/PM rather than decided here.

## Safety-Critical Code To Review
- **Validation bounds on untrusted input (property/adversarial class).** Every numeric field
  has a lower and upper bound and rejects `NaN`, `±Infinity`, wrong types, `null`, strings and
  fractions (`distance_m` 0 / 200000.01 / 200001, `time_s` 0 / 604801 / 1.5, `runsPerWeek`
  8 / -1 / 2.5, `avgWeeklyKm4w` -1 / 500.1, `longestRecentRunKm` -0.1 / 200.1,
  `experienceMonths` -1 / 1200.1, `restingHr` 24 / 121 / 60.5, `maxHr` 59 / 251 / 180.5,
  `age` 4 / 121 / 30.5, `monthlyCallBudget` 1001 / -1 / 20.5). Bounds are PM defaults
  (DR-18) that reject nonsense, not plausibility judgements.
- **Strict objects at every nesting level.** Unknown keys are rejected on the goal, the run
  result, the profile, a profile result (`results.0`), the settings root, the
  `defaultSessionTimes` block and the `ai` block, including an own `__proto__` key created by
  `JSON.parse` (no prototype pollution surface and no silent extra-field acceptance). No
  `.passthrough()`, no `.default()`, no coercion, no `any`.
- **Privacy boundary in `settings.ts`.** `UserSettings` stores no credential and no device
  identifier: the exact key sets are pinned in `settings.test.ts` at all three levels, and the
  module source contains no `apiKey` / `key` / `token` / `secret` / `password` identifier or
  comment (grep in the evidence table). The module performs no read, write, network call or
  logging.
- **Enum single definition.** `injuryHistorySchema` in `domain/profile.ts` is the only
  definition of `none | minor | recurring`; the profile field and F06's agent snapshot are
  asserted/expected to reuse the same schema object (identity asserted
  in the profile test).
- **Envelope reuse, not re-declaration.** All three record schemas spread `recordBaseShape` and
  the five envelope schemas are asserted to be the *same* schema objects (`toBe`), so the
  ULID / `schemaVersion: 1` / UTC-instant / required-`deletedAt` rules cannot drift per record.
- **Pure modules.** Only `zod` plus relative F01 modules are imported; the grep over
  `packages/shared/src/domain/*.ts` finds no clock, randomness, I/O, `console.` or environment
  access.
