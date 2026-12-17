# Phase 02 Regression Report — Shared schemas, units, storage contracts + review enums/schemas

## Scope

Full Phase 2 regression at committed HEAD `1984cef` (`phase-02: clone-safe F01 vite-ignore
guard [gate]`) on branch `phase-02-shared-schemas`:

- Clean-clone verification of every Phase 2 acceptance criterion in
  `COACH_APP_BUILD_PLAN_V2.md` "Phase 1: Shared schemas, units, and storage contracts" and
  `COACH_APP_REVIEW_SPEC.md` "Phase 7A: Review schemas, enums, and storage", as split by
  **DR-03** and constrained by **DR-14 … DR-35**.
- Root toolchain matrix (install, lint, typecheck, four-environment `pnpm test`,
  `format:check`, `build`, `test:e2e`, Worker `wrangler deploy --dry-run`).
- Both durable regression layers: Phase 01 QA suites `tests/f01` … `tests/f07` (512 expected)
  and the Phase 02 QA layers — `node --test tests/phase-02/f*/*.test.mjs` (264 expected, zero
  `not ok` per DR-33 C) and the isolated Phase 02 Vitest runner (47 files / 2371 expected,
  isolated per DR-35 C / `B-02-22`).
- Three-run determinism for the Phase 02 Vitest runner and for the Phase 02 `node --test`
  guards.
- Independent QA probes written from the spec (not from the implementation) against the
  committed modules: 213 assertions under four host timezones.
- Clone hygiene, commit scope, dependency allowlist, purity, security and secret checks.
- Fresh-clone closure of the outstanding commit/fix backlog items `B-02-02`, `B-02-03`,
  `B-02-04`, `B-02-07`, `B-02-09`, `B-02-11`, `B-02-13`, `B-02-15`, `B-02-16`, `B-02-19`,
  `B-02-20`, `B-02-21`.

Out of scope by decision, not by omission: the Review 7A Dexie tables
(`runReviews`/`strengthReviews`/`followUps`/`weeklyReviews`/`drafts`), storage round-trip and
migrations belong to **Phase 5** (**DR-03**); template grammar/semantics belong to the Phase 4
`parseTemplate` card (REQ-F05-3).

## Environment

- clean clone: **yes** — `git clone --no-hardlinks <repo> <scratchpad>/regression-clone`
  (outside the repository; no worktree, no shared objects)
- branch/commit: `phase-02-shared-schemas` / `1984cef072eeff01b86b13ccc9ec934a04e5bee1`
  (HEAD; subject `phase-02: clone-safe F01 vite-ignore guard [gate]`)
- clone `git status --porcelain`: **0 lines before** every command and **0 lines after** all
  commands (re-checked after install, after `pnpm build`, and after the full matrix)
- Node `v22.19.0`; pnpm `10.18.0`; OS `Darwin 25.6.0 arm64` (macOS 26.6.2); date
  `2026-12-17T06:05:54Z`
- No network-dependent test; the only registry access is `pnpm install --frozen-lockfile`.
  No deploy/secret command was run; the only wrangler command was `deploy --dry-run`.
- The working repository carries unrelated local noise (`.openidea/` untracked,
  `.commandcode/taste/taste.md` modified). **Neither is committed**: `git ls-files` matches
  nothing under `.openidea/` or any `.vite/`, and `git log --name-only e1eae9e^..1984cef`
  contains no `.vite/`, `.openidea/` or `taste.md` path in any of the 12 Phase 02 commits. The
  clone contains no `.openidea/`, no `apps/web/.vite/` and no taste modification, so the clone
  is the honest baseline for this regression.

## Commands Run

