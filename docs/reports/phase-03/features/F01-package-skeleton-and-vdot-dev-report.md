# F01 Developer Report

## Task
F01 — `packages/fitness` skeleton, the single `FITNESS_CONFIG` object, and `vdotFromResult`
(`docs/reports/phase-03/features/F01-package-skeleton-and-vdot.md`, REQ-F01-1 … REQ-F01-8,
AC-F01-1 … AC-F01-9).

Delivered: the placeholder package is now a real, dependency-free pure package — one frozen
threshold object (`FITNESS_CONFIG` + `FitnessConfig`), the Daniels-Gilbert VDOT from a race
result (§3.2), and a public barrel of relative re-exports with `PACKAGE_NAME` retired.
51 colocated Vitest tests (3 files) cover both Appendix C VDOT anchors, an independently
recomputed vector table, monotonicity, both sanity-bracket edges, the invalid-input/RangeError
matrix, no-NaN/no-Infinity behaviour and determinism.

## Files Changed
- `packages/fitness/src/config.ts` (new) — `FitnessConfig` interface + the single
  `FITNESS_CONFIG` object, frozen at every level (object and both arrays), types widened to
  `number` / `readonly number[]`.
- `packages/fitness/src/vdot.ts` (new) — `vdotFromResult(distance_m, time_s)` (§3.2 exactly),
  module-private `vo2OfVelocity` / `percentOfMax`, DR-18 guards.
- `packages/fitness/src/index.ts` (rewritten) — barrel: `export * from './config';` +
  `export * from './vdot';`. `PACKAGE_NAME` retired; no `import`, no `zod`, no `@coach/*`,
  no `node:*`.
- `packages/fitness/src/config.test.ts` (new) — 13 tests.
- `packages/fitness/src/vdot.test.ts` (new) — 34 tests.
- `packages/fitness/src/index.test.ts` (rewritten as the barrel test) — 4 tests; still names
  the retired `PACKAGE_NAME` and asserts it is absent (the QA positive-pinning pattern).
- `docs/reports/phase-03/features/F01-package-skeleton-and-vdot-dev-report.md` (this file).

Untouched, as the card requires: `packages/fitness/package.json`,
`packages/fitness/tsconfig.json`, `pnpm-lock.yaml`, every root config, `tests/**`, `apps/**`,
`.openidea/`, `.commandcode/taste/`. `git status --porcelain` shows only
`packages/fitness/src/{config,vdot,index}{,.test}.ts` from this card (the other modified paths
— `docs/reports/backlog.md`, `decisions.md`, `status.md`, `memory-bank/*`,
`.commandcode/taste/taste.md`, `.openidea/`, `docs/reports/phase-03/` — were already dirty /
untracked before the session started).

## How To Run
```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test                       # NODE_ENV unset / development / test / production (4 runs)
pnpm format:check
pnpm build

# this card's colocated suite only
pnpm vitest run --project packages/fitness
```

## Tests Added
`packages/fitness/src/vdot.test.ts` (34 tests)
- Appendix C anchors (AC-F01-1/2): `vdotFromResult(21097.5, 8542)` within ±0.05 of `29.72`
  (measured `29.7247719837805`), `vdotFromResult(42195, 14400)` within ±0.05 of `37.90`
  (measured `37.9043161808516`); plus "is not rounded" (`!== round2(vdot)`).
- Formula fidelity (AC-F01-3 shape, developer side): six further pairs recomputed
  independently from §3.2 with a separate script, including a 5K and a 10K case —
  5K 30:00 → 30.822, 5K 20:00 → 49.8062, 10K 1:00:00 → 32.2804, 400 m/60 s → 68.8662,
  half 2:00:00 → 36.4592, 6-hour marathon → 22.6846 (the `exp` underflow path), all ±0.05.
- Monotonicity (AC-F01-4): 5 faster times at a fixed 5000 m strictly raise the VDOT; 5 longer
  distances at a fixed 3600 s strictly raise the VDOT (strict `toBeGreaterThan` only, no
  hardcoded outputs).
