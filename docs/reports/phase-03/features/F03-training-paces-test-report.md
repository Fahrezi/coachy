# F03 Test Report

## Scope
F03 — `trainingPaces(vdot)`: the six derived paces in seconds per kilometre
(`docs/reports/phase-03/features/F03-training-paces.md`, REQ-F03-1…8, AC-F03-1…8; spec
`COACH_APP_BUILD_PLAN_V2.md` §3.2 / §3.3b / Appendix C rows 3 and 6; DR-37, DR-38, DR-39,
DR-41 A, DR-42 D).

## Environment
- clean clone: no — working tree on branch `phase-03-fitness-model` (F03 is uncommitted:
  `packages/fitness/src/paces.ts`, `paces.test.ts` and `tests/phase-03/f03-training-paces/`
  are untracked; same class as the dev report's Known Gap 3 / `B-03-04`). The orchestrator owns
  the commit and fresh-clone re-check.
- toolchain: Node v22.19.0, pnpm 10.18.0, macOS (tzdata reports `Asia/Kolkata` as
  `Asia/Calcutta`).
- QA-owned files edited this run: `tests/f01/workspace-contract.test.mjs`,
  `tests/phase-03/f01-package-skeleton-and-vdot/f01-{package-contract.test.mjs,barrel.acceptance.test.ts}`,
  `tests/phase-03/f02-equivalent-time/f02-{package-contract.test.mjs,barrel.acceptance.test.ts}`,
  and four in-place corrections inside `tests/phase-03/f03-training-paces/`. No production,
  config or PM file was edited; no git/deploy/secret command was run.

## Acceptance Evidence
| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F03-1 | `f03-vectors.acceptance.test.ts` (AC-F03-1 block) + `f03-environment-matrix.test.mjs` row 3 + `f03-barrel.acceptance.test.ts` | PASS | `trainingPaces(29.7)` = `{easySlow:526, easyFast:443, marathon:415, threshold:387, interval:356, repetition:337}`; deviations vs printed Appendix row 3: 0/0/0/0/+1/+1, all within ±2 s/km inclusive; `easyFast < easySlow`; 6 keys in contract order, all integers |
| AC-F03-2 | `f03-vectors.acceptance.test.ts` (AC-F03-2 block) + env matrix row 6 | PASS | `trainingPaces(37.9)` = `{437,366,341,319,293,277}` — exact match to Appendix row 6 (±2 s/km) |
| AC-F03-3 | `f03-composition.acceptance.test.ts` | PASS | `vdotFromResult(21097.5, 8542)` = 29.72 ±0.05; easyFast 443 / easySlow 526 / marathon 415 / threshold 387 (±2); `easyFast < easySlow`; sub-4:00 composition: marathon 341, threshold 319, interval 293 |
| AC-F03-4 | `f03-ordering-monotonicity.acceptance.test.ts` (grid `{15,20,29.7,37.9,50,70}`) + `f03-property.acceptance.test.ts` (10,000 seeded cases) | PASS | Strict `easySlow > easyFast > marathon > threshold > interval > repetition`, six positive integers, exact six-key `Object.keys` on every grid cell and all 10,000 seeded VDOTs |
| AC-F03-5 | `f03-ordering-monotonicity.acceptance.test.ts` (VDOT 40 vs 30) + property monotonicity (`vdot + 0.25`) | PASS | All six fields strictly smaller at 40 than at 30; 10,000 seeded `vdot -> vdot+0.25` pairs never slow down |
| AC-F03-6 | `f03-invalid-input.acceptance.test.ts` + `f03-determinism.acceptance.test.ts` error blocks | PASS (1 minor note, D-03-F03-1) | `0`, `-0`, `-0.5`, `-1`, `-1000`, `NaN`, `±Infinity` → `RangeError` naming `vdot` and the value; non-number casts (`'29.7'`, `null`, `undefined`, `{}`, `[]`, `true`, `42n`, script payloads) → `RangeError`; extreme finite `1e21` / `Number.MAX_VALUE` → `RangeError`; dense sweep 15…80 by 0.5 never yields NaN/Infinity/non-integer/non-positive. `Symbol()` escapes as `TypeError` (see D-03-F03-1) |
| AC-F03-7 | `f03-determinism.acceptance.test.ts` (in-process), `f03-environment-matrix.test.mjs` (8 = 4 `NODE_ENV` × 2 `TZ` child processes), `f03-source-scan.test.mjs` | PASS | Repeat calls `Object.is`-identical; order-independent; fresh object per call; arity 1; byte-identical payload in all 8 `NODE_ENV`×`TZ` combinations (child echoes its timezone + NODE_ENV, anti-vacuity preserved); imports only `./config` + `./equivalent-time`; fractions only from `FITNESS_CONFIG` and no fraction literal; no loop/bisection/`vdotFromResult`/pct coefficients; 42.195 and 1000/60 in named top-level constants; no clock/random/I-O/storage/`console`/env/`any`/`eval` |
| AC-F03-8 | `f03-package-contract.test.mjs`, `f03-barrel.acceptance.test.ts`, `f01` barrel + package pins, root gates | PASS | Barrel exposes exactly `['FITNESS_CONFIG','equivalentTime','trainingPaces','vdotFromResult']` with identity re-export, no private helper leak, `PACKAGE_NAME` retired, `tsc --strict` type probe for `TrainingPaces` passes and negative string probe fails; `packages/fitness/src` = exactly 10 files, flat; `package.json` dependency-free; lockfile importer empty; `pnpm lint` exit 0, `pnpm typecheck` exit 0 with **8** `Done`, `pnpm test` ×4 `NODE_ENV` 53 files / 1275 tests, `pnpm format:check` exit 0, `pnpm build` exit 0 at pinned baseline |

### Commands Run (measured by QA)
| Command | Result | Output excerpt |
|---|---|---|
| `node --test tests/phase-03/f03-training-paces/*.test.mjs` ×3 | PASS 3/3 | `# tests 31` / `# pass 31` / `# fail 0`, zero `not ok` in each run |
| `node --test tests/phase-03/f03-*/*.test.mjs` ×3 | PASS 3/3 | `# tests 31` / `# pass 31` / `# fail 0`, zero `not ok` in each run |
| `pnpm vitest run --config tests/phase-03/vitest.config.ts` ×3 | PASS 3/3 | `Test Files 22 passed (22)` / `Tests 365 passed (365)` each run |
| `node --test tests/f01/*.test.mjs` | PASS | `# tests 77` / `# pass 77` / `# fail 0` |
| `node --test tests/phase-03/f01-package-skeleton-and-vdot/*.test.mjs tests/phase-03/f02-equivalent-time/*.test.mjs` | PASS | `# tests 66` / `# pass 66` / `# fail 0` |
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Lockfile is up to date, resolution step is skipped` / `Already up to date` |
| `pnpm lint` | PASS (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | PASS (exit 0) | `typecheck_done=8` (coach-engine, agent, api, planner, fitness, web, storage, shared) |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 53 passed (53)` / `Tests 1275 passed (1275)` |
| `NODE_ENV=development pnpm test` | PASS | `Test Files 53 passed (53)` / `Tests 1275 passed (1275)` |
| `NODE_ENV=test pnpm test` | PASS | `Test Files 53 passed (53)` / `Tests 1275 passed (1275)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 53 passed (53)` / `Tests 1275 passed (1275)` |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0), pinned baseline | `dist/index.html 0.57 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache 7 entries (347.71 KiB)` / `Done` |
| `ls packages/fitness/src` | 10 files | `config.test.ts, config.ts, equivalent-time.test.ts, equivalent-time.ts, index.test.ts, index.ts, paces.test.ts, paces.ts, vdot.test.ts, vdot.ts` |

