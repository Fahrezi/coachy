# F01 Test Report

## Scope

F01 — `packages/fitness` skeleton, the single `FITNESS_CONFIG` object and
`vdotFromResult` (`docs/reports/phase-03/features/F01-package-skeleton-and-vdot.md`,
REQ-F01-1 … REQ-F01-8, AC-F01-1 … AC-F01-9), plus the authorized `tests/f01`
placeholder retirement (DR-39).

QA deliverables written for this card:

| Path | Contents |
|---|---|
| `tests/phase-03/vitest.config.ts` | QA-owned Phase 3 Vitest runner (DR-21 / DR-39) |
| `tests/phase-03/f01-package-skeleton-and-vdot/f01-vdot-vectors.acceptance.test.ts` | AC-F01-1/2/3 + not-rounded |
| `…/f01-monotonicity.acceptance.test.ts` | AC-F01-4 |
| `…/f01-config.acceptance.test.ts` | AC-F01-5 runtime half (keys/values/deep freeze/widening) |
| `…/f01-barrel.acceptance.test.ts` | AC-F01-8 barrel surface |
| `…/f01-invalid-input.acceptance.test.ts` | AC-F01-6 (RangeError matrix + security payloads) |
| `…/f01-boundaries.acceptance.test.ts` | accepted edges, ceilings, underflow |
| `…/f01-determinism.acceptance.test.ts` | AC-F01-7 in-process determinism |
| `…/f01-source-scan.test.mjs` | AC-F01-5 threshold scan + AC-F01-7 purity scan |
| `…/f01-package-contract.test.mjs` | AC-F01-8 manifest/barrel/file set/imports + widened-type `tsc` probe |
| `…/f01-environment-matrix.test.mjs` | AC-F01-7 `NODE_ENV` × `TZ` byte-identity |
| `…/fixtures/widened-config-probe.ts`, `…/fixtures/negative-type-probe.ts` | type-widening proof + negative control |
| `tests/f01/workspace-contract.test.mjs` | authorized adaptation (DR-39) |

The acceptance tests were written from the card and Appendix C **before** reading
`packages/fitness/src/**`; every expected number was recomputed independently in a
throwaway script from the formulas the card prints (§3.2).

## Environment

- Branch `phase-03-fitness-model`, HEAD `3ba2602` (`Merge phase-02-shared-schemas into integration`).
- **Clean clone: no.** F01 is uncommitted, so all evidence is working-tree evidence —
  the same class as `B-02-02`…`B-02-21` in Phase 02. `git status --porcelain` under
  `packages/fitness` and `tests/` shows only the card's files plus this report.
- Node v22.19.0, pnpm 10.18.0, Vitest 3.2.7, TypeScript 5.9.3 (repo-local), macOS;
  host TZ `Asia/Jakarta`.
- Determinism: fixed paths, synthetic Appendix A/C vectors only, no network, no clock,
  no randomness, no secret or `.env` read. No git write, deploy or packaging command was run.

## Acceptance Evidence