| Command | Result | Evidence excerpt |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Packages: +588` … `Done in 4.3s using pnpm v10.18.0`; re-run: `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 518ms`. Only expected pnpm notice: `Ignored build scripts: esbuild, workerd.` (`B-01-03`); `pnpm-lock.yaml` unchanged by install (`git status` 0 lines). |
| `pnpm lint` | PASS (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | PASS (exit 0) | `Scope: 8 of 9 workspace projects`; **8** `… typecheck: Done` lines: `apps/api`, `apps/web`, `packages/{agent,coach-engine,fitness,planner,shared,storage}` (standing DR-20/`B-01-01` gate check) |
| `env -u NODE_ENV pnpm test` | PASS (exit 0) | `Test Files 49 passed (49)` / `Tests 1140 passed (1140)` |
| `NODE_ENV=development pnpm test` | PASS (exit 0) | `Test Files 49 passed (49)` / `Tests 1140 passed (1140)` |
| `NODE_ENV=test pnpm test` | PASS (exit 0) | `Test Files 49 passed (49)` / `Tests 1140 passed (1140)` |
| `NODE_ENV=production pnpm test` | PASS (exit 0) | `Test Files 49 passed (49)` / `Tests 1140 passed (1140)` |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) | `dist/registerSW.js 0.13 kB`, `dist/manifest.webmanifest 0.43 kB`, `dist/index.html 0.57 kB │ gzip 0.34 kB`, `dist/assets/index-By-q5NCC.css 7.22 kB │ gzip 2.29 kB`, `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip 108.18 kB`, `✓ built in 1.04s`; `PWA v2.0.0` / `precache 7 entries (347.71 KiB)` / `dist/sw.js`, `dist/workbox-abeb32eb.js` — the pinned baseline exactly |
| `pnpm test:e2e` | PASS (exit 0) | One stdout line: `test:e2e placeholder: the end-to-end suite is not implemented in Phase 1. Real browser e2e coverage (Playwright) arrives in Phase 9 (onboarding and dashboard UI). No tests were run and no results are reported.` |
| `pnpm --filter @coach/api exec wrangler deploy --dry-run` | PASS (exit 0) | `⛅️ wrangler 4.173.1` / `Total Upload: 63.35 KiB / gzip: 16.08 KiB` / `env.DB (coach-app-db)  D1 Database` / `--dry-run: exiting now.` |
| `node --test tests/f01/*.test.mjs` | PASS (exit 0) | `# tests 76 # pass 76 # fail 0`; `not ok` lines: **0** |
| `node --test tests/f02/*.test.mjs` | PASS (exit 0) | `# tests 38 # pass 38 # fail 0`; `not ok`: **0** |
| `node --test tests/f03/*.test.mjs` | PASS (exit 0) | `# tests 76 # pass 76 # fail 0`; `not ok`: **0** |
| `node --test tests/f04/*.test.mjs` | PASS (exit 0) | `# tests 121 # pass 121 # fail 0`; `not ok`: **0** |
| `node --test tests/f05/*.test.mjs` | PASS (exit 0) | `# tests 89 # pass 89 # fail 0`; `not ok`: **0** |
| `node --test tests/f06/*.test.mjs` | PASS (exit 0) | `# tests 56 # pass 56 # fail 0`; `not ok`: **0** |
| `node --test tests/f07/*.test.mjs` | PASS (exit 0) | `# tests 56 # pass 56 # fail 0`; `not ok`: **0** |
| `node --test tests/phase-02/f*/*.test.mjs` ×3 | PASS (exit 0) | every run: `# tests 264 # pass 264 # fail 0 # skipped 0 # todo 0`; `not ok` lines: **0** (×3 identical) |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` ×3 (isolated) | PASS (exit 0) | every run: `Test Files 47 passed (47)` / `Tests 2371 passed (2371)`; `Duration 8.24s` |
| `NODE_ENV=production pnpm vitest run --config tests/phase-02/vitest.config.ts` | PASS (exit 0) | `Test Files 47 passed (47)` / `Tests 2371 passed (2371)` |
| `pnpm exec vitest run packages/storage/src` | PASS (exit 0) | `Test Files 4 passed (4)` / `Tests 51 passed (51)` |
| `pnpm exec vitest run packages/shared/src` | PASS (exit 0) | `Test Files 26 passed (26)` / `Tests 889 passed (889)` |
| F02 timezone matrix: `TZ=<UTC｜America/Adak｜Pacific/Kiritimati｜Asia/Jakarta> node --test tests/f02/*.test.mjs` and the same TZ set on `vitest … f02-units-and-date-helpers` | PASS (exit 0) | `# tests 38 # pass 38 # fail 0` ×4 and `Tests 312 passed (312)` ×4 — no host-`TZ` leakage |
| Independent QA probe (`probe.mjs`, scratchpad, spec-derived) ×4 `TZ` | PASS | `PROBE SUMMARY: pass=213 fail=0` under `UTC`, `Pacific/Kiritimati`, `America/Adak`, `Asia/Jakarta` |

## Per-Suite Totals

### Phase 01 durable regression (fresh clone)

| Suite | Expected | Actual | Pass | Fail | Skipped | `not ok` lines | Exit |
|---|---|---|---|---|---|---|---|
| `tests/f01` | 76 | 76 | 76 | 0 | 0 | 0 | 0 |
| `tests/f02` | 38 | 38 | 38 | 0 | 0 | 0 | 0 |
| `tests/f03` | 76 | 76 | 76 | 0 | 0 | 0 | 0 |
| `tests/f04` | 121 | 121 | 121 | 0 | 0 | 0 | 0 |
| `tests/f05` | 89 | 89 | 89 | 0 | 0 | 0 | 0 |
| `tests/f06` | 56 | 56 | 56 | 0 | 0 | 0 | 0 |
| `tests/f07` | 56 | 56 | 56 | 0 | 0 | 0 | 0 |
| **Total** | **512** | **512** | **512** | **0** | **0** | **0** | 0 |

Expected numbers are the Phase 02 gate figures: `tests/f01` 75 → **76** (DR-34 C N1, the
authorized `packages/storage` positive pinning) and `tests/f04` 120 → **121** (DR-27 A, the
authorized DR-26 B adaptation). No test was lost; both counts are the PM-accepted ones.

### Phase 02 `node --test` guards (15 files, 264 tests, ×3 identical)

| File | Tests |
|---|---|
| `f01-record-envelope-and-ulid/f01-source-scan.test.mjs` | 10 |
| `f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs` | 14 |
| `f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs` | 9 |
| `f02-units-and-date-helpers/f02-source-scan.test.mjs` | 14 |
| `f02-units-and-date-helpers/f02-timezone-sweep.test.mjs` | 3 |
| `f03-goal-profile-settings-schemas/f03-source-scan.test.mjs` | 20 |
| `f04-activity-and-strength-schemas/f04-source-scan.test.mjs` | 20 |
| `f05-template-plan-session-schemas/f05-source-scan.test.mjs` | 23 |
| `f06-advice-adjustment-agent-schemas/f06-source-scan.test.mjs` | 30 |
| `f07-review-enums-and-translation/f07-source-scan.test.mjs` | 23 |
| `f08-review-config-pain-late-helpers/f08-source-scan.test.mjs` | 26 |
| `f09-review-schemas/f09-source-scan.test.mjs` | 20 |
| `f10-storage-adapter-and-merge/f10-source-scan.test.mjs` | 31 |
| `f10-storage-adapter-and-merge/f10-typecheck.test.mjs` | 2 |
| `f11-readme-phase2-refresh/f11-readme-phase2.test.mjs` | 19 |
| **Total** | **264** |

