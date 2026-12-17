# F04 Test Report

## Scope
F04 — Schemas: `Activity` (+ `ActivityLap`), `StrengthSession` (+ sets/exercises, strength
templates). Verified against
`docs/reports/phase-02/features/F04-activity-and-strength-schemas.md` (REQ-F04-1..9,
AC-F04-1..10), `docs/reports/phase-02/plan.md`, `docs/reports/decisions.md`
(DR-10, DR-14, DR-17, DR-18, DR-21, DR-24, DR-25), `COACH_APP_REVIEW_SPEC.md` §5 and
`COACH_APP_BUILD_PLAN_V2.md` Phase 1/Phase 7 prompts.

QA-owned files written/edited (nothing else):
- `tests/phase-02/f04-activity-and-strength-schemas/activity.acceptance.test.ts` (150 tests)
- `tests/phase-02/f04-activity-and-strength-schemas/strength.acceptance.test.ts` (168 tests)
- `tests/phase-02/f04-activity-and-strength-schemas/barrel.acceptance.test.ts` (14 tests)
- `tests/phase-02/f04-activity-and-strength-schemas/f04-property.test.ts` (7 seeded properties)
- `tests/phase-02/f04-activity-and-strength-schemas/f04-fixtures.ts` (fixtures + oracles)
- `tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs` (20 `node --test` guards)
- `tests/f01/workspace-contract.test.mjs` (F04 file-set extension, 25 → 29)
- `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (F04 barrel-symbol extension, 27 → 34)

`git status --short` after QA work shows only those plus the developer's own files
(`packages/shared/src/{index.ts,domain/activity.ts,domain/strength.ts,domain/*.test.ts}`, the
dev report, the pre-existing `.commandcode/taste/taste.md` modification and untracked
`.openidea/`). No production file, config, lockfile, spec, PM doc or `.openidea/` content was
touched by QA.

## Environment
- clean clone: no — verification ran in the working tree on branch `phase-02-shared-schemas`
  (HEAD `95731a9` "phase-02: goal, fitness profile and user settings schemas [F03]" + the
  developer's uncommitted F04 files). `pnpm install --frozen-lockfile` reports
  `Lockfile is up to date, resolution step is skipped` / `Already up to date`, so the tree
  matches the committed lockfile.
- branch/commit: `phase-02-shared-schemas` @ `95731a9` + uncommitted F04 working tree
- runtime: macOS (Darwin), Node v22.19.0, pnpm 10.18.0 (pinned `packageManager`)

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F04-1 minimal manual activity + imported activity with 3 laps parse | `activity.acceptance.test.ts` §AC-F04-1 (12 tests) | PASS | manual activity parses and `result.data` equals the input; `elapsedTimeS` absent stays absent; imported `source: 'fit'` activity with 3 laps + every metric parses and round-trips; all five `source` values accepted; 21-key shape pinned; envelope identity `activitySchema.shape.<k> === recordBaseShape.<k>`; tombstoned activity + linked `plannedSessionId` accepted; `elapsedTimeS` 0 / 604800 accepted |
| AC-F04-2 Activity rejects `source:'garmin'`, non-UTC `startTime`, timestamp `localDate`, `distanceM:0`, `movingTimeS:-1`, `rpe:0/11`, `cadence:301`, `elevationGainM:-1`, `fileSha256:'abc'`, `plannedSessionId:'not-a-ulid'`, unknown key, missing `deletedAt` | `activity.acceptance.test.ts` §AC-F04-2 (83 tests, incl. the 76-vector rejection table) | PASS | each vector rejected with an issue on its own path (`source`, `startTime`, `localDate`, `distanceM`, `movingTimeS`, `elapsedTimeS`, `avgHr`, `maxHr`, `cadence`, `elevationGainM`, `rpe`, `fileSha256`, `plannedSessionId`, `painFlag`, `id`, `schemaVersion`, `createdAt`, `updatedAt`, `deletedAt`, `laps`, `laps.0`); non-empty `issue.message` asserted for every issue; unknown keys reported as `unrecognized_keys` on parent path `''` with the key in `issue.keys` and in the message (DR-25 B); own `__proto__` from `JSON.parse` rejected |
| AC-F04-3 `Activity.note` strips control characters, HTML as text, 201 chars rejected, `null` accepted | `activity.acceptance.test.ts` §AC-F04-3 (20 tests) | PASS | `\u0000 \u0001 \u0007 \u000b \u000c \u001f \u007f \u009b` stripped (`a<char>b` → `ab`); `\n`/`\t` keep; 200 chars accepted, 201 rejected at path `note`; 200 chars + trailing `\u0000` rejected (length checked **before** transform, never truncated); `<script>alert(1)</script>`, `<img src=x onerror=…>`, `<b>bold</b> &amp; …`, `"><svg/onload=…>` returned verbatim as strings; `null` accepted, `undefined`/number/boolean/array/object rejected |
| AC-F04-4 `ActivityLap` bounds + extra key + `avgHr:null` + 201-lap ok / 501-lap fail | `activity.acceptance.test.ts` §AC-F04-4 (26 tests) | PASS | 4-key shape, no envelope fields; `index` 0/501/-1/1.5/NaN/`'1'`/null rejected, 1 and 500 accepted; `distanceM` 0/-1/200000.01/NaN rejected, 0.5 and 200000 accepted; `durationS` -1/604800.01/NaN rejected, 0 and 604800 accepted; `avgHr` 300/24/150.5/undefined rejected, `null`/25/250 accepted; extra lap key `pace` → `unrecognized_keys` on `''`; nested failures on `laps.0.index`, `laps.1.distanceM`, `laps.0.durationS`, `laps.0.avgHr`; extra key inside a lap reported on parent `laps.0`; 200/201/500 laps accepted, **501 rejected on path `laps`** with no `laps.*` element issue |
| AC-F04-5 `strengthTemplateSchema` accepts exactly A/B/C; session rejects `template:'D'`, non-ULID `plannedSessionId`, 31 exercises, extra key | `strength.acceptance.test.ts` §AC-F04-5 (70 tests: 18 template + 14 skip reason + 38 session) | PASS | `strengthTemplateSchema.options` sorted === `['A','B','C']`; A/B/C accepted; `'D','a','b','c','AB','',' A','A ',1,null,undefined,{},['A'],true` rejected; `strengthSkipReasonSchema.options` === the five Review §3.1 reasons and `'PAIN','no equipment','pain ','illness','',0,null,{}` rejected; session 10-key shape; `shape.template === strengthTemplateSchema`; template A session with 3 exercises (1 skipped) round-trips; 30 exercises accepted, **31 rejected on path `exercises`**; `template:'D'` → `template`; `plannedSessionId:'not-a-ulid'` → `plannedSessionId`; unknown root keys `rpe/templateId/extra/planned_session_id` → `unrecognized_keys` on `''`; unknown keys inside an exercise → parent `exercises.0`; inside a set → parent `exercises.0.sets.0`; own `__proto__` rejected |
| AC-F04-6 `skipped:true` + `skipReason:null` rejected (path names `skipReason`), `skipped:false` + reason rejected, `skipped:true` + each of the five reasons accepted, `skipped:false` + `null` accepted | `strength.acceptance.test.ts` §AC-F04-6 (34 tests) | PASS | both violations report a `custom` issue whose path ends in `skipReason` (standalone `skipReason`, nested `exercises.0.skipReason`); all five reasons accepted with `skipped:true`; `skipped:false` + each of the five reasons rejected on `skipReason`; `skipReason: 'illness'` rejected on `skipReason`; missing `skipped`/`skipReason` rejected; `exerciseId` 1/100 and `name` 1/200 accepted, `''`/101/201/wrong type rejected; **20 sets accepted, 21 rejected on path `sets`**; nested set failure on `sets.1.reps`; extra keys on exercise root and inside a set rejected on the parent path |
| AC-F04-7 Section 5 `StrengthSet` shape: `plannedReps`/`plannedWeightKg` accept `null`, `reps`/`weightKg` reject negatives and non-integers (`reps: 8.5`), `done:false` accepted, extra key fails | `strength.acceptance.test.ts` §AC-F04-7 (40 tests) | PASS (see ruling below) | 6-key shape, no envelope; `setNo` 1/20 accepted, 0/21/-1/1.5/NaN/`'1'`/null rejected; `plannedReps` `null`/0/100 accepted, -1/8.5/101 rejected; `plannedWeightKg` `null`/0/42.5/500 accepted, -1/500.01/NaN/undefined rejected; `reps` 0/100 accepted, **8.5**/-1/101/NaN/Infinity/`'8'`/null/undefined rejected; `weightKg` 0/42.5/500 accepted, -1/-0.5/500.01/NaN/Infinity/`'40'`/null rejected; `done:false` accepted, `'true'`/1/undefined rejected; unknown keys `rpe/tempo/extra` → `unrecognized_keys` on `''` with the key named |
| AC-F04-8 `StrengthSession.note` optional, `safeTextSchema(200)` when present | `strength.acceptance.test.ts` §AC-F04-8 (15 tests) | PASS | absent note stays absent; `note:null` rejected; `''` and 200 chars accepted; 201 rejected on path `note`; 200 chars + `\u0000` rejected; `\u0000 \u0007 \u007f \u009b` stripped, `\n`/`\t` keep; HTML kept verbatim; number/boolean/array/object rejected |
| AC-F04-9 A/B/C literal in exactly one module; `index.ts` re-exports all eleven REQ-F04-9 names | `f04-source-scan.test.mjs` §AC-F04-9 + `barrel.acceptance.test.ts` (20 `node --test` + 14 vitest) | PASS | scan: `modulesMatching(/\[\s*'A'\s*,\s*'B'\s*,\s*'C'\s*\]/)` === `['domain/strength.ts']`; `strengthTemplateSchema = z.enum(['A', 'B', 'C'])` matched; no other module declares the `'A' \| 'B' \| 'C'` union; `'no_equipment'` only in `strength.ts`; `activityLapSchema`/`ActivityLap` only in `activity.ts`; barrel test: 7 runtime symbols re-exported **by identity** (`barrel.activitySchema === activity.activitySchema`, …) and the four types imported from the barrel in a compile-time pin; `Object.keys(activity)` === `['activityLapSchema','activitySchema']` and `Object.keys(strength)` === the five contracted schemas (no module-private leak) |
| AC-F04-10 readable errors for every rejection; `lint`, `typecheck` (8 Done), `test` ×4 `NODE_ENV`, `format:check`, `build` | `f04-fixtures.ts` `issuesOf`/`expectIssueAtPath`/`assertReadableIssues` used by **every** rejection vector + command matrix below | PASS | each rejection asserts a non-empty `issue.message` and the exact `issue.path`; multi-field payload reports all failing paths (`source`, `distanceM`, `rpe`, `fileSha256`; session `template`, `date`, `plannedSessionId`, `…skipReason`); non-object inputs (`null`, `undefined`, `42`, `'text'`, `true`, `[]`, `[{}]`) fail without throwing on all seven schemas; `pnpm install --frozen-lockfile` exit 0 `Lockfile is up to date` / `Already up to date`; `pnpm lint` exit 0; `pnpm typecheck` **8 × `typecheck: Done`**; `pnpm test` **35 files / 690 tests** with `NODE_ENV` unset, `development`, `test`, `production`; `pnpm format:check` `All matched files use Prettier code style!`; `pnpm build` `apps/web build: Done`, `PWA v2.0.0 … precache 7 entries (347.71 KiB)` |

## Ruling on the dev-flagged tension: AC-F04-7 vs REQ-F04-2 (`weightKg` fractional)

**Ruling: fractional `weightKg` / `plannedWeightKg` are correct. No defect, no code change.**

- Spec precedence (`AGENTS.md`): Roadmap > **Review spec** > Build Plan V2 > Addendum >
  Playbook. `COACH_APP_REVIEW_SPEC.md` §5 prints
  `StrengthSet = { setNo: number; plannedReps: number|null; plannedWeightKg: number|null; reps: number; weightKg: number; done: boolean }`
  — every field is `number`, with no integer annotation. The same spec writes integer
  annotations explicitly when it means them (`repsInReserve?: 0|1|2|3|4`, `rpe: 1..10`).
- The card's own field contract (REQ-F04-2) states "`reps` **integer** 0-100, `weightKg`
  **number** 0-500" — a deliberate asymmetry that matches §5.
- AC-F04-7's phrasing "`reps`/`weightKg` reject negatives and non-integers (`reps: 8.5`)"
  carries a single parenthesised example that is a `reps` vector; the requirements section is
  the field-level contract and the AC's own planned test cites `reps: 8.5`.
- Practical support: 2.5 kg / 7.5 kg / 1.25 kg plates are real; rejecting them would force
  users to lie about the load, and the Review §5 shape is the record the Phase 7 strength log
  writes.
- What QA pinned instead: `reps`/`plannedReps` are **integer** (`reps: 8.5` rejected on path
  `reps`, plus 4 seeded non-integer vectors per 10,000-case property run), while
  `weightKg`/`plannedWeightKg` accept `2.5`/`7.5`/`42.5`/`500` and reject `-1`, `-0.5`,
  `500.01`, `NaN`, `±Infinity`, `'40'`, `null` (where not nullable).
- Sensitivity proof: mutant **M7** (`weightKg` → `.int()`) is killed by the suite
  (`1 failed`), so the suite pins the requirement-accurate behaviour, not a lucky pass.
- If the owner/PM ever wants integer kilograms, it is a one-card change to `strengthSetSchema`
  plus its bounds tests, and it must be recorded as a new decision that overrides §5.

## Extra Checks

- **security/XSS:** HTML payloads (`<script>`, `<img onerror>`, `<b>&amp;</b>`, `"><svg/onload>`)
  are stored and returned **verbatim as text** from `Activity.note` and `StrengthSession.note`
  (no escaping, no evaluation, no HTML produced); C0/C1 control characters stripped except
  `\n`/`\t`; oversized note (201) and oversized arrays (501 laps, 21 sets, 31 exercises)
  rejected, never truncated; own `__proto__` key from `JSON.parse` rejected at the activity,
  lap, exercise, set and session levels and the global prototype is unpolluted; strict objects
  at every level (no `.passthrough()`, no `z.object(`, no `z.coerce`, no `.default()`, no
  `any`, no ts suppression — source scan).
- **offline / 375 px:** not applicable — F04 is pure data contract code (no UI, no network).
  The contract explicitly scopes FIT/GPX/TCX/Strava parsing and the Web Worker to Phase 6.
- **privacy invariants:** `f04-source-scan.test.mjs` asserts both modules contain no
  `console.`, `fetch(`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, `localStorage`,
  `sessionStorage`, `indexedDB`, `document.cookie`, filesystem call, `process`, `navigator`,
  `Date.now`, `new Date()`, `Math.random`, `crypto`, `performance.now` or timer; imports are
  `zod` plus relative F01 modules only (no `node:` builtin, no `@coach/*`); nothing moves
  health data (HR, RPE, pain flag, notes) out of the package. `pnpm lint` (which covers
  `tests/`) is clean.
- **regression:**
  - root `pnpm test` **35 files / 690 tests** ×4 `NODE_ENV` (shared package 489, incl. the
    developer's 83 F04 colocated tests).
  - QA `tests/phase-02` suite **19 files / 1258 tests**, run **3×** → `1258 passed (1258)`
    each time (`919` pre-F04 + `339` F04). Green with `NODE_ENV` unset, `development` and
    `production`.
  - `tests/f01` **75/75**, run **3×** (was 54/55 before the F04 adaptation).
  - phase-02 `node --test` guards: f01-source-scan 10/10, f01-vite-ignore-config 14/14,
    f01-workspace-manifest 9/9, f02-source-scan 8/8, f02-timezone-sweep 3/3,
    f03-source-scan 20/20, **f04-source-scan 20/20**.
  - Phase 01 suites: `tests/f02` 38/38, `tests/f03` 76/76, `tests/f05` 89/89,
    `tests/f06` 56/56, `tests/f07` 56/56, **`tests/f04` 119/120** → see `D-01-F04-1`.
  - `git status --short pnpm-lock.yaml packages/shared/package.json tests/f04/` → empty, so
    the `tests/f04` failure predates F04 and was not caused by it.
- **how to reproduce:**
  ```sh
  pnpm install --frozen-lockfile && pnpm lint && pnpm typecheck && pnpm test \
    && NODE_ENV=development pnpm test && NODE_ENV=test pnpm test \
    && NODE_ENV=production pnpm test && pnpm format:check && pnpm build
  pnpm vitest run --config tests/phase-02/vitest.config.ts            # 19 files / 1258 tests
  node --test tests/f01/*.test.mjs                                    # 75/75
  node --test tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs  # 20/20
  ```
  Evidence-method note: `node --test tests/f01/` (a bare directory) fails on Node v22.19.0
  with `Error: Cannot find module '…/tests/f01'`; the guarded form is the explicit file glob
  above (`tests/f01/*.test.mjs`, `tests/f04/*.test.mjs`, …). That is a Node CLI behaviour, not
  a suite failure.
- **red-first / failure evidence (rule 3):** the F04 acceptance suite could not fail first —
  the developer had already implemented the modules before QA verification. Two pieces of
  red evidence were recorded instead:
  1. **Pre-adaptation red of the two point-in-time guards**, measured in this session before
     editing them:
     - `pnpm vitest run --config tests/phase-02/vitest.config.ts` →
       `Tests 1 failed | 918 passed (919)`, failing
       `f01-record-envelope-and-ulid/barrel.test.ts:80`, with the diff exactly the seven
       REQ-F04-9 symbols (`activityLapSchema`, `activitySchema`, `strengthExerciseSchema`,
       `strengthSessionSchema`, `strengthSetSchema`, `strengthSkipReasonSchema`,
       `strengthTemplateSchema`) — no unexpected export.
     - `node --test tests/f01/workspace-contract.test.mjs` → `# tests 55 # pass 54 # fail 1`
       on the exact `packages/shared/src` file-set pin (expected 25 files, saw
       `domain/{activity,strength}{,.test}.ts`).
  2. **Mutation controls** — 17 mutants of the production modules in a throwaway copy
     (`$COMMANDCODE_SCRATCHPAD/mut`, repo untouched), each run against the QA suite:

| Mutant | Change | Result |
|---|---|---|
| baseline | none | 545/545 pass, scan 20/20 |
| M1 | `distanceM` `.gt(0)` → `.gte(0)` | 2 failed |
| M2 | `FILE_SHA256_PATTERN` → `/^[0-9A-Fa-f]{64}$/` (uppercase accepted) | 1 failed |
| M3 | `MAX_LAPS` 500 → 501 | 3 failed |
| M4 | lap `index` `.gte(1)` → `.gte(0)` | 3 failed |
| M5 | `z.enum(['A','B','C'])` → `['A','B','C','D']` | 5 failed + scan 2 failed |
| M6 | cross-field issue `path: ['skipReason']` → `path: []` | 8 failed |
| M7 | `weightKg` `.number()` → `.int()` | 1 failed |
| M8 | `MAX_EXERCISES` 30 → 31 | 2 failed |
| M9 | `Activity.note` → `z.string().max(200)` (no stripping) | 10 failed |
| M10 | `StrengthSession.note` → `z.string().max(200)` (no stripping) | 5 failed |
| M11 | barrel drops `export * from './domain/strength'` | 10 failed + scan 1 failed |
| M12 | `plannedWeightKg` loses `.nullable()` | 3 failed |
| M13 | `rpe` loses `.int()` | 2 failed |
| M14 | duplicate `z.enum(['A','B','C'])` added to `activity.ts` | scan 1 failed |
| M15 | `z.strictObject({` → `z.object({` in `activity.ts` | 3 failed + scan 1 failed |
| M16 | `MAX_SETS` 20 → 21 | 2 failed |
| M17 | `safeTextSchema`: length check moved **after** stripping | 4 failed (incl. both F04 note tests) |

  17/17 killed, no mutant survived.

## QA guard adaptations (DR-10 / DR-14 item 3 / DR-24 A / DR-25 A — scoping-only)

Both are the exact pattern DR-24 A / DR-25 A fixed for every later Phase 2 feature, and both
are named in the F04 card's "QA-owned only" section. PM's written confirmation is requested at
this gate (as at the F02/F03 gates).

1. `tests/f01/workspace-contract.test.mjs` — the recursive, exact `packages/shared/src`
   file-set pin grows **25 → 29** by `domain/activity.test.ts`, `domain/activity.ts`,
   `domain/strength.test.ts`, `domain/strength.ts`; the "no cross-package import / no node
   builtin" file-count floor follows **25 → 29**; the test title names the F04 set. No
   assertion deleted, skipped, focused or loosened (`assert.deepStrictEqual` on the exact
   list, `assert.ok(files.length >= 29)`).
2. `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — a `F04_EXPORTS` block with
   the seven REQ-F04-9 runtime symbols joins the exact runtime-surface comparison, which stays
   `toEqual([...CONTRACTED_EXPORTS, ...F02_EXPORTS, ...F03_EXPORTS, ...F04_EXPORTS, 'ULID_LENGTH'].sort())`
   = **34** symbols (was 27). The four F04 types are erased at runtime, like `Weekday` in F01.
   Any extra export (e.g. the module-private `activitySourceSchema`) still fails — proven by
   mutant M11.

`git diff` is comment + list-entry only (18 insertions / 3 deletions in `tests/f01`, 23
insertions / 1 deletion in the barrel pin). QA's new F04 files were formatted with Prettier and
pass `pnpm lint`.

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| D-01-F04-1 | minor | DR-14 item 2 (QA guard adaptation terms) vs `tests/f04/dependency-contract.test.mjs:145` | `node --test tests/f04/dependency-contract.test.mjs` → `# tests 7 # pass 6 # fail 1` (3/3 runs identical): `lockfile importer packages/shared must be empty` — actual `packages/shared: zod ^4.6.7 (4.6.7)` vs expected `packages/shared: {}` | Expected: the Phase-01 dependency guard reflects the DR-14 amendment (`zod` allowed in `packages/shared` only). Actual: the Phase-01 **F04** suite (web health client, unrelated to this card) still asserts the pre-DR-14 empty `packages/shared` lockfile importer, so it has been red since Phase-02 **F01** added `zod`. **Not caused by F04** (`git status --short pnpm-lock.yaml packages/shared/package.json tests/f04/` is empty; `git show 95731a9:pnpm-lock.yaml` already carries the `packages/shared → zod` importer) and **outside this card's QA-owned file list**, so QA did not edit it. Fix: PM confirms a one-line scoping adaptation (same DR-14 item 2 / DR-10 class as `tests/f01`: keep the per-importer membership check, allow `packages/shared → zod` only, other five importers stay empty) in a card that lists `tests/f04/**`, or records it as backlog. No F04 requirement or acceptance criterion is affected. |

No blocker, no major defect. QA notes (no defect, no action required for F04):

- **`weightKg` fractional** — ruled correct above (spec §5 + REQ-F04-2); AC-F04-7's wording is
  the ambiguous artefact, and PM may want to reword it to
  "`reps`/`plannedReps` reject non-integers; `weightKg` rejects negatives" in a later card.
- **`exerciseId` / `name` are plain bounded strings** (dev Assumption 2): no control-character
  stripping and no HTML handling. That is the literal REQ-F04-3 contract
  (`string 1-100` / `string 1-200`) and the card names `safeTextSchema(200)` only for the
  session `note`, so it is not a defect — but `name` can originate from the Phase 4 template
  file (external input). Backlog candidate for the F05 `parseTemplate` card and the F09 review
  card: decide whether `name` must go through `safeTextSchema`. Logged as an observation only.
- **`Activity.note` is required-and-nullable while `StrengthSession.note` is optional and not
  nullable** — asymmetric but exactly what REQ-F04-3/REQ-F04-6 say; both forms are pinned by
  tests, so a later change cannot drift silently.
- **`rpe`/`avgHr`/`maxHr` integer vs `cadence`/`elevationGainM` number** — matches
  REQ-F04-6 literally (only `avgHr`/`maxHr`/`rpe` are declared integer).

## Verdict

**PASS WITH NOTES**

0 blocker, 0 major, 1 minor (`D-01-F04-1` — a pre-existing Phase-01 carryover guard red since
Phase-02 F01, outside F04's QA-owned scope; it does not touch F04 behaviour). All 10 F04
acceptance criteria PASS with automated evidence; 339 F04 vitest tests + 20 `node --test`
source-scan guards; 17/17 mutation controls killed; both adapted QA guards verified
scoping-only with no assertion lowered; `pnpm lint`, `pnpm typecheck` (8 `Done`),
`pnpm test` ×4 `NODE_ENV` (690 tests), `pnpm format:check` and `pnpm build` all pass.
