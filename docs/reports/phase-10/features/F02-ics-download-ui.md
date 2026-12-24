# F02 — `.ics` download on Plan and Settings (offline, no network)

## Goal

Give the user a working **Download calendar (.ics)** button on **Plan** and in a new **Calendar**
section of **Settings**, backed by the F01 `buildPlanIcs` builder and the user's stored `Plan` and
`UserSettings`: it generates the file in the browser from local data and hands it to the browser
as a `text/calendar` download. No network, no route, no nav entry, no new dependency. 375 px,
44 px targets, keyboard, accessible, dark/light — the Phase 09 UI standard.

## Spec References

- `COACH_APP_BUILD_PLAN_V2.md` Phase 10 option 2 (lines 557-559): "`.ics` download (RFC 5545) for
  the whole plan … works without any Google permission"; default times "from settings (for example
  Sat 05:30, Sun 05:00, strength 18:00)".
- `COACH_APP_ROADMAP.md` §2 phase 10; `docs/workflow/TIMELINE.md` phase 10.
- `docs/reports/phase-10/plan.md` §Interface Contracts; **DR-120, DR-121, DR-122, DR-123**.
- Phase 09 contracts: `AppServices { adapter, now, timeZone }` (`apps/web/src/app/services.tsx`,
  DR-110), `loadPlanRecords` (`apps/web/src/dashboard/records.ts`), `downloadExportBlob`
  (`apps/web/src/routes/SettingsPage.tsx`), one translation file (`apps/web/src/ui/translation.ts`,
  DR-87), 375 px / 44 px / keyboard / never colour-only (Review §4), DR-109 (no Playwright).

## Requirements

- **REQ-F02-1 — entry points.** One button component is mounted in **two** places: on `/plan`
  when a plan exists (inside the ready view — **not** the loading or empty shell) and in a new
  **Calendar** `<h2>` section on `/settings` (placed between the Export and Import sections).
  Label from the translation file. `type="button"`. **No** new route, no nav entry, no page.
- **REQ-F02-2 — data and generation.** `loadPlanIcs(services)` reads the newest `Plan` through
  `loadPlanRecords(services)` and the newest `UserSettings` through
  `services.adapter.list('settings')` validated with `userSettingsSchema`; it calls `buildPlanIcs`
  (`@coach/planner`) with `{ plan, timeZone, defaultSessionTimes, now: services.now() }`, where
  `timeZone` = stored `UserSettings.timezone` else `services.timeZone`, and `defaultSessionTimes` =
  stored values else `{ quality: '05:30', long: '05:00', strength: '18:00' }`. **No** `.ics`
  formatting logic is re-implemented in `apps/web`; returns `null` when no plan is stored.
- **REQ-F02-3 — download hand-off.** `downloadIcsText({ filename, content })` builds a
  `Blob(['…'], { type: 'text/calendar;charset=utf-8' })`, creates an object URL, clicks a
  temporary `<a download>` and revokes the URL — the `downloadExportBlob` pattern. When
  `URL.createObjectURL` is unavailable it returns `false` and the UI does **not** claim the file
  was saved. No throw reaches the component; no `console.*`.
- **REQ-F02-4 — states.** idle → preparing (button disabled, `calendar.preparing` text) → saved
  (`calendar.saved` text in a `role="status"` element) | no plan (`calendar.noPlan` hint, button
  `disabled`) | error (`calendar.error` text + a Retry button). No raw error message, no stack, no
  data rendered as HTML. A `buildPlanIcs` `RangeError` (e.g. an invalid stored timezone) is an
  error state, never a crash and never a partial file.
- **REQ-F02-5 — no network, no secrets, no storage writes.** No `fetch`, `XMLHttpRequest`,
  `WebSocket`, `sendBeacon`, external origin or URL of any kind; no OAuth, no Google API, no
  scope, no token; the app writes nothing to storage and opens no connection (the `/api/health`
  probe stays the only fetch site); no `console` output. `apps/web` keeps its exact dependency set
  (no new external or workspace dependency).
