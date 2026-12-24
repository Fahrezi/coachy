# F01 — App foundation: workspace links, `AppServices` seam, route tree/nav, UI primitives, Settings, `ai_coach` flag

## Goal

Give Phase 9 its plumbing so F02–F04 are presentational: link `@coach/fitness`, `@coach/planner` and
`@coach/coach-engine` into `apps/web`, add one `AppServices` seam (adapter + clock + timezone) with a
cancellation-safe resource hook, extend the route tree and nav to the nine screens, add the shared UI
primitives (loading/error/empty states, chart frame, formatters, one UI translation file, dark/light
classes), create the `ai_coach` flag (default off, nothing AI in the UI), replace the Settings
placeholder with the real Settings screen, and move `HomePage`'s review-services construction out of
its render body (`B-07-07`).

## Spec References

- `COACH_APP_BUILD_PLAN_V2.md` Phase 9 (screens list incl. Settings; loading/error/empty states;
  "Use TanStack Query over the StorageAdapter"; dark/light; 375 px; accessible).
- `COACH_APP_REVIEW_SPEC.md` §4 (375 px, 44 px, keyboard, never color-only, one translation file).
- `COACH_APP_ROADMAP.md` §3 (AI-readiness: `ai_coach` flag default off, source `rule|ai`, no gateway
  URL, no AI settings in M1/M2), §4 (Advice tab replaces the Coach tab).
- `docs/reports/decisions.md` DR-84 (mounting), DR-85 (jsdom), DR-86 (services seam), DR-108 (no new
  deps), DR-109 (no Playwright), DR-110 (UI plumbing defaults), DR-111 (pins).

## Requirements

- REQ-F01-1: `apps/web/package.json` declares exactly three additional dependencies —
  `@coach/fitness`, `@coach/planner`, `@coach/coach-engine`, each `workspace:*` — and no external
  package. `pnpm-lock.yaml` changes in the `apps/web` importer only.
- REQ-F01-2: `AppServices` (`adapter`, `now`, `timeZone`) exists with provider, hook, browser factory
  and lazy singleton (interface contract in `plan.md`). No render body constructs a store, adapter or
  clock (also fixes `B-07-07` in `HomePage.tsx`: one `h1`, the health probe and the F01 pending-review
  card stay). The lazy singleton is safe to import without IndexedDB.
- REQ-F01-3: `useResource` returns `loading | ready | error | empty | ready`, cancels on unmount,
  never writes state after unmount, never logs. `reload()` re-runs the loader.
- REQ-F01-4: Route tree is `/`, `/plan`, `/activity/:activityId`, `/trends`, `/advice`, `/strength`,
  `/fitness`, `/settings`, `/onboarding`, `/reviews`, `*` (Not found). Nav has exactly the seven
  primary links in the order Home, Plan, Trends, Advice, Strength, Fitness, Settings; every link is a
  minimum 44 px tall at 375 px; `aria-current="page"` only on the matching link; every page renders one
  `h1` inside the single `<main>`; unknown paths render Not found with the nav.
- REQ-F01-5: The new pages exist as honest stubs (`/trends`, `/advice`, `/strength`, `/fitness`,
  `/onboarding`, `/activity/:activityId`) that render a "this screen arrives in feature F0N" line
  from the translation file and no fake data; `/activity/:activityId` with an unknown id renders a
  not-found line, never a crash. Plan, Reviews and Home keep their current behaviour.
- REQ-F01-6: `FLAGS = Object.freeze({ ai_coach: false })` in `apps/web/src/config/flags.ts`. No
  component reads it to show AI UI. The bundle contains no AI tab, no AI route, no AI setting control
  and no gateway URL; the only network call in the app remains the same-origin `/api/health` probe.
- REQ-F01-7: Settings screen (replaces the placeholder): storage status (persistence request state
  as today, plus one honest line on where data lives), Export (download the `ExportBlob` JSON via
  `adapter.export()`), Import (file picker → `adapter.import()`, dry-run counts shown), Delete all
  local data (two-step confirm, `adapter.export()`-independent per-record delete of every collection),
  units (`metric` / `imperial`, persisted to `UserSettings`), timezone (text/select of the zone,
  persisted), and the static line "AI coach is not part of this build." Every action has a
  loading/success/error/empty state; all text from the translation file; no raw error text.
