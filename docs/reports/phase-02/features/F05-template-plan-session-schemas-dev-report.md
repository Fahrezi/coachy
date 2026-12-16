# F05 Developer Report

## Task
F05 — Schemas: `Template`, `Plan` (+ `PlanWeek`), `PlannedSession`

Branch `phase-02-shared-schemas`. Implemented the card's interface contract exactly: two new
strict-schema modules (`domain/template.ts`, `domain/plan.ts`), the `src/index.ts` barrel
re-export, and colocated Vitest tests (written first, red before implementation). Every schema
is `z.strictObject` at every nesting level, `planSchema` spreads the F01 `recordBaseShape`
envelope, `plannedSessionSchema.strengthTemplate` imports `strengthTemplateSchema` from
`domain/strength.ts` (no second `'A'|'B'|'C'` literal), the only non-relative import is `zod`,
and both modules are pure (no clock, randomness, I/O, network or `console.`). No file outside
the card's Allowed Files was touched: `tests/**`, PM docs, specs, `.openidea/`,
`.commandcode/taste/taste.md` (pre-existing modification) and
`packages/shared/src/units/barrel.test.ts` / `src/index.test.ts` are untouched.
`git status --short` shows only the two new domain modules, their two test files, the modified
`packages/shared/src/index.ts` and this report.

## Files Changed
- `packages/shared/src/domain/template.ts` — new (198 lines): `TEMPLATE_SCHEMA_VERSION = 1`;
  `templateSchema` (strict, document — no `createdAt`/`updatedAt`/`deletedAt`) with exactly the
  §4.1 keys: `schemaVersion` literal 1, `id` 1-100, `name` 1-200, optional `author` 1-200,
  `target.distance_m` > 0 ≤ 200000, `runsPerWeek` int 1-14, `weeks.{min,ideal,max}` int 1-104,
  `constraints.{maxWeeklyIncreasePct 0-100, allowLongRunShareAbove 0-1, recoveryWeekEvery int
  1-12, recoveryWeekFactor 0-1, maxLongRunKm 0-200, taperWeeks int 0-16}`, `weekPattern.{quality,
  long: weekday, strength: weekday[] ≤ 7 with a duplicate check}`, `phases[]` 1-20 of
  `{name 1-50, fraction 0-1}`, `progression.{long: {startKm, peakKm, stepKm}, quality: {startKm,
  peakKm, stepKm?}}`, `sessions[]` 1-500 of `{id 1-100, phase 1-50, slot 'quality'|'long', kind
  1-50, segments[] 1-50}`, optional `tests[]` ≤ 20 of `{week int 1-104 | string 1-50, kind 1-50,
  distance_m > 0 ≤ 200000, label 1-200}`; segment (strict) = `type 1-50`, optional `distanceKm`
  (number > 0 ≤ 200 **or** string 1-50), optional `pace` 1-50, optional `count` int 1-100,
  optional `seconds` int 1-3600. `startKm` = number > 0 ≤ 200 **or** string 1-500. All helper
  schemas (`distanceKmSchema`, `startKmSchema`, `longProgressionSchema`,
  `qualityProgressionSchema`, `templateSegmentSchema`, `templateSessionSlotSchema`,
  `templateSessionSchema`, `templateTestSchema`, `weekPatternSchema`) and every bound are
  module-private, so the runtime export surface is exactly `TEMPLATE_SCHEMA_VERSION` +
  `templateSchema` (+ the erased `Template` type).
- `packages/shared/src/domain/plan.ts` — new (140 lines): `plannedTargetSchema` (strict:
  `label` 1-50, `paceSecPerKm` int 1-3600 or `null`) + `PlannedTarget`; `plannedSessionSchema`
  (strict, no envelope, 11 keys: `id` `ulidSchema`, `weekNo` int 1-104, `day` `weekdaySchema`,
  `date` `localDateSchema`, `slot` 'quality'|'long'|'strength', `kind` 1-50, `title` 1-200,
  `plannedDistanceM` 0-200000, `targets` ≤ 10 of `plannedTargetSchema`,
  `strengthTemplate` `strengthTemplateSchema` or `null`, `templateSessionId` 1-100 or `null`)
  with the `.superRefine` cross-field rule + `PlannedSession`; `planWeekSchema` (strict, 6 keys:
  `weekNo` int 1-104, `phase` 'base'|'build'|'peak'|'taper', `startDate` `localDateSchema`,
  `plannedKm` 0-500, `isRecovery` boolean, `sessions` 1-14 of `plannedSessionSchema`) +
  `PlanWeek`; `planSchema` (strict, `...recordBaseShape` + `templateId` 1-100, `version` int
  ≥ 1, `inputHash` 1-128, `weeks` 1-104) + `Plan`. `plannedSessionSlotSchema` and
  `planWeekPhaseSchema` stay module-private.
