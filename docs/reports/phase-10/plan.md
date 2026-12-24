# Phase 10 Plan — calendar `.ics` download only

## Goal

Let the user take the whole generated plan into any calendar app with **one offline download**:
a pure RFC 5545 `.ics` builder in `packages/planner` (`buildPlanIcs`) that emits one `VEVENT` per
planned session with a **stable UID** derived from the session ULID, a `VTIMEZONE` for the user's
IANA zone, `VALARM` reminders 12 h and 1 h before every long run, and a `DESCRIPTION` carrying the
session structure and target paces; and a download button on **Plan** and **Settings** in
`apps/web` that writes the file from local data with **no network**. **No Google Calendar
permission, OAuth scope or sync** (build plan Phase 10 option 2 only; roadmap Phase 10).

## Spec Sources

- `COACH_APP_BUILD_PLAN_V2.md` — **Phase 10 option 2 only** (lines 547-561): ".ics download
  (RFC 5545) for the whole plan, with stable UIDs, VTIMEZONE for the user's zone, and VALARM. This
  works without any Google permission." Tests: "the ICS output parses with an iCalendar parser;
  event counts and times match the plan; re-export after a change keeps UIDs stable". Acceptance:
  "importing the .ics into Google and Apple Calendar shows correct local times". Option 1 (Google
  Calendar sync, scopes, dedicated calendar) is **M2 Phase 14**, not this phase.
- `COACH_APP_ROADMAP.md` — §2 phase 10 row: "Calendar `.ics` download — v2 Phase 10, option 2
  only — Needs no Google permission"; phase 14 row: ".ics already works from M1".
- `docs/workflow/TIMELINE.md` — phase 10 row (Step 5 / **6 h total with phase 8**), DR-04 (owner
  gate).
- `docs/reports/phase-10/execution-rules.md` — max **4** cards (likely 2-3), exact ISO time-log
  rows, developer + QA test authoring in parallel, per-feature caps **50 Vitest / 15 `node --test`
  guard files**, no mutation testing, no TZ matrix, no per-feature fresh clone, PM pre-authorizes
  pins, one phase-end pass, scope = `.ics` download only.
- Contracts in force: `UserSettings` (`packages/shared/src/domain/settings.ts` — `timezone`,
  `defaultSessionTimes: { quality, long, strength }` HH:MM), `Plan`/`PlanWeek`/`PlannedSession`
  (`packages/shared/src/domain/plan.ts` — ULID `id`, `weekNo`, `date`, `slot`, `title`,
  `plannedDistanceM`, `targets: { label, paceSecPerKm|null }[]`, `strengthTemplate`), DR-44 C
  (calendar mechanism rule), DR-109 (no Playwright), DR-111 C (pre-authorized pin class),
  DR-118/DR-119 (Phase 09 gate), DR-120 … DR-124 (this phase).

## Scope In

- `packages/planner/src/ics.ts` (`buildPlanIcs`) + barrel export + colocated tests — pure: no
  I/O, no `Date.now()`, no argless `new Date()`, no randomness, no network, no console.
- One `VEVENT` per `PlannedSession` across all weeks (strength included), `VTIMEZONE` for the
  user's zone, two `VALARM`s on every `slot === 'long'` session, `DESCRIPTION` with week/phase/
  distance/target paces/structure, `SUMMARY` = session title, stable UID, `SEQUENCE:<version>`.
- `apps/web`: an ICS export module (`buildPlanIcs` + newest stored `Plan` + newest `UserSettings`),
  a Blob download helper, one download button component mounted on **Plan** (when a plan exists)
  and in a new **Calendar** section of **Settings**; additive translation keys.
- Root **test-only** dev dependency `ical.js` (DR-121) for the QA parser assertions; guard pins
  re-pinned exact/additive.
- Acceptance suites under `tests/phase-10/**`.

## Scope Out

