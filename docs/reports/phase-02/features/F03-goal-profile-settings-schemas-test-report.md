# F03 Test Report

## Scope
F03 — Schemas: `Goal`, `FitnessProfile` (+ `RunResult`), `UserSettings`:
`packages/shared/src/domain/{goal,profile,settings}.ts`, the `src/index.ts` barrel re-export,
and the two point-in-time QA-guard extensions the card's "QA-owned only" section authorizes
(`tests/f01/workspace-contract.test.mjs` `packages/shared` `src` file-set pin, and
`tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` exact barrel-symbol pin; DR-14
item 3 / DR-24 A).

QA suite (DR-21, `tests/phase-02/vitest.config.ts` unless noted):

| File | Tests | Covers |
|---|---|---|
| `tests/phase-02/f03-goal-profile-settings-schemas/f03-fixtures.ts` | — | envelope/record fixtures, Appendix A profile, AC-F03-6 settings vector, independent issue/unknown-key helpers, seeded `mulberry32` PRNG |
| `goal.acceptance.test.ts` | 94 | AC-F03-1, AC-F03-2, AC-F03-8 + 10 000-case seeded boundary property sweep |
| `profile.acceptance.test.ts` | 167 | AC-F03-3, AC-F03-4, AC-F03-5, AC-F03-8 + seeded property sweeps (2 000 profiles, 10 000 results) |
| `settings.acceptance.test.ts` | 87 | AC-F03-6, AC-F03-7, AC-F03-8 |
| `barrel.acceptance.test.ts` | 25 | AC-F03-9 (barrel bindings, identity, envelope sharing, per-module export sets) |
| `f03-adversarial.test.ts` | 28 | gap-closing: nested `__proto__` payloads, non-object entries, sparse arrays, oversized numbers, 1 000-case unknown-key sweep, parse purity/immutability |
| `f03-source-scan.test.mjs` (`node --test`) | 20 | AC-F03-7 privacy source scan, REQ-F03-5 no `.default()`/no default timezone, REQ-F03-7 strict-schema-only scan, type-alias + single-enum-definition pins |

Totals: **401** Vitest acceptance tests + **20** `node --test` guard tests = **421** QA tests
for F03 (phase-02 Vitest suite 518 → **919** across 15 files; phase-02 `node --test` guards
44 → **64**).

Tests were written from the card and its acceptance criteria **before** the implementation was
read; the three domain modules and the barrel were read afterwards only to look for coverage
gaps (result: `f03-adversarial.test.ts` — nested `__proto__`, `results:[null]`, sparse weekday
arrays, `MAX_SAFE_INTEGER`/`1e21`/`-Infinity`, seeded unknown-key sweep, input-immutability).

Rule 3 (fail first) note: the developer builds before QA in this workflow, so the acceptance
tests could not be started red against a stub — they were instead proved sensitive with **9/9
mutation controls killed** (see Extra Checks). The two adapted pins were verified red against
the pre-adaptation versions of the files, in a throwaway copy outside the repo (see
Adaptations).

## Environment
- clean clone: no — working tree of branch `phase-02-shared-schemas`, verified in place plus
  a throwaway copy outside the repo for the mutation controls and the pre-adaptation pin check
- branch/commit: `phase-02-shared-schemas` at `716c708` (`phase-02: units and date helpers [F02]`)
  + uncommitted F03 working tree (`packages/shared/src/index.ts` modified,
  `packages/shared/src/domain/` new, dev report new)
