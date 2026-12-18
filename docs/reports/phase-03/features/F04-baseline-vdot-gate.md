# F04 Gate

- Result: **ACCEPT**
- Rework loop: **0**
- Feature: F04 — `selectBaselineVdot(results, now)` (8-week all-out rule, `stale` fallback) and
  `smoothVdot(oldVdot, measuredVdot, isRace)`
  (`docs/reports/phase-03/features/F04-baseline-vdot.md`, REQ-F04-1 … REQ-F04-7, AC-F04-1 …
  AC-F04-8)
- Evidence checked: developer report (`…-dev-report.md`: files changed, per-requirement notes,
  measured command table, assumptions 1-8, known gaps 1-6, safety-critical flags), QA test report
  (`…-test-report.md`: AC table, independent command table, 20-row mutation table, 7-row
  adaptation table, defect table, extra checks, notes N1-N3), PM file review of the delivered
  source, the barrel and the adapted QA-owned pin files
- Open defects: **none** — 0 blocker / 0 major / 0 minor; three non-blocking notes (§4). QA-test
  defects: none reported.
- Next: **F05** — `feasibility` + B-goal table (`features/F05-feasibility.md`), rework loop 0

## 1. Decision

ACCEPT at rework loop 0. QA verdict **PASS WITH NOTES** with **0 blocker / 0 major / 0 minor**, all
eight acceptance criteria PASS on QA-produced evidence, **20/20 mutation controls killed** (scratch
mirror only), and no criterion reinterpreted, no tolerance widened, no assertion lowered by anyone.
The developer stayed inside the card's Allowed Files: `packages/fitness/src/baseline.ts` (new),
`src/baseline.test.ts` (new, 69 colocated tests), `src/index.ts` (+2 lines — PM read the landed
file: exactly `export { selectBaselineVdot, smoothVdot } from './baseline';` and
`export type { BaselineConfidence, BaselineVdot, RunResultLike } from './baseline';`, the card's
Interface Contract form) and `src/index.test.ts` (`+2` lines, the two additive runtime names in the
exact `toEqual` array — PM read it: six names, sorted, still exact). `tests/**` outside the seven
authorized pin files, `config.ts`, `vdot.ts`, `equivalent-time.ts`, `paces.ts`,
`package.json`, `tsconfig.json`, `pnpm-lock.yaml` and every root config are untouched
(QA-confirmed). The developer again **stopped and reported** the red QA-owned point-in-time pins
instead of editing `tests/**` (Known Gaps 1-2) — the `D-01-F06-1` class did not recur.

