# F02 Test Report

## Scope
F02 — Unit helpers (pace, duration) and date helpers (local date, week):
`paceSecPerKm`, `formatPace`, `parsePace`, `formatDuration`, `parseDuration`,
`isValidLocalDate`, `toLocalDate`, `mondayOfWeek`, `weeksBetween`, the barrel update and the
two point-in-time test-guard extensions the card/DR-14 ask QA to make.

QA test suite (DR-21): `tests/phase-02/f02-units-and-date-helpers/`
- `f02-reference.ts` — independent oracles (Hinnant `days_from_civil` / `civil_from_days`,
  `sv-SE` `Intl…format` oracle, seeded mulberry32 PRNG); nothing copied from the
  implementation.
- `pace.acceptance.test.ts` (89) — AC-F02-1, AC-F02-2, AC-F02-3.
- `duration.acceptance.test.ts` (73) — AC-F02-4, AC-F02-5.
- `local-date.acceptance.test.ts` (83) — AC-F02-6, AC-F02-7, AC-F02-9.
- `week.acceptance.test.ts` (44) — AC-F02-8, AC-F02-9.
- `barrel.acceptance.test.ts` (23) — AC-F02-11.
- `f02-source-scan.test.mjs` — AC-F02-10 purity/layout/import scan (`node --test`).
- `f02-timezone-sweep.test.mjs` — AC-F02-7 host-`TZ` sweep in child processes (`node --test`).

Tests were written from the card and ACs before the implementation was read; the
implementation was read afterwards only to look for coverage gaps (result: adversarial
oversized/control-character vectors, `-0` formatting vectors and pre-100-year calendar
vectors were added).

## Environment
- clean clone: no — verified in the working tree of branch `phase-02-shared-schemas`
  (plus the mutation controls in a throwaway copy outside the repo, see "Extra Checks")
- branch/commit: `phase-02-shared-schemas` at `e1eae9e` + uncommitted F02 working tree
  (`packages/shared/src/index.ts` modified, `packages/shared/src/date/`,
  `packages/shared/src/units/` new)
