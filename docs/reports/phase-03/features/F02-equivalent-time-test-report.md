# F02 Test Report

## Scope

F02 — `equivalentTime(vdot, distance_m)`: equivalent race times by bisection
(`docs/reports/phase-03/features/F02-equivalent-time.md`), Phase 3 §3.2 / Appendix C rows 2
and 5, verified against the **amended** card (DR-41 A–E), `docs/reports/phase-03/plan.md`,
`docs/reports/decisions.md` DR-37…DR-41, and the F02 developer report.

QA deliverables written from the card/ACs **before** reading `packages/fitness/src/**`:

| Path | Contents |
|---|---|
| `tests/phase-03/f02-equivalent-time/f02-vectors.acceptance.test.ts` | AC-F02-1 / AC-F02-2 Appendix C rows 2 and 5, fixed points, arity |
| `…/f02-inverse-property.acceptance.test.ts` | AC-F02-3 (a) nearest-second on the 36-cell grid, (b) per-distance bands, (c) reachability + real bracket-failure cases, 10 000-case seeded tolerance-free rounding bracket |
| `…/f02-bisection-reference.acceptance.test.ts` | REQ-F02-2/3: independent 200-step half-up reference, config bracket/step pin, 10 000-case seeded reference equality |
| `…/f02-monotonicity.acceptance.test.ts` | AC-F02-4, two monotonicity tables |
| `…/f02-boundaries.acceptance.test.ts` | AC-F02-5 edges, bracket endpoints, 48 h at 200 km, 5 km/42 km `RangeError`, 2 h half, 6 h marathon |
| `…/f02-invalid-input.acceptance.test.ts` | AC-F02-6 invalid matrix + non-numeric casts + XSS payload rejection |
| `…/f02-determinism.acceptance.test.ts` | AC-F02-7 in-process determinism, arity, whole-second grid |
| `…/f02-barrel.acceptance.test.ts` | AC-F02-8 exact three-name barrel surface, identity, no leaks |
| `…/f02-source-scan.test.mjs` | AC-F02-7 / REQ-F02-6 purity, imports, single fixed `for`, no `while`, no duplicated VDOT coefficient |
| `…/f02-environment-matrix.test.mjs` | AC-F02-7 `NODE_ENV` × `TZ` 8-combination byte-identity |
| `…/f02-package-contract.test.mjs` | AC-F02-8 exact eight-file `src` set, manifest/tsconfig, barrel grammar, dependency-free, lockfile importer |

QA-owned pin adaptations applied (DR-41 B, additive only):

| Path | Change | Diff |
|---|---|---|
| `tests/f01/workspace-contract.test.mjs` | exact `packages/fitness/src` set **6 → 8** (`equivalent-time.ts`, `equivalent-time.test.ts`), title/message updated; `files.length >= 6` guard unchanged | `+4 / −2` |
| `tests/phase-03/f01-package-skeleton-and-vdot/f01-package-contract.test.mjs` | `F01_SRC_FILES` **6 → 8**, comment/title updated; exact-set assertions unchanged; `files.length >= 6` guard unchanged | `+9 / −6` |
| `tests/phase-03/f01-package-skeleton-and-vdot/f01-barrel.acceptance.test.ts` | exact runtime-surface array gains the single name `equivalentTime` (three-name `toEqual`) | `+6 / −2` |

No assertion was deleted, skipped, focused or loosened. No production, config, PM doc, `.env`,
secret, `.openidea/` or taste file was edited; no git write, deploy or secret command was run.

## Environment

- Branch `phase-03-fitness-model`, HEAD `59dbb3a`
  (`phase-03: fitness package skeleton, FITNESS_CONFIG and vdotFromResult [F01]`).
  **Clean clone: no** — F02 is uncommitted, so all evidence is working-tree evidence (same class
  as `B-03-02`); `git status --short -- tests` shows only the three adapted F01 guard files and
  the new `tests/phase-03/f02-equivalent-time/` directory.
- Node v22.19.0, pnpm 10.18.0, Vitest 3.2.7, TypeScript 5.9.3 (repo-local), macOS;
  ambient shell `NODE_ENV=production`, host TZ `Asia/Jakarta`; the environment matrix sets
  `NODE_ENV`/`TZ` explicitly.
