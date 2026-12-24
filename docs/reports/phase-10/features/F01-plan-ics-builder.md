# F01 — RFC 5545 `.ics` builder in `packages/planner`

## Goal

Add one pure function, `buildPlanIcs`, that turns a stored `Plan` plus the user's timezone and
`defaultSessionTimes` into a complete, self-contained RFC 5545 calendar file for the whole plan:
one `VEVENT` per planned session with a stable UID derived from the session ULID, a `VTIMEZONE`
for the user's IANA zone, two `VALARM` reminders (12 h and 1 h) on every long run, and a
`DESCRIPTION` with the session structure and target paces. Deterministic, offline, no runtime
dependency. A root **test-only** dev dependency (`ical.js`) is added so QA can parse the output
with a real iCalendar parser.

## Spec References

- `COACH_APP_BUILD_PLAN_V2.md` Phase 10 option 2 (lines 557-559): RFC 5545 `.ics` for the whole
  plan, stable UIDs, `VTIMEZONE` for the user's zone, `VALARM`; "the ICS output parses with an
  iCalendar parser; event counts and times match the plan; re-export after a change keeps UIDs
  stable"; default times "from settings (for example Sat 05:30, Sun 05:00, strength 18:00)".
- `COACH_APP_ROADMAP.md` §2 phase 10; `docs/workflow/TIMELINE.md` phase 10 (Step 5 cap).
- `docs/reports/phase-10/plan.md` §Interface Contracts; **DR-120, DR-121, DR-122, DR-123**.
- `packages/shared/src/domain/plan.ts` (`Plan`, `PlanWeek`, `PlannedSession`, `PlannedTarget`),
  `packages/shared/src/domain/settings.ts` (`UserSettings.defaultSessionTimes`),
  `packages/shared/src/units/pace.ts` (`formatPace`), DR-44 C (calendar-mechanism rule).

## Requirements

- **REQ-F01-1 — container.** `VCALENDAR` with `PRODID:-//Running Coach//Plan Export 1.0//EN`,
  `VERSION:2.0`, `CALSCALE:GREGORIAN`, `METHOD:PUBLISH`, `X-WR-CALNAME:<calendarName|Running
  Coach>`, `X-WR-TIMEZONE:<timeZone>`. Every line CRLF-terminated, the file ends with CRLF.
- **REQ-F01-2 — events.** Exactly one `VEVENT` per `PlannedSession` across every week of
  `plan.weeks`, in plan order (week order, then the order inside the week), strength sessions
  included. `eventCount === uids.length === total sessions`.
