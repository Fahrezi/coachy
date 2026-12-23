# F02 Test Report

## Scope

F02 — rules R01–R14 (`docs/reports/phase-08/features/F02-rules-r01-r14.md`, REQ-F02-1..12,
AC-F02-1..7, DR-95..100). QA verified the delivered `packages/coach-engine/src/rules/**` on branch
`phase-08-engine` in two rounds:

- **Round 1 (initial verification)** — **FAIL**, 0 blocker / 2 major / 0 minor (`D-08-F02-1`,
  `D-08-F02-2`, both production defects in `rule-helpers.ts`); gate **SEND BACK**, rework loop 1
  (`docs/reports/phase-08/features/F02-rules-r01-r14-gate.md`, DR-101), instructions **R-01**
  (kind-first session classifier) and **R-02** (R10 follow-up linked through the planned session
  id).
- **Round 2 (this re-verification)** — re-verified developer rework 1. Both defects **closed**;
  **PASS**, 0 blocker / 0 major / 0 minor.

QA wrote only QA-owned files: `tests/phase-08/f02-r01-r14/**`, the pre-authorized F01 pin extension
(`tests/f01/workspace-contract.test.mjs`), and this report. **No production, config, root-config, PM
or dev-owned file was edited by QA**; no git write, deploy, secret, install/save, `.openidea/` or
`.commandcode/taste/` write; no mutation testing.

## Environment

- Node 22.19.0, pnpm 10.18.0; fixed injected `now` (`2026-12-07T08:00:00.000Z`), synthetic
  fixtures only; no network, clock or unseeded randomness.
- Caps: **48/50 Vitest acceptance tests** (15 files) and **1/15 `node --test` guard files**
  (22 tests). No mutation testing, no timezone matrix, no fresh clone (phase-end items).

## QA-owned fixes (no weakening)

Both pins were applied in round 1 and accepted at the gate (DR-101); **nothing was edited in round
2** — the developer rework left every QA file byte-identical (mtimes: all
`tests/phase-08/f02-r01-r14/**` ≤ 14:10:26, `tests/f01/workspace-contract.test.mjs` 14:10:43; the
rework edits start at 14:20:37).

1. `tests/phase-08/f02-r01-r14/f02-source-pins.test.mjs` — the purity scan flagged the prose
   phrase `trailing "last 7 days" window.` in a `rule-helpers.ts` doc comment (`window.` regex).
   Added `stripComments()` (keeps string/template literals) so the forbidden-pattern scan reads
   executable source only, plus a positive guard that the stripped file still contains `export`.
   All 19 forbidden patterns and 14 rule files stay unchanged. Before: 21/22 → after: **22/22 ×2**.
2. `tests/f01/workspace-contract.test.mjs` — pre-authorized pin extension only (F02 card
   §"Pre-authorized QA Pins" / DR-96 / DR-98, additive and exact): the coach-engine `src`
   file-set arm replaced "flat 11 files only" with: top-level directories exactly `['rules']`;
   top-level flat files exactly the unchanged 11 F01 files; `src/rules` flat with exactly the 30
   delivered files (14 `rNN-*.ts` + 14 `rNN-*.test.ts` + `rule-helpers.ts` +
   `rule-helpers.test.ts`). Nothing deleted/lowered/skipped; no other arm or file touched.
   Guard 59/59 ×2 (round 1 and round 2).

No lint/format fixes were needed on QA files: `pnpm lint` (root, `eslint .`) exit 0 and `pnpm
format:check` clean in both rounds.

## Acceptance Evidence (final, after rework 1)

