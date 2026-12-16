# Active Context

- Stage: **Phase 02 (roadmap phase 2 of 23) — in_progress.** Phase 01 is closed and approved
  (`docs/reports/phase-01/OWNER_APPROVED.md`, 2026-12-15, "Approved. Continue to next phase.");
  branch `phase-02-shared-schemas` was created from `integration` after that approval.
- Current feature: **F06 — `Advice`, `Adjustment`, `AgentSnapshot`, `AgentOutput`.**
  Card: `docs/reports/phase-02/features/F06-advice-adjustment-agent-schemas.md`. Rework loop: 0.
  **Next action: developer builds F06** (`packages/shared/src/domain/{advice,adjustment,agent}.ts`
  + the barrel) → QA verifies (`tests/phase-02/f06-*/**`, DR-21; F06 QA also extends the
  `tests/f01` `packages/shared` `src` pin 33 → **39** files and the exact barrel-symbol pin
  40 → **48** symbols, DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A / **DR-27 A** — both files are
  named in the F06 card's amended QA-owned line; **no** further `tests/f04` action, `B-02-06`
  is closed) → PM gate.
  **F05 is ACCEPT (rework loop 0)** — gate:
  `docs/reports/phase-02/features/F05-template-plan-session-schemas-gate.md`. F05 evidence: QA
  **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor, 9/9 ACs PASS, **16 mutants / 17 kills**;
  `tests/f01` **75/75**, `tests/f04` **121/121** (`B-02-06` closed), QA suites **326 + 23**
  (`tests/phase-02` total **1584** Vitest + **107** `node --test`), `pnpm test` **37 files /
  772 tests** ×4 `NODE_ENV`, `packages/shared` 17 files / 571 tests, `pnpm typecheck` **8**
  `Done`, `pnpm build` = pinned baseline — working-tree evidence only (F05 uncommitted →
  `B-02-09`).
- Phase 02 feature order: **F01, F02, F03, F04, F05, F06, F07, F08, F09, F10, F11** — eleven
  cards written; **F01, F02, F03, F04 and F05 accepted**, F06 current, the other five planned.
  `state.md`: `docs/reports/phase-02/state.md`; plan: `docs/reports/phase-02/plan.md`.
  - F01 record envelope, ULID, primitives, untrusted text (+ `zod` in `packages/shared`, F01
    guard adaptation, `B-01-01` guard) — **ACCEPT (rework loop 0)**, `tests/f01` 75/75, QA
    suites 206 + 33, `B-01-01` and `B-02-01` closed
  - F02 unit helpers (`paceSecPerKm`, `formatPace`, `parsePace`, `formatDuration`,
    `parseDuration`) + date helpers (`isValidLocalDate`, `toLocalDate`, `mondayOfWeek`,
    `weeksBetween`) — **ACCEPT (rework loop 0)**, `tests/f01` 75/75, QA suites 312 + 11,
    `pnpm test` 30 files / 530 tests ×4 `NODE_ENV`, DR-24, `B-02-03` open
  - F03 `Goal`, `FitnessProfile` (+ `RunResult`), `UserSettings` — **ACCEPT (rework loop 0)**,
    `tests/f01` 75/75, QA suites 401 + 20 (`tests/phase-02` 919 Vitest + 64 `node --test`),
    DR-25, `B-02-04` and `B-02-05` open
  - F04 `Activity` (+ `ActivityLap`), `StrengthSession` (+ sets/exercises, the single
    `strengthTemplateSchema`) — **ACCEPT (rework loop 0)**, `tests/f01` 75/75, QA suites
    339 + 20 (`tests/phase-02` 1258 Vitest + 84 `node --test`), **DR-26**, `B-02-06` (QA-only
    DR-14 adaptation of `tests/f04/dependency-contract.test.mjs`, authorized), `B-02-07` (F04
    uncommitted) and `B-02-08` (`exerciseId`/`name` plain strings) open
  - F05 `Template` (+ `TEMPLATE_SCHEMA_VERSION`, structure only), `Plan` (+ `PlanWeek`),
    `PlannedSession` (+ `PlannedTarget`) — **ACCEPT (rework loop 0)**, `tests/f01` 75/75,
    `tests/f04` 121/121, QA suites 326 + 23 (`tests/phase-02` 1584 Vitest + 107 `node --test`),
    `pnpm test` 37 files / 772 tests ×4 `NODE_ENV`, **DR-27**, **`B-02-06` CLOSED**, `B-02-09`
    (F05 uncommitted) and `B-02-10` (`Plan.version` unbounded / `peakKm`·`stepKm` defaults,
    non-blocking) open, `B-02-08` extended
  - F06 `Advice`, `Adjustment`, `AgentSnapshot`, `AgentOutput` — current
  - F07 review enums (versioned constants) + English translation file
  - F08 `REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours`, `isLateReview`
  - F09 review schemas (`PainEntry`, `RunReview`, `StrengthExerciseReview`,
    `StrengthReview`, `NextDayFollowUp`, `WeeklyReview`)
  - F10 `packages/storage`: `StorageAdapter`, `CollectionName`, `mergeRecords`
  - F11 `README.md` Phase 2 refresh (layout + what-exists lists only)
