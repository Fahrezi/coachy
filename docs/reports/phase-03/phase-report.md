# Phase 03 Report — Fitness model (plain race results → VDOT, paces, feasibility)

## Summary

Phase 03 replaces the `packages/fitness` placeholder with the plain-data fitness model every later
phase consumes. `packages/fitness` is now a real, **dependency-free, pure** TypeScript package: one
frozen threshold object plus seven functions, each with colocated Vitest tests.

Delivered (`packages/fitness/src`, exactly **16** flat files, runtime surface exactly **8** names):

- `config.ts` — `FitnessConfig` + the single deep-frozen `FITNESS_CONFIG` (15 keys: 8-week baseline
  window, 0.15 / 0.30 label thresholds, the five B-goal rates `[0.1, 0.15, 0.2, 0.25, 0.3]`, the six
  pace fractions 0.59 / 0.74 / 0.88 / 0.98 / 1.05, smoothing 0.7 / 0.3, 200 bisection iterations, the
  `[1 s, 172 800 s]` bracket and the four prediction distances). No second threshold literal exists
  anywhere else in the package (source-scanned).
- `vdot.ts` — `vdotFromResult(distance_m, time_s)` (§3.2 exactly), `RangeError` naming argument and
  value, no clamp, never `NaN`/`Infinity`.
- `equivalent-time.ts` — `equivalentTime(vdot, distance_m)`: pure 200-step bisection over the config
  bracket, half-up whole seconds, `RangeError` on both bracket failures.
- `paces.ts` — `trainingPaces(vdot)` → `{easySlow, easyFast, marathon, threshold, interval,
  repetition}` in integer s/km (marathon pace reuses `equivalentTime(vdot, 42_195)` — no second
  bisection).
- `baseline.ts` — `selectBaselineVdot(results, now)` (inclusive 56-day window, highest VDOT among
  all-out in-window results, `stale` fallback to the most recent result of any kind, `null` on
  empty, future-dated results ignored, pure integer civil-calendar date validation with no `Date`
  token) and `smoothVdot(old, measured, isRace)` (0.7 / 0.3 blend; a race replaces exactly).
- `feasibility.ts` — `feasibility(currentVdot, goalDistance, goalTime, weeksAvailable, config?)` →
  `{goalVdot, neededGain, neededRate, label, bGoalTable}`; labels `<= 0.15` realistic, `<= 0.30`
  ambitious, `> 0.30` unlikely (zero/negative rate → `'realistic'`), five-row B-goal table over the
  config rates at the four config distances; thresholds overridable via the config only.
- `volume.ts` — `volumeReadiness(profile, templateConstraints, weeksAvailable)` → the +10 % weekly
  rule, the long-run `stepKm` ramp, `missingWeeks`, `peakLongRunShare` (3 dp) and the template
  long-run-share flag (reported, never applied — the +10 % rule is never relaxed). Fail-closed
  `RangeError` guards on degenerate magnitudes (added in rework 1).
- `index.ts` — barrel of relative re-exports; `PACKAGE_NAME` retired.

No UI, no storage, no network, no secrets, no new dependency, no root-config change. Every Phase 3
number is a pure function of its inputs: identical output bytes on every host timezone and every
`NODE_ENV`.

Phase record: branch `phase-03-fitness-model` at **`bfc0c0d`** (`phase-03: volume readiness [F06]`);
six Phase 03 commits `59dbb3a` F01 · `377ecd8` F02 · `ee437ba` F03 · `7683733` F04 · `20631fb` F05 ·
`bfc0c0d` F06; **6/6 feature gates ACCEPT**, **QA full phase regression PASS with 0 defects**, one
rework loop used (F06). Decision records **DR-37 … DR-48**; plan `docs/reports/phase-03/plan.md`;
state `docs/reports/phase-03/state.md` (`awaiting_owner`); QA regression
`docs/reports/phase-03/phase-regression-report.md`.

## Features Accepted

