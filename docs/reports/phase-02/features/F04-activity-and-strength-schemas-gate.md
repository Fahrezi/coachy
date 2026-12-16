# F04 Gate

- Result: **ACCEPT**
- Rework loop: **0** (of max 3) — no blocker, no major; the card was never amended
- Evidence checked: dev report (`features/F04-activity-and-strength-schemas-dev-report.md`),
  QA test report (`features/F04-activity-and-strength-schemas-test-report.md`, verdict **PASS
  WITH NOTES**, 0 blocker, 0 major, 1 minor `D-01-F04-1`), the QA command tables (working tree
  of branch `phase-02-shared-schemas` at `95731a9` + uncommitted F04; 17 mutation negative
  controls in a throwaway copy outside the repo), and PM read-only spot-checks in the repo:
  `packages/shared/src/domain/{activity,strength}.ts`, `packages/shared/src/index.ts`
  (13 relative re-exports, `./domain/activity` + `./domain/strength` added alphabetically),
  `tests/f01/workspace-contract.test.mjs` (recursive exact **29**-file `packages/shared/src`
  pin, `domain/{activity,strength}{,.test}.ts` listed, floor 25 → 29) and
  `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (the `F04_EXPORTS` block; the
  assertion is still `toEqual([...CONTRACTED_EXPORTS, ...F02_EXPORTS, ...F03_EXPORTS,
  ...F04_EXPORTS, 'ULID_LENGTH'].sort())` = **34** symbols)
- Open defects: **none in F04** — 0 blocker, 0 major, 1 minor `D-01-F04-1` (a pre-existing
  Phase-01 carryover guard, red since **F01**, outside F04's QA-owned scope) → **`B-02-06`**
  with a QA-only adaptation authorized in writing (DR-26 B). Follow-ups: **`B-02-07`** (F04
  uncommitted at gate time → orchestrator commit + QA fresh-clone re-check), **`B-02-08`**
  (`exerciseId`/`name` are plain bounded strings — decide in a later card)
- Next: **F05 — `Template`, `Plan` (+ `PlanWeek`), `PlannedSession`**
  (`docs/reports/phase-02/features/F05-template-plan-session-schemas.md`)

## Gate Basis

Per `docs/workflow/WORKFLOW.md` §2d, a QA verdict of `PASS WITH NOTES` with no blocker/major
is accepted. QA reports **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor**, and every one
of `AC-F04-1` … `AC-F04-10` is evidenced by an automated test or a reproduced command. Dev and
QA numbers agree on every figure (`pnpm test` **35 files / 690 tests** ×4 `NODE_ENV`,
`packages/shared` **15 files / 489 tests**, `pnpm typecheck` **8** `Done`, `pnpm build`
identical to the pinned baseline, `tests/f01` **75/75**, QA F04 suites **339** Vitest
(150 + 168 + 14 + 7) + **20** `node --test` source-scan guards, `tests/phase-02` total
**1258** Vitest across 19 files + **84** `node --test`). No acceptance criterion, threshold,
tolerance, guardrail or test was weakened: the only test changes are two QA-owned
DR-10/DR-14/DR-24/DR-25 guard extensions that each made the pin **stricter**, and the
developer edited no file outside the card's Allowed Files (it stopped and reported the two red
point-in-time pins instead of touching `tests/**` — DR-10 rule 1 / DR-14 item 5, dev Known
Gaps 1-2).

| Criterion | Result | Evidence (QA report) |
|---|---|---|
| AC-F04-1 minimal manual activity + imported activity with 3 laps parse | PASS | manual activity parses and `result.data` deep-equals its input; `elapsedTimeS` absent stays absent; `source: 'fit'` with 3 laps and every metric round-trips; all five `source` values accepted; 21-key shape pinned; envelope identity (`activitySchema.shape.<k> === recordBaseShape.<k>`); tombstoned activity and linked `plannedSessionId` accepted; `elapsedTimeS` 0 / 604800 accepted |
| AC-F04-2 `Activity` rejection table | PASS | every vector rejected on its own path (`source`, `startTime`, `localDate`, `distanceM`, `movingTimeS`, `elapsedTimeS`, `avgHr`, `maxHr`, `cadence`, `elevationGainM`, `rpe`, `fileSha256`, `plannedSessionId`, `painFlag`, `id`, `schemaVersion`, `createdAt`, `updatedAt`, `deletedAt`, `laps`, `laps.0`) — incl. `source:'garmin'`, `+07:00` `startTime`, timestamp `localDate`, `distanceM:0`, `movingTimeS:-1`, `rpe:0/11`, `cadence:301`, `elevationGainM:-1`, `fileSha256:'abc'`, `plannedSessionId:'not-a-ulid'`, unknown key (`unrecognized_keys` on `''`, key in `issue.keys` and in the message — DR-25 B), missing `deletedAt`, own `__proto__` |
| AC-F04-3 `Activity.note` untrusted text | PASS | `\u0000 \u0001 \u0007 \u000b \u000c \u001f \u007f \u009b` stripped, `\n`/`\t` keep; 200 chars accepted, 201 rejected on path `note` (length checked **before** the transform, never truncated — mutant M17 killed); `<script>`, `<img onerror>`, `<b>&amp;</b>`, `"><svg/onload>` returned verbatim as strings; `null` accepted, `undefined`/number/boolean/array/object rejected |
| AC-F04-4 `ActivityLap` bounds + extra key + `avgHr:null` + 201 ok / 501 fail | PASS | `index` 0/501/-1/1.5/NaN/`'1'`/null rejected, 1 and 500 accepted; `distanceM` 0/-1/200000.01/NaN rejected, 0.5 and 200000 accepted; `durationS` -1/604800.01 rejected, 0 and 604800 accepted; `avgHr` 300/24/150.5/undefined rejected, `null`/25/250 accepted; extra lap key → `unrecognized_keys` on the parent; nested failures on `laps.0.index`, `laps.1.distanceM`; 200/201/500 laps accepted, **501 rejected on path `laps`** |
| AC-F04-5 `strengthTemplateSchema` A/B/C only; session rejections | PASS | `options` sorted === `['A','B','C']`; `'D','a','b','c','AB','',' A','A ',1,null,undefined,{},['A'],true` rejected; five skip reasons pinned and `'PAIN','no equipment','illness'` rejected; session 10-key shape; `shape.template === strengthTemplateSchema`; 30 exercises accepted, **31 rejected on path `exercises`**; `template:'D'` → `template`; non-ULID `plannedSessionId` → its own path; unknown keys at root / `exercises.0` / `exercises.0.sets.0` on the parent path; own `__proto__` rejected |
| AC-F04-6 skip cross-field rule | PASS | `skipped:true` + `skipReason:null` and `skipped:false` + any reason both report a `custom` issue whose path ends in `skipReason` (`skipReason`, `exercises.0.skipReason`); all five reasons accepted with `skipped:true`; `'illness'` rejected; missing fields rejected; 20 sets accepted, **21 rejected on path `sets`** |
| AC-F04-7 §5 `StrengthSet` shape | PASS (see ruling) | 6-key shape, no envelope; `setNo` 1/20 accepted, 0/21/-1/1.5/NaN/`'1'`/null rejected; `plannedReps` `null`/0/100 accepted, -1/8.5/101 rejected; `plannedWeightKg` `null`/0/42.5/500 accepted, -1/500.01/NaN/undefined rejected; `reps` 0/100 accepted, **8.5**/-1/101/NaN/Infinity/`'8'`/null/undefined rejected; `weightKg` 0/42.5/500 accepted, -1/-0.5/500.01/NaN/Infinity/`'40'`/null rejected; `done:false` accepted; extra keys `rpe/tempo/extra` → `unrecognized_keys` on `''` |
| AC-F04-8 `StrengthSession.note` optional, `safeTextSchema(200)` | PASS | absent stays absent; `note:null` rejected (optional, not nullable); `''` and 200 accepted, 201 rejected on path `note`; 200 + `\u0000` rejected; control chars stripped, `\n`/`\t` keep; HTML verbatim; wrong types rejected |
| AC-F04-9 single A/B/C literal; barrel re-exports all eleven names | PASS | scan: `modulesMatching(/\[\s*'A'\s*,\s*'B'\s*,\s*'C'\s*\]/)` === `['domain/strength.ts']`; `'no_equipment'` only in `strength.ts`; `activityLapSchema`/`ActivityLap` only in `activity.ts`; barrel: 7 runtime symbols re-exported **by identity**, the four types pinned at compile time, `Object.keys(activity)`/`Object.keys(strength)` exact (no module-private leak — `activitySourceSchema` stays private) |
| AC-F04-10 readable errors; root commands | PASS | every rejection asserts exact `issue.path` + non-empty `issue.message`; multi-field payloads report **all** failing paths; non-object inputs (`null`, `undefined`, `42`, `'text'`, `true`, `[]`) fail without throwing on all seven schemas; `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`), `pnpm test` **35 files / 690 tests** ×4 `NODE_ENV`, `pnpm format:check` 0, `pnpm build` 0 = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7 entries / 347.71 KiB) |