- Blocker: **none.** No open escalation: the build plan is silent on some field-level shapes
  and on two review details, and those are recorded as PM contract defaults (DR-18/DR-19),
  not behavior-changing contradictions. The owner-awareness items are in
  `docs/reports/phase-02/plan.md` §"Owner Decisions Needed" (DR-18 defaults, incl. a
  **required `AgentOutput.schemaVersion`**; DR-20 `B-01-01` disposition; DR-22 three-line
  root-config ignore amendment).

## Phase 02 Decisions In Force

- **DR-14** — Phase 2 dependency amendment: `zod ^4.6.7` allowed in **`packages/shared`
  only** (same range as `apps/web`, one resolved copy); `packages/storage` and the other four
  packages stay dependency-free. QA `tests/f01` guard adaptation terms (scoping-only): per-
  package allowlist incl. the lockfile importers, placeholder-package assertions retired per
  package with positive pinning (F01 for `packages/shared`, F10 for `packages/storage`).
- **DR-15** — ULID is in-house and pure: `ulidSchema`, `isUlid`, `createUlid(nowMs,
  randomBytes)`; no `ulid`/`uuid` library, no clock or `crypto` inside the package.
- **DR-16** — `packages/storage` stays dependency-free (no `@coach/shared` link): local
  structural `SyncableRecord`/`MergeableRecord`; `CollectionName` = the nine v2 Phase 4
  collections (review collections arrive in Phase 5, DR-03); `mergeRecords` pure and
  deterministic (tie → tombstone, then `local`; output sorted by `id`; inputs not mutated).
- **DR-17** — envelope + schema conventions: `RECORD_SCHEMA_VERSION = 1`, `id` ULID,
  `schemaVersion: z.literal(1)`, `createdAt`/`updatedAt` UTC ISO-8601, `deletedAt: string |
  null` (required); strict objects everywhere; one definition per enum; documents without an
  envelope (`Template`, `AgentSnapshot`, `AgentOutput`).
- **DR-18** — PM field-level contract defaults where the build plan is silent (key-naming
  rule, `bGoalTimeS`, sanity bounds, `UserSettings` without any secret field, structure-only
  `Template` validation, `PlannedSession`/`PlanWeek`/`Plan` shapes with `targets` and no
  status, `Activity` with denormalized `localDate` + embedded `laps`, the four v2 §5.4
  adjustment types only, `AgentSnapshot` compact session shape, `AgentOutput` with a required
  `schemaVersion: 1`, `WeeklyReview.topChallenge` restricted to challenge ids, helper
  grammars/rounding).
- **DR-19** — review constants/translation split (`review/enums.ts` ids + version,
  `review/translation.en.ts` labels/tips verbatim, typed `Record<EnumId, …>`),
  `REVIEW_CONFIG` verbatim from Review §6.3 (frozen), `derivePainLevel` per §2.2 taking a
  structural `PainEntryLike`, `computeLateByHours` clamped ≥ 0 and `isLateReview` strictly
  `> 12 h`, plus the skipped-review resolution (nullable `feltStrength`/`rpe` when
  `completion === 'skipped'`).
