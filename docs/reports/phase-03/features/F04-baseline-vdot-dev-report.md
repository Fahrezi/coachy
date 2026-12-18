# F04 Developer Report — `selectBaselineVdot(results, now)` and `smoothVdot(old, measured, isRace)`

## Task

F04 — the 8-week all-out baseline rule with the `stale` fallback, and the 0.7/0.3 smoothing rule
with race replacement (`docs/reports/phase-03/features/F04-baseline-vdot.md`), Phase 3 §3.2 /
Appendix A / §4.3, DR-37 / DR-38 items 3 and 5 / DR-41 A / DR-42 D.

Implemented to the card's exact Interface Contract: `RunResultLike`, `BaselineConfidence`,
`BaselineVdot`, `selectBaselineVdot(results, now)`, `smoothVdot(oldVdot, measuredVdot, isRace)`,
the four barrel re-export lines (two values + three types) and the single additive change to the
developer-owned runtime-surface array in `src/index.test.ts` (two names, DR-41 A's forward rule).
Root gates (`install --frozen-lockfile`, `lint`, `typecheck` **8** `Done`, `test` ×4 `NODE_ENV`,
`format:check`, `build` = pinned baseline) are green. The QA-owned point-in-time pins the card
names are red **as expected** and were not touched (Known Gaps 1-2).

## Files Changed

| File | Change |
|---|---|
| `packages/fitness/src/baseline.ts` | **new** (321 lines) — `RunResultLike`, `BaselineConfidence`, `BaselineVdot`, `selectBaselineVdot`, `smoothVdot`, module-private `keepHigherVdot` / `keepMoreRecent` / `assertPositiveFinite` / `dayNumberOf` / `isLeapYear` / `lengthOfMonth` / `daysBeforeYear` |
| `packages/fitness/src/baseline.test.ts` | **new** (549 lines) — **69** colocated Vitest tests |
| `packages/fitness/src/index.ts` | **+2 lines** — `export { selectBaselineVdot, smoothVdot } from './baseline';` and `export type { BaselineConfidence, BaselineVdot, RunResultLike } from './baseline';` (card Interface Contract form) |
| `packages/fitness/src/index.test.ts` | **+2 lines** — the exact runtime-surface array gains `'selectBaselineVdot'` and `'smoothVdot'` (now six names, exact `toEqual` set, additive only per DR-41 A / card Allowed Files); no other line changes (`git diff --stat`: `2 ++`) |
| `docs/reports/phase-03/features/F04-baseline-vdot-dev-report.md` | this report |

Not touched: every other `packages/fitness/src/*` file, `packages/fitness/package.json`,
`packages/fitness/tsconfig.json`, `pnpm-lock.yaml`, `tests/**` (QA-owned), root configs/scripts,
PM docs/memory-bank, `.openidea/`, `.commandcode/`, specs, `.env`. No git commit/push/rebase,
deploy or secret command was run.

### Implementation notes (requirement by requirement)

- **REQ-F04-1** — `baseline.ts` exports the structural input `RunResultLike`
  (`distance_m`, `time_s`, `date`, `allOut` — the real `RunResult`/profile shape satisfies it
  without a cast, DR-37), `BaselineConfidence = 'measured' | 'stale'` and
  `BaselineVdot = { vdot, confidence, result }` with exactly those three fields.
- **REQ-F04-2** — `selectBaselineVdot(results, now)`:
  1. a candidate is `allOut === true` with `now - FITNESS_CONFIG.baselineWindowWeeks * 7` days
     `<= date <= now`, **inclusive** at both ends (one integer day-number subtraction);
  2. the winner is the candidate with the highest `vdotFromResult(distance_m, time_s)`
     (`keepHigherVdot`); an exact VDOT tie prefers the **later** date, then the **earlier index**;
  3. without a candidate the **most recent** result of any kind wins (`keepMoreRecent`: later
     `date`, then higher VDOT, then earlier index) with `confidence: 'stale'`;
  4. an empty input — and an input whose every result is dated after `now` — returns `null`;
  5. a result dated after `now` is ignored entirely (never a candidate, never the fallback);
  6. `vdot` is returned **unrounded**; `result` is the chosen object **by reference** (values
     verbatim, never a copy); the input array and its results are never mutated.
- **REQ-F04-3** — `now` and every `result.date` are validated **component by component**:
  grammar `^(\d{4})-(\d{2})-(\d{2})$` (no time part, two-digit month/day), year `1…9999`, month
  `1…12`, day within the month length with the Gregorian leap rule (÷4, unless ÷100, unless
  ÷400). Invalid values throw `RangeError` whose message contains both `YYYY-MM-DD` and the
  offending string. The day distance is plain integer civil-calendar arithmetic
  (`daysBeforeYear` + a month-offset table + a leap-day correction), so `2026-02-30` throws
  instead of rolling over to March 2; no clock read, no host timezone, no locale.
  `now` is validated even when the result list is empty.
- **REQ-F04-4** — `smoothVdot(oldVdot, measuredVdot, isRace)`: `isRace === true` returns
  `measuredVdot` **exactly**; otherwise `smoothingOldWeight * oldVdot +
  smoothingMeasuredWeight * measuredVdot` (0.7 / 0.3 from `FITNESS_CONFIG`), unrounded.
  `assertPositiveFinite` throws `RangeError` naming `oldVdot` / `measuredVdot` and the value for
  non-finite, non-positive or non-number input on **either** side, including when `isRace` is
  true.
- **REQ-F04-5** — imports only `./config` and `./vdot` (relative, no dynamic import); no `any`, no
  clock, no `Date`/`Date.UTC`/`Date.parse`, no randomness, no I/O, no storage, no `console`, no
  ambient env/TZ/locale read; **no threshold literal** in the module (window from
  `FITNESS_CONFIG.baselineWindowWeeks`, weights from `smoothingOldWeight` /
  `smoothingMeasuredWeight`, calendar facts as named module-private constants; no `0.7`, `0.3`,
  `8` or `56` outside the docstring quotes of the spec sentence); no explicit loop.
- **REQ-F04-6** — `src/index.ts` re-exports `selectBaselineVdot`, `smoothVdot` and the three
  types exactly as the card Interface Contract shows.
- **REQ-F04-7** — the colocated `src/baseline.test.ts` covers the Appendix A scenario, the
  56/57-day window, tie-breaks, the fallback, future dates, the date grammar, smoothing, purity,
  immutability, determinism and the barrel.

## How To Run

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck                     # expect 8 "typecheck: Done" lines
pnpm test                          # 54 files / 1344 tests measured
NODE_ENV=development pnpm test
NODE_ENV=test pnpm test
NODE_ENV=production pnpm test
pnpm format:check
pnpm build                         # pinned baseline

# F04 in isolation
pnpm vitest run packages/fitness/src/baseline.test.ts
pnpm vitest run --project packages/fitness
```

## Tests Added

`packages/fitness/src/baseline.test.ts` — **69 tests** (measured), all green:

| Group | Coverage |
|---|---|
| Appendix A owner scenario (AC-F04-1) | `[{ 21 097.5 m, 8542 s, '2026-08-23', allOut: true }]` at `now = '2026-12-17'` → `confidence: 'stale'`, `vdot` within ±0.05 of **29.72**, `result` the same object (verbatim values), `vdot` bit-identical to `vdotFromResult(21 097.5, 8542)` (unrounded), exactly the three contracted keys, no throw |
| Window (AC-F04-2) | `'2026-10-22'` (**exactly 56 days**) → `measured`; `'2026-10-21'` (57 days) → not a candidate; an in-window slower all-out beats a faster 57-day-old one (with an anti-vacuity check that the excluded VDOT really is higher); a result dated exactly `now` → `measured`; leap-day edge (`'2024-01-05'` in / `'2024-01-04'` out at `now = '2024-03-01'`); year-boundary edge (`'2026-11-15'` in / `'2026-11-14'` out at `now = '2027-01-10'`) |
| Highest VDOT wins (AC-F04-2) | composite fixture: a faster **non-all-out** result and a **later slower** all-out result both present → the highest-VDOT all-out candidate wins `measured` (anti-vacuity: the excluded non-all-out VDOT is the highest, the winner is not the latest); non-all-out never beats an in-window all-out; exact VDOT tie → later date; equal VDOT **and** date → earlier index; **fifty** candidates → the fastest (and oldest) wins |
| Fallback (AC-F04-3) | newest result is a slower **non-all-out** one 77 days after the excluded 56-day window → `stale` with that result and its VDOT; equal-date tie → higher VDOT; equal date **and** VDOT → earlier index; `[]` → `null` |
| Future dates (AC-F04-4) | older valid candidate + faster future-dated result → the candidate wins `measured`; only future-dated results (all-out and not) → `null`; result dated `now + 1` ignored |
| Date grammar (AC-F04-5) | `'2026-02-30'`, `'2026-13-01'`, `'2026-00-10'`, `'2026-8-23'`, `'2026-08-23T00:00:00Z'`, `'not-a-date'` each throw `RangeError` naming the value **for `now` and for `result.date`**; plus `''`, `'0000-01-01'`, `'2026-04-31'`, `'2026-12-32'`, `'2026-00-00'`; invalid `now` throws on an empty list too; `'2026-02-30'` at `now = '2026-03-05'` throws **instead of becoming 2026-03-02** (with a control that a real `'2026-03-02'` does not throw); `'2024-02-29'` and `'2026-02-28'` accepted; a leap day as `now` measures a same-day result; year bound `9999-12-31` accepted, `0000-12-31` rejected |
| Smoothing (AC-F04-6) | `smoothVdot(30, 33, false)` = **30.9** (within 1e-12 and identical to the `FITNESS_CONFIG` weight expression); `smoothVdot(30, 33, true)` = **33** exactly; `smoothVdot(29.72, 33.5, true)` = 33.5; `smoothVdot(30, 30, false)` = **30** exactly; unrounded and strictly between the inputs; `NaN`/`±Infinity`/`0`/`-1` on either side throw `RangeError` with `isRace` false **and** true; messages name `oldVdot` / `measuredVdot` and the value; non-number casts (`'30'`, `null`, `undefined`, `{}`, `[]`, `true`, `30n`) → `RangeError` |
| Immutability / determinism / failure modes (AC-F04-7) | deep-frozen input array and results (a mutation would throw) with an unchanged snapshot, chosen result returned by reference; output is not the input array and each call returns a fresh object; five repeated calls identical (`toEqual`, `Object.is` on the VDOT); five fixture shapes (incl. `[]`, future-only, the DR-18 ceilings) never yield a partial `BaselineVdot`, `NaN` or `Infinity`; corrupt `distance_m`/`time_s` propagate `vdotFromResult`'s `RangeError`; contracted arities `2` and `3` |
| Barrel (REQ-F04-6) | both functions re-exported by identity from `src/index.ts`; the owner scenario and the smoothing rule served through the barrel |

No test is skipped, focused or `todo`; expected values are the card's numbers (`29.72`, `30.9`,
`33`, `30`), the contracted dates, or compositions of `vdotFromResult` — no vector is copied from
the implementation output.

## Commands Run

Environment: macOS, Node **v22.19.0**, pnpm **10.18.0**, branch `phase-03-fitness-model`
(HEAD `ee437ba`, the F03 commit — F04 is **uncommitted working-tree evidence**, Known Gaps 4).
All commands from the repo root.

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | **PASS** (exit 0) | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 488ms using pnpm v10.18.0` (no dependency change) |
| `pnpm lint` | **PASS** (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | **PASS** (exit 0), **8** `Done` | `packages/fitness typecheck: Done` / `apps/web typecheck: Done` / `packages/shared typecheck: Done` / `packages/storage typecheck: Done`; `pnpm typecheck 2>&1 \| grep -c "typecheck: Done"` → **`8`** |
| `env -u NODE_ENV pnpm test` | **PASS** (exit 0) | `Test Files  54 passed (54)` / `Tests  1344 passed (1344)` |
| `NODE_ENV=development pnpm test` | **PASS** (exit 0) | `Test Files  54 passed (54)` / `Tests  1344 passed (1344)` |
| `NODE_ENV=test pnpm test` | **PASS** (exit 0) | `Test Files  54 passed (54)` / `Tests  1344 passed (1344)` |
| `NODE_ENV=production pnpm test` | **PASS** (exit 0) | `Test Files  54 passed (54)` / `Tests  1344 passed (1344)` |
| `pnpm format:check` | **PASS** (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | **PASS** (exit 0) = pinned baseline | `dist/index.html 0.57 kB │ gzip: 0.34 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB │ gzip: 2.29 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache  7 entries (347.71 KiB)` / `Done` |
| `pnpm vitest run --project packages/fitness` | **PASS** 6 files / **205** tests | `✓ \|packages/fitness\| src/baseline.test.ts (69 tests)` / `✓ \|packages/fitness\| src/index.test.ts (4 tests)` / `Tests  205 passed (205)` |
| `ls packages/fitness/src` | **12 files** | `baseline.test.ts`, `baseline.ts`, `config.test.ts`, `config.ts`, `equivalent-time.test.ts`, `equivalent-time.ts`, `index.test.ts`, `index.ts`, `paces.test.ts`, `paces.ts`, `vdot.test.ts`, `vdot.ts` |
| `git diff --stat -- packages/fitness` | tracked edits only | `packages/fitness/src/index.test.ts \| 2 ++` / `packages/fitness/src/index.ts \| 2 ++` / `2 files changed, 4 insertions(+)` (the two new files are untracked additions) |

Root `pnpm test` arithmetic: F03 baseline **53 files / 1275 tests** → now **54 files / 1344
tests** (+1 file / +69 tests = `baseline.test.ts`; no existing test removed).

Read-only QA triage (evidence only; nothing under `tests/**` edited):

| Command | Measured |
|---|---|
| `node --test tests/f01/*.test.mjs` | `# tests 77` / `# pass 76` / `# fail 1` — the single expected QA-owned pin: the exact `packages/fitness/src` set **10 → 12** (`not ok 9 - REQ-F01-7 placeholder packages`) |
| `node --test tests/phase-03/f0{1,2,3}-*/f0N-package-contract.test.mjs` | `# tests 52` / `# pass 49` / `# fail 3` — only the three `F0N_SRC_FILES` exact sets **10 → 12**: `AC-F01-8`, `AC-F02-8`, `AC-F03-8` |
| `pnpm vitest run --config tests/phase-03/vitest.config.ts` (isolated) | `Test Files  3 failed \| 19 passed (22)` / `Tests  3 failed \| 362 passed (365)` — only the three earlier barrel runtime-surface arrays (**4 → 6**): `f01-barrel.acceptance.test.ts`, `f02-barrel.acceptance.test.ts`, `f03-barrel.acceptance.test.ts` |
| `node --test tests/phase-03/f0{1,2,3}-*/*.test.mjs` | `# tests 97` / `# pass 94` / `# fail 3` — the same three `src`-set pins; **every F01/F02/F03 purity and contract scan passes unchanged over the two new files** |

## Assumptions

1. **Day arithmetic is pure integer civil-calendar math, not `Date.UTC` (card §Risks wording).**
   The card's Risks note suggests `Date.UTC(y, m - 1, d)`. `Date.UTC` remaps years `0…99` to
   `1900…1999`, which would contradict REQ-F04-3's `1…9999` year range and make the 8-week window
   wrong for those years. `baseline.ts` therefore computes the day number with
   `daysBeforeYear(year)` (`365` + leap counts), a month-offset table and a leap-day correction —
   the same inclusive-day-difference semantics, with **no `Date` token in the module at all**, no
   rollover, no timezone and no locale. Every AC is satisfied identically; flagged for QA/PM
   awareness (a QA source scan that expects `Date.UTC` literally would fail — behaviour, not the
   mechanism, is what the ACs pin).
2. **Every result dated on or before `now` is measured once through `vdotFromResult`.** The
   fallback's equal-date tie-break needs the VDOT of non-all-out results, so all non-future
   results are measured, and corrupt numbers inside such a result surface as `RangeError` instead
   of being silently skipped (fail-closed, matching the `D-01-F08-1` lesson). A result dated
   **after `now`** has its `date` validated (the comparison needs it) but its numbers are never
   read — "ignored entirely" (DR-38 item 5, AC-F04-4).
3. **`now` is validated before the empty-input short-circuit.** `selectBaselineVdot([], 'bad')`
   throws rather than returning `null`: REQ-F04-3 binds the date grammar for `now`
   unconditionally, and AC-F04-5 tests `now` values without promising a non-empty list.
4. **Every date `RangeError` message contains both `YYYY-MM-DD` and the offending string** (e.g.
   `Expected a local calendar date as YYYY-MM-DD with a day from 1 to 28 for month 2 of 2026,
   received 2026-02-30`), so a QA assertion may match either form.
5. **`isRace === true` is the replacement condition, literally** (REQ-F04-4's wording). Both
   smoothing inputs are validated before the branch, so a replace with a non-finite measurement
   still throws rather than passing `NaN` through.
6. **The window start is `now - baselineWindowWeeks * 7` days as an integer day-number
   subtraction** (no month arithmetic, no DST or instant involvement); `DAYS_PER_WEEK = 7` is a
   named module-private constant and the week count comes only from `FITNESS_CONFIG`.
7. **No threshold literal in the module:** `0.7`, `0.3`, `8` and `56` appear only inside the
   module docstring that quotes §3.2 verbatim (as `config.ts` and `vdot.ts` do); comments are
   stripped by the standing scan rule (DR-40 (b)). Calendar facts (`365`, `400`, `100`, `4`, `12`,
   month lengths) are named module-private constants.
8. **A non-boolean `isRace` is not a supported input** (the signature is `isRace: boolean`); the
   typed boundary is the contract, as in F01-F03.

## Known Gaps

1. **QA-owned `src`-set pins are red as designed (card-named, no developer action):**
   `tests/f01/workspace-contract.test.mjs` (10 → **12** files) and `F0N_SRC_FILES` in
   `tests/phase-03/f01-…/f01-package-contract.test.mjs`, `f02-…/f02-package-contract.test.mjs`
   (incl. its `length === 10`) and `f03-…/f03-package-contract.test.mjs` — measured red above. The
   developer did not edit `tests/**` (DR-10 rule 1 / DR-14 item 5).
2. **QA-owned barrel runtime-surface pins are red as designed (card-named):**
   `f01-barrel.acceptance.test.ts:21`, `f02-barrel.acceptance.test.ts:20`,
   `f03-barrel.acceptance.test.ts` each need `'selectBaselineVdot'` and `'smoothVdot'`
   (**4 → 6** names). Per DR-43 C all four QA barrel-line regexes are already type-aware, so
   `export type { BaselineConfidence, BaselineVdot, RunResultLike } from './baseline';` needed no
   regex edit — measured: the barrel-shape assertions pass, only the exact arrays are red.
3. **A one-line scan hazard in my own test comment (fixed).** The F01/F02/F03 package-wide purity
   scans read raw source **including test files and comments**; a doc comment containing
   `": any"` tripped the `explicit any` pattern in three suites. The comment was reworded and all
   three purity scans pass unchanged (`# pass 94 / # fail 3`, only the `src`-set pins red). Noted
   so QA knows the hazard is in comments, not code.
4. **F04 is uncommitted** — every number above is working-tree evidence at HEAD `ee437ba` (the F03
   commit); the orchestrator owns the commit and QA's fresh-clone re-check.
5. **No colocated test asserts the type-level barrel exports** (`RunResultLike`,
   `BaselineConfidence`, `BaselineVdot` are erased at runtime); `pnpm typecheck` compiles the
   `export type` line and QA owns the formal barrel surface/type probes. The developer-owned
   `index.test.ts` change is limited to the two runtime names per Allowed Files.
6. **Not in scope and untouched:** scheduling the week-1 5K time trial and consuming
   `confidence: 'stale'` (Phase 4), "qualifying hard effort" detection (Phase 6/8), storing a VDOT
   or a trend series, `predictedTimes`/Riegel, formatters, storage/UI/network, README refresh
   (`B-03-01`).

## Safety-Critical Code To Review

- **Date validation is the phase's classic failure point (`D-01-F08-1` / `B-02-18`) — flagged for
  QA adversarial testing.** `dayNumberOf` checks the grammar first (unknown shapes, time parts
  and single-digit month/day are rejected), then year, month and the month length with the
  Gregorian leap rule. QA should sweep: every month's last and last+1 day for a leap and a
  common year (e.g. `2024-02-29` valid / `2025-02-29` invalid, `2026-04-31` invalid), years `0000`,
  `0001`, `0099`, `0100`, `0400`, `2026`, `9999` and out-of-range years, `now` and `date` both
  invalid, and assert **no rollover** (a rejected value never becomes the next month) and that
  only `RangeError` escapes. The day-number arithmetic was self-checked against the card's two
  fixed dates (2026-10-22 = 56 days, 2026-10-21 = 57 days before 2026-12-17) plus the leap
  (`2024-01-05`/`04`) and year-boundary (`2026-11-15`/`14`) edges.
- **Selection and tie-break rules (an incorrect winner silently mis-prescribes every pace in the
  plan) — flagged.** Candidate filter (`allOut` **and** in-window), the inclusive window, highest
  VDOT winning over "most recent", the measured tie chain (VDOT → later date → earlier index), the
  fallback scope (**any** result, DR-38 item 5 — do not filter to all-out) and its tie chain
  (later date → higher VDOT → earlier index), and `null` on empty/all-future are all pinned; QA
  should re-derive them with an independent oracle over randomized fixtures (random dates inside/
  outside the window, random distances/times, `allOut` flags, duplicates and equal-VDOT pairs)
  and assert the winner is exactly the argmax under the card's ordering.
- **Future-dated results are ignored entirely** (never a candidate, never the fallback) — QA
  should assert both directions and that a future-dated corrupt result does not throw while a
  past-dated corrupt one does.
- **Fail-closed guards.** `assertPositiveFinite` rejects non-finite/non-positive/non-number
  inputs on both sides of `smoothVdot`, with `isRace` true and false; `vdotFromResult`'s
  `RangeError` propagates out of `selectBaselineVdot`. No path returns `NaN`, `Infinity`, a
  clamped value or a partially-filled `BaselineVdot`.
- **Smoothing weights and race replacement (a wrong replace would under- or over-estimate fitness
  after a race).** `isRace === true` returns the measured value exactly (no blend), otherwise the
  0.7/0.3 blend from `FITNESS_CONFIG` is applied unrounded; `smoothVdot(30, 33, false) = 30.9` and
  `smoothVdot(30, 30, false) = 30` are exact. QA should scan that the weights come from
  `FITNESS_CONFIG` and not from literals in the module.
- **Purity / determinism / immutability.** No clock, `Date`, randomness, I/O, storage, `console`,
  ambient env/TZ/locale read or `any`; the input array and its results are never mutated (pinned
  with a deep-frozen fixture); identical inputs give byte-identical output across the four
  `NODE_ENV` values, and the module has no loop whose count depends on data. Privacy/security
  surface: none — numbers and validated fixed-format date strings in, one record out; nothing is
  rendered, parsed or executed, and no result date leaves the module. Synthetic Appendix A/C
  values only; no real health data.