| AC | Verdict | Evidence excerpt (QA-run) |
|---|---|---|
| AC-F04-1 | PASS | Appendix A owner scenario (`{ 21 097.5, 8542, '2026-08-23', allOut: true }` at `now = '2026-12-17'`) → `confidence === 'stale'`, `vdot === vdotFromResult(21097.5, 8542)` **and** within **±0.05** of 29.72, `result` the same object by identity (`toBe`), exactly the three contracted keys, no throw |
| AC-F04-2 | PASS | inclusive 56-day window: `'2026-10-22'` measured, `'2026-10-21'` (57 days) excluded — both as candidate-shadow and as fallback; composite fixture with anti-vacuity checks (the excluded non-all-out VDOT really is the highest) selects the older in-window all-out result; `now` and `now + 1` edges, leap-day (`2024-03-01`: `2024-01-05` in / `2024-01-04` out) and year-boundary (`2027-01-10`: `2026-11-15` in / `2026-11-14` out) edges; 50 candidates; **10 000/10 000** seeded property cases agree with the independent oracle (index, confidence, unrounded VDOT) |
| AC-F04-3 | PASS | stale fallback: the newest result of **any** kind (a slower non-all-out one 77 days past the window) wins with `'stale'`; equal-date tie → higher VDOT; equal date **and** VDOT → earlier index; `[]` → `null`; all-older-than-window fixture returns the most recent `'stale'` |
| AC-F04-4 | PASS | future 5 km/1200 s (faster) beside a valid 2022 half → the valid candidate wins `'measured'`; a result dated `now + 1` and a future-only list → `null` (never a future `'stale'`); future-dated **corrupt** numbers are never read (no throw) while past-dated corrupt ones propagate `RangeError`; oracle ignores future entries |
| AC-F04-5 | PASS | 63 QA date tests: all seven AC vectors plus 15 further invalid strings throw `RangeError` (never `TypeError`) **naming the value**, for `now` **and** for `result.date`; empty list still validates `now`; exhaustive last-day / last+1 sweep for leap 2024 and common 2026 (48 checks); century rule (`1900-02-29`, `2100-02-29` rejected, `2000-02-29` accepted); `'2026-02-30'` rejected **while** the real `'2026-03-02'` is accepted (no rollover); `9999-12-31` accepted, `0000-12-31` rejected |
| AC-F04-6 | PASS | `smoothVdot(30, 33, false)` = **30.9** (`toBeCloseTo(…, 12)` **and** `Object.is` against the `FITNESS_CONFIG` weight expression); `smoothVdot(30, 33, true) === 33` exactly, `(29.72, 33.456789, true) === 33.456789`; `0` / `-0` / negative / `NaN` / `±Infinity` rejected on **either** side with `isRace` false **and** true, message naming `oldVdot` / `measuredVdot` and the value; arity 3; source scan proves config reads and no `0.7` / `0.3` literal in `baseline.ts` |
| AC-F04-7 | PASS | deep-frozen input unchanged (snapshot equal, frozen mutation throws `TypeError`), fresh output object with exactly `confidence, result, vdot`, chosen result by reference, two runs `Object.is`-identical on the VDOT; **8**-combination `NODE_ENV` × `TZ` (`UTC`, `America/Adak`) child-process byte-identity with the child echoing its own zone; purity scan over all **12** `src` files: no clock (`Date.now`, argless `new Date()`, `Date.parse`), no randomness, I/O, storage, `console`, `process`, `node:`, `zod`, `@coach`, `eval`, `Function`, `any` or `while`; no threshold literal (`0.7`, `0.3`, `8`, `56`) in `baseline.ts` code |
| AC-F04-8 | PASS | barrel runtime surface exactly `['FITNESS_CONFIG','equivalentTime','selectBaselineVdot','smoothVdot','trainingPaces','vdotFromResult']` by identity, the three types erased, no `PACKAGE_NAME`; `tsc --strict` probe importing both values + all three types compiles and the negative probe fails; `packages/fitness/src` = exactly **12** flat files (PM-confirmed by directory listing); `package.json` dependency-free, lockfile importer `{}`; root gates below |

Root `pnpm` test arithmetic (measured): F03 **53 files / 1275 tests** → **54 files / 1344 tests**
(+1 file / +69 tests = the new `baseline.test.ts`; no earlier test removed). Phase 3 QA Vitest
**28 files / 494 tests** ×3 isolated (was 22 / 365; +6 files / +129 tests) with `node --test`
**131/131** ×3 (**34** of them F04) and **zero `not ok`** lines in every run.

## 2. QA-owned pin adaptations — CONFIRMED in writing (DR-10 / DR-42 D / DR-43 C)

Seven files, every one of them named in the card's QA-owned line and its §"Test-Only Requirements".
All additive, all still exact `deepStrictEqual`/`toEqual` sets, nothing deleted, skipped, focused,
turned into a `>=` check or loosened. QA measured **red-before** in a scratch mirror (the pre-adaptation
`tests/f01` placeholder pin failed, the three package-contract pins failed at 10 vs 12, the three
barrel arrays failed), so the flips are two-sided. PM confirms the arithmetic in writing:

