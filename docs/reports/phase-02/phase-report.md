# Phase 02 Report — Shared schemas, units, storage contracts + review enums/schemas

## Summary

Phase 02 delivered the two real data packages of the M1 foundation, with no UI, network, storage
runtime, secret or external service (By decision, **DR-03**, the Review 7A Dexie tables, the
upgrade function and the export/import round-trip belong to Phase 5; template grammar/semantics
belong to the Phase 4 `parseTemplate` card):

- **`packages/shared`** (51 files under `src`, **103** runtime barrel symbols, `zod ^4.6.7` only
  — DR-14): record envelope + in-house pure ULID + date/weekday/local-date/time primitives +
  untrusted-text schema; pace/duration and date helpers; the twelve v2 record schemas
  (`Goal`, `FitnessProfile` (+ `RunResult`), `UserSettings`, `Activity` (+ `ActivityLap`),
  `StrengthSession`, `Template`, `Plan` (+ `PlanWeek`, `PlannedSession`, `PlannedTarget`),
  `Advice`, `Adjustment`, `AgentSnapshot`, `AgentOutput`); the Review 7A review enums as
  versioned constants + one English translation file; `REVIEW_CONFIG`, `derivePainLevel`,
  `computeLateByHours`, `isLateReview`; the six Review §5 review schemas (`PainEntry`,
  `RunReview`, `StrengthExerciseReview`, `StrengthReview`, `NextDayFollowUp`, `WeeklyReview`).
- **`packages/storage`** (8 files, 4 colocated test files, dependency-free — DR-16):
  `StorageAdapter` (the seven contracted operations, both `read` overloads), `CollectionName`
  (`COLLECTION_NAMES` = the nine Phase 4 collections) and `mergeRecords` (pure, deterministic
  last-writer-wins by `updatedAt`, tombstones kept, tie → tombstone then `local`, code-unit sort,
  no input mutation).
- **`README.md`** refreshed for Phase 2 in the three permitted regions only (F11).
- QA: `tests/phase-02/fNN-*/**` (47 Vitest files / **2371** tests, plus **15** `node --test`
  guard files / **264** tests) written from the cards, never from the implementation, with
  mutation controls in a throwaway copy for every feature.

All eleven features were gated **ACCEPT**; **F08 used rework loop 1** (round 1 SEND BACK on
`D-01-F08-1` — `computeLateByHours` accepted calendar-impossible instants through V8 `Date.parse`
rollover — fixed in rework 1 inside `review/late.ts` only, closed with the delivered test
flipping PASS **unedited**). QA's full phase regression at committed HEAD
`1984cef072eeff01b86b13ccc9ec934a04e5bee1` (branch `phase-02-shared-schemas`) is **PASS**, **0
defects**. Phase 02 records: DR-14 … DR-36. Phase 02 status: **awaiting_owner**.

## Features Accepted

