# F02 Developer Report

## Task
F02 — Unit helpers (pace, duration) and date helpers (local date, week)

Branch `phase-02-shared-schemas`. Implemented the card's interface contract exactly:
`units/pace.ts` (`paceSecPerKm`, `formatPace`, `parsePace`), `units/duration.ts`
(`formatDuration`, `parseDuration`), `date/local-date.ts` (`isValidLocalDate`, `toLocalDate`),
`date/week.ts` (`mondayOfWeek`, `weeksBetween`), the `src/index.ts` barrel re-export and
colocated Vitest tests. All four modules are pure: no `Date.now()`, no zero-arg `new Date()`,
no local-time getters, no `console.`, no I/O, no zod import. No file outside the card's
"Allowed Files" was edited (`tests/**`, PM docs, specs, `.openidea/`,
`.commandcode/taste/taste.md`, `apps/web/.vite/` untouched; `git status --short` shows only
`packages/shared/src/index.ts` modified plus the new `src/date/` and `src/units/` directories,
besides the pre-existing `.commandcode/taste/taste.md` modification and `.openidea/`).

## Files Changed
- `packages/shared/src/units/pace.ts` — new: `paceSecPerKm(distanceM, durationS)`
  (`Math.round(durationS / (distanceM / 1000))`, `RangeError` on non-finite / `distanceM <= 0`
  / `durationS < 0` / overflow), `formatPace(secPerKm)` (`"m:ss"`, minutes not wrapped at 60,
  rounds to nearest second, `RangeError` on negative/non-finite), `parsePace(text)` (`M:SS` and
  `H:MM:SS`, trimmed, regex only, `null` for anything else and for non-string input).
- `packages/shared/src/units/duration.ts` — new: `formatDuration(seconds)` (`"h:mm:ss"` from
  3600 s else `"mm:ss"`, rounds first, `RangeError` on negative/non-finite),
  `parseDuration(text)` (`H:MM:SS` and `MM:SS`, trimmed, regex only, `null` for anything else
  and for non-string input).
- `packages/shared/src/date/local-date.ts` — new: `isValidLocalDate(value)` (real calendar
  `YYYY-MM-DD`, non-strings false), `toLocalDate(instant, timeZone)` (`Intl.DateTimeFormat`
  with the explicit IANA `timeZone` + `formatToParts`, `RangeError` for invalid instant /
  unknown or empty timezone; never falls back to host `TZ`).
- `packages/shared/src/date/week.ts` — new: `mondayOfWeek(localDate)` (Monday-start week,
  `Date.UTC` + `getUTCDay`/`getUTC*` only), `weeksBetween(a, b)`
  (`Math.floor(daysBetween / 7)`, negative when `b < a`); both throw `RangeError` on an invalid
  local-date string.
- `packages/shared/src/index.ts` — added four `export * from './date/…'` / `'./units/…'` lines
  (now eight relative re-exports, F01 modules untouched).