- `packages/shared/src/index.ts` — added two `export *` lines (`./domain/plan`,
  `./domain/template`, alphabetical; the 13 pre-existing lines are byte-identical). New runtime
  barrel symbols: `TEMPLATE_SCHEMA_VERSION`, `templateSchema`, `plannedTargetSchema`,
  `plannedSessionSchema`, `planWeekSchema`, `planSchema` (**6**; the five types `Template`,
  `PlannedTarget`, `PlannedSession`, `PlanWeek`, `Plan` are erased at runtime), so the exact
  runtime surface is 34 → **40**, matching the card's QA guard line. `PlannedTarget` is a type
  only and reaches the barrel through `export *`.
- `packages/shared/src/domain/template.test.ts` — new (863 lines, 35 tests).
- `packages/shared/src/domain/plan.test.ts` — new (790 lines, 47 tests).
- `docs/reports/phase-02/features/F05-template-plan-session-schemas-dev-report.md` — this report.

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
# focused F05 files
pnpm exec vitest run --project packages/shared src/domain/template.test.ts src/domain/plan.test.ts
```

## Tests Added
82 new colocated Vitest tests (shared package 489 → 571; root suite 690 → 772). Written first
against the card and confirmed red (module-not-found) before implementation.

- `domain/template.test.ts` (35) — document shape: exact 13-key shape, `TEMPLATE_SCHEMA_VERSION
  === 1`, no envelope keys; AC-F05-1: the §4.1 example (all four sessions, `tests` entry with
  `week: 'fraction:0.55'`, `startKm: "max(longestRecentRunKm + 1, 10)"`, `distanceKm`
  `'fill'`/`'progress'`/`'progress-8'`, `pace: 'threshold+5s'`) parses and `toEqual`s its input
  with every token still a plain string; a template without `tests` and `author` parses with
  both keys absent and `progression.quality.stepKm` absent; `tests: []` and `strength: []`
  accepted; all seven weekdays accepted in `quality`, `long` and `strength` (7 unique days ok).
  Boundaries: `runsPerWeek` 1/14 accepted, 0/15/-1/2.5/NaN/`'2'` rejected; `weeks.min/ideal/max`
  1 and 104 accepted, 0/105/1.5 rejected per field; `target.distance_m` 0.5/42195/200000 ok,
  0/-1/200000.01/NaN/`'42195'` rejected; every constraint at both ends (`maxWeeklyIncreasePct`
  0/100, `allowLongRunShareAbove` 0/1, `recoveryWeekEvery` 1/12, `recoveryWeekFactor` 0/1,
  `maxLongRunKm` 0/200, `taperWeeks` 0/16) plus out-of-range grid; `phases` 1 and 20 accepted,
  0 and 21 rejected, `fraction` 0 and 1 accepted, −0.01/1.01/NaN/`'0.5'` rejected; `sessions` 1
  and 500 accepted, 0 and 501 rejected; `segments` 1 and 50 accepted, 0 and 51 rejected;
  `tests` 20 accepted, 21 rejected; segment `distanceKm` 0.5/1.5/8/200 and `'fill'`/`'progress'`/
  `'progress-8'`/50-char accepted, 0/−1/200.01/`''`/51-char/`null` rejected; `pace` 50-char ok,
  `''`/51-char/number/null rejected; `count` 1/100 ok, 0/101/1.5/`'4'`/null rejected; `seconds`
  1/3600 ok, 0/3601/1.5/`'20'`/null rejected; session `slot` `'quality'`/`'long'` ok and
  `'strength'`/`'easy'`/`'QUALITY'`/`''`/null/number rejected; session `id`/`phase`/`kind`,
  template `id`/`name`/`author`, phase `name` at 1/50/100/200 and 51/101/201 rejected.
  Progression: `startKm` numeric 0.5/6/200 and string 1/500-char accepted, 0/−1/200.01/`''`/
  501-char/null/bool rejected on both `progression.long.startKm` and
  `progression.quality.startKm`; `peakKm` 0.5/200 ok and 0/−1/200.01/`'peak'`/null rejected;
  `stepKm` 0/1 ok and −1/200.01/`'1'`/null rejected; quality `stepKm` optional. Tests entries:
  `week` 1/52/104 and `'fraction:0.55'`/50-char accepted, 0/105/1.5/`''`/51-char/null rejected;
  `kind`/`distance_m`/`label` bounds. AC-F05-2 rejections: `schemaVersion` 2/0/`'1'`/null on
  `schemaVersion`; missing `target`, `schemaVersion`, `id`, `name`, `runsPerWeek`, `weeks`,
  `weekPattern`, `constraints`, `progression`, `sessions` each on its own path, plus a missing
  `constraints.taperWeeks`; duplicate strength weekdays (`['mon','mon']`, `['mon','wed','thu',
  'wed']`, `['sun','sun','sun']`) reported on `['weekPattern','strength']` with a message naming
  duplicates; an unknown key at **eleven** levels (root, `target`, `weeks`, `constraints`,
  `weekPattern`, `phases.0`, `progression.long`, `progression.quality`, `sessions.0`,
  `sessions.0.segments.0`, `tests.0`) asserted on the **parent** path + key in `issue.keys` and
  in `issue.message` (DR-25 B); non-object inputs (`null`, `undefined`, 42, `'template'`, `true`,
  `[]`, `[EXAMPLE]`, `{}`) fail without throwing; a 501-char string fails in 11 different nested
  positions (`name`, `id`, `author`, phase `name`, `startKm`, session `id`/`phase`, segment
  `distanceKm`/`pace`, test `label`/`week`); a multi-field payload reports `runsPerWeek`,
  `target.distance_m` and `phases` in one pass.
  Security (REQ-F05-3): five eval-like/HTML payloads (`"eval('1+1')"`, `'${process.exit()}'`,
  `<script>alert(1)</script>`, `'Function("return 1")()'`,
  `'"><img src=x onerror=alert(1)>'`) are accepted **verbatim as plain data** in `name`,
  `author`, `startKm`, `kind`, segment `pace` and test `label`, and come back byte-identical.
  Barrel: `TEMPLATE_SCHEMA_VERSION` and `templateSchema` re-exported as the exact module
  bindings and a template validates through the barrel.
- `domain/plan.test.ts` (47) — `plannedTargetSchema`: 2-key shape, `paceSecPerKm` int 1/3600 and
  `null` accepted, 0/−1/3601/285.5/NaN/`'285'`/`undefined` rejected; `label` 50-char ok, `''`/
  51-char/number/null rejected; extra key on the root path; missing field; non-objects.
  `plannedSessionSchema`: exact 11-key shape with no timestamps; quality/long/strength A/B
  sessions parse and `toEqual` their input with a ULID `id` (`isUlid` true, AC-F05-4); all three
  strength templates A/B/C accepted; `targets: []` and `strengthTemplate: null` accepted on a
  non-strength slot; bounds `weekNo` 1/104, `plannedDistanceM` 0/200000, `targets` 0 and 10
  accepted / **11 rejected on `targets`**, `templateSessionId` `null` and 1/100-char, `title`
  200-char, `kind` 50-char. AC-F05-5 rejections: non-ULID `id` (`'not-a-ulid'`, lowercase ULID,
  25-char ULID, `81…` first char, `''`, 42, null); `weekNo` 0/105/−1/1.5/`'1'`/null; `day`
  `'sunday'`/`'Sat'`/`'MON'`/`''`/null; `date` `'2026-12-6'`/`'2026-02-30'`/timestamp/`'20261206'`/
  `''`/null; `slot` `'easy'`/`'recovery'`/`'QUALITY'`/`''`/null/number; `plannedDistanceM`
  −1/−0.5/200000.01/NaN/`'8000'`/null; 201-char and `''`/number/null `title`; `kind` and
  `templateSessionId` bounds; missing `targets`, `strengthTemplate`, `plannedDistanceM`; extra
  key `extra` and `pace` on the root; nested target failure on `targets.1.paceSecPerKm` and an
  unknown key on parent `targets.0`.
  AC-F05-6 cross-field: `slot: 'strength'` + `strengthTemplate: null` rejected with the issue on
  path `['strengthTemplate']` and `strengthTemplate` in the message; `slot: 'quality'` and
  `'long'` with `'A'` rejected the same way; `'D'`/`'a'`/`'AB'`/`''`/1 rejected on
  `strengthTemplate`; inside a plan the failure is reported on
  `['weeks','0','sessions','0','strengthTemplate']`.
  `planWeekSchema`: exact 6-key shape; week 1 and the recovery week 2 parse unchanged;
  AC-F05-8 `phase` accepts exactly `base`/`build`/`peak`/`taper` and rejects `'recovery'`/
  `'BASE'`/`'tapering'`/`''`/null/number on `phase`; AC-F05-7 missing `isRecovery` rejected on
  `isRecovery`, non-boolean rejected; `plannedKm` 0/500 accepted, −1/−0.5/500.01/NaN/`'22'`/null
  rejected; `weekNo` 1/104 vs 0/105/1.5; `startDate` malformed rejected; `sessions` 1 and 14
  accepted, **0 and 15 rejected on `sessions`**; nested session failures on
  `['sessions','0','weekNo']` / `['sessions','0','slot']`; unknown keys on the week root and on
  `['sessions','0']`; non-objects.
  `planSchema`: 9-key shape (5 envelope + 4); envelope schemas asserted **identical** to
  `recordBaseShape` (`toBe` on `id`/`schemaVersion`/`createdAt`/`updatedAt`/`deletedAt`); the
  two-week / 8-session plan parses and `toEqual`s its input, with 2 quality, 2 long and 4
  strength sessions, every id a valid ULID; tombstoned `deletedAt` accepted; `weeks` 1 and 104
  accepted, **0 and 105 rejected on `weeks`**; `version` 1/12 accepted and 0/−1/1.5/NaN/`'1'`/
  null rejected on `version`; `templateId`/`inputHash` bounds; missing `id`, `createdAt`,
  `updatedAt`, `deletedAt`, `schemaVersion` each on its own path, `schemaVersion: 2`,
  `deletedAt: undefined`; unknown keys at root (`extra`, plus `diff`), `['weeks','0']`,
  `['weeks','0','sessions','0']` and `['weeks','0','sessions','0','targets','0']`; nested week
  failures on `['weeks','0','phase']` / `['weeks','0','plannedKm']`; REQ-F05-6: `status`,
  `warnings`, `done` and `missed` are rejected as unknown keys (no session status, no planner
  warnings stored); non-objects.
  Failure modes: `safeParse` of `null`, `{}` and `[]` returns failure without throwing on all
  four schemas; one plan with `version: 0`, `templateId: ''`, `inputHash: ''` reports all three
  paths in one pass. Security: five eval-like/HTML payloads accepted verbatim in `kind`, `title`
  and `templateSessionId`. Barrel: the four plan schemas re-exported as the exact module
  bindings and a plan validates through the barrel.

Test-harness note: every helper asserts a non-empty `issue.message` and the exact `issue.path`
(array indices as strings, the F04 convention); unknown-key assertions check the **parent** path
plus the key name in `issue.keys` and `issue.message` (DR-25 B). No test was skipped, focused or
weakened, and no expected vector was hardcoded from output.

## Commands Run
Environment: macOS (Darwin), Node v22.19.0, pnpm 10.18.0, repo root, branch
`phase-02-shared-schemas`.

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 490ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (exit 0) | `> eslint .` then no problems reported |
| `pnpm typecheck` | PASS (exit 0) | `packages/storage typecheck: Done` / `packages/shared typecheck: Done` — `grep -c "typecheck: Done"` = **8** |
| `pnpm test` (`NODE_ENV` unset) | PASS (exit 0) | `Test Files  37 passed (37)` / `Tests  772 passed (772)` |
| `NODE_ENV=development pnpm test` | PASS (exit 0) | `Test Files  37 passed (37)` / `Tests  772 passed (772)` |
| `NODE_ENV=test pnpm test` | PASS (exit 0) | `Test Files  37 passed (37)` / `Tests  772 passed (772)` |
| `NODE_ENV=production pnpm test` | PASS (exit 0) | `Test Files  37 passed (37)` / `Tests  772 passed (772)` |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) | `apps/web build: dist/index.html 0.57 kB │ gzip: 0.34 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `PWA v2.0.0 … precache 7 entries (347.71 KiB)` / `apps/web build: Done` (identical to the F03/F04 baseline) |
| `pnpm exec vitest run --project packages/shared src/domain/template.test.ts src/domain/plan.test.ts` | PASS (exit 0) | `plan.test.ts (47 tests)` / `template.test.ts (35 tests)` / `Test Files  2 passed (2)` / `Tests  82 passed (82)` |
| `pnpm exec vitest run --project packages/shared` | PASS (exit 0) | `Test Files  17 passed (17)` / `Tests  571 passed (571)` (F01-F04 files unchanged: 489 before) |
| purity grep over `domain/template.ts` and `domain/plan.ts` (`Date.now`, `Math.random`, `console.`, `fetch(`, `crypto`, `new Date()`, `process.env`, `node:`, `XMLHttpRequest`, `WebSocket`, `localStorage`, `indexedDB`) | PASS | no matches (`grep` exit 1) |
| AC-F05-3 source scan (`grep -nE "eval\|new Function\|Function\("` on `domain/template.ts` and `domain/plan.ts`) | PASS | no matches in either module (`grep` exit 1) |
| A/B/C literal scan (`grep -rn "'A', 'B', 'C'" packages/shared/src --include=*.ts \| grep -v test`) | PASS | exactly one match: `packages/shared/src/domain/strength.ts:43:export const strengthTemplateSchema = z.enum(['A', 'B', 'C']);` |
| `grep -n "^export " packages/shared/src/domain/{template,plan}.ts` | PASS | 3 + 7 lines = the 6 contracted runtime values (`TEMPLATE_SCHEMA_VERSION`, `templateSchema`, `plannedTargetSchema`, `plannedSessionSchema`, `planWeekSchema`, `planSchema`) + 5 erased types; no helper schema leaks |
| `node --test tests/f01/workspace-contract.test.mjs` (QA guard, read-only) | 54 pass / **1 fail** — expected, QA-owned | See Known Gaps 1 |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (QA guard, read-only) | 14 pass / **1 fail** — expected, QA-owned | See Known Gaps 2 |