PM spot-checks in the repo (read-only): `packages/shared/src/index.ts` is 13 pure relative
re-exports; both new modules are `z.strictObject` at every level, spread `recordBaseShape`
where a record is required, import only `zod` + relative F01 modules, and carry no clock,
randomness, `console.`, I/O or network; `strengthTemplateSchema = z.enum(['A', 'B', 'C'])`
exists exactly once.

QA's **17 mutation negative controls** (throwaway copy outside the repo, repo untouched) all
killed, no survivor: `distanceM` `.gt(0)` → `.gte(0)` (2 failed); uppercase-hex `fileSha256`
(1); `MAX_LAPS` 500 → 501 (3); lap `index` floor (3); `z.enum` A/B/C → A/B/C/D (5 + 2 scan);
cross-field issue path → `[]` (8); `weightKg` `.int()` (1); `MAX_EXERCISES` 30 → 31 (2);
`Activity.note` without stripping (10); `StrengthSession.note` without stripping (5); barrel
drops `./domain/strength` (10 + 1 scan); `plannedWeightKg` loses `.nullable()` (3); `rpe`
loses `.int()` (2); duplicate A/B/C enum in `activity.ts` (1 scan); `strictObject` →
`object` in `activity.ts` (3 + 1 scan); `MAX_SETS` 20 → 21 (2); `safeTextSchema` length check
after stripping (4). Baseline restored → 545/545, scan 20/20.

