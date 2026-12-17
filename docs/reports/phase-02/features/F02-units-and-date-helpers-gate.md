# F02 Gate

- Result: **ACCEPT**
- Rework loop: **0** (of max 3) — no defect was raised and the card was not amended
- Evidence checked: dev report (`features/F02-units-and-date-helpers-dev-report.md`), QA test
  report (`features/F02-units-and-date-helpers-test-report.md`, verdict **PASS WITH NOTES**,
  0 blocker, 0 major, 0 minor), the QA command tables (working tree of branch
  `phase-02-shared-schemas` at `e1eae9e` + uncommitted F02; four-host-`TZ` runs; five mutation
  negative controls in a throwaway copy), and a PM read of
  `tests/f01/workspace-contract.test.mjs` (the F02 `packages/shared/src` pin extension and the
  new `listSharedSrcFiles()` walk) and
  `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (the extended exact barrel pin)
- Open defects: **none** — 0 blocker, 0 major, 0 minor. Follow-up backlog item **`B-02-03`**
  (F02 uncommitted at gate time → orchestrator commit + QA fresh-clone re-check)
- Next: **F03 — `Goal`, `FitnessProfile` (+ `RunResult`), `UserSettings`**
  (`docs/reports/phase-02/features/F03-goal-profile-settings-schemas.md`)

## Gate Basis

Per `docs/workflow/WORKFLOW.md` §2d, a QA verdict of `PASS WITH NOTES` with no blocker/major
is accepted. QA reports **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor** (defects table:
"— — No blocker, major or minor defect found"), and every one of `AC-F02-1` … `AC-F02-11` is
evidenced by an automated test or a reproduced command. Dev and QA numbers agree on every
figure (`pnpm test` **30 files / 530 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`,
`pnpm build` identical to the pinned baseline, `tests/f01` **75/75**, QA suites **312**
Vitest + **11** `node --test` for F02, **518** Vitest across `tests/phase-02`). No acceptance
criterion, threshold, tolerance, guardrail or test was weakened: the only test changes are two
QA-owned DR-10/DR-14 guard extensions that each made the pin **stricter** (recursive file walk
+ exact 19-file set; exact barrel symbol set), and the developer edited no file outside the
card's Allowed Files.

