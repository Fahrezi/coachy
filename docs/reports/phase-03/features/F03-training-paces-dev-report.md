# F03 Developer Report — `trainingPaces(vdot)`

## Task

F03 — `trainingPaces(vdot)`: the six derived paces in seconds per kilometre
(`docs/reports/phase-03/features/F03-training-paces.md`), Phase 3 §3.2 / §3.3b / Appendix C
rows 3 and 6.

Implemented to the card's exact Interface Contract: `TrainingPaces` with the six contracted
fields in order, `trainingPaces(vdot)`, the two barrel re-exports (value + type) and the single
additive `'trainingPaces'` name in the developer-owned `src/index.test.ts` exact runtime-surface
array. Root gates (`install --frozen-lockfile`, `lint`, `typecheck` **8** `Done`, `test` ×4
`NODE_ENV`, `format:check`, `build`) are all green. The QA-owned point-in-time pins the card
names are red **as expected** and were not edited (known gaps below); a read-only triage also
found one extra QA-owned barrel-line regex in three earlier QA files that does not yet admit
`export type { … } from './paces'` (known gaps 1-2).

## Files Changed

| File | Change |
|---|---|
| `packages/fitness/src/paces.ts` | **new** (138 lines) — `TrainingPaces`, `trainingPaces`, module-private `paceAtFraction` / `velocityForVo2` / `paceFromVelocity` / `marathonPace` / `roundHalfUp` / `assertWholePace` / `assertVdot` |
| `packages/fitness/src/paces.test.ts` | **new** (302 lines) — **28** colocated Vitest tests |
| `packages/fitness/src/index.ts` | **+2 lines** — `export { trainingPaces } from './paces';` and `export type { TrainingPaces } from './paces';` (card Interface Contract form) |
| `packages/fitness/src/index.test.ts` | **+1 line** — `'trainingPaces'` added to the exact runtime-surface array (now four names; additive only per DR-41 A / card Allowed Files) |
| `docs/reports/phase-03/features/F03-training-paces-dev-report.md` | this report |

Not touched: every other `packages/fitness/src/*` file, `packages/fitness/package.json`,
`packages/fitness/tsconfig.json`, `pnpm-lock.yaml`, `tests/**` (QA-owned), root configs/scripts,
PM docs/memory-bank, `.openidea/`, `.commandcode/`, specs, `.env`. No git commit/push/rebase,
deploy or secret command was run.

### Implementation notes (requirement by requirement)

- **REQ-F03-1** — `packages/fitness/src/paces.ts` exports the `TrainingPaces` interface and
  `trainingPaces(vdot: number): TrainingPaces`. The returned object has exactly the six keys in
  the contracted order (`easySlow`, `easyFast`, `marathon`, `threshold`, `interval`,
  `repetition`), no extras; every field is a whole number (`Math.floor(x + 0.5)`, half-up) with a
  `>= 1` guard (`assertWholePace`).
- **REQ-F03-2** — the four fraction-based paces solve the §3.2 quadratic
  `0.000104*v^2 + 0.182258*v - (4.60 + fraction * vdot) = 0` for its positive root
  (`(-b + sqrt(b² - 4ac)) / 2a` with `a = 0.000104`, `b = 0.182258`, `c = -4.6 - fraction * vdot`)
  and convert with `1000 / v * 60`, rounded half-up. Fractions are read only from
  `FITNESS_CONFIG` (`easySlowFraction`, `easyFastFraction`, `thresholdFraction`,
  `intervalFraction`, `repetitionFraction`); the §3.2 coefficients, the `1000`/`60` conversion
  and the 42.195 km marathon distance live in named local constants, not inline in expressions.
- **REQ-F03-3** — `easySlow` is the 59 % end (larger s/km), `easyFast` the 74 % end (smaller
  s/km); Appendix C's `fast-slow` print order is matched (tests assert `easyFast < easySlow` on
  both Appendix rows and the measured owner VDOT).
