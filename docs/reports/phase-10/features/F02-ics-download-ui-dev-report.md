# F02 ICS Download UI — Developer Report

- **Branch:** `phase-10-ics`
- **Feature:** F02 — `.ics` download on Plan and Settings (offline, no network)
- **Status:** complete in F02-allowed files; stable root/phase suites green; no `tests/**` edited by developer (QA-owned `tests/phase-10/f02-ics-download-ui/**` was being authored in parallel — see note below)
- **Scope discipline:** edited only `apps/web/src/calendar/**`, `apps/web/src/routes/PlanPage.tsx`, `apps/web/src/routes/SettingsPage.tsx`, `apps/web/src/routes/PlanPage.test.tsx`, `apps/web/src/ui/translation.ts` (additive), `apps/web/src/ui/translation.test.ts` (colocated group pin for the additive group, Phase 09 precedent), `apps/web/src/source-scan.test.ts` (additive paths), and this report. No `tests/**`, PM docs, git/deploy/secrets, deps, or new routes.

## Delivered (REQ-F02-1 … REQ-F02-9)

- **`apps/web/src/calendar/planIcsExport.ts`** — exports `PlanIcsPayload` and `loadPlanIcs(services)`:
  - newest `Plan` via `loadPlanRecords(services)` (malformed rows skipped as existing), newest `UserSettings` via `services.adapter.list('settings')` validated with `userSettingsSchema` and selected by the Phase 09 newest rule (`pickNewest`: `updatedAt`, tie smaller `id`); invalid settings rows ignored;
  - calls only F01 `buildPlanIcs` through the planner barrel bridge (`packages/planner/src/index.ts`) with `{ plan, timeZone: stored timezone ?? services.timeZone, defaultSessionTimes: stored ?? 05:30/05:00/18:00, now: services.now() }`;
  - returns `{ filename, content, eventCount }` or `null` when no valid plan; no `.ics` formatting in `apps/web`, no writes, no clock read, no network.
- **`apps/web/src/calendar/downloadIcs.ts`** — `downloadIcsText({ filename, content }): boolean` builds `Blob([content], { type: 'text/calendar;charset=utf-8' })`, creates an object URL, clicks one temporary `<a download>`, revokes the URL, and returns `false` on a missing object-URL API or any failure; never throws, logs, or claims saved.
- **`apps/web/src/calendar/IcsDownloadButton.tsx`** — one `IcsDownloadButton` (`services?: AppServices | null`; prop else `useOptionalAppServices()`, missing provider = error state):
  - states `loading | ready | preparing | saved | no-plan | error`; mount probe shows `calendar.noPlan` + disabled button honestly; click re-reads newest plan/settings, disables with `calendar.preparing`, downloads, then shows `calendar.saved` in a `role="status"` element; failures (`RangeError`, read rejection, unavailable object URL) show `calendar.error` + Retry (no raw error, no console); Retry reloads; double click while preparing starts no second generation; late resolves after unmount write no state;
  - button `type="button"`, `min-h-11`, `w-full sm:w-auto`, no fixed width > 320, `dark:` classes, accessible name from translation, hint linked by `aria-describedby`, text status never colour-only.
- **Mount points** — `/plan`: button only in the ready state with a non-null `PlanView` plan (not loading/empty/error shell; `PlanView` untouched, no new heading/link). `/settings`: new Calendar `<h2>` section between Export and Import; all existing headings/controls unchanged. No route/nav change.
- **Translation** — additive `calendar` group in `ui/translation.ts`: `heading`, `button`, `hint`, `preparing`, `saved`, `noPlan`, `error`, `retry` (the eight keys in REQ-F02-9; no existing key changed).
- **Tests** — colocated `apps/web/src/calendar/{planIcsExport.test.ts,downloadIcs.test.ts,IcsDownloadButton.test.tsx}` (13 tests); `PlanPage.test.tsx` updated to inject an `AppServices` adapter so `/plan` tests cover the mounted button; `source-scan.test.ts` additive path pins.

## Assumptions / notes