| Feature | Gate | Evidence (fresh clone at `1984cef` unless noted) |
|---|---|---|
| F01 — record envelope, ULID, primitives, untrusted text (+ `zod ^4.6.7` in `packages/shared`, `tests/f01` guard adaptation, `B-01-01` guard, DR-22 `.vite` ignores) | **ACCEPT**, rework loop 0 (`features/F01-record-envelope-and-ulid-gate.md`) | 18/18 ACs PASS; QA PASS WITH NOTES, 0 defects; feature-era: `tests/f01` 75/75, QA 206 Vitest + 33 `node --test`, `pnpm test` 25 files / 339 tests ×4 `NODE_ENV`; closed `B-01-01`, `B-02-01` |
| F02 — unit helpers (`paceSecPerKm`, `formatPace`, `parsePace`, `formatDuration`, `parseDuration`) + date helpers (`isValidLocalDate`, `toLocalDate`, `mondayOfWeek`, `weeksBetween`) | **ACCEPT**, 0 (`features/F02-units-and-date-helpers-gate.md`) | 11/11 ACs PASS; 0 defects; feature-era: `tests/f01` 75/75, QA 312 + 11, `pnpm test` 30 files / 530 tests; F02 suite **312 ×4 host `TZ`** (`UTC`, `America/Adak`, `Pacific/Kiritimati`, `Asia/Jakarta`) |
| F03 — `Goal`, `FitnessProfile` (+ `RunResult`), `UserSettings` | **ACCEPT**, 0 (`features/F03-goal-profile-settings-schemas-gate.md`) | 9/9 ACs PASS; 0 defects, 9/9 mutants killed; feature-era: QA 401 + 20, `pnpm test` 33 files / 607 tests |
| F04 — `Activity` (+ `ActivityLap`), `StrengthSession` (+ sets/exercises, the single `strengthTemplateSchema`) | **ACCEPT**, 0 (`features/F04-activity-and-strength-schemas-gate.md`) | 10/10 ACs PASS; 1 minor `D-01-F04-1` (pre-existing Phase-01 `tests/f04` guard → `B-02-06`, closed in F05); 17/17 mutants; `weightKg` fractional ruling confirmed |
| F05 — `Template`, `Plan` (+ `PlanWeek`, `PlannedSession`, `PlannedTarget`) | **ACCEPT**, 0 (`features/F05-template-plan-session-schemas-gate.md`) | 9/9 ACs PASS; 0 defects; 16 mutants / 17 kills; **`B-02-06` CLOSED** (`tests/f04` 121/121); structure-only template validation confirmed (grammar → Phase 4) |
| F06 — `Advice`, `Adjustment`, `AgentSnapshot`, `AgentOutput` | **ACCEPT**, 0 (`features/F06-advice-adjustment-agent-schemas-gate.md`) | 10/10 ACs PASS; 0 defects, 21 mutants / 21 kills; single `proposedAdjustmentSchema`, required `AgentOutput.schemaVersion: 1`, `safeTextSchema` on every AI-facing string, no envelope on either document |
| F07 — review enums (versioned constants) + English translation file | **ACCEPT**, 0 (`features/F07-review-enums-and-translation-gate.md`) | 9/9 ACs PASS; 0 defects, 18 mutants / 18 kills; frozen `REVIEW_ENUMS`, 17 contracted translation maps, `other.tip === null`; `REVIEW_ENUMS.feltStrength === FELT_STRENGTH_IDS` ruled |
| F08 — `REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours`, `isLateReview` | **ACCEPT at rework loop 1** — round 2 (`features/F08-review-config-pain-late-helpers-gate.md`) | Round 1 SEND BACK on `D-01-F08-1`; rework 1 (`review/late.ts` module-local calendar/time-of-day bounds, no F01 import, no new export/file/signature, accepted grammar un-narrowed — 0 of 7,704 valid instants lost) → **`D-01-F08-1` CLOSED**, 8/8 ACs PASS, 0 defects, 114 Vitest + 26 `node --test`; **`B-02-14` CLOSED** |
| F09 — review schemas (`PainEntry`, `RunReview`, `StrengthExerciseReview`, `StrengthReview`, `NextDayFollowUp`, `WeeklyReview`) | **ACCEPT**, 0 (`features/F09-review-schemas-gate.md`) | 14/14 ACs PASS; 1 minor `D-01-F09-1` (pre-existing F02 guard → `B-02-17`, closed in F10); 9/9 mutants killed (incl. 3 guard mutants); `painLevel === derivePainLevel(pain)` delegated to F08, not re-implemented |
| F10 — `packages/storage`: `StorageAdapter`, `CollectionName`, `mergeRecords` | **ACCEPT**, 0 (`features/F10-storage-adapter-and-merge-gate.md`) | 10/10 ACs PASS; **0 blocker / 0 major / 0 minor**; 14 mutants / 14 killed; `packages/storage` 4 files / 51 tests, dependency-free; **`B-02-17` CLOSED** |
| F11 — `README.md` Phase 2 refresh (layout + what-exists lists only) | **ACCEPT**, 0 (`features/F11-readme-phase2-refresh-gate.md`) | 6/6 ACs PASS; 1 minor `D-01-F11-1` (pre-existing QA-owned F01 guard → `B-02-20`, fixed in the gate commit `1984cef`); README diff `21 11`, `tests/f07` 56/56 with `tests/**` untouched; F11 QA 19/19 with 0 `not ok` |

Open defects across the phase: **none** — 0 blocker, 0 major, 0 minor. All twelve follow-up
items are **closed** (see below).

## Commands / Regression

QA's full phase regression: `docs/reports/phase-02/phase-regression-report.md` (verdict **PASS**,
0 defects). Environment: clean clone (`git clone --no-hardlinks`, outside the repo) at
`1984cef072eeff01b86b13ccc9ec934a04e5bee1`, branch `phase-02-shared-schemas`; clone
`git status --porcelain` **0 lines before and after every command**; Node v22.19.0, pnpm 10.18.0.