- REQ-F01-8: UI primitives in `apps/web/src/ui/`: `LoadingLine`, `ErrorLine` (with Retry),
  `EmptyLine`, `ChartFrame` (a single SVG chart contract: `title`, `ariaLabel`, text summary/table
  fallback, no animation, no color-only encoding), number/pace/date formatters that delegate to
  `@coach/shared` units and the shared date helpers, and `apps/web/src/ui/translation.ts` — the one
  file for Phase 9 strings (English first; review labels come from `REVIEW_TRANSLATION_EN`).
- REQ-F01-9: Dark/light follows `prefers-color-scheme` (Tailwind `dark:` classes on the shell and the
  primitives; no toggle, no stored preference) — DR-110.
- REQ-F01-10: Nothing in `apps/web` imports `Date.now()`, `new Date()` without an injected `now`, or
  `Math.random()` in new Phase 9 code; `now` and the timezone come from `AppServices`.
- REQ-F01-11: The three new workspace links are imported only for pure functions from the packages'
  public barrels (`@coach/fitness`, `@coach/planner`, `@coach/coach-engine`); no deep path import, no
  re-implementation of a package calculation.
- REQ-F01-12: `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` stay green; the PWA precache
  grows only by the new bundle (no new precache entry count change beyond the manifest).

## Scope In

- `apps/web/package.json`, `pnpm-lock.yaml` (`apps/web` importer).
- `apps/web/src/app/**` (`services.tsx`, `useResource.ts`), `apps/web/src/ui/**`
  (`states.tsx`, `ChartFrame.tsx`, `formatters.ts`, `translation.ts`, `index.ts`),
  `apps/web/src/config/flags.ts`.
- `apps/web/src/App.tsx`, `apps/web/src/components/AppShell.tsx`, `apps/web/src/routes/**`
  (`HomePage.tsx` fix, `SettingsPage.tsx` real screen, new stub pages).
- `apps/web/src/storage/localDb.ts` only if the adapter factory needs an options passthrough.

## Scope Out

- No onboarding logic, no feasibility/plan generation (F02), no engine evaluation, no advice or
  adjustment handling (F03), no Plan/Activity/Trends/Strength data rendering (F04).
- No new external dependency, no `@tanstack/react-query`, no chart library, no i18n library, no
  date library, no Playwright.
- No AI, no Coach tab, no AI settings, no gateway URL.
- No change to `packages/**`, `apps/api/**`, `db/**`, `templates/**`, `README.md`.

## Interface Contract

As in `plan.md` §"Interface Contracts": `AppServices`, `AppServicesProvider`, `useAppServices`,
`createBrowserAppServices`, `getBrowserAppServices`, `useResource<T>(load, deps)`,
`FLAGS.ai_coach`, the route list and nav order, `LoadingLine` / `ErrorLine` / `EmptyLine` /
`ChartFrame`, `formatDistanceKm`, `formatPace`, `formatLocalDate`, and the `translation.ts` export
shape `{ nav, common, settings, states, charts }` with `as const` literal objects.

## Allowed Files

- `apps/web/package.json`, `pnpm-lock.yaml`
- `apps/web/src/app/**`
- `apps/web/src/ui/**`
- `apps/web/src/config/**`
- `apps/web/src/App.tsx`
- `apps/web/src/components/**`
- `apps/web/src/routes/HomePage.tsx`, `apps/web/src/routes/SettingsPage.tsx`,
  `apps/web/src/routes/NotFoundPage.tsx` and the new stub pages
  `apps/web/src/routes/{OnboardingPage,TrendsPage,ActivityPage,StrengthPage,FitnessPage,AdvicePage}.tsx`
