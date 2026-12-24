# F02 Onboarding and Fitness — Test Report

- **Branch:** `phase-09-ui`
- **Feature:** F02 — onboarding wizard steps 1-6, Fitness screen (edit results, re-baseline preview), labelled Appendix A demo profile
- **Scope:** QA-owned tests (`tests/phase-09/f02-onboarding-and-fitness/**` + pre-authorized pin updates in existing `tests/**`) and this report only. No production, config, PM docs, git, deploy or secrets changes; no `.openidea`/taste edits.
- **Verdict:** **PASS** — 0 production defects, 0 open defects.

## Acceptance criteria

| Id | Criterion | Planned test | Result |
|---|---|---|---|
| AC-F02-1 | Wizard runs steps 1→6 in order with text step indicator, Back/Next, remount resume from saved records | `f02-onboarding-steps.acceptance.test.tsx` (9 tests) | PASS |
| AC-F02-2 | Step 1 validation and save; invalid input blocks Next with a clear message | `f02-onboarding-steps.acceptance.test.tsx` | PASS |
| AC-F02-3 | Step 2/3 validation and save; required fields start blank; run/strength days saved and `runsPerWeek` derived | `f02-onboarding-steps.acceptance.test.tsx` | PASS |
| AC-F02-4 | Step 4 shows every feasibility field equal to the `feasibility()` oracle | `f02-feasibility.acceptance.test.tsx` (3 tests, oracle-driven) | PASS |
| AC-F02-5 | Step 5: built-in select loads/previews; valid upload previews; invalid/hostile/oversized files show issues and write nothing | `f02-template-step.acceptance.test.tsx` (5 tests) + `f02-module-contract.acceptance.test.ts` (9 tests) | PASS |
| AC-F02-6 | Step 6 calendar + week list equal `generatePlan()`; warnings; `Save plan` writes one plan; deterministic regeneration | `f02-plan-preview.acceptance.test.tsx` (6 tests, oracle-driven) + `f02-module-contract.acceptance.test.ts` | PASS |
| AC-F02-7 | Steps 7-9 absent; single static note present; no AI text/control/URL | `f02-ux-a11y-offline.acceptance.test.tsx` (4 tests) + `f02-source-pins.test.mjs` (11 tests) | PASS |
| AC-F02-8 | Demo profile loads Appendix A values with visible "Demo" label and saves normal records | `f02-demo-profile.acceptance.test.tsx` (4 tests) + `f02-module-contract.acceptance.test.ts` | PASS |
| AC-F02-9 | Fitness edit/save; re-baseline preview equals `rebaselinePlan` + `diffPlans`; Apply writes a new plan version; Cancel writes nothing; empty state | `f02-fitness-screen.acceptance.test.tsx` (7 tests, oracle-driven) | PASS |
| AC-F02-10 | Interaction budget ≤ 60 from a blank start, pinned in the test name | `f02-onboarding-steps.acceptance.test.tsx` ("…within ≤ 60 interactions from a blank start…") | PASS |
| AC-F02-11 | Loading/error/empty states; copy from `translation.ts`; 375 px + 44 px + keyboard + no colour-only meaning | `f02-loading-error.acceptance.test.tsx` (2 tests), `f02-ux-a11y-offline.acceptance.test.tsx`, `f02-source-pins.test.mjs` | PASS |
| AC-F02-12 | No package-calculation re-implementation; no `Date.now()` / bare `new Date()` / `Math.random()`; `now` from `AppServices` | `f02-source-pins.test.mjs` | PASS |
| AC-F02-13 | Malformed stored records ignored (empty state), never crash; XSS payloads render as text | `f02-fitness-screen.acceptance.test.tsx`, `f02-onboarding-steps.acceptance.test.tsx`, `f02-template-step.acceptance.test.tsx`, `f02-module-contract.acceptance.test.ts` | PASS |

## QA test-suite work

- **Fixture jsdom fix (QA bug, no weakening):** `tests/phase-09/f02-onboarding-and-fitness/f02-fixtures.ts` no longer imports `node:fs` / `node:path` (which Vite externalises in the jsdom environment). It reads the canonical built-in template via a Vite `?raw` import of `templates/marathon-2day-v1.json`, so the byte-exact content and every oracle/helper are unchanged. No assertion removed or lowered.
- **Formatting:** all 12 `tests/phase-09/f02-onboarding-and-fitness/*` files pass Prettier (`pnpm exec prettier --check` and root `format:check`).
- **Suite totals:** F02 Vitest **49/49 tests, 9 files** (cap 50) ×2; F02 `node --test` **11/11 tests, 1 file** (cap 15) ×2.

## Pre-authorized pin re-pins (exact / stricter only)

