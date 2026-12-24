# F01 Plan ICS Builder — Developer Report

- **Branch:** `phase-10-ics`
- **Feature:** F01 — RFC 5545 `.ics` builder in `packages/planner`
- **Status:** complete in F01-allowed files; command matrix green; QA-owned `tests/**` pins left untouched for QA
- **Scope discipline:** edited only `packages/planner/src/{ics.ts,ics.test.ts,index.ts,index.test.ts}`, root `package.json` (`devDependencies` `ical.js` only) and `pnpm-lock.yaml`, plus this report. No `tests/**`, PM docs, `packages/*` manifests, apps, git or deploy operations.

## Delivered (REQ-F01-1 … REQ-F01-14)

- **`packages/planner/src/ics.ts`** — pure `buildPlanIcs` implementing the full interface contract (`PlanIcsInput`, `PlanIcsResult`, `PlanIcsSessionTimes`):
  - `VCALENDAR` header (`PRODID:-//Running Coach//Plan Export 1.0//EN`, `VERSION:2.0`, `CALSCALE:GREGORIAN`, `METHOD:PUBLISH`, `X-WR-CALNAME`, `X-WR-TIMEZONE`), CRLF framing and trailing CRLF.
  - One `VEVENT` per `PlannedSession` in plan order (strength included); `UID = <session.id>@coach-app.local`; `DTSTAMP` from `now` as UTC `YYYYMMDDTHHMMSSZ`; `SEQUENCE:<plan.version>`; escaped/truncated `SUMMARY`; escaped `DESCRIPTION` with the week/phase/distance line, `label: m:ss/km` target lines, and strength template letter + Appendix D exercise names.
  - `DTSTART;TZID=<zone>` from `session.date` + `defaultSessionTimes[slot]`; `DTEND;TZID=<zone>` from the contract duration (slowest non-null target pace, fallback 420 s/km, clamped 60 s…28 800 s; strength 3 600 s).
  - Exactly two `VALARM`s (`-PT12H`, `-PT1H`, `ACTION:DISPLAY`, reminder `DESCRIPTION`) only for `slot === 'long'`.
  - One `VTIMEZONE` (`TZID:<timeZone>`) before the events: fixed zones yield one `STANDARD`; a single transition in the plan window yields `STANDARD` + `DAYLIGHT`; windows crossing multiple transitions add yearly `RRULE`s derived from observed transitions. Offsets are computed only with `Intl.DateTimeFormat` + `Date.UTC`/pure civil arithmetic; no timezone/calendar library, no clock read, no `new Date` constructor, no `Math.random`, no I/O/console/network/node builtin.
  - Folding at ≤75 UTF-8 octets with single-space continuations, never splitting a code point; RFC 5545 §3.3.11 TEXT escaping; control chars/tabs stripped from untrusted text.
  - Fail-closed `RangeError` naming the offending argument for every REQ-F01-10 case (unknown `timeZone`, malformed `defaultSessionTimes`, invalid `now`, empty `plan.weeks`, zero-session week, missing/empty phase for a session's `weekNo`, duplicate session ids, non-finite/negative `plannedDistanceM`, non-finite/non-positive target pace), plus null/undefined cast guards (never `TypeError`).
- **Barrel** — `packages/planner/src/index.ts` adds runtime `buildPlanIcs` (runtime surface 9 → **10** names) and type exports `PlanIcsInput`, `PlanIcsResult`, `PlanIcsSessionTimes`. `packages/planner/src` is flat at **19** files.
- **Tests** — `ics.test.ts` (34 colocated tests) covers contract/determinism, container/CRLF, event order, UID stability matrix, DTSTAMP/SEQUENCE, hostile/escaped/truncated SUMMARY and DESCRIPTION, times/durations and boundaries, alarms, VTIMEZONE (Jakarta/UTC/Berlin spring, fall, two-transition), folding/75-octet/code-point boundaries, 1-week and 104-week plans, and the invalid-input matrix. `index.test.ts` updated to the 10-name runtime surface plus runtime identity/integration and type checks.
- **Dependency** — root `devDependencies` gains only `ical.js` (`^2.2.1`, resolved **2.2.1**) via `pnpm add -D -w ical.js`; root scripts, `apps/web` and `packages/*` manifests and lockfile importers unchanged; production code does not import `ical.js` (QA parser suites only).

## Notes / assumptions

- **Null target pace line:** `DESCRIPTION` emits `<label>: no target pace` for a target whose `paceSecPerKm` is `null` (`formatPace` cannot take null); it still never invents a pace and does not affect duration selection.
- **Strength exercise names:** the Appendix D names for templates A/B/C are duplicated as frozen planner data in `ics.ts` because `packages/planner` cannot import `apps/web/src/reviews/strength/templates.ts` without crossing the package boundary; the names are verbatim identical.
- **VTIMEZONE multi-transition representation:** exactly one `STANDARD` and one `DAYLIGHT` observance; for windows crossing more than one transition each carries a yearly `BYMONTH`/`BYDAY` `RRULE` derived from the observed transition, keeping parsed event UTC offsets correct across years without a tz database. Single-transition windows use the transition's local wall time and a window-start anchor, no `RRULE`. Verified with `ical.js` (2.2.1) for `Europe/Berlin` (spring, fall and two-transition windows) and `America/New_York`.
- **Truncation:** SUMMARY is truncated to 200 characters before escaping; DESCRIPTION is truncated to 1 000 characters before escaping so the parsed TEXT value is within the limit and escaping stays valid. Truncation is code-point safe.
- **`now` grammar:** accepts ISO-8601 instants with `Z` or `±HH:MM` offsets; normalized to UTC seconds for `DTSTAMP`.
- **`calendarName`:** omitted/undefined uses `Running Coach`; a non-string fails closed with `RangeError` naming `calendarName`.

## Files

- New: `packages/planner/src/ics.ts`, `packages/planner/src/ics.test.ts`, this report.
- Modified: `packages/planner/src/index.ts`, `packages/planner/src/index.test.ts`, root `package.json`, `pnpm-lock.yaml`.

## Command matrix

| Command | Result |
|---|---|
| `pnpm install` | PASS — lockfile up to date (`Done in 528ms`) |
| `pnpm install --frozen-lockfile` | PASS — lockfile up to date (`Done in 502ms`) |
| `pnpm lint` | PASS — 0 problems |
| `pnpm typecheck` | PASS — 8 projects `Done` (agent, api, fitness, shared, storage, planner, coach-engine, web) |
| `env -u NODE_ENV pnpm test` | PASS — 169 test files, 3000 tests (isolated run). Note: an earlier concurrent run alongside build/production tests tripped the pre-existing `TrendsScreen2year` 1000 ms budget (1146 ms); isolated rerun passed (2206 ms) without code changes. |
| `NODE_ENV=production pnpm test` | PASS — 169 test files, 3000 tests |
| `pnpm format:check` | PASS — `All matched files use Prettier code style!` |
| `pnpm build` | PASS — `apps/web` built 386 modules, `index-DCvnZQ-g.js` 939.16 kB, CSS 11.98 kB, PWA precache 8 entries |

Additional read-only verification: generated documents parsed with `ical.js` 2.2.1 (event count/Uids, local times and TZIDs, UTC conversion offsets, durations, alarm counts, DESCRIPTION lines) in a throwaway scratch suite outside the workspace.

## QA-owned pins still stale (not edited by developer)

- `tests/f01/lib.mjs` (`DR06_ROOT_DEV` needs `'ical.js'`) and `tests/f01/workspace-contract.test.mjs` root dev allowlist/lockfile arm — 4 guard failures until re-pinned.
- `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-package-and-purity.test.ts` — `SRC_FILES` / `PRODUCTION_MODULES` / `COLOCATED_TEST_FILES` 17 → 19; its changed-files pin also flags the F01-allowed root `package.json` devDependency addition.
- `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-barrel.test.ts` — runtime surface 9 → 10 (adds `buildPlanIcs`).
- `tests/phase-09/f01-app-foundation/f01-workspace-deps-pins.test.mjs` passed unchanged (7/7).
- `tests/phase-10/**` and fixture suites were not read or edited by the developer.