## Assumptions
1. **`progression` `peakKm`/`stepKm` bounds are PM defaults.** REQ-F05-1/2 fix `startKm`
   (`number > 0 ≤ 200` **or** `string 1-500`) but give no bounds for `peakKm`/`stepKm`. I used
   `peakKm`: number > 0 ≤ 200 (a zero peak distance is nonsense) and `stepKm`: number **≥ 0**
   ≤ 200 (0 = "hold the value", negatives rejected). `quality.stepKm` stays optional;
   `long.stepKm` is required, as the §4.1 example prints it. Flagged for QA/PM rather than
   decided silently.
2. **`Plan.version` is unbounded above** — REQ-F05-6 says only "integer ≥ 1", so I implemented
   exactly `.int().gte(1)`. A ceiling (e.g. 100000) would need a card line; noted for QA.
3. **Duplicate strength weekdays** are caught by a `.refine` on `weekPattern.strength`, so the
   failure is reported on path `['weekPattern','strength']` with the message
   `strength weekdays must not contain duplicates`. `strength: []` is valid (no strength days).
4. **Union-typed fields** (`startKm`, segment `distanceKm`, `tests[].week`) use `z.union`, so a
   bad value yields one `invalid_union` issue on the field's own path with a non-empty message
   (no per-branch detail). `tests[].week` string shares the 50-character token ceiling; the
   numeric branch is integer 1-104.