| Criterion | Test / command | Result | Evidence |
|---|---|---|---|
| AC-F02-1 | `f02-rule-contract.acceptance.test.ts`, `f02-source-pins.test.mjs` | PASS | 14 modules, exact ids/codes, non-empty plain `why`, `evaluate`, `Rule` from `../types`; rules dir exact 30-file set (unchanged in rework) |
| AC-F02-2 | `pnpm vitest run --project packages/coach-engine` | PASS | 20 files / **101/101** (F01 43 + F02 58; was 90 in round 1, +11 dev regression rows); every rule test ≥ 3 cases |
| AC-F02-3 | 14 per-rule acceptance files | **PASS** (was FAIL) | all 14 rule fixtures trigger and stay silent on the no-trigger fixture; the R04/R06/R12 triggers now pass unedited (R-01) |
| AC-F02-4 | 14 per-rule acceptance files | **PASS** (was FAIL) | R04 trigger + 3-run edge, R06 trigger, R10 follow-up override now green; every other pinned boundary still green (R01 110%, recovery weeks, R04 missing HR, R05 15 s/km, R07 5-day pair, R08 alert, R11 labels, R13 > 10 s/km, R14 56 days) |
| AC-F02-5 | `f02-r10-strength-conflict.acceptance.test.ts` | **PASS** (was FAIL) | follow-up `legSoreness: 1` inside 48 h no longer warns (R-02); `legSoreness: 2` still warns; no follow-up → 48 h assumption warns |
| AC-F02-6 | contract/determinism tests + source pin | PASS | shape, severities, `why`, ≤ 400 plain text, non-mutation, byte-identical repeat output; no clock/random/I/O/DOM/network/logging/`any`/node/zod; thresholds from frozen `RULE_THRESHOLDS` + `ENGINE_CONFIG`; no barrel change, no new barrel symbol |
| AC-F02-7 | pin + root checks | PASS | only `src/rules/` added; barrel 4 runtime + 1 type export unchanged; `install --frozen-lockfile`, `lint`, `format:check`, `typecheck` 8 `Done`, root `test` 131/2707 ×2 `NODE_ENV`, `build` all PASS |

QA acceptance suite: **15 Vitest files, 48 tests** (14 rule files: 13 × 3 + R10 × 6; contract 3);
**1 node guard, 22 tests**. Phase-08 runner: **20 files / 98 tests** (F01 50 + F02 48).

## Rework re-verification (round 2)

### Diff scope audit — inside the gate's rework Allowed Files only

- Production file changed in the rework window: **only**
  `packages/coach-engine/src/rules/rule-helpers.ts` (mtime 14:20:37).
- Dev colocated tests changed in the same window (mtime 14:21:10–14:23:44):
  `rule-helpers.test.ts`, `r02-missed-quality.test.ts`, `r04-easy-hr-high.test.ts`,
  `r05-quality-too-slow.test.ts`, `r06-easy-too-fast.test.ts`, `r10-strength-conflict.test.ts`,
  `r12-easy-trend.test.ts`, `r13-back-to-back.test.ts` — **exactly** the 8 test files the gate
  allowed; `rule-helpers.test.ts` 5 → 8 tests, `r10` 3 → 5 tests, one row each in the other 6
  (+11 rows total, matching 90 → 101 colocated tests).
- **All 14 rule modules (`r01-volume-jump.ts` … `r14-stale-fitness.ts`) untouched** (mtimes
  13:52:45–13:58:21, all before the rework window); they still consume the shared helpers
  (`r02`/`r05`/`r10`/`r13` `isQualitySession`, `r03`/`r13` `isLongSession`, `r04`/`r06`/`r12`
  `classifyActivity`, `r10` `followUpsForStrengthSession` — the only consumer of that helper).
- No other file changed: `src/index.ts` (13:06:41), `src/config.ts` / `types.ts` (13:04:24), the
  F01 pipeline files (13:04–13:10), `packages/shared|fitness|planner|storage`, `apps/**`, `db/`,
  `templates/`, root configs, `pnpm-lock.yaml`, `tests/**` — all pre-rework. `src/rules` still the
  exact 30-file tree (no new file); barrel still 4 runtime exports + the F01 type export block, no
  `./rules/` re-export, no new barrel symbol (`classifySession` is exported from the helper module
  only, as the gate permits). No threshold moved: `RULE_THRESHOLDS` block unchanged at lines 53–89
  (frozen, `ENGINE_CONFIG`-derived where overlapping).

### R-01 closure (`D-08-F02-1`) — kind-first classifier, per DR-101 order

`rule-helpers.ts`:

- `QUALITY_KIND_PATTERN` (lines 42–43) =
  `/(quality|tempo|threshold|interval|repetition|cruise|strides|race|test|time_trial)/i`.
