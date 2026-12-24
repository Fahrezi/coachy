# F03 Dashboard: Home + Advice tab + engine integration — Test Report

- **Branch:** `phase-09-ui`
- **Feature:** F03 — Home dashboard (today, last activity, advice cards, proposed adjustments Accept/Reject + diff), rule-based Advice tab, engine integration (`evaluate` → advice/adjustment records, dedup, Accept/Reject/Undo).
- **Scope:** QA-owned tests (`tests/phase-09/f03-dashboard-home-advice/**` and pre-authorized pin updates in existing `tests/**`) and this report only. No production, config, PM docs, git, deploy or secrets changes; no `.openidea`/taste edits.
- **Verdict:** **PASS** — 0 production defects, 0 open defects.

## Acceptance criteria

| Id | Criterion | Planned test | Result |
|---|---|---|---|
| AC-F03-1 | Context built from local records only with the exact `EvaluateContext` shape; `now`/timezone from `AppServices`; nothing recomputed | `f03-context.acceptance.test.ts` (5 tests, oracle context) | PASS |
| AC-F03-2 | `runEngine` persists advice + proposed adjustments with `source: 'engine'` and rule ids; reruns deduped; throwing/malformed `evaluate` writes nothing | `f03-engine-run.acceptance.test.ts` (6 tests) + `f03-context.acceptance.test.ts` (3 tests) | PASS |
| AC-F03-3 | Accept applies through `applyAdjustment`, writes a new plan version, sets `accepted` + `appliedAt`; a violation leaves the plan untouched and returns every code | `f03-adjustments.acceptance.test.ts` (4 tests, oracle diff) | PASS |
| AC-F03-4 | Reject sets `rejected` and writes no plan; Undo restores the previous plan byte-equal and returns `proposed` (same session and after reload) | `f03-adjustments.acceptance.test.ts` (3 tests) + `f03-advice-tab.acceptance.test.tsx` (undo) | PASS |
| AC-F03-5 | Home shows today's session with every target pace for the local date, the "no session today"/"no plan yet" states, the last activity and its link | `f03-home.acceptance.test.tsx` (5 tests) | PASS |
| AC-F03-6 | Home advice cards (max 5) and proposed adjustments show severity as text, message, `why`, reason, diff rows and Accept/Reject; empty states | `f03-home.acceptance.test.tsx` (4 tests) | PASS |
| AC-F03-7 | Advice tab lists advice newest first with message, rule id and registry `why`; unknown `ruleId` renders without crashing; adjustments have Accept/Reject/Undo + diff | `f03-advice-tab.acceptance.test.tsx` (7 tests) | PASS |
| AC-F03-8 | `ai_coach` false, no AI surface, no `source: 'ai'` written, no network other than `/api/health`, no gateway URL | `f03-ux-a11y-offline.acceptance.test.tsx` (2 tests) + `f03-source-pins.test.mjs` + `f03-wiring-pins.test.mjs` | PASS |
| AC-F03-9 | Loading/error/empty states; all text from `translation.ts`; 375 px, 44 px, keyboard, non-color-only diff/severity | `f03-ux-a11y-offline.acceptance.test.tsx` (4 tests) + `f03-home.acceptance.test.tsx` (loading/error) + pins | PASS |
| AC-F03-10 | Accept disabled with a text reason when `validateAdjustment` rejects; every violation code shown | `f03-adjustments.acceptance.test.ts` (violation test) + `f03-home.acceptance.test.tsx` + `f03-advice-tab.acceptance.test.tsx` | PASS |
| AC-F03-11 | Existing Home behaviour preserved: one `h1`, health probe, Phase 7 pending-review card | `f03-home.acceptance.test.tsx` (2 tests) + re-pinned F03 guards | PASS |

## QA test-suite work

- **QA test bug fix 1 — reload Undo plan selection (no assertion weakened):** `tests/phase-09/f03-dashboard-home-advice/f03-adjustments.acceptance.test.ts` selected the current plan via `requirePlan(readStored(adapter))`, which uses `pickNewest(plans)` (`updatedAt`, tie → smaller id). Under the injected fixed clock the accepted and restored rows share `updatedAt`, so the fixture id tie-break returned the accepted row. The test now selects the highest-version row (`newestPlan(readStored(adapter).plans)`) and keeps the exact `toEqual(plan.weeks)` assertion; the unused `requirePlan` import was removed.
- **QA test bug fix 2 — null `aria-label` dereference:** `tests/phase-09/f03-dashboard-home-advice/f03-dom.tsx` `accessibleLabel` defaults the missing `aria-label` to `''` before filtering, so controls without an explicit aria-label (the Phase 7 pending-review card anchors on Home) no longer throw. The label computation and assertions are unchanged.
- **Formatting:** all 10 `tests/phase-09/f03-dashboard-home-advice/**` files pass Prettier; root `pnpm format:check` is green.
- **Suite totals:** F03 Vitest **47/47** (6 files, cap 50) ×2; F03 `node --test` pins **17/17** (2 files, cap 15) ×2.

## Pre-authorized pin re-pins (exact / stricter only)

All 10 touched pin files are QA-owned, exact/additive, nothing removed, lowered or widened, and no privacy/no-network/no-AI assertion was relaxed.

