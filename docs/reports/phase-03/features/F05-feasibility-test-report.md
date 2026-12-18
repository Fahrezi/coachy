# F05 Test Report — `feasibility`

## Scope

F05 — goal VDOT, needed rate, label and the B-goal table
(`docs/reports/phase-03/features/F05-feasibility.md`), Phase 3 §3.3 / §3.3b /
Appendix A / Appendix C rows 8-9, DR-37 / DR-38 items 1-2 / DR-39 / DR-41 A forward rule.
Independent QA acceptance suites written from the card and acceptance criteria first
(`tests/phase-03/f05-feasibility/**`), then the implementation was read for coverage gaps;
authorized point-in-time pin adaptations applied afterwards. No production, config, PM doc,
`.openidea/` or `.commandcode/` file was edited by QA.

## Environment

- clean clone: no (working tree on `phase-03-fitness-model`, HEAD `7683733 phase-03: baseline
  VDOT selection and smoothing [F04]`; F05 is uncommitted working-tree evidence, same class as
  `B-03-08`)
- Node v22.19.0, pnpm 10.18.0, macOS; commands from the repo root; no network used by tests;
  test data synthetic (Appendix A/C numbers only); no secret/deploy/git command run.
- QA files added: `tests/phase-03/f05-feasibility/` — 8 Vitest files + 1 oracle +
  2 type-probe fixtures + 3 `node --test` guards (100 Vitest tests + 38 node tests = **138**).

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F05-1 owner acceptance | `f05-goal.acceptance.test.ts` + `f05-package-contract.test.mjs` vector/barrel; `pnpm vitest run --config tests/phase-03/vitest.config.ts f05-` | PASS | `feasibility(vdotFromResult(21097.5, 8542), 42195, 14400, 30)` → `label === 'ambitious'`, `goalVdot = 37.904316…` (Δ 0.004 from 37.90, ≤ 0.05), `neededGain = 8.179544…` (Δ 0.00046 from 8.18, ≤ 0.1), `neededRate = 0.272651…` (Δ 0.00005 from 0.2727, ≤ 0.002), 5 rows with `ratePerWeek` exactly `[0.1,0.15,0.2,0.25,0.3]`; exact key orders; second easy goal `feasibility(v0, 10000, 3780, 12)` → `realistic` (rate 0.0615) |
| AC-F05-2 Appendix C row 8 / §3.3b table | `f05-bgoal-table.acceptance.test.ts` | PASS | Composed from measured `v0 = 29.72477198378049`: marathon column **16223 / 15647 / 15113 / 14615 / 14149** (Δ 0 s, ±1 s); `vdotAfterWeeks` **32.7248 / 34.2248 / 35.7248 / 37.2248 / 38.7248** (Δ ≤ 0.025 from 32.7/34.2/35.7/37.2/38.7); §3.3b half 7886/7595/7325/7074/6840, 10K 3559/3426/3304/3190/3085, 5K 1712/1649/1591/1537/1486 all Δ 0 s; all positive whole integers, `marathon > half > tenK > fiveK`; times `=== equivalentTime(vdotAfterWeeks, d)`; table independent of the goal (3 goals share it); 12-week table has 5 rows and lower `vdotAfterWeeks` / slower marathon |
| AC-F05-3 label boundaries (DR-38 item 2) | `f05-label-boundaries.acceptance.test.ts` (engineered fixture: `goalVdot = vdotFromResult(42195,14400)`, `currentVdot = goalVdot - gain`, 10 weeks) | PASS | Fixture arithmetic asserted first: rate exactly `0.15` → `'realistic'`; `0.1500000012` (rounds to `0.15` at 2 dp) → `'ambitious'` (proves unrounded comparison); `0.150001` → `'ambitious'`; exactly `0.30` → `'ambitious'`; `0.30001` → `'unlikely'`; `neededGain === 0` → `neededRate === 0` + `'realistic'`; `weeksAvailable === 1` → rate 8.18 `'unlikely'`; 12 vs 30 weeks keeps gain, rate 0.6816 vs 0.2727, `'unlikely'` vs `'ambitious'` |
| AC-F05-4 goal slower than current | `f05-label-boundaries.acceptance.test.ts` | PASS | `feasibility(v0, 5000, 2400, 30)` → `neededGain < 0` (`−8.048`), `neededRate < 0`, `label === 'realistic'`, no throw, 5 finite rows with positive ordered times; `feasibility(70, 42195, 36000, 1)` → gain `< −10`, still `'realistic'`; `goalVdot === vdotFromResult(5000,2400)` |
| AC-F05-5 config override | `f05-config-override.acceptance.test.ts` | PASS | `{...FITNESS_CONFIG, realisticMaxRate: 0.3, ambitiousMaxRate: 0.3}` → `'realistic'`; `{...FITNESS_CONFIG, ambitiousMaxRate: 0.2}` → `'unlikely'`; `{...FITNESS_CONFIG, bGoalRates: [0.1, 0.2]}` → exactly 2 rows `[0.1, 0.2]`; `goalVdot`/`neededGain`/`neededRate` identical (exact `toBe`) in all three and equal to the default; custom `[0.05, 0.35]` maps all four distances; `null` cast and explicit `undefined` fall back to `FITNESS_CONFIG`; deep-frozen config unchanged; override does not leak to the next call |
| AC-F05-6 invalid input | `f05-invalid-input.acceptance.test.ts` | PASS | `weeksAvailable` `0/-1/1.5/NaN/2.5/-0.5/+Infinity/-0`; `currentVdot` `0/-1/NaN/±Infinity`; `goalDistance` `0/-1/200001/NaN/+Infinity/1e9`; `goalTime` `0/-1/604801/NaN/+Infinity` → all `RangeError` whose message contains the argument name and `String(value)`; accepted endpoints `1 m`, `200000 m`, `604800 s`, `weeksAvailable 1` do not throw; valid grid (incl. 1 m/1 s, 200 km/48 h) yields only finite numbers and positive integer times; script-payload/`null`/`undefined`/boolean casts in all four numeric positions throw `RangeError` (no execution, no return) |
| AC-F05-7 determinism / purity / no UI text | `f05-determinism.acceptance.test.ts`, `f05-source-scan.test.mjs`, `f05-environment-matrix.test.mjs`, `f05-property.acceptance.test.ts` | PASS | Two calls deep-equal + JSON byte-identical, fresh objects/rows; mutation of a returned result does not affect later calls; frozen inputs unchanged; **source scan** (`feasibility.ts`): imports only `./config`, `./vdot`, `./equivalent-time` (no dynamic import), calls `vdotFromResult`/`equivalentTime`, reads all config keys, no threshold literal (`0.15/0.3/0.1/0.2/0.25` patterns with positive+negative controls), no rate-list array literal, **only the three label ids as quoted literals** (with bite control), templates only inside `throw new RangeError`, no formatting stringifiers; purity scan over all **14** src files (no clock/random/I/O/storage/`console`/`process`/`node:`/`zod`/`@coach`/`eval`/`Function`/`any`/`while`, 24 patterns each with a bite sample); **8/8** `NODE_ENV` (unset/development/test/production) × `TZ` (`UTC`/`Europe/Berlin`) child processes byte-identical with env echo anti-vacuity; values unchanged (owner ambitious, boundaries, negative, zero gain, overrides, 7 `RangeError`s) |
| AC-F05-8 barrel + package contract + root gates | `f05-barrel.acceptance.test.ts`, `f05-package-contract.test.mjs`, root gate commands | PASS | Barrel runtime surface exactly `['FITNESS_CONFIG','equivalentTime','feasibility','selectBaselineVdot','smoothVdot','trainingPaces','vdotFromResult']`, `feasibility` identity + arity 4, three F05 types erased, `PACKAGE_NAME` retired; `packages/fitness/src` exactly **14** flat files; barrel re-exports one value + one typed line for `./feasibility` alongside all earlier modules; `index.test.ts` exact seven-name `toEqual` set (types absent); `tsc --strict` positive probe (types + override config) exit 0, negative probe (bad union/string weeks) fails with `error TS`; dependency-free manifest/tsconfig, lockfile importer `{}`; root gates table below |