Measured counts (not predicted): **Phase 3 QA Vitest 7 files / 99 tests**,
**Phase 3 QA `node --test` 3 files / 39 tests**, **`tests/f01` 77 tests**.

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F01-1 — Appendix C row 1 `vdotFromResult(21097.5, 8542)` = 29.72 ± 0.05 | `f01-vdot-vectors.acceptance.test.ts` (3 tests) | PASS | measured `29.72477198378049`; delta `0.0048` ≤ 0.05; also asserted not rounded (`value * 100 - round(...) !== 0`) |
| AC-F01-2 — row 4 `vdotFromResult(42195, 14400)` = 37.90 ± 0.05 | same file (2 tests) | PASS | measured `37.904316180851566`; delta `0.0043`; not rounded |
| AC-F01-3 — ≥4 further pairs (incl. 5 km and 10 km) within ±0.05 of an independent §3.2 recomputation | same file, 8-row table + unit-convention test | PASS | `5000/1500`→`38.30936290766015` (ref 38.3093629077); `5000/1800`→`30.82197992450007`; `10000/2400`→`51.9440826680247`; `10000/3600`→`32.28038976120979`; `400/60`→`68.866154394533`; `1500/300`→`54.45661098256624`; `21097.5/7200`→`36.45915868789956`; `42195/21600`→`22.684617560817305` (exp-underflow path). Reference values were produced by an independent Python implementation of §3.2, not by the package |
| AC-F01-4 — monotonicity, 5 cases each direction | `f01-monotonicity.acceptance.test.ts` (4 tests) | PASS | 5 faster times at 5 km strictly raise the VDOT; 5 longer distances at 3600 s strictly raise it; both directions asserted with `toBeGreaterThan` only |
| AC-F01-5 — config is the single source: deeply frozen, exactly the REQ-F01-2 keys/values, no threshold literal outside `config.ts` | `f01-config.acceptance.test.ts` (11), `f01-source-scan.test.mjs` (19), `f01-barrel.acceptance.test.ts` (2 freeze tests) | PASS | `Object.keys` = the 15 keys; `toEqual(EXPECTED)` on all values; `Object.isFrozen` true on object, `bGoalRates`, `predictionDistancesM`; scalar write, `push`, `sort`, `splice`, element write, `length` write and new key all throw `TypeError` and leave the values intact; all 10 threshold patterns (0.15, 0.3/0.30, 0.59, 0.74, 0.88, 0.98, 1.05, 0.7/0.70, 8, 200) match `config.ts` **as code** and match **nothing** in `index.ts` / `vdot.ts` |
| AC-F01-6 — `0`, `-1`, `NaN`, `±Infinity`, `200_001 m`, `604_801 s` throw `RangeError` naming the argument; no `NaN`/`Infinity` result; no other error type | `f01-invalid-input.acceptance.test.ts` (43), `f01-boundaries.acceptance.test.ts` (9) | PASS | 15-row rejection matrix (incl. `-0` in both positions) all `RangeError` with `/distance_m&#124;time_s/` + the printed value (`/200001/`, `/604801/`, `/NaN/`, `/Infinity/`, `/-Infinity/`); `not.toBeInstanceOf(TypeError)`; the whole matrix re-checked for `instanceof RangeError`; 9 non-numeric/8 non-numeric-per-position casts (`'8542'`, `null`, `undefined`, `{}`, `[]`, `true`, `8542n`) → `RangeError`; 56-cell accepted grid returns finite numbers only; ceilings accepted without a clamp (`200000/604800` → `-1.1785344230284696`, negative on purpose) |
| AC-F01-7 — purity scan + byte-identical across `NODE_ENV` × `TZ` | `f01-source-scan.test.mjs` (purity), `f01-environment-matrix.test.mjs` (2), `f01-determinism.acceptance.test.ts` (10) | PASS | 23-pattern purity scan over **every** file in `packages/fitness/src` → no `Date.now`, argument-less `new Date()`, `Date.parse`, `Math.random`, `crypto`, `fetch(`, `XMLHttpRequest`, `console.`, `process`, `node:`, `zod`, `@coach/`, `dexie`, `eval(`, `Function(`, `localStorage`, `sessionStorage`, `indexedDB`, `document.cookie`, `require(`, `NODE_ENV`, `Intl.`/`toLocale*`, `: any`; each pattern has a synthetic bite sample; no `while` loop; the compiled package's config + 5 VDOT values are byte-identical in all **8** `NODE_ENV` (unset/development/test/production) × `TZ` (UTC/Asia/Jakarta) child processes, with the child echoing the TZ/`NODE_ENV` it saw so the matrix cannot go vacuous; the QA suite itself reported `Tests 99 passed (99)` in all 8 combinations |
| AC-F01-8 — no dependencies, barrel of relative re-exports with no `PACKAGE_NAME`, `index.test.ts` as the barrel test, exact 6-file `src`, no node builtin / workspace / Phase 2 import | `f01-package-contract.test.mjs` (18), `f01-barrel.acceptance.test.ts` (6), `tests/f01` (6) | PASS | `dependencies`/`devDependencies`/`peerDependencies`/`optionalDependencies` all `undefined`; `tsconfig.json` deep-equals `{extends, compilerOptions.noEmit, include:['src']}`; every barrel line matches the relative re-export grammar, `./config` + `./vdot` present, no `import`, no `PACKAGE_NAME`; `src` = exactly `config.test.ts, config.ts, index.test.ts, index.ts, vdot.test.ts, vdot.ts`, flat; every specifier relative (`vitest` allowed in test files); `pnpm-lock.yaml` importer `packages/fitness: {}`; barrel runtime surface is exactly `['FITNESS_CONFIG','vdotFromResult']` by identity, `PACKAGE_NAME` absent, private helpers absent |
| AC-F01-9 — root gates green, `tests/f01`…`f07` unchanged apart from the authorized adaptation | command table below | PASS | see §Root gates |

