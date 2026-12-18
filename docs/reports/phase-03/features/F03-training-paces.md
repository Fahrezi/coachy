# F03 — `trainingPaces(vdot)`: the six derived paces in seconds per kilometre

## Goal
Turn a VDOT into the six pace targets the whole app plans and reviews against (§3.2): the easy
range (a **range**, 59-74 % of VDOT, which replaces the old "Zone 2 limit"), marathon pace (the
marathon equivalent time over 42.195 km, so it needs F02), threshold (88 %), interval (98 %) and
repetition (105 %). Every value is an integer seconds-per-kilometre number; formatting into
`7:23` strings stays in the UI (`formatPace` already exists in `packages/shared`).

## Spec References
- `COACH_APP_BUILD_PLAN_V2.md` §3.2: "**Training paces:** velocity where `vo2(v) = fraction *
  VDOT` (solve the quadratic). Fractions: easy 59%-74% (a **range**), threshold 88%, interval
  98%, repetition 105%. **Marathon pace** = marathon equivalent time / 42.195 km. Convert
  velocity to pace with `1000 / v * 60` seconds per km." and "The **easy pace range replaces the
  old 'Zone 2 limit'**."
- `COACH_APP_BUILD_PLAN_V2.md` Phase 2 prompt: "`trainingPaces(vdot)` returning
  `{easySlow, easyFast, marathon, threshold, interval, repetition}` in seconds per km", tolerance
  2 s/km.
- `COACH_APP_BUILD_PLAN_V2.md` Appendix C rows 3 and 6 ("Training paces at VDOT 29.7 | easy
  7:23-8:46, marathon 6:55, threshold 6:27, interval 5:55, repetition 5:36"; "Training paces at
  VDOT 37.9 | easy 6:06-7:17, marathon 5:41, threshold 5:19, interval 4:53, repetition 4:37"),
  tolerance 2 s/km; §3.3b ("Current easy range 7:23-8:46 /km … Marathon pace 6:55, threshold
  6:27").
- `COACH_APP_BUILD_PLAN_V2.md` "Agent rules" (pace in seconds per km, integer; format only in the
  UI) and §4.1 pace-token vocabulary (`easy_slow`, `easy_fast`, `threshold`, `interval`, `rep`,
  `marathon`), which is why these six names are the contract.
- `docs/reports/decisions.md` **DR-37** (rounding, single config object, purity), **DR-38**
  (whole-second/integer conventions), **DR-39** (test layout).

## Requirements
- REQ-F03-1: `packages/fitness/src/paces.ts` exports
  `trainingPaces(vdot: number): TrainingPaces` where
  `TrainingPaces = { easySlow, easyFast, marathon, threshold, interval, repetition }` — exactly
  these six keys, in this order, no extras — all **integers** in seconds per kilometre (`>= 1`).
- REQ-F03-2: the four fraction-based paces solve `vo2(v) = fraction * vdot`, i.e. the positive
  root of `0.000104*v^2 + 0.182258*v - (4.60 + fraction * vdot) = 0`, and convert with
  `pace = 1000 / v * 60`, rounded **half-up** to an integer. Fractions come from
  `FITNESS_CONFIG`: `thresholdFraction 0.88`, `intervalFraction 0.98`,
  `repetitionFraction 1.05`, `easySlowFraction 0.59`, `easyFastFraction 0.74`.
- REQ-F03-3: `easySlow` is the **slower** pace (the 59 % end, the larger number of seconds) and
  `easyFast` the **faster** one (the 74 % end) — Appendix C prints the easy row as
  "`easyFast`-`easySlow`" (`7:23-8:46`), so the naming must not be inverted.
- REQ-F03-4: `marathon = round(equivalentTime(vdot, 42_195) / 42.195)` — seconds per km from the
  marathon equivalent time over 42.195 km (§3.2), rounded half-up; it reuses F02, never a second
  bisection.
- REQ-F03-5: input guards — `RangeError` naming the value for non-finite or `vdot <= 0`. No
  `NaN`, no `Infinity`, no non-integer, no silent clamp.
- REQ-F03-6: purity/determinism as F01 (no clock, randomness, I/O, `any`); imports only
  `./config` and `./equivalent-time` (relative); no threshold literal in the module (fractions,
  42.195 km distance and the `1000/60` conversion live in the config or in a named local
  constant, not as an inline magic fraction).
- REQ-F03-7: `src/index.ts` re-exports `trainingPaces` and the `TrainingPaces` type.
- REQ-F03-8: a colocated `src/paces.test.ts` covers the vectors below.

## Scope In
- `packages/fitness/src/paces.ts`, `src/paces.test.ts`, one barrel line (+ the exported type).
- QA-owned: `tests/phase-03/f03-training-paces/**` and the exact `src` file-set extension
  **8 → 10** in `tests/f01/workspace-contract.test.mjs`.

## Scope Out
- Pace **formatting** (`7:23`), parsing, or any string output — `packages/shared` F02 owns
  `formatPace`/`parsePace`, the UI formats (AGENTS.md).
- Pace adjustment by goal ("goal pace", "current race pace", `threshold+5s`) and the pace-token
  grammar → **Phase 4** (`parseTemplate` / plan generation).
- HR-based easy-pace check ("if your easy-run HR is above X, slow down") → **Phase 9** (it needs
  the user's own easy runs, which do not exist yet).
- Zone models, RPE tables, any seventh pace.

## Interface Contract
```ts
// packages/fitness/src/paces.ts
export interface TrainingPaces {
  easySlow: number;   // 59 % of VDOT — the slow end of the easy range, integer s/km
  easyFast: number;   // 74 % of VDOT — the fast end, integer s/km
  marathon: number;   // marathon equivalent time / 42.195 km, integer s/km
  threshold: number;  // 88 %
  interval: number;   // 98 %
  repetition: number; // 105 %
}
export function trainingPaces(vdot: number): TrainingPaces;

// packages/fitness/src/index.ts  (added)
export { trainingPaces } from './paces';
export type { TrainingPaces } from './paces';
```

## Allowed Files
- `packages/fitness/src/paces.ts`
- `packages/fitness/src/paces.test.ts`
- `packages/fitness/src/index.ts` (two added lines: the value and the type re-export)
- `packages/fitness/src/index.test.ts` (**additive only** — pre-authorized by **DR-41 A**'s forward
  rule: the exact runtime-surface array gains the single runtime name `trainingPaces`; the
  `TrainingPaces` type re-export is erased at runtime. The array stays an exact `toEqual` set; no
  other line of the file changes, nothing deleted/skipped/loosened)
- `docs/reports/phase-03/features/F03-training-paces-dev-report.md`

QA-owned only: `tests/f01/workspace-contract.test.mjs` (file set 8 → **10**),
`tests/phase-03/f03-training-paces/**`, `docs/reports/phase-03/features/F03-*-test-report.md`, **plus
the earlier point-in-time exact pins this feature necessarily invalidates** (amended at the F02 gate,
**DR-42 D** — the `D-01-F06-1` class, same rule as DR-40 (c) N4; additive extension only, every pin
stays an exact `deepStrictEqual`/`toEqual` set, nothing deleted/skipped/loosened):

- `tests/phase-03/f01-package-skeleton-and-vdot/f01-package-contract.test.mjs` — `F01_SRC_FILES`
  exact set **8 → 10** (already extended 6 → 8 at F02);
- `tests/phase-03/f01-package-skeleton-and-vdot/f01-barrel.acceptance.test.ts:21` — the exact
  runtime-surface array gains the single name `trainingPaces` (four names);
- `tests/phase-03/f02-equivalent-time/f02-package-contract.test.mjs` — `F02_SRC_FILES` exact set
  **8 → 10** (including the `F02_SRC_FILES.length === 8` assertion at `:107`);
- `tests/phase-03/f02-equivalent-time/f02-barrel.acceptance.test.ts:20` — the exact runtime-surface
  array gains `trainingPaces` (four names).

`packages/fitness/src/index.test.ts` is **developer-owned** and is NOT a QA file: the single additive
runtime name `'trainingPaces'` is already authorized in Allowed Files above (DR-41 A's forward rule);
the `TrainingPaces` **type** re-export is erased at runtime and does not appear in that array.

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F03-1 | Appendix C row 3 at `trainingPaces(29.7)`: `easySlow` = **526** (8:46), `easyFast` = **443** (7:23), `marathon` = **415** (6:55), `threshold` = **387** (6:27), `interval` = **355** (5:55), `repetition` = **336** (5:36) — each within **±2 s/km inclusive** | QA vector test + colocated test |
| AC-F03-2 | Appendix C row 6 at `trainingPaces(37.9)`: `easySlow` = **437** (7:17), `easyFast` = **366** (6:06), `marathon` = **341** (5:41), `threshold` = **319** (5:19), `interval` = **293** (4:53), `repetition` = **277** (4:37) — each within **±2 s/km inclusive** | QA vector test + colocated test |
| AC-F03-3 | §3.3b composition: with the measured owner VDOT (`vdotFromResult(21097.5, 8542)`, 29.72 ±0.05) the easy range is 7:23-8:46, marathon 6:55 and threshold 6:27 — each within ±2 s/km, and `easyFast < easySlow` (the range is not inverted) | QA composition test |
| AC-F03-4 | Ordering invariant on a VDOT grid {15, 20, 29.7, 37.9, 50, 70}: `easySlow > easyFast > marathon > threshold > interval > repetition` strictly, all six positive integers, exactly the six contracted keys (`Object.keys` deep-equal) | QA invariant test |
| AC-F03-5 | Monotonicity: `trainingPaces(40)` is strictly faster than `trainingPaces(30)` in all six fields (a fitter runner has faster paces at every intensity) | QA monotonicity test |
| AC-F03-6 | Invalid input: `0`, `-1`, `NaN`, `Infinity`, `-Infinity` → `RangeError` naming the value; no call returns a non-integer, `NaN`, `Infinity` or a negative pace | QA failure-mode test |
| AC-F03-7 | Determinism and purity: identical output across two runs, four `NODE_ENV` values and `TZ=UTC` / `TZ=Asia/Kolkata`; source scan shows no clock/randomness/I-O and no duplicated VDOT/marathon arithmetic (the module calls `equivalentTime`, it does not bisect again) | QA source scan + environment matrix |
| AC-F03-8 | Barrel and package contract: the six names and the type are reachable from the `src/index.ts` barrel; `packages/fitness/src` contains exactly **10** files; `package.json` still declares no dependencies; root gates green with measured counts (`pnpm lint` 0, `pnpm typecheck` **8** `Done`, `pnpm test` ×4 `NODE_ENV`, `pnpm format:check` 0, `pnpm build` = pinned baseline) | QA guard + command table |

## Required Test Coverage
- happy path: both Appendix C pace rows and the §3.3b composition.
- boundaries: a very low VDOT (15) and a high one (80) still give six positive integers in the
  correct order; the rounded values sit at the expected whole second (e.g. interval at 29.7
  resolves to 355-356, tolerance covers the half-up choice).
- invalid input: zero/negative/`NaN`/`Infinity` → `RangeError`.
- failure modes: no `NaN`/negative/zero pace; no non-integer; no seventh key.
- security/XSS: numbers only, no strings produced, nothing rendered or parsed.
- privacy invariants: no network, no storage, no `console.`, no clock — source scan.
- offline / 375 px: not applicable.

## Test-Only Requirements (QA-owned, PM-confirmed in DR-39)
`tests/f01/workspace-contract.test.mjs`: the `packages/fitness` exact `src` file set gains
`paces.ts` and `paces.test.ts` — **8 → 10** files (exact set). The barrel assertion still requires
relative re-exports only, so the two added `export …` lines are checked, not merely counted.
Nothing else changes; QA reports the measured `tests/f01` count and PM confirms the arithmetic at
the gate.

## Risks / Notes
- **The half-up rounding can differ by 1 s/km from the printed Appendix value** (e.g. interval at
  VDOT 29.7 is 355.6 → 356 = `5:56` where the Appendix prints `5:55`). The 2 s/km tolerance covers
  it; do not "fix" the rounding to match a printed string, because the same rule must hold for
  every VDOT.
- `easySlow`/`easyFast` are the easiest thing to invert. Appendix C's row ordering
  (`fast-slow`) and AC-F03-4 pin the direction from both sides.
- Marathon pace depends on F02's bracket: a VDOT so low that its marathon exceeds 48 h would throw
  inside `equivalentTime`. That is the correct propagation (`RangeError`), and it is documented
  rather than swallowed — the QA grid stays inside expressible values.
- The `1000 / v * 60` conversion is written once, in a named helper, so a future card cannot
  introduce a second conversion with a different rounding.