| Criterion | Result | Evidence (QA report) |
|---|---|---|
| AC-F02-1 `paceSecPerKm` | PASS | pinned table incl. `21097.5 m / 8542 s → 405`, `1000/443 → 443`, `5000/1800 → 360`, `42195/7500 → 178`, half-up `1000/442.5 → 443`; 10 000-vector seeded sweep vs an independent oracle, all `Number.isInteger`; 12 `RangeError` vectors (`distanceM` 0/-1/-0.5, `durationS` -1/-0.001, `NaN`/`±Infinity` in each position) |
| AC-F02-2 `formatPace` | PASS | `443→"7:23"`, `605→"10:05"`, `360→"6:00"`, `3900→"65:00"`, `443.4→"7:23"`, plus 0/1/59/60/3599/3600 and a 5 000-vector seeded oracle sweep + every whole second 0..7200; 6 `RangeError` vectors |
| AC-F02-3 `parsePace` | PASS | `"7:23"→443`, `" 7:23 "→443`, `"\t7:23\n"→443`, `"1:07:23"→4043`, `"65:00"→3900`; `parsePace(formatPace(n)) === n` for **every** n 240..2400 plus 2 000 seeded paces 60..20000; 27 invalid string vectors (`""`, `"7"`, `"7:5"`, `"7:60"`, `"-7:23"`, `"+7:23"`, `"7:23 /km"`, `"abc"`, `"7.23"`, `"1:07:23:00"`, `" 7 : 23 "`, non-ASCII digits, …) and 10 non-string inputs → `null` without throwing |
| AC-F02-4 `formatDuration` | PASS | `8542→"2:22:22"`, `3492→"58:12"`, `30→"0:30"`, `0→"0:00"`, `59.6→"1:00"`, `3700→"1:01:40"`, `3599→"59:59"`, `3600→"1:00:00"`, `86400→"24:00:00"`; every whole second 0..20000 vs oracle + 5 000-vector seeded sweep; 6 `RangeError` vectors |
| AC-F02-5 `parseDuration` | PASS | `"2:22:22"→8542`, `" 2:22:22 "→8542`, `"58:12"→3492`, `"0:30"→30`, `"99:59"→5999`; round-trip for **every** whole second 0..9000 + 2 000 seeded (0..604 800 s); 26 invalid vectors (`"2:60:00"`, `"2:22:5"`, `"1:2:3"`, `"1:2"`, `"-1:00"`, `"60:60"`, `""`, `"abc"`, …) and 10 non-string inputs → `null` without throwing |
| AC-F02-6 `isValidLocalDate` | PASS | accepts `2026-12-06`, `2028-02-29`, `2000-02-29`, `0100-01-01`; rejects `2026-02-29`, `2026-02-30`, `2026-04-31`, `2026-13-01`, `2026-00-10`, `2026-12-00`, `2100-02-29`, `2026-2-3`, `2026-12-06T00:00:00Z`, `""`, padded strings; 10 non-string inputs (incl. `bigint`, `Date`) → `false` without throwing |
| AC-F02-7 `toLocalDate` + host-`TZ` independence | PASS | pinned table for `Asia/Jakarta` (UTC+7 `16:59:59Z`/`17:00:00Z`), `UTC`, `America/New_York` across both 2026 DST transitions and December EST, `Pacific/Kiritimati` (UTC+14), `Etc/GMT+12` (UTC-12), `Asia/Kolkata` (+5:30), `Asia/Kathmandu` (+5:45), leap day, `Date` input; 600 seeded instants × 10 zones vs an independent oracle; `f02-timezone-sweep.test.mjs` proves the `TZ` override reaches the child (offsets `[0, 600, -840, -420]`) and the F02 suite exits 0 with the **same 312 tests** under `UTC`, `America/Adak`, `Pacific/Kiritimati`, `Asia/Jakarta` (full `tests/phase-02` 518 under each) |
| AC-F02-8 `mondayOfWeek` / `weeksBetween` | PASS | `2026-12-06→2026-11-30`, `2026-11-30→itself`, `2026-12-01..05→2026-11-30`, `2027-01-01→2026-12-28`, `2026-01-01→2025-12-29`, `2028-02-29→2028-02-28`, `2000-01-01→1999-12-27`; every day 2020-01-01..2035-12-31 (5 844 dates) vs an independent oracle + is-a-Monday 0-6 days earlier; pre-100 years vs oracle; `weeksBetween("2026-11-30","2027-06-20") === 28`, 6-day → 0, 7-day → 1, 13-day → 1, 14-day → 2, 35-day → 5, 364-day → 52, reverse 6-day → -1, reverse owner window → -29, 3 000 seeded pairs + antisymmetry |
| AC-F02-9 `RangeError` paths | PASS | `toLocalDate`: 11 invalid-instant vectors + 5 non-string instants + 7 unknown/empty/padded timezones (`Mars/Olympus`, `""`, `"   "`, `" Asia/Jakarta"`, `"Asia/Jakarta "`, `"UTC+14"`, `"GMT+7"`) + non-string zones + 1 MB junk; `mondayOfWeek`/`weeksBetween`: 8 invalid-date vectors, non-strings, 1 MB junk, NUL-terminated dates |
| AC-F02-10 source scan | PASS | `f02-source-scan.test.mjs` 8/8 + `f02-timezone-sweep.test.mjs` 3/3 (×3 identical): comments stripped; 21 clock/randomness/I/O patterns, 20 local-time getter/setter patterns, no `Date.parse`/`new Date` in `pace.ts`/`duration.ts`, relative imports only (no `zod`, no `node:`, no `@coach/`), no HTML sink / `any` / `.passthrough(`, layout pin, barrel re-exports all four modules, no skipped/focused colocated test |
| AC-F02-11 barrel + root commands | PASS | 9 F02 helpers exported as the exact module bindings (`toBe`), 12 F01 exports still reachable, behaviour through the barrel (`formatPace(paceSecPerKm(21097.5, 8542)) === "6:45"`); `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`), `pnpm test` **30 files / 530 tests** ×4 `NODE_ENV`, `pnpm format:check` 0, `pnpm build` 0 with the pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7 entries / 347.71 KiB) |