`f01-vite-ignore-config` is **14/14 in the clone** (no `apps/web/.vite` present) and
`f02-source-scan` is **14/14** — both the `D-01-F11-1` closure and the `B-02-17` fix hold from a
fresh clone, not just in a working tree.

### Phase 02 Vitest acceptance runner (47 files, 2371 tests, isolated ×3)

| Suite directory | Files | Tests |
|---|---|---|
| `f01-record-envelope-and-ulid` | 5 | 206 |
| `f02-units-and-date-helpers` | 5 | 312 |
| `f03-goal-profile-settings-schemas` | 5 | 401 |
| `f04-activity-and-strength-schemas` | 4 | 339 |
| `f05-template-plan-session-schemas` | 4 | 326 |
| `f06-advice-adjustment-agent-schemas` | 6 | 132 |
| `f07-review-enums-and-translation` | 5 | 165 |
| `f08-review-config-pain-late-helpers` | 5 | 114 |
| `f09-review-schemas` | 4 | 296 |
| `f10-storage-adapter-and-merge` | 4 | 80 |
| **Total** | **47** | **2371** |

Determinism: three isolated runs produced `47 / 2371` each with identical per-suite counts, and
a fourth run under `NODE_ENV=production` matched. The runner was never run concurrently with
`pnpm build` or the Phase 01 suites (DR-35 C / `B-02-22`); the two 10,000-case property suites
(`f08-property` 1558 ms/803 ms/625 ms, `f09-property` 2110 ms, `f10-merge-property` 3156 ms) all
finished well inside the 5 s default in that isolated usage.

## Independent Verification (spec-derived probes, not the delivered tests)

Method: the committed modules were bundled once with the repo's own esbuild
(`packages/shared/src/index.ts`, `packages/storage/src/index.ts`) into the session scratchpad and
exercised by a probe file written from `COACH_APP_BUILD_PLAN_V2.md` Phase 1 and
`COACH_APP_REVIEW_SPEC.md` §2.2/§5/§6.3 — **213 assertions, 0 failures**, repeated under four
host timezones. Nothing was added to or edited inside the repository.

Highlights that are independent of the delivered suites:

- barrel runtime surface is exactly **103** symbols and contains every symbol the two spec
  prompts name (`Object.keys` measured; `PACKAGE_NAME`/`recordBaseFields` absent).
- every one of the 12 record schemas (**goal, fitnessProfile, userSettings, activity,
  strengthSession, plan, advice, adjustment, runReview, strengthReview, nextDayFollowUp,
  weeklyReview**) carries `id`/`schemaVersion`/`createdAt`/`updatedAt`/`deletedAt`; each `id`
  accepts a canonical ULID and rejects a non-ULID; each `schemaVersion` accepts `1` and rejects
  `2`; `deletedAt` accepts `null` and rejects `undefined`.
- `createUlid(nowMs, randomBytes)` is deterministic for identical inputs, changes with the
  injected clock, and its output satisfies `ulidSchema` (no clock/randomness inside the package).
- `parseDuration("2:22:22") === 8542`, `parsePace("7:23") === 443`, `formatPace`/`formatDuration`
  round-trip, `parse*` returns `null` on junk, `paceSecPerKm` rounds, and
  `paceSecPerKm(0, …)`/`formatPace(-1)`/`formatDuration(NaN)` throw `RangeError`.
- `mondayOfWeek` is Monday-start, `weeksBetween` floors and goes negative, `isValidLocalDate`
  rejects `2026-02-30` and accepts `2024-02-29`.
- `toLocalDate('2026-11-23T23:30:00Z', 'Asia/Jakarta') === '2026-11-24'`, `'UTC'` stays on the
  day, `'Pacific/Kiritimati'` crosses, an unknown zone and a date-only string throw — and the
  whole probe produces identical results under four host `TZ` values.
- `stripControlChars` removes C0/C1 but keeps `\n`/`\t`; `safeTextSchema(200)` keeps
  `<script>alert(1)</script>` verbatim as text (no escaping, no execution), accepts exactly 200
  chars and rejects 201.
- `REVIEW_ENUMS` is frozen, `REVIEW_ENUMS_SCHEMA_VERSION === 1`,
  `REVIEW_ENUMS.feltStrength === FELT_STRENGTH_IDS` (DR-29 B ruling 1), all **17** translation
  maps cover every enum id, `challenges.other.tip === null`, `describeRpe` maps 1→`very_easy`,
  7→`hard`, 10→`maximal`, and `REVIEW_CONFIG` carries the §6.3 thresholds
  (`lateAfterHours: 12`, `lateReviewMaxDays: 7`, `pain.painSeverityMin: 4`).
- the §2.2 pain table: `[] → none`, `severity 3 ache none → niggle`, `severity 4 → pain`,
  `severity 2 sharp → pain`, `burning → pain`, `effect slowed → pain`, `effect stopped → pain`.
- lateness: exactly `12` h is **not** late, `12.01` h is late, reviewed-before-session-end
  clamps to `0`, `isLateReview(-5) === false`, and calendar-impossible instants
  (`2026-02-30`, non-leap `2026-02-29`, `2026-04-31`, `24:00:00`) throw `RangeError` in **both**
  argument positions (the `D-01-F08-1` rework-1 fix, still biting).