- **REQ-F02-6 — layout and accessibility.** Button `min-h-11` (44 px), `w-full sm:w-auto`, no
  fixed width > 320 px, wraps at 375 px; keyboard reachable and operable (`Enter`/`Space`);
  accessible name from the translation, hint linked by `aria-describedby`; status conveyed as
  text (never colour alone); `dark:` classes present; heading levels remain `h1` (page) then `h2`
  (section).
- **REQ-F02-7 — page contracts preserved.** `/plan`: exactly one `h1` reading `Plan` inside the
  single `<main>`; **no new `<a>` element** in the idle shell; the DR-118 idle `<p>` shape
  unchanged; the ImportPanel and the existing `PlanView` content unchanged. `/settings`: one `h1`;
  every existing section heading (Export, Import, Delete all, Units, Timezone, AI line) and
  control stays. `AppShell` nav unchanged (7 links).
- **REQ-F02-8 — untrusted text.** Plan titles, target labels, exercise names and any other text
  appear only inside the generated file (escaped by F01) and never as HTML in the UI; no
  `dangerouslySetInnerHTML`, no `innerHTML`. Template/plan rows that fail validation are skipped
  as they already are in `dashboard/records.ts`.
- **REQ-F02-9 — translation.** Every new user-facing string is a key in
  `apps/web/src/ui/translation.ts` (`calendar.heading`, `calendar.button`, `calendar.hint`,
  `calendar.preparing`, `calendar.saved`, `calendar.noPlan`, `calendar.error`, `calendar.retry`),
  additive only; no existing key changes.

## Scope In

- `apps/web/src/calendar/**`: `planIcsExport.ts`, `downloadIcs.ts`, `IcsDownloadButton.tsx` and
  colocated tests.
- `apps/web/src/routes/PlanPage.tsx` (+ `PlanPage.test.tsx`), `apps/web/src/routes/SettingsPage.tsx`
  (+ `SettingsPage.test.tsx`), `apps/web/src/dashboard/PlanView.tsx` / `PlanView.test.tsx` only if
  the button needs a slot passed through the view, `apps/web/src/ui/translation.ts` (additive),
  `apps/web/src/source-scan.test.ts` (additive path/list pin only).
- QA-owned guard re-pins listed in DR-123 C; new suites `tests/phase-10/f02-ics-download-ui/**`.

## Scope Out