- `apps/web/src/storage/localDb.ts` (options passthrough only)
- Colocated `*.test.ts(x)` next to any file above

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F01-1 | `apps/web` declares exactly the three new workspace links, no external package; lockfile `apps/web` importer matches | dependency guards (re-pinned, DR-111) |
| AC-F01-2 | `AppServices` provider/hook/factory/singleton behave as specified; `HomePage` no longer constructs services in a render body; one `h1`, health probe and pending card intact | jsdom acceptance + source pin |
| AC-F01-3 | `useResource` covers loading, ready, empty, error + reload, cancels on unmount, no state write after unmount, no console output | jsdom acceptance |
| AC-F01-4 | Route tree and 7-item nav exactly as specified on every page incl. Not found and `/activity/:id`; one `h1`, one `<main>`, `aria-current` on the matching link only; ≥ 44 px link height at 375 px | jsdom route/nav acceptance |
| AC-F01-5 | Stub pages render their honest line, no fake data, no crash on unknown activity id | jsdom acceptance |
| AC-F01-6 | `ai_coach` is `false`; no AI tab/route/setting/gateway URL in the source or the built bundle; rendering any route makes no network call beyond `/api/health` | source scan + flag test |
| AC-F01-7 | Settings: export produces a valid `ExportBlob`; import shows dry-run counts; delete-all removes every collection after a two-step confirm; units and timezone persist to `UserSettings`; the AI line is static; loading/success/error/empty states present | jsdom acceptance with a fake adapter |
| AC-F01-8 | Primitives render the required state text; `ChartFrame` exposes a text summary, `ariaLabel`, and no color-only meaning; formatters delegate to `@coach/shared` | jsdom acceptance |
| AC-F01-9 | Dark/light classes present on shell and primitives (`dark:` variants), no toggle, no stored preference | source pin |
| AC-F01-10 | No `Date.now()`, bare `new Date()`, or `Math.random()` in new Phase 9 code | source scan |
| AC-F01-11 | Imports only from package barrels; no deep path import | source scan |
| AC-F01-12 | `lint`, `format:check`, `typecheck`, `pnpm test`, `pnpm build`, and the Phase 01–09 guards pass with the DR-111 re-pins applied | command matrix |

## Required Test Coverage

- Happy path: provider → resource hook → ready data; Settings export/import/delete/units/timezone.
- Boundaries: 375 px nav wrap; unknown activity id; empty adapter (zero records) renders empty states;
  adapter throwing renders the error line and Retry recovers.
- Invalid input: malformed imported file → clear error, nothing written; invalid timezone text →
  rejected by `userSettingsSchema` with a clear message.
- Failure modes: adapter rejecting on export/import/delete; `navigator.storage` missing.
- Security/XSS: a template/record string containing a script tag or markup renders as text in every
  new primitive; no inline handlers.
- Offline / 375 px: no network call except `/api/health`; no fixed widths; ≥ 44 px targets.
- Privacy invariants: nothing leaves the device; no logging of record values; no AI code path.

## Risks / Notes

- **Pin churn (pre-authorized, DR-111):** `tests/f03/{helpers,routes,viewport,source-guards,build}.mjs`,
  `tests/f04/{helpers,nav-active,source-guards}.mjs`,
  `tests/phase-05/f02-review-tables-migrations-persist/{f02-source-scan,f02-persist-banner}.test.mjs`,
  `tests/phase-06/f03-import-ui/f03-source-pins.test.mjs`,
  `tests/phase-06/f04-manual-entry-matching/f04-source-pins.test.mjs`,
  `tests/phase-07/f01-review-data-seam/f01-{route-nav-pins,source-pins}.test.mjs`,
  `tests/phase-07/f02-run-review/f02-source-pins.test.mjs`,
  `tests/phase-07/f03-strength-logging/f03-source-pins.test.mjs`,
  `tests/phase-07/f04-strength-review-followup/f04-source-pins.test.mjs`,
  `tests/f01/lib.mjs` (`DR06_APP_DEPS.web` / `DR74_APP_DEPS_WEB` gain the three workspace links),
  `tests/f01/workspace-contract.test.mjs`, `tests/f04/dependency-contract.test.mjs`, and any README
  inventory pin that counts `apps/web/src` files. QA applies each as **exact + stricter**: the new nav
  set, the new route set, the new dependency set, nothing removed or widened.
- In-repo vitest pins that must be updated by the developer inside the allowed files:
  `apps/web/src/App.test.tsx`, `components/AppShell.test.tsx`, `routes/pages.test.tsx`,
  `routes/HomePage.test.tsx`, `routes/SettingsPage.test.tsx`, `source-scan.test.ts`.
- `pnpm build` precache size grows; no byte pin exists (`tests/f03/build.test.mjs` checks artifacts,
  not the precache figure) — the new figure is reported, not pinned.
- Settings delete-all must not use `adapter.import` with an empty blob as a shortcut unless the
  adapter's semantics are verified in the dev report; per-record `delete` over `COLLECTION_NAMES` is
  the default.