- Review §5 rules on `runReviewSchema`: minimal quick review parses; `rpe` 0/11/5.5 rejected;
  `feltStrength` 0/6 rejected; 4 challenges accepted, 5 rejected, unknown id rejected,
  duplicates rejected; 3 pain entries accepted, 4 rejected; `niggle`/`pain` without entries
  rejected; stored `painLevel` must equal `derivePainLevel(pain)`; a label without matching
  entries is accepted one-directionally (DR-33 E N2); 200-char note accepted, 500-char
  rejected; HTML note returned unchanged; control characters stripped; the skipped path allows
  `feltStrength: null`/`rpe: null` and the non-skipped path does not; unknown keys are rejected
  with `unrecognized_keys` naming the offending key.
- `nextDayFollowUpSchema` / `weeklyReviewSchema` happy paths and their boundary rejections
  (`legSoreness: 4`, `energy: 6`, unknown `topChallenge`, 500-char note).
- storage: `COLLECTION_NAMES` is exactly the nine contracted names; `mergeRecords` resolves
  conflicts by later `updatedAt` in both directions, keeps tombstones, prefers the tombstone on
  a tie and `local` on a live tie, unions by `id`, sorts by `id`, returns `[]` for empty inputs
  and never mutates its inputs; `isTombstone` follows `deletedAt !== null`.
- invalid input is rejected with **readable** errors: every issue carries a non-empty message
  and a field-level path (e.g. `distance_m: Too small: expected number to be >0`,
  `note: Too big: expected string to have <=200 characters`).

Three first-run probe failures were **QA probe-expectation errors**, not implementation defects,
and were corrected in QA's own scratch file: the `challenges` translation entries are
`{ label, tip }` objects (not plain strings), `describeRpe` returns the descriptor id (not an
object), and a `painLabel: 'niggle'`/`painLevel: 'pain'` pair is legitimately accepted because
the schema's rule is `painLevel === derivePainLevel(pain)` (DR-33 E N2). No delivered test,
tolerance or acceptance criterion was touched.

## Phase 2 Acceptance Criteria

