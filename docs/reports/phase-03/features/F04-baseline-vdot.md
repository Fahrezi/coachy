# F04 — `selectBaselineVdot` (8-week all-out rule, `stale` fallback) and `smoothVdot`

## Goal
Decide **which** race result describes the athlete today, and how a later measurement moves that
number (§3.2): take the highest VDOT among the **all-out** results from the **last 8 weeks**; if
there is none, fall back to the most recent result and mark `confidence: 'stale'` so the planner
schedules a 5K time trial in week 1 (Appendix A / Phase 4). Later updates smooth with
`new = 0.7 * old + 0.3 * measured`, except after a race or a time trial, which **replaces** the
value. Both functions are clock-free: `now` is passed in as a local calendar date.

## Spec References
- `COACH_APP_BUILD_PLAN_V2.md` §3.2: "**Which result to use:** take the highest VDOT among
  results from the last 8 weeks that were all-out efforts. If none, use the most recent result but
  mark `confidence: 'stale'` and ask the user to do a 5K time trial in week 1 of the plan. Smooth
  later updates (Section 4 of the planner): `new = 0.7 * old + 0.3 * measured`, except after a
  race or time trial, which replaces the value."
- `COACH_APP_BUILD_PLAN_V2.md` Phase 2 prompt: "`selectBaselineVdot(results, now)` (rule: highest
  VDOT among all-out results in the last 8 weeks, else most recent with confidence 'stale'),
  `smoothVdot(old, measured, isRace)`" and "Make the thresholds (0.15, 0.30, the 8-week window)
  named constants in one config object" and the edge cases "empty results … a result newer than
  the goal".
- `COACH_APP_BUILD_PLAN_V2.md` §3.1 (the `results` input: distance, finish time, date, "was it an
  all-out effort?"), Appendix A (the owner's single half marathon, 2026-08-23, all-out, expected
  `VDOT 29.7` with confidence **`stale`** and a 5K time trial in week 1), §4.3 (re-baseline when a
  new race, time trial or qualifying hard effort is logged).
- `docs/reports/decisions.md` **DR-38** item 3 (a local calendar date, inclusive 56-day window),
  item 5 (fallback scope, `null` on empty, future-dated results ignored, tie-breaks), **DR-37**
  (structural input types, purity, unrounded output), **DR-39** (test layout), and the F08/F10
  precedent that a date must be validated **component by component** (no `Date.parse` rollover).

## Requirements
- REQ-F04-1: `packages/fitness/src/baseline.ts` exports the structural input
  `RunResultLike = { distance_m: number; time_s: number; date: string; allOut: boolean }` (the
  real `RunResult` from `packages/shared` satisfies it without a cast), `BaselineConfidence =
  'measured' | 'stale'`, `BaselineVdot = { vdot: number; confidence: BaselineConfidence;
  result: RunResultLike }`.
- REQ-F04-2: `selectBaselineVdot(results: readonly RunResultLike[], now: string): BaselineVdot |
  null`:
  1. a **candidate** is a result with `allOut === true` whose `date` lies in the window
     `now - baselineWindowWeeks * 7` days `<= date <= now` (**inclusive** both ends; 8 weeks =
     56 days, from `FITNESS_CONFIG`);
  2. the winner is the candidate with the **highest** `vdotFromResult(distance_m, time_s)`;
  3. an exact VDOT tie prefers the **later** `date`; a remaining tie prefers the **earlier**
     array index;
  4. if there is no candidate, the fallback is the **most recent** result of any kind (later
     `date` wins; an equal date prefers the higher VDOT, then the earlier index) with
     `confidence: 'stale'`;
  5. with an empty input the function returns `null` (there is no fitness estimate to report);
  6. a result whose `date` is **after `now`** is ignored entirely (never a candidate, never the
     fallback);
  7. `vdot` is returned **unrounded**; `result` is the chosen object, not a copy with changed
     values (its values are verbatim; the input array and its objects are not mutated).
- REQ-F04-3: `now` and every `date` must be a valid `YYYY-MM-DD` calendar date validated
  component by component (year 1-9999, month 1-12, day within the month including the Gregorian
  leap rule, exactly two-digit month/day with no time part); an invalid value throws `RangeError`
  whose message names the offending string. No `Date.parse` rollover
  (`'2026-02-30'` must not become March 2), no clock read, no timezone dependence.
- REQ-F04-4: `smoothVdot(oldVdot: number, measuredVdot: number, isRace: boolean): number`:
  `isRace === true` returns `measuredVdot` **exactly** (a race or time trial replaces the value);
  otherwise `smoothingOldWeight * oldVdot + smoothingMeasuredWeight * measuredVdot` (0.7/0.3 from
  `FITNESS_CONFIG`) — unrounded. `RangeError` for non-finite or `<= 0` inputs on either side.
- REQ-F04-5: purity/determinism as F01: no `Date.now`, no argument-less `new Date()`, no
  randomness, no I/O, no `any`; imports only `./vdot` and `./config` (relative); no threshold
  literal in the module.