| File | Diff |
|---|---|
| `tests/phase-09/f01-app-foundation/f01-source-pins.test.mjs` | Exact barrel-import set now the five barrels including `@coach/coach-engine` |
| `tests/phase-09/f01-app-foundation/f01-ui-primitives.acceptance.test.tsx` | Exact translation top-level groups now include the additive `advice`, `dashboard`, `engine` groups |
| `tests/phase-09/f01-app-foundation/f01-routes-nav.acceptance.test.tsx` | Removes `/advice` from `STUB_LINES`; adds a delivered-F03 check that `/advice` shows `advice.emptyOnboarding`, never the removed F0N line or "later phase" |
| `tests/f03/routes.test.mjs` | Removes the `/advice` stub line and adds the real `/advice` content check; splits Home from `/plan`: `/plan` keeps the "later phase" copy, `/` must render real F03 dashboard content and no placeholder copy |
| `tests/f03/source-guards.test.mjs` | Exact workspace allowlist adds `@coach/coach-engine` (five sanctioned packages; bite control still exact) |
| `tests/f04/source-guards.test.mjs` | Same five-package exact workspace allowlist |
| `tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs` | Exact `@coach/storage` importer inventory adds `apps/web/src/advice/store.ts` and `apps/web/src/dashboard/fixtures.ts` |
| `tests/phase-05/f02-review-tables-migrations-persist/f02-source-scan.test.mjs` | Same two F03 importer entries |
| `tests/phase-05/f03-file-export-import/f03-source-scan.test.mjs` | Adds the two F03 importer entries and `apps/web/src/onboarding/store.ts` (pre-existing F02 omission in this list, surfaced by the F03 run) |
| `tests/phase-06/f01-activity-write-path/f01-source-scan.test.mjs` | Exact `globalThis.crypto` site set adds `advice/store.ts`; positive pin that it only calls `getRandomValues` and never reaches `subtle`/digest |

Class basis: F03 card ("Pin scope: F03 only touches the Home pins that assert the old placeholder copy, DR-111 pre-authorized exact/stricter"), DR-108 A / DR-111 C class reading from DR-114/DR-115. No `tests/f02/**`, `tests/f07/**`, `packages/**` guard, privacy/no-network/no-AI assertion, production or config file was touched. No mutation, timezone matrix or fresh clone was run.

## Command matrix

| Command | Result |
|---|---|
| F03 Vitest (`pnpm vitest run --config tests/phase-09/vitest.config.ts f03-dashboard-home-advice`) | 6 files, **47/47 pass** (exit 0), run twice |
| F03 source pins (`node --test --test-concurrency=1 tests/phase-09/f03-dashboard-home-advice/*.test.mjs`) | 2 files, **17/17 pass** (exit 0), run twice |
| F01 Vitest (`… f01-app-foundation`) | 5 files, **50/50 pass** (exit 0), run twice |
| F01 source pins (`node --test … tests/phase-09/f01-app-foundation/*.test.mjs`) | 2 files, **19/19 pass** (exit 0), run twice |
| Full phase-09 QA Vitest (`--config tests/phase-09/vitest.config.ts`) | 20 files, **146/146 pass** (exit 0) |
| Affected guard suites (`tests/f01,f03,f04,f05,f06,f07` + `phase-05/06/07` pins) | **762/762 pass**, 0 fail (exit 0) |
| Remaining guard suites (`tests/f02` + `phase-02/03/04/08` + `phase-09/f02` pins) | **587/587 pass**, 0 fail (exit 0) |
| `pnpm install --frozen-lockfile` | Lockfile up to date, `Already up to date` (exit 0) |
| `pnpm lint` | Pass, 0 problems (exit 0) |
| `pnpm typecheck` | 8 projects `Done` incl. `apps/web` (exit 0) |
| `env -u NODE_ENV pnpm test` | 158 test files, **2916/2916 pass** (exit 0) |
| `NODE_ENV=production pnpm test` | 158 test files, **2916/2916 pass** (exit 0) |
| `pnpm format:check` | `All matched files use Prettier code style!` (exit 0) |
| `pnpm build` | 375 modules; `index-b-0KAi6G.js` 880.44 kB (gzip 262.43 kB), `index-puuFjwxJ.css` 11.07 kB (gzip 3.14 kB), `parse.worker-BXngN-1k.js` 362.37 kB; PWA precache **8 entries / 1225.18 KiB**; `dist/sw.js` generated (exit 0) |

## Defects

- **None (0 production defects, 0 open).** The two failures reported by the developer were QA-owned test-code defects (fixed above), not product defects.

## Notes (non-blocking)

- The dev-recorded pre-existing `SettingsPage.test.tsx` flake did **not** reproduce in either root `NODE_ENV` run (both 2916/2916).
- `advice/store.ts` is the new `globalThis.crypto.getRandomValues` ULID call site; the inventory re-pin pins `getRandomValues` only and keeps the digest surface exclusive to `import/duplicates.ts`.
- `tests/phase-05/f03-file-export-import/f03-source-scan.test.mjs` was missing `apps/web/src/onboarding/store.ts` from its F02-era storage-importer list; it is included in the exact list now so the F03 inventory pin is complete. No product change.
- F03 uses `@coach/coach-engine` through its declared `exports` (no relative bridge); the F02 `@coach/planner` `exports`-map note (`B-09-09`) is unchanged.
- No mutation testing, no timezone matrix, no fresh clone and no git operations were performed (per Phase 9 rules).