PM spot-checks in the repo (read-only): `tests/f01/workspace-contract.test.mjs` now walks
`packages/shared/src` recursively through `listSharedSrcFiles()` (line 34) and pins the
**exact 19-file set** — the 10 F01 files plus `date/{local-date,week}{.ts,.test.ts}`,
`units/{pace,duration}{.ts,.test.ts}` and `units/barrel.test.ts` (lines 325-372) with
`date`/`units` as the only top-level directories; `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts`
pins the 9 F02 symbols (`toLocalDate`, `mondayOfWeek`, `weeksBetween`, `paceSecPerKm`, …,
`parseDuration`) in the exact barrel set. Both are the DR-14 "extended per feature" terms
F01's gate note 4 asked for.

QA's five mutation negative controls (throwaway copy outside the repo, repo untouched) all
killed: drop the explicit `timeZone` → 20 failures; Sunday-start week → 13; `Math.round` →
`Math.floor` in `paceSecPerKm` → 6; `parsePace` seconds `[0-5]\d → [0-9]\d` → 2;
`formatDuration` `h:mm:ss` threshold 3600 → 360 → 25. Baseline restored → 312/312.

## QA Adaptations Confirmed in Writing (DR-10 / DR-14 items 2-3 — scoping-only)

Both edits are QA-owned and inside the terms PM fixed in **DR-14** ("the `src` layout pin is
extended per feature"; placeholder assertions retire with positive pinning). PM confirms them
as **scoping-only, no weakening** — recorded as **DR-24**:

1. `tests/f01/workspace-contract.test.mjs` — the `packages/shared` `src` file-set pin is now
   recursive and exact (19 files, `date`/`units` the only subdirectories); the
   "no cross-package / node-builtin import" test walks the tree recursively instead of
   `readdirSync` top level, so the F02 modules get the **same** two regexes plus a `>= 19`
   file-count floor. Coverage is wider, not narrower; any extra, renamed or missing file fails.
2. `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — the exact runtime-surface
   pin of `packages/shared/src/index.ts` now expects the 9 F02 symbols in addition to the F01
   set + `ULID_LENGTH`. It stays an exact set comparison.

Net: `tests/f01` **75/75** (unchanged count, ×3; it was 73/75 before QA completed the
adaptation — the two failures were the point-in-time F01 assertions DR-14 anticipated) and
`tests/phase-02/f01` **33/33**. No assertion was deleted, skipped, focused or loosened. The
developer did **not** edit `tests/**` — it stopped and reported the two red F01 assertions as
dev Known Gaps 1, exactly what DR-10 rule 1 / DR-14 item 5 require. **No rework loop.**

## Records

- **`B-02-03` — OPEN (new):** F02 is **uncommitted at gate time** (QA environment: branch
  `phase-02-shared-schemas` at `e1eae9e` + uncommitted F02 working tree), so all F02 evidence
  is working-tree evidence (same class as `B-01-02`/`B-01-11`/`B-01-12`/`B-01-16`/`B-01-17`/
  `B-02-02`). **Commit is AUTHORIZED** (`phase-02: unit helpers and date helpers [F02]`,
  explicit paths only — never `git add -A`, so `apps/web/.vite/` and `.openidea/` cannot be
  swept in). Then QA re-runs from a fresh `git clone` at that commit: expect
  `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`),
  `pnpm test` **30 files / 530 tests** with `NODE_ENV` unset, `development`, `test`,
  `production`, `pnpm format:check` 0, `pnpm build` 0 (`dist/index.html` 0.57 kB, CSS 7.22 kB,
  JS 348.14 kB │ gzip 108.18 kB, PWA artifacts, precache 7 entries / 347.71 KiB),
  `tests/f01` **75/75**, `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` 120/120,
  `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` 56/56 (510), and the Phase 02 suites
  **518** Vitest (f01 206 + f02 312) + **33 + 11** `node --test`. **Must close before the
  Phase 02 gate.** If F01 is still uncommitted (`B-02-02`), one commit may cover F01 + F02
  together as long as it uses explicit paths only and the fresh-clone re-check verifies both
  numbers.
- **`B-02-02`** (F01 commit + fresh-clone re-check) — unchanged, still required before the
  Phase 02 gate unless the orchestrator has already committed F01.
- **`B-01-01` / `B-02-01`** — closed at the F01 gate, not reopened. Standing gate checks
  passed again here: **8** `Done` lines; four-environment `pnpm test`.
- **DR-24** (new, in `docs/reports/decisions.md`) — F02 QA adaptation confirmation (the two
  items above) plus the PM rulings on the parser-grammar and instant-grammar bounds below.

## PM Rulings on Dev Assumptions and QA Notes (no code change, no rework)

1. **`parsePace` / `parseDuration` grammar bounds** (dev Assumptions 1-2, QA Note 2). PM
   accepts the implemented bounds as the DR-18 helper defaults and records them: `parsePace`
   `M:SS` minutes 1-3 digits and `H:MM:SS` hours 1-3 digits, seconds/minutes exactly two digits
   `00`-`59` (so every `formatPace` value round-trips, including `"65:00"`); `parseDuration`
   two-part minutes 1-2 digits, `H:MM:SS` hours 1-3 digits (`"100:00"` is `null`, `"100:00:00"`
   is valid). Range checking stays regex-only; no `Date` parsing of user text.
2. **`toLocalDate` instant grammar** (dev Assumption 3, QA Note 1). Accepted: UTC ISO-8601
   `…Z` strings (the F01 `isoDateTimeSchema` grammar) or a `Date`; date-only, zone-less,
   `+07:00` and lowercase-`z` strings throw `RangeError`. Rejecting non-`Z` text is what keeps
   parsing host-`TZ` independent. A later UI card that holds offset strings must ask for it in
   its own card; nothing in Phase 2 needs it.
3. **Lowercase IANA zone ids** (QA Note 3). Accepted — `Intl` canonicalizes `"asia/jakarta"`;
   the card only requires throwing for an *unknown* timezone.
4. **Year `0000` / BC** (dev Known Gap 2, QA Note 4). Accepted — outside the app's data range;
   pre-100 years are covered (`0001`-`0100` verified against the oracle).
5. **`weeksBetween` reverse spans** (dev Assumption 5). Accepted — `Math.floor(days / 7)`
   literally, so a 6-day reverse span is `-1`: the REQ-F02-8 formula, no special case.
6. **`paceSecPerKm` overflow guard** (dev Assumption 4). Accepted — a finite pair whose
   rounded result overflows to `Infinity` raises `RangeError` instead of returning a
   non-integer; the literal card formula is otherwise implemented.
7. **Reasoning-assisted check — `units/barrel.test.ts`** (dev Known Gap 1 / Assumption 7). The
   barrel export assertions live inside the card's allowed `units/*.test.ts` glob because
   `packages/shared/src/index.test.ts` was not in F02's Allowed Files; the developer stopped
   and reported instead of editing outside scope. **Accepted as-is**, and the file is now
   pinned by name in the `tests/f01` 19-file set. Carry-forward for F03+: the barrel test is
   `packages/shared/src/units/barrel.test.ts` (its name understates what it covers) — a card
   whose feature adds barrel exports and wants that file edited must list it in **Allowed
   Files** explicitly (`D-01-F06-1` class), and F03 QA must again extend the `tests/f01`
   `src` pin and the `tests/phase-02/f01…/barrel.test.ts` exact-set pin (DR-14 "extended per
   feature").
8. `toLocalDate` under a browser runtime (dev Known Gap 3) — `Intl.DateTimeFormat` with an
   explicit `timeZone` is standard in every target browser; no action.

## Regression State After This Gate

- `tests/f01` **75/75** (×3), `tests/phase-02/f01` **33/33**, `tests/phase-02/f02` **312**
  Vitest + **11** `node --test` (×3), full `tests/phase-02` **518** Vitest (×3, and under four
  host `TZ` values).
- Root: `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`),
  `pnpm test` **30 files / 530 tests** in all four `NODE_ENV` environments (was 25/339 at the
  F01 gate; +4 colocated files, +191 tests), `pnpm format:check` 0, `pnpm build` 0 matching
  the pinned baseline.
- Phase 01 suites `tests/f02`…`tests/f07` are **not** run at this feature gate — the phase-end
  regression per `WORKFLOW.md` §3 covers them (same as at the F01 gate). No file outside
  `packages/shared/src/**`, `tests/f01/workspace-contract.test.mjs`,
  `tests/phase-02/**` and the reports was touched by F02.
- `apps/api`, `apps/web`, root `package.json`, root `vitest.config.ts`, `pnpm-lock.yaml`,
  `scripts/**`, `db/**` untouched — no network, no UI, no storage, no dependency, no secret in
  this feature. Purity holds under the QA source scan (no clock, no unseeded randomness, no
  I/O, no `console.`, no host-timezone read).

No escalation: no behavior-changing spec contradiction arose in F02.