5. **The `PlannedSession` cross-field rule is a `.superRefine`** on the strict object, so the
   failure is a `custom` issue on `['strengthTemplate']` (nested: `weeks.0.sessions.0.
   strengthTemplate`) with a message naming the field. `.superRefine` returns the same
   `ZodObject`, so `.shape`, the strict unknown-key check and the barrel pin still hold (all
   asserted).
6. **`PlannedTarget` is exported from `plan.ts`** per the card's Interface Contract. It is a type
   only (erased at runtime), so the barrel's runtime surface gains exactly the six REQ-F05-8
   values (34 → 40); `PlannedTarget` additionally reaches the barrel through `export *` at the
   type level. REQ-F05-8's list of ten names does not name `PlannedTarget`, so this is the one
   place where the barrel list and the interface contract differ, and the contract wins (types
   are invisible to the QA barrel pin).
7. **`template.ts` comments avoid the words `eval`/`Function`** so a literal AC-F05-3 source
   scan over the module stays clean (`"evaluated"`/`"Function("` no longer appear in the file;
   `grep -nE "eval|new Function|Function\("` on `template.ts` returns nothing).
8. **`maxLongRunKm` allows 0** — the card's literal bound is `number 0-200`; a zero cap is
   nonsense in practice but the card is the contract.