- `classifySession(session)` (lines 396–414) applies over `kind.trim().toLowerCase()`:
  1. `slot === 'strength'` or kind contains `strength` → `'strength'`;
  2. kind contains `long` → `'long'`;
  3. `QUALITY_KIND_PATTERN` → `'quality'`;
  4. kind contains `easy` → `'easy'`;
  5. fallback for an unrecognised kind label only: slot `long` → `'long'`, slot `quality` →
     `'quality'`, else `'easy'`.
- `isQualitySession` = `classifySession(...) === 'quality'`; `isLongSession` =
  `classifySession(...) === 'long'` (lines 416–422).
- `classifyActivity(activity, entries)` (lines 431–452): matched `long`/`quality`/`easy` session →
  that run class; a matched **strength** session is not a run class, so it falls through to the
  note-marker path (`RACE_TEST_MARKER_PATTERN` = `/(race|test|time[_ ]trial)/i` on
  `activity.note` → `'quality'`, else `'easy'`); unmatched activities unchanged.

Observed effect: the built-in template's only easy session (`q-base-strides`,
`{ slot: 'quality', kind: 'easy' }`) now classifies **easy**, never quality, so R04 warns on two
high-HR matched easy runs (and adds the 3-in-3-weeks recovery advice), R06 warns on a fast matched
easy run, R12 emits the 4-week trend info; R02 no longer flags a missed kind-easy session as
`missed_quality`, R05 excludes kind-easy runs from the two consecutive quality runs, R13 stays
silent on a Saturday kind-easy run (kind-quality still warns), R10 no longer targets a kind-easy
planned session; R03 (`isLongSession`) behaviour unchanged. `{quality, 'quality'}` /
`{quality, 'race' | 'test' | 'time_trial'}` stay quality; `isRaceOrTestSession` unchanged.

### R-02 closure (`D-08-F02-2`) — follow-up linked through the planned session id

`followUpsForStrengthSession(context, session)` (lines 582–606):

- **link (a)** `session.plannedSessionId !== null && review.plannedSessionId ===
  session.plannedSessionId` (both name the same planned strength session — the real stored shape);
- **link (b)** fallback, unchanged: `review.plannedSessionId === null` plus the same local `date`
  and the same `template` as the logged session;
- the `review.plannedSessionId === session.id` clause is **removed** — a review carrying the logged
  `StrengthSession.id` does not link;
- downstream unchanged: live reviews only, follow-ups filtered to the linked review ids, sorted by
  date then id, the latest follow-up's `legSoreness` decides (`>= sorenessWarnMin` (2) warns, `< 2`
  suppresses), no linked follow-up → the 48 h assumption warns (R10 module unchanged).

Dev fixture fix accepted: `r10-strength-conflict.test.ts` now gives the logged session the planned
strength session id, `reviewFor(session)` stores that same planned id, plus a negative row that a
review whose `plannedSessionId` is the logged session's own `id` does not link.

### The 5 gate-named red tests — PASS unedited

QA test files were not touched after round 1 (evidence above; content hashes recorded in
"QA test file fingerprints"). Verbose run of the four affected files: `Tests 15 passed (15)`.

| # | Test (round 1: 5 reds) | Round 1 | Round 2 |
|---|---|---|---|
| 1 | `f02-r04-easy-hr-high` › `triggers: two consecutive easy runs above the 150 bpm ceiling → warn` | FAIL | **PASS** |
| 2 | `f02-r04-easy-hr-high` › `edge: exactly at the ceiling, missing maxHr, the default resting HR and a 3-run streak` | FAIL | **PASS** |
| 3 | `f02-r06-easy-too-fast` › `triggers: an easy run at 300 s/km (faster than 305) → warn` | FAIL | **PASS** |
| 4 | `f02-r12-easy-trend` › `triggers: easies in both 14-day windows with a clear drift → one info advice` | FAIL | **PASS** |
| 5 | `f02-r10-strength-conflict` › `prefers the follow-up: leg soreness 1 inside the 48 h window does not warn` | FAIL | **PASS** |

Previously green arms remain green: R10 `leg soreness 2 (the boundary) warns`, 48 h / no-follow-up
assumption rows, R04 no-trigger row, R06 no-trigger + exact-305 edge, R12 no-trigger + edge, and
the other 10 rules.