Additional REQ coverage:

| Requirement | Evidence |
|---|---|
| REQ-F01-3 — result not rounded, arity 2 | `f01-vdot-vectors` (not-rounded on both Appendix rows, `vdotFromResult.length === 2`) |
| REQ-F01-2 / DR-37 — types widened (`number`, `readonly number[]`) | `fixtures/widened-config-probe.ts` compiled with `tsc --strict --noEmit` → exit 0; the negative fixture (a string rate) → exit ≠ 0 with `error TS`, so the probe is not vacuous. Runtime half: `{ ...FITNESS_CONFIG, ambitiousMaxRate: 0.2 }` and `{ ...FITNESS_CONFIG, bGoalRates: [0.05, 0.5] }` build usable configs without touching the frozen original |
| REQ-F01-4 — DR-18 ceilings inclusive | `f01-boundaries` (accepted) + `f01-invalid-input` (`200_001`/`604_801` rejected) |
| REQ-F01-8 — colocated tests exist for both modules | `config.test.ts` (13 `it`s incl. 4 deep-freeze rows), `vdot.test.ts` (34), `index.test.ts` (4, barrel + `PACKAGE_NAME` absence) — reviewed, no skipped/focused/`todo` test |

### Root gates (each command run by QA, not copied from the dev report)

| Command | Result | Evidence |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (0) | no dependency change was needed (DR-37) |
| `pnpm lint` | PASS (0) | `eslint .` clean |
| `pnpm typecheck` | PASS (0), **8** `Done` | `pnpm typecheck 2>&1 \| grep -c ': Done'` → `8` |
| `env -u NODE_ENV pnpm test` | PASS (0) | `Test Files 51 passed (51)` / `Tests 1190 passed (1190)` |
| `NODE_ENV=development pnpm test` | PASS (0) | `51 / 1190` |
| `NODE_ENV=test pnpm test` | PASS (0) | `51 / 1190` |
| `NODE_ENV=production pnpm test` | PASS (0) | `51 / 1190` |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (0), pinned baseline | `dist/index.html 0.57 kB`, CSS `7.22 kB`, JS `348.14 kB │ gzip 108.18 kB`, `precache 7 entries (347.71 KiB)` |
| `pnpm vitest run --config tests/phase-03/vitest.config.ts` ×3 | PASS ×3 | `Tests 99 passed (99)` each run |
| `node --test tests/phase-03/f01-…/*.test.mjs` ×3 | PASS ×3 | `# tests 39 / # pass 39 / # fail 0`, **zero `not ok`** lines each run (DR-33 C) |
| `node --test tests/f01/*.test.mjs` | PASS | **77/77**, zero `not ok` (see §tests/f01 adaptation) |
| `node --test tests/f02…f07/*.test.mjs` | PASS, unchanged | f02 `38/38`, f03 `76/76`, f04 `121/121`, f05 `89/89`, f06 `56/56`, f07 `56/56`, zero `not ok` |
| `node --test tests/phase-02/*/*.test.mjs` | PASS, unchanged | `# tests 264 / # pass 264 / # fail 0`, zero `not ok` |