| Feature | Gate | Evidence |
|---|---|---|
| F01 — `packages/fitness` skeleton, `FITNESS_CONFIG`, `vdotFromResult`; placeholder retirement | **ACCEPT** (rework loop 0) — `features/F01-package-skeleton-and-vdot-gate.md` | QA **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor, **9/9 ACs PASS**, **19 mutants / 19 killed**. Appendix C rows 1 + 4: `vdotFromResult(21097.5, 8542)` = 29.72477198378049 (Δ 0.0048 ≤ 0.05 of 29.72), `vdotFromResult(42195, 14400)` = 37.904316180851566 (Δ 0.0043 ≤ 0.05 of 37.90); frozen config (15 keys, `Object.isFrozen` at every level); 15-row `RangeError` matrix naming argument and value, `not TypeError`, ceilings inclusive and not clamped; 23-pattern purity scan; 8-combination `NODE_ENV` × `TZ` byte-identity; `packages/fitness/src` exactly **6** files, dependency-free; Phase 3 QA **7 files / 99 tests** ×3 isolated + **39** `node --test`; `tests/f01` **77/77**; `pnpm test` **51 files / 1190 tests** ×4 `NODE_ENV`; `pnpm typecheck` **8** `Done`; build = pinned baseline. DR-40 |
| F02 — `equivalentTime(vdot, distance_m)` (bisection, 200 iterations) | **ACCEPT** (rework loop 0) — `features/F02-equivalent-time-gate.md` | QA **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor, **8/8 ACs PASS**, **21 mutants / 20 killed / 1 equivalent (M09)**. Appendix C rows 2 + 5 exact (1855 / 3859 / 8542 / 17 516 and 1514 / 3142 / 6966 / 14 400, Δ 0 s); 36-cell inverse grid **0** nearest-second violations (worst 0.07266 at 1 000 m, band 0.10; 0.04311 at 5 000 m, band **0.05 unchanged**); real bracket failures `equivalentTime(30, 1)` / `(5, 200_000)`; `NODE_ENV` × `TZ` 8-combination byte-identity; Phase 3 QA **15 files / 277 tests** ×3 isolated + **66/66** `node --test`; `tests/f01` **77/77**; `pnpm test` **52 files / 1247 tests** ×4 `NODE_ENV`; `src` exactly **8** files. DR-41 (pre-QA rulings), DR-42 (gate), `B-03-05` sequential-suite rule |
| F03 — `trainingPaces(vdot)` (six paces, integer s/km) | **ACCEPT** (rework loop 0) — `features/F03-training-paces-gate.md` | QA **PASS WITH NOTES**, 0 blocker / 0 major / **1 minor `D-03-F03-1` → `B-03-06`** (backlogged, not reworked), **8/8 ACs PASS**, **10/10 mutants killed**. `trainingPaces(29.7)` = 526 / 443 / 415 / 387 / **356** / **337** (deviations 0/0/0/0/+1/+1 vs Appendix C row 3, all inside **±2 s/km**); `trainingPaces(37.9)` = 437 / 366 / 341 / 319 / 293 / 277 **exact**; strict ordering on the grid **and** 10 000 seeded VDOTs; monotonicity; full `RangeError` matrix + 10 non-number casts + extreme finite VDOTs; 8-combination `NODE_ENV` × `TZ`; Phase 3 QA **22 files / 365 tests** ×3 isolated + **31/31** `node --test`; `tests/f01` **77/77**; `pnpm test` **53 files / 1275 tests** ×4 `NODE_ENV`; `src` exactly **10** files. DR-43 |
| F04 — `selectBaselineVdot(results, now)` + `smoothVdot(old, measured, isRace)` | **ACCEPT** (rework loop 0) — `features/F04-baseline-vdot-gate.md` | QA **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor, **8/8 ACs PASS**, **20/20 mutants killed**. Appendix A owner result → `stale` at `vdot === vdotFromResult(21097.5, 8542)` within ±0.05 of 29.72, `result` by identity; inclusive 56/57-day window edge both directions; **10 000/10 000** seeded property cases vs an independent oracle; future-dated results ignored; 63 date-validation tests with no `Date.parse` rollover (leap/century rules, `2026-02-30` rejected); `smoothVdot(30, 33, false)` = **30.9**, `(30, 33, true)` = **33** exact; deep-frozen immutability; 8-combination `NODE_ENV` × `TZ`; Phase 3 QA **28 files / 494 tests** ×3 isolated + **131/131** `node --test`; `tests/f01` **77/77**; `pnpm test` **54 files / 1344 tests** ×4 `NODE_ENV`; `src` exactly **12** files. DR-44 |
| F05 — `feasibility` (+ B-goal table) | **ACCEPT** (rework loop 0) — `features/F05-feasibility-gate.md` | QA **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor, **8/8 ACs PASS**, **20/20 mutants killed**. The Phase 3 acceptance headline: `feasibility(vdotFromResult(21097.5, 8542), 42195, 14400, 30)` → **`label === 'ambitious'`**, `goalVdot` 37.904316 (Δ 0.004 of 37.90), `neededGain` 8.179544 (Δ 0.00046 of 8.18), `neededRate` 0.272651 (Δ 0.00005 of 0.2727), five rows at `[0.1, 0.15, 0.2, 0.25, 0.3]`; Appendix C row 8 marathon column **16 223 / 15 647 / 15 113 / 14 615 / 14 149** (Δ 0 s, ±1 s) with `vdotAfterWeeks` 32.7248 … 38.7248, half/10K/5K columns Δ 0 s; the four label boundaries on both sides (0.1500000012 → `ambitious` proving the **unrounded** comparison; exactly 0.15 → `realistic`, exactly 0.30 → `ambitious`, 0.30001 → `unlikely`); zero/negative gain → `realistic`; three config overrides change only the label/row count; full `RangeError` matrix with 1 m / 200 000 m / 604 800 s accepted; 8-combination `NODE_ENV` × `TZ`; purity scan over 14 files; 10 000 oracle cases; Phase 3 QA **36 files / 594 tests** ×3 isolated + **169/169** `node --test`; `tests/f01` **77/77**; `pnpm test` **55 files / 1398 tests** ×4 `NODE_ENV`; `src` exactly **14** files, seven names. DR-45 |
| F06 — `volumeReadiness(profile, templateConstraints, weeksAvailable)` (+10 % weekly rule, long-run ramp, share flag) | **ACCEPT at rework loop 1 (round 2)** — `features/F06-volume-readiness-gate.md` | Round 1 was **SEND BACK** on `D-03-F06-1` (DR-46): three guard-valid input classes returned **successfully** with `Infinity` (`maxWeeklyIncreasePct` in `(0, ≈1.11e-14]` → `1 + pct/100 === 1` → `Math.log(1) === 0`; `avgWeeklyKm4w: Number.MIN_VALUE`; `longRunStepKm: Number.MIN_VALUE`), breaching REQ-F06-8 / AC-F06-6 / `volume.ts:110`. Ruling: **fail closed with `RangeError`** — no clamp, no `Math.log1p` rewrite, tolerance-free condition, **no `1e-14` literal**. Rework 1 landed exactly R-01's scope (`volume.ts` 249 → 283 lines: guards (a)/(b)/(c) + the final finite-result invariant; no export/signature/file-set change, `src` still **16**, runtime surface still **8** names, nothing in `tests/**` touched). Round 2 evidence: QA **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **`D-03-F06-1` CLOSED**, **8/8 ACs PASS** — two-sided repro (the three calls returned `Infinity` against the pre-rework mirror, throw `RangeError` naming argument + value against the delivered code; QA pin file 8 failed / 9 passed on the mirror → **17/17** delivered); finiteness-not-magnitude (`1e-13` succeeds, `avgWeeklyKm4w: 1e-9` → `peakWeeklyKm: 1e9` @10 % → **435** weeks, `longRunStepKm: 1e-9` → **18e9**, `1e308` ratio ok / `1e309` throws); **175**-call valid grid + **10 000**-case extreme-magnitude sweep → **0** non-finite fields (guard counters 2 801 / 1 797 / 819); every round-1 value unchanged (owner scenario `toEqual`: 9 / 18 weeks, `missingWeeks` 0, `ready` true, share **0.682**, flag true; 8-week case `missingWeeks` 10 with the flag true — the +10 % rule never relaxed); 72-row invalid-input matrix; 8-combination `NODE_ENV` × `TZ`; purity/source scans 14/14; targeted mutation set **7 controls: 6 killed / 1 equivalent (M05)** — **no overall F06 mutation score claimed**; F06 QA **8 files / 148 tests** ×3 isolated. DR-46, DR-47 |