- Deterministic tests only: fixed paths, synthetic Appendix A/C vectors, seeded 32-bit
  mulberry32 (no ambient randomness), no network, no clock, no secrets. Phase 3 has no UI,
  storage or network, so no 375 px/offline check applies (DR-39).

## DR-41 amendment assessment (QA ruling check)

| DR-41 item | QA assessment | Measurement / evidence |
|---|---|---|
| **A** — `packages/fitness/src/index.test.ts` allowed one additive name `'equivalentTime'` | **Appropriate.** A developer-owned F01 exact-set pin was invalidated by REQ-F02-7; the edit keeps an exact `toEqual` set and becomes stricter (three names). Developer correctly stopped rather than editing out of scope (`D-01-F06-1` class). | `git diff` is the single array extension; `pnpm test` **52 files / 1247 tests** ×4; QA barrel suite pins exactly `['FITNESS_CONFIG', 'equivalentTime', 'vdotFromResult']` |
| **B** — QA-owned pin extensions re-confirmed (6 → 8, barrel adds one name) | **Appropriate, scoping-only, no weakening.** Red before the edit, green after; exact `deepStrictEqual` sets kept, no "≥" form. | **Before:** `tests/f01/workspace-contract.test.mjs` **56/57** (exact 6 vs 8 actual); `tests/phase-03/f01-…` node **38/39** (`not ok 1` exact-set); Phase 3 QA Vitest **98/99** (two-name barrel pin, received `+ equivalentTime`). **After:** workspace-contract **57/57**, f01 node **39/39**, full `tests/f01` **77/77**, Phase 3 QA Vitest **15 files / 277 tests** |
| **C** — AC-F02-3: tolerance-free nearest-second (binding) + bands 0.05 (≥5 km) / 0.10 (1 km); vacuous "two outside-bracket combinations" retired | **Appropriate.** 0.05 at 1 000 m is arithmetically unattainable with whole-second output; the binding nearest-second criterion is stricter than any tolerance and passes all 36 grid cells. 0.05 from 5 km up is unchanged and measured with thin headroom. | 36-cell grid: **0** nearest-second violations; **0 of 36** cells outside the bracket. Worst round-trip deviations: 1 000 m **0.0726642167629663** (v=50, t=208) ≤ 0.10; 5 000 m **0.043113915452892115** (v=70, t=896) ≤ 0.05; 10 000 m 0.00934; 21 097.5 m 0.00635; 42 195 m 0.00258; 100 000 m 0.00186. Real bracket cases: `equivalentTime(30, 1)` and `equivalentTime(5, 200_000)` each `RangeError` naming `vdot` and `distance_m` (preconditions `vdot(1,1)=5.211988935157222 < 30`, `vdot(200000,172800)=10.697935956790122 > 5`) |
| **D** — AC-F02-5: 48 h endpoint qualified; asserted at 200 000 m; 5 km / 42 195 m 48 h attempts throw | **Appropriate.** §3.2's `vo2(v)` turns negative below ≈25.2 m/min, so the `vdot > 0` guard fires at short distances; that is the literal REQ-F02-5 behavior, not a defect. | Measured `vdot(200000,172800)=10.697935956790122 > 0`; `vdot(5000,172800)=-5.354082995756173 < 0`; `vdot(42195,172800)=-2.3842581670464407 < 0`; `equivalentTime(vdot(200000,172800), 200000) === 172800`; `equivalentTime(+0.01, 200000) = 172699`; 5 km/42 195 m attempts each throw `RangeError` naming `vdot` |
| **E** — no other AC/tolerance/assertion changed | **Confirmed.** AC-F02-1/2/4/6/7/8 stand as written and pass below. | Acceptance table below |