### Scope/impact re-runs (nothing else regressed)

- Phase-08 runner (`tests/phase-08/vitest.config.ts`, F01 + F02): **20 files / 98 tests PASS ×2**
  (F01 50/50, F02 **48/48**).
- F02 source pins `node --test tests/phase-08/f02-r01-r14/f02-source-pins.test.mjs`: **22/22 ×2**.
- `node --test tests/f01/workspace-contract.test.mjs`: **59/59 ×2** (the 30-file `src/rules` pin
  still exact; no file added).
- Other node guards: `tests/f01/scope-boundary.test.mjs` + `tests/f01/clean-clone.test.mjs`
  **20/20**; `tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs` **11/11**;
  `tests/f04/dependency-contract.test.mjs` **9/9**.
- **Phase-02 f06 — not affected** (rework touched only `packages/coach-engine/src/rules/**`;
  phase-02 f06 pins `packages/shared/src/{domain/advice,domain/adjustment,domain/agent,index}.ts`).
  Re-run anyway and green: `f06-advice-adjustment-agent-schemas` vitest **6 files / 132 tests**;
  `f06-source-scan.test.mjs` **30/30**; `phase-02/f01/f01-workspace-manifest.test.mjs` (pins the
  coach-engine manifest/lockfile importer) **13/13**.
- Coach-engine colocated suite: 20 files / **101/101**.

### QA test file fingerprints (round 2, unedited since round 1)

```
acdc7525e853b16b953c634f9a9ef72d935f2a7e3fbcd71b76892f72eebc7b09  tests/phase-08/f02-r01-r14/f02-r04-easy-hr-high.acceptance.test.ts
557ea729141329a996c176ff10ea2ca2ec4aabc3bb4eda729220d024875818fa  tests/phase-08/f02-r01-r14/f02-r06-easy-too-fast.acceptance.test.ts
bf364ab8de04294d59b753e96b504c3e9aee1e322939a76afd3a56ce119df10d  tests/phase-08/f02-r01-r14/f02-r10-strength-conflict.acceptance.test.ts
91414f3336873bef3a65f480697483557def0946d3dbff934a14df1af2c850d4  tests/phase-08/f02-r01-r14/f02-r12-easy-trend.acceptance.test.ts
edb280002ddbdb398b5085396735b3355514104748b714a51863d7ed95df9677  tests/phase-08/f02-r01-r14/f02-source-pins.test.mjs
```

## Commands Run

Round 1 (baseline, kept for the record) and round 2 (re-verification, after rework 1):