| File | Change (verified) | Authorization | Measured |
|---|---|---|---|
| `tests/f01/workspace-contract.test.mjs` | exact `packages/fitness/src` set **10 → 12** (`baseline.ts`, `baseline.test.ts` listed; the `files.length >= 6` scan guard and the flat-set `deepStrictEqual` kept) | F04 card §Test-Only Requirements; DR-39 | `tests/f01` **77/77** ×3, **0 `not ok`** (same count — the red pins flip green, no test added) |
| `tests/phase-03/f01-package-skeleton-and-vdot/f01-package-contract.test.mjs` | `F01_SRC_FILES` exact set **10 → 12** (red before → green) | F04 card QA-owned line + DR-42 D | 3 package-contract suites **52/52** |
| `tests/phase-03/f02-equivalent-time/f02-package-contract.test.mjs` | `F02_SRC_FILES` **10 → 12** **and** `length === 12` | F04 card QA-owned line + DR-42 D | as above |
| `tests/phase-03/f03-training-paces/f03-package-contract.test.mjs` | `F03_SRC_FILES` **10 → 12** **and** `length === 12` | F04 card QA-owned line + DR-42 D | as above |
| `tests/phase-03/f01-…/f01-barrel.acceptance.test.ts` | exact runtime-surface `toEqual` **4 → 6** names (`selectBaselineVdot`, `smoothVdot`) | F04 card QA-owned line + DR-42 D | 3 barrel suites **19/19** |
| `tests/phase-03/f02-…/f02-barrel.acceptance.test.ts` | exact runtime-surface `toEqual` **4 → 6** names | F04 card QA-owned line + DR-42 D | as above |
| `tests/phase-03/f03-…/f03-barrel.acceptance.test.ts` | exact runtime-surface `toEqual` **4 → 6** names | F04 card QA-owned line + DR-42 D | as above |

**No barrel-line regex edit was needed** — DR-43 C's forward note held: all four QA-owned barrel-line
regexes were already type-aware, so the card's `export type { BaselineConfidence, BaselineVdot,
RunResultLike } from './baseline';` line passes the existing assertions unchanged (QA: barrel-shape
assertions green, only the exact arrays were red). `packages/fitness/src/index.test.ts` is
developer-owned and was updated by the developer with exactly the two runtime names, pre-authorized
by DR-41 A; the erased type names do not appear in that array (PM read `:27-37`).

**PM card correction (no behaviour change):** the F04 card's QA-owned line said "…gains the two
runtime names `selectBaselineVdot` and `smoothVdot` (**five** names at F04)" — an arithmetic slip in
the card (4 + 2 = **six**); the card now says **six**, which is what the three barrel arrays and
`index.test.ts` carry. Nothing was weakened and QA's delivered six-name set is the one the
"runtime surface 4 → 6" line in `plan.md`/`state.md` always predicted. Same slip fixed in the F05
card (§6).

## 3. Dev-report assumptions and known gaps ruled

- **Assumption 1 — day arithmetic is pure integer civil-calendar math, not `Date.UTC`.** The card's
  §Risks note suggested `Date.UTC(y, m - 1, d)`. **Ruled: the §Risks line is mechanism guidance, not
  a requirement, and the developer's choice is confirmed** — `Date.UTC` remaps years `0…99` to
  `1900…1999`, which would contradict REQ-F04-3's year range `1…9999`; the delivered day-number
  arithmetic (`daysBeforeYear` + month-offset table + leap-day correction, no `Date` token in the
  module at all) satisfies every AC identically, with no rollover, no timezone and no locale
  dependence. The AC's semantics (inclusive window, no rollover) are what is pinned, and QA's scan
  deliberately does not require `Date.UTC`. **Forward note:** no later QA scan may require a
  `Date.UTC` literal in `packages/fitness`; `B-03-06`-style `Date.parse` bans stand.
- **Assumption 2 — every result dated on or before `now` is measured once through
  `vdotFromResult`.** The fallback's equal-date tie-break needs the VDOT of non-all-out results, so a
  corrupt `distance_m`/`time_s` inside such a result surfaces as `RangeError` instead of being
  silently skipped. **Confirmed:** fail-closed, consistent with the `D-01-F08-1` lesson, and a result
  dated **after** `now` still has its date validated but its numbers never read (AC-F04-4).
- **Assumption 3 — `now` is validated before the empty-input short-circuit.** `selectBaselineVdot([], 'bad')`
  throws rather than returning `null`. **Confirmed:** REQ-F04-3 binds the date grammar for `now`
  unconditionally; pinned by a QA test.
- **Assumption 4 — every date `RangeError` message contains both `YYYY-MM-DD` and the offending
  string.** Confirmed (a superset — QA asserted the naming requirement, not a fixed wording).
- **Assumption 5 — `isRace === true` is the replacement condition, literally**, with both smoothing
  inputs validated before the branch. Confirmed (REQ-F04-4 wording; a non-finite measurement still
  throws).
- **Assumption 6 — window start = integer day-number subtraction of `baselineWindowWeeks * 7`**, week
  count only from `FITNESS_CONFIG`. Confirmed.
- **Assumption 7 — no threshold literal in the module** (`0.7`, `0.3`, `8`, `56` only inside the
  docstring quoting §3.2; comments stripped per DR-40 (b)). Confirmed by the QA scan.
- **Assumption 8 — a non-boolean `isRace` is not a supported input.** Confirmed (typed boundary, as
  in F01-F03; see `B-03-06` below).
- **Known Gap 3 — a doc comment containing `": any"` tripped the `explicit any` pattern in three
  purity scans; the comment was reworded** and all three scans pass unchanged (`# pass 94 / # fail 3`
  before the pin extensions, the three reds being only the `src`-set pins). Informational; the hazard
  lives in comments, not code — accepted, no scan change.