- Accepted boundaries: 1 m in 1 s (5.212 ±0.05), 400 m/60 s, 5000 m in `time_s = 1`,
  the exact DR-18 ceilings `200_000` m / `604_800` s accepted **and not clamped** (the formula
  legitimately returns −1.1785 at walking pace), ceiling +1 rejected.
- Invalid input (AC-F01-6): `0`, `-1`, `NaN`, `±Infinity`, `200_001`, `604_801` in both
  argument positions → `RangeError`; message names the argument and the value
  (`/distance_m/`, `/received 0/`, `/received NaN/`, `/received 200001/`, `/time_s/`,
  `/received -1/`, `/received 604801/`); non-numeric strings `null`/`undefined`/`{}`/`[]`/
  `true`/`8542n` via a test-only cast → `RangeError`. Failure modes: a captured-error matrix
  proves every escape is `RangeError` and never `TypeError`; no accepted pair returns
  `NaN`/`Infinity`.
- Determinism (AC-F01-7): identical arguments return the identical `Number` (`Object.is`,
  5 repeats), and call order does not change results.

`packages/fitness/src/config.test.ts` (13 tests)
- Exact 15 keys/values (`toEqual` on the whole object) and the exact key set (`Object.keys`).
- Deep freeze (AC-F01-5): `Object.isFrozen` on the object and both arrays; scalar assignment,
  `push`, `sort`, element assignment and adding a key all throw `TypeError`, and the values are
  unchanged afterwards.
- Internal consistency: `bGoalRates` ascends and ends at `ambitiousMaxRate`; the four
  `predictionDistancesM` ascend and are 5000/10 000/21 097.5/42 195; `easySlow < easyFast <
  threshold < interval < repetition`; smoothing weights sum to 1 (`≤ Number.EPSILON`);
  bracket ordered; `bisectionIterations`/`baselineWindowWeeks` positive integers.
- Widened-type contract (DR-37): `{ ...FITNESS_CONFIG, ambitiousMaxRate: 0.2 }` typechecks as
  `FitnessConfig` and does not touch the frozen original; spreading `bGoalRates` yields a
  mutable array.

`packages/fitness/src/index.test.ts` (4 tests, rewritten barrel test)
- `FITNESS_CONFIG` and `vdotFromResult` are re-exported **by identity**; the config stays
  frozen through the barrel; `vdotFromResult.length === 2`; the Appendix A half marathon
  computes through the barrel; `Object.keys(barrel)` is exactly
  `['FITNESS_CONFIG', 'vdotFromResult']` and `'PACKAGE_NAME' in barrel` is `false`.

## Commands Run
| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 495ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (exit 0) | `> coach-app@0.0.0 lint …` / `> eslint .` (no problem reported) |
| `pnpm typecheck` | PASS (exit 0, **8** `Done` lines) | `apps/web typecheck: Done` / `packages/api…` — measured: `pnpm typecheck 2>&1 \| grep -c ": Done"` → `8` (agent, api, coach-engine, fitness, planner, shared, storage, web) |
| `env -u NODE_ENV pnpm test` | PASS (exit 0) | `Test Files  51 passed (51)` / `Tests  1190 passed (1190)` |
| `NODE_ENV=development pnpm test` | PASS (exit 0) | `Test Files  51 passed (51)` / `Tests  1190 passed (1190)` |
| `NODE_ENV=test pnpm test` | PASS (exit 0) | `Test Files  51 passed (51)` / `Tests  1190 passed (1190)` |
| `NODE_ENV=production pnpm test` | PASS (exit 0) | `Test Files  51 passed (51)` / `Tests  1190 passed (1190)` |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0), pinned baseline | `dist/index.html 0.57 kB │ gzip: 0.34 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB │ gzip: 2.29 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache  7 entries (347.71 KiB)` / `Done` |
| `pnpm vitest run --project packages/fitness` | PASS | `src/config.test.ts (13 tests)`, `src/index.test.ts (4 tests)`, `src/vdot.test.ts (34 tests)` → `Tests  51 passed (51)` |
| `node --test tests/f02…f07/*.test.mjs` | PASS, unchanged | f02 `38/38`, f03 `76/76`, f04 `121/121`, f05 `89/89`, f06 `56/56`, f07 `56/56`, zero `not ok` |
| `node --test tests/phase-02/*/*.test.mjs` | PASS | `# tests 264` / `# pass 264` / `# fail 0`, zero `not ok` |
| `node --test tests/f01/*.test.mjs` | **RED BY DESIGN** (expected, QA-owned) | `not ok 9 - REQ-F01-7 placeholder packages` / `# tests 76` / `# pass 74` / `# fail 2` — see Known Gaps 1 |
| Source scan over `packages/fitness/src/**` (purity) | PASS | no `Date.now`, `new Date`, `Date.parse`, `Math.random`, `crypto`, `fetch`, `XMLHttpRequest`, `console.`, `process`, `node:`, `zod`, `@coach/`, `eval(`, `Function(` — the only hit is the string `'@coach/fitness public barrel'` in `index.test.ts` (a test title, not an import) |