## Required coverage (card §"Required Test Coverage")

- Happy path: owner goal (ambitious) + easy 10K goal (realistic) — `f05-goal`.
- Boundaries: four label boundaries + `weeksAvailable === 1` + 12 vs 30 weeks +
  exact accepted endpoints (`1 m`, `200 000 m`, `604 800 s`) — `f05-label-boundaries`,
  `f05-invalid-input`.
- Invalid input: full AC-F05-6 guard list plus non-finite/negative neighbours — `f05-invalid-input`.
- Failure modes: no `NaN`/`Infinity` on valid grid/endpoints; no division by zero;
  `null`/`undefined` config fallback — `f05-invalid-input`, `f05-config-override`,
  `f05-determinism`.
- Security/XSS: output contains numbers + one enum id only (recursive leaf check);
  script payloads in all four numeric positions throw `RangeError` without execution —
  `f05-goal`, `f05-invalid-input`.
- Privacy invariants: no network, no storage, no `console.`, no clock, no `process` —
  source scan over every file in `packages/fitness/src` (`f05-source-scan`).
- Offline / 375 px: not applicable (pure arithmetic package, no UI; DR-39).
- Seeded property: **10,000** deterministic mulberry32 cases against the independent oracle
  (`f05-oracle.ts` built on `vdotFromResult`/`equivalentTime`/config): `goalVdot` exact,
  `neededGain`/`neededRate` ≤ 1e-9/1e-12, label exact, table length/rates/`vdotAfterWeeks`
  (≤ 1e-9)/equivalent-time columns (composition exact, oracle within 1 s), key orders and
  strict ordering; every branch reached (`realistic`/`ambitious`/`unlikely`, exact boundary hits,
  negative gain, zero gain, weeks 1, custom thresholds, custom/1-row `bGoalRates`, realistic and
  random goal pairs); 0 failures.