Spec sources: `COACH_APP_BUILD_PLAN_V2.md` Phase 1 (schemas/units/storage, acceptance
"all tests pass; invalid inputs are rejected with readable errors") and
`COACH_APP_REVIEW_SPEC.md` Phase 7A (acceptance "all tests pass; the derived pain table matches
Section 2.2 exactly"), split by DR-03 and constrained by DR-14…DR-35.

| Id | Criterion (spec) | Test or command | Result | Evidence |
|---|---|---|---|---|
| P1-1 | zod schemas + inferred types for FitnessProfile, Goal, Template, Plan, PlannedSession, Activity (+laps), StrengthSession, Advice, Adjustment, AgentSnapshot, AgentOutput, UserSettings, all with `schemaVersion` | `pnpm test` (`packages/shared` 26 files / 889 tests), Phase 02 Vitest `f01`–`f06` (1716 tests), QA probe §2 | PASS | `packages/shared/src/domain/*.ts` + colocated tests green; every record schema carries `schemaVersion` (probe checks `1` accepted / `2` rejected on 12 record schemas); `TEMPLATE_SCHEMA_VERSION = 1`; `AgentOutput.schemaVersion: 1` required (REQ-F06, DR-18) |
| P1-2 | Every record has `id` (ULID), `createdAt`, `updatedAt`, `deletedAt\|null` | QA Vitest `f01-record-envelope-and-ulid` (206) + `f03`/`f04`/`f05`/`f06`/`f09` envelope assertions; QA probe §2 | PASS | probe: 12/12 record schemas carry the five envelope fields; `ulidSchema` accept/reject vectors; `deletedAt` accepts `null` and rejects `undefined`; `tests/phase-02/f01…/records.test.ts`, `barrel.test.ts` (103-symbol exact pin) green |
| P1-3 | Helpers exist and behave: `paceSecPerKm`, `formatPace`, `parsePace`, `formatDuration`, `parseDuration("2:22:22")`, `mondayOfWeek`, `weeksBetween`, timezone-safe local-date conversion | Phase 02 Vitest `f02-units-and-date-helpers` (312) ×3 + F02 `node --test` 38 ×4 `TZ`; QA probe §3 ×4 `TZ` | PASS | `parseDuration("2:22:22") === 8542`; `Tests 312 passed (312)` under `UTC`, `America/Adak`, `Pacific/Kiritimati`, `Asia/Jakarta`; `toLocalDate` agrees with an independent oracle (`AC-F02-7 … seeded instant sweep`) and the probe's Jakarta/UTC/Kiritimati day-crossing vectors are identical under four host `TZ` values |
| P1-4 | `packages/storage`: `StorageAdapter` interface (`read(collection[, id])`, `write`, `list`, `delete`, `export`, `import`, `onChange`) and `mergeRecords(local, remote)` LWW by `updatedAt` honouring `deletedAt` tombstones | Phase 02 Vitest `f10-storage-adapter-and-merge` (80) + `f10-typecheck.test.mjs` (2); `pnpm exec vitest run packages/storage/src` 4 files / 51 tests; QA probe §7 | PASS | `StorageAdapter` has the seven contracted members with both `read` overloads (`f10-types-and-adapter`, type-level guard exit 0); probe: conflict/tombstone/tie/union/sort/immutability/no-mutation/empty all correct; `COLLECTION_NAMES` exactly the nine Phase 4 names; `packages/storage` declares no dependency (DR-16) |
| P1-5 | Tests for schemas (valid and invalid), duration/pace parsing and `mergeRecords` (conflict, tombstone, tie) | `pnpm test` 49/1140 ×4 `NODE_ENV`; Phase 02 Vitest `f02` 312, `f10` 80; QA probe §7 | PASS | the three merge cases are covered by the delivered `f10-merge.acceptance` (61) **and** independently by the probe; schema invalid cases are in every `f0N-*.acceptance` suite |
| P1-6 | **Acceptance:** all tests pass; invalid inputs are rejected with readable errors | whole command matrix; QA probe readable-error checks | PASS | every command exit 0 (`pnpm test` 49/1140 ×4, Phase 02 2371 ×3 + production, guards 264 ×3, `tests/f01…f07` 512); probe confirms non-empty `issue.message` + field-level `issue.path` on 7 schema families |
| 7A-1 | Review enums as versioned constants + English translation file (felt-strength labels, RPE descriptors, body areas, pain character/effect, challenge ids with tips, completion reasons, strength challenge ids) | Phase 02 Vitest `f07-review-enums-and-translation` (165), `f08-barrel` (12); QA probe §5 | PASS | 17 translation maps cover every enum id (probe, exhaustive); `REVIEW_ENUMS` frozen, `REVIEW_ENUMS_SCHEMA_VERSION === 1`; `challenges.other.tip === null` (§2.3); `describeRpe` 1/7/10 correct; `feltStrength` bound to `FELT_STRENGTH_IDS` by identity (`B-02-14` closure, mutant M28) |
| 7A-2 | zod schemas from §5: `PainEntry`, `RunReview`, `StrengthExerciseReview`, `StrengthReview`, `NextDayFollowUp`, `WeeklyReview` | Phase 02 Vitest `f09-review-schemas` (296), QA probe §6 | PASS | all six exported from the barrel (103-symbol exact pin) and independently parsed; spec rules verified one by one (rpe 0/11, ≤4 challenges, ≤3 pain entries, label-without-entry, 200 vs 500-char note, HTML note, skipped path, derived `painLevel`) |
| 7A-3 | `derivePainLevel(entries)` per §2.2 | `f08-review-config-pain-late-helpers/pain.acceptance` (36) + 10,000-case seeded property suite; QA probe §5 | PASS | probe: `[]→none`, `3 ache none→niggle`, `4→pain`, `2 sharp→pain`, `burning→pain`, `slowed→pain`, `stopped→pain`; `F08 seeded property tests > 10,000 seeded pain entry lists agree with the §2.2 oracle and never throw` (1558 ms) |
| 7A-4 | `computeLateByHours(sessionEnd, reviewedAt)` | `f08/late.acceptance` (47), `f08/late.test.ts`, 10,000-case seeded property suites; QA probe §5 | PASS | probe: exactly 12 h = not late, 12.01 h = late, clamp at 0, 2-decimal rounding; all five `D-01-F08-1` calendar-impossible vectors throw `RangeError` in both argument positions; `isLateReview` strict `>` 12 |
| 7A-5 | Schema test cases: `rpe` 0 and 11, 4 challenges vs 5, 4 pain entries, `niggle` without entries, 500-char note, HTML in notes | `f09-review-schemas` (296), QA probe §6 | PASS | every listed case is asserted by the delivered suite **and** reproduced independently by the probe (including duplicates and the `painLevel === derivePainLevel(pain)` rule) |
| 7A-6 | **Acceptance:** derived pain table matches §2.2 exactly | `f08` acceptance + seeded property oracle; QA probe §5 | PASS | 7/7 §2.2 rows reproduced independently; the seeded property suite compares against a separate oracle over 10,000 cases |
| 7A-7 | Storage round-trip incl. export/import (Phase 7A prompt) | — | N/A (deferred by decision) | **DR-03** moves the review Dexie tables, the upgrade function and the export/import round-trip to **Phase 5**; Phase 2 delivers the enums/schemas/helpers only. Not a Phase 2 gap; no test was removed |
| DR-14 | Dependency allowlist: `zod` in `packages/shared` only, other `packages/*` empty, one resolved workspace copy | `tests/f01` (76/76, DR-14 per-package arm), `tests/f04/dependency-contract` (8/8, adapted per DR-26 B), lockfile inspection | PASS | `packages/shared/package.json` deps = `{ zod: ^4.6.7 }`, dev = none; `packages/storage` deps = none; lockfile importers: `packages/shared` → `zod 4.6.7`, `packages/{agent,coach-engine,fitness,planner,storage}` → `{}`; `apps/web` zod `^4.6.7` → `4.6.7` (same resolved copy); the only `zod@4.6.6` in the tree is `miniflare`'s transitive copy (a wrangler dev dependency), not a workspace importer |
| DR-16 | `packages/storage` dependency-free, nine collection names, review collections **not** added | `tests/f01` `packages/storage — DR-14 positive pinning (F10)` block; `f10` suite; QA probe §7 | PASS | manifest has no dependencies; `COLLECTION_NAMES` is exactly `profile, plans, activities, laps, strength, advice, adjustments, settings, syncQueue` |
| DR-17 | Record envelope, strict objects, one definition per enum, no `any`, no `zod/mini`, no `.passthrough()` | source reads + `f0N-source-scan` guards + `pnpm typecheck`; probe strictness | PASS | unknown keys rejected (`unrecognized_keys` naming the key); no `any` in `packages/{shared,storage}/src` (grep: 0 code uses); `grep zod/mini|passthrough` → none |
| DR-18 / DR-25…DR-28 | Bounds where the spec is silent are the recorded PM defaults; QA pins only what the card states | `f03`–`f09` boundary tests; QA probe boundary vectors | PASS | e.g. 200-char note bound, `lateByHours ≥ 0`, `legSoreness 0-3`, `energy 1-5` all enforced as recorded; remaining leniencies stay open as `B-02-05`/`B-02-08`/`B-02-10`/`B-02-12`/`B-02-18` (see Notes) |
| DR-20 | `B-01-01` closed: a workspace package without a `typecheck` script fails loudly | `tests/f01/workspace-contract.test.mjs` (76/76) | PASS | `describe('B-01-01 / DR-20 — every workspace project declares a typecheck script (F01)')` asserts `pkg.scripts?.typecheck === 'tsc --noEmit'` for every `apps/*`/`packages/*` manifest and the root script body; `pnpm typecheck` printed **8** `Done` lines |
| DR-21 | QA suites under `tests/phase-02/fNN-*/**`, QA-owned Vitest config, root scripts untouched | `pnpm vitest run --config tests/phase-02/vitest.config.ts` (47/2371 ×3); root `package.json` inspection | PASS | root script inventory is still the 11 documented scripts (`dev, dev:web, dev:api, build, test, lint, typecheck, format:check, deploy:api, deploy:web, test:e2e`); root `vitest.config.ts` unchanged in the Phase 02 diff |
| DR-22 | Three one-line root-config ignores for the generated Vite cache, nothing else | `tests/f01` + `f01-vite-ignore-config` (14/14 in the clone); `git show e1eae9e`.gitignore/`eslint.config.js`/`.prettierignore` | PASS | `git diff --stat e1eae9e^..1984cef -- .gitignore eslint.config.js .prettierignore vitest.config.ts package.json …` = **3 files changed, 3 insertions(+)**, added lines `.vite/`, `.vite/`, `'**/.vite/**'`; `pnpm lint` and `pnpm format:check` exit 0 in a clone with no cache |
| DR-23 | `recordBaseFields` is not part of the contract | `f01-record-envelope-and-ulid/barrel.test.ts` | PASS | `expect('recordBaseFields' in barrel).toBe(false)` green; probe: symbol absent from the 103-symbol surface |
| DR-15 | ULID is in-house and pure (clock + randomness injected) | `f01/ulid.test.ts` (53), QA probe §2, source scan | PASS | `createUlid(nowMs, randomBytes)` deterministic per input, changes with the clock; no `Date.now`/`Math.random`/`crypto` in `packages/shared/src` (scan: only comments) |
| DR-24…DR-35 | Every feature's QA guard pins extended scoping-only and stricter; final pins `packages/shared/src` **51** files and barrel **103** symbols | `tests/f01` (76/76), `f01/barrel.test.ts` (15), `tests/f04` (121/121) | PASS | `packages/shared/src` = 51 `.ts` files (measured); `packages/storage/src` = 8 `.ts` files (measured); barrel exact set green; the F04 scan adaptation and the `B-02-17` fix are green from a fresh clone |
| AGENTS purity | `packages/{shared,storage}` are pure: no I/O, no clock, no unseeded randomness, no `console`, no node builtins | `f0N-source-scan` guards + independent grep | PASS | independent grep over both `src` trees: only `Date.parse` in `date/local-date.ts`, `review/late.ts`, `primitives.ts` (deterministic parsing, no clock) and a comment mentioning `Date.now()`; zero `fetch(`, `console.`, `Math.random`, `Date.now(`, `crypto.`, `node:` imports, `localStorage`, `eval(`, `new Function` |
| AGENTS untrusted text | All free text treated as untrusted: length-bounded, control characters stripped, rendered as text | `f01`/`f03`/`f04`/`f06`/`f09` text suites + probe §4/§6 | PASS | `safeTextSchema` strips C0/C1 except `\n`/`\t`, keeps HTML verbatim (no execution path), 200/201 boundary; HTML notes round-trip unchanged in all three review record notes |
| AGENTS privacy | No server, network, Drive or D1 code in Phase 2; training data never leaves the device | diff scope + purity scan + `wrangler --dry-run` | PASS | Phase 02 range touches `packages/**`, `tests/**`, `README.md`, `docs/**` and three root ignore lines only — `git diff --stat e1eae9e^..1984cef -- apps/ scripts/ db/ templates/` is empty; no network call exists in either package |

## Extra Checks

- **Security/XSS:** HTML/script payloads remain data in `safeTextSchema` and in all three review
  `note` fields (probe: returned unchanged, never escaped into markup, no execution path);
  unknown keys are rejected by every strict object; no `eval`/`new Function`/DOM sink in either
  package.
- **Purity / architecture:** both packages are free of I/O, clock, unseeded randomness and node
  builtins; `createUlid` takes its clock and randomness as parameters (DR-15); the barrel
  re-exports module identities rather than re-implementing (`f01/barrel` identity test).
- **Dependency hygiene:** `zod` appears in exactly the two allowlisted importers at exactly one
  resolved version (`4.6.7`); no new dependency, no lockfile drift from install
  (`Lockfile is up to date`; `pnpm-lock.yaml` diff in the Phase 02 range is the single zod link,
  `+6/−1`); no `workbox-*`/`dexie`/`ulid`/`uuid` declaration.
- **Privacy invariants:** no Worker/web/DB change at all in Phase 02 (empty `apps/` diff), so the
  "training data never reaches the owner's server" rule cannot regress here; the only runtime
  network command run was `wrangler deploy --dry-run` (no deploy).
- **Commit / clone hygiene:** 12 commits `e1eae9e … 1984cef` (194 files, `+54782/−189`), **no**
  `.vite/`, `.openidea/` or `taste.md` path in any of them; no `.env`/`.dev.vars`/`dist/`
  tracked; a tracked-file secret scan (`BEGIN … PRIVATE KEY`, `sk-…`, `ghp_…`, `AKIA…`) returns
  nothing; clone `git status` empty before and after every command.
- **Skipped/focused tests:** grep over all `*.test.ts`/`*.test.tsx`/`*.test.mjs` for
  `.only`/`.skip`/`.todo`/`xit`/`fit`/`xtest`/`ftest` → **none**.
- **No `not ok` lines anywhere:** every `node --test` run in this report was also grepped for
  `^not ok ` — 0 in all 7 Phase 01 suites and in all 3 Phase 02 guard runs (DR-33 C).
- **Regression:** Phase 01 suites 512/512 and Phase 02 layers 2371 + 264, all green from the
  clone at HEAD; no flaky result observed in the three-run repeats.

## Fresh-Clone Item Closure

All twelve items below were blocked only on the commits and the `D-01-F11-1` guard fix; one
clone at `1984cef` (which contains F01–F11 plus the gate fix) closes them together, exactly as
DR-35 D anticipated. Each row names the feature-era expectation where the backlog recorded one
and the measured HEAD result from this clone.

| Item | Authorized action | Evidence at `1984cef` | Status |
|---|---|---|---|
| `B-02-02` | Commit F01 + fresh-clone re-check | commit `e1eae9e phase-02: record envelope, ULID, primitives, untrusted text [F01]`; clone clean; install 0; lint 0; typecheck **8** `Done`; `pnpm test` **49 files / 1140 tests** ×4 `NODE_ENV` (superset of the F01-era 25/339); format 0; build = pinned baseline; `tests/f01` **76/76** (F01-era 75 → 76 per DR-34 C N1, PM-accepted); `tests/f02…f07` green; Phase 02 Vitest **2371**, guards **264** (superset of 206 + 33) | **CLOSED** |
| `B-02-03` | Commit F02 + fresh-clone re-check | commit `716c708 phase-02: units and date helpers [F02]`; `tests/f02` **38/38** and Phase 02 `f02` Vitest **312/312**, both ×4 `TZ` (`UTC`, `America/Adak`, `Pacific/Kiritimati`, `Asia/Jakarta`); `f02-source-scan` 14/14 with 0 `not ok`; cumulative root/Phase 02 numbers as above | **CLOSED** |
| `B-02-04` | Commit F03 + fresh-clone re-check | commit `95731a9 phase-02: goal, fitness profile and user settings schemas [F03]`; `tests/f03` **76/76**; Phase 02 `f03` **401/401**; cumulative `pnpm test` 49/1140 ×4 (superset of the F03-era 33/607); Phase 02 Vitest 2371, guards 264 | **CLOSED** |
| `B-02-07` | Commit F04 + fresh-clone re-check | commit `e99a029 phase-02: activity and strength session schemas [F04]`; `tests/f04` **121/121** (F04-era 120 → 121 per DR-27 A, PM-accepted); Phase 02 `f04` **339/339**; guards 264 with 0 `not ok` | **CLOSED** |
| `B-02-09` | Commit F05 + fresh-clone re-check | commit `3b36f35 phase-02: template, plan and planned session schemas [F05]`; `tests/f04` 121/121, `tests/f05` **89/89**; Phase 02 `f05` **326/326**; root `pnpm test` 49/1140 ×4 | **CLOSED** |
| `B-02-11` | Commit F06 + fresh-clone re-check | commit `6960f97 phase-02: advice, adjustment and agent output schemas [F06]`; `tests/f06` **56/56**; Phase 02 `f06` **132/132**; `pnpm test` 49/1140 ×4 | **CLOSED** |
| `B-02-13` | Commit F07 + fresh-clone re-check | commit `966cfb4 phase-02: review enums and English translation [F07]`; `tests/f07` **56/56**; Phase 02 `f07` **165/165**; `tests/f01` 76/76, `tests/f04` 121/121 | **CLOSED** |
| `B-02-15` | Commit F08 + fresh-clone re-check | commit `a6adfc0 phase-02: review config, pain and late helpers [F08]`; Phase 02 `f08` **114/114**; `f08-source-scan` 26/26; the `D-01-F08-1` impossible-instant vectors throw `RangeError` in both argument positions (independent probe); `src` pin 51 / barrel pin 103 green | **CLOSED** |
| `B-02-16` | Commit F09 + fresh-clone re-check | commit `45161f2 phase-02: review schemas [F09]`; Phase 02 `f09` **296/296**; barrel pin **103** and `packages/shared/src` **51** files measured green; Phase 02 Vitest 2371, guards 264 with 0 `not ok` | **CLOSED** |
| `B-02-19` | Commit F10 + fresh-clone re-check | commit `5db4d7e phase-02: storage adapter and merge [F10]`; `tests/f01` **76/76**, `tests/f04` **121/121**; `packages/storage` **4 files / 51 tests**; Phase 02 `f10` **80/80**; guards **264/264** (F10-era 245 → 264 after the F11 additions) with 0 `not ok`; `packages/storage/package.json` and `pnpm-lock.yaml` unchanged by F10 (lockfile diff is the F01 zod link only) | **CLOSED** |
| `B-02-20` | QA-only fix of `f01-vite-ignore-config.test.mjs` (`D-01-F11-1`) | commit `1984cef phase-02: clone-safe F01 vite-ignore guard [gate]`; in a clone **without** `apps/web/.vite`, `f01-vite-ignore-config` = **14/14, `# fail 0`, zero `not ok`**; whole Phase 02 guard run **264/264** ×3 with zero `not ok`; per-file count is the measured default **14**; no production/config/`.gitignore` change | **CLOSED** |
| `B-02-21` | Commit F11 + fresh-clone re-check | commit `874aa7a phase-02: README Phase 2 refresh [F11]` (plus the gate fix `1984cef`); the clone's `README.md` is the **Phase 2** README (`What exists after Phase 2 — and what does not exist yet`, `packages/shared`, `packages/storage`); F11 suite **19/19** with 0 `not ok`; `tests/f07` **56/56 with `tests/**` untouched**; both commits contain no `.vite/`, `.openidea/` or taste path | **CLOSED** |

Not in the closure list, unchanged and still open as non-blocking observations:
`B-02-05`, `B-02-08`, `B-02-10`, `B-02-12`, `B-02-18` (each already assigned to a later phase's
card by its decision record), and `B-02-22` (property-suite headroom — mitigated by running the
Phase 02 runner isolated, as done three times here). `B-01-01`, `B-02-01`, `B-02-06`,
`B-02-14`, `B-02-17` stay closed and are not reopened.

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | — | **None found.** No blocker, major or minor defect in the clone at `1984cef`. |

The three first-run failures inside the independent probe were QA's own expectation errors
(corrected in the scratch probe; see above) — not product defects and not delivered tests.

## Notes / Observations (non-blocking)

- `N-R-01`: two Phase 02 expected counts are deliberately superseded by PM-accepted, stricter
  adaptations — `tests/f01` 75 → **76** (DR-34 C N1, `packages/storage` positive pinning) and
  `tests/f04` 120 → **121** (DR-27 A, DR-26 B adaptation). Both were measured, not tuned.
- `N-R-02`: the Phase 02 `node --test` guard run is **264** at HEAD (was 206 at F01, 245 at F10,
  then +19 for the F11 suite). Every earlier gate number in the backlog is a strict subset of
  today's run.
- `N-R-03`: the captured install output carries only the expected non-fatal pnpm notice
  `Ignored build scripts: esbuild, workerd.` (`B-01-03` class). The known
  `@cloudflare/workers-utils` unmet-peer notice (`vitest@^4.1.0 || ^5.0.0`, `B-01-05`,
  accepted in DR-08) is the same class of non-fatal pnpm notice and affects none of the
  commands in this matrix.
- `N-R-04`: the only `zod@4.6.6` in the lockfile is `miniflare`'s transitive copy (a wrangler
  dev dependency); both workspace importers (`apps/web`, `packages/shared`) resolve `4.6.7`, so
  DR-14's "one resolved copy" holds for the code under test. Recorded so the two versions in
  the lockfile are not misread as workspace drift.
