# Active Context

- Stage: **Phase 02 (roadmap phase 2 of 23) — in_progress.** Phase 01 is closed and approved
  (`docs/reports/phase-01/OWNER_APPROVED.md`, 2026-12-15, "Approved. Continue to next phase.");
  branch `phase-02-shared-schemas` was created from `integration` after that approval.
- Current feature: **F03 — `Goal`, `FitnessProfile` (+ `RunResult`), `UserSettings` schemas.**
  Card: `docs/reports/phase-02/features/F03-goal-profile-settings-schemas.md`. Rework loop: 0.
  **Next action: developer builds F03** (`packages/shared/src/domain/{goal,profile,settings}.ts`
  + the barrel) → QA verifies (`tests/phase-02/f03-*/**`, DR-21; F03 QA also extends the
  `tests/f01` `packages/shared` `src` pin and the exact barrel-symbol pin, DR-14 / DR-24) → PM
  gate. **F02 is ACCEPT (rework loop 0)** — gate:
  `docs/reports/phase-02/features/F02-units-and-date-helpers-gate.md`. F02 evidence: QA
  **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor, 11/11 ACs PASS; `tests/f01` **75/75**,
  QA suites **312 + 11** (`tests/phase-02` total 518), `pnpm test` **30 files / 530 tests** ×4
  `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline — working-tree
  evidence only (F02 uncommitted → `B-02-03`).
- Phase 02 feature order: **F01, F02, F03, F04, F05, F06, F07, F08, F09, F10, F11** — eleven
  cards written; **F01 and F02 accepted**, F03 current, the other eight planned. `state.md`:
  `docs/reports/phase-02/state.md`; plan: `docs/reports/phase-02/plan.md`.
  - F01 record envelope, ULID, primitives, untrusted text (+ `zod` in `packages/shared`, F01
    guard adaptation, `B-01-01` guard) — **ACCEPT (rework loop 0)**, `tests/f01` 75/75, QA
    suites 206 + 33, `B-01-01` and `B-02-01` closed
  - F02 unit helpers (`paceSecPerKm`, `formatPace`, `parsePace`, `formatDuration`,
    `parseDuration`) + date helpers (`isValidLocalDate`, `toLocalDate`, `mondayOfWeek`,
    `weeksBetween`) — **ACCEPT (rework loop 0)**, `tests/f01` 75/75, QA suites 312 + 11,
    `pnpm test` 30 files / 530 tests ×4 `NODE_ENV`, DR-24, `B-02-03` open
  - F03 `Goal`, `FitnessProfile` (+ `RunResult`), `UserSettings` — current
  - F04 `Activity` (+ `ActivityLap`), `StrengthSession` (+ sets/exercises, the single
    `strengthTemplateSchema`)
  - F05 `Template`, `Plan` (+ `PlanWeek`), `PlannedSession`
  - F06 `Advice`, `Adjustment`, `AgentSnapshot`, `AgentOutput`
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

## Open Backlog

**New: `B-02-03` (open)** — Phase 02 F02 is uncommitted at gate time (branch at `e1eae9e` +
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
  DR-24 A). **F03 QA repeats both extensions** for `domain/{goal,profile,settings}.ts` + their
  colocated tests and the new barrel symbols; the F03 card's "QA-owned only" line authorizes it.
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