## Authorized QA pin adaptations (card / DR-42 / DR-43 / DR-44)

All additive, scoping-only, exact `deepStrictEqual`/`toEqual` sets kept; no assertion deleted,
skipped, focused or loosened. Red-before was measured before editing:

| File | Change | Before → after |
|---|---|---|
| `tests/f01/workspace-contract.test.mjs` | `packages/fitness` `src` exact set 12 → **14** (`feasibility.ts`, `feasibility.test.ts`), flat layout/title updated | `tests/f01/workspace-contract.test.mjs`: **56/57** (1 fail: `src contains exactly the twelve F04 files`) → **57/57** |
| `tests/phase-03/f01-…/f01-package-contract.test.mjs` | `F01_SRC_FILES` 12 → **14** | 4 package-contract suites together: **68/73** (5 fails: 4 × exact-src `it` + 1 × index.test seven-name) → **73/73** |
| `tests/phase-03/f02-…/f02-package-contract.test.mjs` | `F02_SRC_FILES` 12 → **14**, `length === 12 → 14` | (same run) |
| `tests/phase-03/f03-…/f03-package-contract.test.mjs` | `F03_SRC_FILES` 12 → **14**, `length === 12 → 14` | (same run) |
| `tests/phase-03/f04-…/f04-package-contract.test.mjs` | `F04_SRC_FILES` 12 → **14**, `length === 12 → 14`; `RUNTIME_SURFACE` 6 → **7** (`feasibility`) | (same run) |
| `tests/phase-03/f01-…/f01-barrel.acceptance.test.ts` | runtime-surface array gains `feasibility` (6 → **7** names) | 4 barrel suites: **22/26** (4 fails) → **26/26** |
| `tests/phase-03/f02-…/f02-barrel.acceptance.test.ts` | runtime-surface array gains `feasibility` (7 names) | (same run) |
| `tests/phase-03/f03-…/f03-barrel.acceptance.test.ts` | runtime-surface array gains `feasibility` (7 names) | (same run) |
| `tests/phase-03/f04-…/f04-barrel.acceptance.test.ts` | runtime-surface array gains `feasibility` (7 names) | (same run) |

No unauthorized pin was found red or edited; `git diff --stat -- tests/` shows only the nine files
above (`+43 / −24`) plus the new `tests/phase-03/f05-feasibility/` suite. The developer-owned
`packages/fitness/src/index.test.ts` already carries the exact seven-name array (checked by
`f05-package-contract.test.mjs`).

## Mutation controls (scratch mirror under the session scratchpad; repo never mutated)

20 non-equivalent mutants of `feasibility.ts` / `index.ts` applied to a mirror copy; each run of the
8-file F05 Vitest suite (`100` tests):

| Mutant | Mutation | Result |
|---|---|---|
| M01 | realistic boundary `<=` → `<` | KILLED (2 failed) |
| M02 | ambitious boundary `<=` → `<` | KILLED (2 failed) |
| M03 | negative/zero rate classified `'unlikely'` | KILLED (4 failed) |
| M04 | realistic threshold hard-coded `0.15` | KILLED (2 failed) |
| M05 | ambitious threshold hard-coded `0.3` | KILLED (2 failed) |
| M06 | B-goal rates hard-coded list | KILLED (4 failed) |
| M07 | `Number.isInteger` guard dropped (`1.5` accepted) | KILLED (3 failed) |
| M08 | `weeksAvailable <= 0` guard dropped | KILLED (4 failed) |
| M09 | distance bound off by one (`200 001` accepted) | KILLED (1 failed) |
| M10 | time bound off by one (`604 801` accepted) | KILLED (1 failed) |
| M11 | `neededGain` rounded to 2 dp | KILLED (6 failed) |
| M12 | `neededRate` rounded to 2 dp | KILLED (11 failed) |
| M13 | table fixed to 30 weeks | KILLED (3 failed; first attempt hit a doc-comment occurrence, re-applied to code) |
| M14 | half/marathon distances swapped | KILLED (15 failed) |
| M15 | `goalVdot = currentVdot` | KILLED (22 failed) |
| M16 | `null` fallback removed | KILLED (1 failed) |
| M17 | barrel re-export dropped | KILLED (3 failed) |
| M18 | `currentVdot <= 0` → `< 0` | KILLED (1 failed) |
| M19 | `fiveKTime_s` computed at the 10K distance | KILLED (10 failed) |
| M20 | `goalDistance <= 0` guard removed | KILLED (2 failed) |