### Mutation Controls (10, scratch mirror only — repo untouched)
Mirror of `tests/phase-03/f03-training-paces` + `packages/fitness/src` in `$COMMANDCODE_SCRATCHPAD/mut`,
unmutated baseline node=0 / vitest=0, then one mutation at a time re-running both F03 suites:

| Id | Mutation | Killed by |
|---|---|---|
| M01 | swap `easySlowFraction`/`easyFastFraction` (invert easy range) | node env-matrix + vitest barrel/ordering |
| M02 | hardcode `0.88` instead of `FITNESS_CONFIG.thresholdFraction` | node source-scan |
| M03 | truncate `marathon` instead of `roundHalfUp` | vitest property (10,000 cases) |
| M04 | `SECONDS_PER_MINUTE` 60 → 59 | node env-matrix + source-scan |
| M05 | drop `assertVdot(vdot)` call | vitest invalid-input (non-number `42n`, negatives) |
| M06 | inline `42.195` in the marathon expression | node source-scan |
| M07 | add a `for` loop in `roundHalfUp` | node source-scan |
| M08 | drop `export type { TrainingPaces } from './paces';` | node type-probe contract |
| M09 | return a seventh key from `trainingPaces` | node env-matrix + type probe; vitest key/ordering tests |
| M10 | remove `'trainingPaces'` from `index.test.ts` runtime set | node `index.test.ts` pin |