| Command | Result | Excerpt |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (0) | `Packages: +588` … `Done in 4.3s`; re-run `Lockfile is up to date` / `Already up to date`; only the expected `Ignored build scripts: esbuild, workerd.` notice |
| `pnpm lint` | PASS (0) | `> eslint .` — no findings |
| `pnpm typecheck` | PASS (0) | `Scope: 8 of 9 workspace projects`; **8** `… typecheck: Done` lines |
| `pnpm test` ×4 `NODE_ENV` (unset, `development`, `test`, `production`) | PASS (0) each | `Test Files 49 passed (49)` / `Tests 1140 passed (1140)` in all four |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (0) | `dist/index.html 0.57 kB`, `CSS 7.22 kB │ gzip 2.29 kB`, `JS 348.14 kB │ gzip 108.18 kB`, `PWA v2.0.0`, `precache 7 entries (347.71 KiB)` — the pinned baseline |
| `pnpm test:e2e` | PASS (0) | one line: `test:e2e placeholder: … Real browser e2e coverage (Playwright) arrives in Phase 9 … No tests were run and no results are reported.` |
| `pnpm --filter @coach/api exec wrangler deploy --dry-run` | PASS (0) | `⛅️ wrangler 4.173.1` / `Total Upload: 63.35 KiB / gzip: 16.08 KiB` / `env.DB (coach-app-db)  D1 Database` / `--dry-run: exiting now.` (no deploy) |
| `node --test tests/f01/*.test.mjs` | PASS | `# tests 76 # pass 76 # fail 0`; `not ok`: **0** |
| `node --test tests/f02..f07/*.test.mjs` | PASS | 38 / 76 / 121 / 89 / 56 / 56 — **all 7 suites 512/512**, `not ok`: **0** |
| `node --test tests/phase-02/f*/*.test.mjs` ×3 | PASS (0) | every run `# tests 264 # pass 264 # fail 0 # skipped 0 # todo 0`; `not ok` lines: **0** (×3 identical; 15 files, incl. `f01-vite-ignore-config` **14/14** and `f02-source-scan` **14/14**) |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` ×3 (isolated) | PASS (0) | every run `Test Files 47 passed (47)` / `Tests 2371 passed (2371)`; a fourth run under `NODE_ENV=production` matched |
| `pnpm exec vitest run packages/shared/src` / `packages/storage/src` | PASS (0) | `26 files / 889 tests` and `4 files / 51 tests` |
| F02 timezone matrix (`TZ=UTC｜America/Adak｜Pacific/Kiritimati｜Asia/Jakarta`) | PASS (0) | `tests/f02` `38/38` ×4 and the F02 Vitest suite `312/312` ×4 — no host-`TZ` leakage |
| Independent QA probe (spec-derived, scratchpad) ×4 `TZ` | PASS | `PROBE SUMMARY: pass=213 fail=0` under four host timezones |

Per-layer totals (measured at `1984cef`):

- **Phase 01 durable suites: 512/512** — `tests/f01` 76, `f02` 38, `f03` 76, `f04` 121, `f05` 89,
  `f06` 56, `f07` 56. The two deltas against the feature-era expectations are PM-accepted,
  *stricter* guard adaptations (`tests/f01` 75 → 76; `tests/f04` 120 → 121) — nothing removed.
- **Phase 02 QA `node --test` guards: 264/264** (15 files) with **zero `not ok`** lines, ×3
  identical.
- **Phase 02 QA Vitest acceptance runner: 47 files / 2371 tests**, isolated ×3 + production — the
  per-suite split `206 / 312 / 401 / 339 / 326 / 132 / 165 / 114 / 296 / 80`.
- **Pins held at HEAD:** `packages/shared/src` **51** files; barrel exact surface **103** symbols;
  `packages/storage/src` flat **8** files; `packages/storage` 4 files / 51 tests.
- **Cleanliness:** 12 Phase 02 commits `e1eae9e … 1984cef` (194 files, `+54782/−189`), none
  containing `.vite/`, `.openidea/` or `taste.md`; no `.env`/`.dev.vars`/`dist/` tracked; tracked
  secret scan empty; no skipped/focused/todo test anywhere; only `zod 4.6.7` in the two
  allowlisted importers (`apps/web`, `packages/shared`), other five `packages/*` importers `{}`.
- **Acceptance criteria:** every `COACH_APP_BUILD_PLAN_V2.md` Phase 1 criterion (P1-1…P1-6) and
  Review 7A criterion (7A-1…7A-6) PASS; 7A-7 (storage round-trip incl. export/import) is
  **N/A by DR-03** (deferred to Phase 5, not a Phase 2 gap).

## Known Issues / Backlog

**Closed on this regression evidence (12 items):** `B-02-02`, `B-02-03`, `B-02-04`, `B-02-07`,
`B-02-09`, `B-02-11`, `B-02-13`, `B-02-15`, `B-02-16`, `B-02-19` (each "feature uncommitted at gate
time" → commit + fresh-clone re-check), `B-02-20` (`D-01-F11-1` guard fix) and `B-02-21` (F11
commit + fresh-clone re-check). Earlier closures stay closed: `B-01-01` (DR-20 guard), `B-02-01`
(DR-22 ignores), `B-02-06` (DR-26 B `tests/f04` adaptation), `B-02-14` (`feltStrength` pin),
`B-02-17` (the `it.each` → `for` fix). See **DR-36 C**.

**Open, non-blocking (6 items — each assigned to a later phase's card, none waived):**

- `B-02-05` — `ai.provider`/`ai.model` accept `''` and control characters; `UserSettings.timezone`
  has no IANA validation (literal F03/DR-18 contract). Owner: Phase 9 Settings UI card (must
  trim/validate `timezone`) and the Phase 21 AI-provider card.
- `B-02-08` — plain bounded free-text fields with no control-character stripping:
  `StrengthExercise.exerciseId`/`name`, the F05 `Template`/`PlannedSession`/`Plan`/`PlannedTarget`
  label fields, and the F06 `Adjustment.params` string values. Owner: Phase 4 `parseTemplate`
  card and the Phase 8 diff/undo UI (must render as text); F09 already decided its own fields.
- `B-02-10` — `Plan.version` has no upper bound (literal REQ-F05-6 `integer ≥ 1`) and
  `progression.*.peakKm`/`stepKm` bounds are PM defaults. Owner: Phase 4 planner card.
- `B-02-12` — duplicated module-private enum literals in the F06 modules (a DR-17 deviation
  forced by the exact barrel pin). Owner: Phase 8 rule-engine card.
- `B-02-18` — `mergeRecords` instant-grammar leniency (`YYYY-MM-DDTHH:MMZ` accepted) and
  millisecond resolution. Owner: Phase 5 local-adapter card and Phase 13 Drive-sync card.
- `B-02-22` — two 10,000-case property suites can time out at the Vitest 5 s default under
  concurrent load. Mitigation already applied: the Phase 02 Vitest runner is run **isolated**
  (DR-35 C). A QA-owned `testTimeout` bump is a candidate later card.

**Regression notes N-R-01…N-R-08 (QA):** all accepted, no action — ruled in **DR-36 D**.

**Owner awareness (no escalation, recommended defaults already in force — DR-36 F / `OA-05`):**
the DR-18 field-level contract defaults the build plan is silent on (incl. the **required**
`AgentOutput.schemaVersion: 1` and the `Template` slug `id` instead of a ULID record); the DR-20
`B-01-01` disposition (no root script change, QA-owned guard); the DR-22 three-line root-config
ignore amendment (`.gitignore` `.vite/`, `eslint.config.js` `'**/.vite/**'`, `.prettierignore`
`.vite/`); the DR-14 dependency amendment (`zod ^4.6.7` in `packages/shared` only).

## Owner Review Checklist

- [ ] branch reviewed (`phase-02-shared-schemas` at `1984cef`: 12 commits `e1eae9e … 1984cef`,
      `packages/shared/src` 51 files, `packages/storage/src` 8 files, `tests/phase-02/**`,
      `README.md`)
- [ ] reports reviewed: `docs/reports/phase-02/phase-gate.md`, this report,
      `docs/reports/phase-02/phase-regression-report.md`, `plan.md`, `state.md`, the eleven
      feature gates (`features/F01…F11-*-gate.md`), `docs/reports/backlog.md`,
      `docs/reports/decisions.md` (DR-14…DR-36)
- [ ] `OA-05` answered: confirm or override the recorded Phase 02 contract defaults (DR-18
      field-level defaults incl. required `AgentOutput.schemaVersion: 1`; DR-20; DR-22; DR-14)
- [ ] approve (write `docs/reports/phase-02/OWNER_APPROVED.md`) or reject with notes
      (`docs/reports/owner-feedback.md`)

No new manual browser check is required for Phase 02: it is pure data code — no network, no UI,
no Dexie, no secrets, no training data leaving the device. `OA-01`, `OA-02` and `OA-03` were
discharged at the Phase 01 review; `OA-04` (hosting target / real D1 id) stays open for Phase 12.

**No `OWNER_APPROVED.md` exists for Phase 02 and PM never writes one. No merge, no tag.**
`m1-ready` becomes eligible only after Phase 11 owner approval. Phase 03 will not start until
`docs/reports/phase-02/OWNER_APPROVED.md` exists.