- **No Google Calendar sync, OAuth, scope, dedicated calendar, event CRUD, permission or network
  call of any kind** (M2 Phase 14). No Drive, no account, no `apps/api`, no `db/`, no `templates/`.
- No runtime dependency: no tz database/library, no calendar library in `apps/web` or
  `packages/*`; the builder uses `Intl.DateTimeFormat` + `Date.UTC` only.
- No new storage collection, no Dexie migration, no schema change (`UserSettings`,
  `defaultSessionTimes`, `Plan` already carry everything needed).
- No new route, no nav entry, no new page; `/plan` and `/settings` page contracts preserved.
- No Playwright (DR-109 holds); "import into Google and Apple Calendar" is an **owner manual
  check** at the phase review (honest: it cannot be automated offline).
- No README refresh (README's "Calendar sync" line stays true — `.ics` is a local export; `B-08-14`
  stays open), no Phase 11 demo data, no Strava.

## Feature List

| Id | Feature | Allowed files | Depends on |
|---|---|---|---|
| F01 | RFC 5545 `.ics` builder in `packages/planner`: `buildPlanIcs` (stable UIDs, `VTIMEZONE`, `VALARM` 12 h/1 h on long runs, `DESCRIPTION` structure + target paces, default times from `UserSettings.defaultSessionTimes`, CRLF/folding/escaping, fail-closed guards) + root test-only parser dependency | `packages/planner/src/ics.ts`, `packages/planner/src/ics.test.ts`, `packages/planner/src/index.ts`, `packages/planner/src/index.test.ts`, `package.json` (root `devDependencies` +1: `ical.js`), `pnpm-lock.yaml` | none |
| F02 | `.ics` download UI: export module + Blob download helper + one download button on **Plan** and in a **Calendar** section of **Settings**; offline, 375 px, 44 px, accessible; no network, no new route | `apps/web/src/calendar/**`, `apps/web/src/routes/PlanPage.tsx`, `apps/web/src/routes/SettingsPage.tsx`, `apps/web/src/ui/translation.ts` (additive), `apps/web/src/source-scan.test.ts` (additive path/list pin), `apps/web/src/routes/PlanPage.test.tsx`, `apps/web/src/routes/SettingsPage.test.tsx`, `apps/web/src/dashboard/PlanView.test.tsx` | F01 |

QA test authoring runs in parallel with each developer build (`tests/phase-10/fNN-*/**`,
`tests/fixtures/phase-10/**`). One guard re-pin pass, one fresh clone and one Phase 01–10
regression after F02 (DR-123).

## Interface Contracts

### `packages/planner/src/ics.ts` (F01)

```ts
/** Default wall-clock session times, `HH:MM` — the `UserSettings.defaultSessionTimes` shape. */
export interface PlanIcsSessionTimes {
  readonly quality: string;
  readonly long: string;
  readonly strength: string;
}

export interface PlanIcsInput {
  readonly plan: Plan;                              // @coach/shared Plan (newest stored record)
  readonly timeZone: string;                        // IANA zone (UserSettings.timezone)
  readonly defaultSessionTimes: PlanIcsSessionTimes;
  readonly now: string;                             // ISO-8601 instant — DTSTAMP only
  readonly calendarName?: string;                   // X-WR-CALNAME, default 'Running Coach'
}

export interface PlanIcsResult {
  readonly content: string;                         // CRLF, folded ≤ 75 octets, ends with CRLF
  readonly filename: string;                        // 'running-coach-plan.ics'
  readonly eventCount: number;                      // === sessions across all weeks
  readonly uids: readonly string[];                 // one per session, in plan order (test seam)
}

export function buildPlanIcs(input: PlanIcsInput): PlanIcsResult;
```

Barrel (`packages/planner/src/index.ts`): adds runtime export `buildPlanIcs` (runtime surface
**9 → 10** names) and type exports `PlanIcsInput`, `PlanIcsResult`, `PlanIcsSessionTimes`
(`src` **17 → 19** files).

### `apps/web/src/calendar/**` (F02)