- **DR-20** — `B-01-01`: no root script change; closed by a QA-owned guard in
  `tests/f01/workspace-contract.test.mjs` (every `apps/*`/`packages/*` manifest declares
  `scripts.typecheck === 'tsc --noEmit'`; root `typecheck` stays `pnpm -r run typecheck`).
  **Satisfied in F01 — `B-01-01` closed.**
- **DR-21** — Phase 2 QA suites live in `tests/phase-02/fNN-<slug>/` (Phase 01's `tests/f01…f07`
  untouched); behavioural tests run through a QA-owned `tests/phase-02/vitest.config.ts`
  (`pnpm vitest run --config tests/phase-02/vitest.config.ts`); file/registry guards stay
  `node --test`; QA imports modules by relative path (`@coach/*` is not a root dependency).
- **DR-22** — the generated Vite dependency cache (`apps/web/.vite/`) is ignored by all three
  gates through **three one-line root-config edits in F01**: `.gitignore` `.vite/`,
  `eslint.config.js` `'**/.vite/**'`, `.prettierignore` `.vite/`. Nothing else in those files
  changes (no rule, script or existing ignore entry). No agent deletes or edits the cache;
  deletion is an owner/orchestrator cosmetic option only. Because the cache is now
  gitignored, `B-02-01`'s "never `git add -A`" hazard is retired. QA owns `tests/f01/**` (the
  three clean-copy command assertions pass unedited; adding `.vite` to `COPY_EXCLUDES` in
  `tests/f01/lib.mjs` is optional) and re-verifies `pnpm lint` / `pnpm format:check` from a
  fresh `git clone`. **Landed in F01 — AC-F01-15..18 green, `B-02-01` closed.**
- **DR-23** — `recordBaseFields` is **not** part of F01: `plan.md`'s file-layout row was a
  plan typo, the card is the contract, so `records.ts` exports only
  `RECORD_SCHEMA_VERSION` and `recordBaseShape`. Plan corrected; no code change, no rework.
- **DR-24** — F02 QA guard extensions confirmed in writing (DR-10 / DR-14 items 2-3,
  scoping-only and stricter): the `tests/f01/workspace-contract.test.mjs`
  `packages/shared` `src` pin is now **recursive and exact (19 files**, `date`/`units` the only
  subdirectories) and the `tests/phase-02/f01…/barrel.test.ts` exact barrel-symbol pin gains
  the 9 F02 symbols. Helper grammar bounds recorded as DR-18 defaults: `parsePace` `M:SS`
  1-3 digit minutes (so `formatPace` round-trips, `"65:00"` → 3900) and 1-3 digit hours;
  `parseDuration` `MM:SS` **1-2** digit minutes (`"100:00"` → `null`) and 1-3 digit hours;
  `toLocalDate` takes UTC-`Z` instants (F01 grammar) or a `Date` only — date-only, zone-less,
  `+07:00`, lowercase-`z` throw `RangeError`; lowercase IANA ids accepted (`Intl`
  canonicalizes); the barrel test lives at `packages/shared/src/units/barrel.test.ts`.
- **DR-25** — F03 QA guard extensions confirmed in writing (DR-10 / DR-14 item 3 / DR-24 A,
  scoping-only, exact set, stricter): the `tests/f01/workspace-contract.test.mjs`
  `packages/shared/src` pin is now the recursive exact **25**-file set (`domain/*` added,
  floor 19 → 25) and the `tests/phase-02/f01…/barrel.test.ts` exact surface is **27** symbols
  (`F03_EXPORTS` block added; still `toEqual(...)`). Plus the strict-object unknown-key
  assertion convention: assert the **parent** path + the key in `issue.keys` + the key in
  `issue.message` (zod 4.6.7 `unrecognized_keys`), never the key's own path. Plus the ruling
  that `ai.provider`/`ai.model` (empty string, control chars) and `UserSettings.timezone`
  (no IANA validation) stay as the literal F03/DR-18 contract — tightening is decided by the
  Settings UI card (Phase 9) and the AI-provider card (Phase 21), backlog `B-02-05`.
