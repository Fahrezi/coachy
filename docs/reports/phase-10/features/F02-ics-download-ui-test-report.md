# F02 ICS Download UI — Test Report

- **Branch:** `phase-10-ics`
- **Feature:** F02 — `.ics` download on Plan and Settings (offline, no network)
- **Scope:** QA-owned `tests/**` and this report only. No production, config, manifest, lockfile or PM doc edited; no git, deploy or secret command; no mutation; no `.openidea`/taste write.
- **Verdict:** **PASS — 0 production defects.** F02 acceptance is green (42/42 ×2), F02 node guards are green (23/23 ×2), and the root command matrix is green (172 files / 3013 tests ×2 `NODE_ENV`, 8 typecheck projects `Done`, lint, format, build). **3 unauthorized dirty-worktree guards remain red in the uncommitted F02 tree** and are reported below; they are not F02 pin breaks and clear on the F02 commit.

## QA test/fixture bugs fixed (QA-owned, no tolerance weakened)

- `tests/phase-10/f02-ics-download-ui/f02-pages.acceptance.test.ts` — three fixtures passed the single `settings` object to `createMemoryAdapter` (lines 148 / 227 / 304) where the adapter only stores arrays, so stored settings were silently dropped and the downloaded ICS fell back to UTC / 05:30 while the oracle used `Asia/Jakarta` / 06:15. Changed to `settings: [settings]` (3 occurrences). With that fix the three failing page tests pass against the existing oracle with no production change.
- **Label assertion:** the flagged exact `findByText('Week 1 long run')` is already a substring regex, `findByText(new RegExp(PLAN_TITLE))`, in both `f02-pages.acceptance.test.ts:152` and `f02-a11y-offline.acceptance.test.ts:79`; it matches the unchanged `PlanView` combined text `2026-12-05 · Week 1 long run` and passes. No edit was needed.
- **Node guard sort order:** `f02-layout-pins.test.mjs` and `f02-source-pins.test.mjs` already compare against `[...CALENDAR_FILES].sort()`, matching the directory sort (`IcsDownloadButton.tsx` before lowercase `downloadIcs.ts`); 23/23 pass with no edit.
- All F02 files formatted with `prettier --write` (all unchanged / passing).

## Pre-authorized pin re-pins applied (exact / additive)

1. `tests/phase-09/f01-app-foundation/f01-ui-primitives.acceptance.test.tsx:163` — exact `Object.keys(UI_TRANSLATION_EN).sort()` group list gains `'calendar'` (16 → 17 groups); DR-123 C.
2. `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs:147` — local `rootAllow` array gains `'ical.js'` (7 → 8 entries, `deepStrictEqual` preserved); DR-125 B item 1 / DR-121 B/D.
3. `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts:307` — exact planner barrel runtime array gains `'buildPlanIcs'` (9 → 10 names); DR-125 B item 2.

No other named DR-123 C pin needed a change; all were green unedited (`f03-plan-page`, `f04-plan-page`, `f01-settings`, `f04-plan`, `f04-source/wiring-pins`, `f03-wiring-pins`, `f03/{routes,source-guards,viewport}`, `f04/source-guards`, `f02-persist-banner`, `f03-source-pins`, `f01-route-nav-pins`, `f01-workspace-deps-pins`). `tests/f01` scope-boundary and `tests/phase-04/f01-…/f01-guard-bite` baseline are green after the phase-02 re-pin.

## Unauthorized red (reported, not edited)

All three are changed-vs-HEAD dirty-worktree guards; they fail solely because F02's uncommitted `apps/**` changes are present and are **not** pin breaks. No edit was made (not pre-authorized; they pass once the F02 commit lands).

