# F02 Gate

- Result: **ACCEPT**
- Rework loop: **0**
- Feature: F02 — `equivalentTime(vdot, distance_m)`: equivalent race times by bisection
  (`docs/reports/phase-03/features/F02-equivalent-time.md` as amended by **DR-41**, REQ-F02-1 …
  REQ-F02-8, AC-F02-1 … AC-F02-8)
- Evidence checked: developer report (round 0 + the round-1 addendum under DR-41 A), QA test report
  (`…-test-report.md`) including the AC table, the DR-41 amendment-assessment table, the 21-row
  mutation table, the `NODE_ENV` × `TZ` 8-combination matrix and the QA-run root-gate command table;
  PM arithmetic and guard-diff review.
- Open defects: **none** (0 blocker / 0 major / 0 minor; QA verdict **PASS WITH NOTES**;
  **1 equivalent mutant M09** recorded, no untested behaviour)
- Next: **F03** — `trainingPaces` (`features/F03-training-paces.md`), rework loop 0

## 1. Decision

ACCEPT at rework loop 0. All eight acceptance criteria pass on QA-produced evidence, verified
against the **amended** card (DR-41 C / D); no criterion was reinterpreted, no tolerance widened
beyond the DR-41 C ruling, no assertion lowered. Round 0 stopped on a PM card omission (resolved by
DR-41 A, **not** a rework — no QA round had run); round 1 delivered exactly the authorized one-name
pin edit and changed **no** production code and **no** other test. The developer stayed inside the
Allowed Files: `packages/fitness/src/{equivalent-time.ts,equivalent-time.test.ts,index.ts}` (+1
barrel line, card Interface Contract form) and `packages/fitness/src/index.test.ts` (one additive
name) + the dev report. `config.ts`, `vdot.ts`, their colocated tests, `package.json`,
`tsconfig.json`, `pnpm-lock.yaml`, every root config and every `tests/**` file are untouched by the
developer (QA-confirmed).

| AC | Verdict | Evidence excerpt (QA-run) |
|---|---|---|
| AC-F02-1 | PASS | composed from the measured `v0 = vdotFromResult(21097.5, 8542) = 29.72477198378049` (Δ 0.0048 ≤ 0.05): **1855, 3859, 8542, 17 516** — all Δ **0 s** (±1 s) |
| AC-F02-2 | PASS | composed from `v1 = vdotFromResult(42195, 14400) = 37.904316180851566` (Δ 0.0043): **1514, 3142, 6966, 14 400** — all Δ **0 s**; 4:00:00 fixed point back out |
| AC-F02-3 (amended, DR-41 C) | PASS | 36 cells: integer in `[1, 172 800]`, **0** nearest-second (tolerance-free) violations; worst deviations **0.07266** at 1 000 m (band 0.10) and **0.04311** at 5 000 m (band **0.05, unchanged**); 10 000 seeded rounding-bracket cases 0 failures; real bracket failures `equivalentTime(30, 1)` and `equivalentTime(5, 200_000)` each `RangeError` naming `vdot` + `distance_m` |
| AC-F02-4 | PASS | 5 000 m and 21 097.5 m strictly decreasing over VDOT 15…70; VDOT 15 / 29.7247 / 50 strictly increasing over 1 km…100 km |
| AC-F02-5 (amended, DR-41 D) | PASS | `equivalentTime(30,400)=121`, 400 m fixed point 60, `equivalentTime(5,1)=1`, `equivalentTime(30,200000)=82796`; min endpoint **1**; max endpoint **172 800** reached at 200 000 m (`vdot(200000,172800)=10.697…`); 5 km / 42 195 m 48 h attempts throw `RangeError` (`vdot(5000,172800)=-5.354…`, `vdot(42195,172800)=-2.384…`); 2 h half 7200; 6 h marathon 21 600 |
| AC-F02-6 | PASS | 13-row rejection matrix (`vdot` 0/−1/NaN/±∞; `distance_m` 0/−5/NaN/±∞/200 001) all `RangeError` containing the argument **and** the value, never `TypeError`; 10 non-numeric casts and 6 XSS payloads rejected in both positions |
| AC-F02-7 | PASS | in-process 5 repeats `Object.is`, order-independent, 64-cell grid stable; 8-combination `NODE_ENV` × `TZ` child-process matrix byte-identical (child echoes its own TZ/`NODE_ENV`); Phase 3 Vitest **277/277** under all 8 combinations and 3/3 repeated runs; node suites **66/66**, zero `not ok` ×3; source scan: only `./config`/`./vdot` imports, exactly one `for` driven by `FITNESS_CONFIG.bisectionIterations`, no `while`/`do`/`break`, 23 purity patterns clean over all 8 files, 7 VDOT coefficients absent from `equivalent-time.ts` |
| AC-F02-8 | PASS | exact runtime surface `['FITNESS_CONFIG','equivalentTime','vdotFromResult']`, identity with the module, no `PACKAGE_NAME`/private leaks; flat `src` = **8** files; manifest/tsconfig unchanged, zero deps, lockfile importer `{}`; root gates below |
| REQ-F02-2 / REQ-F02-3 | PASS | config pin `bisectionIterations=200`, bracket `1..172800`; an independent 200-step half-up reference matches exactly on all 36 cells + 14 boundary/Appendix cases + 10 000 seeded pairs; a 20-step probe differs (reference not vacuous) |