- **DR-26** — F04 QA guard extensions confirmed in writing (DR-10 / DR-14 item 3 / DR-24 A /
  DR-25 A, scoping-only, exact set, stricter): the `tests/f01/workspace-contract.test.mjs`
  `packages/shared/src` pin is the recursive exact **29**-file set (`floor 25 → 29`) and the
  `tests/phase-02/f01…/barrel.test.ts` exact surface is **34** symbols (`F04_EXPORTS` added;
  still `toEqual(...)`). **Plus the permission for a QA-only, scoping-only adaptation of
  `tests/f04/dependency-contract.test.mjs` to DR-14** (`D-01-F04-1`, red since F01): keep the
  per-importer structure, the `blocks.size > 0` guard, the `apps/web`/`apps/api` branches and
  the `FORBIDDEN` list byte-identical; the `packages/*` branch becomes per-package —
  `packages/shared` must declare **exactly `zod`**, the other five importers stay `{}`, a newly
  added `packages/*` importer is still required empty by default, and QA may additionally
  assert the same zod version as `apps/web` (DR-14 "one resolved copy"). No developer action,
  no manifest/lockfile change, no assertion lowered; **close before the Phase 02 gate**
  (`node --test tests/f04/*.test.mjs` → 120/120). Plus the `weightKg` ruling (fractional
  kilograms **correct** per Review §5 + REQ-F04-2; `reps`/`plannedReps` integer) and the note
  rulings (`exerciseId`/`name` plain bounded strings → `B-02-08`; `note` asymmetry,
  integer-vs-number fields, zero array lower bounds, module-private helper schemas and the
  `node --test <dir>` CLI quirk accepted as-is).
- **DR-27** — F05 QA guard adaptations confirmed in writing (DR-10 / DR-14 item 3 / DR-24 A /
  DR-25 A / DR-26 A / DR-26 B, scoping-only, stricter): the
  `tests/f01/workspace-contract.test.mjs` `packages/shared/src` pin is the recursive exact
  **33**-file set (floor 29 → 33) and the `tests/phase-02/f01…/barrel.test.ts` exact surface is
  **40** symbols (`F05_EXPORTS` added; still `toEqual(...)`); the DR-26 B adaptation of
  `tests/f04/dependency-contract.test.mjs` landed per-package (`packages/shared` exactly `zod`
  plus the same resolved version as `apps/web`, the other five importers `{}`, per-importer
  membership check kept) → `node --test tests/f04/*.test.mjs` **121/121** (8/8) and
  **`B-02-06` CLOSED** (the 120/120 closure condition satisfied and exceeded by the allowed
  stricter test). Plus the F05 note rulings: `Plan.version` has no upper bound and the
  `peakKm`/`stepKm` progression bounds are PM defaults **confirmed in force** → `B-02-10`;
  `PlannedTarget` reaching the barrel as a type accepted as-is; the F05 plain-bounded free-text
  fields → `B-02-08` extended; structure-only template validation confirmed with the Phase 4
  `parseTemplate` boundary pinned from both sides.

## What Exists (Phase 01, approved)

- Root pnpm workspace (11 root scripts, exact texts fixed by the Phase 01 plan), eslint,
  prettier, root `vitest.config.ts` (`apps/*` + `packages/*` projects), `db/migrations/README.md`.
- Six `packages/*` placeholder packages (`PACKAGE_NAME` stub + one test each) — Phase 02
  replaces the `packages/shared` and `packages/storage` stubs.
- `apps/api` (`@coach/api`): Hono Worker, only `GET /api/health` →
  `{"status":"ok","service":"coach-api"}`, D1 binding `env.DB` with placeholder id, no
  logging/CORS/auth.
- `apps/web` (`@coach/web`): Vite + React 19 + Tailwind v4 + react-router 7, routes `/`,
  `/plan`, `/reviews`, `/settings`, `*`; `AppShell` nav; zod health client + `/api` dev
  proxy; PWA (manifest, 192/512 icons, `sw.js`, `/api/` `NetworkOnly`, precache 7 entries /
  347.71 KiB); dev-only `LoadDemoProfileStub` (absent from `dist/**`).
- `scripts/test-e2e-placeholder.mjs` + root `README.md` (the F07 contract: 11 documented
  root scripts, ordering, prerequisites wording, owner-only deploy boundary, Phase 9 e2e
  statement).