### Final suite (after the last QA edit)

- `pnpm vitest run --config tests/phase-03/vitest.config.ts` → `Test Files 7 passed (7)` /
  `Tests 99 passed (99)`.
- `node --test tests/phase-03/f01-package-skeleton-and-vdot/*.test.mjs` → `# tests 39 /
  # pass 39 / # fail 0`, zero `not ok`.
- No test is skipped, focused or `todo` anywhere in the QA files
  (`grep -rn "\.skip\|\.only\|\.todo" tests/phase-03` → none).

## `tests/f01` adaptation (authorized, DR-39 / card §"Test-Only Requirements")

Scope: **one file, one package, scoping-only, no assertion deleted or loosened.**

- The five Phase 01 placeholder `it`s retire for `packages/fitness` **only**, by excluding
  `fitness` from `PLACEHOLDER_PACKAGES` (the same mechanism F01 used for `shared` and F10 for
  `storage`). `planner`, `coach-engine` and `agent` keep the identical five assertions;
  the `packages/shared` and `packages/storage` positive-pinning blocks are untouched
  (`git diff` touches no other line of those blocks).
- Replaced by `describe('packages/fitness — positive pinning (Phase 03 F01)')` with the six
  `it`s the card lists: (1) manifest contract **and** dependency-free
  (`dependencies`/`devDependencies`/`peerDependencies`/`optionalDependencies` all
  `undefined`), (2) `tsconfig` extends base + `noEmit` + `include: ['src']`, (3) `index.ts` is
  a barrel of relative re-exports with no `PACKAGE_NAME` and no `zod`/`@coach/`/`node:` import,
  (4) `index.test.ts` exists as the barrel test, (5) the exact **6**-file `src` set and no
  subdirectory, (6) no module imports another workspace package, a node builtin, `zod` or
  `dexie`.
- Diff: `tests/f01/workspace-contract.test.mjs` `+117 / −4` (the −4 are the superseded
  `PLACEHOLDER_PACKAGES` line and the three comment lines it replaces). No other file under
  `tests/` was modified — `git diff --name-status -- tests/` → `M tests/f01/workspace-contract.test.mjs`
  plus the new `tests/phase-03/` directory.
- Arithmetic, measured not predicted: **76 − 5 + 6 = 77** tests.
  - Red-first: the pre-adaptation file (`git show HEAD:…` run in a throwaway copy) fails
    exactly `not ok 3 - src/index.ts exports only PACKAGE_NAME and imports nothing` and
    `not ok 5 - src contains exactly index.ts and index.test.ts` (`# tests 56 / # pass 53 /
    # fail 3` for that file alone; the third red line is a copy artefact — the throwaway copy
    has a symlinked `node_modules`, so the unrelated `AC-F01-9` `git check-ignore node_modules/x`
    probe cannot pass there; it is green in the repo).
  - After the adaptation: `tests/f01` **77/77**, `# fail 0`, zero `not ok` (×3 runs).
- Bite: mutants `MG1` (a seventh `src` file) and `MG2` (a `zod` dependency in the manifest)
  each turn the new block red (`# pass 55 / # fail 2` and `# pass 54 / # fail 3`), and `MV11`
  (`PACKAGE_NAME` reintroduced) turns both the new block and the Phase 3 barrel suites red.

## AC-F01-5 scan decision — the `0.8` formula coefficient (report flag resolved)

The developer flagged that a bare `\b8\b` also matches the §3.2 `pct(t)` intercept `0.8`, and
asked QA to scope the flag. QA decision: **`0.8` is a formula coefficient, not a threshold**,
so it must not count as a violation — the AC's own wording is "as a threshold literal", and
`0.8` is one of the constants the card's §3.2 formula prints. The scan therefore uses
digit-aware boundaries:

- `(?<![\w.])8(?![\w.])` — matches `8` as a standalone literal (`baselineWindowWeeks: 8`),
  ignores `0.8`, `18`, `80`, `0.88` and the separator form `172_800`;
- `(?<![\w.])200(?![\w.])` — matches `bisectionIterations: 200`, ignores `200_000` (the DR-18
  sanity bound, which is a bound, not one of the enumerated thresholds).

Nothing is loosened, and the scoping cannot go vacuous: 12 positive bite samples prove each
pattern matches a real literal, 7 negative samples prove the documented non-matches, `0.15`
repeated in `vdot.ts` is killed (`MV9`), and `8 → 4` in the config is killed (`MV8`). Comments
are stripped before matching, so a prose mention (`"the 8-week window"`) neither satisfies the
positive control nor creates a false violation — that correction was needed because the first
draft of the positive control passed on such a comment.

## Mutation controls

Run in a throwaway copy of the tree (production files mutated **there only**; the repo was
never edited): **19 mutants, 19 killed, 0 surviving** (26 suite-level kill observations;
`MV11` against the purity scan is neutral by design — `PACKAGE_NAME` is not a purity token —
and is killed by three other suites).

| Mutant | Change | Killed by |
|---|---|---|
| MV1 | `VO2_QUADRATIC` 0.000104 → 0.000105 | AC-F01-3 table (`6 failed`) |
| MV2 | seconds fed into `pct` (`time_s / 60` removed) | AC-F01-1/3 + boundaries (`20 failed`) |
| MV3 | `PCT_SLOW_DECAY` 0.1932605 → 0.1926 | boundaries (`2 failed`) |
| MV4 | distance ceiling compare +1 (`200_001` accepted) | AC-F01-6 (`3 failed`) |
| MV5 | `distance_m <= 0` → `< 0` (0 accepted) | AC-F01-6 (`3 failed`) |
| MV6 | guard message stops naming the argument | AC-F01-6 (`3 failed`) |
| MV7 | `bGoalRates` loses `Object.freeze` | AC-F01-5 freeze (`4 failed`) |
| MV8 | `baselineWindowWeeks: 8` → `4` | AC-F01-5 values + scan positive control |
| MV9 | a `0.15` literal repeated in `vdot.ts` | `no threshold literal 0.15 outside config.ts` |
| MV10 | `console.log` inside `vdot.ts` | purity scan |
| MV11 | `index.ts` reintroduces `PACKAGE_NAME` | barrel Vitest (2), package contract (2), `tests/f01` (2) |
| MV12 | `ambitiousMaxRate` narrowed to the literal `0.3` | widened-type `tsc` probe |
| MV13 | barrel leaks `vo2OfVelocity` | barrel surface + private-helper pin |
| MV14 | `Math.random() * 1e-12` added to the result | determinism (9) + purity scan |
| MV15 | argument-less `new Date()` in `vdot.ts` | purity scan |
| MG1 | a seventh file under `src` | exact 6-file pin (contract + `tests/f01`) |
| MG2 | `zod` declared in `packages/fitness/package.json` | dependency-free pin (contract + `tests/f01`) |
| MG3 | `vdot.ts` imports `@coach/shared` | relative-specifier guard (+ env matrix compile) |
| MG4 | barrel imports instead of only re-exporting | barrel grammar + "imports nothing" |

## Extra Checks

- **Security / XSS:** the package takes numbers only and parses, renders or interprets no
  string. Six payloads (`<script>alert(1)</script>`, `8542; process.exit(1)`,
  `'; DROP TABLE users; --`, `${__proto__}`, `0x10`, `1e400`) in both argument positions throw
  `RangeError`, nothing executes, and a following valid call still returns the Appendix value.
  No `eval(`/`Function(`/`require(` in the package (purity scan).
- **Offline / 375 px:** not applicable — no UI, no network, no storage, no service worker in
  this card (DR-39); the build baseline is unchanged, so the shipped bundle is untouched.