Root `pnpm test` arithmetic (measured): F01 **51 files / 1190 tests** → **52 files / 1247 tests**
(+1 file / +57 tests = the new `equivalent-time.test.ts`; no earlier test removed).
`packages/fitness` = **4 files / 108 tests** (57 + 34 + 13 + 4).

## 2. DR-41 rulings — confirmed as used (QA evidence)

**A. The authorized developer edit — CONFIRMED, exact scope.** `packages/fitness/src/index.test.ts`
changed by `+5 / −1` (`git diff` is the single array; the `−1/+5` is Prettier reflowing the
now-longer array): `expect(Object.keys(barrel).sort()).toEqual(['FITNESS_CONFIG', 'equivalentTime',
'vdotFromResult'])`. The pin stays an exact `toEqual` set and is **stricter** (three contract names
instead of two); nothing else in the file changed, nothing deleted/skipped/loosened. Consequences
measured and confirmed: root `pnpm test` **52 files / 1247 tests ×4 `NODE_ENV`** fully green
(round 0 was 1246/1247 on that one assertion), and the round-0 `tests/f01/clean-clone` cascade is
gone (`AC-F01-4` and `REQ-F01-6` subtests green again). Mutual non-vacuity: QA's barrel suite and
mutant N18 (`leakedHelper` exported through the barrel) plus M17 (dropped re-export) prove the
three-name surface bites.

**B. QA-owned pin adaptations — CONFIRMED in writing (DR-10 / DR-39 terms: additive, scoping-only,
stricter).** All three were named in the card's QA-owned line (DR-40 (c) N4) and ruled at DR-41 B;
QA applied exactly them:

| File | Change | Diff | Red before → green after |
|---|---|---|---|
| `tests/f01/workspace-contract.test.mjs` | exact `packages/fitness/src` set **6 → 8**; `files.length >= 6` guard unchanged; barrel assertion still "relative re-exports only" | `+4 / −2` | **56/57** (exact 6 vs 8 actual) → **57/57** |
| `tests/phase-03/f01-package-skeleton-and-vdot/f01-package-contract.test.mjs` | `F01_SRC_FILES` **6 → 8**, comment/title updated; the exact-set `deepStrictEqual` at `:173-174` unchanged in form; `files.length >= 6` scan guard unchanged | `+9 / −6` | **38/39** (`not ok 1` exact-set) → **39/39** |
| `tests/phase-03/f01-package-skeleton-and-vdot/f01-barrel.acceptance.test.ts:21` | exact runtime-surface array gains `equivalentTime` (three-name `toEqual`) | `+6 / −2` | Phase 3 Vitest **98/99** → **15 files / 277 tests** |

Measured `tests/f01` **77/77** with **zero `not ok`** (F01 baseline 77 → 77: the 6 → 8 extension
flips an existing red `it` green and adds no test — the card's "77/77 again" prediction confirmed as
measured). No assertion deleted, skipped, focused, converted to `>=` or lowered; no other `tests/**`
file touched (PM diff review matches the report). PM **correction re-confirmed**: the dev report's
round-0 Known Gap 5 claim that `f01-package-contract.test.mjs` "still passes at 6 files" was wrong —
the round-1 addendum records the measured `not ok 1`, and QA extended it; the `files.length >= 6`
scan is the only relaxed guard and stays as delivered.

**C. AC-F02-3 amended form — USED, with the ruling's exact numbers.** QA asserted **(a)** the
tolerance-free nearest-second criterion as the binding one (0 violations of 36), **(b)** the
per-distance bands with **0.05 unchanged from 5 000 m up** (worst 0.0431 — thin headroom kept
intact, never widened) and **0.10 at 1 000 m** (worst 0.0727; never tightened back to 0.05), and
**(c)** the two **real** bracket-failure cases in place of the retired vacuous clause. QA's own
assessment agrees the amended form is appropriate and non-weakening.