Summary: **10/10 mutations killed**, clean baseline.

## Extra Checks
- security/XSS: numbers-in/numbers-out only; script payloads (`<script>alert(1)</script>`,
  `'30; process.exit(1)'`, `${__proto__}`) and non-number casts rejected as `RangeError` before
  arithmetic; no string formatting/parsing (`formatPace`/`parsePace`/`toLocaleString` absent);
  the only strings built in `paces.ts` are `RangeError` messages (REQ-F03-5), stringify APIs are
  banned; no rendering surface.
- offline / 375 px: not applicable (pure engine module, no UI, no network, no storage).
- privacy invariants: purity source scan over all 10 `packages/fitness/src` files — no clock,
  randomness, `fetch`, `console`, `process`, ambient env/TZ/locale, storage, `require`/`eval`,
  `any`, workspace/node imports. Synthetic Appendix C values only; no real health data.
- regression:
  - current phase: F03 node ×3 (31/31), phase-03 vitest ×3 (22 files / 365 tests), `tests/f01`
    77/77, phase-03 f01+f02 node 66/66 — all green.
  - earlier phases: `tests/f02` 38/38; `tests/f03`–`tests/f07` node 398/398; Phase 02 node
    264/264; Phase 02 vitest 47 files / 2371 tests pass in isolation (run twice). Note: one
    concurrent run of Phase 02 vitest alongside the Phase 01 late suite produced six 5 s
    timeouts in pre-existing 10,000-case seeded property tests (`local-date`, `f08`, `f09`,
    `f10`); re-run alone twice → all 2371 pass. Classified as CPU-contention flakiness in those
    older suites, not F03 (they do not import `packages/fitness`).
  - root `pnpm test` ×4 `NODE_ENV` all 53 files / 1275 tests.
- boundaries observation (not a defect): tiny positive VDOTs (`1e-12`, `Number.MIN_VALUE`)
  return six positive whole integers all equal to `2411` (rounding plateau); AC-F03-4's strict
  ordering grid starts at 15 and no `NaN`/`Infinity` escapes. Extreme finite VDOTs (`1e21`,
  `Number.MAX_VALUE`) throw `RangeError`.
- worktree: only QA-owned test files modified; `git status --short` shows the developer's
  `packages/fitness` changes plus the QA test/report files; `.openidea/` untouched.

## Adaptations (authorized QA-owned guard pins, additive only)
| File | Change | Authorization |
|---|---|---|
| `tests/f01/workspace-contract.test.mjs` | `packages/fitness` exact `src` set 8 → 10 (`paces.ts`, `paces.test.ts`); fitness barrel-line regex gains optional `(?:type\s+)?` before the named re-export set | F03 card "QA-owned only" + §Test-Only Requirements (src set 8 → 10); DR-42 D additive pin rule; card mandates `export type { TrainingPaces } from './paces';` and "the barrel assertion still requires relative re-exports only, so the two added `export …` lines are checked" |
| `tests/phase-03/f01-package-skeleton-and-vdot/f01-package-contract.test.mjs` | `F01_SRC_FILES` exact set 8 → 10; barrel-line regex gains optional `(?:type\s+)?` | F03 card §"QA-owned only" bullet 1 (DR-42 D) |
| `tests/phase-03/f01-package-skeleton-and-vdot/f01-barrel.acceptance.test.ts` | exact runtime-surface `toEqual` gains `trainingPaces` (4 names) | F03 card §"QA-owned only" bullet 2 |
| `tests/phase-03/f02-equivalent-time/f02-package-contract.test.mjs` | `F02_SRC_FILES` exact set 8 → 10 and `length === 8` → `10`; barrel-line regex gains optional `(?:type\s+)?` | F03 card §"QA-owned only" bullet 3 (DR-42 D) |
| `tests/phase-03/f02-equivalent-time/f02-barrel.acceptance.test.ts` | exact runtime-surface `toEqual` gains `trainingPaces` (4 names) | F03 card §"QA-owned only" bullet 4 |