- `N-R-05`: `pnpm test:e2e` is an honest placeholder (no tests run) and prints the Phase 9
  notice; real browser e2e arrives in Phase 9 (DR-13 C). No UI exists in Phase 02, so no
  375 px/offline check applies to this phase.
- `N-R-06`: the Phase 02 Vitest runner was run **isolated** per DR-35 C / `B-02-22`; in this
  isolated usage the two 10,000-case property suites finished in 2.1 s and 3.2 s against the 5 s
  default, so the `B-02-22` timeout risk did not reproduce.
- `N-R-07`: `tsc` reports `Scope: 8 of 9 workspace projects`; the ninth project is the root
  package, which has no `typecheck` script by contract (`B-01-01` guard pins the 8 workspace
  manifests).
- `N-R-08`: the working repository still carries `.openidea/` (untracked) and a modified
  `.commandcode/taste/taste.md`; both are outside Phase 02 scope and absent from every Phase 02
  commit and from the clone. No agent touched them.

## Verdict

**PASS** — clean clone at `1984cef072eeff01b86b13ccc9ec934a04e5bee1`
(`phase-02-shared-schemas`): `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`
(**8** `Done`), `pnpm test` under `NODE_ENV` unset/`development`/`test`/`production`
(**49 files / 1140 tests** each), `pnpm format:check`, `pnpm build` (pinned baseline: 0.57 kB
HTML / 7.22 kB CSS / 348.14 kB JS gzip 108.18 kB / precache 7 entries 347.71 KiB),
`pnpm test:e2e` (Phase 9 notice) and `wrangler deploy --dry-run` (exit 0, no deploy) all pass;
Phase 01 suites **512/512**, Phase 02 `node --test` guards **264/264** ×3 with zero `not ok`,
and the isolated Phase 02 Vitest runner **47 files / 2371 tests** ×3 (+ production) — every
expected number matched. Every Phase 2 acceptance criterion in the build plan and Review 7A
(within the DR-03 split) passes with automated evidence plus 213 independent spec-derived probe
assertions across four host timezones. **0 defects** (0 blocker / 0 major / 0 minor). All
twelve outstanding fresh-clone items (`B-02-02/03/04/07/09/11/13/15/16/19/20/21`) are
**closed**; Phase 2 is ready for the PM phase gate.