- REQ-F04-6: `src/index.ts` re-exports `selectBaselineVdot`, `smoothVdot` and the three types.
- REQ-F04-7: a colocated `src/baseline.test.ts` covers the vectors and boundaries below.

## Scope In
- `packages/fitness/src/baseline.ts`, `src/baseline.test.ts`, the barrel lines (+ the three
  exported types).
- QA-owned: `tests/phase-03/f04-baseline-vdot/**` and the exact `src` file-set extension
  **10 → 12** in `tests/f01/workspace-contract.test.mjs`.

## Scope Out
- Writing the estimate to a record, a `VDOT` schema, a trend series, or a chart → not in this
  phase (the field-level contract for stored data is Phase 2's, unchanged).
- Scheduling the week-1 5K time trial and consuming `confidence: 'stale'` → **Phase 4**
  (`generatePlan`), where the warning text also lives.
- "Qualifying hard effort" detection (which logged activity counts as a measurement) → **Phase 8**
  (rule engine) / **Phase 6** (import). This card takes a `measuredVdot` number and an `isRace`
  flag; it does not decide what qualifies.
- Instant-based windows, UTC timestamps, DST arithmetic: `date` is a local calendar date by
  contract (the stored `Activity`/`RunResult` shapes already carry a local date).

## Interface Contract
```ts
// packages/fitness/src/baseline.ts
export interface RunResultLike {
  distance_m: number;
  time_s: number;
  date: string;   // local calendar date 'YYYY-MM-DD' (localDateSchema grammar)
  allOut: boolean;
}
export type BaselineConfidence = 'measured' | 'stale';
export interface BaselineVdot {
  vdot: number;                  // unrounded
  confidence: BaselineConfidence;
  result: RunResultLike;         // the chosen result, values verbatim
}
export function selectBaselineVdot(
  results: readonly RunResultLike[],
  now: string,                   // local calendar date 'YYYY-MM-DD'
): BaselineVdot | null;
export function smoothVdot(oldVdot: number, measuredVdot: number, isRace: boolean): number;

// packages/fitness/src/index.ts  (added)
export { selectBaselineVdot, smoothVdot } from './baseline';
export type { BaselineConfidence, BaselineVdot, RunResultLike } from './baseline';
```

## Allowed Files
- `packages/fitness/src/baseline.ts`
- `packages/fitness/src/baseline.test.ts`
- `packages/fitness/src/index.ts` (the four added re-export lines)
- `packages/fitness/src/index.test.ts` (**additive only** — pre-authorized by **DR-41 A**'s forward
  rule: the exact runtime-surface array gains the two runtime names `selectBaselineVdot` and
  `smoothVdot`; the `RunResultLike`/`BaselineConfidence`/`BaselineVdot` types are erased. The array
  stays an exact `toEqual` set; no other line of the file changes, nothing deleted/skipped/loosened)
- `docs/reports/phase-03/features/F04-baseline-vdot-dev-report.md`

QA-owned only: `tests/f01/workspace-contract.test.mjs` (file set 10 → **12**),
`tests/phase-03/f04-baseline-vdot/**`, `docs/reports/phase-03/features/F04-*-test-report.md`, **plus
the earlier point-in-time exact pins this feature invalidates** (amended at the F02 gate, **DR-42 D**
— the `D-01-F06-1` class, same rule as DR-40 (c) N4; additive extension only, every pin stays an exact
`deepStrictEqual`/`toEqual` set, nothing deleted/skipped/loosened): the exact flat `packages/fitness/src`
set **10 → 12** in `tests/phase-03/f01-package-skeleton-and-vdot/f01-package-contract.test.mjs` and in
every earlier `tests/phase-03/fNN-*/fNN-package-contract.test.mjs` (each suite's own `F0N_SRC_FILES`
array, plus its `length` assertion), and the exact runtime-surface array in
`tests/phase-03/f01-…/f01-barrel.acceptance.test.ts` and each earlier `tests/phase-03/fNN-…/` barrel
suite gains the two runtime names `selectBaselineVdot` and `smoothVdot` (**six** names at F04 —
card arithmetic corrected at the F04 gate; the delivered set and `index.test.ts` are six).
`packages/fitness/src/index.test.ts` is developer-owned (already in Allowed Files above via DR-41 A's
forward rule); the erased types do not appear in that array.

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F04-1 | Appendix A owner scenario: `results = [{ distance_m: 21097.5, time_s: 8542, date: '2026-08-23', allOut: true }]`, `now = '2026-12-17'` → `confidence === 'stale'`, `vdot` within **±0.05** of 29.72, `result` is that same result (values verbatim), no throw | QA owner-scenario test + colocated test |
| AC-F04-2 | Measured window: with `now = '2026-12-17'`, a result dated `'2026-10-22'` (exactly 56 days) is a candidate (`confidence: 'measured'`), `'2026-10-21'` (57 days) is not; among in-window all-out results the **highest VDOT** wins even when a faster-but-non-all-out or a later-but-slower result exists; an in-window non-all-out result is never a candidate while an all-out in-window result exists | QA window + selection tests |
| AC-F04-3 | Fallback: with no in-window all-out result, the **most recent** result of any kind is chosen and marked `'stale'` (fixture where the newest result is a slower non-all-out one); an equal-date tie prefers the higher VDOT, then the earlier index; an empty array returns `null` | QA fallback + tie-break tests |
| AC-F04-4 | Future/excluded data: a result dated after `now` is ignored — with an older valid all-out candidate that candidate wins (`'measured'`), and with only a future-dated result the answer is `null` (never `'stale'` from the future result) | QA future-date test |
| AC-F04-5 | Date validation: `'2026-02-30'`, `'2026-13-01'`, `'2026-00-10'`, `'2026-8-23'`, `'2026-08-23T00:00:00Z'`, `''`, `'not-a-date'` throw `RangeError` naming the value, for `now` and for `result.date`; `'2024-02-29'` (leap) and `'2026-02-28'` are accepted; `'2026-02-30'` is **not** rolled over to March 2 | QA date-grammar tests |
| AC-F04-6 | Smoothing: `smoothVdot(30, 33, false) === 30.9` (0.7/0.3 of the configured weights, exact within 1e-12), `smoothVdot(30, 33, true) === 33` exactly (race replaces), `smoothVdot(30, 30, false) === 30`; non-finite / `<= 0` inputs throw `RangeError`; the weights come from `FITNESS_CONFIG`, not from literals in the module | QA smoothing tests + source scan |
| AC-F04-7 | Purity/immutability/determinism: the input array and every input result are unchanged (deep-freeze the fixture — a mutation throws), the output does not alias the input array, two runs give identical results, and the suite is unchanged under four `NODE_ENV` values and `TZ=UTC` / `TZ=America/Adak`; source scan shows no clock/randomness/I-O, no `Date.parse` and no threshold literal | QA immutability + source scan + environment matrix |
| AC-F04-8 | Barrel and package contract: the two functions and three types are reachable from `src/index.ts`; `packages/fitness/src` contains exactly **12** files; `package.json` still declares no dependencies; root gates green with measured counts (`pnpm lint` 0, `pnpm typecheck` **8** `Done`, `pnpm test` ×4 `NODE_ENV`, `pnpm format:check` 0, `pnpm build` = pinned baseline) | QA guard + command table |

## Required Test Coverage
- happy path: the owner scenario (one old all-out result → `stale`), a two-result window where the
  older one is faster (highest VDOT wins, not the most recent).
- boundaries: exactly 56 / 57 days; a result dated exactly `now`; a result dated exactly `now + 1`
  (ignored); one result, fifty results; a tie on VDOT with different dates and with the same date;
  window edges around a leap day.
- invalid input: the date grammar cases above; non-finite `distance_m`/`time_s` inside a result
  (propagated `RangeError` from `vdotFromResult`); non-finite `old`/`measured` in `smoothVdot`.
- failure modes: no `undefined` access, no `NaN`, no partially-filled `BaselineVdot`; an empty
  input never throws.
- security/XSS: the only strings are fixed-format dates; nothing is rendered, parsed or executed.
- privacy invariants: no network, no storage, no `console.`, no clock — the result dates of real
  training data cannot leave the module.
- offline / 375 px: not applicable.

## Test-Only Requirements (QA-owned, PM-confirmed in DR-39)
`tests/f01/workspace-contract.test.mjs`: the `packages/fitness` exact `src` file set gains
`baseline.ts` and `baseline.test.ts` — **10 → 12** files (exact set). **No** other guard is
invalidated: the two Phase 02 package-wide scans walk `packages/shared/src`, and
`tests/f04/dependency-contract.test.mjs` requires the `packages/fitness` lockfile importer to stay
`{}` (guaranteed by REQ-F04-5 and the unchanged `package.json`). QA reports the measured
`tests/f01` count and PM confirms the arithmetic at the gate.

## Risks / Notes
- **Date handling is the classic failure point** (`D-01-F08-1`, `B-02-18`). Validate the calendar
  components as written, then use `Date.UTC(y, m - 1, d)` arithmetic for the day difference; never
  `new Date('2026-02-30')` and never `Date.parse`.
- The 8-week window is **inclusive** on both ends (DR-38 item 3). A test that uses "56 days minus
  one" instead of "exactly 56 days" would hide an off-by-one — the card fixes the dates.
- The `stale` fallback uses **any** result, not only all-out ones (DR-38 item 5): the spec says
  "the most recent result". Do not silently filter to all-out results.
- A future-dated result is data corruption, not a measurement; ignoring it is the deterministic
  choice and is asserted (AC-F04-4) so a later card cannot change it by accident.
- `smoothVdot` is deliberately tiny and takes `isRace` as a plain flag; deciding *what counts as a
  race* is Phase 4/6/8 work, not this card's.