| Command | Result | Evidence |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | round 2: `Lockfile is up to date, resolution step is skipped` / `Already up to date` |
| `pnpm lint` | PASS | round 2: exit 0, no output |
| `pnpm format:check` | PASS | round 2: `All matched files use Prettier code style!` |
| `pnpm typecheck` | PASS | round 2: `Scope: 8 of 9 workspace projects`; 8 `Done`: api, agent, fitness, shared, storage, coach-engine, planner, web |
| `env -u NODE_ENV pnpm test` | PASS | round 2: `Test Files 131 passed (131)` / `Tests 2707 passed (2707)` (round 1: 2696) |
| `NODE_ENV=production pnpm test` | PASS | round 2: `Test Files 131 passed (131)` / `Tests 2707 passed (2707)` |
| `pnpm build` | PASS | round 2: `apps/web build: Done`, `precache 8 entries (973.70 KiB)` |
| `pnpm vitest run --config tests/phase-08/vitest.config.ts` ×2 | **PASS** (round 1: FAIL 5/98) | round 2: both runs `Test Files 20 passed (20)` / `Tests 98 passed (98)` (F01 50/50, F02 48/48) |
| `node --test tests/phase-08/f02-r01-r14/f02-source-pins.test.mjs` ×2 | PASS | `# tests 22 # pass 22 # fail 0` both runs (round 1 and round 2) |
| `node --test tests/f01/workspace-contract.test.mjs` ×2 | PASS | `# tests 59 # pass 59 # fail 0` both runs (round 1 and round 2) |
| `pnpm vitest run --project packages/coach-engine` | PASS | round 2: 20 files / **101 passed** (round 1: 90) |
| `pnpm vitest run --config tests/phase-08/vitest.config.ts --reporter=verbose f02-r04-easy-hr-high f02-r06-easy-too-fast f02-r12-easy-trend f02-r10-strength-conflict` | PASS | 15/15; all 5 formerly red tests listed as ✓ |
| `node --test tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs` | PASS | 11/11 |
| `node --test tests/f01/scope-boundary.test.mjs tests/f01/clean-clone.test.mjs` | PASS | 20/20 |
| `node --test tests/f04/dependency-contract.test.mjs` | PASS | 9/9 |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts f06-advice-adjustment-agent-schemas` | PASS (not affected) | 6 files / 132 tests |
| `node --test tests/phase-02/f06-advice-adjustment-agent-schemas/f06-source-scan.test.mjs` | PASS | 30/30 |
| `node --test tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs` | PASS | 13/13 |

Note: root `pnpm test` (projects under `packages/*`, `apps/*`) does not execute
`tests/phase-08/**` (separate QA runner), so its green run does not by itself cover the F02
acceptance tests; the phase-08 runner is the F02 acceptance evidence.

## Defects

| Id | Severity | Status | Closure evidence |
|---|---|---|---|
| D-08-F02-1 (slot-first session/activity classification; R04/R06/R12 silent on matched easy runs) | major | **CLOSED** by rework R-01 | kind-first `classifySession` (rule-helpers.ts:396–414) + `classifyActivity` strength fall-through (431–452); the 4 red R04/R06/R12 tests now PASS unedited; 11 new dev regression rows (colocated 90 → 101); no rule module, threshold or barrel edit |
| D-08-F02-2 (R10 follow-up linked via the logged `StrengthSession.id` instead of the planned session id) | major | **CLOSED** by rework R-02 | `followUpsForStrengthSession` (rule-helpers.ts:582–606) links by planned session id with the date+template fallback, `session.id` clause removed; the red R10 soreness-1 test now PASSes unedited and the soreness-2 boundary still warns; fixture corrected + wrong-id negative row added |

Round 1 record: 2 major production defects (both in dev-owned `rule-helpers.ts`), rework loop 1
requested; QA did not edit production and did not weaken any test. Round 2: **0 blocker / 0 major /
0 minor**, both defects closed, no new defect found, no escalation needed (the single permitted
rework closed both).

Residual records (not defects, unchanged by the rework): **`B-08-06`** — most R01–R14 thresholds
still live in the module-local frozen `RULE_THRESHOLDS` object in `rule-helpers.ts` instead of
`ENGINE_CONFIG` (F01-owned file, outside F02 Allowed Files; PM-accepted, single edit point
isolated). **`B-08-07`** (dev-report lint/format note) stays closed — root `lint` and
`format:check` are clean at re-verify time.

## Verdict

**PASS** — 0 blocker / 0 major / 0 minor. Rework loop 1 closed **both** defects
(`D-08-F02-1` → R-01, `D-08-F02-2` → R-02) inside the gate's allowed files
(`rule-helpers.ts` + 8 dev colocated tests), the 5 previously red acceptance tests flipped PASS
**unedited**, and all AC-F02-1..7 are green.

Evidence commands (round 2): `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm format:check`,
`pnpm typecheck` (8 `Done`), `env -u NODE_ENV pnpm test` and `NODE_ENV=production pnpm test`
(131 files / 2707 tests each), `pnpm build` (precache 8 / 973.70 KiB),
`pnpm vitest run --config tests/phase-08/vitest.config.ts` (2×, 20 files / 98 tests PASS),
`node --test tests/phase-08/f02-r01-r14/f02-source-pins.test.mjs` (2×, 22/22),
`node --test tests/f01/workspace-contract.test.mjs` (2×, 59/59), F01 source pins 11/11,
`tests/f01` scope-boundary + clean-clone 20/20, f04 dependency-contract 9/9,
coach-engine colocated 20 files / 101 tests, phase-02 f06 6 files / 132 tests + source scan 30/30,
phase-02 f01 workspace-manifest 13/13.

Next: **PM re-gate F02**. No commit authorized by QA; F03/F04 not opened.
