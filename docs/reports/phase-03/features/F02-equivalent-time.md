# F02 — `equivalentTime(vdot, distance_m)`: equivalent race times by bisection

## Goal
Add the inverse of `vdotFromResult`: given a VDOT and any race distance, find the finish time that
VDOT predicts (§3.2, "find `t` such that `VDOT(distance, t) = target VDOT` (bisection, 200
iterations)"). This is the function the result screen (Phase 9) uses for the predicted 5K / 10K /
half / marathon times and the one `feasibility`'s B-goal table (F05) calls four times per row, so
it has to be deterministic, bounded and explicit about inputs it cannot bracket.

## Spec References
- `COACH_APP_BUILD_PLAN_V2.md` §3.2: "**Equivalent race times** for any distance: find `t` such
  that `VDOT(distance, t) = target VDOT` (bisection, 200 iterations)."
- `COACH_APP_BUILD_PLAN_V2.md` Phase 2 prompt: "`equivalentTime(vdot, distance_m)`", "Tests: use
  the vectors in Appendix C with tolerance of 1 second for times … add edge cases (very short or
  very long distances …)".
- `COACH_APP_BUILD_PLAN_V2.md` Appendix C rows 2 and 5 ("Equivalent times at VDOT 29.72 | 5K
  30:55, 10K 1:04:19, half 2:22:22, marathon 4:51:56"; "Equivalent times at VDOT 37.90 | 5K
  25:14, 10K 52:22, half 1:56:06"), tolerance 1 s, plus §3.3b (the same predictions as prose).
- `COACH_APP_BUILD_PLAN_V2.md` §3.3 (the goal VDOT is `VDOT(goalDistance, goalTime)` — the same
  arithmetic, reused by F05).
- `docs/reports/decisions.md` **DR-38** (vector composition from the measured VDOT, bisection
  bracket and `RangeError` policy, whole-second output), **DR-37** (purity, rounding, no
  dependency), **DR-39** (test layout).

## Requirements
- REQ-F02-1: `packages/fitness/src/equivalent-time.ts` exports
  `equivalentTime(vdot: number, distance_m: number): number` — seconds, a **whole number**
  (round half-up from the bisection result).
- REQ-F02-2: the solve is a **pure bisection** over `t ∈ [FITNESS_CONFIG.equivalentTimeMinSeconds,
  FITNESS_CONFIG.equivalentTimeMaxSeconds]` = `[1, 172 800]` s for exactly
  `FITNESS_CONFIG.bisectionIterations` = **200** steps: start with `lo`/`hi`, and in each step set
  `mid = (lo + hi) / 2` and compare `vdotFromResult(distance_m, mid)` with `vdot` (VDOT decreases
  monotonically in `t` on this bracket, so `vdotAt(mid) > vdot` ⇒ `lo = mid`, else `hi = mid`).
  No Newton iteration, no lookup table, no data-dependent loop count, no early exit.
- REQ-F02-3: after the 200 steps the root is reported as the whole second derived from the final
  bracket (round half-up of `(lo + hi) / 2`); the returned value is `>= 1` and finite.
- REQ-F02-4: bracketing failures are explicit: if `vdotFromResult(distance_m, min)` is **below**
  the target (`vdot` faster than the bracket can express) or `vdotFromResult(distance_m, max)` is
  **above** it (slower than 48 h), throw `RangeError` naming `vdot` and `distance_m`. No `NaN`,
  no `Infinity`, no silent clamp.
- REQ-F02-5: input guards — `RangeError` for non-finite or `vdot <= 0`, and for
  `distance_m` non-finite, `<= 0` or `> 200 000` (DR-18 sanity bound, same as F01).
- REQ-F02-6: purity and determinism exactly as F01 (no clock, no randomness, no ambient reads, no
  I/O, no `any`); the module may import `./vdot` and `./config` only (relative imports); it does
  not duplicate the VDOT formula.
- REQ-F02-7: `packages/fitness/src/index.ts` re-exports `equivalentTime` (one added line).
- REQ-F02-8: a colocated `src/equivalent-time.test.ts` covers the vectors below; the F01 files
  are not modified **except** the barrel line (REQ-F02-7) and the single additive name
  `equivalentTime` in the F01 colocated barrel pin `src/index.test.ts` (authorized by **DR-41 A**,
  2026-12-17 — nothing else in that file changes).

## Scope In
- `packages/fitness/src/equivalent-time.ts`, one barrel line, `src/equivalent-time.test.ts`.
- QA-owned: `tests/phase-03/f02-equivalent-time/**`, the exact `src` file-set extension
  **6 → 8** in `tests/f01/workspace-contract.test.mjs`, and the additive extension of the F01
  point-in-time `src`-set / barrel-surface pins in `tests/phase-03/f01-package-skeleton-and-vdot/**`
  (authorized at the F01 gate, DR-40 (c); terms re-confirmed **DR-41 B**).

## Scope Out
- `predictedTimes()` / any helper returning the four display times (Phase 9 composes
  `equivalentTime`; DR-38).
- Riegel's formula (Appendix C: "for comparison only; the app uses VDOT").
- Inverse-time tables, caching, memoisation, unit conversion, pace formatting.
- `trainingPaces`' marathon pace (F03), the B-goal table (F05).

## Interface Contract
```ts
// packages/fitness/src/equivalent-time.ts
export function equivalentTime(vdot: number, distance_m: number): number; // whole seconds

// packages/fitness/src/index.ts  (added line)
export { equivalentTime } from './equivalent-time';
```
Internal seam used by the tests via behaviour only: `vdotFromResult(distance_m, t)` from `./vdot`
(the formula is not re-implemented here).

## Allowed Files
- `packages/fitness/src/equivalent-time.ts`
- `packages/fitness/src/equivalent-time.test.ts`
- `packages/fitness/src/index.ts` (one added re-export line)
- `packages/fitness/src/index.test.ts` (**one additive name**, `'equivalentTime'`, in the exact
  runtime-surface array at `:28` — **AUTHORIZED at DR-41 A**; the array stays an exact `toEqual`
  set, no other line of the file changes, nothing deleted/skipped/loosened)
- `docs/reports/phase-03/features/F02-equivalent-time-dev-report.md`

QA-owned only: `tests/f01/workspace-contract.test.mjs` (file set 6 → **8**),
`tests/phase-03/f01-package-skeleton-and-vdot/**` (the F01 point-in-time exact-set and barrel pins,
extended **additively** — see §"Test-Only Requirements"),
`tests/phase-03/f02-equivalent-time/**`, `docs/reports/phase-03/features/F02-*-test-report.md`.

*Amended at the F01 gate (DR-40 (c), F01 QA note N4):* the F01 acceptance suite carries two
point-in-time pins that F02 necessarily invalidates, so the card must name them or QA has to stop —
the `D-01-F06-1` class. Extension only: `f01-package-contract.test.mjs`'s exact flat `src` set
**6 → 8** and its barrel-surface array gains `equivalentTime`; `f01-barrel.acceptance.test.ts`'s
exact runtime-surface pin gains the same single name. No assertion deleted, skipped or loosened.

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F02-1 | Appendix C row 2, composed from the measured VDOT (`v0 = vdotFromResult(21097.5, 8542)`, DR-38 item 1): `equivalentTime(v0, 5000)` = **1855** (30:55), `(v0, 10_000)` = **3859** (1:04:19), `(v0, 21_097.5)` = **8542** (2:22:22), `(v0, 42_195)` = **17 516** (4:51:56) — each within **±1 s inclusive** | QA vector test + colocated test |
| AC-F02-2 | Appendix C row 5, composed from `v1 = vdotFromResult(42195, 14400)`: `(v1, 5000)` = **1514** (25:14), `(v1, 10_000)` = **3142** (52:22), `(v1, 21_097.5)` = **6966** (1:56:06) — each within **±1 s inclusive**; and `(v1, 42_195)` = **14 400** (4:00:00) within ±1 s (fixed point of the same result) | QA vector test + colocated test |
| AC-F02-3 | Inverse property on an independent grid — distances {1 000, 5 000, 10 000, 21 097.5, 42 195, 100 000} × VDOT {15, 25, 29.7247, 37.9, 50, 70} = **36 cells**, in three parts (**AMENDED, DR-41 C**). **(a) Binding and tolerance-free — nearest-second optimality:** for `t = equivalentTime(v, d)`, no in-bracket whole second is closer in VDOT, i.e. `\|vdotFromResult(d, t) − v\| <= \|vdotFromResult(d, t±1) − v\|` for both neighbours. **(b) Tolerance band, distance-dependent:** `d >= 5 000 m` → **0.05** (unchanged, measured worst 0.0431); `d = 1 000 m` → **0.10** (whole-second quantization allowance; measured worst 0.0727, and 0.05 is unattainable by any correct implementation there — §3.2's gradient at 1 000 m is ≈0.30 VDOT/s at VDOT 50). **(c) Reachability:** every successful cell returns a positive integer inside `[1, 172 800]`; **no** cell falls outside the bracket (measured, 0 of 36), so the original "two combinations assert `RangeError`" clause is **retired as vacuous** — out-of-bracket behaviour is asserted by the two real cases `equivalentTime(30, 1)` (fast side) and `equivalentTime(5, 200_000)` (slow side) | QA round-trip grid + nearest-second optimality (tolerance-free) + the two bracket-failure cases |
| AC-F02-4 | Monotonicity: at a fixed distance a higher VDOT gives a strictly smaller (faster) time; at a fixed VDOT a longer distance gives a strictly larger time (two tables) | QA monotonicity test |
| AC-F02-5 | Edges (**AMENDED, DR-41 D**): a very short distance (400 m) and a very long one (200 000 m) resolve within the bracket; the bracket **minimum** `t = 1 s` is reachable exactly; the bracket **maximum** `t = 172 800 s` is reachable only from ≈72.7 km up (below that §3.2's `vo2(v)` is negative and REQ-F02-5's `vdot > 0` guard fires), so it is asserted at **200 000 m** with a target VDOT just inside the measured slow limit, while the same 48 h attempt at 5 000 m and 42 195 m must throw `RangeError` (correct, not a defect); a target outside the bracket throws `RangeError`; every successful return is a positive integer (`Number.isInteger`) and never `NaN`/`Infinity` | QA edge tests |
| AC-F02-6 | Invalid input: `vdot` `0`, `-1`, `NaN`, `Infinity`; `distance_m` `0`, `-5`, `NaN`, `200_001` → `RangeError` naming the argument; no other error type escapes | QA failure-mode tests |
| AC-F02-7 | Determinism and purity: two runs of the whole F02 suite produce identical results; the suite is unchanged under `NODE_ENV` unset/`development`/`test`/`production` and under `TZ=UTC` / `TZ=Asia/Jakarta`; source scan shows no clock/randomness/I-O, no duplicated VDOT coefficient, and no `while` loop whose bound depends on the data (the 200-step `for` is the only iteration) | QA source scan + environment matrix |
| AC-F02-8 | Barrel and package contract: `equivalentTime` is exported from `src/index.ts`'s barrel; `packages/fitness/src` contains exactly **8** files; `packages/fitness/package.json` still declares no dependencies; root gates (`pnpm lint`, `pnpm typecheck` **8** `Done`, `pnpm test` ×4 `NODE_ENV`, `pnpm format:check`, `pnpm build` = pinned baseline) stay green with measured counts reported | QA guard + command table |

## Required Test Coverage
- happy path: the two Appendix C rows plus the owner's exact case (half 2:22:22 → the same result
  back out).
- boundaries: `distance_m` 1 m, 400 m, 200 km; the bracket endpoints; a 2-hour half and a 6-hour
  marathon; the slowest expressible VDOT inside the bracket.
- invalid input: zero/negative/`NaN`/`Infinity` VDOT and distance, out-of-range distance, a target
  outside the bracket → `RangeError`, message names the offending value.
- failure modes: no `NaN`/`Infinity` return; no silent clamping to the bracket; a bracket failure
  never returns a plausible-looking time.
- security/XSS: numbers only, no strings parsed or produced, nothing rendered.
- privacy invariants: no network, no storage, no `console.`, no clock — source scan.
- offline / 375 px: not applicable.

## Test-Only Requirements (QA-owned, PM-confirmed in DR-39, amended at the F01 gate per DR-40)
`tests/f01/workspace-contract.test.mjs`: the `packages/fitness` exact `src` file set gains
`equivalent-time.ts` and `equivalent-time.test.ts` — **6 → 8** files (exact `deepStrictEqual`
set, not a "≥" count), with the barrel assertion still requiring relative re-exports only. No
other assertion changes; nothing deleted or loosened. QA reports the **measured** `tests/f01`
count and PM confirms the arithmetic at the gate.

`tests/phase-03/f01-package-skeleton-and-vdot/**` (authorized by the F01 gate, DR-40 (c); terms
re-confirmed at **DR-41 B**): the F01 point-in-time pins are extended **additively** — the exact
flat `src` set **6 → 8** (`F01_SRC_FILES` at `f01-package-contract.test.mjs:32-39`; its exact-set
`assert.deepStrictEqual(readdirSync(SRC_DIR).sort(), …)` at `:170-171` is **expected red at the 8
measured files** — PM correction of the dev report's Known Gap 5, which claimed it still passes at
6), and the **two** exact barrel-surface pins gain the single name `equivalentTime`:
`f01-package-contract.test.mjs` (its `pins both F01 exports` block only regex-matches, so it needs
nothing) and `f01-barrel.acceptance.test.ts:21`, whose `toEqual(['FITNESS_CONFIG',
'vdotFromResult'])` array gains the one name. No assertion may be weakened, turned into a "≥"
check, or deleted.

`packages/fitness/src/index.test.ts` is **developer-owned** and is NOT a QA file: the single
additive name is authorized to the developer by **DR-41 A** (see Allowed Files). QA must not edit
it; QA **must** assert the resulting exact three-name surface in its own barrel suite.

`tests/f01` measured baseline at the F01 gate: **77/77**. Expected at the F02 QA round: **77/77**
again after the 6 → 8 extension (the extension changes an existing `it`, it adds no test) — the
dev-round intermediate value is **76/77** (the single red being that exact-set pin). The F02 count
is reported as measured (no card-predicted number is binding — DR-39 last bullet).

## Risks / Notes
- **The marathon row is the tightest** of the Appendix C set: at the exact measured VDOT the
  predicted marathon is ≈ 1 s from the printed 4:51:56, i.e. exactly at the tolerance edge. Do
  **not** widen the tolerance (a gate-fail on this row is a real report; PM rules per DR-38
  item 1). The direct `equivalentTime(29.72, 42 195)` would be ≈ 3 s off — which is why DR-38
  item 1 fixes the composition form.
- Bisection on `Number` is deterministic across engines, but each step re-evaluates the exponential
  sum; the tests compare against whole-second expectations with an explicit tolerance, never a
  decimal string.
- `equivalentTime` calls `vdotFromResult`, which validates its arguments, so the bracket
  endpoints are validated too — do not add a second, divergent validation path.
- 200 steps over a 172 799 s bracket converges to well under a millisecond, so the half-up
  rounding of the final midpoint is stable; a different iteration count would change the last
  second of some inputs, hence the config-driven count.
- **Whole-second output caps the inverse accuracy (DR-41 C).** At 1 000 m the §3.2 gradient is
  ≈0.30 VDOT/s at VDOT 50 and ≈0.56 at VDOT 70, so half a second of quantisation is worth up to
  ≈0.15 / ≈0.28 VDOT: a 0.05 round-trip bound is arithmetically impossible there and the card now
  carries a per-distance band (0.05 from 5 000 m up, 0.10 at 1 000 m) **plus** the tolerance-free
  nearest-second criterion, which is the binding one at 1 km. Do not tighten the 1 km band back to
  0.05 and do not widen the 5 000 m+ band (measured worst 0.0431 — headroom is thin, so a future
  regression must show up as a failure).
- **The 48 h slow end is not universally reachable (DR-41 D).** `vdotFromResult(d, 172 800)` is
  negative for `d < ≈72.66 km`, so `RangeError` from the `vdot > 0` guard at 5 km / 42 km is the
  correct reading of REQ-F02-5. Forward note for the Phase 9 predicted-times screen and the F05
  B-goal table: backlog **`B-03-03`**.

## Amendments (DR-41, 2026-12-17 — pre-QA, rework loop stays 0)

F02 round-0 dev report raised one card omission and two card-vs-math conflicts. PM ruled all three
without a rework loop (no QA round has run; the omission is a PM card defect and the conflicts are
statements measurement falsifies):

- **A — `packages/fitness/src/index.test.ts` added to Allowed Files** (one additive name in the
  exact barrel array). REQ-F02-8 amended accordingly. The developer correctly stopped instead of
  editing out of scope (`D-01-F06-1` class).
- **B — QA-owned pin extensions re-confirmed** with exact terms; the dev report's Known Gap 5 claim
  about `f01-package-contract.test.mjs` still passing at 6 files is **corrected** (it is red at 8).
- **C — AC-F02-3 amended**: tolerance-free nearest-second criterion (binding) + per-distance bands
  (0.05 from 5 000 m up, unchanged; 0.10 at 1 000 m) + the vacuous "two outside-bracket
  combinations" clause retired in favour of the two real bracket-failure cases.
- **D — AC-F02-5 amended**: the 48 h endpoint is reachable only from ≈72.7 km up and is asserted at
  200 000 m; a 48 h attempt at 5 000 m / 42 195 m must throw `RangeError`.
- **E — No AC, threshold or assertion elsewhere changes.** AC-F02-1/2 (±1 s Appendix vectors),
  AC-F02-4, AC-F02-6, AC-F02-7 and AC-F02-8 stand as written. Record: `docs/reports/decisions.md`
  **DR-41**.