- Phase 01 QA regression: **506/506** (`tests/f01` 71, f02 38, f03 76, f04 120, f05 89, f06
  56, f07 56) from a fresh clone at `dcc4404`; `pnpm test` 21 files / 202 tests ×4 `NODE_ENV`.

## Phase 02 (in_progress)

- **F01 — ACCEPT (rework loop 0).** `packages/shared` now exports `RECORD_SCHEMA_VERSION` /
  `recordBaseShape`, `ulidSchema` / `isUlid` / `createUlid`, `isoDateTimeSchema` /
  `localDateSchema` / `weekdaySchema` / `hhmmSchema`, `stripControlChars` / `safeTextSchema`
  (`ULID_LENGTH` also exported), declares `zod ^4.6.7`, and `src/index.ts` is a pure barrel of
  the four modules; the DR-22 ignore lines are in `.gitignore`, `eslint.config.js` and
  `.prettierignore`. Evidence: `pnpm test` **25 files / 339 tests** ×4 `NODE_ENV`,
  `pnpm typecheck` **8** `Done`, `pnpm build` = Phase 01 baseline, `tests/f01` **75/75**, QA
  suites **206 + 33**. F01 is **uncommitted** → `B-02-02`.
- **F02 — ACCEPT (rework loop 0).** `packages/shared` now also exports `paceSecPerKm`,
  `formatPace`, `parsePace` (`units/pace.ts`), `formatDuration`, `parseDuration`
  (`units/duration.ts`), `isValidLocalDate`, `toLocalDate` (`date/local-date.ts`),
  `mondayOfWeek`, `weeksBetween` (`date/week.ts`); barrel = 8 relative re-exports; colocated
  tests for the package 138 → 329 (+191: 65 pace, 49 duration, 5 barrel, 50 local-date,
  22 week). Evidence:
  `pnpm test` **30 files / 530 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`,
  `pnpm build` = pinned baseline, `tests/f01` **75/75**, QA suites **312 + 11** (518 across
  `tests/phase-02`), 5/5 mutation controls killed, four host `TZ` values identical. F02 is
  **uncommitted** → `B-02-03`.
- **F03 — ACCEPT (rework loop 0).** `packages/shared` now also exports `goalSchema` / `Goal`,
  `runResultSchema` / `RunResult`, **`injuryHistorySchema`** (the single
  `none|minor|recurring` enum F06 reuses), `fitnessProfileSchema` / `FitnessProfile`
  (`domain/profile.ts`), `userSettingsSchema` / `UserSettings` and
  `DEFAULT_AI_MONTHLY_CALL_BUDGET = 20` (`domain/settings.ts`); the barrel is 11 relative
  re-exports. All three are `z.strictObject` at every level, spread `recordBaseShape` where a
  record is required, import only `zod` + relative F01 modules, and carry no `.default()`, no
  credential field, no clock/randomness/I-O. `RunResult` has **no** envelope; `UserSettings`
  stores no secret (the device-only AI key arrives in Phase 21). Colocated tests: 77 new
  (goal 20, profile 30, settings 27; package 329 → 406). Evidence: `pnpm test` **33 files /
  607 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline,
  `tests/f01` **75/75**, QA suites **401 + 20** (`tests/phase-02` **919** Vitest + 64
  `node --test`), 9/9 mutation controls killed. QA guard extensions confirmed (**DR-25**); six
  QA notes ruled (1-2 → `B-02-05`, 3-6 as-is); F04 card QA-owned guard line amended
  (25 → 29 files, 27 → 34 barrel symbols). F03 is **uncommitted** → `B-02-04`.
- **F04 — ACCEPT (rework loop 0).** `packages/shared` now also exports `activityLapSchema` /
  `ActivityLap`, `activitySchema` / `Activity` (`domain/activity.ts`), `strengthTemplateSchema`
  / `StrengthTemplate` (the **single** `'A' | 'B' | 'C'` definition), `strengthSkipReasonSchema`,
  `strengthSetSchema`, `strengthExerciseSchema`, `strengthSessionSchema` / `StrengthSession`
  (`domain/strength.ts`); the barrel is 13 relative re-exports (34 runtime symbols). Both
  modules are `z.strictObject` at every level, spread `recordBaseShape` where a record is
  required, import only `zod` + relative F01 modules, and carry no clock, randomness, `console.`,
  I/O or network; the `source` enum and the shared heart-rate schema stay module-private.
  `Activity` embeds `laps` (≤ 500, may be empty), has the denormalized `localDate`, a
  lowercase-64-hex `fileSha256` and a nullable `note`; `StrengthSession.note` is optional
  (not nullable); `laps`/`sets`/`exercises` ceilings are 500 / 20 / 30. Colocated tests: 83 new
  (activity 37, strength 46; package 406 → 489). Evidence: `pnpm test` **35 files / 690 tests**
  ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline, `tests/f01`
  **75/75**, QA suites **339 + 20** (`tests/phase-02` **1258** Vitest + 84 `node --test`),
  **17/17 mutation controls killed**. QA guard extensions confirmed (**DR-26 A**); `weightKg`
  fractional ruling confirmed; six QA notes ruled; F05 card QA-owned line amended (29 → 33
  files, 34 → 40 barrel symbols, plus the `tests/f04` file for `B-02-06`). F04 is
  **uncommitted** → `B-02-07`; `D-01-F04-1` → `B-02-06` (QA-only DR-14 adaptation authorized,
  **must close before the Phase 02 gate**); `B-02-08` open (non-blocking).
- **F05 — ACCEPT (rework loop 0).** `packages/shared` now also exports `TEMPLATE_SCHEMA_VERSION`
  / `templateSchema` / `Template` (`domain/template.ts`) and `plannedTargetSchema` /
  `PlannedTarget`, `plannedSessionSchema` / `PlannedSession`, `planWeekSchema` / `PlanWeek`,
  `planSchema` / `Plan` (`domain/plan.ts`); the barrel is 15 relative re-exports (40 runtime
  symbols, +6). Both modules are `z.strictObject` at every level (seven template levels incl.
  module-private helpers), `planSchema` spreads `recordBaseShape`, `plannedSessionSchema`
  imports `strengthTemplateSchema` from `domain/strength.ts` (no second `'A'|'B'|'C'` literal),
  imports are `zod` + relative F01/F04 modules only, and there is no clock, randomness,
  `console.`, I/O, network, `eval` or `Function(`. `Template` is a **document** (slug `id`, no
  timestamps) validated **structurally only** — pace grammar, `distanceKm` tokens, expressions,
  fraction sums, `phase` cross-references and the 256 KB limit are Phase 4 `parseTemplate` work.
  `PlannedSession.id` is a ULID and `strengthTemplate` is non-null exactly when
  `slot === 'strength'`; `Plan` stores **no** session status and **no** planner warnings.
  Colocated tests: 82 new (template 35, plan 47; package 489 → 571). Evidence: `pnpm test`
  **37 files / 772 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned
  baseline, `tests/f01` **75/75**, `tests/f04` **121/121**, QA suites **326 + 23**
  (`tests/phase-02` **1584** Vitest + **107** `node --test`), **16 mutants / 17 kills**. QA guard
  adaptations confirmed (**DR-27 A**) and **`B-02-06` CLOSED**; six notes ruled (1-2 →
  `B-02-10`, 4 → `B-02-08` extended, 3/5/6 as-is); F06 card QA-owned line amended (33 → 39
  files, 40 → 48 barrel symbols). F05 is **uncommitted** → `B-02-09`; `B-02-10` open
  (non-blocking).

## Open Backlog

**`B-02-06` — CLOSED at the F05 gate** — `D-01-F04-1`: the Phase-01
`tests/f04/dependency-contract.test.mjs` lockfile-importer guard required every `packages/*`
importer to be `{}` and was red since F01 added `zod` to `packages/shared` (DR-14). The
authorized QA-only, scoping-only adaptation (DR-26 B) landed at F05 QA: per-package membership
check kept, `packages/shared` exactly `zod` **plus** the allowed stricter same-resolved-version
assertion, the other five importers `{}` → `node --test tests/f04/*.test.mjs` **121/121** (8/8;
the 120/120 (7/7) closure condition satisfied and exceeded, no test lost). Recorded as
**DR-27 A**.
**New: `B-02-09` (open, must close before the Phase 02 gate)** — Phase 02 F05 is uncommitted at
gate time (branch `phase-02-shared-schemas` + uncommitted F05 working tree); the orchestrator
commit (`phase-02: template, plan and planned session schemas [F05]`, **explicit paths only**,
never `git add -A`) is authorized, then QA re-runs a fresh `git clone` at that commit
(`pnpm test` **37 files / 772 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build`
= pinned baseline, `tests/f01` **75/75**, `tests/f04` **121/121**, `tests/f02`…`tests/f07`, QA
Phase 02 suites **1584** Vitest + **107** `node --test`). One clone covers
`B-02-02`/`B-02-03`/`B-02-04`/`B-02-07` too if F01–F05 are committed together.
**New: `B-02-10` (open, non-blocking)** — `Plan.version` has no upper bound (literal REQ-F05-6
`integer ≥ 1`) and the `progression.*.peakKm`/`stepKm` bounds are PM defaults (DR-27 C); the
Phase 4 planner card (`generatePlan`/`rebaselinePlan`) decides whether to add a ceiling or
narrow the progression bounds.
**New: `B-02-07` (open, must close before the Phase 02 gate)** — Phase 02 F04 is uncommitted at
gate time (branch at `95731a9` + uncommitted F04 working tree); the orchestrator commit
(`phase-02: activity and strength session schemas [F04]`, **explicit paths only**, never
`git add -A`) is authorized, then QA re-runs a fresh `git clone` at that commit (`pnpm test`
**35 files / 690 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned
baseline, `tests/f01` **75/75**, `tests/f04` **121/121**, `tests/f02`…`tests/f07`, QA Phase 02
suites **1258** Vitest + **84** `node --test`). One clone covers `B-02-02`/`B-02-03`/`B-02-04`
too if F01–F04 are committed together.
**`B-02-08` (open, non-blocking; extended at the F05 gate)** — `StrengthExercise.exerciseId`/
`name` **and** the F05 plain-bounded free-text fields (`Template.name`/`author`, session
`kind`/`phase`, segment `type`/`pace`/`startKm`, test `label`, `PlannedSession.title`/`kind`/
`templateSessionId`, `Plan.templateId`/`inputHash`, `PlannedTarget.label`) carry no
control-character stripping (literal card contracts); the **F09** review schema card and the
Phase 4 `parseTemplate` card decide whether a template-sourced string must go through
`safeTextSchema`. Security is proven by the verbatim round-trip tests, not escaping. The UI must
render all of it as text regardless.

**New: `B-02-04` (open)** — Phase 02 F03 is uncommitted at gate time (branch at `716c708` +
uncommitted F03 working tree); the orchestrator commit
(`phase-02: goal, fitness profile and user settings schemas [F03]`, **explicit paths only**,
never `git add -A`) is authorized, then QA re-runs a fresh `git clone` at that commit
(`pnpm test` **33 files / 607 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build`
= pinned baseline, `tests/f01` **75/75**, `tests/f02`…`tests/f07` 435 (510 with `tests/f01`),
QA Phase 02 suites **919** Vitest + **64** `node --test`). **Must close before the Phase 02
gate**; one clone covers `B-02-02`/`B-02-03` too if F01/F02/F03 are committed together.
**`B-02-05` (open, non-blocking)** — `ai.provider`/`ai.model` accept `''` and control
characters; `UserSettings.timezone` is a bounded string with no IANA validation (both the
literal F03/DR-18 contract, DR-25 C). The Settings UI card (Phase 9) must trim/validate
`timezone`; the Settings UI / AI-provider card (Phase 21) decides `safeTextSchema`-style
stripping + a minimum length. No Phase 2 action.
**`B-02-03` (open)** — Phase 02 F02 is uncommitted at gate time (branch at `e1eae9e` +
uncommitted F02 working tree); the orchestrator commit
(`phase-02: unit helpers and date helpers [F02]`, **explicit paths only**, never
`git add -A`) is authorized, then QA re-runs a fresh `git clone` at that commit
(`pnpm test` 30 files / 530 tests ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` =
pinned baseline, `tests/f01` **75/75**, `tests/f02`…`tests/f07` 435 (510 with `tests/f01`),
QA Phase 02 suites **518** + 44 `node --test`, F02 suite 312 under four host `TZ` values).
**Must close before the Phase 02 gate**; one clone covers `B-02-02` too if F01 and F02 are
committed together.
**`B-02-02` (open)** — Phase 02 F01 is uncommitted at gate time; the orchestrator commit
(`phase-02: record envelope, ULID, primitives, untrusted text [F01]`, **explicit paths only**,
never `git add -A`) is authorized, then QA re-runs a fresh `git clone` at that commit
(`pnpm test` 25 files / 339 tests ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` =
Phase 01 baseline, `tests/f01` **75/75**, QA suites 206 + 33).
**Must close before the Phase 02 gate.**
**Closed at the F01 gate:** `B-02-01` (DR-22 — three one-line ignores; `pnpm lint` and
`pnpm format:check` exit 0 with the cache present; the cache was never deleted or edited;
`.openidea/` untouched) and `B-01-01` (DR-20 — QA-owned workspace guard in
`tests/f01/workspace-contract.test.mjs`; `pnpm typecheck` prints **8** `Done`).
`B-01-03`/`B-01-05`/`B-01-09`/`B-01-10`/`B-01-15`
(observations), `B-01-13` (icon generator script — later card). All `B-01-*` items other
than those are closed.

## Rules to Carry Forward

- Standing gate checks: `pnpm typecheck` must print **8** `Done` lines (`B-01-01`), and
  `pnpm test` from the repo root must pass with **`NODE_ENV` unset, `development`, `test` and
  `NODE_ENV=production`** (`B-01-15`, DR-12 B rule 5).
- Dependency rule: nothing outside DR-06/DR-09 **as amended by DR-14** without a new PM
  record. Playwright arrives in Phase 9 (DR-13 C); `zod/mini` is not approved.
- Feature cards list every earlier-owned guard they invalidate (`tests/f01/**` for F01 and
  F10, `README.md` + `tests/f07/**` for F11, and later `apps/web/src/source-scan.test.ts` /
  `routes/pages.test.tsx` per DR-10 / DR-12 B). A missing guard file in Allowed Files was the
  root cause of `D-01-F06-1`.
- **F02 QA must extend the `tests/f01` `packages/shared` `src` file-set pin** — DONE at F02
  (recursive exact 19-file set) — and the **exact barrel-symbol pin** in
  `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (DR-14 "extended per feature",
  DR-24 A). **DONE again at F03** (25-file set; 27-symbol barrel; **DR-25**), **again at F04**
  (29-file set; 34-symbol barrel; **DR-26 A**) and **again at F05** (33-file set; 40-symbol
  barrel; the `tests/f04` DR-14 adaptation closed `B-02-06`; **DR-27 A**). **F06 QA repeats
  both** for `domain/{advice,adjustment,agent}{,.test}.ts` (33 → **39** files) and the eight
  REQ-F06-9 runtime symbols (40 → **48**) — both files are named in the F06 card's amended
  "QA-owned only" line; no further `tests/f04` action. Unknown-key strict-object assertions use
  the parent path + `issue.keys` + `issue.message` convention (DR-25 B), never the key's own
  path.
- The shared barrel/binding test lives at `packages/shared/src/units/barrel.test.ts` (F02,
  pinned by name). A feature that wants it edited must list it in Allowed Files explicitly
  (`D-01-F06-1` class); F03 puts its own barrel assertions in a `domain/*.test.ts` file.
- QA never weakens an assertion; PM confirms every guard adaptation in writing (DR-10).
- Agents never deploy and never run `deploy:api`/`deploy:web`; the only wrangler subcommand
  allowed is `wrangler deploy --dry-run` (not needed in Phase 02).
- `OWNER_APPROVED.md` is written only by the owner. Phase 02 has none; the phase stops at
  `awaiting_owner` after F11 and the phase report.
- Phase 02 is pure data code: no network, no UI, no Dexie, no secrets, no training data
  leaving the device.
