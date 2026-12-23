# F03 Test Report

## Scope

F03 — readiness §6.1 and rules R15–R22 (`docs/reports/phase-08/features/F03-readiness-and-r15-r22.md`,
REQ-F03-1..12, AC-F03-1..9, DR-95..103) on branch `phase-08-engine`. QA verified the delivered
`packages/coach-engine/src/readiness.ts`, the 8 rule modules `r15-pain-escalation.ts` …
`r22-low-feel-streak.ts`, `rules/strength-helpers.ts`, the additive barrel export and the 55 dev
colocated tests.

QA wrote only QA-owned files: `tests/phase-08/f03-readiness-r15-r22/**` (formatting only),
`tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs` (DR-103 pin),
`tests/phase-08/f02-r01-r14/f02-source-pins.test.mjs` (DR-103 pin),
`tests/f01/workspace-contract.test.mjs` (F03 card pre-authorized additive pin) and this report.
**No production, config, root-config, PM or dev-owned file was edited by QA**; no git write, deploy,
secret, install/save, `.openidea/` or `.commandcode/taste/` write; no mutation testing.

## Environment

- Node 22.19.0, pnpm 10.18.0; fixed injected `now` (`2026-12-07T08:00:00.000Z`), synthetic fixtures
  only; no network, clock, unseeded randomness or host timezone dependence.
- Caps: **49/50 Vitest acceptance tests** (12 files) and **1/15 `node --test` guard files** (17
  tests). No mutation testing, no timezone matrix, no fresh clone (DR-98 phase-end items).

## QA-owned fixes (no weakening)

1. **Formatting (12 QA-owned files).** `npx prettier --check "tests/phase-08/f03-readiness-r15-r22/**"`
   initially warned on 12 files; `npx prettier --write` formatted them (whitespace only) and
   `pnpm format:check` is clean at root. The 4 already-clean files were unchanged.
2. **DR-103 pins (exact/stricter, before → after).** Applied before the final runs; nothing was
   deleted, lowered, skipped or regex-widened; every `deepStrictEqual` exact set was kept.

| File / arm | Before | After | Guard before → after |
|---|---|---|---|
| `f01-source-pins.test.mjs` — `EXPECTED_RUNTIME_EXPORTS` | 6 F01 runtime names | **7** names (+ `computeReadiness`) | 10/11 → **11/11** (1 failing arm closed) |
| `f01-source-pins.test.mjs` — required barrel types | `ReadinessResult` only | `ReadinessResult`, **`ReadinessStatus`, `ReadinessReason`** (stricter, DR-103) | passing arm stays exact |
| `f02-source-pins.test.mjs` — `F01_SRC_FILES` (flat `src`) | 11 F01 files | **13** (`+ readiness.ts`, `readiness.test.ts`) | 19/22 → **22/22** |
| `f02-source-pins.test.mjs` — `src/rules` inventory | 14 rule pairs + optional `rule-helpers` pair (30-file exact check) | **48** exact files: 22 rule pairs (F02 14 + F03 8) + `rule-helpers` pair + `strength-helpers` pair; extras empty + exact sorted `deepStrictEqual` | failing arm closed |
| `f02-source-pins.test.mjs` — `EXPECTED_BARREL_RUNTIME` | 6 F01 runtime names | **7** (+ `computeReadiness`) | failing arm closed |
| `workspace-contract.test.mjs` — coach-engine `src` file-set arm | flat 11 files + 30-file `src/rules` | flat **13** files + **48**-file `src/rules` (same `deepStrictEqual`, names updated) | 57/59 → **59/59** (2 failing arms closed) |
| `workspace-contract.test.mjs` — `COACH_ENGINE_IMPORT_ALLOWLIST` | 11 flat `src` entries | **13** (+ `readiness.ts: ['@coach/shared']`, `readiness.test.ts: ['@coach/fitness','@coach/shared','vitest']`) | failing arm closed |

Notes: `f01-source-pins.test.mjs` has no flat `src` file-set or `src/rules` inventory arm (only the
barrel / type list / purity arms), so only its barrel array and the authorized readiness type list
were updated; the exact flat/rules sets live in `f02-source-pins`, `f03-source-pins` and
`workspace-contract`. `tests/f01/lib.mjs` was not touched. No F02-only arm (R01–R14 contract, purity
scan, thresholds, `./rules` no-re-export) was relaxed. No QA test logic bug was found; no test
expectation was changed.

## Acceptance Evidence