Every pin stays an exact `deepStrictEqual`/`toEqual` set; nothing deleted, skipped or loosened;
the shared/storage barrel regexes were not touched.

### QA test corrections inside `tests/phase-03/f03-training-paces/`
No acceptance assertion/tolerance was lowered; the following QA-authored test defects were
corrected in place (see D-03-F03-2…5):
- `f03-environment-matrix.test.mjs`: timezone anti-vacuity assertion now accepts the ICU
  canonical alias (`UTC`|`Etc/UTC`, `Asia/Kolkata`|`Asia/Calcutta`).
- `f03-source-scan.test.mjs`: blanket "no template literal" check replaced with a scanner that
  allows template literals only inside `throw new RangeError(...)` messages (REQ-F03-5 mandates
  naming the value) and still fails on any other string construction, with a negative control.
- `f03-vectors.acceptance.test.ts`: negative control computes the raw pre-rounding pace
  (~355.67 s/km) instead of applying `Math.floor` to the already-half-upped 356.
- Prettier formatting applied to the 7 F03 test files that `format:check` flagged.

## Defects
| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| D-03-F03-1 | minor | REQ-F03-5 (dev report: "non-number casts → `RangeError`") | `trainingPaces(Symbol('x'))` (after compiling `paces.ts`, or via any JS cast; TypeScript signature prevents it statically) | Expected `RangeError` naming the value; actual `TypeError: Cannot convert a Symbol value to a string` (from `` `${vdot}` `` in `assertVdot`). Evidence: scratch probe of compiled `paces.js` printed `Symbol() TypeError: Cannot convert a Symbol value to a string`. Out of the card's enumerated invalid list (`0/-1/NaN/±Infinity`); non-blocking |
| D-03-F03-2 | minor (QA test) | AC-F03-7 env matrix | `node --test tests/phase-03/f03-training-paces/*.test.mjs` on macOS before adaptation | Expected test green; actual `TZ did not take effect: 'Asia/Calcutta' !== 'Asia/Kolkata'` — ICU canonicalises the requested zone. Fixed in QA test (`TIME_ZONE_ALIASES`), anti-vacuity preserved |
| D-03-F03-3 | minor (QA test) | AC-F03-7 / REQ-F03-5 / REQ-F03-6 | same command before adaptation | Test asserted `paces.ts` contains no backticks, contradicting REQ-F03-5's mandate that the `RangeError` name the value. Fixed: scanner allows templates only in `throw new RangeError(...)` and adds a negative control |
| D-03-F03-4 | minor (QA test) | REQ-F03-2 / AC-F03-1 | `pnpm vitest run --config tests/phase-03/vitest.config.ts` before adaptation | `f03-vectors` negative control expected `Math.floor(referencePaceAtFraction(29.7, 0.98))` = 355, but that helper already half-ups to 356 (`expected 356 to be 355`). Fixed to check the raw 355.67 pace |
| D-03-F03-5 | minor (QA test hygiene) | AC-F03-8 root `format:check` | `node --test tests/f01/*.test.mjs` clean-copy `format:check` before adaptation | 7 F03 test files listed by Prettier (`Code style issues found in 7 files`). Fixed with `prettier --write` on those QA files; `pnpm format:check` and tests/f01 now exit 0 |

Product defects: 1 minor (D-03-F03-1, outside the enumerated invalid-input list); no blocker or
major defects. QA-test defects D-03-F03-2…5 were corrected in QA-owned tests.

## Verdict
PASS WITH NOTES

- All eight acceptance criteria pass with measured evidence; all root gates and the current +
  earlier-phase regression suites are green.
- Notes: D-03-F03-1 (`Symbol()` → `TypeError`, minor, non-blocking); authorized additive guard
  pins (src set 8 → 10 and barrel surface four names, optional `type` re-export in the barrel
  regex) applied only in QA-owned files; three QA-test defects and Prettier formatting corrected
  in QA-owned F03 tests; F03 is uncommitted working-tree evidence awaiting the orchestrator's
  commit and QA fresh-clone re-check; 10/10 scratch mutation controls killed.
