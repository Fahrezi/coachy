# F01 App Foundation — Developer Report

- **Branch:** `phase-09-ui`
- **Feature:** F01 — app foundation (workspace links, `AppServices` seam, route tree/nav, UI primitives,
  `ai_coach` flag, real Settings screen, `HomePage` render-body fix)
- **Status:** complete in allowed files; command matrix green; QA-owned pins under `tests/**` remain
  untouched (see "QA-owned pins still stale").
- **Scope discipline:** only F01 Allowed Files and this report were edited. No `tests/**`, PM docs,
  `packages/**`, `apps/api/**`, `db/**`, `templates/**`, `README.md`, git or external dependencies
  were changed by this run.

## What is implemented (REQ-F01-1 … REQ-F01-12)

- **REQ-F01-1 — dependencies.** `apps/web/package.json` declares exactly the three new
  `workspace:*` links (`@coach/coach-engine`, `@coach/fitness`, `@coach/planner`) and no external
  package. `pnpm-lock.yaml` changes only in the `apps/web` importer.
- **REQ-F01-2 — `AppServices` seam.** `apps/web/src/app/services.tsx` exports `AppServices`,
  `AppServicesProvider`, `useAppServices`, `createBrowserAppServices`, `getBrowserAppServices`
  (lazy singleton), plus the additive `useOptionalAppServices`, `AppServicesGate` and
  `setBrowserAppServicesTimeZone` helpers. `apps/web/src/storage/localDb.ts` adds the
  `createBrowserAdapter(options?)` passthrough only. No render body constructs a store, adapter or
  clock; the browser wiring is built in an effect. `HomePage.tsx` resolves the review services in
  an effect (`B-07-07` fixed) while keeping one `h1`, the health probe and the pending-review card.
- **REQ-F01-3 — `useResource`.** `apps/web/src/app/useResource.ts` returns
  `loading | ready | empty | error` with `data`, `error`, `reload`; `loading` resets on dependency
  change/reload, the effect is cancellation-safe on unmount/dependency change, late resolves and
  rejections are dropped, nothing is logged and no rejection escapes.
- **REQ-F01-4 — routes and nav.** `App.tsx` mounts `/`, `/plan`, `/activity/:activityId`, `/trends`,
  `/advice`, `/strength`, `/fitness`, `/settings`, `/onboarding`, `/reviews` and `*` inside the
  shared shell. `AppShell.tsx` renders exactly the seven primary links in order Home, Plan, Trends,
  Advice, Strength, Fitness, Settings; every link has `min-h-11` and the nav wraps; `aria-current`
  is set only on the matching link (`matchPath`, trailing-slash and case variants); one `h1` inside
  the single `<main>` on every page; unknown paths render Not found with the nav.
- **REQ-F01-5 — honest stubs.** New `OnboardingPage`, `TrendsPage`, `AdvicePage`, `StrengthPage`,
  `FitnessPage`, `ActivityPage` render only the translation-file "arrives in feature F0N" line and
  one `h1`. `ActivityPage` renders the honest not-found line for an unknown id, never a crash, and
  no fake data.
- **REQ-F01-6 — flag/AI absence.** `apps/web/src/config/flags.ts` exports
  `FLAGS = Object.freeze({ ai_coach: false })`. No AI tab, route, card, setting or gateway URL
  exists; Settings shows the single static line "AI coach is not part of this build."; the built
  bundle contains no `gateway`/`openai`/`api key` string and no `ai_coach` occurrence.
- **REQ-F01-7 — Settings.** `SettingsPage.tsx` implements storage status (one persistence request
  per mount, denial banner only, plus the "data lives on this device" line), Export (`adapter.export()`
  → JSON download, empty/success/error), Import (file picker → shape check → `adapter.import()`,
  counts shown, malformed/`ImportValidationError`/rejection handled with no raw error text),
  Delete all (two-step confirm → per-record `delete` over `COLLECTION_NAMES`, no `export` or
  `import` shortcut, success/empty/error), units (`metric`/`imperial`) and timezone persisted to the
  newest `UserSettings` record, and the static AI line. All copy comes from `ui/translation.ts`; the
  persistence banner text lives only there.