Feature gate totals: **6/6 ACCEPT**, **0 blocker / 0 major / 0 minor open**; rework loop **1** used
(F06, closed); `D-03-F03-1` backlogged as `B-03-06`, `D-03-F06-1` and `D-03-F06-2` closed.

## Commands / Regression

QA full Phase 03 regression, **fresh clone** (`git clone --no-hardlinks --branch
phase-03-fitness-model`) at **`bfc0c0daeecc5f2768ac2b4a09b855f024b5a38b`**, verdict **PASS**, **0
defects** (0 blocker / 0 major / 0 minor). Source: `docs/reports/phase-03/phase-regression-report.md`.
Clone `git status --porcelain` **0 lines** before every command and after all commands.

| Command | Result | Evidence excerpt |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (0) | `Progress: resolved 588, reused 588, downloaded 0, added 588, done` … `Done in 4.2s using pnpm v10.18.0`; only the expected `Ignored build scripts: esbuild, workerd.` notice; `pnpm-lock.yaml` unchanged |
| `pnpm lint` | PASS (0) | `> eslint .` — no findings |
| `pnpm typecheck` | PASS (0) | `Scope: 8 of 9 workspace projects`; **8** `… typecheck: Done` lines (`apps/api`, `apps/web`, `packages/{agent,coach-engine,fitness,planner,shared,storage}`) |
| `env -u NODE_ENV pnpm test` | PASS (0) | `Test Files 56 passed (56)` / `Tests 1486 passed (1486)` |
| `NODE_ENV=development pnpm test` | PASS (0) | `Test Files 56 passed (56)` / `Tests 1486 passed (1486)` |
| `NODE_ENV=test pnpm test` | PASS (0) | `Test Files 56 passed (56)` / `Tests 1486 passed (1486)` |
| `NODE_ENV=production pnpm test` | PASS (0) | `Test Files 56 passed (56)` / `Tests 1486 passed (1486)` |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (0) — **pinned baseline** | `dist/index.html 0.57 kB │ gzip 0.34 kB`, `dist/assets/index-*.css 7.22 kB`, `dist/assets/index-*.js 348.14 kB │ gzip 108.18 kB`, `dist/manifest.webmanifest 0.43 kB`, `dist/registerSW.js 0.13 kB`, `dist/sw.js`, `dist/workbox-abeb32eb.js`, `precache 7 entries (347.71 KiB)` |
| `pnpm test:e2e` | PASS (0) | One stdout line — the honest Phase 9 placeholder notice (no tests run, no results reported) |
| `pnpm --filter @coach/api exec wrangler deploy --dry-run` | PASS (0) — no deploy | `⛅️ wrangler 4.173.1` / `Total Upload: 63.35 KiB / gzip: 16.08 KiB` / `env.DB (coach-app-db)  D1 Database` / `--dry-run: exiting now.` |
| `node --test tests/f01/*.test.mjs` | PASS (0) | `# tests 77 # pass 77 # fail 0`; **0** `not ok` lines — exact flat **16**-file `src` set, 8 runtime names |
| `node --test tests/f02/*.test.mjs` | PASS (0) | `38 / 38`, 0 `not ok` |
| `node --test --test-concurrency=1 tests/f03 … tests/f07` | PASS (0) | `398 / 398`, 0 `not ok` (sequential per DR-42 C / `B-03-05`; f03 76, f04 121, f05 89, f06 56, f07 56) — **Phase 01 total 513/513** |
| `node --test tests/phase-02/f*/*.test.mjs` ×3 | PASS (0) | every run `# tests 264 # pass 264 # fail 0`; **0** `not ok` lines |
| `node --test tests/phase-03/f*/*.test.mjs` ×3 | PASS (0) | every run `# tests 207 # pass 207 # fail 0` (`# suites 71`); **0** `not ok` lines |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` (isolated) | PASS (0) | `Test Files 47 passed (47)` / `Tests 2371 passed (2371)`; also green under `NODE_ENV=production` |
| `pnpm vitest run --config tests/phase-03/vitest.config.ts` ×3 (isolated) | PASS (0) | every run `Test Files 44 passed (44)` / `Tests 742 passed (742)`; durations 6.60 / 6.58 / 6.96 s; also green under `NODE_ENV=production` |
| `pnpm exec vitest run packages/fitness/src` | PASS (0) | `Test Files 8 passed (8)` / `Tests 347 passed (347)` (volume 88) |
| Independent spec-derived probe ×4 `TZ` ×4 `NODE_ENV` | PASS | `PROBE SUMMARY: pass=95 fail=0` under default, `UTC`, `Asia/Jakarta`, `America/Adak`, `Pacific/Kiritimati` and `NODE_ENV` unset / `development` / `test` / `production` |

Independent probe highlights (written from `COACH_APP_BUILD_PLAN_V2.md`, not from the delivered
tests): `vdotFromResult` 29.72477198378049 (Δ 0.0048) / 37.904316180851566 (Δ 0.0043); equivalent
times at 29.72 → 1855 / 3859 / 8542 / 17 516 and at 37.90 → 1514 / 3142 / 6966 (Δ 0 s); paces
526 / 443 / 415 / 387 / 356 / 337 (±2 s/km, worst +1) and 437 / 366 / 341 / 319 / 293 / 277 exact;
**owner example → `label === 'ambitious'`**, `neededRate` 0.27265; Appendix C row 8 marathon column
16 223 … 14 149 (Δ 0 s); label boundaries at exactly 0.15 / 0.30; config overrides; baseline
`stale` + inclusive 56-day window + `smoothVdot` 30.9 / 33; `volumeReadiness` owner 9 / 18 weeks,
share 0.682, flag true, 8-week `missingWeeks` 10; the three F06 non-finite classes throw
`RangeError` naming the argument while `1e-9 → 1e9 @10 %` still returns 435 weeks; purity scan over
the 8 modules (0 hits); `volume.ts` imports nothing; manifest declares no dependency.

Extra checks (regression report): no untrusted text field in Phase 3 (numeric functions only); no UI,
no service-worker change, no storage → 375 px / offline / privacy manual checks not applicable and
the `apps/` diff is empty; no new dependency; commit/clone hygiene — six Phase 03 commits
`59dbb3a … bfc0c0d` (125 files, `+26836/−58`), **no** `.vite/`, `.openidea/` or `taste.md` path in
any of them, no `.env`/`.dev.vars`/`dist/` tracked, `packages/fitness/package.json`,
`packages/fitness/tsconfig.json`, `pnpm-lock.yaml` and every root config unchanged; secret scan
0 hits; 0 skipped/focused/todo tests; **0 `not ok` lines** in every `node --test` run (DR-33 C); the
phase-02 and phase-03 Vitest runners run **isolated** (DR-35 C), longest Phase 03 test 1506 ms
against the 5 s default; no flaky result in any repeat.

Fresh-clone closures: the single clean clone at `bfc0c0d` **closed `B-03-02` (F01 `59dbb3a`),
`B-03-04` (F02 `377ecd8`), `B-03-07` (F03 `ee437ba`), `B-03-08` (F04 `7683733`), `B-03-09` (F05
`20631fb`) and `B-03-10` (F06 `bfc0c0d`)** together — every expected number matched, `tests/f01`
**77/77**, Phase 03 layers **742 + 207**, no feature reopens.

## Known Issues / Backlog

**0 defects** in the phase regression. **Closed at this gate (6):** `B-03-02`, `B-03-04`, `B-03-07`,
`B-03-08`, `B-03-09`, `B-03-10` (commit + fresh-clone re-check, all evidenced by the clone at
`bfc0c0d`).

**Open, non-blocking — each owned by a later card (5):**

- **`B-03-01`** — `README.md` still describes `packages/fitness` as a placeholder and says "no
  training logic ships yet". Deferred on purpose at Phase 3 planning (DR-39) because three
  `tests/phase-02/f11-readme-phase2-refresh` assertions pin those literals byte-for-byte. **Owner:
  the Phase 4 card** (which makes `packages/planner` real, so one README refresh covers two
  packages), which must name those three assertions and authorize a QA-only scoping-only adaptation
  with positive pinning.
- **`B-03-03`** — the 48 h bracket endpoint of `equivalentTime` is reachable only from ≈72.7 km up
  (§3.2's `vo2(v)` goes negative below ≈25.2 m/min); a 48 h request at 5 km / 42 195 m correctly
  throws `RangeError`. F05 discharged its B-goal-table expectation with **no clamp added**. **Owner:
  the Phase 9 predicted-times screen** (display handling).
- **`B-03-05`** — build-bearing earlier-phase suites (`tests/f03/build.test.mjs`,
  `tests/f05/build-artifacts.test.mjs`) race in one concurrent `node --test` process. Standing
  procedure: every regression and fresh-clone claim runs them **sequentially**
  (`--test-concurrency=1`) — honoured in this regression (398/398). No test/config edit.
- **`B-03-06`** — the `Symbol`/`TypeError` class (originally `D-03-F03-1`): a `Symbol` cast throws
  `TypeError` rather than `RangeError` at the guard sites in `paces.ts`, `vdot.ts`,
  `equivalent-time.ts`, `baseline.ts` and `feasibility.ts`. **Minor, backlogged, not reworked:**
  unreachable through the typed `(value: number)` signatures, fail-closed, outside the cards'
  enumerated invalid-input lists. Closing it as "typed-signature boundary sufficient, no code
  change" is acceptable; a later hardening card may add a `typeof` guard. **Owner: a later hardening
  card / the Phase 4 `parseTemplate` boundary** (which must convert or reject untyped input before
  calling these functions).
- **`B-03-11`** — forward note for the **Phase 4 `generatePlan` card**: the planner must (a) seed a
  starting volume for a brand-new runner (`avgWeeklyKm4w: 0` with a rising target is a `RangeError`
  by the F06 ruling) and (b) resolve `maxWeeklyIncreasePct`, `longRunStepKm`, `avgWeeklyKm4w` and
  `peakWeeklyKm` to **non-degenerate** values, because the model now fails closed on degenerate
  magnitudes rather than returning an infinite horizon. Finite-but-huge answers still succeed. The
  planner must **not** add a clamp on the model's behalf.

Mutation-control honesty note (non-blocking): F06's mutation evidence is a **targeted 7-control
set** (6 killed / 1 equivalent `M05`) — **no overall F06 mutation score is claimed** (the round-1
28-mutant harness has no complete run, tool permission denial). F01–F05 each have a complete
mutation set (19/19, 20/21+1 equivalent, 10/10, 20/20, 20/20).

Carried, non-blocking, from earlier phases (unchanged, no Phase 3 action): `B-01-03`, `B-01-05`,
`B-01-09`, `B-01-10`, `B-01-13`, `B-01-15`, `B-02-05`, `B-02-08`, `B-02-10`, `B-02-12`, `B-02-18`,
`B-02-22`.

## Owner Review Checklist

- [ ] branch reviewed (`phase-03-fitness-model` at `bfc0c0d`; six commits `59dbb3a … bfc0c0d`, each
      containing only its feature's explicit paths)
- [ ] reports reviewed (`docs/reports/phase-03/phase-report.md`, `phase-gate.md`,
      `phase-regression-report.md`, `plan.md`, `state.md`, the six `features/F01…F06-*` cards / dev
      reports / test reports / gates, `docs/reports/backlog.md`, `docs/reports/decisions.md`
      **DR-37 … DR-48**)
- [ ] recorded contract defaults confirmed or overridden — `OA-06`
      (`docs/reports/owner-actions.md` §"Phase 03 owner review"): **DR-38** items 1-5 (Appendix C
      vector composition; the 0.15 / 0.30 label boundaries; `now` as a local calendar date with the
      inclusive 56-day window; `volumeReadiness` constraint keys and the reported-never-applied share
      flag; the `stale` fallback scope), **DR-37** (dependency-free package, structural inputs, one
      frozen config object), **DR-41 C/D** (AC-F02-3 tolerance-free nearest-second optimality with
      **0.10 at 1 000 m** / 0.05 from 5 000 m up; AC-F02-5 48 h asserted at 200 000 m), **DR-46/47**
      (F06 fail-closed ruling), and **`B-03-01`** (README refresh deferred to Phase 4)
- [ ] approve or reject with notes — write `docs/reports/phase-03/OWNER_APPROVED.md` (date,
      `Decision: APPROVED`, owner notes, `Authorized next phase: 04`) or record notes in
      `docs/reports/owner-feedback.md`

No manual browser / 375 px / offline check applies (Phase 3 has no UI, no storage, no network).
Nothing is merged into `integration`, no tag exists, and **no `OWNER_APPROVED.md` was written by PM**
— the owner writes it. `m1-ready` is only eligible after the Phase 11 owner approval.
