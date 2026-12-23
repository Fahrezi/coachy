# F04 Test Report

## Scope

F04 — `evaluate` integration, rule registry, property & determinism (`docs/reports/phase-08/features/F04-evaluate-property-integration.md`, REQ-F04-1..8, AC-F04-1..9, DR-95..104) on branch `phase-08-engine`. QA verified the delivered `packages/coach-engine/src/evaluate.ts`, `rules/registry.ts`, final barrel `index.ts`, `index.test.ts`, the colocated `evaluate.test.ts` / `registry.test.ts` and the QA-owned F04 suite.

QA wrote only QA-owned files: `tests/phase-08/f04-evaluate-integration/**` (already Prettier-clean, unchanged), the pre-authorized pin updates in `tests/f01/workspace-contract.test.mjs`, `tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs`, `tests/phase-08/f02-r01-r14/f02-source-pins.test.mjs`, `tests/phase-08/f03-readiness-r15-r22/f03-source-pins.test.mjs`, and this report. **No production, config, root-config, PM or dev-owned file was edited by QA**; no git write, deploy, secret, install/save, `.openidea/` or `.commandcode/taste/` write; no mutation testing.

## Environment

- Node 22.19.0, pnpm 10.18.0; fixed injected `now` (`2026-12-07T08:00:00.000Z` in QA fixtures), synthetic fixtures only; fixed mulberry32 seed set; no network, clock, unseeded randomness or host timezone dependence.
- Caps: **17/50 Vitest acceptance tests** (3 files) and **1/15 `node --test` guard files** (10 tests). No mutation testing, no timezone matrix, no fresh clone (DR-98 phase-end item).

## QA-owned fixes (no weakening)

1. **Formatting.** `npx prettier --check "tests/phase-08/f04-evaluate-integration/**"` passed with `All matched files use Prettier code style!`; no QA formatting fix was required. All four edited guard files are Prettier-clean (`pnpm format:check` root clean).
2. **No QA test/assertion bug was found.** `tests/phase-08/f04-evaluate-integration/**` logic, seeds, 10,000-case counts, bounds and assertions were left byte-identical.
3. **Pre-authorized pins applied exact/stricter (before → after).** Nothing deleted, lowered, skipped or regex-widened; every `deepStrictEqual` exact set was kept or tightened. Authorization: F04 card §"Pre-authorized QA Pins" (workspace-contract `src` file-set/import-allowlist extension) and the F04 prompt / DR-103 precedent (QA-owned phase-08 source pins F04 legitimately moves). `f04-source-pins.test.mjs` was already green and untouched; `tests/f01/lib.mjs` untouched.

| File / arm | Before | After | Guard before → after |
|---|---|---|---|
| `f01-source-pins.test.mjs` — `EXPECTED_RUNTIME_EXPORTS` | 7 F01+F03 runtime names | **9** names (`+ RULES`, `+ evaluate`) | 10/11 → **11/11** (1 failing arm closed) |
| `f02-source-pins.test.mjs` — `F01_SRC_FILES` (flat `src`) | 13 files | **15** (`+ evaluate.ts`, `evaluate.test.ts`) | 19/22 → **22/22** (3 failing arms closed) |
| `f02-source-pins.test.mjs` — `src/rules` inventory | 48 files | **50** exact (`+ registry.ts`, `registry.test.ts`) | failing arm closed |
| `f02-source-pins.test.mjs` — `EXPECTED_BARREL_RUNTIME` | 7 names | **9** names | failing arm closed |
| `f02-source-pins.test.mjs` — `./rules` barrel arm | "no `./rules` re-export" | exact: one `./rules` module = `./rules/registry`, exporting only `RULES`; no other `./rules` reference | stricter, closed |
| `f03-source-pins.test.mjs` — flat `src` exact set | 13 F01+F03 files | **15** (`+ F04_SRC_FILES evaluate{,.test}.ts`) | 15/17 → **17/17** (2 failing arms closed) |
| `f03-source-pins.test.mjs` — `src/rules` inventory | 46 required + optional `strength-helpers` pair | **50** exact sorted `deepStrictEqual`: 22 rule pairs + `rule-helpers` pair + required `strength-helpers` pair + `registry` pair | stricter (optional helper pair now mandatory) |
| `f03-source-pins.test.mjs` — `EXPECTED_BARREL_RUNTIME` | 7 names | **9** names | failing arm closed |
| `f03-source-pins.test.mjs` — `./rules` barrel arm | "no `./rules` re-export" | exact: one `./rules` module = `./rules/registry`, exporting only `RULES`; no other `./rules` reference | stricter, closed |
| `workspace-contract.test.mjs` — coach-engine `src` file-set arm | flat 13 + 48 `src/rules` | flat **15** + **50** `src/rules` (same `deepStrictEqual`, names updated) | 57/59 → **59/59** (2 failing arms closed) |
| `workspace-contract.test.mjs` — `COACH_ENGINE_IMPORT_ALLOWLIST` | 13 flat entries | **15** (`evaluate.ts: ['@coach/shared']`, `evaluate.test.ts: ['@coach/fitness','@coach/shared','vitest']`) | failing arm closed |