- **REQ-F01-8 — primitives/formatters/translation.** `apps/web/src/ui/` has `LoadingLine`,
  `ErrorLine` (Retry), `EmptyLine`, `ChartFrame` (title, `ariaLabel`, text summary, optional table
  fallback, no animation), `formatters.ts` (pace/local date delegate to `@coach/shared`, distance
  and number with `—` placeholders on bad input), `translation.ts` (`UI_TRANSLATION_EN` with
  `{ nav, common, settings, states, charts } as const` + `formatUiText`), and `index.ts`.
- **REQ-F01-9 — dark/light.** `dark:` classes are present on the shell, all three state primitives,
  `ChartFrame`, Settings and stub pages; no toggle and no stored theme preference.
- **REQ-F01-10 — clocks/randomness.** New Phase 9 code uses `now` from `AppServices`; the only new
  `new Date()` sites are the browser factory in `app/services.tsx` and the `createBrowserAdapter`
  default clock injection in `storage/localDb.ts`. No `Date.now()`, no `Math.random()`.
- **REQ-F01-11 — package imports.** No deep-path package import and no re-implementation of a
  package calculation; the three links are declared and unused until F02–F04.
- **REQ-F01-12 — gates.** Evidence below.

## Notes / assumptions

- `userSettingsSchema` validates `timezone` as a bounded non-empty string; the screen additionally
  validates IANA membership via the shared `toLocalDate` probe before writing, so both schema
  failures (e.g. empty) and unknown zones show the one translated `invalidTimezone` message and
  write nothing.
