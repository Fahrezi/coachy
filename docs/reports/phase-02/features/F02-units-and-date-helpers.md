# F02 — Unit helpers (pace, duration) and date helpers (local date, week)

## Goal
Add the pure conversion/formatting helpers every later phase needs so units stay in
meters/seconds/seconds-per-km everywhere except the UI: `paceSecPerKm`, `formatPace`,
`parsePace`, `formatDuration`, `parseDuration`, `mondayOfWeek`, `weeksBetween` and a
timezone-safe local-date conversion. All of them are calendar/arithmetic only — no host
timezone, no clock.

## Spec References
- `COACH_APP_BUILD_PLAN_V2.md` Phase 1 prompt: "Add helpers: paceSecPerKm, formatPace,
  parsePace, formatDuration, parseDuration("2:22:22"), mondayOfWeek, weeksBetween, and
  timezone-safe local-date conversion"; Agent rules: "Units: distance in meters, duration
  in seconds, pace in seconds per km (integer). Format only in the UI", "Store time as UTC
  ISO-8601. Display in the user's timezone (default from the browser; the owner uses
  `Asia/Jakarta`)", "pure functions (no I/O, no `Date.now()`; pass `now`)".
- `COACH_APP_BUILD_PLAN_V2.md` §4.2 step 1 (plan start = next Monday on or after `now`;
  "Weeks = whole weeks to the race date"), §3.3 ("weeksAvailable = weeks from the plan
  start to race date").
- Appendix C test vectors (half marathon 2:22:22 = 8542 s; paces 7:23, 6:55, 5:41 …) used
  as formatting/parsing fixtures only — VDOT math is Phase 3.
- `docs/reports/decisions.md` DR-17 (conventions), DR-18 (PM defaults: grammar, rounding,
  throw vs null).

## Requirements
- REQ-F02-1: `packages/shared/src/units/pace.ts` exports `paceSecPerKm(distanceM,
  durationS)`: `Math.round(durationS / (distanceM / 1000))`, an integer number of seconds
  per km. Throws `RangeError` when either argument is not a finite number, when
  `distanceM <= 0`, or when `durationS < 0`.
- REQ-F02-2: `formatPace(secPerKm)`: rounds to the nearest integer second and formats
  `"m:ss"` (`443 → "7:23"`, `605 → "10:05"`, `3900 → "65:00"` — minutes are not wrapped at
  60). Throws `RangeError` on non-finite or negative input.
- REQ-F02-3: `parsePace(text)`: accepts `"M:SS"` (`"7:23" → 443`) and `"H:MM:SS"`
  (`"1:07:23" → 4043`) after trimming surrounding whitespace; returns `null` for anything
  else (empty string, `"7"`, `"7:60"`, `"-7:23"`, `"7:23 /km"`, `"abc"`, non-string).
  Never throws for string input.
- REQ-F02-4: `formatDuration(seconds)`: rounds to the nearest integer second; `"h:mm:ss"`
  when the value is ≥ 3600 s (`8542 → "2:22:22"`, `3725 → "1:02:05"`), otherwise
  `"mm:ss"` with minutes not zero-padded beyond two digits (`3492 → "58:12"`, `30 →
  "0:30"`, `0 → "0:00"`, `59 → "0:59"`). Throws `RangeError` on non-finite or negative
  input.
- REQ-F02-5: `parseDuration(text)`: `"H:MM:SS"` (`"2:22:22" → 8542`) and `"MM:SS"`
  (`"58:12" → 3492`, `"0:30" → 30`) after trimming; returns `null` for anything else
  (`"2:60:00"`, `"2:22:5"`, `""`, `"abc"`, `"-1:00"`, `"1:2:3"` — minutes and seconds are
  exactly two digits, hours 1-3 digits). Never throws for string input.
- REQ-F02-6: `packages/shared/src/date/local-date.ts` exports `isValidLocalDate(value)`:
  `true` only for `YYYY-MM-DD` with a real calendar date (`2028-02-29` true,
  `2026-02-29` false, `2026-13-01` false, `2026-2-3` false, non-string false).
- REQ-F02-7: `toLocalDate(instant: string | Date, timeZone: string): string` returns the
  calendar date `YYYY-MM-DD` of that instant in the given IANA timezone, computed with
  `Intl.DateTimeFormat(..., { timeZone })` — it must give the same answer on any host
  regardless of the process `TZ`. Throws `RangeError` for an invalid instant or an unknown
  timezone.
- REQ-F02-8: `packages/shared/src/date/week.ts` exports `mondayOfWeek(localDate: string):
  string` (Monday-start weeks, calendar arithmetic only; `"2026-12-06"` (Sunday) →
  `"2026-11-30"`, `"2026-11-30"` (Monday) → `"2026-11-30"`, year boundary
  `"2027-01-01"` → `"2026-12-28"`) and `weeksBetween(startLocalDate, endLocalDate):
  number` = `Math.floor(daysBetween(a, b) / 7)` (negative when `end` is before `start`;
  `"2026-11-30"` → `"2027-06-20"` is 28; a 6-day span is 0; a 7-day span is 1). Both throw
  `RangeError` on an invalid local-date string (they do not silently accept nonsense).
- REQ-F02-9: the modules import only each other and `zod`-free relative modules; no
  `Date.now()`, no `new Date()` without arguments, no local-time getters
  (`getDate`/`getDay`/`getMonth`/`getFullYear`/`getHours`), no `console.*`, no I/O.
  Calendar arithmetic uses `Date.UTC(...)` / UTC getters only.
- REQ-F02-10: `packages/shared/src/index.ts` re-exports the eleven helpers and their types.

## Scope In
- `units/pace.ts`, `units/duration.ts`, `date/local-date.ts`, `date/week.ts`, the barrel
  update and colocated tests.

## Scope Out
- Any zod *schema* (`F01`, F03-F09), `hoursBetween`/other helpers not named in the spec,
  formatting for imperial units (Settings `units` only selects UI formatting later),
  VDOT/pace-zone math (Phase 3), training pace targets (Phase 3/4).
- Any change to `packages/shared/src/records.ts`, `ulid.ts`, `primitives.ts`, `text.ts`.

## Interface Contract
```ts
// packages/shared/src/units/pace.ts
export function paceSecPerKm(distanceM: number, durationS: number): number;
export function formatPace(secPerKm: number): string;
export function parsePace(text: string): number | null;

// packages/shared/src/units/duration.ts
export function formatDuration(seconds: number): string;
export function parseDuration(text: string): number | null;

// packages/shared/src/date/local-date.ts
export function isValidLocalDate(value: string): boolean;
export function toLocalDate(instant: string | Date, timeZone: string): string;

// packages/shared/src/date/week.ts
export function mondayOfWeek(localDate: string): string;
export function weeksBetween(startLocalDate: string, endLocalDate: string): number;
```

## Allowed Files
- `packages/shared/src/units/pace.ts`, `packages/shared/src/units/duration.ts`
- `packages/shared/src/date/local-date.ts`, `packages/shared/src/date/week.ts`
- `packages/shared/src/index.ts`
- colocated tests `packages/shared/src/units/*.test.ts`, `packages/shared/src/date/*.test.ts`
- `docs/reports/phase-02/features/F02-units-and-date-helpers-dev-report.md`

QA-owned only: `tests/phase-02/f02-*/**`, `docs/reports/phase-02/features/F02-*-test-report.md`.

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F02-1 | `paceSecPerKm` returns the rounded integer seconds per km (`21097.5 m` / `8542 s` → `405`; `1000 m` / `443 s` → `443`; `5000 m` / `1800 s` → `360`) and throws `RangeError` for `distanceM = 0`, negative duration, `NaN`, `Infinity` | unit + QA boundary tests |
| AC-F02-2 | `formatPace(443) === "7:23"`, `(605) === "10:05"`, `(360) === "6:00"`, `(3900) === "65:00"`, `(443.4) === "7:23"`; throws on negative/`NaN` | unit + QA table |
| AC-F02-3 | `parsePace` round-trips `formatPace` for 240-2400 s/km; `"7:23"` → 443, `"1:07:23"` → 4043, `" 7:23 "` → 443; every invalid vector returns `null` and never throws | unit + QA invalid table |
| AC-F02-4 | `formatDuration(8542) === "2:22:22"`, `(3492) === "58:12"`, `(30) === "0:30"`, `(0) === "0:00"`, `(59.6) === "1:00"`, `(3700) === "1:01:40"`; throws on negative/`NaN`/`Infinity` | unit + QA table |
| AC-F02-5 | `parseDuration("2:22:22") === 8542`, `("58:12") === 3492`, `("0:30") === 30`, `(" 2:22:22 ") === 8542`; every invalid vector returns `null` and never throws | unit + QA table |
| AC-F02-6 | `isValidLocalDate` accepts `2026-12-06`, `2028-02-29`; rejects `2026-02-29`, `2026-02-30`, `2026-13-01`, `2026-2-3`, `2026-12-06T00:00:00Z`, `""`, non-strings | unit + QA boundary tests |
| AC-F02-7 | `toLocalDate` maps a UTC instant to the correct local date for `Asia/Jakarta` (UTC+7), `UTC`, `America/New_York` across a DST change and `Pacific/Kiritimati` (UTC+14); identical results when the process `TZ` is `UTC`, `America/Adak` and `Pacific/Kiritimati` | QA runs the date tests under two or more `TZ` values (`TZ=… pnpm vitest run …`) |
| AC-F02-8 | `mondayOfWeek` returns the Monday for Sunday, Monday, mid-week and year-boundary dates; `weeksBetween` returns 28 for the owner plan window (`2026-11-30` → `2027-06-20`), 0 for a 6-day span, 1 for 7 days, and a negative value when the end precedes the start | unit + QA table |
| AC-F02-9 | `toLocalDate`, `mondayOfWeek` and `weeksBetween` throw `RangeError` (never silently return a date) for a malformed local date, an invalid instant or an unknown timezone | unit + QA failure tests |
| AC-F02-10 | Source scan: no `Date.now`, no zero-arg `new Date()`, no local-time getters, no `console.`, no I/O in the four modules | QA source scan |
| AC-F02-11 | Barrel exports all eleven helpers; root `pnpm lint`, `pnpm typecheck` (8 `Done`), `pnpm test` ×4 `NODE_ENV`, `pnpm format:check`, `pnpm build` pass | developer + QA command runs |

## Required Test Coverage
- happy path: each helper with a representative real value (owner's 2:22:22 half marathon,
  7:23 easy pace, 2026-12-06 review date).
- boundaries: 0 s, 59 s, 3599/3600/3601 s, `"0:59"`, `"9:59"`, `"10:00"`, `"99:59"`,
  `"1:00:00"`, leap day, DST-change instants, UTC+14 and UTC-12 offsets, 6/7/13/14-day
  spans, year boundaries.
- invalid input: every `null`/`RangeError` vector above, non-string and non-finite input.
- failure modes: invalid IANA timezone name, invalid instant string.
- security/XSS: not applicable (no free text produced); helpers must not build HTML.
- privacy invariants: no I/O, no network, no `console.`.
- offline / 375 px: not applicable (no UI).

## Risks / Notes
- The accepted text grammar (`M:SS`, `H:MM:SS`) and the "return `null` instead of throwing"
  rule for parsers are PM defaults (DR-18). The UI layer decides how to show the error.
- `toLocalDate` must never fall back to the host timezone; the QA test changes `TZ` to
  prove it.
- Keep `parsePace`/`parseDuration` regex-only (no `Date` parsing of user text).