Notes: `f01-source-pins.test.mjs` has no flat `src`/`src/rules` inventory arm (barrel / type list / purity only). The phase-08 `f01/f02/f03` pins are QA-owned source pins moved by F04's required `evaluate`/`RULES` barrel and 15/50 tree; `f04-source-pins.test.mjs` stayed green unedited. No F02-only rule/metadata/purity/threshold arm was relaxed; F03-only metadata/tip/threshold arms unchanged.

## Acceptance Evidence

| Criterion | Test / command | Result | Evidence |
|---|---|---|---|
| AC-F04-1 | `f04-registry.acceptance.test.ts` (3), `registry.test.ts` (3) | PASS | 22 rules exact `R01…R22` order, exact 22 codes, unique non-empty id/code/why, callable `evaluate`, frozen `RULES`, minimal-context safe, real-module identity `RULES[0]`/`RULES[21]` |
| AC-F04-2 | `f04-evaluate.acceptance.test.ts` (9), `evaluate.test.ts` (4) | PASS | exact `{advice, adjustments}` keys, null/empty path, same `newActivity` passed to every rule, rule-order output, per-rule identical to direct `rule.evaluate`, positive combined advice/drafts |
| AC-F04-3 | `f04-evaluate.acceptance.test.ts`, `f04-property` determinism (10,000 cases) | PASS | repeated call deep-equal, deep-frozen context/activity snapshot unchanged, exact two keys, null and non-null `newActivity` |
| AC-F04-4 | `f04-property` guardrails (10,000 seeded cases), `f04-guardrails.ts` | PASS | every `validateAdjustment`-accepted draft applied then checked: weekly +10%/template cap (+0.11 km), race date immutable, past/horizon sessions byte-identical, mutable-window containment, no faster-than-allowance target, one-per-7-day `weekly_limit` when not red, `applyAdjustment` rejects invalid |
| AC-F04-5 | `f04-property` strength/readiness floor (10,000 seeded cases) | PASS | `strength_increase_weight`/`strength_add_set` rejected in `peak`/`taper` (`strength_in_peak_or_taper`), red readiness or pain alert (`intensity_after_pain`), `applyAdjustment` rejects; rule proposals only under green readiness, no pain alert and never peak/taper |
| AC-F04-6 | `f04-property` seeded sequences (10,000 cases) | PASS | red readiness sequences apply 12 valid `adjust_pace` steps sequentially keeping every guardrail with `undoAdjustment` restore at each step; non-red single accepted reduce + second same-7-day rejected `weekly_limit`; guardrails checked every step |
| AC-F04-7 | `f04-property` determinism (10,000 cases) | PASS | `computeReadiness` repeated deep-equal, valid status, reason codes/messages bounded, pain alert implies red |
| AC-F04-8 | `f04-evaluate.acceptance.test.ts`, `index.test.ts` (3), all source pins | PASS | barrel runtime exactly 9 names (relative exports only, 8 modules), `evaluate`/`RULES` identity, no individual rule export, purity scan clean |
| AC-F04-9 | root gauntlet + guard files | PASS | see Commands Run; only allowed QA files changed; report written by QA |

QA acceptance suite: **3 Vitest files / 17 tests** (cap 50) ×2 PASS; **1 node guard file / 10 tests** ×2 PASS. Phase-08 runner (F01+F02+F03+F04): **35 files / 164 tests** PASS; coach-engine colocated: **32 files / 163 tests** PASS.