- **Known Gaps 1-2 — the seven red QA-owned pins were reported, not patched.** Correct behaviour
  (DR-10 rule 1 / DR-14 item 5); see §2.
- **Known Gap 4 — F04 uncommitted** → §7 (`B-03-08`). **Known Gap 5** (the three types are erased at
  runtime; QA owns the barrel/type probes) — QA covered it with a `tsc --strict` positive probe plus
  a negative control. **Known Gap 6** (out-of-scope: week-1 time trial scheduling, `'stale'`
  consumption, qualifying-effort detection, `predictedTimes`/Riegel, storage/UI, README) — confirmed
  out of scope (Phase 4 / 8 / 6 cards; README drift stays `B-03-01`).

## 4. Notes ruled

- **N1 — typed-boundary Symbol casts (`B-03-06` class).** `smoothVdot(Symbol('x'), 33, false)` and
  `selectBaselineVdot([], Symbol('x'))` throw `TypeError: Cannot convert a Symbol value to a string`
  from the guard's message interpolation / regex coercion instead of `RangeError`. **Ruled (same
  reasoning as DR-43 B): not a defect and not a rework** — both parameters are typed (`number`,
  `string`), `packages/fitness` has no untyped entry point (DR-37; Phase 4 `parseTemplate` is the
  validation boundary), the call still **fails closed**, and no F04 acceptance criterion covers it
  (AC-F04-5/6 enumerate invalid values and non-finite / `<= 0` numbers, all of which throw
  `RangeError`). **Backlog `B-03-06` EXTENDED** to name the two F04 guard sites (`assertPositiveFinite`
  in `baseline.ts` and the date parser) so the eventual class-wide decision covers every site —
  `paces.ts`, `vdot.ts`, `equivalent-time.ts`, `baseline.ts` — in one card, with the QA source scan
  (`String(`/`toString`/`JSON.stringify` banned, templates only inside `throw new RangeError(...)`)
  intact. Closing it as "typed-signature boundary sufficient, no code change" remains acceptable.