- `/plan` follows REQ-F02-1 and the Interface Contract literally: the button mounts only after `PlanView` has a non-null plan, so the no-plan disabled+hint state is visible on `/settings` and when the component is mounted directly (the empty `/plan` shell stays unchanged, DR-118).
- Mount runs `loadPlanIcs` once to detect no-plan; each click re-reads the newest plan/settings so a fresh timezone/session-time save is picked up. No generation caching.
- `calendar.filename` from `plan.md` was not added as a translation key because the F02 card REQ-F02-9 enumerates exactly eight keys; the filename is supplied by `buildPlanIcs` (`running-coach-plan.ics`).
- `apps/web/src/ui/translation.test.ts` top-level group list gained `calendar` (additive exact pin, same pattern as Phase 09 F02–F04 colocated translation pins) so root `pnpm test` stays green.

## Files

- New: `apps/web/src/calendar/planIcsExport.ts`, `apps/web/src/calendar/downloadIcs.ts`, `apps/web/src/calendar/IcsDownloadButton.tsx`, `apps/web/src/calendar/planIcsExport.test.ts`, `apps/web/src/calendar/downloadIcs.test.ts`, `apps/web/src/calendar/IcsDownloadButton.test.tsx`, this report.
- Modified: `apps/web/src/routes/PlanPage.tsx`, `apps/web/src/routes/SettingsPage.tsx`, `apps/web/src/routes/PlanPage.test.tsx`, `apps/web/src/ui/translation.ts`, `apps/web/src/ui/translation.test.ts`, `apps/web/src/source-scan.test.ts`.

## Command matrix

| Command | Result |
|---|---|
| `pnpm install --frozen-lockfile` | PASS — lockfile up to date (`Done in 865ms`) |
| `pnpm lint` | PASS — 0 problems (re-run after QA formatted its in-progress F02 test files) |
| `pnpm typecheck` | PASS — 8 projects `Done` (agent, api, fitness, shared, storage, planner, coach-engine, web) |
| `env -u NODE_ENV pnpm test` | PASS — 172 files, 3013 tests |
| `NODE_ENV=production pnpm test` | PASS — 172 files, 3013 tests |
| `pnpm format:check` | PASS — `All matched files use Prettier code style!` (also verified on every F02-touched file) |
| `pnpm build` | PASS — `apps/web` 389 modules, `index-f9G16p6f.js` 956.81 kB, CSS 12.01 kB, PWA precache 8 entries |
| `pnpm vitest run --config tests/phase-10/vitest.config.ts` (stable F01 + F02 export/download/button suites) | PASS — export 16/16, download 4/4, button 11/11, F01 49/49 |
| Phase 06 plan acceptance (`f03-plan-page`, `f04-plan-page`) | PASS — 6/6 unchanged |
| Phase 09 settings + F04 plan acceptance | PASS — settings 16/16, f04-plan 6/6 unchanged |
| Phase 09 source/wiring `node --test` pins | PASS — 54/54 |
| `tests/f04/source-guards.test.mjs` | PASS — 22/22 |

## QA-owned notes (not edited by developer)

- `tests/phase-09/f01-app-foundation/f01-ui-primitives.acceptance.test.tsx` — exact `Object.keys(UI_TRANSLATION_EN)` group list needs the additive `'calendar'` entry (pre-authorized copy-pin class, DR-123 C).
- `tests/phase-10/f02-ics-download-ui/**` was authored in parallel. At the last run: export 16/16, download 4/4, button 11/11 passed; the in-progress page/a11y suites reported 6 failures and the node pins 2 failures that are all test-fixture issues, not production defects:
  - `f02-pages.acceptance.test.ts` lines 148/227/304 pass `settings` (one object) to `createMemoryAdapter` instead of `[settings]`; the adapter only stores arrays, so stored timezone/session-time expectations must fall back; lines 152 and the a11y `waitForReady` helper assert exact `findByText('Week 1 long run')`, while the unchanged `PlanView` renders the title combined as `2026-12-05 · Week 1 long run`;
  - `f02-layout-pins.test.mjs` / `f02-source-pins.test.mjs` expect `['downloadIcs.ts', 'IcsDownloadButton.tsx', 'planIcsExport.ts']` while the directory sort yields `IcsDownloadButton.tsx` before lowercase `downloadIcs.ts`.
- Developer did not edit any `tests/**` file; these are flagged for QA.