- No Google Calendar permission, OAuth, scope, dedicated calendar, event sync or CRUD (M2 Phase 14).
- No new route, no nav item, no new page, no Settings density/UX redesign.
- No new dependency, no runtime calendar/tz library, no storage write, no migration.
- No export of a single session or a date range (whole plan only — build plan wording).
- No Playwright; no browser download assertion in a real browser (jsdom Blob/anchor stub plus
  source pins; the build plan's Google/Apple import check is an owner manual check at the review).

## Interface Contract

```ts
// apps/web/src/calendar/planIcsExport.ts
export interface PlanIcsPayload {
  readonly filename: string;   // 'running-coach-plan.ics'
  readonly content: string;    // CRLF ICS text from buildPlanIcs
  readonly eventCount: number;
}
export async function loadPlanIcs(services: AppServices): Promise<PlanIcsPayload | null>;

// apps/web/src/calendar/downloadIcs.ts
export function downloadIcsText(payload: { filename: string; content: string }): boolean;

// apps/web/src/calendar/IcsDownloadButton.tsx
export interface IcsDownloadButtonProps {
  readonly services?: AppServices | null; // explicit seam for tests; provider value otherwise
}
export function IcsDownloadButton(props: IcsDownloadButtonProps): ReactElement;
```

- `services` resolution: the explicit prop, else `useOptionalAppServices()` (`app/services.tsx`);
  a missing provider is a wiring error surfaced as the error state, never a store built in a
  render body.
- The component owns its own `loading | ready | no-plan | error` state; reload on Retry.
- `/plan` mounts `<IcsDownloadButton />` only after `PlanView` has a non-null plan;
  `/settings` mounts it inside the new `<h2>{text.calendar.heading}</h2>` section.

## Allowed Files

- `apps/web/src/calendar/**`
- `apps/web/src/routes/PlanPage.tsx`, `apps/web/src/routes/PlanPage.test.tsx`
- `apps/web/src/routes/SettingsPage.tsx`, `apps/web/src/routes/SettingsPage.test.tsx`
- `apps/web/src/dashboard/PlanView.tsx`, `apps/web/src/dashboard/PlanView.test.tsx` (only if a
  slot/prop is needed; otherwise untouched)
- `apps/web/src/ui/translation.ts` (additive keys only)
- `apps/web/src/source-scan.test.ts` (additive path/list pins only; no assertion removed)
- **QA-owned (pre-authorized, exact/stricter only — DR-123 C):**
  `tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx`,
  `tests/phase-06/f04-manual-entry-matching/f04-plan-page.acceptance.test.tsx`,
  `tests/phase-09/f01-app-foundation/f01-settings.acceptance.test.tsx`,
  `tests/phase-09/f04-plan-activity-trends-7e/f04-plan.acceptance.test.tsx`,
  `tests/phase-09/f04-plan-activity-trends-7e/{f04-source-pins,f04-wiring-pins}.test.mjs`,
  `tests/phase-09/f03-dashboard-home-advice/f03-wiring-pins.test.mjs`,
  `tests/f03/{helpers.mjs,routes.test.mjs,source-guards.test.mjs,viewport.test.mjs}`,
  `tests/f04/{helpers.mjs,source-guards.test.mjs}`,
  `tests/phase-05/f02-review-tables-migrations-persist/f02-persist-banner.test.mjs`,
  `tests/phase-06/f03-import-ui/f03-source-pins.test.mjs`,
  `tests/phase-07/f01-review-data-seam/f01-route-nav-pins.test.mjs`, and any other source pin that
  enumerates `apps/web/src` files or `/plan`/`/settings` copy; new suites
  `tests/phase-10/f02-ics-download-ui/**`.

Not pre-authorized: `tests/f07/**`, `tests/f02/**`, `tests/phase-02/**`, `tests/phase-03/**`,
`packages/**` guards, and any no-network / no-AI / privacy / accessibility assertion that would
need weakening (those must stay green unedited).

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F02-1 | Both `/plan` (with a stored plan) and `/settings` render a button whose accessible name is `calendar.button`; both call the same component | jsdom acceptance on both pages |
| AC-F02-2 | Clicking on `/plan` in the ready state produces a `text/calendar;charset=utf-8` Blob whose text equals `buildPlanIcs(...)` for the stored plan, and a download with filename `running-coach-plan.ics`; the saved status text appears | jsdom acceptance with an injected download spy + `buildPlanIcs` oracle |
| AC-F02-3 | `/settings` produces the identical content for the same plan/settings; stored `UserSettings.timezone` and `defaultSessionTimes` are used, and with no stored settings the fallbacks (`services.timeZone`, 05:30/05:00/18:00) are used | jsdom acceptance, two settings fixtures |
| AC-F02-4 | With no plan stored, the button is `disabled` and the `calendar.noPlan` hint is shown (no file, no error) | jsdom acceptance (both pages) |
| AC-F02-5 | Storage read failure, a `buildPlanIcs` `RangeError` (invalid stored zone/time) and an absent `URL.createObjectURL` each render the translated error/hint text, never a raw error, never a file, never a crash, no `console` output | jsdom acceptance per failure mode |
| AC-F02-6 | No network: the module and pages contain no `fetch`/`XMLHttpRequest`/`WebSocket`/`sendBeacon`/external origin; `/api/health` remains the only fetch site; no Google/OAuth/scope/calendar-API token appears anywhere in `apps/web/src` | source pins + `apps/web/src/source-scan.test.ts` |
| AC-F02-7 | No new route and no nav change: route list and 7-link nav unchanged; `/plan` still one `h1` `Plan`, no `<a>` in the idle shell, DR-118 `<p>` shape intact; `/settings` one `h1` with all existing headings/controls | page-contract acceptance + `tests/f03` route/nav pins |
| AC-F02-8 | 375 px / 44 px / a11y / keyboard / dark-light: no fixed width > 320 px in new files, `min-h-11` on the button, keyboard activation works, status is text in `role="status"`, `aria-describedby` hint, `dark:` classes present, no colour-only meaning | jsdom acceptance + viewport/source guards |
| AC-F02-9 | Offline: generation and download touch only local data (`AppServices.adapter`, `services.now()`, `services.timeZone`); no storage write, no new storage key, no IndexedDB migration | jsdom acceptance with a read-only spy adapter + source pins |
| AC-F02-10 | `apps/web` dependency set unchanged (no new external or workspace dependency); `apps/web/src/calendar/**` is the only new source directory; every new user-facing string is in `ui/translation.ts`; no HTML injection (`dangerouslySetInnerHTML`/`innerHTML` absent) | `tests/f01` dependency guards + source pins |

## Required Test Coverage

- **Happy path:** `/plan` and `/settings` click → Blob type/filename/content equal to the
  `buildPlanIcs` oracle; saved status shown; both pages reachable without a provider error.
- **Boundaries:** empty plan list (no-plan state); settings missing; `URL.createObjectURL`
  undefined; a plan with a single session and with many weeks (counts reflected in the file).
- **Invalid input:** stored settings row that fails `userSettingsSchema` (ignored / fallback);
  invalid stored timezone → error state; malformed plan rows skipped as in `dashboard/records.ts`.
- **Failure modes:** adapter `list` rejection → error state + Retry recovers; double click while
  preparing does not start a second generation; late resolve after unmount writes no state.
- **Security/XSS:** plan title/label carrying `<img onerror>`, `</script>`, `\r\n` never appears as
  HTML in the DOM, only inside the generated file (escaped); no `dangerouslySetInnerHTML`.
- **Offline / 375 px / a11y:** no fixed px width > 320, `min-h-11`, keyboard operation, accessible
  name + described-by hint, `role="status"` text, dark/light classes; no network in the click path
  (a fetch spy must stay uncalled).
- **Privacy invariants:** no storage writes, no network, no `console.*`, no download when no plan.
- **Regression:** the `/plan` and `/settings` page contracts, the 7-link nav and the phase-09
  source pins stay green (re-pinned only where pre-authorized).

## Risks / Notes

- **Pin churn.** Mounting a button on `/plan` and adding a section on `/settings` can break exact
  `apps/web` source/copy pins written in Phase 03–09; DR-123 C pre-authorizes exact/stricter
  re-pins. QA must not edit `tests/f07/**`, `tests/f02/**`, `tests/phase-02/03/**` or any
  `packages/**` guard.
- **`@coach/planner` `exports` gap (`B-09-09`).** Import `buildPlanIcs` through the barrel the way
  Phase 09 F02 already imports the planner (relative bridge to
  `packages/planner/src/index.ts` inside `apps/web` if the specifier fails to resolve; the
  `/plan`-side bundle already carries `@coach/planner`). No manifest change in this phase.
- **jsdom has no real download.** The download is verified against a spy on the Blob/anchor path
  plus the byte-equal content; a real browser import check is an owner manual check at the review
  (plan §Acceptance-to-Test Map).
- **Bundle size.** `buildPlanIcs` is small and dependency-free; the `/plan` chunk already loads
  `@coach/planner`. Record the build size in the dev report; no byte pin.