```ts
// planIcsExport.ts — no React, no DOM, reads through AppServices only
export interface PlanIcsPayload { readonly filename: string; readonly content: string; readonly eventCount: number }
export async function loadPlanIcs(services: AppServices): Promise<PlanIcsPayload | null>; // null = no plan stored

// downloadIcs.ts — the browser hand-off (same shape as SettingsPage.downloadExportBlob)
export function downloadIcsText(payload: { filename: string; content: string }): boolean; // false when no object-URL API

// IcsDownloadButton.tsx — one component, mounted on /plan and /settings
export interface IcsDownloadButtonProps { readonly services?: AppServices | null }
export function IcsDownloadButton(props: IcsDownloadButtonProps): ReactElement;
```

- Data: newest `Plan` via `loadPlanRecords(services)` (`dashboard/records.ts`); newest
  `UserSettings` via `services.adapter.list('settings')` validated with `userSettingsSchema`.
  `timeZone` = stored `UserSettings.timezone`, else `services.timeZone`; `defaultSessionTimes` =
  stored values, else `{ quality: '05:30', long: '05:00', strength: '18:00' }` (the existing
  `DEFAULT_SESSION_TIMES`); `now` = `services.now()`. Generation only through `buildPlanIcs`.
- Translation keys (additive, `apps/web/src/ui/translation.ts`): `calendar.heading`,
  `calendar.button`, `calendar.hint`, `calendar.preparing`, `calendar.saved`, `calendar.noPlan`,
  `calendar.error`, `calendar.filename`.
- States: idle → preparing → saved (`role="status"` text) | no-plan (button `disabled` + hint) |
  error (text line from translation, never a raw error, no console). Button `type="button"`,
  `min-h-11` (44 px), `w-full sm:w-auto`, keyboard operable, `aria-describedby` hint.
- `/plan`: the button renders only in the ready-with-plan view (inside `PlanView`'s caller region,
  **not** the loading/empty shell); the page keeps one `h1` `Plan`, one `<main>`, no `<a>` added
  and the DR-118 idle `<p>` shape. `/settings`: a new `<h2>` Calendar section between Export and
  Import; every existing heading/control stays.

### `.ics` content contract (F01; full defaults in DR-122)

| Element | Value |
|---|---|
| `VCALENDAR` | `PRODID:-//Running Coach//Plan Export 1.0//EN`, `VERSION:2.0`, `CALSCALE:GREGORIAN`, `METHOD:PUBLISH`, `X-WR-CALNAME:Running Coach`, `X-WR-TIMEZONE:<timeZone>` |
| `VTIMEZONE` | exactly one, `TZID:<timeZone>`, `STANDARD` (+ `DAYLIGHT` when the zone transitions inside the plan window), `DTSTART`/`TZOFFSETFROM`/`TZOFFSETTO`/`TZNAME` derived from `Intl.DateTimeFormat` |
| `UID` | `<session.id>@coach-app.local` — session ULID only (never date, title or index) |
| `DTSTAMP` / `SEQUENCE` | `now` as `YYYYMMDDTHHMMSSZ` / `plan.version` |
| `DTSTART;TZID=<zone>` | `session.date` + `defaultSessionTimes[session.slot]` as `YYYYMMDDTHHMMSS` |
| `DTEND;TZID=<zone>` | run: `plannedDistanceM/1000 × pace` (slowest non-null target pace; fallback 420 s/km), clamped 60 s…28 800 s; strength: 3 600 s |
| `SUMMARY` | session `title` (escaped, ≤ 200 chars) |
| `DESCRIPTION` | `Week <n> · <phase> · <x.x> km`, then one line per target `label: m:ss/km` (`formatPace`); strength: `Strength <A\|B\|C>` + exercise names; `\n`-joined, ≤ 1 000 chars |
| `VALARM` | two on every `slot === 'long'` (`TRIGGER:-PT12H`, `TRIGGER:-PT1H`, `ACTION:DISPLAY`, `DESCRIPTION` reminder); none elsewhere |
| Framing | CRLF everywhere, folding ≤ 75 octets with SP continuation (UTF-8 safe), file ends with CRLF |
| Fail-closed | `RangeError` naming the argument on invalid `timeZone` / `HH:MM` / `now` / empty weeks / zero sessions / duplicate session ids / non-finite distance or pace |