- runtime: macOS (Darwin), Node v22.19.0, pnpm 10.18.0, `NODE_ENV` unset unless stated

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F02-1 `paceSecPerKm` rounded integer; `RangeError` for `0`/negative/non-finite | `pace.acceptance.test.ts` §AC-F02-1 | PASS | pinned table incl. `21097.5 m/8542 s → 405`, `1000/443 → 443`, `5000/1800 → 360`, `42195/7500 → 178`, `1000/442.5 → 443`; 10 000-vector seeded sweep vs `referencePaceSecPerKm` (all `Number.isInteger`); 12 `RangeError` vectors (`distanceM` 0/-1/-0.5, `durationS` -1/-0.001, `NaN`/`±Infinity` in each position) |
| AC-F02-2 `formatPace` table; throws on negative/`NaN` | `pace.acceptance.test.ts` §AC-F02-2 | PASS | `443→"7:23"`, `605→"10:05"`, `360→"6:00"`, `3900→"65:00"`, `443.4→"7:23"`, plus 0/1/59/60/3599/3600 and seeded 5 000-vector oracle sweep; every whole second 0..7200 vs reference; 6 `RangeError` vectors |
| AC-F02-3 `parsePace` round-trip 240-2400; pinned vectors; invalid table → `null`, never throws | `pace.acceptance.test.ts` §AC-F02-3 | PASS | `"7:23"→443`, `" 7:23 "→443`, `"\t7:23\n"→443`, `"1:07:23"→4043`, `"65:00"→3900`; `parsePace(formatPace(n)) === n` for **every** n 240..2400 plus 2 000 seeded paces 60..20000; 27 invalid string vectors (`""`, `"7"`, `"7:5"`, `"7:60"`, `"-7:23"`, `"+7:23"`, `"7:23 /km"`, `"abc"`, `"7.23"`, `"1:07:23:00"`, `" 7 : 23 "`, non-ASCII digits, …) and 10 non-string inputs → `null` without throwing |
| AC-F02-4 `formatDuration` table; throws on negative/`NaN`/`Infinity` | `duration.acceptance.test.ts` §AC-F02-4 | PASS | `8542→"2:22:22"`, `3492→"58:12"`, `30→"0:30"`, `0→"0:00"`, `59.6→"1:00"`, `3700→"1:01:40"`, `3599→"59:59"`, `3600→"1:00:00"`, `86400→"24:00:00"`; every whole second 0..20000 vs reference; 5 000-vector seeded sweep; 6 `RangeError` vectors |
| AC-F02-5 `parseDuration` pinned vectors; invalid table → `null`, never throws | `duration.acceptance.test.ts` §AC-F02-5 | PASS | `"2:22:22"→8542`, `" 2:22:22 "→8542`, `"58:12"→3492`, `"0:30"→30`, `"99:59"→5999`; round-trip for **every** whole second 0..9000 + 2 000 seeded (0..604 800 s); 26 invalid vectors (`"2:60:00"`, `"2:22:5"`, `"1:2:3"`, `"1:2"`, `"-1:00"`, `"60:60"`, `""`, `"abc"`, …) and 10 non-string inputs → `null` without throwing |
| AC-F02-6 `isValidLocalDate` accept/reject table, non-strings | `local-date.acceptance.test.ts` §AC-F02-6 | PASS | accepts `2026-12-06`, `2028-02-29`, `2000-02-29`, `0100-01-01`; rejects `2026-02-29`, `2026-02-30`, `2026-04-31`, `2026-13-01`, `2026-00-10`, `2026-12-00`, `2100-02-29`, `2026-2-3`, `2026-12-06T00:00:00Z`, `""`, padded strings; 10 non-string inputs (incl. `bigint`, `Date`) → `false` without throwing |
| AC-F02-7 `toLocalDate` correct local date per zone; identical under other host `TZ` | `local-date.acceptance.test.ts` §AC-F02-7 + `f02-timezone-sweep.test.mjs` | PASS | pinned table for `Asia/Jakarta` (UTC+7 `16:59:59Z`/`17:00:00Z` boundary), `UTC`, `America/New_York` across both 2026 DST transitions and December EST, `Pacific/Kiritimati` (UTC+14), `Etc/GMT+12` (UTC-12), `Asia/Kolkata` (+5:30), `Asia/Kathmandu` (+5:45), leap day, `Date` input; 600 seeded instants × 10 zones vs independent oracle; sweep guard proves the `TZ` override reaches the child (offsets `[0, 600, -840, -420]` for `UTC`, `America/Adak`, `Pacific/Kiritimati`, `Asia/Jakarta`) and the whole F02 suite exits 0 with the **same 312 test count** in all four `TZ` values; full QA suite also `518 passed` under each of the four `TZ` values |
| AC-F02-8 `mondayOfWeek` / `weeksBetween` tables incl. 28, 0, 1 and negatives | `week.acceptance.test.ts` §AC-F02-8 | PASS | `2026-12-06→2026-11-30`, `2026-11-30→itself`, `2026-12-01..05→2026-11-30`, `2027-01-01→2026-12-28`, `2026-01-01→2025-12-29`, `2028-02-29→2028-02-28`, `2000-01-01→1999-12-27`; every day 2020-01-01..2035-12-31 (5 844 dates) vs independent oracle + is-a-Monday 0-6 days earlier; pre-100 years (`0001-01-01`, `0004-02-29`, `0099-12-31`, `0100-01-01`) vs oracle; `weeksBetween("2026-11-30","2027-06-20") === 28`, 6-day → 0, 7-day → 1, 13-day → 1, 14-day → 2, 35-day → 5, 364-day → 52, reverse 6-day → -1, reverse owner window → -29, 3 000 seeded pairs + antisymmetry check |
| AC-F02-9 `RangeError` for malformed local date, invalid instant, unknown timezone | `local-date.acceptance.test.ts` §AC-F02-9, `week.acceptance.test.ts` §AC-F02-9 | PASS | `toLocalDate`: 11 invalid-instant vectors (date-only, zone-less, space separator, `2026-02-30T…Z`, hour 25, minute 60, month 13, lowercase `z`, `""`, letters, `new Date(NaN)`) + 5 non-string instants + 7 unknown/empty/padded timezones (`Mars/Olympus`, `""`, `"   "`, `" Asia/Jakarta"`, `"Asia/Jakarta "`, `"UTC+14"`, `"GMT+7"`) + non-string zones + 1 MB junk; `mondayOfWeek`/`weeksBetween`: 8 invalid-date vectors, non-strings, 1 MB junk and NUL-terminated dates |
| AC-F02-10 source scan (no clock, no zero-arg `new Date()`, no local-time getters, no `console.`, no I/O) | `f02-source-scan.test.mjs` | PASS | comments stripped; 21 clock/randomness/I/O patterns, 20 local-time getter/setter patterns, no `Date.parse`/`new Date` in `pace.ts`/`duration.ts`, imports relative only (no `zod`, no `node:`, no `@coach/`), no HTML sink / `any` / `.passthrough(`, layout pin (`units/` = `pace.ts`,`duration.ts` + tests; `date/` = `local-date.ts`,`week.ts` + tests), barrel re-exports all four, no skipped/focused colocated test — `f02-source-scan.test.mjs` 8/8 (`f02-timezone-sweep.test.mjs` 3/3), 3× identical |
| AC-F02-11 barrel exports all helpers; root commands | `barrel.acceptance.test.ts` + command runs below | PASS | 9 F02 helpers present as functions and identical bindings to their modules (`toBe`), 12 F01 exports still reachable, behaviour via barrel (`formatPace(paceSecPerKm(21097.5,8542)) === "6:45"`); `pnpm lint` 0, `pnpm typecheck` 8 `Done`, `pnpm test` ×4 `530 passed`, `pnpm format:check` clean, `pnpm build` 0 |