- **REQ-F01-3 — stable UIDs.** `UID:${session.id}@coach-app.local` — derived from the session
  ULID and nothing else (never date, title, week or index). Two exports of the same plan produce
  identical UIDs; after a plan change (title/distance edited, a session added, a session removed,
  a week dropped, a re-baseline that keeps a session's id) every surviving session keeps its exact
  UID and a new session gets a new one. No duplicate UID inside one file.
- **REQ-F01-4 — DTSTAMP / SEQUENCE / SUMMARY.** `DTSTAMP` from the injected `now` as
  `YYYYMMDDTHHMMSSZ`; `SEQUENCE:${plan.version}`; `SUMMARY` = the session `title`, RFC 5545 TEXT
  escaped (`,`, `;`, `\`, newline) and truncated to 200 characters. Free text is untrusted: strip
  control characters (`U+0000`–`U+001F`, `U+007F`) and tabs before escaping; never emit HTML.
- **REQ-F01-5 — times.** `DTSTART;TZID=<timeZone>:<YYYYMMDDTHHMMSS>` = `session.date` plus
  `defaultSessionTimes[session.slot]` (`quality` / `long` / `strength`, `HH:MM`, seconds `00`).
  `DTEND;TZID=<timeZone>` = `DTSTART` + duration: a run = `plannedDistanceM / 1000 ×
  paceSecPerKm` where pace is the **slowest non-null** `targets[].paceSecPerKm` (fallback
  **420 s/km** when no target has a pace), clamped to `[60 s, 28 800 s]`, rounded to whole
  seconds; a strength session = `3 600 s`.
- **REQ-F01-6 — DESCRIPTION.** Line 1: `Week <weekNo> · <phase> · <distance km with one decimal>
  km` (phase from the `plan.weeks` entry with that `weekNo`). Then one line per target:
  `<label>: <m:ss>/km` (`formatPace`). Strength sessions: `Strength <A|B|C>` plus the template's
  exercise names (one per line). Lines joined with `\n`, TEXT-escaped, control characters
  stripped, whole value truncated to 1 000 characters.
- **REQ-F01-7 — VALARM.** Only sessions with `slot === 'long'` carry alarms, and they carry
  **exactly two** `VALARM` sub-components: `ACTION:DISPLAY`, `DESCRIPTION` (a short reminder
  text), and `TRIGGER:-PT12H` / `TRIGGER:-PT1H` respectively. No other session has a `VALARM`.
- **REQ-F01-8 — VTIMEZONE.** Exactly one `VTIMEZONE` with `TZID:<timeZone>`, emitted before the
  events, containing a `STANDARD` observance (and a `DAYLIGHT` observance when the zone has a
  transition inside `[first session date, last session date]`), each with `DTSTART`,
  `TZOFFSETFROM`, `TZOFFSETTO`, `TZNAME`. Offsets are computed with `Intl.DateTimeFormat` and
  `Date.UTC` only — **no tz library, no tz database, no `Date.now()`, no argless `new Date()`**.
  Offset format `±HHMM(SS)`. Every event `DTSTART`/`DTEND` carries `TZID=<timeZone>`.
- **REQ-F01-9 — framing and escaping.** Lines folded at **≤ 75 octets** (UTF-8, never splitting a
  code point) with a single leading space on continuation lines; TEXT values escaped per RFC
  5545 §3.3.11; no bare CR or LF inside a content line.
- **REQ-F01-10 — fail-closed validation.** `RangeError` naming the offending argument (never a
  `TypeError`, never a silent clamp) for: a `timeZone` `Intl` rejects; a `defaultSessionTimes`
  value that is not a valid `HH:MM` (`00:00`–`23:59`); a `now` that is not an ISO-8601 instant;
  empty `plan.weeks` or any week with zero sessions; `plan.weeks` with an empty/absent phase entry
  for a session's `weekNo`; **duplicate session ids** (UID collision); non-finite or negative
  `plannedDistanceM`; a non-finite or `<= 0` target pace.
- **REQ-F01-11 — purity and dependency.** The module is pure: no I/O, no `Date.now()`, no argless
  `new Date()`, no `Math.random()`, no `performance.now()`, no network, no `console`, no
  `node:` import, no `process`, no DOM. `packages/planner` gains **no** new dependency (no zod, no
  tz library, no calendar library). No `any` without a comment.
- **REQ-F01-12 — barrel.** `packages/planner/src/index.ts` exports `buildPlanIcs` (runtime) and
  the types `PlanIcsInput`, `PlanIcsResult`, `PlanIcsSessionTimes`. `packages/planner/src` stays
  flat at **19 files**; the barrel runtime surface becomes **10 names**.
- **REQ-F01-13 — determinism.** Same input → byte-identical `content`; no dependence on order of
  object keys beyond the contract, on the host timezone, or on the wall clock. A caller in
  another `TZ` gets the same bytes.
- **REQ-F01-14 — test-only parser dependency.** Root `devDependencies` gains exactly one name,
  `ical.js` (2.x, version recorded in the dev report), added with `pnpm add -D -w ical.js`; root
  `scripts` and every other manifest stay byte-identical; `apps/web` and `packages/*` dependency
  sets unchanged; production code never imports it.

## Scope In

- `packages/planner/src/ics.ts`, `packages/planner/src/ics.test.ts` (colocated unit tests),
  `packages/planner/src/index.ts`, `packages/planner/src/index.test.ts`.
- Root `package.json` (`devDependencies` + `ical.js` only) and `pnpm-lock.yaml` (root importer).
- QA-owned guard re-pins listed in DR-121 D and DR-123 C.

## Scope Out

- No UI, no download, no button (F02), no React, no DOM.
- No Google Calendar sync/permission/scope/event CRUD, no network, no OAuth token.
- No new storage, no schema change, no migration, no new package, no new runtime dependency.
- No `@coach/planner` `exports` map change (`B-09-09` stays open).
- No mutation testing, no cross-timezone matrix, no Playwright.

## Interface Contract

```ts
// packages/planner/src/ics.ts
export interface PlanIcsSessionTimes { readonly quality: string; readonly long: string; readonly strength: string }

export interface PlanIcsInput {
  readonly plan: Plan;                              // @coach/shared Plan
  readonly timeZone: string;                        // IANA zone, e.g. 'Asia/Jakarta'
  readonly defaultSessionTimes: PlanIcsSessionTimes; // HH:MM per slot
  readonly now: string;                             // ISO-8601 instant — DTSTAMP only
  readonly calendarName?: string;                   // default 'Running Coach'
}

export interface PlanIcsResult {
  readonly content: string;                         // CRLF, folded ≤ 75 octets, ends with CRLF
  readonly filename: string;                        // 'running-coach-plan.ics' (constant)
  readonly eventCount: number;
  readonly uids: readonly string[];                 // '<session.id>@coach-app.local', plan order
}

export function buildPlanIcs(input: PlanIcsInput): PlanIcsResult;
```

Constant: `FALLBACK_PACE_SEC_PER_KM = 420`, `STRENGTH_DURATION_SECONDS = 3600`,
`MAX_RUN_DURATION_SECONDS = 28800`, `MIN_EVENT_DURATION_SECONDS = 60`,
`MAX_DESCRIPTION_LENGTH = 1000`, `MAX_SUMMARY_LENGTH = 200`, `ICS_FILENAME = 'running-coach-plan.ics'`
(module-private consts unless the PM gate widens the barrel — only the three types and the
function are exported).

Barrel `<packages/planner/src/index.ts>`: `export { buildPlanIcs } from './ics';` +
`export type { PlanIcsInput, PlanIcsResult, PlanIcsSessionTimes } from './ics';`.

## Allowed Files

- `packages/planner/src/ics.ts`
- `packages/planner/src/ics.test.ts`
- `packages/planner/src/index.ts`
- `packages/planner/src/index.test.ts`
- `package.json` (root — `devDependencies`: `ical.js` only)
- `pnpm-lock.yaml`
- **QA-owned (pre-authorized, exact/stricter only — DR-121 D, DR-123 C):**
  `tests/f01/lib.mjs`, `tests/f01/workspace-contract.test.mjs`,
  `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-package-and-purity.test.ts`,
  `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-barrel.test.ts`,
  `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-guard-bite.test.ts`,
  the DR-55 blanket over the `tests/phase-04/f02…f06-*/**` planner package-contract / barrel /
  scope-boundary pins that enumerate the same exact sets,
  `tests/phase-09/f01-app-foundation/f01-workspace-deps-pins.test.mjs` (only if it enumerates root
  devDependencies), and any guard that counts root devDependencies; new suites
  `tests/phase-10/vitest.config.ts`, `tests/phase-10/f01-ics-builder/**`,
  `tests/fixtures/phase-10/**`.

QA must not touch `packages/planner/package.json`, `packages/planner/src/*` other than reading,
or any `tests/f07/**`, `tests/f02/**`, `tests/phase-02/**`, `tests/phase-03/**` file.

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F01-1 | `buildPlanIcs` returns `{ content, filename, eventCount, uids }`; `filename` is `running-coach-plan.ics`; two calls with the same input return identical `content` bytes (and identical bytes under a different host `TZ`) | colocated + QA determinism vectors |
| AC-F01-2 | `content` parses with `ical.js`: one `VCALENDAR`, exactly one `VTIMEZONE`, `eventCount` `VEVENT`s equal to the plan's total sessions, and `eventCount === uids.length` | QA parse assertions |
| AC-F01-3 | Each event's `UID` is `<session.id>@coach-app.local` and matches its session; UIDs are unique within the file; re-export after a plan change keeps every surviving session's UID byte-identical and gives a new session a new UID | QA stability matrix (title/distance change, session add, session remove, week dropped) |
| AC-F01-4 | `DTSTART` wall time and `TZID` equal `session.date` + `defaultSessionTimes[session.slot]`; `DTEND` equals the contract duration (run from slowest non-null target pace, fallback 420 s/km, clamp 60 s…28 800 s; strength 3 600 s) | QA time/duration vectors incl. boundary distances and paces |
| AC-F01-5 | The single `VTIMEZONE` has `TZID:<timeZone>`; a fixed-offset zone yields one `STANDARD` observance; a DST zone with a transition inside the plan window yields `STANDARD` + `DAYLIGHT`; offsets are correct for every event date | QA VTIMEZONE vectors (`Asia/Jakarta`, `UTC`, `Europe/Berlin` or `America/New_York`) |
| AC-F01-6 | Every `slot === 'long'` event has exactly two `VALARM`s with `TRIGGER:-PT12H` and `TRIGGER:-PT1H` (`ACTION:DISPLAY` + `DESCRIPTION`); every other event has none | QA alarm counts per slot |
| AC-F01-7 | `DESCRIPTION` carries the week/phase/distance line and one `label: m:ss/km` line per target (`formatPace`); strength events carry the template letter and exercise names; `SUMMARY` is the session title | QA description/target vectors |
| AC-F01-8 | Framing: every line CRLF-terminated, no line > 75 octets before folding, continuations start with one space, file ends with CRLF; TEXT values escape `,` `;` `\` and newlines; hostile titles (`\r\n`, control chars, commas, 10 000-char-free-text) stay data, truncated to the limits | QA framing/hostile-text vectors |
| AC-F01-9 | Fail-closed: unknown `timeZone`, malformed `HH:MM`, invalid `now`, empty `plan.weeks`, a week with zero sessions, missing phase entry, duplicate session ids, non-finite/negative distance or non-positive pace each throw `RangeError` naming the argument; nothing is silently clamped or emitted | QA invalid-input matrix |
| AC-F01-10 | Purity: the new module passes the 18-pattern purity table, imports only `@coach/shared` (no new dependency), no `Date.now`/argless `new Date`/`Math.random`; `packages/planner/src` is exactly **19** files and the barrel runtime surface exactly **10** names including `buildPlanIcs`, plus the three type exports | QA pins + `tests/f01` + `tests/phase-04/f01` pins |
| AC-F01-11 | Root `devDependencies` gains exactly `ical.js`; root scripts, `apps/web` and `packages/*` manifests/lockfile importers are otherwise unchanged; no production file imports `ical.js`; `tests/f01` root allowlist passes | QA pins + `tests/f01` |

## Required Test Coverage

- **Happy path:** a 2-week, 3-slot plan parses; counts, UIDs, titles, times, alarms and timezone
  all match the contract.
- **Boundaries:** 0 m and 200 000 m distances; pace exactly 60 s/km and 3 600 s/km; `00:00` and
  `23:59` session times; 1-week plan; 104-week plan (event count = total sessions); a session on
  a DST transition date; a 75-octet boundary line and a multi-byte UTF-8 character straddling the
  fold point.
- **Invalid input:** every REQ-F01-10 case, plus `undefined`/`null` casts; `RangeError` (never
  `TypeError`) with the argument name in the message.
- **Failure modes / stability:** re-export after mutations keeps UIDs; duplicate ids rejected
  before any output is built; determinism across repeated calls and across `TZ` values.
- **Security/untrusted text:** titles and template names with `\r\n`, `U+0000`–`U+001F`,
  `U+007F`, `,` `;` `\`, `<script>`, `BEGIN:VEVENT` injection attempts — all escaped/neutralised,
  the parsed event count unchanged, no new content line created.
- **Privacy invariants:** no network, no I/O, no storage, no console output in the module.
- **Offline / 375 px:** not applicable to F01 (pure module; covered in F02).

## Risks / Notes

- **Planner guard pins.** The flat `src` set (17 → 19) and the exact runtime surface (9 → 10) are
  enumerated in `tests/f01/workspace-contract.test.mjs` and the `tests/phase-04/f01-…` pins (and
  restated by the later `tests/phase-04/f02…f06` package-contract files under DR-55). All are
  pre-authorized and must stay exact `deepStrictEqual` — no wildcard, no `>=`.
- **`ical.js` import** in both Vitest (`tests/phase-10/vitest.config.ts`) and `node --test` files.
  If it cannot be resolved or imported under Node 20/ESM, QA stops and reports; PM records the
  fallback (`node-ical` or a QA-owned strict reader) at the gate — not pre-authorized (DR-121 E).
- **Timezone edge semantics.** A transition exactly at a plan edge may be represented by either
  observance; QA pins observable offsets per event date, not a transition instant (plan §Risks).
- **`@coach/planner` `exports` gap (`B-09-09`).** No change here; F02 handles the import pattern.