- `packages/shared/src/units/pace.test.ts` — new (65 tests).
- `packages/shared/src/units/duration.test.ts` — new (49 tests).
- `packages/shared/src/units/barrel.test.ts` — new (5 tests; barrel exports of the eleven
  helpers, placed inside the card's `units/*.test.ts` glob rather than editing `index.test.ts`,
  which is not in this card's Allowed Files).
- `packages/shared/src/date/local-date.test.ts` — new (50 tests).
- `packages/shared/src/date/week.test.ts` — new (22 tests).
- `docs/reports/phase-02/features/F02-units-and-date-helpers-dev-report.md` — this report.

No dependency, config, lockfile, root script or `tests/**` change. `pnpm install
--frozen-lockfile` reports nothing to install.

## How To Run
```sh
# from repo root, Node v22.19.0, pnpm 10.18.0 (pinned packageManager)
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test                      # and with NODE_ENV=development|test|production
pnpm format:check
pnpm build
# focused shared package run
pnpm exec vitest run --project packages/shared
# host-TZ independence of the date tests
TZ=UTC pnpm exec vitest run --project packages/shared
TZ=America/Adak pnpm exec vitest run --project packages/shared
TZ=Pacific/Kiritimati pnpm exec vitest run --project packages/shared
```

## Tests Added
191 new colocated Vitest tests (shared package 138 → 329; root suite 339 → 530):

- `units/pace.test.ts` (65) — `paceSecPerKm` table (`21 097.5 m / 8542 s → 405`, `1000 / 443 →
  443`, `5000 / 1800 → 360`, `0 s → 0`, `2400 s → 2400`, `6000 s → 6000`, half-up rounding
  `442.5 → 443`), `RangeError` for `distanceM` 0 / negative / subnormal-negative, negative
  duration, every non-finite/non-number value and result overflow; `formatPace` table (`443 →
  "7:23"`, `605 → "10:05"`, `360 → "6:00"`, `3900 → "65:00"`, `443.4 → "7:23"`, `59.5 → "1:00"`,
  `3599 → "59:59"`, `3600 → "60:00"`) and `RangeError` on negative/non-finite;
  `parsePace` valid table (`"7:23"`, `" 7:23 "`, `"1:07:23"`, `"65:00"`, `"2:22:22"`, …) and
  invalid table (`""`, `"7"`, `"7:5"`, `"7:60"`, `"1:2:3"`, `"-7:23"`, `"+7:23"`, `"7:23 /km"`,
  `"abc"`, `"7.23"`, `"1:07:23:00"`, `" 7 : 23 "`, non-ASCII digits, …), non-string inputs
  return `null` without throwing, and a **round-trip property test** over every whole second
  240–2400 s/km (`parsePace(formatPace(n)) === n`).
- `units/duration.test.ts` (49) — `formatDuration` table (`8542 → "2:22:22"`, `3492 → "58:12"`,
  `30 → "0:30"`, `0 → "0:00"`, `59 → "0:59"`, `59.6 → "1:00"`, `3599 → "59:59"`,
  `3599.5 → "1:00:00"`, `3600 → "1:00:00"`, `3700 → "1:01:40"`, `3725 → "1:02:05"`,
  `86 399 → "23:59:59"`, `86 400 → "24:00:00"`) and `RangeError` on negative/non-finite;
  `parseDuration` valid table (`"2:22:22" → 8542`, `" 2:22:22 " → 8542`, `"58:12" → 3492`,
  `"0:30" → 30`, `"0:59" → 59`, `"9:59" → 599`, `"10:00" → 600`, `"99:59" → 5999`,
  `"1:00:00" → 3600`, `"100:00:00" → 360000`) and invalid table (`""`, `"7"`, `"abc"`,
  `"2:60:00"`, `"2:22:5"`, `"-1:00"`, `"1:2:3"`, `"1:2"`, `"2:22:60"`, `"2:22:22 /km"`,
  `"2: 22:22"`, `"100:00"`, `"60:60"`, …), non-string inputs return `null` without throwing,
  and a **round-trip property test** over every whole second 0–9000.
- `date/local-date.test.ts` (50) — `isValidLocalDate` accepts `2026-12-06`, `2028-02-29`,
  `2000-02-29`, `0100-01-01`; rejects `2026-02-29`, `2100-02-29`, `2026-02-30`, `2026-04-31`,
  `2026-13-01`, `2026-00-10`, `2026-12-00`, `2026-2-3`, ISO instant, padded strings, `""`,
  non-strings (incl. bigint). `toLocalDate` table: `UTC`, `Asia/Jakarta` (UTC+7 midnight
  boundary `16:59:59Z` / `17:00:00Z`), `America/New_York` across both 2026 DST transitions
  (`2026-03-08`, `2026-11-01`) and the December EST boundary, `Pacific/Kiritimati` (UTC+14
  boundary `09:59:59Z` / `10:00:00Z`), `Etc/GMT+12` (UTC-12 boundary `11:59:59Z` /
  `12:00:00Z`); `Date` input; fractional seconds; `RangeError` for 18 invalid-instant vectors
  (date-only, zone-less, space separator, invalid dates/times, `+07:00` offset, lowercase `z`,
  `new Date(NaN)`, non-strings) and for unknown/empty/padded/non-string timezones.
- `date/week.test.ts` (22) — `mondayOfWeek` table (`2026-12-06` Sunday → `2026-11-30`,
  `2026-11-30` Monday → itself, mid-week, `2027-01-01` → `2026-12-28`, `2026-01-01` →
  `2025-12-29`, leap day `2028-02-29` → `2028-02-28`), a property loop over all 365 days of
  2026 proving the result is a Monday 0–6 days earlier, and `RangeError` on invalid dates;
  `weeksBetween` table (owner window `2026-11-30 → 2027-06-20` = **28**, 6-day = 0, 7-day = 1,
  13-day = 1, 14-day = 2, 35-day = 5, reverse 6 days = -1, reverse owner window = -29,
  `0099-12-31 → 0100-01-01` = 0) and `RangeError` when either side is invalid.
- `units/barrel.test.ts` (5) — every one of the eleven helpers is exported from `src/index.ts`
  as the exact module binding; F01 exports stay reachable; `formatPace(paceSecPerKm(21097.5,
  8542)) === "6:45"`.

Test-harness note: the first shared run failed one test file because `it.each`'s `%j` title
cannot serialize a BigInt; the BigInt vector was moved into its own assertion. No assertion was
weakened, deleted, skipped or focused, and no expected vector is hardcoded.

## Commands Run
Environment: macOS (Darwin), Node v22.19.0, pnpm 10.18.0, repo root, branch
`phase-02-shared-schemas`.

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 494ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (exit 0) | `> eslint .` then no problems reported |
| `pnpm typecheck` | PASS (exit 0) | `Scope: 8 of 9 workspace projects` … `apps/web typecheck: Done` / `packages/storage typecheck: Done` / `packages/shared typecheck: Done` — **8** `Done` lines |
| `pnpm test` (`NODE_ENV` unset) | PASS (exit 0) | `Test Files  30 passed (30)` / `Tests  530 passed (530)` |
| `NODE_ENV=development pnpm test` | PASS (exit 0) | `Test Files  30 passed (30)` / `Tests  530 passed (530)` |
| `NODE_ENV=test pnpm test` | PASS (exit 0) | `Test Files  30 passed (30)` / `Tests  530 passed (530)` |
| `NODE_ENV=production pnpm test` | PASS (exit 0) | `Test Files  30 passed (30)` / `Tests  530 passed (530)` |
| `pnpm exec vitest run --project packages/shared` | PASS (exit 0) | `Test Files  10 passed (10)` / `Tests  329 passed (329)` (pace 65, duration 49, local-date 50, week 22, barrel 5, F01 files unchanged) |
| `TZ=UTC` / `TZ=America/Adak` / `TZ=Pacific/Kiritimati` / `TZ=Asia/Jakarta` `pnpm exec vitest run --project packages/shared` | PASS (exit 0) ×4 | `Test Files  10 passed (10)` / `Tests  329 passed (329)` in every host `TZ` |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) | `dist/index.html 0.57 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `PWA v2.0.0 … precache 7 entries (347.71 KiB)` / `apps/web build: Done` (identical to the F01 gate baseline) |
| `node --test tests/f01/workspace-contract.test.mjs` | 53 pass / **2 fail** — expected, QA-owned | See Known Gaps 1 |
| purity grep over `packages/shared/src/**` (`Date.now`, `new Date()`, local getters, `console.`, `Math.random`, `fetch(`, `process.env`) | PASS | `NO_MATCHES` |

## Assumptions
1. **`parsePace` grammar bounds.** `M:SS` minutes accept 1–3 digits (`formatPace` does not wrap
   minutes at 60, so `"65:00"` and `"100:00"` round-trip; hours in `H:MM:SS` are also 1–3
   digits). Seconds/minutes in the second/third field are exactly two digits `00`–`59`, as are
   the `MM`/`SS` fields of the three-part form. Range checking is regex-only (no `Date` parsing
   of user text, no throwing).
2. **`parseDuration` two-part minutes are 1–2 digits** (so `"0:30"` works and `"100:00"` is
   `null`; durations ≥ 3600 s use `h:mm:ss`), matching `"MM:SS"` and `formatDuration` (which
   only emits the two-part form below 3600 s). Hours in `H:MM:SS` are 1–3 digits; minutes and
   seconds there are exactly two digits.
3. **`toLocalDate` instant strings are the stored UTC ISO-8601 form** (the same grammar as F01
   `isoDateTimeSchema`: `YYYY-MM-DDTHH:MM:SS[.1-9 digits]Z`, real calendar date and time of
   day). A `Date` object is also accepted. Strings that are not UTC-`Z` instants — date-only,
   zone-less, `+07:00` offsets, lowercase `z` — throw `RangeError`; rejecting zone-less strings
   is also what keeps parsing host-`TZ` independent. Invalid instants are checked before the
   timezone, so an invalid instant throws even if the timezone is also invalid.
4. **`paceSecPerKm` overflow guard.** Finite arguments whose rounded result overflows to
   `Infinity` (e.g. `Number.MIN_VALUE` m) raise `RangeError` instead of returning a non-integer
   `Infinity`; the card's formula `Math.round(durationS / (distanceM / 1000))` is otherwise
   literally implemented.
5. **`weeksBetween` reverses via the floor formula**: a 6-day reverse span returns `-1` and the
   reversed 202-day owner window returns `-29` (`Math.floor(-x) = -ceil(x)`), per
   `Math.floor(daysBetween / 7)` in REQ-F02-8.
6. **Years below 100 in week arithmetic.** `Date.UTC` maps years 0–99 to 1900–1999, so
   `localDateToUtcMs` shifts by one 400-year Gregorian cycle (146 097 days) for those years.
   `toLocalDate` follows `Intl` proleptic Gregorian output; year `0000` is outside the app's
   data range and not covered.
7. **Barrel test location.** `packages/shared/src/index.test.ts` is not in this card's Allowed
   Files, so the barrel export assertions live in `packages/shared/src/units/barrel.test.ts`
   (inside the allowed `units/*.test.ts` glob). `src/index.test.ts` was not edited.

## Known Gaps
1. **QA-owned F01 guard needs the F02 file-set extension (expected).**
   `node --test tests/f01/workspace-contract.test.mjs` is 53 pass / 2 fail on:
   - `packages/shared — DR-14 positive pinning (F01)` → "src contains only .ts files in the
     Phase 02 plan layout (F01 set, extended per feature)" — the pinned F01 file list now sees
     new `date` and `units` directories;
   - the following "no module in src imports another workspace package or a node builtin" test,
     which iterates `readdirSync(src)` and calls `readText` on the new subdirectories
     (`EISDIR`).

   Both are point-in-time F01 assertions that the F01 gate already flagged for F02 QA to
   extend (F01 gate note 4, DR-14 "extended per feature"). `tests/**` was not touched by the
   developer, per DR-10 rule 1 / card ownership.
2. **Year `0000` / BC instants** are not handled by `toLocalDate` (`Intl` Gregorian reports
   year 0 as "1"); outside the app's data range and not required by the card.
3. **No external clock/formatting verification** of `toLocalDate` under a non-Node runtime
   (browser); both rely on standard `Intl.DateTimeFormat` with an explicit `timeZone`.
4. **No `formatPace`/`formatDuration` locale/thousands behavior** for absurd values (e.g.
   multi-day durations > 24 h print `h:mm:ss` with hours > 23, e.g. `24:00:00`) — intended per
   the card's grammar.

## Safety-Critical Code To Review
- **Parsers (`parsePace`, `parseDuration`)**: regex-only, anchored, ASCII digits only, no
  `Date` parsing of user text, trimmed, never throw on any input (including non-string values
  passed from JS), return `null` otherwise. Adversarial vectors covered (negative signs, spaces
  inside, trailing units, extra fields, non-ASCII digits, `60` minutes/seconds, bigint/null/
  undefined/object).
- **RangeError boundaries (`paceSecPerKm`, `formatPace`, `formatDuration`, `mondayOfWeek`,
  `weeksBetween`, `toLocalDate`)**: non-finite, negative, non-positive distance, overflow,
  malformed local date, malformed instant and unknown timezone all throw `RangeError` with a
  readable message; no silent fallback to host timezone or clock.
- **Host-timezone independence of `toLocalDate`**: uses `Intl.DateTimeFormat` with the explicit
  IANA `timeZone` and only `formatToParts`; verified by running the shared suite under four
  host `TZ` values (`UTC`, `America/Adak`, `Pacific/Kiritimati`, `Asia/Jakarta`) plus
  boundary table for UTC+7, UTC+14, UTC-12 and both 2026 New York DST transitions.
- **No privacy/network surface**: the four modules import nothing except `week.ts` →
  `./local-date`; no zod, no I/O, no `console.`, no HTML/string templating beyond numeric
  `m:ss` / `YYYY-MM-DD` output.