### Command evidence (run by QA, not copied from the dev report)

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (0) | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 529ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (0) | `> eslint .` — no problems |
| `pnpm typecheck` | PASS (0) | `Scope: 8 of 9 workspace projects` … `apps/api`, `apps/web`, `packages/agent`, `packages/coach-engine`, `packages/fitness`, `packages/planner`, `packages/shared`, `packages/storage` — **8** `Done` lines |
| `env -u NODE_ENV pnpm test` | PASS (0) | `Test Files  30 passed (30)` / `Tests  530 passed (530)` |
| `NODE_ENV=development pnpm test` | PASS (0) | `Tests  530 passed (530)` |
| `NODE_ENV=test pnpm test` | PASS (0) | `Tests  530 passed (530)` |
| `NODE_ENV=production pnpm test` | PASS (0) | `Tests  530 passed (530)` |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (0) | `dist/index.html 0.57 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB` / `PWA v2.0.0 … precache 7 entries (347.71 KiB)` / `apps/web build: Done` |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` ×3 | PASS (0) | `Test Files  10 passed (10)` / `Tests  518 passed (518)` — identical all 3 runs |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts f02-units-and-date-helpers` | PASS (0) | `Test Files  5 passed (5)` / `Tests  312 passed (312)` (89 pace, 73 duration, 83 local-date, 44 week, 23 barrel) |
| `node --test tests/phase-02/f02-units-and-date-helpers/*.test.mjs` ×3 | PASS (0) | `# tests 11 / # pass 11 / # fail 0 / # skipped 0` (8 source-scan + 3 timezone-sweep) — identical all 3 runs |
| `node --test tests/phase-02/f01-record-envelope-and-ulid/*.test.mjs` | PASS (0) | `# tests 33 / # pass 33 / # fail 0 / # skipped 0` |
| `node --test tests/f01/*.test.mjs` ×3 | PASS (0) | `# tests 75 / # pass 75 / # fail 0 / # skipped 0` — identical all 3 runs (was 73/75 before QA completed the `tests/f01` adaptation, see below) |
| `TZ=UTC|America/Adak|Pacific/Kiritimati|Asia/Jakarta pnpm vitest run --config tests/phase-02/vitest.config.ts` | PASS (0) ×4 | `Tests  518 passed (518)` in every host `TZ` |
| `TZ=UTC` / `TZ=Pacific/Kiritimati pnpm exec vitest run --project packages/shared` | PASS (0) ×2 | `Test Files  10 passed (10)` / `Tests  329 passed (329)` each |
| purity grep over `packages/shared/src/{units,date}/*.ts` (non-test) | PASS | `NO_MATCHES` for `Date.now`, `new Date()`, `Math.random`, `crypto`, `console.`, `fetch(`, `process.`, local-time getters, `toLocale*` |

## Adaptations (QA-owned guards; scoping-only, no assertion deleted/skipped/loosened)

1. **`tests/f01/workspace-contract.test.mjs` — DR-14 item 3 "extended per feature".**
   - `src contains only .ts files in the Phase 02 plan layout`: the flat F01 list is extended
     to the F02 set and made **recursive** — the top-level entries must now be exactly
     `date`, `index.ts`, `index.test.ts`, `primitives*`, `records*`, `text*`, `ulid*`,
     `units`, and the recursive listing must be exactly the 19 files
     (`date/{local-date,week}{.ts,.test.ts}`, `units/{pace,duration}{.ts,.test.ts}`,
     `units/barrel.test.ts` + the 10 F01 files). Any extra, renamed or missing file fails.
   - `no module in src imports another workspace package or a node builtin`: the flat
     `readdirSync` loop (which threw `EISDIR` on the new subdirectories) now walks recursively
     through a local `listSharedSrcFiles()` helper, so the F02 modules get the **same** two
     regexes as the F01 modules plus a `>= 19` file-count floor. Coverage is wider, not
     narrower.