## Commands Run

| Command | Result | Evidence |
|---|---|---|
| `npx prettier --check "tests/phase-08/f04-evaluate-integration/**"` | PASS | `All matched files use Prettier code style!` |
| `npx vitest run --config tests/phase-08/vitest.config.ts f04-evaluate-integration` ×2 | PASS | run 1 `Test Files 3 passed (3)` / `Tests 17 passed (17)`; run 2 `3 passed (3)` / `17 passed (17)` |
| `node --test tests/phase-08/f04-evaluate-integration/f04-source-pins.test.mjs` ×2 | PASS | `# tests 10 # pass 10 # fail 0` both runs |
| `node --test tests/f01/workspace-contract.test.mjs` ×2 | PASS | before pin `# tests 59 # pass 57 # fail 2`; after `59/59` both runs |
| `node --test tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs` ×2 | PASS | before pin `11` tests `10 pass / 1 fail`; after `11/11` both runs |
| `node --test tests/phase-08/f02-r01-r14/f02-source-pins.test.mjs` ×2 | PASS | before pin `22` tests `19 pass / 3 fail`; after `22/22` both runs |
| `node --test tests/phase-08/f03-readiness-r15-r22/f03-source-pins.test.mjs` ×2 | PASS | before pin `17` tests `15 pass / 2 fail`; after `17/17` both runs |
| `node --test tests/f04/dependency-contract.test.mjs` ×2 | PASS | `# tests 9 # pass 9 # fail 0` both runs |
| `node --test tests/f01/scope-boundary.test.mjs` ×2 | PASS | `# tests 7 # pass 7 # fail 0` both runs |
| `npx vitest run --config tests/phase-08/vitest.config.ts` | PASS | `Test Files 35 passed (35)` / `Tests 164 passed (164)` |
| `pnpm vitest run --project packages/coach-engine` | PASS | `Test Files 32 passed (32)` / `Tests 163 passed (163)` |
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Already up to date` |
| `pnpm lint` | PASS | exit 0, no findings |
| `pnpm format:check` | PASS | `All matched files use Prettier code style!` |
| `pnpm typecheck` | PASS | `Scope: 8 of 9 workspace projects`; **8 × Done** (api, agent, fitness, storage, shared, planner, coach-engine, web) |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 143 passed (143)` / `Tests 2769 passed (2769)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 143 passed (143)` / `Tests 2769 passed (2769)` |
| `pnpm build` | PASS | `apps/web build: Done`; `precache 8 entries (973.70 KiB)` |

`tests/f01/clean-clone.test.mjs` (fresh clone) was not run: reserved for the DR-98 **one** phase-end pass. No mutation testing was run.

## Defects

**0 blocker / 0 major / 0 minor.** No production defect found: `evaluate`, `RULES`, the final 9-name barrel and the colocated tests match REQ-F04-1..8 and AC-F04-1..9 on the acceptance and property matrix, purity/determinism scans, exact 15/50 tree and root checks. The only F04 failures found were the stale pre-authorized QA pins listed above (updated exact/stricter, nothing weakened). No QA test logic or assertion bug was found; no QA suite file other than the four pre-authorized guard pins was edited.

Residual records (not defects): `B-08-04` `repeat_week` copies keep the DR-100 A pace/intensity exemption in the QA suite (every other guardrail still asserted; no copied target faster than allowance shown); `B-08-06`/`B-08-09` config-pass items remain owner/PM follow-ups; fresh-clone and full Phase 01–08 regression ride on the DR-98 phase-end pass.

## Verdict

**PASS** — 0 blocker / 0 major / 0 minor; AC-F04-1..9 all PASS. F04 acceptance 3 files / 17 tests ×2, F04 source pins 10/10 ×2, F01 pins 11/11 ×2, F02 pins 22/22 ×2, F03 pins 17/17 ×2, workspace-contract 59/59 ×2, phase-08 aggregate 35 files / 164 tests, coach-engine colocated 32 files / 163 tests, root install/lint/format/typecheck (8 Done)/test ×2 `NODE_ENV` (143 files / 2769 tests)/build all green. Next: **PM gate F04**. No commit authorized by QA.