- **Privacy invariants:** no `fetch`/`XMLHttpRequest`, no `localStorage`/`sessionStorage`/
  `indexedDB`/`document.cookie`, no `console.`, no `process`, no clock, no randomness anywhere
  under `packages/fitness/src` (purity scan, all files including the colocated tests). The
  module cannot log or transmit training data. Fixtures are synthetic Appendix A/C values; no
  real health data and no secret is present (the existing `tests/f01` secret scan is green).
- **Determinism / environment:** 8-combination `NODE_ENV` × `TZ` byte-identity (above), plus
  5-repeat `Object.is` identity, call-order independence and a 64-cell stability grid.
- **Concurrency/flakiness:** both Phase 3 layers were run 3× with identical counts; no retry
  was used to obtain green. The Phase 3 node run is isolated from `pnpm build` (DR-35 C).
- **Regression:** `tests/f01` **77/77**, `tests/f02` 38/38, `f03` 76/76, `f04` 121/121,
  `f05` 89/89, `f06` 56/56, `f07` 56/56, `tests/phase-02` 264/264, all with zero `not ok`;
  root `pnpm test` 51 files / 1190 tests ×4 `NODE_ENV`.

## Notes (non-blocking, no developer action required)

- **N1 — `0.8` scanner scoping (resolves the dev report's flag).** See §AC-F01-5 scan decision:
  formula coefficient, excluded by digit-aware boundaries, with positive/negative controls so
  the scoping is explicit rather than a silent relaxation. No test was loosened.
- **N2 — DR-18 sanity bounds stay module-private in `vdot.ts`.** `MAX_DISTANCE_M = 200_000` and
  `MAX_TIME_S = 604_800` are not keys of `FITNESS_CONFIG`. This is conformant: REQ-F01-2's key
  list has no sanity bound and DR-18 owns the bounds, and the AC's `200` refers to
  `bisectionIterations`. Consequence for later cards: the guards cannot be overridden through
  config. PM may want to record the intended owner of the bounds (no code change proposed).
- **N3 — `index.test.ts` still names `PACKAGE_NAME`, but only to assert its absence**
  (`expect('PACKAGE_NAME' in barrel).toBe(false)`). The card says the barrel test "no longer
  asserts `PACKAGE_NAME`"; the delivered form asserts the retired symbol's **absence**, which is
  the `packages/shared` / `packages/storage` precedent and a stricter pin. QA's guard accepts a
  mention only when it is paired with `toBe(false)`.
- **N4 — two exact-set pins are point-in-time.** The `src` = 6-file pin exists in
  `tests/f01/workspace-contract.test.mjs` (the durable guard, extended per feature by DR-39)
  and in this card's `f01-package-contract.test.mjs`. Both must be extended by the F02 card
  (6 → 8) when `equivalent-time.ts` lands; the Phase 3 suite carries a header note saying so.
- **N5 — QA suite TypeScript is not typechecked by a root gate.** `tests/**` is outside every
  `tsconfig` include (the `packages/fitness` project compiles `src` only), so `pnpm typecheck`
  does not cover the QA files; their type-correctness is exercised at runtime plus the explicit
  `tsc --strict` probe. Same class as the Phase 02 note (`DR-27 B`).
- **N6 — `config.ts` accepted as the only threshold owner including the §3.2 formula order.**
  `bGoalRates`/`predictionDistancesM` are `Object.freeze`d twice (members and the array), so a
  later `as const` refactor cannot quietly drop the runtime freeze; the freeze tests pin it.

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | — | No defect found: 0 blocker / 0 major / 0 minor. |

## Verdict

**PASS WITH NOTES**

All nine acceptance criteria pass on evidence QA produced itself (independent recomputation,
source scans, environment matrix, root-gate commands and 19 mutation controls). No production
change was requested and no test was weakened; the `tests/f01` adaptation is the one
PM-authorized, scoping-only guard change and it made the suite stricter (77 tests, six positive
pins replacing five placeholder assertions for one package).