- **REQ-F03-4** — `marathon = roundHalfUp(equivalentTime(vdot, 42_195) / 42.195)`; F02's
  `equivalentTime` is imported and called, never a second bisection. `MARATHON_DISTANCE_KM` is
  derived from `MARATHON_DISTANCE_M / METERS_PER_KM` (one constant, not two literals).
- **REQ-F03-5** — `assertVdot` rejects non-finite (`NaN`, `±Infinity`, non-number casts) and
  `vdot <= 0` with `RangeError` naming `vdot` and the offending value. Derived-pace guards also
  throw `RangeError` (never return `0`, `NaN`, `Infinity` or a clamp) for extreme finite VDOTs
  whose velocity/pace falls outside a positive whole s/km (e.g. `Number.MAX_VALUE`, `1e21`).
- **REQ-F03-6** — imports only `./config` and `./equivalent-time` (relative); no `any`, no
  clock, no randomness, no I/O, no ambient env/TZ/locale; no threshold literal in the module
  (fractions via `FITNESS_CONFIG`; conversion/marathon distance/quadratic coefficients as named
  module-private constants); one `paceFromVelocity` helper owns the `1000 / v * 60` conversion
  and one `roundHalfUp` owns the rounding.
- **REQ-F03-7** — `src/index.ts` re-exports `trainingPaces` and `TrainingPaces` exactly as the
  card Interface Contract shows.
- **REQ-F03-8** — colocated `src/paces.test.ts` covers the Appendix rows, §3.3b composition,
  ordering, monotonicity, boundaries, invalid input, failure modes and determinism.

## How To Run

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck                     # expect 8 "typecheck: Done" lines
pnpm test                          # 53 files / 1275 tests expected
NODE_ENV=development pnpm test
NODE_ENV=test pnpm test
NODE_ENV=production pnpm test
pnpm format:check
pnpm build                         # pinned baseline