- `StorageAdapter.import` exposes no dry-run flag; the counts from `adapter.import()` (the
  adapter's validated, all-or-nothing import summary) are what Settings displays, per the card's
  "file picker → `adapter.import()`, dry-run counts shown".
- Delete-all calls `list(collection, { includeDeleted: true })` and deletes every live record of
  every collection; already soft-deleted rows are skipped (they are already deleted), so the
  reported count is the number of live records removed.
- `apps/web/src/dev/LoadDemoProfileStub` remains rendered on Settings in DEV exactly as at HEAD
  (pre-existing DR-01 placeholder, pinned by `source-scan.test.ts`); the real labelled demo profile
  belongs to F02.
- Browser timezone falls back to the resolved runtime zone until a stored `UserSettings.timezone`
  is read/saved; Settings propagates it to the browser singleton through
  `setBrowserAppServicesTimeZone`.
- **Resumed-run fixes:** `SettingsPage.test.tsx` `fakeAdapter.read` cast to the overloaded
  `StorageAdapter['read']` type (fixes `TS2322` at line 75); two dev-owned `source-scan.test.ts`
  pins updated to the Phase 9 reality (persistence banner text now lives in `ui/translation.ts`;
  nav labels come from the translation in contract order, exact and stricter); the stored-timezone
  XSS assertion now waits for the loaded record; Prettier applied to the six flagged F01 files.

## Files

- Modified: `apps/web/package.json`, `pnpm-lock.yaml`, `apps/web/src/App.tsx`,
  `apps/web/src/App.test.tsx`, `apps/web/src/components/AppShell.tsx`,
  `apps/web/src/components/AppShell.test.tsx`, `apps/web/src/routes/HomePage.tsx`,
  `apps/web/src/routes/NotFoundPage.tsx`, `apps/web/src/routes/SettingsPage.tsx`,
  `apps/web/src/routes/SettingsPage.test.tsx`, `apps/web/src/routes/pages.test.tsx`,
  `apps/web/src/source-scan.test.ts`, `apps/web/src/storage/localDb.ts`.
- New: `apps/web/src/app/{services.tsx,useResource.ts,services.test.tsx,useResource.test.tsx}`,
  `apps/web/src/config/{flags.ts,flags.test.ts}`,
  `apps/web/src/routes/{OnboardingPage,TrendsPage,ActivityPage,StrengthPage,FitnessPage,AdvicePage}.tsx`,
  `apps/web/src/ui/{states.tsx,ChartFrame.tsx,formatters.ts,translation.ts,index.ts,states.test.tsx,ChartFrame.test.tsx,formatters.test.ts,translation.test.ts}`.
- `apps/web/src/routes/HomePage.test.tsx` needed no change and stays green.

## Evidence (command matrix)

| Command | Result |
|---|---|
| `pnpm install --frozen-lockfile` | Lockfile up to date, `Already up to date` (exit 0) |
| `pnpm lint` | Pass, 0 problems (exit 0) |
| `pnpm typecheck` | 8 projects `Done` incl. `apps/web` (exit 0) |
| `env -u NODE_ENV pnpm test` | 150 test files passed, 2839 tests passed (exit 0) |
| `NODE_ENV=production pnpm test` | 150 test files passed, 2839 tests passed (exit 0) |
| `pnpm format:check` | `All matched files use Prettier code style!` (exit 0) |
| `pnpm build` | Vite built 287 modules; `index-DJnLsFi9.js` 644.53 kB (gzip 198.04 kB), `index-CTtlpsFJ.css` 10.46 kB (gzip 3.01 kB), `parse.worker-BXngN-1k.js` 362.37 kB; PWA precache **8 entries (994.20 KiB)**; `dist/sw.js` generated (exit 0) |
| Bundle scan | No `gateway`/`openai`/`api key` and 0 `ai_coach` occurrences; app `fetch` call site remains `/api/health` only (the other minified `fetch` is the generated service-worker registration) |

## QA-owned pins still stale

`tests/**` was not edited in this run (prohibited; QA-owned per DR-111 C). No `tests/**` file is
modified in the working tree, so the following pre-authorized pins are still at HEAD and not yet
re-pinned by QA:

- **Route/nav/placeholder pins:** `tests/f03/{helpers,routes,viewport,source-guards,build}.mjs`,
  `tests/f04/{helpers,nav-active,source-guards}.mjs`,
  `tests/f05/build-artifacts.test.mjs` (only if it enumerates routes/assets),
  `tests/phase-05/f02-review-tables-migrations-persist/{f02-source-scan,f02-persist-banner}.test.mjs`,
  `tests/phase-06/f03-import-ui/f03-source-pins.test.mjs`,
  `tests/phase-06/f04-manual-entry-matching/f04-source-pins.test.mjs`,
  `tests/phase-07/f01-review-data-seam/f01-{route-nav-pins,source-pins}.test.mjs`,
  `tests/phase-07/f02-run-review/f02-source-pins.test.mjs`,
  `tests/phase-07/f03-strength-logging/f03-source-pins.test.mjs`,
  `tests/phase-07/f04-strength-review-followup/f04-source-pins.test.mjs`.
- **Dependency pins:** `tests/f01/lib.mjs` (`DR06_APP_DEPS.web`, `DR74_APP_DEPS_WEB` gain the three
  workspace links), `tests/f01/workspace-contract.test.mjs`,
  `tests/f04/dependency-contract.test.mjs`, and the `apps/web` lockfile-importer arm.
- **Inventory pins:** any README or guard that counts `apps/web/src` files (new `app/`, `config/`,
  `routes/*Page.tsx`, `ui/` modules).
- `tests/phase-09/` currently contains only `vitest.config.ts` (no QA acceptance tests present in
  the working tree yet).

In-repo developer-owned pins **were** updated inside allowed files: `App.test.tsx`,
`AppShell.test.tsx`, `routes/pages.test.tsx`, `routes/SettingsPage.test.tsx`,
`source-scan.test.ts`.
