# F03 — Schemas: `Goal`, `FitnessProfile` (+ `RunResult`), `UserSettings`

## Goal
Turn the plain-data inputs from the build plan into validated records: the goal
(distance, time, race date, optional B goal), the fitness profile (race results, recent
volume, availability, experience, injury history, optional HR/age) and the user settings
(timezone, units, default session times, AI switches) — all with the F01 record envelope
and strict objects. `UserSettings` must never carry a secret.

## Spec References
- `COACH_APP_BUILD_PLAN_V2.md` §3.1 (inputs: results with distance/time/date/allOut,
  longest run in 4 weeks, average weekly distance 4 weeks, runs per week + weekdays +
  strength days, experience months, injury history none/minor/recurring, optional resting
  HR / max HR / age, goal: target distance, target time, race date, optional B goal time).
- Appendix A (owner example profile keys: `results[{distance_m,time_s,date,allOut}]`,
  `longestRecentRunKm`, `avgWeeklyKm4w`, `runsPerWeek`, `runDays`, `strengthDays`,
  `experienceMonths`, `injuryHistory`; `goal {distance_m, time_s, raceDate}`).
- Phase 1 prompt schema list (`FitnessProfile (results[], longestRecentRunKm,
  avgWeeklyKm4w, runsPerWeek, runDays[], strengthDays[], experienceMonths, injuryHistory,
  optional restingHr/maxHr/age)`, `Goal`, `UserSettings`) and the envelope rule.
- `COACH_APP_BUILD_PLAN_V2.md` §5.6 (monthly call budget default 20), §Phase 9 Settings
  ("units, timezone"), §Phase 11 ("provider, model … user settings; the key is stored on
  this device only, never in Drive, never sent to our server"), §Phase 10 (default session
  times, e.g. Sat 05:30, Sun 05:00, strength 18:00).
- `docs/reports/decisions.md` DR-17 (record envelope, strict objects), DR-18 (PM field
  defaults and bounds).

## Requirements
- REQ-F03-1: `packages/shared/src/domain/goal.ts` exports `goalSchema` (strict object) and
  `type Goal = z.infer<typeof goalSchema>`: the F01 record envelope plus
  `distance_m` (number > 0, ≤ 200000), `time_s` (integer > 0, ≤ 604800),
  `raceDate` (`localDateSchema`), `bGoalTimeS` (integer > 0, ≤ 604800, `.optional()`).
- REQ-F03-2: `packages/shared/src/domain/profile.ts` exports `runResultSchema`
  (`distance_m` number > 0 ≤ 200000, `time_s` integer > 0 ≤ 604800, `date`
  `localDateSchema`, `allOut` boolean — strict object, no envelope) and its `RunResult`
  type.