**D. AC-F02-5 amended form — USED.** The 48 h endpoint was asserted at **200 000 m** with a target
just inside the measured slow limit (`equivalentTime(vdot(200000,172800), 200000) === 172 800`;
`+0.01` inside → 172 699); the 5 000 m and 42 195 m 48 h attempts throw `RangeError` naming `vdot`
(measured `-5.354…` and `-2.384…`), which QA agrees is the literal REQ-F02-5 behaviour, not a
defect. Forward note stands: backlog **`B-03-03`**.

**E. Unchanged ACs — CONFIRMED.** AC-F02-1 / AC-F02-2 (±1 s, composed per DR-38 item 1),
AC-F02-4, AC-F02-6, AC-F02-7 and AC-F02-8 stand exactly as written and pass above. No other
tolerance, threshold or assertion changed anywhere.

## 3. Notes N1-N5 — ruled

- **N1 (AC-F02-3(a) is grid-scoped in practice) — CONFIRMED as the contract, no card change.** The
  nearest-second-in-VDOT criterion binds on the contracted 36-cell grid (0 violations); outside it,
  at high VDOT and short distances, the **mandated** half-up *time* rounding (REQ-F02-1/2/3) can
  return a second whose VDOT distance is marginally larger than a neighbour's (3 of 10 000 seeded
  pairs, e.g. d=2561.44 m, v=64.1306 → 467 with |ΔVDOT| 0.077202 vs 468 at 0.077165). The
  implementation matches the independent 200-step half-up reference on **all 10 000** cases, so this
  is a mathematical limit of the required rounding, **not** an implementation deviation and **not** a
  defect. AC-F02-3 already opens "on an independent grid" — the wording is confirmed grid-scoped as
  written; **no card amendment is required** and none is made. Forward callers (Phase 9 predicted
  times, F05 B-goal table) are unaffected: sub-0.3 % VDOT nearest-neighbour differences at sub-3 km
  distances change no displayed second. No backlog item.
- **N2 (iteration count beyond double convergence; M09) — ACCEPTED.** With a `Number` bracket of
  width 172 799 s, bisection reaches ULP precision in ≈53–60 steps, so the contracted **200** steps
  are behaviorally indistinguishable from 60+ but structurally enforced (config-driven count, single
  `for`, no early exit/`while` — mutants M12/M13 killed) and by exact equality to the independent
  reference. Returning `lo` instead of the midpoint (**M09**) is therefore an **equivalent mutant**
  after convergence (bit-identical on all 178 F02 tests), **not** untested behaviour; recorded as
  equivalent exactly as the Phase 02 precedent (ML4/ML6/ML7, DR-31). Mutant accounting confirmed:
  **21 mutants / 20 killed / 1 equivalent**. No developer action.
- **N3 (QA-side fixture corrections during the first QA run) — ACCEPTED as informational.** The
  initial edge grid paired `distance_m = 1` with VDOT 15 (correctly rejected — 1 m's bracket-side
  VDOT is 5.212, i.e. 15 is faster than the bracket can express) and the determinism interleave
  reused the same invalid pair; QA corrected its own fixtures to `equivalentTime(5, 1)` / valid edge
  distances, and refined the seeded property to the contract-exact rounding bracket after measuring
  N1. No delivered tolerance or assertion was weakened; nothing product-side was involved. No action.
- **N4 (earlier-phase build-bearing suites race under concurrent `node --test`) — RULING: real
  harness artifact, standing procedure adopted, no test change.** `tests/f03/build.test.mjs` and
  `tests/f05/build-artifacts.test.mjs` both invoke `pnpm build` against the shared repo `dist`, so
  running `node --test tests/f03/*.test.mjs … tests/f07/*.test.mjs` in one concurrent process made
  `tests/f05/build-artifacts.test.mjs` see a partially rewritten `dist` (precache missing
  `index.html`); `tests/f05/build-artifacts.test.mjs` alone is **15/15** and the same suites with
  `--test-concurrency=1` are **398/398** with zero `not ok`. **Standing rule for every later
  regression and fresh-clone claim in this phase: build-bearing earlier-phase suites are run
  sequentially** (`--test-concurrency=1`), and the count is reported as measured (398/398 for
  `tests/f03`…`f07`; `tests/f02` 38/38 unaffected; `tests/f01` 77/77 unaffected). No test, fixture
  or config edit; nothing backlogged as a defect — recorded as **`B-03-05`** (non-blocking
  observation, owned by the Phase 3 phase-regression card and any future regression run).