## QA Guard Adaptations Confirmed in Writing (DR-10 / DR-14 items 2-3 / DR-24 A / DR-25 — scoping-only)

Both edits are QA-owned, inside the terms PM fixed in DR-14 item 3, DR-24 A and DR-25 ("adding
files under `packages/shared/src` or barrel exports invalidates those two pins — QA extends
them again with the same 'exact set, made stricter' pattern"), and both are named in the F04
card's "QA-owned only" line. PM read both files and confirms them as **scoping-only, no
weakening** — recorded as **DR-26 A**:

1. `tests/f01/workspace-contract.test.mjs` — the recursive, **exact** `packages/shared/src`
   pin is now **29** files (`domain/{activity,strength}{,.test}.ts` added); the "no
   cross-package / node builtin import" floor follows the set (25 → 29). Any extra, renamed or
   missing file still fails.
2. `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — an `F04_EXPORTS` block with
   the seven REQ-F04-9 runtime symbols joins the exact runtime-surface comparison, which stays
   an exact `toEqual` set = **34** symbols (was 27). Any extra export (e.g. the module-private
   `activitySourceSchema`) still fails — proven by mutant M11.

Net: `tests/f01` **75/75** (×3, unchanged count) and the full `tests/phase-02` Vitest suite
**1258/1258** ×3 (was 918 pass / 1 fail + 54/55 before QA completed the two extensions — dev
Known Gaps 1-2). No assertion was deleted, skipped, focused or loosened, and QA measured both
pins **red** against the pre-adaptation file versions before editing them. **No rework loop.**

## Ruling on the dev/QA `weightKg` tension (AC-F04-7 vs REQ-F04-2)

**Ruling: fractional `weightKg` / `plannedWeightKg` are correct. No defect, no code change.**

PM confirms QA's ruling. Spec precedence (`AGENTS.md`): Roadmap > **Review spec** > Build Plan
V2 > Addendum > Playbook. `COACH_APP_REVIEW_SPEC.md` §5 prints
`StrengthSet = { setNo: number; plannedReps: number|null; plannedWeightKg: number|null; reps:
number; weightKg: number; done: boolean }` — every field `number`, no integer annotation,
while the same spec writes integer annotations explicitly where it means them (`repsInReserve?:
0|1|2|3|4`, `rpe: 1..10`). The card's own field contract (REQ-F04-2) says "`reps` **integer**
0-100, `weightKg` **number** 0-500", and AC-F04-7's single parenthesised example is a `reps`
vector. Reading AC-F04-7 as "`reps`/`plannedReps` reject non-integers; `weightKg`/
`plannedWeightKg` reject negatives and out-of-range values" is the reading the requirements
section requires. Practical support: 2.5 / 7.5 / 1.25 kg plates are real; rejecting them would
force users to misreport load. QA pinned the requirement-accurate behaviour (`reps: 8.5`
rejected on path `reps`; `weightKg` accepts `2.5`/`7.5`/`42.5`/`500`, rejects `-1`, `-0.5`,
`500.01`, `NaN`, `±Infinity`, `'40'`, `null`), and mutant **M7** (`weightKg` → `.int()`) is
killed, so the suite pins the requirement, not a lucky pass. Integer kilograms would be a new
card + a new decision record overriding Review §5 — not this gate.

## PM Rulings on the QA Notes (no code change, no rework)

1. **`exerciseId` / `name` are plain bounded strings** (dev Assumption 2) — **accept as-is;
   backlog `B-02-08`.** Literal REQ-F04-3 (`string 1-100` / `string 1-200`); the card names
   `safeTextSchema(200)` only for the session `note`. Because `name` can originate from an
   external template file, the card that first consumes it must decide: the **F09** review
   schema card (`StrengthExerciseReview`) and the Phase 4 `parseTemplate` card. No Phase 2 F04
   action, and the UI must render it as text regardless (AGENTS.md untrusted-free-text rule).
2. **`Activity.note` required-and-nullable vs `StrengthSession.note` optional-and-not-nullable**
   — **accept as-is, no backlog.** Exactly REQ-F04-6 ("`note` (`safeTextSchema(200)` or
   `null`)") and REQ-F04-4 ("optional `note`"); both forms are pinned by tests, so a later
   change cannot drift silently.
3. **`rpe`/`avgHr`/`maxHr` integer vs `cadence`/`elevationGainM` number** — **accept as-is, no
   backlog.** Literal REQ-F04-6 (only those three are declared integer).
4. **`laps`/`sets`/`exercises` lower bounds are 0** (dev Assumption 7) — **accept as-is, no
   backlog.** The card pins only the ceilings (500 / 20 / 30) and "may be empty"; a skipped
   exercise legitimately carries `sets: []`.
5. **Module-private helper schemas (`activitySourceSchema`, the shared HR schema)** (dev
   Assumptions 5-6) — **accept as-is, no backlog.** The card contracts no such export and the
   barrel pin is an exact set; keeping them private is the stricter choice.
6. **`node --test tests/f01/` (bare directory) fails on Node v22.19.0** — **accept as-is, no
   backlog.** A Node CLI behaviour, not a suite failure; the guarded form is the explicit file
   glob (`tests/f01/*.test.mjs`). Reproduction commands in later QA reports should use the
   glob form.

## `D-01-F04-1` Triage — minor, pre-existing, out of F04 scope

`tests/f04/dependency-contract.test.mjs` (Phase 01 **F04** — the web health-client suite; a
different feature from Phase 02 F04) fails one assertion, 3/3 runs:
`it('lockfile importers stay per-importer and inside the allowlist')` requires every
`packages/*` importer block to be exactly `${importer}: {}` (`tests/f04/dependency-contract.
test.mjs:163-171`), while `pnpm-lock.yaml:103-107` carries
`packages/shared: dependencies: zod ^4.6.7 (version 4.6.7)`. PM verified the file directly: the
guard is stale against **DR-14** (zod allowed in `packages/shared` only), which landed in
Phase 02 **F01** — the failure therefore predates F04, is not caused by F04
(`git status --short pnpm-lock.yaml packages/shared/package.json tests/f04/` empty in QA's
check), and touches no F04 requirement or acceptance criterion. The file was **not** in F04's
QA-owned list, so QA correctly did not edit it (DR-10 rule 1).

**Decision: accept F04; authorize a QA-only, scoping-only adaptation of that one assertion to
DR-14 in the next QA pass** (F05 QA) — recorded as **DR-26 B**, backlog **`B-02-06`**. Terms:

- Keep the per-importer structure, the `blocks.size > 0` parse guard and the `apps/web` /
  `apps/api` branches byte-identical; keep the `FORBIDDEN` list and every other test in the
  file untouched.
- Only the `packages/*` branch becomes per-package: **`packages/shared`** must declare
  **exactly `zod`** and nothing else (DR-14: same range as `apps/web`, one resolved copy —
  observed at gate: `specifier: ^4.6.7`, `version: 4.6.7`); the other five importers
  (`packages/agent`, `packages/coach-engine`, `packages/fitness`, `packages/planner`,
  `packages/storage`) stay exactly `{}`; a newly added `packages/*` importer is required empty
  by default.
- Nothing is deleted, skipped, focused or lowered — the guard is **narrower** (one named
  package permitted one named dependency) and stays a membership check, not exact equality.
- QA may additionally assert that `packages/shared` resolves the **same** zod version as
  `apps/web` (DR-14 "one resolved copy") — stricter is always allowed.
- No developer action, no manifest/lockfile/config change, no rework loop.
- The F05 card's QA-owned line now names this file (PM doc, no scope change —
  `D-01-F06-1` class prevention).
- **Closure condition:** `node --test tests/f04/*.test.mjs` → **120/120** (7/7 in
  `dependency-contract.test.mjs`) in the next QA report, PM diff review confirming the
  scoping-only change. **Must close before the Phase 02 gate** — a Phase 01 QA suite cannot be
  red at the phase gate.

## Records

- **`B-02-06` — OPEN (new):** `D-01-F04-1` — the stale Phase-01 `tests/f04` dependency guard
  (`packages/shared` importer must be empty vs DR-14). QA-only adaptation authorized (DR-26 B)
  for the next QA pass (F05 QA); no assertion lowered. Must close before the Phase 02 gate.
- **`B-02-07` — OPEN (new):** F04 is **uncommitted at gate time** (QA environment: branch
  `phase-02-shared-schemas` at `95731a9` + uncommitted F04 working tree), so all F04 evidence
  is working-tree evidence (same class as `B-02-02`/`B-02-03`/`B-02-04`). **Commit is
  AUTHORIZED** (`phase-02: activity and strength session schemas [F04]`, explicit paths only —
  never `git add -A`, so `apps/web/.vite/` and `.openidea/` cannot be swept in). Then QA
  re-runs from a fresh `git clone` at that commit — expect `pnpm install --frozen-lockfile` 0,
  `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`), `pnpm test` **35 files / 690 tests** with
  `NODE_ENV` unset, `development`, `test`, `production`, `pnpm format:check` 0, `pnpm build` 0
  (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7 entries /
  347.71 KiB), `tests/f01` **75/75**, `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04`
  120/120 (after `B-02-06`), `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` 56/56 (510),
  QA Phase 02 suites **1258** Vitest (f01 206 + f02 312 + f03 401 + f04 339) + **84**
  `node --test`. **Must close before the Phase 02 gate**; one commit/clone may cover
  `B-02-02`…`B-02-04` too if F01–F04 are committed together, as long as it uses explicit
  paths only and every number is verified.
- **`B-02-08` — OPEN (new, non-blocking):** `StrengthExercise.exerciseId` / `name` are plain
  bounded strings with no control-character stripping (literal REQ-F04-3). The **F09** review
  schema card and the Phase 4 `parseTemplate` card decide whether a name that originates in an
  external template file must go through `safeTextSchema`.
- **`B-02-02` / `B-02-03` / `B-02-04`** — unchanged, still required before the Phase 02 gate
  unless the orchestrator has already committed F01/F02/F03.
- **`B-02-05`** — unchanged (non-blocking; `UserSettings` tightening deferred).
- **`B-01-01` / `B-02-01`** — closed at the F01 gate, not reopened. Standing gate checks passed
  again here: **8** `Done` lines; four-environment `pnpm test`.
- **DR-26** (new, in `docs/reports/decisions.md`) — A: the two F04 QA guard extensions
  confirmed in writing (29-file `src` pin, 34-symbol barrel pin); B: the QA-only DR-14
  adaptation permission for `tests/f04/dependency-contract.test.mjs` (terms + closure above);
  C: the `weightKg` ruling and the six QA-note rulings recorded on this gate.
- **Card amendment (PM-owned, no scope change):** the F05 card's "QA-owned only" line did not
  name the guards F05 will invalidate or the `B-02-06` file. Named now with the expected
  numbers: `packages/shared/src` pin **29 → 33** files (`domain/{template,plan}{,.test}.ts`)
  and the barrel **34 → 40** symbols (6 runtime symbols of REQ-F05-8:
  `TEMPLATE_SCHEMA_VERSION`, `templateSchema`, `plannedTargetSchema`, `plannedSessionSchema`,
  `planWeekSchema`, `planSchema`; the four types are erased), plus
  `tests/f04/dependency-contract.test.mjs` for `B-02-06`.

## Regression State After This Gate

- `tests/f01` **75/75** (×3), `tests/phase-02` Vitest **1258/1258** across 19 files (×3
  identical: f01 206 + f02 312 + f03 401 + f04 339), `tests/phase-02` `node --test` guards
  **84/84** (f01-source-scan 10, f01-vite-ignore-config 14, f01-workspace-manifest 9,
  f02-source-scan 8, f02-timezone-sweep 3, f03-source-scan 20, f04-source-scan 20).
- Root: `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`),
  `pnpm test` **35 files / 690 tests** in all four `NODE_ENV` environments (was 33/607 at the
  F03 gate; +2 colocated files, +83 tests), `packages/shared` **15 files / 489 tests**,
  `pnpm format:check` 0, `pnpm build` 0 matching the pinned baseline.
- Phase 01 suites: `tests/f02` 38/38, `tests/f03` 76/76, `tests/f05` 89/89, `tests/f06`
  56/56, `tests/f07` 56/56 — **`tests/f04` 119/120** (the one red is `D-01-F04-1` / `B-02-06`,
  pre-existing since F01; the full phase regression per `WORKFLOW.md` §3 runs at the phase
  gate, and `B-02-06` must be closed before then). No file outside
  `packages/shared/src/**`, `tests/f01/workspace-contract.test.mjs`, `tests/phase-02/**` and
  the reports was touched by F04.
- `apps/api`, `apps/web`, root `package.json`, root `vitest.config.ts`, `pnpm-lock.yaml`,
  `scripts/**`, `db/**` untouched — no network, no UI, no storage, no dependency, no secret in
  this feature. Purity holds under the QA source scan; `units/barrel.test.ts` was **not**
  edited (card barrel note honoured — F04's barrel assertions live in the QA suite).

No escalation: no behavior-changing spec contradiction arose in F04. The owner-awareness items
in `plan.md` §"Owner Decisions Needed" (DR-18 defaults, DR-20, DR-22) are unchanged and
non-blocking.