- runtime: macOS (Darwin), Node v22.19.0, pnpm 10.18.0, `NODE_ENV` unset unless stated
- QA-owned files added/changed: `tests/phase-02/f03-goal-profile-settings-schemas/**` (7 files),
  `tests/f01/workspace-contract.test.mjs`, `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts`,
  this report. No production, config, PM, memory-bank or developer file was touched by QA.

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F03-1 minimal valid `Goal` parses; `bGoalTimeS` absent or a positive integer | `goal.acceptance.test.ts` §AC-F03-1 | PASS | card vector `{distance_m:42195, time_s:14400, raceDate:'2027-06-20'}` + envelope parses and `result.data` deep-equals the input; `bGoalTimeS` absent (`'bGoalTimeS' in data === false`) and `1/14400/15000/604800` accepted with the value preserved; fractional `distance_m` (`21097.5`) and a non-null `deletedAt` accepted; leap-day `2024-02-29` accepted; `bGoalTimeS` `null/0/-1/1.5/604801/'15000'/true` rejected on path `bGoalTimeS` |
| AC-F03-2 `Goal` rejections | `goal.acceptance.test.ts` §AC-F03-2 | PASS | `distance_m` `0/-1/-0.5/200000.01/200001/NaN/+Infinity/'42195'/null` → path `distance_m` (bounds `1`, `200000` accepted); `time_s` `0/-1/-3600/1.5/14400.5/604801/604800.1/NaN/+Infinity/'14400'/null` → path `time_s` (bounds `1`, `604800` accepted); `raceDate` `'2027-06-31'`, `'2027-02-30'`, `'2027-02-29'`, `'2027-13-20'`, `'2027-6-20'`, `'2027-06-20T00:00:00Z'`, `'…+07:00'`, `'20270620'`, `'2027-06-20 '`, `''`, number, `null` → path `raceDate`; non-ULID `id` (7 vectors incl. lowercase, 25/27 chars, first char `8`, `I`) → path `id`; `schemaVersion` `2/0/'1'/null`, offset `createdAt`, date-only `updatedAt`, `deletedAt` `'yesterday'/0/false` → own field path; **each** of the five envelope keys removed → own field path; `deletedAt: undefined` rejected; extra keys `vdot`/`extra`/`b_goal_time_s`/`race_date` rejected as `unrecognized_keys`; own `__proto__` from `JSON.parse` rejected and `({}).polluted === undefined`; `null/undefined/42/'goal'/[]/true/{}` fail without throwing |
| AC-F03-3 `FitnessProfile` from Appendix A values parses; empty `results`; HR/age optional | `profile.acceptance.test.ts` §AC-F03-3 | PASS | Appendix A values (`results:[{21097.5, 8542, '2026-08-23', true}]`, `longestRecentRunKm 12`, `avgWeeklyKm4w 20`, `runsPerWeek 2`, `runDays ['sat','sun']`, `strengthDays ['mon','wed','thu']`, `experienceMonths 7`, `injuryHistory 'none'`) + envelope parse unchanged; `results: []` accepted; `restingHr`/`maxHr`/`age` absent (`'x' in data === false`); `55/185/44`, bounds `25/60/5` and `120/250/120` accepted; all three `injuryHistory` values accepted; all 7 weekdays on both lists accepted; 50 results accepted |
| AC-F03-4 `FitnessProfile` rejections | `profile.acceptance.test.ts` §AC-F03-4 | PASS | duplicate weekdays rejected in `runDays` (`['sat','sat']`, 3- and 4-entry lists) and `strengthDays` (incl. when `runDays` is valid) on the array's own path; 8-entry lists rejected on both fields; non-weekday entries (`'monday'`, `'MON'`, `'1'`, `''`, `null`, `3`) at `runDays.0`; unknown `injuryHistory` (`'major'`, `'None'`, `''`, `'recurring '`) → `injuryHistory`; `runsPerWeek` `8/-1/2.5/NaN/'2'/null`; `avgWeeklyKm4w` `-1/500.1`; `longestRecentRunKm` `-0.1/200.1`; `experienceMonths` `-1/1200.1/'7'`; `restingHr` `24/121/300/60.5/null`; `maxHr` `59/251/300/180.5/'185'`; `age` `4/2/121/30.5/null` — all on their own field path; lower/upper bounds accepted (grid in the test); 51 results rejected on path `results`; extra key on the profile (`vdot`, `targetTime_s`) and on a result (`results.0.raceName`, `results.0.id`) rejected as `unrecognized_keys` at `''` / `results.0`; missing envelope field each → own path; broken envelope values (`id`, `schemaVersion 2`, offset `createdAt`, bad `updatedAt`/`deletedAt`) → own path; own `__proto__` rejected; non-object inputs fail without throwing; each of the 8 body fields removed → own path |
| AC-F03-5 `RunResult` accept/reject | `profile.acceptance.test.ts` §AC-F03-5 | PASS | Appendix A result parses unchanged; `allOut: false` accepted (and preserved); `distance_m` `0/-1/-0.5/200000.01/200001/NaN/+Infinity/'21097.5'/null` and `time_s` `0/-1/1.5/604801/NaN/'8542'/null` rejected on their own paths; bounds `1/200000` and `1/8542/604800` accepted; `date` local-offset/UTC/impossible/malformed/numeric/`null` → path `date`; `allOut` missing/string/number/`null` → path `allOut`; unknown keys `note`, `raceName` **and every record-envelope field** (`id`, `schemaVersion`, `createdAt`, `updatedAt`, `deletedAt`) rejected as `unrecognized_keys` (RunResult carries no envelope); own `__proto__` rejected |
| AC-F03-6 `UserSettings` vector parses; rejections | `settings.acceptance.test.ts` §AC-F03-6 | PASS | `{ timezone:'Asia/Jakarta', units:'metric', defaultSessionTimes:{quality:'05:30',long:'05:00',strength:'18:00'}, ai:{enabled:false, monthlyCallBudget:20} }` + envelope parses unchanged (`ai` deep-equals `{enabled:false, monthlyCallBudget:20}`); `units` `'metric'`/`'imperial'` accepted, `'kilometers'`/`'METRIC'`/`'Metric'`/`'miles'`/`''`/`'imperial '`/`null`/`0`/`true`/`['metric']` rejected → `units`; `timezone` `''`, 65 chars, `42`, `null` rejected → `timezone`, bounds 1 and 64 accepted; `defaultSessionTimes.quality '5:30'`, `'05:3'`, `'24:00'`, `'23:60'`, `'0530'`, `'05:30 '`, `''`, `530`, `null` and the same for `long`/`strength` → `defaultSessionTimes.<field>`; `00:00`/`23:59` accepted; missing `quality`/`long`/`strength` → own nested path; malformed/absent block rejected; `monthlyCallBudget` `1001/2000/-1/20.5/NaN/+Infinity/'20'/null` → `ai.monthlyCallBudget` (0, 20, 1000 accepted); missing `monthlyCallBudget` rejected (no zod default); `enabled` string/number/`null`/missing → `ai.enabled`; `provider`/`model` 101 chars → `ai.provider`/`ai.model` (100 chars accepted); `ai` `null`/string/number/array/missing rejected; extra key at root (`theme`, `llm`), in `defaultSessionTimes` (`easy`), in `ai` (`temperature`) rejected as `unrecognized_keys` at `''` / `defaultSessionTimes` / `ai`; missing envelope field each → own path; broken envelope values → own path; own `__proto__` rejected; non-object inputs fail without throwing |
| AC-F03-7 no secret field; `DEFAULT_AI_MONTHLY_CALL_BUDGET === 20` | `settings.acceptance.test.ts` §AC-F03-7 + `f03-source-scan.test.mjs` | PASS | runtime: `DEFAULT_AI_MONTHLY_CALL_BUDGET === 20`; exactly **one** `DEFAULT_*` export in the module (`['DEFAULT_AI_MONTHLY_CALL_BUDGET']`) and no export name containing `TIMEZONE`; the exact key sets are pinned (`root` = 5 envelope fields + `timezone`,`units`,`defaultSessionTimes`,`ai`; `defaultSessionTimes` = `long`,`quality`,`strength`; `ai` = `enabled`,`model`,`monthlyCallBudget`,`provider`) and no key matches `api[-_]?key|key|token|secret|password|passwd|credential|auth`; the parsed vector's keys re-checked. source scan (comments stripped): `settings.ts` uses no `apiKey`/`key`/`token`/`secret`/`password`/`passwd`/`credential` word, declares no such property, names no such string literal, and uses no `console.*`/`fetch(`/`XMLHttpRequest`/`localStorage`/`sessionStorage`/`indexedDB`/`document.cookie`/fs/`process`/`navigator`; no `.default(` call in any of the three modules; `DEFAULT_AI_MONTHLY_CALL_BUDGET = 20` literal present; no default timezone constant |
| AC-F03-8 readable errors (offending path, non-empty message) | `goal.acceptance.test.ts` / `profile.acceptance.test.ts` / `settings.acceptance.test.ts` §AC-F03-8 | PASS | `results.0.distance_m` and `results.1.date` reported as those exact paths; `injuryHistory`, `runDays`, `strengthDays`, `defaultSessionTimes.quality`, `ai.monthlyCallBudget`, `timezone`, `units`, `distance_m`, `time_s`, `raceDate`, `id` each reported on their own path with a non-empty trimmed message; multi-field failures report **every** failing path (`distance_m`,`time_s`,`raceDate`,`id`; `runsPerWeek`,`avgWeeklyKm4w`,`restingHr`,`age`,`maxHr`; `timezone`,`units`,`defaultSessionTimes.quality`,`ai.monthlyCallBudget`). Unknown keys: zod 4.6.7 emits `unrecognized_keys` on the **parent** path with the key in `issue.keys` and in `issue.message` — probe output `[{"code":"unrecognized_keys","keys":["theme"],"path":[],"message":"Unrecognized key: \"theme\""}]`, `[{"code":"custom","path":["runDays"],"message":"Expected each weekday at most once"}]`, path `["results",0,"distance_m"]`; QA pins parent path + key in `keys` + key in `message` (stricter than asserting a path string) |
| AC-F03-9 barrel exports; root commands | `barrel.acceptance.test.ts` + `tests/phase-02/f01-…/barrel.test.ts` + command runs | PASS | all 6 runtime symbols reachable from `packages/shared/src/index.ts` and `===` the module bindings (`goalSchema`, `runResultSchema`, `injuryHistorySchema`, `fitnessProfileSchema`, `userSettingsSchema`, `DEFAULT_AI_MONTHLY_CALL_BUDGET`), 12 F01 exports still reachable, `DEFAULT_AI_MONTHLY_CALL_BUDGET === 20`, parse/reject behaviour identical through the barrel, every record schema shares the exact F01 `recordBaseShape` field schemas (`toBe`); module export sets pinned (`goal`: 1, `profile`: 3, `settings`: 2 runtime exports); barrel exact surface now 27 symbols in the F01 pin. Commands below: `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 8 `Done`, `pnpm test` ×4 `607 passed`, `pnpm format:check` clean, `pnpm build` 0 |

### Command evidence (run by QA, not copied from the dev report)

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (0) | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 542ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (0) | `> eslint .` — no problems |
| `pnpm typecheck` | PASS (0) | `Scope: 8 of 9 workspace projects` … `apps/api`, `apps/web`, `packages/agent`, `packages/coach-engine`, `packages/fitness`, `packages/planner`, `packages/shared`, `packages/storage` — **8** `typecheck: Done` (`grep -c` = 8) |
| `env -u NODE_ENV pnpm test` | PASS (0) | `Test Files  33 passed (33)` / `Tests  607 passed (607)` |
| `NODE_ENV=development pnpm test` | PASS (0) | `Test Files  33 passed (33)` / `Tests  607 passed (607)` |
| `NODE_ENV=test pnpm test` | PASS (0) | `Test Files  33 passed (33)` / `Tests  607 passed (607)` |
| `NODE_ENV=production pnpm test` | PASS (0) | `Test Files  33 passed (33)` / `Tests  607 passed (607)` |
| `pnpm exec vitest run --project packages/shared` | PASS (0) | `Test Files  13 passed (13)` / `Tests  406 passed (406)` (`domain/goal.test.ts` 20, `domain/profile.test.ts` 30, `domain/settings.test.ts` 27 = 77 new; F01/F02 files unchanged) |
| `pnpm format:check` | PASS (0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS (0) | `dist/registerSW.js 0.13 kB` / `dist/index.html 0.57 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB` / `PWA v2.0.0 … precache 7 entries (347.71 KiB)` / `apps/web build: Done` |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` ×3 | PASS (0) | `Test Files  15 passed (15)` / `Tests  919 passed (919)` — identical all 3 runs (3.08s / 3.30s / 2.58s) |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts f03-goal-profile-settings-schemas` | PASS (0) | `Test Files  5 passed (5)` / `Tests  401 passed (401)` (94 goal, 167 profile, 87 settings, 25 barrel, 28 adversarial) |
| `node --test tests/phase-02/f03-*/f03-source-scan.test.mjs` | PASS (0) | `# tests 20 / # pass 20 / # fail 0 / # skipped 0` |
| `node --test tests/phase-02/f0*/*.test.mjs` (all phase-02 guards) | PASS (0) | f01-source-scan 10/10, f01-vite-ignore-config 14/14, f01-workspace-manifest 9/9, f02-source-scan 8/8, f02-timezone-sweep 3/3, **f03-source-scan 20/20** — 64/64 total |
| `node --test tests/f01/*.test.mjs` ×3 | PASS (0) | `# tests 75 / # pass 75 / # fail 0 / # skipped 0` — identical all 3 runs (incl. 13/13 `clean-clone.test.mjs`) |
| edge probe (throwaway `probe.tmp.test.ts`, deleted after; no repo change) | INFO | see Notes for PM for the observed boundary values |