9. **Free-text-looking fields are plain bounded strings, not `safeTextSchema`** — `Template`
   `name`/`author`, session `kind`, segment `type`, `pace`, `startKm`, test `label`,
   `PlannedSession` `kind`/`title`/`templateSessionId`. That is the literal card contract (same
   class as F04's `exerciseId`/`name`, backlog `B-02-08`). The UI must render them as text; a
   later card (Phase 4 `parseTemplate`) decides whether an externally supplied template string
   must go through `safeTextSchema`.
10. **No source scan from the colocated tests.** `tests/f01/workspace-contract.test.mjs` forbids
    `node:` imports in every file under `packages/shared/src` (tests included), so the
    purity/no-eval/single-enum checks are QA source scans (grep evidence above); the colocated
    tests pin the runtime shape and the "strings stay data" behaviour instead.
11. **`Template` optional fields stay absent, not `undefined`** — a template without `author`
    or `tests` parses with those keys missing (asserted with `'author' in data === false`), and
    `tests: []` is a distinct accepted value.

## Known Gaps
1. **`tests/f01/workspace-contract.test.mjs` needs the F05 file-set extension (expected,
   QA-owned).** 54 pass / 1 fail on "src contains only .ts files in the Phase 02 plan layout
   (F01 + F02 + F03 + F04 set, extended per feature)": the pinned 29-file list now sees
   `domain/{template,plan}{,.test}.ts`. This is the point-in-time guard the F05 card's
   "QA-owned only" line (DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A) tells QA to extend to
   **33** files (still exact, recursive, floor follows). The developer did not edit `tests/**`
   (DR-10 rule 1 / DR-14 item 5).
2. **`tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` needs the F05 barrel
   extension (expected, QA-owned).** 14 pass / 1 fail on "exports exactly the contracted runtime
   surface (plus ULID_LENGTH), nothing extra"; the measured diff is **exactly** the six
   contracted REQ-F05-8 runtime symbols (`TEMPLATE_SCHEMA_VERSION`, `planSchema`,
   `planWeekSchema`, `plannedSessionSchema`, `plannedTargetSchema`, `templateSchema`) — 34 → 40
   with **no** unexpected export (every helper schema stays module-private). Same DR-14 / DR-24
   / DR-25 / DR-26 pattern as F02-F04.
3. **`tests/f04/dependency-contract.test.mjs` (`B-02-06`) was not run or edited** — QA-owned,
   authorized separately by DR-26 B, and unrelated to F05 code (no manifest or lockfile change
   in this feature).
4. **Phase 01 regression suites (`tests/f02`…`tests/f07`) were not run here** — the phase-end
   regression in `WORKFLOW.md` §3 covers them (same scope as the F02-F04 dev reports).
5. **Grammar, semantic and size validation are intentionally absent** (REQ-F05-3): pace tokens,
   `distanceKm` tokens, expression strings, fraction sums, `phase` cross-references and the
   256 KB file limit are Phase 4 `parseTemplate` work. `templateSchema` acceptance must not be
   read as "this template is safe to generate from".
6. **`Plan.version` has no upper bound** (Assumption 2) and **`peakKm`/`stepKm` bounds are PM
   defaults** (Assumption 1) — both flagged for QA/PM.
7. **`PlannedTarget` in the barrel** (Assumption 6) — type-only, invisible to the runtime pin;
   flagged in case PM wants the barrel list restated as eleven names.

## Safety-Critical Code To Review
- **Structural-only template validation is deliberate and must not be over-read.** `templateSchema`
  checks shape and sanity bounds only; the pace grammar (`easy_slow`, `threshold+5s`, …), the
  `distanceKm` tokens (`fill`, `progress`, `progress-<N>`), the hand-written expression parser
  (`max`, `min`, `round`), fraction sums, `phase` cross-references and the 256 KB file limit
  belong to Phase 4's `parseTemplate`. Any code path that treats a parsed `Template` as
  executable or trustworthy beyond its shape would be a defect.
- **No execution path.** `domain/template.ts` and `domain/plan.ts` contain no `eval`, no
  `new Function`, no `Function(`, no dynamic import, no clock, no randomness, no `console.`, no
  I/O or network (grep evidence above). Every template/plan string is returned verbatim as plain
  data: five eval-like/HTML payloads are asserted to round-trip byte-identically in six template
  string positions and three planned-session positions, and the schema never interprets them.
- **Cross-field integrity of the strength link.** `strengthTemplate` must be `'A'|'B'|'C'`
  exactly when `slot === 'strength'` and `null` otherwise; both directions fail on the
  `strengthTemplate` path (also nested at `weeks.0.sessions.0.strengthTemplate`). A plan can
  therefore never carry an orphan strength template or a strength session with no template.
- **Single source for the strength template set.** `strengthTemplateSchema` (`'A'|'B'|'C'`)
  exists once, in `domain/strength.ts` — verified by grep over the package (one match). F05
  imports it; no second literal was introduced.
- **Bounds and array ceilings on untrusted input (adversarial class).** 82 colocated tests cover
  ~90 reject vectors: negatives, `NaN`, `±Infinity`, fractions where the contract says integer,
  wrong types, `null` where required, over-length strings (200/201, 50/51, 100/101, 500/501),
  `0`/`15` `runsPerWeek`, `0`/`13` `recoveryWeekEvery`, `0`/`17` `taperWeeks`, out-of-range
  fractions, plus every array ceiling: phases 20/21, sessions 500/501, segments 50/51, tests
  20/21, targets 10/11, sessions per week 14/15, weeks 104/105, strength days ≤ 7 with a
  duplicate check.
- **Strict objects everywhere.** Unknown keys are rejected on the template root, `target`,
  `weeks`, `constraints`, `weekPattern`, a phase, both progressions, a session, a segment and a
  test (11 levels), and on the plan root, a week, a session and a target — each asserted on the
  **parent** path with the key named in `issue.keys` and `issue.message` (DR-25 B). No
  `.passthrough()`, no `.default()`, no coercion, no `any`, no ts suppression.
- **Envelope reuse, not re-declaration.** `planSchema` spreads the F01 `recordBaseShape` and the
  five envelope schemas are asserted to be the *same* objects (`toBe`), so the ULID /
  `schemaVersion: 1` / UTC-instant / required-`deletedAt` rules cannot drift. `PlannedSession.id`
  is a ULID by contract (referenced by activities, reviews, adjustments and calendar events), so
  a non-canonical id is rejected.
- **Duplicate-strength-day rule.** A `weekPattern.strength` list with a repeated weekday is
  rejected, so the Phase 4 generator can never be handed a template that would place two
  strength sessions on one day.
- **Pure modules / privacy boundary.** Only `zod` plus relative F01/F02/F04 modules are
  imported; no health data, no network, no storage, no logging. `Template` is a document with no
  timestamps; `Plan` stores no session status and no planner warnings (REQ-F05-6), asserted.
- **QA flag:** both modules are external-input data contracts (an uploaded template file and a
  generated plan live behind them) — please add property/adversarial coverage on the unknown-key
  surface at all 11 nesting levels, on the cross-field strength rule in both directions, and on
  the parity between the card's bounds table and the implemented bounds (Assumptions 1-2, 8).