2. **`tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — DR-14 item 3.**
   The exact runtime-surface pin of `packages/shared/src/index.ts` (the barrel is "edited by
   every feature", Phase 02 plan layout table) now expects the 9 F02 symbols in addition to
   the F01 set + `ULID_LENGTH`. It remains an exact set comparison, so any unexpected export
   still fails. No assertion was removed; `tests/phase-02/f01` = 33/33.

Both edits are inside QA-owned files; no production, config or PM file was touched by QA.
Before the adaptations `tests/f01` was 73/75 and `tests/phase-02` 509/510 (the two
`packages/shared` pins and the exact barrel surface were the only failures — exactly the
point-in-time F01 assertions DR-14 anticipated).

## Extra Checks

- **security/XSS:** helpers produce no markup. Scan forbids `<tag`, `innerHTML`,
  `outerHTML`, `insertAdjacentHTML`, `dangerouslySetInnerHTML` in the four modules; parsers
  are anchored regexes only (no `Date.parse`/`new Date`), reject control characters
  (`\u0000`, `\r\n`, ESC), non-ASCII digits and 1 MB inputs, and never throw on any input
  (including non-string, `bigint`, arrays, functions). No free-text field is echoed back.
- **offline / 375 px:** not applicable (no UI, no network, no filesystem).
- **privacy invariants:** no I/O, no network, no `console.`, no `process`, no storage API, no
  `crypto`; the modules import only each other (`week.ts → ./local-date`) — verified by the
  scan and by the import-specifier check.
- **purity:** no clock (`Date.now`, zero-arg `new Date`, `performance.now`), no unseeded
  randomness (`Math.random`, `getRandomValues`, `randomUUID`), no host-local `Date` getters
  or `toLocale*`; calendar arithmetic is `Date.UTC` / UTC getters only.
- **timezone independence:** 4-`TZ` sweep guard + explicit full-suite runs under `UTC`,
  `America/Adak` (UTC-10), `Pacific/Kiritimati` (UTC+14), `Asia/Jakarta` (UTC+7) — identical
  results; the guard first proves the `TZ` override reaches the child runtime, so the sweep
  cannot silently be a no-op.
- **test-failure sensitivity (mutation negative controls, throwaway copy outside the repo,
  repo untouched):** 5 mutants injected into `packages/shared/src`, each killed —
  drop the explicit `timeZone` from `Intl.DateTimeFormat` (host-`TZ` leak) → **20 failed**;
  Sunday-start week `(getUTCDay()+6)%7 → getUTCDay()%7` → **13 failed**;
  `paceSecPerKm` `Math.round → Math.floor` → **6 failed**; `parsePace` seconds `[0-5]\d → [0-9]\d`
  → **2 failed**; `formatDuration` `h:mm:ss` threshold 3600 → 360 → **25 failed**. Baseline
  restored in the copy: `Tests 312 passed (312)`.
- **regression:** `tests/f01` 75/75 ×3; `tests/phase-02/f01` 33/33; root `pnpm test`
  530/530 ×4 `NODE_ENV`; `pnpm vitest run --config tests/phase-02/vitest.config.ts` 518/518 ×3.
  All 3× runs identical → no flakiness observed.
- **scope check:** `git status --short` shows only `packages/shared/src/index.ts` (modified),
  `packages/shared/src/{date,units}/` (new) and the dev report from the developer; QA touched
  only `tests/f01/workspace-contract.test.mjs`,
  `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts`,
  `tests/phase-02/f02-units-and-date-helpers/**` and this report. Pre-existing
  `.commandcode/taste/taste.md` modification and `.openidea/` are untouched by both.

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | — | No blocker, major or minor defect found. All 11 ACs pass, 5/5 mutation controls killed. |

### Notes for PM (no defect, no code change requested)

1. **`toLocalDate` instant grammar (dev assumption 3)** — the card says only "invalid
   instant"; the implementation accepts `YYYY-MM-DDTHH:MM:SS[.fraction]Z` or a `Date` and
   throws `RangeError` for date-only, zone-less, `+07:00` and lowercase-`z` strings. QA
   confirmed the rejections that are clearly invalid and deliberately did **not** pin
   `+07:00`/lowercase-`z` as defects: rejecting non-`Z` text is also what keeps parsing
   host-`TZ` independent. Worth one line in a later card if the UI ever holds offset strings.
2. **Parser grammar bounds** — `parsePace` accepts 1-3 digit minutes (`"100:00"` → 6000, so
   `formatPace` values round-trip) while `parseDuration` limits two-part minutes to two digits
   (`"100:00"` → `null`, matching `"MM:SS"`). Card/DR-18 are silent on those bounds; QA pinned
   only the documented vectors and the round-trip property.
3. **Lowercase IANA zone ids** — `Intl` canonicalizes `"asia/jakarta"`, so `toLocalDate`
   accepts it. The card requires throwing only for an *unknown* timezone; QA did not assert
   rejection.
4. **Year `0000`/BC** — disclosed dev gap, outside the app's data range; pre-100 years are
   covered (`0001`-`0100` calendar math verified against the oracle).

## Verdict
PASS WITH NOTES