## Acceptance-to-Test Map

| Phase acceptance criterion | Feature | Test or command |
|---|---|---|
| `.ics` output parses with an iCalendar parser (`ical.js`) | F01 | `tests/phase-10/f01-ics-builder/**` parse assertions (+ `node --test` pins) |
| Event count and times match the plan | F01 | one `VEVENT` per session; `DTSTART`/`DTEND` wall time and `TZID` equal the plan date + settings time + contract duration; counts over multi-week/multi-slot fixtures |
| Re-export after a plan change keeps UIDs stable | F01 | mutate the plan (title/distance change, session added, session removed, week dropped) → surviving sessions keep byte-identical `UID`, new session gets a new one |
| `VTIMEZONE` for the user's zone | F01 | fixed-offset zone (`Asia/Jakarta`, `UTC`) → one `STANDARD`; DST zone (`Europe/Berlin` or `America/New_York`) → `STANDARD` + `DAYLIGHT` with correct offsets; every `DTSTART;TZID` references it |
| `VALARM` 12 h and 1 h before long runs | F01 | exactly 2 alarms on each `long` session, 0 on every other session |
| `DESCRIPTION` has structure and target paces | F01 | week/phase/distance line + each target `label: m:ss/km`; strength template line |
| Default times from `UserSettings.defaultSessionTimes` | F01/F02 | generator uses the passed values; UI uses stored settings, else the 05:30/05:00/18:00 defaults |
| Download button on Plan and Settings, no network | F02 | jsdom acceptance: click → Blob `text/calendar`, filename, saved status; source scan (no `fetch`/XHR/WebSocket/sendBeacon, no external origin); no-plan disabled+hint; error states |
| 375 px / 44 px / a11y / offline | F02 | jsdom acceptance + `tests/f03`-class viewport guards: no fixed width > 320, `min-h-11`, role/name, keyboard, dark/light classes; offline = local data only |
| No Google permission/sync, no runtime dependency | F01/F02 | no OAuth/scope/calendar API token anywhere; `tests/f01` dependency guards (root dev +1 `ical.js` only) |
| Correct local times on import into Google/Apple Calendar | — | **owner manual check** at the phase review (not automatable in this repo; recorded as a pending owner action at the gate) |

## Risks

- **VTIMEZONE without a tz database.** Offsets/transitions come from `Intl.DateTimeFormat` over
  the plan window (deterministic, no dependency). A zone with a transition exactly at a plan edge
  could be represented by either observance; QA pins the observable contract (offsets correct for
  every event date) rather than a particular transition instant. If QA finds a real gap, PM rules
  at the gate; adding a tz library is explicitly rejected (DR-121).
- **`ical.js` install/ESM resolution** under Node 20 and the Vitest runners. If it fails, QA stops
  and reports; PM records the fallback at the gate (DR-121 E) — not pre-authorized.
- **Guard pins.** Adding two files + one barrel export to `packages/planner` and a button to two
  pages breaks exact-set pins; DR-123 C pre-authorizes them (exact/stricter only).
- **`@coach/planner` has no `exports` map** (`B-09-09`): F02 imports `@coach/planner` the way
  Phase 09 F02 already does (relative bridge for the barrel if needed). No manifest change here.
- **Time cap.** Step 5 shares **6 h** with phase 8. Two small cards; time-log rows stamped exactly.

## Owner Decisions Needed

- none blocking. Recorded, owner-overridable at the review: the `.ics` defaults in DR-122, the
  test-only `ical.js` root dev dependency (DR-121), and the **owner manual import check** for the
  build plan's Google/Apple acceptance line.