# F03 in isolation
pnpm vitest run packages/fitness/src/paces.test.ts
pnpm vitest run --project packages/fitness
```

## Tests Added

`packages/fitness/src/paces.test.ts` — **28 tests** (measured), all green:

| Group | Coverage |
|---|---|
| Appendix C rows 3 and 6 | `trainingPaces(29.7)` and `trainingPaces(37.9)` checked field-by-field against the printed `m:ss` values (`7:23-8:46`, `6:55`, `6:27`, `5:55`, `5:36`; `6:06-7:17`, `5:41`, `5:19`, `4:53`, `4:37`) each within **±2 s/km inclusive**, exact contracted key order, all integers; `easyFast < easySlow` on both rows |
| §3.3b composition | owner VDOT from `vdotFromResult(21 097.5, 8542)` is `29.72 ± 0.05`; its easy range `7:23-8:46`, marathon `6:55` and threshold `6:27` each ±2 s/km with `easyFast < easySlow` |
| Ordering / shape invariant (AC-F03-4) | VDOT grid `{15, 20, 29.7, 37.9, 50, 70}`: strictly `easySlow > easyFast > marathon > threshold > interval > repetition`, all six positive integers, exactly the six keys in order |
| Monotonicity (AC-F03-5) | `trainingPaces(40)` strictly faster than `trainingPaces(30)` in all six fields |
| Boundaries | low VDOT 15 and high VDOT 80: six ordered positive integers; interval at VDOT 29.7 is `355–356` s/km (half-up band from the card's required coverage) |
| Invalid input (AC-F03-6) | `0`, `-1`, `NaN`, `±Infinity` → `RangeError` naming `vdot` and the received value, no `TypeError`; non-number casts (`'29.7'`, `null`, `undefined`, `{}`, `[]`, `true`, `42n`) → `RangeError`; extreme finite VDOTs (`Number.MAX_VALUE`, `1e21`) → `RangeError` (not `0`/`NaN`/`Infinity`) |
| Failure modes | nothing but `RangeError` escapes for invalid inputs; grid sweep asserts no `NaN`, no `Infinity`, no non-integer and no non-positive pace |
| Determinism / purity runtime half (AC-F03-7) | contracted arity `1`; identical `Number` values on repeat calls; order-independent calls; fresh object per call; two runs across grid byte-identical (`toEqual`) |

No test is skipped, focused or `todo`; every expectation is an Appendix/Card number or a
structural invariant (no expected vector is copied from the implementation output).

## Commands Run

Environment: macOS, Node **v22.19.0**, pnpm **10.18.0**, branch `phase-03-fitness-model`, all
commands from the repo root, **working-tree evidence** (F03 is uncommitted — Known Gaps 3).
Ambient shell `NODE_ENV` was set to `production`; all four environments were run explicitly.

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | **PASS** (exit 0) | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 484ms using pnpm v10.18.0` (no dependency change) |
| `pnpm lint` | **PASS** (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | **PASS** (exit 0), **8** `Done` | `packages/fitness typecheck: Done` / `apps/web typecheck: Done` / `packages/storage typecheck: Done` / `packages/shared typecheck: Done`; `pnpm typecheck 2>&1 \| grep -c "typecheck: Done"` → **`8`** |
| `env -u NODE_ENV pnpm test` | **PASS** (exit 0) | `Test Files  53 passed (53)` / `Tests  1275 passed (1275)` |
| `NODE_ENV=development pnpm test` | **PASS** (exit 0) | `Test Files  53 passed (53)` / `Tests  1275 passed (1275)` |
| `NODE_ENV=test pnpm test` | **PASS** (exit 0) | `Test Files  53 passed (53)` / `Tests  1275 passed (1275)` |
| `NODE_ENV=production pnpm test` | **PASS** (exit 0) | `Test Files  53 passed (53)` / `Tests  1275 passed (1275)` |
| `pnpm format:check` | **PASS** (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | **PASS** (exit 0) = pinned baseline | `dist/index.html 0.57 kB │ gzip: 0.34 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB │ gzip: 2.29 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache  7 entries (347.71 KiB)` / `Done` |
| `pnpm vitest run packages/fitness/src/paces.test.ts packages/fitness/src/index.test.ts` | **PASS** 32/32 | `✓ \|packages/fitness\| src/index.test.ts (4 tests)` / `✓ \|packages/fitness\| src/paces.test.ts (28 tests)` / `Tests  32 passed (32)` |
| `ls packages/fitness/src` | **10 files** | `config.test.ts`, `config.ts`, `equivalent-time.test.ts`, `equivalent-time.ts`, `index.test.ts`, `index.ts`, `paces.test.ts`, `paces.ts`, `vdot.test.ts`, `vdot.ts` |
| `git diff --stat -- packages/fitness` | tracked edits only | `packages/fitness/src/index.test.ts \| 1 +` / `packages/fitness/src/index.ts \| 2 ++` / `2 files changed, 3 insertions(+)` (the two new files are untracked additions) |

Root `pnpm test` arithmetic: F02 baseline **52 files / 1247 tests** → now **53 files / 1275
tests** (+1 file / +28 tests = `paces.test.ts`; no existing test removed).

Read-only QA triage (evidence only; nothing under `tests/**` edited):

| Command | Measured |
|---|---|
| `node --test tests/f01/*.test.mjs` | `# tests 77` / `# pass 75` / `# fail 2` — both failures are the expected QA-owned `packages/fitness` pins: exact `src` set **8 → 10**, and the barrel-line regex rejecting `export type { TrainingPaces } from './paces';` |
| `node --test tests/phase-03/f01-package-skeleton-and-vdot/f01-package-contract.test.mjs tests/phase-03/f02-equivalent-time/f02-package-contract.test.mjs` | `# tests 33` / `# pass 29` / `# fail 4` — `F01_SRC_FILES` and `F02_SRC_FILES` exact sets **8 → 10** (2 failures) and both barrels' "only re-exports relative modules" regex rejecting the `export type` line (2 failures) |
| `pnpm vitest run --config tests/phase-03/vitest.config.ts` | `Test Files  2 failed \| 13 passed (15)` / `Tests  2 failed \| 275 passed (277)` — only the two exact runtime-surface array pins (`f01-barrel.acceptance.test.ts:21`, `f02-barrel.acceptance.test.ts:20`) need `'trainingPaces'` |
| `node --test tests/phase-03/f01-package-skeleton-and-vdot/f01-source-scan.test.mjs tests/phase-03/f02-equivalent-time/f02-source-scan.test.mjs` | `# tests 29` / `# pass 29` / `# fail 0` — existing threshold/purity source scans pass unchanged with the new modules |

## Assumptions

1. **Module-private constants hold the §3.2 coefficients and conversions.** `VO2_INTERCEPT`
   (`-4.6`), `VO2_LINEAR` (`0.182258`), `VO2_QUADRATIC` (`0.000104`), `METERS_PER_KM` (`1000`),
   `SECONDS_PER_MINUTE` (`60`), `MARATHON_DISTANCE_M` (`42_195`), derived
   `MARATHON_DISTANCE_KM` (`42.195`) and `MIN_PACE_SEC_PER_KM` (`1`) are named module-private
   local constants; the six **fractions** come from `FITNESS_CONFIG` only (no threshold literal is
   repeated). REQ-F03-6 allows the 42.195 distance and `1000/60` conversion to live in a named
   local constant.
2. **Round half-up is `Math.floor(value + 0.5)`** for the positive pace values (the same rule
   F01/F02 use); at VDOT 29.7 this makes interval `356` and repetition `337` where the Appendix
   prints `5:55` / `5:36` — within the 2 s/km tolerance, and the rounding rule was not tuned to
   printed strings (card §Risks / Notes).
3. **Extreme finite VDOTs are rejected rather than clamped.** For a finite positive VDOT so high
   that the solved velocity overflows or the derived pace rounds below `1` s/km (e.g.
   `Number.MAX_VALUE`, `1e21`), `assertWholePace` / the velocity guard throws `RangeError` naming
   `vdot` and the value. This preserves REQ-F03-1's `>= 1` integer invariant and DR-37's "never
   `NaN`, never `Infinity`, never a silent clamp" on inputs the card's listed invalid table does
   not enumerate.
4. **Very low VDOTs still rely on F02's bracket.** If a positive VDOT's marathon equivalent falls
   outside `equivalentTime`'s bracket, the F02 `RangeError` propagates unchanged (card §Risks
   notes this is the correct propagation, not swallowed). The grid starts at VDOT 15.
5. **Marathon pace uses the configured/derived distance constant, not a `FITNESS_CONFIG` array
   index.** `MARATHON_DISTANCE_M = 42_195` matches `FITNESS_CONFIG.predictionDistancesM[3]`; a
   direct index read would be fragile and the card explicitly permits a named local constant.
6. **Result object is fresh per call and key order is the contract order.** No shared mutable
   state, no caching; `Object.keys` is pinned in the colocated tests and the runtime barrel pin
   gains only the single name `'trainingPaces'` (the `TrainingPaces` type is erased at runtime).

## Known Gaps

1. **QA-owned `src`-set pins are red as designed (card-named, no developer action):**
   `tests/f01/workspace-contract.test.mjs` (8 → **10** files),
   `tests/phase-03/f01-.../f01-package-contract.test.mjs` `F01_SRC_FILES` (8 → **10**) and
   `tests/phase-03/f02-.../f02-package-contract.test.mjs` `F02_SRC_FILES` (8 → **10**, including
   its `length === 8` assertion) — all measured red in the read-only triage above. The developer
   did not edit `tests/**` (DR-10 rule 1 / DR-14 item 5).
2. **QA-owned barrel-line regex needs a scoped additive extension for the card's mandated
   `export type` line.** The card's Interface Contract requires
   `export type { TrainingPaces } from './paces';` in `src/index.ts`. Three existing QA-owned
   assertions use the narrow line regex
   `/^export\s+(?:\*(?:\s+as\s+\w+)?|\{[^}]*\})\s+from\s+['"]\.\/[\w./-]+['"];?$/`, which matches
   `export *`, `export { … }` and value re-exports but not `export type { … } from …`:
   `tests/f01/workspace-contract.test.mjs:308` (fitness positive block),
   `tests/phase-03/f01-.../f01-package-contract.test.mjs:116` and
   `tests/phase-03/f02-.../f02-package-contract.test.mjs:129`. Measured consequence: the two
   extra `not ok` lines in the read-only triage above (part of the 2/77 and 4/33 failures). The
   card's QA-owned line names these files for additive extension of the exact pins (DR-42 D);
   QA should extend the barrel-line regex **additively** to admit type-only relative re-exports
   (e.g. an optional `type\s+` alternative while keeping every other rule and the no-external
   import / no-`PACKAGE_NAME` pins), not delete or loosen the barrel-shape rule. This is a
   QA-owned point-in-time guard adaptation, not an implementation defect; no developer edit to
   `tests/**` was made. QA/PM should confirm the exact regex wording at the F03 gate.
3. **F03 is uncommitted** — every number above is working-tree evidence (same class as
   `B-03-04`); the orchestrator owns the commit and QA's fresh-clone re-check.
4. **No colocated test exercises the type-level barrel export** (`TrainingPaces` is erased at
   runtime); `pnpm typecheck` compiles the `export type` line and QA owns the formal barrel
   surface/type checks. The developer-owned `index.test.ts` change is limited to the single
   additive runtime name per Allowed Files.
5. **Not in scope and untouched:** pace formatting/parsing (`packages/shared` F02), pace
   adjustment / tokens / HR check / zone models / seventh pace (Phase 4/9), README refresh
   (`B-03-01`), `predictedTimes`, Riegel, storage/UI/network.

## Safety-Critical Code To Review

- **Input and arithmetic guards (flagged for QA property/adversarial testing).** `assertVdot`
  rejects non-finite/non-positive/non-number input with `RangeError` naming `vdot` and the
  received value; `paceAtFraction` rejects non-finite/non-positive velocity; `assertWholePace`
  rejects non-integer or `< 1` derived paces, including extreme finite VDOT overflow cases
  (`Number.MAX_VALUE`, `1e21`). No path returns `NaN`, `Infinity`, `0` or a clamped value, and no
  non-`RangeError` escapes from invalid input (colocated tests pin the class and message). QA
  should add randomized/adversarial VDOT sweeps (tiny positive, huge finite, subnormal, seeded
  grid), assert every accepted result is six positive whole integers in strict descending order,
  and verify `RangeError` rather than a fallback at the extremes.
- **Fraction and conversion single-sourcing.** The six fractions come only from
  `FITNESS_CONFIG`; `1000/v*60` is written once in `paceFromVelocity`; `roundHalfUp` is written
  once and used by both fraction and marathon paces; marathon pace calls F02's `equivalentTime`
  and contains no bisection or duplicate `vdotFromResult` formula. A regression that duplicates a
  fraction, inverts `easySlow`/`easyFast`, or introduces a second conversion/rounding rule should
  be caught by the colocated ordering/Appendix tests and the QA source scan.
- **Determinism and purity.** No clock, randomness, I/O, storage, network, `console`, ambient
  env/TZ/locale read or `any`; numeric arguments only, so no untrusted text is parsed or rendered.
  Output is deterministic across repeats, call order and the four `NODE_ENV` environments; the
  existing F01/F02 purity scans pass over the new modules.
- **Privacy/security surface: none.** Numbers in, six numbers out; no DOM, no storage, no
  network, no logging, no free text. Synthetic Appendix C values only; no real health data.