1. `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-package-and-purity.test.ts` — `AC-F01-8 … clean vs HEAD` reports `M apps/web/src/routes/PlanPage.tsx`, `SettingsPage.tsx`, `source-scan.test.ts`, `ui/translation.ts`, `?? apps/web/src/calendar/` etc.
2. `tests/phase-04/f02-pace-tokens-and-expressions/f02-scope-boundary.test.ts:131` — `changed and untracked paths under watched production roots stay inside the allowed list` (`apps/` watched; F02 paths not in the Phase 04 F02 allowed list).
3. `tests/phase-04/f03-parse-template/f03-scope-boundary.test.ts:116` — same dirty-tree arm as above.

Unrelated timing note: the Phase 04 strict virtual-typecheck probe (`f01-package-and-purity` `AC-F01-1 / DR-49 B`) timed out only under a concurrent phase-04 + node-pin run (6544 ms); isolated re-run passed (3214 ms). `B-09-13` class — no test tuned.

## Production defects

- **None.** F02 matches the card and DR-120/122/123: all 10 ACs pass in the F02 acceptance suites; no network/console/write/HTML-sink/ics-duplication surface found in `apps/web`; both page contracts and translation additive keys hold.

## Evidence

| Command | Result |
|---|---|
| `pnpm vitest run --config tests/phase-10/vitest.config.ts f02-ics-download-ui` (run 1, run 2) | **5 files, 42/42 tests pass** each run (exit 0) |
| `node --test --test-concurrency=1 tests/phase-10/f02-ics-download-ui/*.test.mjs` (run 1, run 2) | **23/23 tests, 8 suites pass** each run, 0 fail (exit 0) |
| `pnpm vitest run --config tests/phase-09/vitest.config.ts` (full) | **29 files, 190/190 pass** (exit 0) |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` (full) | **47 files, 2372/2372 pass** (exit 0) |
| `pnpm vitest run --config tests/phase-06/vitest.config.ts` (full) | **27 files, 142/142 pass** (exit 0) |
| `pnpm vitest run --config tests/phase-07/vitest.config.ts` (full) | **31 files, 184/184 pass** (exit 0) |
| `node --test --test-concurrency=1 tests/phase-02/f01-…/f01-workspace-manifest.test.mjs` | **13/13 pass** (exit 0) |
| `node --test --test-concurrency=1 tests/f01/*.test.mjs` | **79/79 pass** (exit 0) |
| `node --test --test-concurrency=1 tests/f03/*.test.mjs tests/f04/*.test.mjs` | **212/212 pass** (exit 0) |
| `node --test --test-concurrency=1 tests/phase-05/f02-…/f02-persist-banner.test.mjs` | **24/24 pass** (exit 0) |
| `pnpm vitest run --config tests/phase-04/vitest.config.ts` (full) | 48 files, **1098 passed, 4 failed** — 3 unauthorized dirty-worktree guards above + 1 concurrency timing flake; isolated `f01-package-and-purity` re-run 16/17 with only the dirty-tree guard red; `f07` pass |
| `pnpm install --frozen-lockfile` | `Lockfile is up to date … Already up to date`, `Done in 608ms` (exit 0) |
| `pnpm lint` | exit 0, no findings |
| `pnpm typecheck` | **8 projects `Done`** (agent, api, fitness, shared, storage, coach-engine, planner, web) (exit 0) |
| `env -u NODE_ENV pnpm test` | **172 files, 3013/3013 tests pass** (exit 0) |
| `NODE_ENV=production pnpm test` | **172 files, 3013/3013 tests pass** (exit 0) |
| `pnpm format:check` | `All matched files use Prettier code style!` (exit 0) |
| `pnpm build` | `apps/web` built: 389 modules, `dist/assets/index-f9G16p6f.js` 956.81 kB, CSS 12.01 kB, PWA precache 8 entries, `dist/sw.js` (exit 0) |

## Notes

- Caps respected: F02 has **42 Vitest tests** (≤ 50) and **3 `node --test` guard files** (≤ 15); no TZ matrix, no mutation, no fresh clone, no Playwright (DR-123 A / DR-109).
- Phase-end action: confirm the three dirty-worktree guards are green on the committed tree during the cross-phase pass (DR-123 B).