**QA note on the universal reading of AC-F02-3(a):** the nearest-second-in-VDOT criterion holds
on the contracted 36-cell grid, and the seeded 10 000-case property checks the mandated half-up
rounding bracket `vdot(d,t−0.5) ≥ v ≥ vdot(d,t+0.5)` (0 failures) plus exact equality to the
independent 200-step reference (0 mismatches). Outside the fixed grid at high VDOT and short
distances, whole-second *time* rounding (REQ-F02-2/3) can return a second whose VDOT distance is
marginally larger than a neighbour's (3 of 10 000 seeded cases: e.g. d=2561.44 m, v=64.1306 → t=467
|ΔVDOT|=0.077202 vs neighbour 468 `0.077165`; two more at 575 m / 670 m). This is a mathematical
property of the required time-half-up rounding, not an implementation deviation — the
implementation matches the independent 200-step reference on all 10 000 cases. No code change is
proposed; recorded as **N1** for PM awareness (the AC wording is already scoped "on an independent
grid").

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F02-1 — Appendix C row 2 composed from measured VDOT: 5K 1855, 10K 3859, half 8542, marathon 17 516 (±1 s inclusive) | `f02-vectors.acceptance.test.ts` (13 tests) | PASS | `v0 = vdotFromResult(21097.5, 8542) = 29.72477198378049` (Δ from 29.72 = 0.0048 ≤ 0.05); measured times **1855, 3859, 8542, 17 516** — all Δ 0 s |
| AC-F02-2 — Appendix C row 5 composed from measured VDOT: 5K 1514, 10K 3142, half 6966, marathon 14 400 (±1 s inclusive) | same file | PASS | `v1 = vdotFromResult(42195, 14400) = 37.904316180851566` (Δ 0.0043); measured times **1514, 3142, 6966, 14 400** — all Δ 0 s; fixed point 4:00:00 back out |
| AC-F02-3 — 36-cell inverse grid: (a) nearest-second tolerance-free, (b) 0.10 at 1 km / 0.05 at ≥5 km, (c) reachability + real bracket failures | `f02-inverse-property.acceptance.test.ts` (44 tests) + seeded 10 000 property | PASS | All 36 cells: integer in [1, 172 800], **0** nearest-second violations, worst deviations 0.07266 (1 km) and 0.04311 (5 km) inside bands; `equivalentTime(30,1)` / `(5,200000)` `RangeError` naming both args; 10 000 seeded rounding-bracket cases 0 failures |
| AC-F02-4 — monotonicity (strictly smaller time with higher VDOT; strictly larger time with longer distance) | `f02-monotonicity.acceptance.test.ts` (5 tests) | PASS | 5 000 m and 21 097.5 m across VDOT 15…70 strictly decreasing; VDOT 15 / 29.7247 / 50 across 1 km…100 km strictly increasing |
| AC-F02-5 — edges (400 m, 1 m, 200 km), min t=1 exactly, max 172 800 at 200 km, 48 h RangeError at 5 km/42 km, targets outside bracket, 2 h half, 6 h marathon, positive integers | `f02-boundaries.acceptance.test.ts` (12 tests) | PASS | `equivalentTime(30,400)=121`, 400 m fixed point=60, `equivalentTime(5,1)=1`, `equivalentTime(30,200000)=82796`, min endpoint target → **1**, max endpoint at 200 km → **172 800**, +0.01 inside → **172699** (< max, in bracket); 2 h half → **7200**; 6 h marathon → **21600**; fast/slow out-of-bracket `RangeError` naming both args; edge grid all in-bracket integers, no NaN/Infinity |
| AC-F02-6 — invalid input (`vdot` 0/-1/NaN/±∞; `distance_m` 0/-5/NaN/±∞/200 001) → `RangeError` naming the argument and value; no other error type | `f02-invalid-input.acceptance.test.ts` (42 tests) | PASS | 13-row rejection matrix all `RangeError` (never `TypeError`) containing argument + value; 10 non-numeric casts × both positions rejected; 6 XSS payloads × both positions rejected, no execution, valid call after still works |
| AC-F02-7 — determinism & purity: identical results; `NODE_ENV` × `TZ` invariant; source scan no clock/random/I-O, no duplicated VDOT coefficient, no `while`/data-dependent loop | `f02-determinism.acceptance.test.ts` (15), `f02-source-scan.test.mjs`, `f02-environment-matrix.test.mjs`, QA suite runs | PASS | In-process 5 repeats `Object.is`, order-independent, 64-cell grid stable, error messages identical; 8-combination child-process matrix byte-identical and echoes TZ/NODE_ENV; Phase 3 Vitest **277/277** under all 8 `TZ` × `NODE_ENV` combinations and **3/3** repeated runs; node suites **66/66**, 0 `not ok` ×3; source scan: only `./config`/`./vdot` imports, exactly one `for` loop driven by `FITNESS_CONFIG.bisectionIterations`, no `while`/`do`/`break`, 23 purity patterns clean across all 8 files, 7 VDOT coefficients absent from `equivalent-time.ts` |
| AC-F02-8 — barrel exports `equivalentTime`; `src` exactly 8 files; no dependencies; root gates green | `f02-barrel.acceptance.test.ts` (6), `f02-package-contract.test.mjs`, root command table | PASS | Exact runtime surface `['FITNESS_CONFIG','equivalentTime','vdotFromResult']`, identity with module, no `PACKAGE_NAME`/private leaks; flat `src` = 8 files; manifest/tsconfig unchanged, zero deps, lockfile importer `{}`; root gates below |
| REQ-F02-2 / REQ-F02-3 — bisection 200 over `[1, 172 800]`, half-up whole seconds | `f02-bisection-reference.acceptance.test.ts` (41 tests) | PASS | Config pintail: `bisectionIterations=200`, bracket `1..172800`; independent 200-step half-up reference matches exactly on all 36 grid cells + 14 boundary/Appendix cases + 10 000 seeded random pairs; a 20-step probe differs (reference not vacuous) |

### Root gates (each command run by QA)

| Command | Result | Evidence |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 591ms`; lockfile untouched |
| `pnpm lint` | PASS (exit 0) | `eslint .` clean |
| `pnpm typecheck` | PASS (exit 0), **8** `Done` | `pnpm typecheck 2>&1 \| grep -c "typecheck: Done"` → `8` |
| `env -u NODE_ENV pnpm test` | PASS (exit 0) | `Test Files 52 passed (52)` / `Tests 1247 passed (1247)` |
| `NODE_ENV=development pnpm test` | PASS (exit 0) | `52 / 1247` |
| `NODE_ENV=test pnpm test` | PASS (exit 0) | `52 / 1247` |
| `NODE_ENV=production pnpm test` | PASS (exit 0) | `52 / 1247` |
| `pnpm format:check` | PASS (exit 0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0), pinned baseline | `dist/index.html 0.57 kB`, CSS `7.22 kB`, JS `348.14 kB │ gzip 108.18 kB`, `precache 7 entries (347.71 KiB)` |
| `pnpm vitest run --project packages/fitness` | PASS | 4 files / 108 tests (`equivalent-time.test.ts` 57) |
| `pnpm vitest run --config tests/phase-03/vitest.config.ts` ×3 | PASS ×3 | 15 files / **277** tests each run (F01 99 + F02 178) |
| `node --test tests/phase-03/f01-…/*.test.mjs tests/phase-03/f02-…/*.test.mjs` ×3 | PASS ×3 | **66/66**, `# fail 0`, `not ok` count **0** each run (F01 node 39 + F02 node 27) |
| `node --test tests/f01/*.test.mjs` | PASS | **77/77**, `# fail 0`, **0** `not ok` |
| `node --test tests/f02/*.test.mjs` | PASS | 38/38, 0 `not ok` |
| `node --test --test-concurrency=1 tests/f03…f07/*.test.mjs` | PASS | 398/398, 0 `not ok` (see N4) |
| `node --test tests/phase-02/*/*.test.mjs` | PASS | 264/264, 0 `not ok` |

### QA suite determinism matrix (AC-F02-7)

`TZ ∈ {UTC, Asia/Jakarta}` × `NODE_ENV ∈ {unset, development, test, production}` → 8 runs of the
Phase 3 QA Vitest runner, every one: `Test Files 15 passed (15)` / `Tests 277 passed (277)`.
The F02 environment matrix also evaluates compiled `config` + `vdot` + `equivalent-time` in 8
child processes and compares serialized config, 12 `equivalentTime` results and 2 bracket-failure
messages byte-for-byte: identical in all 8 (child echoes the actual TZ/NODE_ENV so the matrix is
non-vacuous).

## Mutation controls

Run in a throwaway copy under the session scratchpad (production files mutated **there only**;
the repository was never edited). **21 mutants / 20 killed, 1 equivalent**:

| Id | Mutation | Result | Killed by (first observation) |
|---|---|---|---|
| M01 | bisection steps `iterations` → `iterations / 10` (20) | KILLED | F02 Vitest 5 failed (`f02-bisection-reference` non-vacuous probe, reference cases) |
| M02 | rounding `Math.floor(seconds + 0.5)` → `Math.floor(seconds)` | KILLED | F02 Vitest 47 failed (reference grid, vectors, property) |
| M03 | fast-side bracket check removed | KILLED | F02 Vitest 5 failed (AC-F02-5 `equivalentTime(30,1)` etc.) + node |
| M04 | slow-side bracket check removed | KILLED | F02 Vitest 5 failed (AC-F02-5 slow side) + node |
| M05 | fast bracket failure clamps to 1 s instead of throwing | KILLED | F02 Vitest 5 failed (RangeError bracket suites) + node |
| M06 | `vdot <= 0` guard relaxed to `< 0` | KILLED | F02 Vitest 4 failed (invalid `vdot 0`) |
| M07 | `!Number.isFinite(vdot)` guard removed | KILLED | F02 Vitest 16 failed (NaN/Infinity invalid matrix, determinism) |
| M08 | bisection comparison sign flipped | KILLED | F02 Vitest 98 failed (vectors/monotonicity/reference) + node |
| M09 | result returns `toWholeSeconds(lo)` instead of midpoint | SURVIVED (equivalent) | After 200 steps the bracket has converged to double precision; `(lo+hi)/2` rounds to `lo` (or `lo === hi`); output is bit-identical on all 178 F02 tests. See N2 |
| M10 | bracket minimum `config 1 s` → `+1` (2 s) | KILLED | F02 Vitest 4 failed (1 m edge, min endpoint) |
| M11 | bracket maximum `config 172 800 s` → `−1` | KILLED | F02 Vitest 2 failed (max endpoint 200 km) |
| M12 | `break` inserted inside the bisection loop | KILLED | F02 Vitest 94 failed (reference/vectors) + node source scan |
| M13 | `for` loop replaced by equivalent `while` loop | KILLED | F02 node source scan (no-`while`/single-`for`) |
| M14 | `Date.now()` inserted into `equivalent-time.ts` | KILLED | F02 node purity scan |
| M15 | VDOT coefficient `0.182258` duplicated in `equivalent-time.ts` | KILLED | F02 node coefficient scan |
| M16 | `node:fs` import added | KILLED | F02 node source/import scan + environment matrix compile |
| M17 | barrel drops `equivalentTime` re-export | KILLED | F02 Vitest barrel suite (3 failed) + package contract |
| M18 | extra `leakedHelper` exported through the barrel | KILLED | F02 Vitest exact three-name surface (1 failed) |
| M19 | delegated distance bound `200 000` → `300 000` in `vdot.ts` | KILLED | F02 Vitest invalid-input distance `200001` (3 failed) |
| M20 | bracket failure messages stop naming `vdot` | KILLED | F02 Vitest bracket failure tests (4 failed) + node |
| M21 | invalid-`vdot` messages stop naming the offending value | KILLED | F02 Vitest invalid matrix (4 failed) |

## Extra Checks

- **Security / XSS:** numbers only. Six payloads (`<script>alert(1)</script>`,
  `30; process.exit(1)`, `'; DROP TABLE users; --`, `${__proto__}`, `0x10`, `1e400`) in either
  argument throw `RangeError` naming the argument, nothing executes, and a following valid call
  still returns the Appendix value. Source scan finds no `eval(`, `Function(`, `require(`,
  network, storage or `console.` in any `packages/fitness/src` file.
- **Offline / 375 px:** not applicable — pure arithmetic package, no UI, no network, no storage
  (DR-39); build baseline unchanged.
- **Privacy invariants:** no `fetch`/`XMLHttpRequest`, no `localStorage`/`sessionStorage`/
  `indexedDB`/`document.cookie`, no `console.`, no `process`, no clock, no randomness, no
  `NODE_ENV`/locale read anywhere under `packages/fitness/src` (23-pattern purity scan over all
  8 files, including colocated tests, with synthetic bite samples). Fixtures are synthetic
  Appendix A/C values; no real health data or secret is present.
- **Regression:** `tests/f01` **77/77**; `tests/phase-03` Vitest **15 files / 277 tests** and node
  **66/66** (×3, zero `not ok`); `tests/f02` 38/38; `tests/f03…f07` **398/398** with
  `--test-concurrency=1` (see N4); `tests/phase-02` node guards **264/264** zero `not ok`; root
  `pnpm test` **52 files / 1247 tests** ×4 `NODE_ENV`; `pnpm typecheck` 8 `Done`; lint/format/build
  green.
- **No skipped/focused/todo tests:** `grep -rn "\.skip\|\.only\|\.todo" tests/phase-03/f02-equivalent-time`
  → none.

## Notes (non-blocking, no developer action)

- **N1 — AC-F02-3(a) nearest-second optimality is grid-scoped in practice.** Holds in all 36
  contracted cells (and is the binding criterion there), but the mandated half-up *time*
  rounding (REQ-F02-2/3) can differ from nearest-in-VDOT for high VDOT at short distances
  outside the grid (3 of 10 000 seeded pairs; e.g. d=2561.44 m, v=64.1306, t=467 vs 468:
  |Δ| 0.077202 vs 0.077165). The module matches the 200-step half-up reference on all 10 000
  cases, so this is a mathematical limit of REQ-F02-2/3, not a code defect. PM may wish to keep
  the AC wording explicitly grid-scoped (it already opens "on an independent grid"); no card
  change is required for acceptance. Forward callers (Phase 9 / F05 B-goal table) are unaffected
  — sub-0.3% VDOT nearest-neighbour differences at sub-3 km races change no displayed second.
- **N2 — iteration counts beyond double convergence and M09.** With a `Number` bracket of width
  172 799 s, bisection reaches ULP precision in ≈53–60 steps, so 200 steps is the contract but
  >60 steps are behaviorally indistinguishable; 20 steps (M01) is killed. Likewise returning `lo`
  instead of the midpoint (M09) is an equivalent mutant after convergence (same rounded second on
  every test), not untested behaviour. The contract is enforced structurally (config-driven
  iteration count, single `for`, no early exit/while) and by the independent reference equality.
- **N3 — QA-side test corrections during the first run (no product change).** The initial edge
  grid included `distance_m = 1` with VDOT 15 (correctly rejected as faster than that bracket's
  max VDOT 5.212), and the determinism interleave used the same invalid pair; both were QA
  fixture errors and were corrected to `equivalentTime(5, 1)` / valid edge distances. Also the
  seeded property was refined from universal nearest-second to the contract-exact rounding
  bracket + reference equality after N1 was measured. No delivered tolerance/assertion was
  weakened.
- **N4 — Earlier-phase build suites race when run concurrently.** Running
  `node --test tests/f03/*.test.mjs … tests/f07/*.test.mjs` in one parallel node process made
  `tests/f05/build-artifacts.test.mjs` see a partially rewritten `apps/web/dist` (precache missing
  `index.html`) because both `tests/f03/build.test.mjs` and `tests/f05/build-artifacts.test.mjs`
  invoke `pnpm build` against the shared repo `dist`. `tests/f05/build-artifacts.test.mjs` alone
  is **15/15**, and the same suites with `--test-concurrency=1` are **398/398** zero `not ok`.
  Harness concurrency artifact, unrelated to F02; QA/future regression should run build-bearing
  suites sequentially.
- **N5 — F02 uncommitted.** All numbers are working-tree evidence; commit + fresh-clone re-check
  remains the orchestrator/PM item (`B-03-02` class).

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | — | No defect found: **0 blocker / 0 major / 0 minor**. |

## Verdict

**PASS WITH NOTES**

All eight acceptance criteria pass on evidence QA produced itself: the Appendix C rows land
exactly (0 s error), the 36-cell inverse property and seeded 10 000-case rounding/reference
properties pass, the DR-41 amendments are appropriate and non-weakening, the adapted QA pins
were red before and green after, root gates are green (52 files / 1247 tests ×4 `NODE_ENV`,
typecheck 8 `Done`, build pinned baseline), and 20/21 mutants are killed (1 equivalent).
No production change was requested and no test was weakened.