All 9 touched pin files are QA-owned, exact/additive, nothing removed or widened, and no privacy/no-network/no-AI assertion was relaxed. Each diff only adds the new F02 route/screen, the sanctioned `@coach/fitness` + `@coach/planner` imports, or the new `apps/web/src/onboarding/store.ts` inventory entry.

| File | Diff |
|---|---|
| `tests/phase-09/f01-app-foundation/f01-routes-nav.acceptance.test.tsx` | Removes `/fitness` and `/onboarding` from `STUB_LINES`; adds real-screen checks for both (intro rendered, F0N stub line absent, no "later phase"); test count stays 50 |
| `tests/phase-09/f01-app-foundation/f01-ui-primitives.acceptance.test.tsx` | Exact translation groups now include the additive `fitness` and `onboarding` groups |
| `tests/phase-09/f01-app-foundation/f01-source-pins.test.mjs` | Exact barrel import set now `@coach/fitness`, `@coach/planner`, `@coach/shared`, `@coach/storage` |
| `tests/f03/routes.test.mjs` | Removes the two F02 stub lines; adds exact real-screen assertions for `/onboarding` and `/fitness` |
| `tests/f03/source-guards.test.mjs` | Workspace import allowlist/gate now the four sanctioned packages (`shared`, `storage`, `fitness`, `planner`) |
| `tests/f04/source-guards.test.mjs` | Same four-package `@coach/*` workspace allowlist/gate |
| `tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs` | `@coach/storage` importer inventory adds `apps/web/src/onboarding/store.ts` |
| `tests/phase-05/f02-review-tables-migrations-persist/f02-source-scan.test.mjs` | `@coach/storage` importer inventory adds `apps/web/src/onboarding/store.ts` |
| `tests/phase-06/f01-activity-write-path/f01-source-scan.test.mjs` | `globalThis.crypto` inventory adds `onboarding/store.ts` (asserted `getRandomValues` only, never `subtle`/digest) |

Class basis: F02 card Risk/Note "F02 only adds the `apps/web/src` inventory entries if a pin counts files (exact/stricter)" and DR-111 C class reading from DR-114. After re-pin: F01 QA **50/50 ×2**, F01 pins **19/19 ×2**, affected phase/root guards **510/510 tests (30 files, 134 suites)**.

## Command matrix

| Command | Result |
|---|---|
| F02 Vitest (`pnpm vitest run --config tests/phase-09/vitest.config.ts f02-onboarding-and-fitness`) | 9 files, **49/49 pass** (exit 0), run twice |
| F02 source pins (`node --test --test-concurrency=1 tests/phase-09/f02-onboarding-and-fitness/*.test.mjs`) | 1 file, **11/11 pass** (exit 0), run twice |
| F01 Vitest (`… f01-app-foundation`) | 5 files, **50/50 pass** (exit 0), run twice |
| F01 source pins (`node --test … tests/phase-09/f01-app-foundation/*.test.mjs`) | 2 files, **19/19 pass** (exit 0), run twice |
| Affected phase/root guards (f01/f03/f04/f05/f06/f07 + phase-05/06/07 pins) | 30 files, **510/510 pass**, 0 fail (exit 0) |
| `pnpm install --frozen-lockfile` | Lockfile up to date, `Already up to date` (exit 0) |
| `pnpm lint` | Pass, 0 problems (exit 0) |
| `pnpm typecheck` | 8 projects `Done` incl. `apps/web` (exit 0) |
| `env -u NODE_ENV pnpm test` | 150 test files, **2839/2839 pass** (exit 0) |
| `NODE_ENV=production pnpm test` | 150 test files, **2839/2839 pass** (exit 0) |
| `pnpm format:check` | `All matched files use Prettier code style!` (exit 0) |
| `pnpm build` | 329 modules; `index-t_LvacG9.js` 766.20 kB (gzip 230.76 kB), `index-D-aEGQzF.css` 11.00 kB (gzip 3.12 kB), `parse.worker-BXngN-1k.js` 362.37 kB; PWA precache **8 entries (1113.55 KiB)**; `dist/sw.js` generated (exit 0) |

## Defects

- **None (0 production defects, 0 open).**

## Notes (non-blocking)

- The working-tree F02 fixture failure reported by dev was a QA fixture issue (`node:fs`/`node:path` under jsdom), fixed in `f02-fixtures.ts` via the canonical template `?raw` import; all assertions remain unchanged.
- The dev-recorded `@coach/planner` `exports`-map workspace gap (relative planner source bridge + type-only `@coach/planner` import) remains a workspace note; no QA test fails on it and no package/config file was changed by QA.
- No mutation testing, no timezone matrix, no fresh clone and no git operations were performed (per Phase 9 rules).