- **N2 — a future-dated result's `date` is validated before its numbers are ignored.** An impossible
  future date therefore throws `RangeError`, while corrupt `distance_m`/`time_s` on that result are
  never read. **Confirmed as the contract:** the literal reading of REQ-F04-2 item 6 ("ignored
  entirely") together with REQ-F04-3 ("`now` and every `date` must be valid") — the date is needed
  for the comparison, and failing closed on a malformed date is the deterministic choice. Pinned by
  two QA tests; no card change, no backlog item.
- **N3 — F04 is uncommitted working-tree evidence.** Accepted; the orchestrator owns the commit and
  QA the fresh-clone re-check → **`B-03-08`** (§7).
- **Red-first note (QA, mutation table prefix).** The implementation already existed in the working
  tree when QA started, so the six new F04 acceptance files could not be observed failing against
  missing behaviour; bite is instead proven by the **20/20 mutants killed** (selection, tie-breaks,
  window edges, fallback scope, confidence, race replacement, weight swap, leap century rule, day
  bound, message content, threshold literal, config-weight swap, `Date.now()`, dropped re-export,
  copy-instead-of-reference) **plus** the red-before measurement of the seven adapted pins. Accepted
  as sufficient bite evidence; no test weakened.

## 5. Standing gate checks re-confirmed

- `pnpm install --frozen-lockfile` 0, lockfile untouched (no dependency — DR-37). ✔
- `pnpm lint` 0; `pnpm format:check` 0. ✔
- `pnpm typecheck` → **8** `Done` (`grep -c 'typecheck: Done'` = 8, B-01-01). ✔
- `pnpm test` from the repo root with `NODE_ENV` unset / `development` / `test` / `production` →
  **54 files / 1344 tests** in all four (B-01-15, DR-12 B rule 5); `TZ=America/Adak` also
  **54 / 1344**; `packages/fitness` **6 files / 205 tests** (derived 136 + 69). ✔
- Every `node --test` claim reports **zero `not ok`** lines (DR-33 C): F04 **34/34** ×3, F01-F03+F04
  **131/131** ×3, `tests/f01` **77/77** ×3, `tests/f02` 38/38, `tests/f03…f07` **436/436** run
  **sequentially** (`--test-concurrency=1`, DR-42 C note N4 → `B-03-05`; total **513/513**). ✔
- The Phase 3 Vitest runner runs **isolated** (DR-35 C): **28 files / 494 tests** ×3 identical, and
  the F04 suite alone **6 files / 129 tests** under `TZ=UTC` and `TZ=America/Adak`; no retry used to
  obtain green. ✔
- `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip
  108.18 kB, precache 7 entries / 347.71 KiB). ✔
- No UI / network / storage / secret surface: the 375 px, offline and privacy manual checks remain
  not applicable (DR-39). Privacy invariants proven by the purity scan over all 12
  `packages/fitness/src` files with synthetic Appendix A/C values only; the module returns
  `{ vdot, confidence, result }` and never logs or serialises a date. ✔
- `tests/phase-02` guards: **not re-measured in the F04 QA round** and **not invalidated** — F04
  touches only `packages/fitness/src` (no `packages/shared`, `packages/storage`, `README.md`,
  manifest or lockfile change), so the two `packages/shared/src`-wide scans, the `tests/f04`
  lockfile-importer guard and the README/root-script guards are unaffected (PM re-check, DR-39). They
  are re-measured at the Phase 03 regression. Recorded as a scope statement, not a claim. ✔
- Mutation controls **20/20 killed**, in a throwaway scratch mirror — repository never mutated. ✔

## 6. Guard watch — next extension (F05)

F05 adds `feasibility.ts` + `feasibility.test.ts` and **one** runtime barrel name (`feasibility`) plus
three erased types (`FeasibilityLabel`, `BGoalRow`, `Feasibility`), so the pins move additively
(QA-owned except one):

- `tests/f01/workspace-contract.test.mjs`: exact `packages/fitness/src` set **12 → 14**;
- `tests/phase-03/f0{1,2,3,4}-*/f0N-package-contract.test.mjs`: each `F0N_SRC_FILES` exact set
  **12 → 14** (incl. its `length` assertion) — **now four suites**, the F04 suite's
  `f04-package-contract.test.mjs` (`F04_SRC_FILES`, `:146 length === 12`) joins the set it must
  extend;
- `tests/phase-03/f0{1,2,3,4}-*/f0N-barrel.acceptance.test.ts`: each exact runtime-surface array
  gains `feasibility` (**seven** names) — the F04 suite's `f04-barrel.acceptance.test.ts:25` joins
  the set it must extend;
- **developer-owned** (already in F05's Allowed Files, DR-41 A forward rule):
  `packages/fitness/src/index.test.ts` — the exact array gains exactly `'feasibility'`.

All of the above are named in the F05 card's QA-owned line (DR-42 D standing form); the card's
"**six** names at F05" is corrected to **seven** (6 + 1) in the same PM edit as the F04 card slip
(§2). The barrel-line regex needs **no** further edit. The F04 suite's purity scan
(`f04-source-scan.test.mjs`) is safe against F05 by construction: its scan guard is
`ALL_SRC_FILES.length >= 12` and its threshold-literal scan is scoped to `TARGET = 'baseline.ts'`,
so it grows with the package and does not block `feasibility.ts`; a new purity/purity-token hit in
`feasibility.ts` would be a real defect, not an adaptation. Not invalidated: the two Phase 02
package-wide scans (`packages/shared/src` only), `tests/f04/dependency-contract.test.mjs`
(`packages/fitness` importer stays `{}`), `tests/f01/clean-clone.test.mjs`,
`tests/f01/scope-boundary.test.mjs` (no `negative|scratch|tmp|probe` file names), `tests/f07/**`,
`tests/phase-02/f11-readme-phase2-refresh/**` (README untouched — `B-03-01`).

## 7. Fresh-clone status — NOT clean (`B-03-08`)

- QA Environment: **clean clone: no** — branch `phase-03-fitness-model`, working tree at HEAD
  `ee437ba` (the **F03 commit**), F04 source and tests uncommitted. Every F04 number above is
  working-tree evidence; same class as `B-03-02` / `B-03-04` / `B-03-07`.
- **`B-03-08` (opened, must close before the Phase 03 gate — commit AUTHORIZED)** — orchestrator
  commit `phase-03: baseline VDOT selection and smoothing [F04]`, **explicit paths only**, never
  `git add -A` (`apps/web/.vite/`, `.openidea/` and the pre-existing
  `.commandcode/taste/taste.md` modification stay out): `packages/fitness/src/baseline.ts`,
  `packages/fitness/src/baseline.test.ts`, `packages/fitness/src/index.ts`,
  `packages/fitness/src/index.test.ts`, `tests/f01/workspace-contract.test.mjs`,
  `tests/phase-03/f01-package-skeleton-and-vdot/f01-package-contract.test.mjs`,
  `tests/phase-03/f01-package-skeleton-and-vdot/f01-barrel.acceptance.test.ts`,
  `tests/phase-03/f02-equivalent-time/f02-package-contract.test.mjs`,
  `tests/phase-03/f02-equivalent-time/f02-barrel.acceptance.test.ts`,
  `tests/phase-03/f03-training-paces/**` (the two adapted pins),
  `tests/phase-03/f04-baseline-vdot/**`, the F04 reports (card, dev report, test report, gate) and
  the PM doc updates. `packages/fitness/package.json`, `packages/fitness/tsconfig.json` and
  `pnpm-lock.yaml` are **unchanged and must stay out**.
- **Recommended: ONE clone after the F04 commit closes all four outstanding items** —
  `B-03-02` (F01, commit `59dbb3a`), `B-03-04` (F02), `B-03-07` (F03, commit landed at `ee437ba`) and
  `B-03-08` (F04). Expected from a fresh `git clone` at that HEAD: clone
  `git status --porcelain` empty before and after; `pnpm install --frozen-lockfile` 0; `pnpm lint` 0;
  `pnpm format:check` 0; `pnpm typecheck` **8** `Done`; `pnpm test` **54 files / 1344 tests** with
  `NODE_ENV` unset / `development` / `test` / `production` (`packages/fitness` **6 files / 205
  tests**); `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │
  gzip 108.18 kB, precache 7 entries / 347.71 KiB); `pnpm test:e2e` 0 with the Phase 9 notice;
  `tests/f01` **77/77** (exact flat **12**-file `src` set, type-aware barrel regex), `tests/f02`
  38/38, `tests/f03…f07` **436/436** with `--test-concurrency=1` (total **513/513**);
  `tests/phase-02` **264/264 with zero `not ok`**; Phase 3 QA Vitest **28 files / 494 tests**
  (isolated, ×3); Phase 3 QA `node --test` **131/131** ×3 (F04 **34/34**) with **zero `not ok`**.

## 8. Backlog / records

- **`B-03-06`** — EXTENDED (F04 gate): the `Symbol`/`TypeError` class now also covers
  `baseline.ts`'s `assertPositiveFinite` and its date parser; owner and recommended form unchanged
  (§4 N1). Non-blocking, no Phase 3 code action required.
- **`B-03-08`** — NEW (F04 uncommitted; commit AUTHORIZED + fresh-clone re-check; one clone
  recommended to close `B-03-02`, `B-03-04`, `B-03-07`, `B-03-08`) — §7. Must close before the
  Phase 03 gate.
- **`B-03-07`** — updated: the F03 commit **landed at `ee437ba`** (F04 dev/test report Environment
  lines); only its fresh-clone re-check remains, discharged by the clone in `B-03-08`.
- Unchanged: **`B-03-01`** (README drift → Phase 4 card), **`B-03-02`** (F01 commit landed at
  `59dbb3a`, re-check outstanding), **`B-03-03`** (48 h bracket reachability → Phase 9 / F05),
  **`B-03-04`** (F02 commit + re-check, AUTHORIZED), **`B-03-05`** (build-bearing suites run
  sequentially), **`B-02-22`** (phase-02 runner isolated). Non-blocking observations carried:
  `B-02-05`, `B-02-08`, `B-02-10`, `B-02-12`, `B-02-18`, `B-01-03`, `B-01-05`, `B-01-09`, `B-01-10`,
  `B-01-13`, `B-01-15`.
- Records: **DR-44** (this gate — ACCEPT at rework loop 0, the seven confirmed QA-owned pin
  adaptations, the card arithmetic corrections, the assumption/gap rulings, notes N1-N3 ruled,
  `B-03-06` extended, `B-03-08` authorized).
- Repo hygiene: `apps/web/.vite/` (DR-22) and `.openidea/` are not Phase 3 work and appear in no
  card, commit or evidence.

## 9. Next feature — F05 (`feasibility` + B-goal table)

Card `docs/reports/phase-03/features/F05-feasibility.md` (QA-owned line corrected to "seven names at
F05", §6; no scope change): `packages/fitness/src/feasibility.ts` + `src/feasibility.test.ts`, four
barrel lines (one value + three types), the one additive name in the dev-owned `index.test.ts` pin,
QA-owned `tests/phase-03/f05-feasibility/**` plus the additive pin extensions of §6 (src 12 → 14 in
`tests/f01/workspace-contract.test.mjs` and in all four `f0N-package-contract.test.mjs` suites;
runtime surface 6 → 7 in all four barrel suites). Headline evidence expected: the owner scenario
`feasibility(vdotFromResult(21097.5, 8542), 42195, 14400, 30)` → `label: 'ambitious'`, `goalVdot`
37.90 ±0.05, `neededGain` 8.18 ±0.1, `neededRate` 0.2727 ±0.002; the five-row B-goal marathon column
within ±1 s of 16 223 / 15 647 / 15 113 / 14 615 / 14 149; the four label boundaries (0.15 and 0.30
pinned on both sides); config override; `weeksAvailable` `0`/`-1`/`1.5`/`NaN` → `RangeError`;
`packages/fitness/src` exactly **14** files; root `pnpm test` measured (never predicted — DR-39).
Rework loop 0; no escalation open.