## Adaptations (QA-owned guards; scoping-only, no assertion deleted/skipped/loosened)

1. **`tests/f01/workspace-contract.test.mjs` — DR-14 item 3 "extended per feature" / DR-24 A.**
   `src contains only .ts files in the Phase 02 plan layout (F01 + F02 + F03 set, …)`: the
   top-level pin gains `domain`, the recursive pin gains
   `domain/{goal,profile,settings}{,.test}.ts`, and the file-count floor in
   `no module in src imports another workspace package or a node builtin` is raised 19 → 25.
   The pin is still an **exact, recursive** `deepStrictEqual` set, so any extra, renamed or
   missing file fails.
   *Pre-adaptation evidence (HEAD version of the file run against the F03 tree, throwaway copy
   outside the repo): the layout pin fails with `+ 'domain'` (`# tests 1 / # pass 0 / # fail 1`).*
2. **`tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — DR-14 item 3 / DR-24 A.**
   Added `F03_EXPORTS` (the 6 runtime symbols of REQ-F03-8) to the exact runtime-surface pin;
   the assertion remains `toEqual([...CONTRACTED, ...F02, ...F03, 'ULID_LENGTH'].sort())`.
   *Pre-adaptation evidence (HEAD version of the file against the F03 tree): `Tests  1 failed |
   14 passed (15)` — `expected [ …(27) ] to deeply equal [ 'RECORD_SCHEMA_VERSION', …(20) ]`
   with `+ "goalSchema"`, `+ "userSettingsSchema"`, … (6 extra symbols, 27 total).*
3. Neither file lost an assertion; `tests/f01` went 75/75 and `tests/phase-02` 919/919 after
   the two edits (both were red on exactly those two pins before them). The F03 card's barrel
   note was honoured: no QA test was added to `packages/shared/src/units/barrel.test.ts` (not
   in the card's Allowed Files) — F03's own barrel assertions live in
   `tests/phase-02/f03-…/barrel.acceptance.test.ts`.

## Extra Checks

- **security/XSS:** no free-text field exists in these three schemas (card coverage note), so
  there is no HTML sink to test; the scan forbids any markup/`innerHTML`-style code and the
  modules import only `zod` + relative F01 modules (no `node:`, no `@coach/`, no `zod/mini`,
  no `any`, no `.passthrough(`, no `.strip(`/`.loose(`/`.catchall(`, no `z.object(`, no
  `z.coerce`, no `@ts-*` suppression). Oversized input: `timezone` 100 000 chars and
  `ai.model` 100 000 chars rejected (`false`); `Number.MAX_SAFE_INTEGER`, `Number.MAX_VALUE`,
  `1e21`, `-Infinity`, `-0` rejected on every bounded numeric field. Prototype pollution:
  own `__proto__` keys rejected at the root of all four schemas **and** nested inside
  `defaultSessionTimes`, `ai` and `results.0`, with `({}).polluted` still `undefined`.
  Seeded unknown-key sweep: 1 000 generated extra keys × (3 record roots + 2 nested setting
  blocks + 1 nested result) — none accepted.
- **offline / 375 px:** not applicable (no UI, no network, no storage in these modules).
- **privacy invariants:** `UserSettings` carries no credential field and `settings.ts` uses no
  credential word/property/literal (scan, comments stripped); the three modules do no read,
  write, network call, `console.` logging, `process`/`navigator` access, and no clock
  (`Date.now`, zero-arg `new Date`), randomness (`Math.random`) or `crypto`; parsing never
  mutates its input and returns fresh nested objects (mutating the parsed result leaves the
  source object untouched).
- **schema uniformity:** every record schema's five envelope schemas are the **same** objects
  as `recordBaseShape`'s (`toBe`), so ULID/`schemaVersion: 1`/UTC-instant/required-`deletedAt`
  cannot drift per record; `injuryHistorySchema` is the single enum definition and is the
  exact schema object on `fitnessProfileSchema.shape.injuryHistory`; the other two modules do
  not mention `injuryHistory`.
- **mutation negative controls (9 mutants, throwaway copy outside the repo, repo untouched):**
  baseline 401/401 → restore 401/401. All killed:
  `goal` `MAX_DISTANCE_M` 200 000 → 400 000 → **2 failed**; drop the duplicate-weekday
  `.refine` → **9 failed**; drop `.int()` on `goal.time_s` → **3 failed**; drop the 50-result
  `.max()` → **1 failed**; add `apiKey: z.string().optional()` to `UserSettings` → **1 runtime
  failed** (exact key-set pin) **+ 2 source-scan failed**; `aiSettingsSchema`
  `z.strictObject` → `z.object` → **3 failed** (+1 scan); `DEFAULT_AI_MONTHLY_CALL_BUDGET`
  20 → 30 → **2 failed** (+1 scan); drop `timezone` `.min(1)` → **2 failed**; make
  `bGoalTimeS` required → **13 failed**.
- **regression:** `tests/f01` 75/75 ×3; `tests/phase-02` guards 64/64; phase-02 Vitest
  919/919 ×3; root `pnpm test` 607/607 ×4 `NODE_ENV`; `pnpm exec vitest run --project
  packages/shared` 406/406 (F01/F02 colocated suites unchanged: pace 65, duration 49,
  local-date 50, week 22, barrel 5, primitives 68, records 12, text 15, ulid 37, index 6).
  All repeated runs identical → no flakiness observed. Phase-01 app suites `tests/f02`–`tests/f07`
  are the phase-end regression (`WORKFLOW.md` §3) and were not re-run here (F03 changes no
  app, config or API code; same scope as the F02 report).
- **scope check:** `git status --short` shows only the developer's `packages/shared/src/index.ts`
  (modified), `packages/shared/src/domain/` (new) and the dev report, plus QA's
  `tests/f01/workspace-contract.test.mjs`, `tests/phase-02/f01-…/barrel.test.ts`,
  `tests/phase-02/f03-goal-profile-settings-schemas/` and this report. Pre-existing
  `.commandcode/taste/taste.md` modification and `.openidea/` were untouched by QA; no temp
  probe file remains in the repo.

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | — | No blocker, major or minor defect found. All 9 ACs pass; 9/9 mutation controls killed. |

### Notes for PM (no defect, no code change requested)

1. **`ai.provider` / `ai.model` accept `''` and control characters.** REQ-F03-4 says
   `provider?: string ≤ 100` with no minimum and the card's coverage section says these three
   schemas have no free-text field. Probe: `provider: ''`, `provider: 'x\u001b[31m'`,
   `model: 'gpt\u0007\u0000'` all parse (`true`). These values are rendered in a Settings UI
   and sent in an API request body in Phase 21, so a later Settings/Phase 21 card may want
   `safeTextSchema`-style control-character stripping and a minimum length. (Developer Known
   Gap 4 — confirmed as the literal card contract; QA did not pin the current behaviour that a
   later card may tighten.)
2. **`timezone` is a bounded string only.** `'Not/AZone'`, `'Asia/Jakarta '` (trailing space)
   and `'Asia\u0000/Jakarta'` parse; `''`, 65 chars and 100 000 chars are rejected. The card's
   risk note puts IANA validity on `toLocalDate` (F02 throws `RangeError`), so this matches
   the contract; the Phase 9 onboarding card should trim/validate before storing.
3. **Explicit `undefined` for optional fields.** `bGoalTimeS: undefined`,
   `restingHr/maxHr/age: undefined`, `ai.provider/model: undefined` all parse (standard zod
   `.optional()`, DR-17 "optional per spec → `.optional()`"), and the parsed object keeps the
   key with value `undefined` (`Object.keys` includes it). Harmless (`JSON.stringify` drops
   it) and not forbidden by the card; recorded so a storage/sync card is aware.
4. **`-0`.** `distance_m`/`time_s` reject `-0` (0 is out of range); `longestRecentRunKm`,
   `avgWeeklyKm4w` and `experienceMonths` accept `-0` because `-0 >= 0`. JSON normalizes
   `-0` to `0` on round-trip; no action.
5. **Unknown-key issue shape (zod 4.6.7).** A strict-object violation is reported as
   `unrecognized_keys` on the **parent** path with the key in `issue.keys` and in
   `issue.message` (`Unrecognized key: "theme"`), not at the key's own path. This is zod's
   standard behaviour and matches the F01 precedent; AC-F03-8's path examples are all
   field-level violations and do report their own path. QA's pin is stricter than a path
   string (parent path + key in `keys` + key in `message`).
6. **Types are erased at runtime.** `Goal`, `RunResult`, `FitnessProfile`, `UserSettings` are
   `z.infer` aliases; runtime tests pin the parsed data shape, the source scan pins the
   `export type X = z.infer<…>` declarations, and `pnpm typecheck` (8 `Done`) covers
   assignability. The F03 module export sets are pinned exhaustively (`goal`: 1 runtime export,
   `profile`: 3, `settings`: 2), so no helper leaked into the public surface.

## Verdict
PASS WITH NOTES