- **N5 (F02 uncommitted at QA time) — RULING: opened as `B-03-04`.** All F02 numbers are
  working-tree evidence at HEAD `59dbb3a`; commit + fresh-clone re-check are the orchestrator/PM
  items (§7 below).

## 4. Standing gate checks re-confirmed at this gate

- `pnpm install --frozen-lockfile` 0, lockfile untouched (no dependency — DR-37). ✔
- `pnpm lint` 0; `pnpm format:check` 0. ✔
- `pnpm typecheck` → **8** `Done` lines (B-01-01). ✔
- `pnpm test` from the repo root with `NODE_ENV` unset / `development` / `test` / `production` →
  **52 files / 1247 tests** in all four (B-01-15, DR-12 B rule 5). ✔
- Every `node --test` claim reports **zero `not ok`** lines (DR-33 C): `tests/f01` 77/77,
  `tests/f02` 38/38, `tests/f03…f07` 398/398 (`--test-concurrency=1`, N4), `tests/phase-02`
  **264/264**, Phase 3 QA node **66/66** ×3. ✔
- The Phase 3 Vitest runner runs **isolated** (DR-35 C): 15 files / **277** tests ×3 identical, no
  retry used to obtain green. ✔
- `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip
  108.18 kB, precache 7 entries / 347.71 KiB). ✔ No UI/network/storage/secret surface: the 375 px /
  offline / privacy manual checks remain not applicable (DR-39 last bullet); privacy invariants
  proven by the 23-pattern purity scan over all 8 files with synthetic bite samples. ✔
- Mutation controls: **21 mutants / 20 killed / 1 equivalent (M09)**, run in a throwaway copy under
  the session scratchpad — the repository was never mutated (M01-M08, M10-M21 killed by QA suites,
  including the guard mutants M13-M18). ✔

## 5. Guard watch — next extension (F03)

F03 adds `paces.ts` + `paces.test.ts` and one runtime barrel export (`trainingPaces`), so the exact
point-in-time pins move as follows — **all QA-owned except one, all extended additively, never
loosened**:

- `tests/f01/workspace-contract.test.mjs`: exact `packages/fitness/src` set **8 → 10**.
- `tests/phase-03/f01-package-skeleton-and-vdot/f01-package-contract.test.mjs`: `F01_SRC_FILES`
  exact set **8 → 10** (the same pin QA just extended).
- `tests/phase-03/f01-package-skeleton-and-vdot/f01-barrel.acceptance.test.ts:21`: the exact
  runtime-surface array gains the single name `trainingPaces` (four names).
- `tests/phase-03/f02-equivalent-time/f02-package-contract.test.mjs`: `F02_SRC_FILES` exact set
  **8 → 10** (incl. the `F02_SRC_FILES.length === 8` assertion at `:107`).
- `tests/phase-03/f02-equivalent-time/f02-barrel.acceptance.test.ts:20`: the exact runtime-surface
  array gains `trainingPaces` (four names).
- **Developer-owned** (already in F03's Allowed Files, pre-authorized by DR-41 A's forward rule):
  `packages/fitness/src/index.test.ts` — the exact array gains exactly `'trainingPaces'`; the
  `TrainingPaces` **type** re-export is erased at runtime and does not appear in it.

**F03 card amended at this gate** (same class as DR-40 (c) N4 / the `D-01-F06-1` rule): the QA-owned
line now names those earlier `tests/phase-03/**` point-in-time pins; F04, F05 and F06 cards are
amended with the standing form so their turn needs no stop. F03 QA owns
`tests/phase-03/f03-training-paces/**`; `tests/phase-02` package-wide scans (they walk
`packages/shared/src` only), `tests/f04/dependency-contract.test.mjs` (`packages/fitness` importer
stays `{}`), `tests/f01/clean-clone.test.mjs`, `tests/f01/scope-boundary.test.mjs` (no
`negative|scratch|tmp|probe` file names — a note for F03's future files), `tests/f07/**` and
`tests/phase-02/f11-readme-phase2-refresh/**` stay untouched and green.

## 6. Fresh-clone status — NOT clean (commit authorized)

- **F01 commit exists**: QA's environment records HEAD `59dbb3a`
  (`phase-03: fitness package skeleton, FITNESS_CONFIG and vdotFromResult [F01]`) — the `B-03-02`
  commit half is **done**; its fresh-clone re-check is still outstanding.
- **F02 is uncommitted** → **`B-03-04`** opened: orchestrator commit
  `phase-03: equivalent race times by bisection [F02]` (explicit paths only, never `git add -A`),
  then QA's fresh-`git clone` re-check with the numbers in §8.
- Recommended: **one clone after the F02 commit** covers both outstanding items (`B-03-02` and
  `B-03-04`); a clone pinned to `59dbb3a` alone would cover `B-03-02` with the F01-only numbers
  already recorded in `state.md` §"F01 fresh-clone re-check" (51 files / 1190 tests, `src` 6 files).

## 7. Backlog / records

- **`B-03-04` (open, must close before the Phase 03 gate — commit AUTHORIZED)** — F02 uncommitted:
  commit `phase-03: equivalent race times by bisection [F02]`, explicit paths only, never
  `git add -A` (`apps/web/.vite/`, `.openidea/`, the pre-existing `.commandcode/taste/taste.md`
  modification stay out): `packages/fitness/src/equivalent-time.ts`,
  `packages/fitness/src/equivalent-time.test.ts`, `packages/fitness/src/index.ts`,
  `packages/fitness/src/index.test.ts`, `tests/f01/workspace-contract.test.mjs`,
  `tests/phase-03/f01-package-skeleton-and-vdot/f01-package-contract.test.mjs`,
  `tests/phase-03/f01-package-skeleton-and-vdot/f01-barrel.acceptance.test.ts`,
  `tests/phase-03/f02-equivalent-time/**`, the F02 reports (card, dev report, test report, gate) and
  the PM doc updates. `packages/fitness/package.json`, `packages/fitness/tsconfig.json` and
  `pnpm-lock.yaml` are **unchanged and must stay out**. Then QA's fresh `git clone` re-check at that
  HEAD expects: clone `git status --porcelain` empty before and after;
  `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm typecheck` **8** `Done`;
  `pnpm test` **52 files / 1247 tests** with `NODE_ENV` unset / `development` / `test` /
  `production` (`packages/fitness` **4 files / 108 tests**); `pnpm format:check` 0; `pnpm build` =
  pinned baseline; `pnpm test:e2e` 0 with the Phase 9 notice; `tests/f01` **77/77** (exact flat
  **8**-file `src` set), `tests/f02` 38/38, `tests/f03…f07` **398/398** with
  `--test-concurrency=1` (N4; total **513/513**); `tests/phase-02` **264/264 with zero `not ok`**;
  Phase 3 QA Vitest **15 files / 277 tests** (isolated, ×3) and Phase 3 QA `node --test`
  **66/66** (×3) with zero `not ok`.
- **`B-03-05` (open, non-blocking — note N4 ruling)** — build-bearing earlier-phase suites
  (`tests/f03/build.test.mjs`, `tests/f05/build-artifacts.test.mjs`) invoke `pnpm build` against the
  shared repo `dist` and race when run in one concurrent `node --test` process (`tests/f05` alone
  15/15, sequential 398/398, zero `not ok`). Action: every regression/fresh-clone run in this phase
  and later runs the build-bearing suites sequentially and reports the count as measured. No test
  or config edit; a future card may de-race the two suites if a concurrent runner is ever wanted.
- Unchanged and non-blocking: **`B-03-01`** (README drift, owned by the Phase 4 card), **`B-03-03`**
  (48 h bracket reachability, owned by the Phase 9 predicted-times card and F05).
- `B-03-02` (F01 commit + fresh-clone re-check): **commit landed at `59dbb3a`**; the re-check
  remains open and is satisfied by the clone in §6/§7.
- Records: **DR-42** (this gate — ACCEPT, the three confirmed QA pin adaptations, the DR-41 C/D
  confirmation, notes N1-N5 rulings, the sequential build-suite rule, the F03 card amendment,
  `B-03-04` / `B-03-05`).
- Repo hygiene: `apps/web/.vite/` (DR-22) and `.openidea/` are not Phase 3 work and appear in no
  card, commit or evidence.

## 8. Next feature — F03 (`trainingPaces`)

Card `docs/reports/phase-03/features/F03-training-paces.md` (QA-owned line amended at this gate):
`packages/fitness/src/paces.ts` + colocated test, two barrel lines (value + type), the one additive
name `trainingPaces` in the dev-owned barrel pin, QA-owned `tests/phase-03/f03-training-paces/**`
plus the four point-in-time pin extensions in §5. Headline evidence expected: Appendix C row 3
(`trainingPaces(29.7)`: 526 / 443 / 415 / 387 / 355 / 336 ±2 s/km), row 6 (`trainingPaces(37.9)`:
437 / 366 / 341 / 319 / 293 / 277), the §3.3b composition at the measured owner VDOT, the strict
ordering `easySlow > easyFast > marathon > threshold > interval > repetition` on the VDOT grid, and
`src` exactly **10** files. Rework loop 0; no escalation open.