| Criterion | Test / command | Result | Evidence |
|---|---|---|---|
| AC-F03-1 | `f03-readiness.acceptance.test.ts` (12 tests), `readiness.test.ts` (11) | PASS | red/amber/green matrix, exact 7-day/14-day/3-of-6 boundaries, load ratio 1.3 and zero-chronic, reason codes/order, determinism, reversed arrays |
| AC-F03-2 | `f03-rule-contract.acceptance.test.ts` (3), `f03-source-pins.test.mjs` (17) | PASS | 8 rules, exact ids/codes/plain `why`, `evaluate`; exact tree 13 flat + 48 rules; each module ≥3 colocated tests |
| AC-F03-3 | `f03-r15-pain-escalation.acceptance.test.ts` (4) | PASS | pain alert (rest + professional) + `reduce_volume`/`swap_quality_for_easy`; repeated niggle warn-only; rising 3-review edge; 14/15-day boundary |
| AC-F03-4 | `f03-r16-challenge-pattern.acceptance.test.ts` (5), source pin | PASS | shared `REVIEW_TRANSLATION_EN.challenges[id].tip` reused, `other` null tip silent, 14-day cooldown inclusive/exclusive, 6-review window edge |
| AC-F03-5 | `f03-r17-skip-pattern.acceptance.test.ts` (4), `f03-r22-low-feel-streak.acceptance.test.ts` (3) | PASS | `repeat_week` only with 2 missed key sessions; 28/29-day window; R22 3-review streak mixed run/strength + `extend_recovery`; skipped-null edge |
| AC-F03-6 | `f03-r18` (3), `f03-r19` (3), `f03-r20` (4), `f03-r21` (3), `f03-strength-proposals` (2) | PASS | R18 +5/+2.5 kg plate rounding, phase/readiness gates; R19 base only +1 set; R20 hold → 3rd reduce 5–10%, peak/taper reduce-only; R21 soreness + 48 h boundary/long run, 2-occurrence move/lighter; DR-97 lower-body tokens |
| AC-F03-7 | `f03-readiness-raise-not-lower.acceptance.test.ts` (3) + phase gates | PASS | amber/red suppress R18/R19 increases; green control raises; R20 still lowers while amber/red; never in peak/taper |
| AC-F03-8 | `f03-rule-contract` (3), source pins | PASS | repeated calls deep-equal/byte-identical, context + `newActivity` untouched; purity (no clock/random/I/O/DOM/network/logging/`any`/node/zod), thresholds from `ENGINE_CONFIG`/`REVIEW_CONFIG`, barrel 7 runtime names + additive type export |
| AC-F03-9 | root gauntlet + guard files | PASS | see Commands Run; only allowed QA files changed; final report written by QA |

QA acceptance suite: **12 Vitest files, 49 tests** (cap 50) ×2 PASS; **1 node guard, 17 tests** ×2
PASS. Phase-08 runner (F01 + F02 + F03): **32 files / 147 tests** PASS; coach-engine colocated:
**30 files / 156 tests** PASS.

## Commands Run

| Command | Result | Evidence |
|---|---|---|
| `npx prettier --check "tests/phase-08/f03-readiness-r15-r22/**"` (before) | FAIL (fixed) | 12 files warned; after `--write`: `All matched files use Prettier code style!` |
| `npx vitest run --config tests/phase-08/vitest.config.ts f03-readiness-r15-r22` ×2 | PASS | both runs `Test Files 12 passed (12)` / `Tests 49 passed (49)` |
| `node --test tests/phase-08/f03-readiness-r15-r22/f03-source-pins.test.mjs` ×2 | PASS | `# tests 17 # pass 17 # fail 0` both runs |
| `node --test tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs` ×2 | PASS | `# tests 11 # pass 11 # fail 0` both runs (before pin: 10 pass / 1 fail) |
| `node --test tests/phase-08/f02-r01-r14/f02-source-pins.test.mjs` ×2 | PASS | `# tests 22 # pass 22 # fail 0` both runs (before pin: 19 pass / 3 fail) |
| `node --test tests/f01/workspace-contract.test.mjs` ×2 | PASS | `# tests 59 # pass 59 # fail 0` both runs (before pin: 57 pass / 2 fail) |
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Already up to date` |
| `pnpm lint` | PASS | exit 0, no findings |
| `pnpm format:check` | PASS | `All matched files use Prettier code style!` |
| `pnpm typecheck` | PASS | `Scope: 8 of 9 workspace projects`; **8 × Done** (api, agent, fitness, shared, storage, planner, coach-engine, web) |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 141 passed (141)` / `Tests 2762 passed (2762)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 141 passed (141)` / `Tests 2762 passed (2762)` |
| `pnpm build` | PASS | `apps/web build: Done`, `precache 8 entries (973.70 KiB)` |
| `pnpm vitest run --project packages/coach-engine` | PASS | 30 files / **156 passed** (includes 55 new F03 colocated tests) |
| `npx vitest run --config tests/phase-08/vitest.config.ts` | PASS | 32 files / **147 passed** (F01 50 + F02 48 + F03 49) |
| `node --test tests/f04/dependency-contract.test.mjs` | PASS | 9/9 |
| `node --test tests/f01/scope-boundary.test.mjs` | PASS | 7/7 |

`tests/f01/clean-clone.test.mjs` is the long-running fresh-clone guard reserved for the DR-98
phase-end pass and was not part of this feature pass (an attempted run timed out at 30 s and is not
claimed as evidence). No mutation testing was run.

## Defects

**0 blocker / 0 major / 0 minor.** No production defect found: the eight rules and
`computeReadiness` match REQ-F03-1..12 and AC-F03-1..9 on the acceptance matrix, purity/determinism
scans, pinned source tree and root checks. The only F03 failures found were QA-owned formatting
(12 files, fixed) and the two stale phase-08 QA source pins plus the F03 card pre-authorized
workspace-contract arm (all three updated exact/stricter under DR-103, nothing weakened).

Residual records (not defects): `B-08-06`-style `LOWER_BODY_EXERCISE_PATTERN` remains the single
copy in `rules/strength-helpers.ts` because `config.ts` is outside F03 Allowed Files (dev report
Known Gap 1; PM/owner config pass); dev report Known Gap 3 (`pnpm format:check` red on 12 QA files)
is **closed** by the formatting fix above.

## Verdict

**PASS** — 0 blocker / 0 major / 0 minor; AC-F03-1..9 all PASS. F03 acceptance 12 files / 49 tests
×2, F03 source pins 17/17 ×2, F01 pins 11/11 ×2, F02 pins 22/22 ×2, workspace-contract 59/59 ×2,
root install/lint/format/typecheck(8 Done)/test ×2 `NODE_ENV`/build all green. Next: **PM gate F03**.
No commit authorized by QA.
