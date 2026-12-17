# F01 — `packages/fitness` skeleton, the single `FITNESS_CONFIG` object, and `vdotFromResult`

## Goal
Turn the `packages/fitness` placeholder into a real, dependency-free pure package that owns the
one frozen threshold object of the phase and the Daniels-Gilbert VDOT from a race result
(§3.2). This is the arithmetic base every later function calls: `equivalentTime`, `trainingPaces`
and `feasibility` all build on `vdotFromResult`, and every threshold those functions compare
against must live in `FITNESS_CONFIG` — no literals scattered across modules. The Phase 01
placeholder assertions for this package are retired and replaced by positive pinning in the same
feature, so the F01 guard is green from the first card on.

## Spec References
- `COACH_APP_BUILD_PLAN_V2.md` §3.2 ("Use the Daniels-Gilbert formulas (VDOT) … `vo2(v) = -4.60
  + 0.182258*v + 0.000104*v^2` … `pct(t) = 0.8 + 0.1894393*exp(-0.012778*t) + 0.2989558*
  exp(-0.1932605*t)` … `VDOT = vo2(v) / pct(t)` … `v = distance_m / t`", v in meters/minute and t
  in minutes).
- `COACH_APP_BUILD_PLAN_V2.md` Phase 2 prompt: "In `packages/fitness` implement pure functions
  using the formulas in Section 3.2 … `vdotFromResult(distance_m, time_s)` … Make the thresholds
  (0.15, 0.30, the 8-week window) named constants in one config object."
- `COACH_APP_BUILD_PLAN_V2.md` Appendix C rows 1 and 4 (VDOT of half marathon 2:22:22 = 29.72;
  VDOT of marathon 4:00:00 = 37.90), with "Tolerance: times 1 s, VDOT 0.05, paces 2 s/km".
- `COACH_APP_BUILD_PLAN_V2.md` Appendix A (the owner's half marathon 21097.5 m in 8542 s is the
  fixture for the vector) and "Agent rules" (meters/seconds, pure packages, every module has
  Vitest tests, Appendix C vectors).
- `docs/reports/decisions.md` **DR-37** (dependency-free package, structural inputs, one frozen
  config object, units/rounding, `RangeError` policy), **DR-38** (PM defaults),
  **DR-18** (sanity bounds 200 km / 604 800 s, key-naming rule), **DR-39** (test layout and the
  `tests/f01` adaptation terms).

## Requirements
- REQ-F01-1: `packages/fitness/package.json` is **unchanged**: `name`, `private`, `type`,
  `scripts.typecheck: 'tsc --noEmit'`, and **no** `dependencies` / `devDependencies` (no `zod`,
  no `@coach/shared`, no `dexie`, nothing). `tsconfig.json` is unchanged.
- REQ-F01-2: `packages/fitness/src/config.ts` exports exactly one threshold object
  `FITNESS_CONFIG` plus its `FitnessConfig` interface (types widened to `number` /
  `readonly number[]`, runtime object frozen at every level), with exactly these keys and
  values: `baselineWindowWeeks: 8`, `realisticMaxRate: 0.15`,
  `ambitiousMaxRate: 0.30`, `bGoalRates: [0.10, 0.15, 0.20, 0.25, 0.30]`,
  `easyFastFraction: 0.74`, `easySlowFraction: 0.59`, `thresholdFraction: 0.88`,
  `intervalFraction: 0.98`, `repetitionFraction: 1.05`, `smoothingOldWeight: 0.7`,
  `smoothingMeasuredWeight: 0.3`, `bisectionIterations: 200`,
  `equivalentTimeMinSeconds: 1`, `equivalentTimeMaxSeconds: 172_800`,
  `predictionDistancesM: [5000, 10_000, 21_097.5, 42_195]`. No other module may define a
  threshold literal (§3.3 fractions, 0.15/0.30, 8 weeks, 0.7/0.3, 200, the four distances).
- REQ-F01-3: `packages/fitness/src/vdot.ts` exports
  `vdotFromResult(distance_m: number, time_s: number): number` implementing §3.2 exactly:
  `t = time_s / 60` (minutes), `v = distance_m / t` (meters/minute),
  `vo2 = -4.60 + 0.182258*v + 0.000104*v^2`,
  `pct = 0.8 + 0.1894393*exp(-0.012778*t) + 0.2989558*exp(-0.1932605*t)`, return `vo2 / pct`.
  The result is **not rounded** (the UI rounds; DR-37).
- REQ-F01-4: input guards — `RangeError` (message names the argument and the value) for
  non-finite `distance_m`/`time_s`, `distance_m <= 0`, `time_s <= 0`, `distance_m > 200 000`
  and `time_s > 604 800` (DR-18 sanity bounds). The function never returns `NaN`/`Infinity` and
  never throws anything but `RangeError`.
- REQ-F01-5: `packages/fitness/src/index.ts` becomes the public barrel: only relative
  re-exports of the package's own modules; `PACKAGE_NAME` is retired; no import of `zod`,
  `@coach/*`, `node:*` or any other package.
- REQ-F01-6: purity (AGENTS.md, DR-37): no `Date.now`, no argument-less `new Date()`,
  `Date.parse`, `Math.random`, `crypto`, `fetch`, `XMLHttpRequest`, `console.`, `process`,
  `node:` import, no ambient `NODE_ENV`/`TZ`/locale read, no I/O, no `any`, no `eval`/
  `Function(`.
- REQ-F01-7: determinism: the same two arguments always produce the identical `Number`, on every
  host timezone and every `NODE_ENV` value; no data-dependent iteration.
- REQ-F01-8: colocated tests exist for both modules (`src/vdot.test.ts`, `src/config.test.ts`)
  and `src/index.test.ts` is rewritten as the package barrel test (it no longer asserts
  `PACKAGE_NAME`).

## Scope In
- `packages/fitness/src/config.ts`, `src/vdot.ts`, `src/index.ts`, and the three colocated test
  files (`config.test.ts`, `vdot.test.ts`, `index.test.ts`).
- QA-owned: the `tests/f01/workspace-contract.test.mjs` placeholder retirement for
  `packages/fitness`, and the new QA acceptance suite `tests/phase-03/f01-*/**`.

## Scope Out
- `equivalentTime`, `trainingPaces`, `selectBaselineVdot`, `smoothVdot`, `feasibility`,
  `volumeReadiness` → F02-F06.
- Any Zod schema, inferred record type, `@coach/shared` import or `packages/fitness` dependency
  (DR-37); the structural input types used later are declared in their own cards.
- UI strings, formatting helpers (pace/duration formatting already exists in `packages/shared`
  F02 and is UI-only here), predicted-time composition, plan generation, template parsing.
- Root `package.json` / `vitest.config.ts` / `tsconfig.base.json` changes, `apps/**`,
  `scripts/**`, `db/**`, `templates/**`.

## Interface Contract
```ts
// packages/fitness/src/config.ts
export interface FitnessConfig {
  readonly baselineWindowWeeks: number;
  readonly realisticMaxRate: number;
  readonly ambitiousMaxRate: number;
  readonly bGoalRates: readonly number[];
  readonly easyFastFraction: number;
  readonly easySlowFraction: number;
  readonly thresholdFraction: number;
  readonly intervalFraction: number;
  readonly repetitionFraction: number;
  readonly smoothingOldWeight: number;
  readonly smoothingMeasuredWeight: number;
  readonly bisectionIterations: number;
  readonly equivalentTimeMinSeconds: number;
  readonly equivalentTimeMaxSeconds: number;
  readonly predictionDistancesM: readonly number[];
}

export const FITNESS_CONFIG: FitnessConfig; // the REQ-F01-2 values, frozen at every level

// packages/fitness/src/vdot.ts
export function vdotFromResult(distance_m: number, time_s: number): number;

// packages/fitness/src/index.ts — barrel, re-exports the names above
```
The config's **types are widened on purpose** (`number`, `readonly number[]`) so `feasibility` and
the QA suites can pass a modified config (`{ ...FITNESS_CONFIG, ambitiousMaxRate: 0.2 }`) and still
typecheck; the runtime object is frozen at every level (AC-F01-5). Private helpers inside
`vdot.ts` (`vo2OfVelocity`, `percentOfMax`) stay module-private; they are **not** exported.

## Allowed Files
- `packages/fitness/src/config.ts`
- `packages/fitness/src/vdot.ts`
- `packages/fitness/src/index.ts`
- `packages/fitness/src/config.test.ts`
- `packages/fitness/src/vdot.test.ts`
- `packages/fitness/src/index.test.ts` (rewritten as the barrel test — `PACKAGE_NAME` retired)
- `docs/reports/phase-03/features/F01-package-skeleton-and-vdot-dev-report.md`

QA-owned only: `tests/f01/workspace-contract.test.mjs` (placeholder retirement + exact `src`
file-set pin for `packages/fitness`), `tests/phase-03/f01-package-skeleton-and-vdot/**`,
`docs/reports/phase-03/features/F01-*-test-report.md`.

Not allowed: `packages/fitness/package.json`, `packages/fitness/tsconfig.json`, any other
package, any root config, anything under `tests/**` for the developer.

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F01-1 | Appendix C row 1: `vdotFromResult(21097.5, 8542)` is within **±0.05** of **29.72** | QA vector test + colocated test |
| AC-F01-2 | Appendix C row 4: `vdotFromResult(42195, 14400)` is within **±0.05** of **37.90** | QA vector test + colocated test |
| AC-F01-3 | Formula fidelity on inputs the Appendix does not list: a QA table of at least four further (distance, time) pairs (including one 5 km and one 10 km case) matches values QA computes independently from §3.2 to **±0.05** | QA independent-recomputation table |
| AC-F01-4 | Monotonicity: for a fixed distance a faster time strictly raises the VDOT; for a fixed time a longer distance strictly raises the VDOT (table of 5 cases each) | QA monotonicity test |
| AC-F01-5 | The config is the single source of thresholds: `FITNESS_CONFIG` is deeply frozen, carries exactly the keys/values in REQ-F01-2, and a source scan over `packages/fitness/src/**` finds none of `0.15`, `0.3`, `0.59`, `0.74`, `0.88`, `0.98`, `1.05`, `0.7`, `0.3`, `200`, `8` as a threshold literal outside `config.ts` (test files excluded) | QA source scan + colocated config test |
| AC-F01-6 | Invalid input: `0`, `-1`, `NaN`, `Infinity`, `-Infinity`, `200_001` m, `604_801` s throw `RangeError` with the argument named; no call returns `NaN`/`Infinity`; no other error type escapes | QA failure-mode tests |
| AC-F01-7 | Purity and determinism: a source scan finds no `Date.now`, `new Date()` without an argument, `Date.parse`, `Math.random`, `crypto`, `fetch`, `console.`, `process`, `node:`, `zod`, `@coach/`, `eval`, `Function(` in `packages/fitness/src/**`; the F01 suite is byte-identical across `NODE_ENV` unset/`development`/`test`/`production` and two `TZ` values (`UTC`, `Asia/Jakarta`) | QA source scan + environment matrix |
| AC-F01-8 | Package contract: `packages/fitness/package.json` declares no dependencies, `src/index.ts` is a barrel of relative re-exports with no `PACKAGE_NAME`, `src/index.test.ts` exists as the barrel test, `src/` contains exactly `config.ts`, `config.test.ts`, `index.ts`, `index.test.ts`, `vdot.ts`, `vdot.test.ts` (**6** files), and no module imports a node builtin, another workspace package or a Phase 2 dependency | QA guard (`tests/f01`) + manifest/source scan |
| AC-F01-9 | Root gates stay green after the card: `pnpm lint` 0, `pnpm typecheck` 0 with **8** `Done` lines, `pnpm test` 0 with `NODE_ENV` unset/`development`/`test`/`production`, `pnpm format:check` 0, `pnpm build` matches the pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7 entries / 347.71 KiB), `tests/f01`…`f07` unchanged apart from the authorized `tests/f01` adaptation (measured count reported, not predicted) | QA command table |

## Required Test Coverage
- happy path: the two Appendix C VDOT vectors plus the owner's half marathon composed with
  `21097.5`/`8542`.
- boundaries: the smallest accepted distance (1 m), a 400 m / 200 km pair, `time_s` = 1, the
  exact sanity ceilings (200 000 m, 604 800 s accepted; +1 rejected), a 2-hour half marathon and
  a 6-hour marathon.
- invalid input: `0`, negatives, `NaN`, `±Infinity`, non-numeric strings (via a cast in the test
  only), out-of-range values → `RangeError` with the value named.
- failure modes: no silent `NaN`; no `Infinity`; the error type is always `RangeError`.
- security/XSS: no strings are parsed, rendered or interpreted anywhere in the package; the
  function takes numbers only.
- privacy invariants: no network, no storage API, no `console.`, no clock, no randomness — the
  module cannot log or transmit training data (source scan).
- offline / 375 px: not applicable (no UI, no network).

## Test-Only Requirements (QA-owned, PM-confirmed in DR-39)
`tests/f01/workspace-contract.test.mjs` currently pins `packages/fitness` as a Phase 01
placeholder (the five `it`s in the `REQ-F01-7` loop: manifest contract, `tsconfig`,
`src/index.ts` === `export const PACKAGE_NAME = '@coach/fitness';\n`, the colocated
`PACKAGE_NAME` test, and `src` === exactly `index.ts` + `index.test.ts`). Those five retire for
`packages/fitness` only and are replaced — scoping-only, one package at a time, DR-14 item 3 /
DR-34 A pattern — by positive pinning in a `describe('packages/fitness — positive pinning')`
block:
1. manifest contract kept **and** dependency-free (no `dependencies`, no `devDependencies`,
   `scripts.typecheck === 'tsc --noEmit'`);
2. `tsconfig.json` extends `../../tsconfig.base.json` with `noEmit` and `include: ['src']`;
3. `src/index.ts` is a barrel: only relative re-export lines, no `PACKAGE_NAME`, no
   `zod`/`@coach/`/`node:` import;
4. `src/index.test.ts` exists as the barrel test;
5. the exact `src` file set — **6** files at F01 (`config.ts`, `config.test.ts`, `index.ts`,
   `index.test.ts`, `vdot.ts`, `vdot.test.ts`), extended to 8/10/12/14/16 by F02…F06;
6. no module under `src` imports another workspace package, a node builtin or a Phase 2
   dependency (relative imports only).

The other four still-placeholder packages (`planner`, `coach-engine`, `agent`, plus
`shared`/`storage` which already carry positive pinning) keep their current assertions
byte-identical. Nothing is deleted, skipped or loosened; `tests/f01` is expected to stay at its
measured count minus the five retired assertions plus the new ones — QA reports the **measured**
number and PM confirms the arithmetic at the gate.

## Risks / Notes
- The two Appendix C VDOT rows are the only external anchors; AC-F01-3's independent
  recomputation is what stops the implementation from overfitting to them.
- The formula is written exactly as §3.2 prints it (coefficients, signs, minutes-vs-seconds
  convention). `t` is **minutes** inside `pct` and `v` is **meters per minute** — the classic
  bug is feeding seconds into `pct`.
- `exp` of a large negative exponent underflows to `0` for long races; that is correct behavior
  (no `NaN`), and a 6-hour marathon case pins it.
- `FITNESS_CONFIG` is frozen with `as const` plus `Object.freeze` at every level; the deep-freeze
  assertion is in the colocated test so a later card cannot mutate it.
- The barrel stays small on purpose: later cards add their own names only, and the exact
  `src`/`index.ts` pins are extended feature by feature.