Root `pnpm test` arithmetic: baseline 49 files / 1140 tests → now **51 files / 1190 tests**
(+2 files = `config.test.ts`, `vdot.test.ts`; +50 tests = 51 new fitness tests − 1 retired
placeholder test). Measured, not predicted.

## Assumptions
1. **`FITNESS_CONFIG` freeze form.** The card allows `as const` *plus* `Object.freeze`; `as const`
   would contradict the contract's widened declared type (`number`, `readonly number[]`), so the
   object is declared `Object.freeze<FitnessConfig>({ … })` with `Object.freeze` on both arrays.
   Runtime freezing at every level is asserted (AC-F01-5); the declared type stays wide enough
   for `{ ...FITNESS_CONFIG, ambitiousMaxRate: 0.2 }` to typecheck (pinned in the config test).
2. **Numeric-literal spelling.** `-4.6` (not `-4.60`) and `0.3`/`0.1`/`0.2` (not `0.30`/`0.10`,
   matching the plan's code block) — identical values, Prettier-stable. `200_000` / `604_800`
   use numeric separators.
3. **Guard order** is non-finite → non-positive → ceiling, so `-Infinity`/`NaN` report
   "finite number" while still naming the argument and the printed value. Messages are
   `Expected <arg> to be … , received <value>` (numbers only — no free text, no interpolation
   of untrusted strings).
4. **No clamp at the sanity ceilings.** `vdotFromResult(200_000, 604_800)` returns the
   formula's own value (−1.1785) rather than throwing or clamping: REQ-F01-4 only forbids
   `NaN`/`Infinity`, and DR-37 forbids a silent clamp. Pinned by a test so the behaviour is
   deliberate, not accidental.
5. **`vdotFromResult` has no config seam.** It reads no threshold from `FITNESS_CONFIG`; the
   DR-18 bounds are module-private constants (the card's `FITNESS_CONFIG` key list contains no
   sanity bound). Every other Phase 3 threshold is in the config.
6. **Private helpers stay private** (`vo2OfVelocity`, `percentOfMax`), as the contract requires;
   the barrel test pins the runtime surface as exactly two symbols, so a later leak fails.

## Known Gaps
1. **`tests/f01/workspace-contract.test.mjs` is red by design — QA-owned adaptation, not a
   defect.** `packages/fitness` is still listed in the Phase 01 placeholder loop
   (`PLACEHOLDER_PACKAGES` at line 215), so 2 of its 5 assertions now fail; the measured failure
   set is exactly:
   - `src/index.ts exports only PACKAGE_NAME and imports nothing` (the file is a barrel now);
   - `src contains exactly index.ts and index.test.ts` (the set is now 6 files).
   The other three placeholder assertions still pass (`package.json` contract, `tsconfig`,
   "colocated test asserts PACKAGE_NAME" — `index.test.ts` deliberately still names the retired
   symbol, per the `packages/shared` / `packages/storage` precedent). Measured:
   `# tests 76 / # pass 74 / # fail 2`, `not ok 9 - REQ-F01-7 placeholder packages`.
   The card's §"Test-Only Requirements" (and DR-39) authorize QA to retire those five
   assertions for `packages/fitness` only and replace them with the 6 positive-pinning `it`s
   (expected 75 − 5 + 6 = **76** `tests/f01` tests). I did not touch `tests/**` (DR-10 rule 1 /
   DR-14 item 5) and stopped here as the workflow requires. `tests/f02`…`f07` and
   `tests/phase-02` are green and unchanged (measured above).
2. **QA source-scan guidance for AC-F01-5 (flag, not a defect).** The §3.2 **formula
   coefficient `0.8`** in `vdot.ts` (the `pct(t)` intercept, plus its restatement in the
   function's doc comment) is matched by a bare `/\b8\b/` pattern, and `0.8` is not a threshold
   literal. Every other scanned token is absent outside `config.ts`: no `0.15`, `0.3`, `0.59`,
   `0.74`, `0.88`, `0.98`, `1.05`, `0.7`, `200` (`200_000` uses a separator, so `\b200\b` does
   not match) — measured with
   `0\.15|0\.3[^0-9]|0\.59|0\.74|0\.88|0\.98|1\.05|0\.7[^0-9]|\b200\b|\b8\b` over
   `packages/fitness/src/**` excluding test files. Suggested scoping: exclude a digit preceded
   by `.` (e.g. `(?<![.\d])8(?![\d.])`) or exempt the §3.2 coefficient block, per the card's own
   wording "as a threshold literal". I kept `0.8` written exactly as §3.2 prints it rather than
   disguising the literal.
3. **Test-only casts.** `config.test.ts` uses `as unknown as {…}` / `Record<string, unknown>` to
   attempt mutation of the frozen object, and `vdot.test.ts` casts the non-numeric table
   (`'8542' as unknown as number`, `unknown` pairs) — required to test the runtime guards from
   TypeScript. No `any` anywhere in the package (`pnpm lint` with
   `@typescript-eslint/no-explicit-any: error` is clean).
4. **Not in this card** (per Scope Out, untouched): `equivalentTime`, `trainingPaces`,
   `selectBaselineVdot`, `smoothVdot`, `feasibility`, `volumeReadiness`, the structural input
   types (`RunResultLike`, `VolumeReadiness*`), and the QA acceptance suites
   (`tests/phase-03/f01-*/**`, `tests/phase-03/vitest.config.ts`).
5. **No UI/network/storage/security surface**: the package parses no text, renders no markup,
   performs no I/O and holds no state, so the 375 px / offline / XSS checks are not applicable;
   test data is synthetic (Appendix A/C values only).

## Safety-Critical Code To Review
- **Input guards in `packages/fitness/src/vdot.ts` (`assertDistance`, `assertTime`,
  `vdotFromResult`'s finite-result check)** — this is the package's only validation boundary
  and it is **flagged for QA** (AGENTS.md rule 13). Adversarial/property coverage shipped:
  the full invalid matrix in both argument positions (0, negatives, `NaN`, `±Infinity`,
  ceilings+1, non-numeric strings, `null`/`undefined`/objects/arrays/booleans/`bigint`), a
  captured-error assertion that the error class is always `RangeError` (and never
  `TypeError`), a "never returns `NaN`/`Infinity`" grid over the bracket edges, and the exact
  DR-18 ceilings accepted on both sides. Please verify independently: (a) `distance_m <= 0`
  still rejects `-0` and `Number.MIN_VALUE`-scale values; (b) the ceilings are inclusive
  (`200_000`/`604_800` accepted, `+1` rejected); (c) the messages name the argument and the
  value; (d) `vdotFromResult(1, 604_800)` and `vdotFromResult(200_000, 1)` both stay finite.
- **`FITNESS_CONFIG` deep freeze** — the single source of Phase 3 thresholds; the runtime
  freeze at both array levels is the only thing preventing a later card from mutating a
  threshold in place. Review the four freeze tests (scalar, array push/sort/element, new key).
- **Purity boundary** — `vdotFromResult` must stay clock-, TZ-, locale- and randomness-free so
  later phases can trust bit-identical output. Review the measured source scan in the table
  above and the determinism tests (`Object.is` across repeats and call orders).