**20 mutants / 20 killed.** The repo working tree was never mutated (mirror only).

## Root gates / regression (QA-run, measured)

| Command | Result | Output excerpt |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Lockfile is up to date, resolution step is skipped` / `Already up to date` (no dependency change) |
| `pnpm lint` | PASS (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | PASS (exit 0) | `typecheck: Done` count **8** (`packages/agent`, `coach-engine`, `apps/api`, `planner`, `fitness`, `apps/web`, `storage`, `shared`) |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 55 passed (55)` / `Tests 1398 passed (1398)` (dev report reproduced) |
| `NODE_ENV=development pnpm test` | PASS | 55 / 1398 |
| `NODE_ENV=test pnpm test` | PASS | 55 / 1398 |
| `NODE_ENV=production pnpm test` | PASS | 55 / 1398 |
| `pnpm format:check` | PASS (exit 0) | `All matched files use Prettier code style!` (after Prettier-formatting 6 own new QA files) |
| `pnpm build` | PASS = pinned baseline | `dist/index.html 0.57 kB │ gzip 0.34 kB`, CSS `7.22 kB │ gzip 2.29 kB`, JS `348.14 kB │ gzip 108.18 kB`, `precache 7 entries (347.71 KiB)`, `Done` |
| `pnpm vitest run --project packages/fitness` | PASS | 7 files / **259** tests (dev report reproduced) |
| F05 QA Vitest `f05-` isolated ×3 | PASS ×3 | 8 files / **100** tests each run (also full Phase 03 QA runner: **36 files / 594 tests**) |
| F05 `node --test` ×3 | PASS ×3 | `# tests 38 / # pass 38 / # fail 0`, **0** `not ok` lines each run (DR-33 C) |
| Phase 03 node guards `tests/phase-03/f0*/*.test.mjs` | PASS | `# tests 169 / # pass 169 / # fail 0`, **0** `not ok` lines |
| `node --test --test-concurrency=1 tests/f01/*.test.mjs` | PASS | `# tests 77 / # pass 77 / # fail 0`, **0** `not ok` lines (one full run; the 4 adapted suites were also measured 3× green individually) |

## Extra Checks

- security/XSS: numeric-only inputs; script payloads in all four positions throw `RangeError`
  without execution or return; output contains no string except the label id; source scan proves
  no rendering/formatting/eval/`Function`/`require` and only the three label ids as quoted literals.
- offline/375 px: not applicable (pure arithmetic, no UI, DR-39).
- privacy invariants: no network/storage/`console.`/clock/`process`/ambient env/locale anywhere in
  `packages/fitness/src`; synthetic Appendix A/C test data only; no secret committed.
- regression: `tests/f01` **77/77**; Phase 03 node guards **169/169** with zero `not ok`;
  Phase 03 QA Vitest **36 files / 594**; root `pnpm test` **55 files / 1398 tests** ×4 `NODE_ENV`;
  typecheck **8** `Done`; build = pinned baseline; lockfile importer `{}` unchanged.

## Notes (informational, no action)

- **N1 — `RangeError` messages echo the received value verbatim.** A string payload cast into a
  numeric position throws `RangeError` whose message contains the offending text as data
  (`Expected weeksAvailable to be a positive integer number of weeks, received <payload>`).
  AC-F05-6 requires the value to be named; the text is never parsed, executed or returned. QA's
  initial over-strict assertion (message must not contain `<script>`) was corrected on QA's side;
  no production change.
- **N2 — unphysical yet guard-valid inputs fail closed via `equivalentTime`.** `currentVdot =
  Number.MAX_VALUE` or `weeksAvailable = Number.MAX_SAFE_INTEGER` pass REQ-F05-5's guards (finite,
  positive, integer) but the B-goal table's `equivalentTime(vdotAfterWeeks, d)` throws `RangeError`
  naming `vdot`/`distance_m` (F02 bracket, same class as F03's marathon-pace propagation, `B-03-03`).
  No `NaN`/`Infinity` escapes; practical Phase 4 horizons (≤ ~52 weeks) return finite results.
- **N3 — `tests/f01` full-suite timing.** The full `tests/f01` run takes ~59 s (clean-copy
  install/test/build); one run launched concurrently with `pnpm build` timed out on the wall
  clock, not a test failure — sequential run is **77/77** with zero `not ok`.

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | None found | — |

## Verdict

**PASS WITH NOTES** — 8/8 ACs PASS, **0 blocker / 0 major / 0 minor**, 20/20 mutation controls
killed, all authorized pin adaptations green, root gates green (measured).