- REQ-F03-3: `profile.ts` exports `injuryHistorySchema = z.enum(['none','minor','recurring'])`
  (the single definition of that enum; F06's agent snapshot imports it) and
  `fitnessProfileSchema` (strict object) and
  `type FitnessProfile`: envelope plus `results` (array of `runResultSchema`, 0-50 items),
  `longestRecentRunKm` (number ≥ 0 ≤ 200), `avgWeeklyKm4w` (number ≥ 0 ≤ 500),
  `runsPerWeek` (integer 0-7), `runDays` and `strengthDays` (arrays of `weekdaySchema`,
  0-7 items, **no duplicate weekday**), `experienceMonths` (number ≥ 0 ≤ 1200),
  `injuryHistory` (`injuryHistorySchema`), and the optional
  `restingHr` (integer 25-120), `maxHr` (integer 60-250), `age` (integer 5-120).
- REQ-F03-4: `packages/shared/src/domain/settings.ts` exports `userSettingsSchema` (strict
  object) and `type UserSettings`: envelope plus `timezone` (string 1-64 characters),
  `units` (`'metric' | 'imperial'`), `defaultSessionTimes`
  (`{ quality, long, strength }` all `hhmmSchema`, strict object) and `ai`
  (`{ enabled: boolean, monthlyCallBudget: integer 0-1000, provider?: string ≤ 100,
  model?: string ≤ 100 }`, strict object).
- REQ-F03-5: `settings.ts` exports `DEFAULT_AI_MONTHLY_CALL_BUDGET = 20` (the §5.6 default)
  and nothing else as a default. No zod `.default()` calls, no default timezone constant
  (the default timezone comes from the browser at onboarding).
- REQ-F03-6: `UserSettings` contains **no** secret field: no `apiKey`, `key`, `token`,
  `secret` or `password` key anywhere in the schema (the AI key is device-only and arrives
  in Phase 21), and the module must not read, store or log anything.
- REQ-F03-7: Every schema rejects unknown keys at every level, rejects a missing envelope
  field, and produces readable errors (zod issue `path` names the field). No `.passthrough()`,
  no `any`.
- REQ-F03-8: `packages/shared/src/index.ts` re-exports `goalSchema`, `Goal`,
  `runResultSchema`, `RunResult`, `injuryHistorySchema`, `fitnessProfileSchema`,
  `FitnessProfile`, `userSettingsSchema`, `UserSettings`,
  `DEFAULT_AI_MONTHLY_CALL_BUDGET`.

## Scope In
- The three domain modules, the barrel update, colocated tests.

## Scope Out
- Derived values (VDOT, feasibility, paces) — pure math belongs to `packages/fitness`
  (Phase 3); `Goal` carries no derived field.
- `bGoalTimeS` handling in a B-goal table (Phase 3/9 UI).
- Onboarding defaults, form validation messages, timezone detection (Phase 9).
- `Template`, `Plan`, `PlannedSession` (F05), `Activity`, `StrengthSession` (F04),
  `Advice`, `Adjustment`, agent schemas (F06), review schemas (F09).

## Interface Contract
```ts
// packages/shared/src/domain/goal.ts
export const goalSchema: z.ZodObject<...>;          // strictObject, extends recordBaseShape
export type Goal = z.infer<typeof goalSchema>;

// packages/shared/src/domain/profile.ts
export const runResultSchema: z.ZodObject<...>;     // strictObject, no envelope
export type RunResult = z.infer<typeof runResultSchema>;
export const fitnessProfileSchema: z.ZodObject<...>;// strictObject, extends recordBaseShape
export type FitnessProfile = z.infer<typeof fitnessProfileSchema>;

// packages/shared/src/domain/settings.ts
export const userSettingsSchema: z.ZodObject<...>;  // strictObject, extends recordBaseShape
export type UserSettings = z.infer<typeof userSettingsSchema>;
export const DEFAULT_AI_MONTHLY_CALL_BUDGET = 20;
```
Field names follow the spec's JSON keys exactly where the spec shows one (DR-18):
`distance_m`, `time_s`, `raceDate`, `results[].{distance_m,time_s,date,allOut}`,
`longestRecentRunKm`, `avgWeeklyKm4w`, `runsPerWeek`, `runDays`, `strengthDays`,
`experienceMonths`, `injuryHistory`, `restingHr`, `maxHr`, `age`; everything the spec does
not name is camelCase (`bGoalTimeS`, `timezone`, `units`, `defaultSessionTimes`, `ai`).

## Allowed Files
- `packages/shared/src/domain/goal.ts`, `packages/shared/src/domain/profile.ts`,
  `packages/shared/src/domain/settings.ts`
- `packages/shared/src/index.ts`
- colocated tests `packages/shared/src/domain/*.test.ts`
- `docs/reports/phase-02/features/F03-goal-profile-settings-schemas-dev-report.md`

QA-owned only: `tests/phase-02/f03-*/**`, `tests/f01/workspace-contract.test.mjs` (F03 may
extend the `packages/shared` `src` file-set pin with `domain/{goal,profile,settings}.ts` +
their colocated tests — DR-14 item 3 / DR-24 A, scoping-only, exact set, stricter),
`tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (extend the exact barrel-symbol
pin with the F03 exports), `docs/reports/phase-02/features/F03-*-test-report.md`.

Note for the barrel test: the shared barrel/binding assertions currently live in
`packages/shared/src/units/barrel.test.ts` (F02); that file is **not** in this card's Allowed
Files. Put F03's own barrel assertions in a colocated `packages/shared/src/domain/*.test.ts`
file (allowed) instead of editing it.

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F03-1 | A minimal valid `Goal` (`distance_m: 42195`, `time_s: 14400`, `raceDate: '2027-06-20'`, envelope) parses; `bGoalTimeS` may be absent or a positive integer | unit + QA happy path |
| AC-F03-2 | `Goal` rejects `distance_m: 0`, negative `time_s`, a non-integer `time_s`, `raceDate: '2027-06-31'`, an RFC-3339 timestamp in `raceDate`, a non-ULID id, a missing `deletedAt` and any extra key | unit + QA invalid table |
| AC-F03-3 | A `FitnessProfile` built from the Appendix A values (synthetic demo numbers) parses; `results` may be empty; optional HR/age may be absent | unit + QA happy path |
| AC-F03-4 | `FitnessProfile` rejects duplicate weekdays in `runDays` or `strengthDays`, an unknown `injuryHistory` value, `runsPerWeek: 8`, `avgWeeklyKm4w: -1`, `restingHr: 300`, `age: 2`, `maxHr` out of range, 51 results, and an extra key on the profile or on a result | unit + QA boundary tests |
| AC-F03-5 | `RunResult` rejects `distance_m: 0`, a missing `allOut`, a local-offset `date`, and unknown keys; `allOut: false` is accepted | unit + QA accept/reject tests |
| AC-F03-6 | `UserSettings` parses with `{ timezone: 'Asia/Jakarta', units: 'metric', defaultSessionTimes: { quality: '05:30', long: '05:00', strength: '18:00' }, ai: { enabled: false, monthlyCallBudget: 20 } }` and rejects `units: 'kilometers'`, `timezone: ''`, `defaultSessionTimes.quality: '5:30'`, `monthlyCallBudget: 1001`, a missing `ai` block, and an extra key in any nested object | unit + QA tests |
| AC-F03-7 | No secret field: the `UserSettings` schema shape and the module source contain no `apiKey`/`key`/`token`/`secret`/`password` field; `DEFAULT_AI_MONTHLY_CALL_BUDGET === 20` | unit + QA privacy test |
| AC-F03-8 | Readable errors: a failing parse reports the offending path (`results.0.distance_m`, `injuryHistory`, `defaultSessionTimes.quality`, …) with a non-empty message | QA error-shape tests |
| AC-F03-9 | Barrel exports resolve (`goalSchema`, `fitnessProfileSchema`, `runResultSchema`, `injuryHistorySchema`, `userSettingsSchema`, `DEFAULT_AI_MONTHLY_CALL_BUDGET`); root `pnpm lint`, `pnpm typecheck` (8 `Done`), `pnpm test` ×4 `NODE_ENV`, `pnpm format:check`, `pnpm build` pass | developer + QA command runs |

## Required Test Coverage
- happy path: minimal records and the Appendix A profile/goal values.
- boundaries: 0 and 50 results, 51 results, 7 vs 8 weekdays, duplicate weekdays,
  upper/lower numeric bounds, empty strings, `00:00`/`23:59` session times, budget 0 and
  1000/1001.
- invalid input: every rejection vector in AC-F03-2/4/5/6, wrong types, extra keys at every
  nesting level, missing envelope fields.
- failure modes: parse of `null`, `undefined`, a number and an array (no throw; `safeParse`
  returns failure).
- security/XSS: not applicable (no free-text field in these three schemas); privacy: no
  secret field, no I/O.
- offline / 375 px: not applicable.

## Risks / Notes
- Numeric sanity bounds (200 km, 7-day time, HR 25-120 / 60-250, age 5-120, 1200 months,
  500 km/week) are PM defaults where the spec is silent (DR-18); they exist to reject
  nonsense, not to judge plausibility. A later card may adjust them with a record.
- The naming split (`distance_m`/`time_s` from the spec's JSON vs camelCase for fields the
  spec never names) is deliberate (DR-18) so the Appendix A fixture stays parseable.
- `timezone` is validated as a bounded string here; the IANA validity check happens when
  `toLocalDate` is called (F02 throws `RangeError`).
