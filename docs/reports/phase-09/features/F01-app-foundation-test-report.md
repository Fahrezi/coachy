# F01 App Foundation — Test Report

- **Branch:** `phase-09-ui`
- **Feature:** F01 — app foundation (workspace links, `AppServices` seam, `useResource`, route tree/nav,
  UI primitives + translation, `ai_coach` flag, real Settings screen, `HomePage` render-body fix)
- **Scope:** QA acceptance tests (`tests/phase-09/f01-app-foundation/**`) and this report only. No test
  rewritten, no production/config/PM doc edited, no pin or assertion weakened.
- **Verdict:** **PASS** — 0 defects, 0 adaptations required.

## Acceptance criteria

| Id | Criterion | Planned evidence | Result |
|---|---|---|---|
| AC-F01-1 | `apps/web` declares exactly the three new `workspace:*` links, no external package; `apps/web` lockfile importer matches | `f01-workspace-deps-pins.test.mjs`: exact runtime (11) / dev (11) / script sets, five workspace links → `link:../../packages/<name>`, no forbidden dependency anywhere, no `dexie` in `apps/web` | PASS |
| AC-F01-2 | `AppServices` provider/hook/factory/singleton behave as specified; `HomePage` no longer builds services in a render body; one `h1`, health probe, pending card intact | `f01-services-resource.acceptance.test.tsx` (9 tests) + `f01-source-pins.test.mjs` module/export pins | PASS |
| AC-F01-3 | `useResource` covers loading/ready/empty/error + reload, cancels on unmount, no post-unmount state write, no console output | `f01-services-resource.acceptance.test.tsx` | PASS |
| AC-F01-4 | Eleven routes, seven-link nav in order, one `h1` / one `<main>`, `aria-current` only on match, ≥ 44 px links at 375 px, Not found with nav | `f01-routes-nav.acceptance.test.tsx` (12 tests) + `f01-source-pins.test.mjs` route/nav order, `min-h-11`, `flex-wrap`, no fixed width > 320 px | PASS |
| AC-F01-5 | Stubs render their honest line, no fake data, unknown activity id renders not-found without crash | `f01-routes-nav.acceptance.test.tsx` + `f01-source-pins.test.mjs` (all stub modules present) | PASS |
| AC-F01-6 | `ai_coach` is `false` and frozen; no AI tab/route/setting/gateway URL; only `/api/health` fetch | `f01-flags-ai.acceptance.test.ts` (frozen single key) + `f01-source-pins.test.mjs` (no `ai_coach` outside flags, no AI/gateway copy outside `ui/translation.ts`, no AI route path, single fetch site `api/health.ts`, no external origin URL) | PASS |
| AC-F01-7 | Settings export/import dry-run counts/delete-all two-step confirm/units/timezone persist, static AI line, all states present | `f01-settings.acceptance.test.tsx` (16 tests) + `f01-source-pins.test.mjs` delete-all iterates `COLLECTION_NAMES` per record with `includeDeleted`, no `import`/`export` shortcut | PASS |
| AC-F01-8 | Primitives render state text; `ChartFrame` has text summary, `ariaLabel`, no color-only meaning; formatters delegate to `@coach/shared`; one translation file | `f01-ui-primitives.acceptance.test.tsx` (12 tests) + `f01-source-pins.test.mjs` contracted exports and translation groups | PASS |
| AC-F01-9 | `dark:` classes on shell and primitives/pages, no toggle, no stored preference | `f01-source-pins.test.mjs`: `dark:` on 11 files, no `matchMedia`/`prefers-color-scheme`/`data-theme`/theme storage/theme copy | PASS |
| AC-F01-10 | No `Date.now()`, bare `new Date()`, or `Math.random()` in new Phase 9 code | `f01-source-pins.test.mjs`: zero `Date.now`/`Math.random` in `apps/web/src`, bare `new Date()` only in the four browser factories, `ui/`/`config/`/`routes/` clock-free | PASS |
| AC-F01-11 | Only public-barrel `@coach/*` imports, no deep path, no re-implemented calculation | `f01-source-pins.test.mjs`: imports restricted to the five barrels; production code currently uses only `@coach/shared`, `@coach/storage` | PASS |
| AC-F01-12 | `lint`, `format:check`, `typecheck`, `pnpm test`, `pnpm build`, Phase 01–09 guards green | Command matrix below (all exit 0) | PASS |

## Command matrix

| Command | Result |
|---|---|
| `node --test tests/phase-09/f01-app-foundation/*.test.mjs` (run 1) | 2 files, 8 suites, **19/19 tests pass**, 0 fail (exit 0) |
| `node --test tests/phase-09/f01-app-foundation/*.test.mjs` (run 2) | **19/19 tests pass**, 0 fail (exit 0) — deterministic |
| `pnpm exec vitest run --config tests/phase-09/vitest.config.ts` | 5 files, **50/50 tests pass** (exit 0) |
| `pnpm install --frozen-lockfile` | Lockfile up to date, `Already up to date` (exit 0) |
| `pnpm lint` | Pass, 0 problems (exit 0) |
| `pnpm typecheck` | 8 projects `Done` incl. `apps/web` (exit 0) |
| `env -u NODE_ENV pnpm test` | 150 test files, **2839/2839 tests pass** (exit 0) |
| `NODE_ENV=production pnpm test` | 150 test files, **2839/2839 tests pass** (exit 0) |
| `pnpm format:check` | `All matched files use Prettier code style!` (exit 0) |
| `pnpm build` | 287 modules; `index-DJnLsFi9.js` 644.53 kB (gzip 198.04 kB), `index-CTtlpsFJ.css` 10.46 kB (gzip 3.01 kB), `parse.worker-BXngN-1k.js` 362.37 kB; PWA precache **8 entries (994.20 KiB)**; `dist/sw.js` generated (exit 0) |

## Adaptations

- **None.** Both `node --test` runs and both full `pnpm test` runs passed without any failure, so no
  DR-111 pre-authorized pin update was required or applied by this QA pass. The pre-authorized pin
  families listed in the card / DR-111 C were already current in the working tree and were left
  untouched; nothing was removed, widened or weakened.

## Defects

- **None (0 open).**

## Notes (non-blocking)

- `pnpm build` precache is 8 entries / 994.20 KiB; no byte pin exists (`tests/f03/build.test.mjs`
  checks artifacts only) — reported, not pinned.
- Dev-report assumptions accepted as recorded: `StorageAdapter.import` exposes no dry-run flag so the
  validated import summary counts are shown; delete-all skips already-soft-deleted rows and reports
  live records removed; `src/dev/LoadDemoProfileStub` stays on Settings in DEV (pre-existing DR-01
  placeholder, real demo profile in F02).
- DR-113 (2-year dataset render budget) is a Phase 09 phase-level/F04 measurement, not an F01 item.
- No protocol/testing-harness changes were needed; jsdom environment only (no Playwright, DR-109).
