# Phase 03 Regression Report — Fitness model (plain race results → VDOT, paces, feasibility)

## Scope

Full Phase 3 regression at committed HEAD `bfc0c0d` on branch `phase-03-fitness-model`:

- Fresh-clone verification of every Phase 3 acceptance criterion in
  `COACH_APP_BUILD_PLAN_V2.md` "Phase 2: Fitness model (plain data to paces and
  feasibility)" (the prompt, the Appendix C tolerance rule and the acceptance line), §3.2
  (Daniels-Gilbert VDOT, 200-iteration bisection equivalent times, the six training paces,
  the 8-week all-out baseline rule, the 0.7/0.3 smoothing with race replacement), §3.3
  (goal VDOT / needed gain / needed rate, the `<= 0.15` / `0.15-0.30` / `> 0.30` labels,
  the B-goal table at 0.10…0.30, the +10 % weekly rule, the long-run ramp and the explicit
  template flag), §3.3b (owner worked example), Appendix A, Appendix B and Appendix C
  (tolerance: 1 s times, 0.05 VDOT, 2 s/km paces), as constrained by **DR-37 … DR-47**.
- Root toolchain matrix (install, lint, typecheck, four-environment `pnpm test`,
  `format:check`, `build`, `test:e2e`, Worker `wrangler deploy --dry-run` — no real deploy,
  no secret command).
- Both durable regression layers: Phase 01 QA suites `tests/f01` … `tests/f07` (**513**
  expected) and the Phase 02 QA layers — `node --test tests/phase-02/f*/*.test.mjs` (**264**
  expected) and the isolated Phase 02 Vitest runner (**47 files / 2371** expected) — plus the
  Phase 03 QA layers: `node --test tests/phase-03/f*/*.test.mjs` (**207** expected across
  **71** suites) and the isolated Phase 03 Vitest runner (**44 files / 742** expected).
- Three-run determinism for the Phase 03 Vitest runner and for both `node --test` guard
  runs; four-`NODE_ENV` and four-`TZ` repeats (the Phase 02 Vitest runner ran isolated once
  plus once under `NODE_ENV=production`).
- Independent QA probe written from the spec (not from the delivered tests): **95**
  assertions across four host timezones and four `NODE_ENV` values.
- Clone hygiene, commit scope, dependency allowlist, purity, security and secret checks.
- Fresh-clone closure of the outstanding commit/fix backlog items **`B-03-02`**, **`B-03-04`**,
  **`B-03-07`**, **`B-03-08`**, **`B-03-09`** and **`B-03-10`**.

Out of scope by decision, not by omission: UI/labels/formatting (the "model estimates"
caveat, predicted-times screen, HR check) and `Plan`/`AgentSnapshot` fields belong to
**Phase 9**; plan generation, template parsing, pace-token resolution and warning text
belong to **Phase 4**; the Riegel formula is "comparison only; the app uses VDOT"
(Appendix C); strength templates are Appendix D. The `README.md` refresh was deferred to
the Phase 4 card (`B-03-01`).

## Environment

- clean clone: **yes** — `git clone --no-hardlinks --branch phase-03-fitness-model <repo>
  <scratchpad>/regression-clone` (outside the repository; no worktree, no shared objects)
- branch/commit: `phase-03-fitness-model` / `bfc0c0daeecc5f2768ac2b4a09b855f024b5a38b`
  (HEAD; subject `phase-03: volume readiness [F06]`)
- Phase 03 commits in range `3ba2602..bfc0c0d` (6):
  `59dbb3a` F01 skeleton + `FITNESS_CONFIG` + `vdotFromResult` · `377ecd8` F02
  equivalent-time · `ee437ba` F03 training paces · `7683733` F04 baseline VDOT selection
  and smoothing · `20631fb` F05 feasibility label and B-goal table · `bfc0c0d` F06 volume
  readiness
- clone `git status --porcelain`: **0 lines before** every command and **0 lines after** all
  commands (re-checked after install, after `pnpm build` and at the end,
  `2026-12-18T07:14:43Z`)
- Node `v22.19.0`; pnpm `10.18.0`; OS `Darwin 25.6.0 arm64`; date `2026-12-18T07:01:31Z`
- No network-dependent test beyond `pnpm install --frozen-lockfile`; no deploy, no secret
  command (only `wrangler deploy --dry-run`).
- The clone contains **no** `.openidea/`, **no** `apps/web/.vite/`, **no** `.env`/
  `.dev.vars` and no taste modification (`find` at depth 3 over the clone returned nothing;
  `git ls-files` matches nothing under `.vite/`/`.openidea/`/`.env`/`dist/`). The working
  repository carries unrelated local `?? .openidea/` plus a modified
  `.commandcode/taste/taste.md`; **neither is in any Phase 03 commit** (`git log --name-only
  3ba2602..bfc0c0d | grep -cE '\.vite/|\.openidea/|taste\.md'` → **0**) and QA did not
  touch them.

## Commands Run

| Command | Result | Evidence excerpt |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Progress: resolved 588, reused 588, downloaded 0, added 588, done` … `Ignored build scripts: esbuild, workerd.` … `Done in 4.2s using pnpm v10.18.0`; `pnpm-lock.yaml` unchanged (`git status` 0 lines after install) |
| `pnpm lint` | PASS (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | PASS (exit 0) | `Scope: 8 of 9 workspace projects`; **8** `… typecheck: Done` lines: `apps/api`, `apps/web`, `packages/{agent,coach-engine,fitness,planner,shared,storage}` |
| `env -u NODE_ENV pnpm test` | PASS (exit 0) | `Test Files 56 passed (56)` / `Tests 1486 passed (1486)`, `Duration 6.55s` |
| `NODE_ENV=development pnpm test` | PASS (exit 0) | `Test Files 56 passed (56)` / `Tests 1486 passed (1486)`, `Duration 6.14s` |
| `NODE_ENV=test pnpm test` | PASS (exit 0) | `Test Files 56 passed (56)` / `Tests 1486 passed (1486)`, `Duration 6.38s` |
| `NODE_ENV=production pnpm test` | PASS (exit 0) | `Test Files 56 passed (56)` / `Tests 1486 passed (1486)`, `Duration 6.12s` |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) | `dist/registerSW.js 0.13 kB`, `dist/manifest.webmanifest 0.43 kB`, `dist/index.html 0.57 kB │ gzip 0.34 kB`, `dist/assets/index-By-q5NCC.css 7.22 kB │ gzip 2.29 kB`, `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip 108.18 kB`, `✓ built in 1.06s`; `PWA v2.0.0` / `precache 7 entries (347.71 KiB)` / `dist/sw.js`, `dist/workbox-abeb32eb.js` — the pinned baseline exactly |
| `pnpm test:e2e` | PASS (exit 0) | One stdout line: `test:e2e placeholder: the end-to-end suite is not implemented in Phase 1. Real browser e2e coverage (Playwright) arrives in Phase 9 (onboarding and dashboard UI). No tests were run and no results are reported.` |
| `pnpm --filter @coach/api exec wrangler deploy --dry-run` | PASS (exit 0) | `⛅️ wrangler 4.173.1` / `Total Upload: 63.35 KiB / gzip: 16.08 KiB` / `env.DB (coach-app-db)  D1 Database` / `--dry-run: exiting now.` |
| `node --test tests/f01/*.test.mjs` | PASS (exit 0) | `# tests 77 # pass 77 # fail 0`; `not ok` lines: **0** |
| `node --test tests/f02/*.test.mjs` | PASS (exit 0) | `# tests 38 # pass 38 # fail 0`; `not ok`: **0** |
| `node --test --test-concurrency=1 tests/f03 … tests/f07` | PASS (exit 0) | `# tests 398 # pass 398 # fail 0`; `not ok`: **0** (sequential per DR-42 C N4 / `B-03-05`; alone: f03 76, f04 121, f05 89, f06 56, f07 56) |
| `node --test tests/phase-02/f*/*.test.mjs` ×3 | PASS (exit 0) | every run: `# tests 264 # pass 264 # fail 0 # skipped 0 # todo 0` (`# suites 69`); `not ok` lines: **0** |
| `node --test tests/phase-03/f*/*.test.mjs` ×3 | PASS (exit 0) | every run: `# tests 207 # pass 207 # fail 0 # skipped 0 # todo 0` (`# suites 71`); `not ok` lines: **0** |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` (isolated) | PASS (exit 0) | `Test Files 47 passed (47)` / `Tests 2371 passed (2371)`, `Duration 8.63s` |
| `NODE_ENV=production pnpm vitest run --config tests/phase-02/vitest.config.ts` | PASS (exit 0) | `Test Files 47 passed (47)` / `Tests 2371 passed (2371)` |
| `pnpm vitest run --config tests/phase-03/vitest.config.ts` ×3 (isolated) | PASS (exit 0) | every run: `Test Files 44 passed (44)` / `Tests 742 passed (742)`; durations `6.60s` / `6.58s` / `6.96s`; zero `FAIL` |
| `NODE_ENV=production pnpm vitest run --config tests/phase-03/vitest.config.ts` | PASS (exit 0) | `Test Files 44 passed (44)` / `Tests 742 passed (742)` |
| `pnpm exec vitest run packages/fitness/src` | PASS (exit 0) | `Test Files 8 passed (8)` / `Tests 347 passed (347)` |
| Independent QA probe (`node probe.cjs`, scratchpad, spec-derived) ×4 `TZ` ×4 `NODE_ENV` | PASS | `PROBE SUMMARY: pass=95 fail=0` under default, `TZ=UTC`, `TZ=Asia/Jakarta`, `TZ=America/Adak`, `TZ=Pacific/Kiritimati`, and `NODE_ENV` unset/`development`/`test`/`production` |

## Per-Suite Totals

### Phase 01 durable regression (fresh clone)

| Suite | Expected | Actual | Pass | Fail | Skipped | `not ok` lines | Exit |
|---|---|---|---|---|---|---|---|
| `tests/f01` | 77 | 77 | 77 | 0 | 0 | 0 | 0 |
| `tests/f02` | 38 | 38 | 38 | 0 | 0 | 0 | 0 |
| `tests/f03` | 76 | 76 | 76 | 0 | 0 | 0 | 0 |
| `tests/f04` | 121 | 121 | 121 | 0 | 0 | 0 | 0 |
| `tests/f05` | 89 | 89 | 89 | 0 | 0 | 0 | 0 |
| `tests/f06` | 56 | 56 | 56 | 0 | 0 | 0 | 0 |
| `tests/f07` | 56 | 56 | 56 | 0 | 0 | 0 | 0 |
| **Total** | **513** | **513** | **513** | **0** | **0** | **0** | 0 |

`tests/f01` is **77/77** with the exact flat **16**-file `packages/fitness/src` pin, the
retired placeholder assertions replaced by positive pinning, and 8 runtime names pinned.

### Phase 02 `node --test` guards (15 files, 264 tests, ×3 identical)

| File | Tests |
|---|---|
| `f01-record-envelope-and-ulid/f01-source-scan.test.mjs` | 10 |
| `f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs` | 14 |
| `f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs` | 9 |
| `f02-units-and-date-helpers/f02-source-scan.test.mjs` | 14 |
| `f02-units-and-date-helpers/f02-timezone-sweep.test.mjs` | 3 |
| `f03-goal-profile-settings-schemas/f03-source-scan.test.mjs` | 20 |
| `f04-activity-and-strength-schemas/f04-source-scan.test.mjs` | 20 |
| `f05-template-plan-session-schemas/f05-source-scan.test.mjs` | 23 |
| `f06-advice-adjustment-agent-schemas/f06-source-scan.test.mjs` | 30 |
| `f07-review-enums-and-translation/f07-source-scan.test.mjs` | 23 |
| `f08-review-config-pain-late-helpers/f08-source-scan.test.mjs` | 26 |
| `f09-review-schemas/f09-source-scan.test.mjs` | 20 |
| `f10-storage-adapter-and-merge/f10-source-scan.test.mjs` | 31 |
| `f10-storage-adapter-and-merge/f10-typecheck.test.mjs` | 2 |
| `f11-readme-phase2-refresh/f11-readme-phase2.test.mjs` | 19 |
| **Total** | **264** |

`f01-vite-ignore-config` is **14/14 in the clone** (no `apps/web/.vite` present) and
`f11-readme-phase2` is **19/19** — the README was intentionally not touched in Phase 3
(`B-03-01`).

### Phase 02 Vitest acceptance runner (47 files, 2371 tests, isolated)

| Suite directory | Files | Tests |
|---|---|---|
| `f01-record-envelope-and-ulid` | 5 | 206 |
| `f02-units-and-date-helpers` | 5 | 312 |
| `f03-goal-profile-settings-schemas` | 5 | 401 |
| `f04-activity-and-strength-schemas` | 4 | 339 |
| `f05-template-plan-session-schemas` | 4 | 326 |
| `f06-advice-adjustment-agent-schemas` | 6 | 132 |
| `f07-review-enums-and-translation` | 5 | 165 |
| `f08-review-config-pain-late-helpers` | 5 | 114 |
| `f09-review-schemas` | 4 | 296 |
| `f10-storage-adapter-and-merge` | 4 | 80 |
| **Total** | **47** | **2371** |

### Phase 03 `node --test` guards (18 files, 71 suites, 207 tests, ×3 identical)

| Directory | Files | Tests |
|---|---|---|
| `f01-package-skeleton-and-vdot` (`environment-matrix` 2, `package-contract` 18, `source-scan` 19) | 3 | 39 |
| `f02-equivalent-time` (`environment-matrix` 2, `package-contract` 15, `source-scan` 10) | 3 | 27 |
| `f03-training-paces` (`environment-matrix` 2, `package-contract` 19, `source-scan` 10) | 3 | 31 |
| `f04-baseline-vdot` (`environment-matrix` 2, `package-contract` 21, `source-scan` 11) | 3 | 34 |
| `f05-feasibility` (`environment-matrix` 2, `package-contract` 21, `source-scan` 15) | 3 | 38 |
| `f06-volume-readiness` (`environment-matrix` 2, `package-contract` 22, `source-scan` 14) | 3 | 38 |
| **Total** | **18** | **207** |

### Phase 03 Vitest acceptance runner (44 files, 742 tests, isolated ×3 identical)

| Suite directory | Files | Tests |
|---|---|---|
| `f01-package-skeleton-and-vdot` | 7 | 99 |
| `f02-equivalent-time` | 8 | 178 |
| `f03-training-paces` | 7 | 88 |
| `f04-baseline-vdot` | 6 | 129 |
| `f05-feasibility` | 8 | 100 |
| `f06-volume-readiness` | 8 | 148 |
| **Total** | **44** | **742** |

Determinism: three isolated runs produced `44 / 742` each with identical per-suite counts;
a fourth run under `NODE_ENV=production` matched; `node --test` Phase 03 guards produced
`71 suites / 207 tests / 0 fail` in each of three runs with zero `not ok`; the Phase 02
guards produced `264 / 264` in each of three runs with zero `not ok`. Both Vitest runners
were run **isolated** (DR-35 C / `B-02-22`): the longest Phase 03 test was
`f02-inverse-property.acceptance.test.ts` at **1506 ms** against the 5 s default; the
10,000-case Phase 02 property suites finished well inside the default in the isolated run
(`Duration 8.63s` total). No flaky result was observed in any repeat.

### `packages/fitness` colocated tests (`pnpm test`)

| File | Tests |
|---|---|
| `src/config.test.ts` | 13 |
| `src/vdot.test.ts` | 34 |
| `src/equivalent-time.test.ts` | 57 |
| `src/paces.test.ts` | 28 |
| `src/baseline.test.ts` | 69 |
| `src/feasibility.test.ts` | 54 |
| `src/volume.test.ts` | 88 |
| `src/index.test.ts` | 4 |
| **Total** | **347** (8 files; `pnpm exec vitest run packages/fitness/src` → 8 / 347) |

## Independent Verification (spec-derived probe, not the delivered tests)

Method: the eight non-test `packages/fitness/src` modules were compiled once with the
clone's own `tsc` into the session scratchpad (`--module commonjs --strict`) and
exercised by `probe.cjs`, written from `COACH_APP_BUILD_PLAN_V2.md` §3.2 / §3.3 / §3.3b /
Appendix A / Appendix C. **95 assertions, 0 failures**, repeated under `TZ=UTC`,
`Asia/Jakarta`, `America/Adak`, `Pacific/Kiritimati` and under `NODE_ENV` unset /
`development` / `test` / `production`. Nothing was written inside the repository.

Measured numbers (independent of the delivered suites):

- **VDOT (Appendix C rows 1 & 4):** `vdotFromResult(21097.5, 8542)` = **29.72477198378049**
  (Δ 0.0048 ≤ 0.05 of 29.72); `vdotFromResult(42195, 14400)` = **37.904316180851566**
  (Δ 0.0043 ≤ 0.05 of 37.90).
- **Equivalent times (rows 2 & 5, composed from the measured VDOT per DR-38 item 1):**
  at 29.72 → 5K `30:55`, 10K `1:04:19`, half `2:22:22`, marathon `4:51:56`; at 37.90 → 5K
  `25:14`, 10K `52:22`, half `1:56:06` — **all Δ 0 s** against Appendix C (tolerance 1 s).
- **Training paces (rows 3 & 6, tolerance 2 s/km):** `trainingPaces(29.7)` = `easySlow` 526
  (8:46), `easyFast` 443 (7:23), `marathon` 415 (6:55), `threshold` 387 (6:27), `interval`
  **356** (5:56), `repetition` **337** (5:37) — deviations 0/0/0/0/**+1**/**+1**; the two +1
  values are the contract's documented integer-rounding effect and sit inside ±2 s/km.
  `trainingPaces(37.9)` = 437 / 366 / 341 / 319 / 293 / 277 **exact**. Strict order
  `easySlow > easyFast > marathon > threshold > interval > repetition` and every value a
  positive whole integer.
- **Riegel (row 7, comparison only):** `8542 × (42.195/21.0975)^1.06` = **4:56:49**; the
  barrel exports no `riegel`/`predictedTimes` symbol.
- **Feasibility owner example (row 9 / §3.3b / Appendix A):**
  `feasibility(vdotFromResult(21097.5, 8542), 42195, 14400, 30)` →
  `goalVdot` 37.904316 (Δ 0.004 of 37.90), `neededGain` 8.1795 (Δ 0.0005 of 8.18, band 0.1),
  `neededRate` **0.27265** (Δ ≈ 0.0000 of 0.2727, band 0.005), **`label === 'ambitious'`**,
  five rows at exactly `[0.1, 0.15, 0.2, 0.25, 0.3]`.
- **B-goal table (row 8 / §3.3b):** marathon column **4:30:23, 4:20:47, 4:11:53, 4:03:35,
  3:55:49** (Δ 0 s, tolerance 1 s); `vdotAfterWeeks` 32.7248 / 34.2248 / 35.7248 / 37.2248 /
  38.7248 (Δ ≤ 0.025 of 32.7/34.2/35.7/37.2/38.7); half 2:11:26, 10K 59:19, 5K 28:32 at +0.10
  (Δ 0 s).
- **Label boundaries (§3.3 table / DR-38 item 2):** rate exactly 0.15 → `realistic`;
  0.150001 → `ambitious`; exactly 0.30 → `ambitious`; 0.30001 → `unlikely`; a goal slower
  than the current level (10K-in-40:00 athlete given a 5K 40:00 goal) → negative gain and
  rate, `realistic`, five finite rows.
- **Config overrides (behaviour changes without code edits):** `realisticMaxRate: 0.3,
  ambitiousMaxRate: 0.3` → owner rate `realistic`; `ambitiousMaxRate: 0.2` → `unlikely`;
  `bGoalRates: [0.1, 0.2]` → exactly two rows.
- **Baseline selection and smoothing (§3.2):** Appendix A owner result (2026-08-23) at
  `now = 2026-12-18` → `stale` at 29.72 with `result` by identity; `[]` → `null`; a result
  dated exactly 56 days before `now` (2026-10-23) is **inside** the window and wins as
  `measured`, one dated 57 days before (2026-10-22) is **outside** → `stale` fallback;
  highest VDOT among in-window all-out results wins while a non-all-out faster result and an
  out-of-window faster result are excluded; a future-dated result (2026-12-19) is ignored
  (`null` when it is the only one). `smoothVdot(30, 33, false)` = **30.9** (0.7/0.3);
  `smoothVdot(30, 33, true)` = **33** exactly.
- **Volume readiness (§3.3, §4.1 template values, AC-F06-1):** profile
  `{avgWeeklyKm4w: 20, longestRecentRunKm: 12}`, constraints
  `{10, 0.6, 30, peakWeeklyKm 44, peakLongRunKm 30, longRunStepKm 1}`, 30 weeks →
  `weeksNeededVolume === 9`, `weeksNeededLongRun === 18`, `ready === true`,
  `missingWeeks === 0`, `peakLongRunShare === 0.682`, `longRunShareExceedsLimit === true`,
  `longRunRampAllowed === true`. At **8 weeks**: `volumeMissingWeeks === 1`,
  `longRunMissingWeeks === 10`, `missingWeeks === 10`, `ready === false` — and a looser
  `allowLongRunShareAbove: 1.5` leaves every readiness/missing field **identical** (the flag
  is reported, never used to relax the +10 % rule). At 18 weeks ready; at 17 weeks
  `longRunMissingWeeks === 1`. +10 % / ramp tables: 20→40 @10 % = 8, @20 % = 4; 20→25 @10 % =
  3; 50→60 @10 % = 2; long run 12→30 at step 1/2/0.5 = 18/9/36. Share edges: exactly 0.6 →
  not flagged; 0.601 → flagged; `peakLongRunKm === peakWeeklyKm` → flagged;
  `peakLongRunKm > peakWeeklyKm` → `RangeError` naming both.
- **Config object:** `FITNESS_CONFIG` frozen at every level (object + `bGoalRates` +
  `predictionDistancesM`), carrying 8-week window, 0.15 / 0.30, the five B-goal rates, pace
  fractions 0.59/0.74/0.88/0.98/1.05, smoothing 0.7/0.3, 200 bisection iterations and the
  four prediction distances.
- **Edge cases and failure modes:** 400 m and 200 000 m finite; `distance_m 0`, `time_s 0`,
  `goalDistance 200001`, `weeksAvailable 0`, `avgWeeklyKm4w 0` while rising, the three
  F06 non-finite classes (`maxWeeklyIncreasePct 1e-15`, `avgWeeklyKm4w Number.MIN_VALUE`,
  `longRunStepKm Number.MIN_VALUE`) all throw `RangeError` naming the argument (fail closed,
  never `Infinity`); finite-but-huge still succeeds (`1e-9 → 1e9 @10 %` = **435** weeks).
- **Determinism / purity / thresholds (source scans over the 8 non-test modules, comments
  stripped):** 0 hits for `Date.now`, `new Date()`, `Date.parse`, `Math.random`, `crypto`,
  `fetch(`, `XMLHttpRequest`, `console.`, `process`, `node:`/`zod`/`@coach/` imports,
  `eval(`, `new Function`, `any`, dynamic `import(`, `while (`; 0 threshold-literal hits
  outside `config.ts` (0.15 / 0.30 / 0.59 / 0.74 / 0.88 / 0.98 / 1.05 / 0.7 / 8) with a
  positive control that `config.ts` **does** contain them; `volume.ts` declares no import at
  all; `packages/fitness/package.json` declares no dependency of any kind.

Two first-run probe failures were QA's own probe-input errors, corrected in QA's scratch
file and not product defects: `peakLongRunKm 30 > peakWeeklyKm 25` correctly threw
`RangeError` (the implementation was right), and the "goal slower than current level"
scenario had accidentally been constructed with current VDOT equal to the goal VDOT
(gain 0). No delivered test, tolerance or acceptance criterion was touched.

## Phase 3 Acceptance Criteria

Spec sources: `COACH_APP_BUILD_PLAN_V2.md` "Phase 2: Fitness model (plain data to paces and
feasibility)" + §3.1–§3.3 / §3.3b / Appendix A / Appendix B / Appendix C, as split by
**DR-37 … DR-47**.

| Id | Criterion (spec) | Test or command | Result | Evidence |
|---|---|---|---|---|
| P3-1 | Appendix C row 1 — VDOT of half marathon 2:22:22 = 29.72 (±0.05) | QA `f01-vdot-vectors.acceptance.test.ts`; `f01-package-contract.test.mjs`; probe | PASS | probe 29.72477198378049 (Δ 0.0048); `pnpm test` `packages/fitness` config 13 + vdot 34 green; `tests/f01` 77/77 |
| P3-2 | Appendix C row 4 — VDOT of marathon 4:00:00 = 37.90 (±0.05) | same | PASS | probe 37.904316180851566 (Δ 0.0043) |
| P3-3 | Appendix C row 2 — equivalent times at 29.72: 5K 30:55, 10K 1:04:19, half 2:22:22, marathon 4:51:56 (±1 s) | QA `f02-vectors.acceptance.test.ts` (178 in f02); probe | PASS | probe 1855 / 3859 / 8542 / 17516 (Δ 0 s), composed from the measured VDOT (DR-38 item 1) |
| P3-4 | Appendix C row 5 — equivalent times at 37.90: 5K 25:14, 10K 52:22, half 1:56:06 (±1 s) | same | PASS | probe 1514 / 3142 / 6966 (Δ 0 s) |
| P3-5 | Appendix C row 3 — training paces at 29.7: easy 7:23-8:46, marathon 6:55, threshold 6:27, interval 5:55, repetition 5:36 (±2 s/km) | QA `f03-vectors.acceptance.test.ts` (88 in f03); probe | PASS | probe 526 / 443 / 415 / 387 / **356** / **337** — deviations 0/0/0/0/+1/+1, all inside ±2 s/km |
| P3-6 | Appendix C row 6 — training paces at 37.9 (±2 s/km) | same | PASS | probe 437 / 366 / 341 / 319 / 293 / 277 exact |
| P3-7 | Appendix C row 8 — B-goal scenarios from 29.72 over 30 weeks: marathon 4:30:23 / 4:20:47 / 4:11:53 / 4:03:35 / 3:55:49 (±1 s) | QA `f05-bgoal-table.acceptance.test.ts` (100 in f05); probe | PASS | probe marathon column 16223 / 15647 / 15113 / 14615 / 14149 (Δ 0 s); `vdotAfterWeeks` 32.7248 … 38.7248 (Δ ≤ 0.025) |
| P3-8 | **Acceptance:** `feasibility` returns `ambitious` for the owner's example (30 weeks, goal 4:00:00, neededRate about 0.27) | QA `f05-goal.acceptance.test.ts`; probe | PASS | probe `label === 'ambitious'`, `neededRate` 0.27265, `goalVdot` 37.904316, `neededGain` 8.1795; Appendix A `stale` confidence on the August result |
| P3-9 | §3.2 — equivalent time by bisection, 200 iterations, fixed iteration count | QA `f02-bisection-reference.acceptance.test.ts`, `f02-inverse-property.acceptance.test.ts`, `f02-monotonicity`; node `f02-source-scan.test.mjs` "fixed iteration contract (no data-dependent loop)" | PASS | `f02` 178/178; `f02-source-scan` 10/10; probe `equivalentTime` table exact; bisection bracket `[1, 172 800]` honoured (node guard + property suite) |
| P3-10 | §3.2 — baseline selection: highest VDOT among all-out results in the last 8 weeks, else most recent with `confidence: 'stale'` | QA `f04-selection.acceptance.test.ts` (129 in f04); probe | PASS | probe: inclusive 56-day window (2026-10-23 in / 2026-10-22 out), non-all-out and out-of-window excluded, future-dated ignored, `[]` → `null`, owner result → `stale` 29.72 |
| P3-11 | §3.2 — smoothing `new = 0.7·old + 0.3·measured`, race replaces | QA `f04-smoothing.acceptance.test.ts`; probe | PASS | probe `smoothVdot(30, 33, false)` = 30.9, `(30, 33, true)` = 33 exactly |
| P3-12 | §3.3 — goal VDOT / neededGain / neededRate, labels `<= 0.15` realistic, `<= 0.30` ambitious, `> 0.30` unlikely (DR-38 item 2) | QA `f05-label-boundaries.acceptance.test.ts`; probe | PASS | probe exact boundaries 0.15 → realistic, 0.150001 → ambitious, 0.30 → ambitious, 0.30001 → unlikely; slower goal → realistic with negative gain |
| P3-13 | §3.3 — configurable thresholds; overrides change classification without code changes | QA `f05-config-override.acceptance.test.ts`; probe | PASS | probe: three overrides → `realistic` / `unlikely` / two-row table while `goalVdot`/`neededGain`/`neededRate` stay identical |
| P3-14 | §3.3 — volume readiness: +10 % weekly rule, long-run ramp, missing weeks, the two-runs-a-week long-run share template flag | QA `f06-owner` / `f06-ramp` / `f06-boundaries` / `f06-property` / `f06-nonfinite-guard` (148 in f06); probe | PASS | probe owner 9/18 weeks, `missingWeeks` 0, share 0.682, flag true; 8 weeks → `volumeMissingWeeks` 1, `longRunMissingWeeks` 10, `missingWeeks` 10, `ready` false; looser allowance leaves missing weeks unchanged; tables 8/4/3/2 and 18/9/36 reproduced |
| P3-15 | **Acceptance:** deterministic output | Phase 03 Vitest ×3, both `node --test` guard sets ×3, 4-`NODE_ENV` × 4-`TZ` probe, `f0N-environment-matrix` guards | PASS | Phase 03 Vitest `44 / 742` ×3 + production; Phase 03 node `207 / 207` ×3; Phase 02 node `264 / 264` ×3; Phase 02 Vitest `47 / 2371` + production; `pnpm test` `56 / 1486` ×4 `NODE_ENV`; probe `pass=95 fail=0` under 4 TZ and 4 `NODE_ENV`; zero `FAIL` / zero `not ok` |
| P3-16 | **Acceptance:** thresholds (0.15, 0.30, the 8-week window) are named constants in one config object | QA `f01-config.acceptance.test.ts` (11), `f01-source-scan.test.mjs` (19), `f01-barrel`; probe | PASS | probe: `FITNESS_CONFIG` frozen at every level, 8-week / 0.15 / 0.30 / 0.7 / 0.3 / 200 / distances present; threshold scan over the 7 other modules = 0 leaks, positive control on `config.ts`; node `f01-source-scan` 19/19 |
| P3-17 | **Acceptance:** pure functions — no I/O, no `Date.now()`, no unseeded randomness | node purity guards (79 tests across the six `*-source-scan` files + 12 environment-matrix tests); probe | PASS | probe 17-pattern scan over all 8 modules → 0 hits; `volume.ts` imports nothing; no `fetch`/`console`/`crypto`/`process`/`node:` anywhere in `packages/fitness/src`; `f06-source-scan` 14/14 |
| P3-18 | Phase 2 prompt edge cases — very short / very long distances, empty results, a result newer than the goal, a goal slower than the current level | QA `f01-boundaries` (9), `f02-boundaries` (12), `f04-selection` (23), `f05-label-boundaries` (12); probe | PASS | probe: 400 m / 200 000 m finite; `[]` → `null`; future-dated result ignored; slower goal → negative gain, `realistic`, five finite rows |
| P3-19 | Phase 2 prompt — errors are readable and fail closed (`RangeError`, no `NaN`/`Infinity`/silent `0`) | QA `f0N-invalid-input` suites (f01 43, f02 42, f03 32, f05 34, f06 72) + `f06-nonfinite-guard.acceptance.test.ts` (17); probe | PASS | probe: `RangeError` naming argument and value for distance/time/goal/weeks/volume inputs and the three F06 non-finite classes (D-03-F06-1 closure); `1e-9 → 1e9 @10 %` = 435 weeks still succeeds (finiteness, not magnitude) |
| P3-20 | **DR-37** — `packages/fitness` dependency-free, structural input types, one config object, units/rounding convention | `tests/f01` positive pinning 77/77; `f0N-package-contract.test.mjs` (15–22 assertions per feature, 116 total); `tests/f04/dependency-contract.test.mjs` (121/121 within `tests/f04`); probe | PASS | manifest declares no dependency of any kind; lockfile importer `packages/fitness: {}`; every specifier relative; unrounded VDOT/gain/rate, whole-second times, integer s/km (probe) |
| P3-21 | **DR-38** — vector composition from the measured VDOT, label boundaries `<= 0.15` / `<= 0.30`, `now` as a local calendar date with inclusive 56-day window, `volumeReadiness` constraint keys, `stale` fallback | QA `f05-bgoal-table`, `f05-label-boundaries`, `f04-selection`, `f06-owner`; probe | PASS | all five defaults verified independently above (P3-3…P3-14) |
| P3-22 | **DR-39** — QA suites under `tests/phase-03/**` with QA-owned Vitest config run **isolated**; `tests/f01` guard adapted by positive pinning (no assertion deleted); standing gate checks | `pnpm vitest run --config tests/phase-03/vitest.config.ts` ×3; `tests/f01` 77/77; root gates | PASS | `44 / 742` ×3 isolated; `tests/f01` 77/77 (16-file exact `src` set, 8-name runtime surface, `PACKAGE_NAME` absent); `phase-03` `state.md`/`plan.md` gate rules verified: typecheck **8** `Done`, `pnpm test` ×4, zero `not ok` |
| P3-23 | **DR-40 … DR-47** — every accepted feature's QA-owned pins (exact `src` set 6→8→10→12→14→16, runtime surface 2→3→4→6→7→8, barrel-line regexes type-aware), F06 rework-1 fail-closed guards | `tests/f01` 77/77; `f01…f05` package-contract + barrel suites; `f06-nonfinite-guard.acceptance.test.ts` (17); probe | PASS | `packages/fitness/src` = exactly **16** flat files; barrel runtime surface exactly `['FITNESS_CONFIG','equivalentTime','feasibility','selectBaselineVdot','smoothVdot','trainingPaces','vdotFromResult','volumeReadiness']` (probe); node `package-contract` guards **116** assertions across f01…f06 green; `tests/f01` 77/77 |
| P3-24 | Root gates stay green at the pinned baseline (`pnpm lint`, `pnpm typecheck` **8** `Done`, `pnpm test` ×4 `NODE_ENV`, `pnpm format:check`, `pnpm build`, `pnpm test:e2e`, Worker dry-run) | command matrix above | PASS | `pnpm test` **56 files / 1486 tests** in all four `NODE_ENV`; typecheck **8** `Done`; lint 0; format 0; build = 0.57 kB HTML / 7.22 kB CSS / 348.14 kB JS gzip 108.18 kB / precache 7 entries 347.71 KiB; e2e = Phase 9 notice; `wrangler deploy --dry-run` exit 0 (no deploy) |
| P3-25 | Appendix C row 7 — Riegel is comparison only; the app uses VDOT; no `predictedTimes` helper invented | probe; `f01…f06` barrel suites | PASS | probe Riegel = 4:56:49; barrel has no `riegel`/`predictedTimes` name (exact 8-name set) |
| P3-26 | Learning outcomes honest: no training-data, privacy or security surface added; synthetic vectors only | diff scope + secret scan + clone hygiene; `pnpm test:e2e`, dry-run | PASS | Phase 03 range `3ba2602..bfc0c0d` touches `packages/fitness/src/**`, `tests/f01/workspace-contract.test.mjs`, `tests/phase-03/**`, `docs/**`, `memory-bank/**` only — `git diff --stat` over `apps/ scripts/ db/ templates/ package.json vitest.config.ts tsconfig.base.json pnpm-lock.yaml eslint.config.js .gitignore .prettierignore README.md` is **empty**; secret scan (`PRIVATE KEY`, `sk-…`, `ghp_…`, `AKIA…`) = 0 hits; no network/storage/console in the package; fixtures are the Appendix A/C synthetic vectors |

## Extra Checks

- **Security/XSS:** no untrusted text field exists in Phase 3 (numeric functions only; the
  only quoted English literals in the package are the label ids and `RangeError` messages).
  Script payloads in text fields are not applicable; the delivered invalid-input suites plus
  the probe confirm numeric positions reject `null`/`undefined`/booleans/strings with
  `RangeError` and never execute or return them.
- **Offline / 375 px:** not applicable — Phase 3 has no UI, no service worker change and no
  storage (`pnpm build` output byte-identical to the pinned Phase 2 baseline; README and
  `apps/web` untouched).
- **Privacy invariants:** no Worker/web/DB code in the phase range (empty `apps/` diff), so
  "training data never reaches the owner's server" cannot regress; the only runtime network
  command was `wrangler deploy --dry-run`.
- **Purity / architecture:** both new (fitness) and existing packages stay pure; the probe's
  source scan and the six `*-source-scan` node guards agree; `volume.ts` imports nothing
  (the +10 % rate is a caller-supplied template constraint).
- **Dependency hygiene:** no new dependency; `pnpm install --frozen-lockfile` reports
  `already up to date` / lockfile unchanged; `packages/fitness` manifest has no dependency
  section at all; lockfile importer stays `{}` (DR-37 / `tests/f04/dependency-contract`
  121/121).
- **Commit / clone hygiene:** 6 Phase 03 commits `59dbb3a … bfc0c0d` (125 files,
  `+26836/−58`); **no** `.vite/`, `.openidea/` or `taste.md` path in any of them; no
  `.env`/`.dev.vars`/`dist/` tracked; `packages/fitness/package.json`,
  `packages/fitness/tsconfig.json`, `pnpm-lock.yaml` and every root config unchanged; clone
  `git status` 0 lines before and after every command.
- **Skipped/focused tests:** grep over all `*.test.ts`/`*.test.tsx`/`*.test.mjs` in the
  clone for `it.only` / `it.skip` / `it.todo` / `describe.*` / `xit` / `fit` / `xtest` /
  `ftest` → **0 hits**.
- **No `not ok` lines anywhere:** every `node --test` run in this report was grepped for
  `^not ok ` — 0 in all 7 Phase 01 suites, both Phase 02 guard runs (×3) and both Phase 03
  guard runs (×3) (DR-33 C).
- **Regression:** Phase 01 suites **513/513**, Phase 02 layers **2371 + 264**, Phase 03
  layers **742 + 207** — all green from the clone at HEAD; root gates green; no flaky result
  in any repeat.

## Fresh-Clone Item Closure

All six items below were blocked only on the Phase 03 commits; one clone at `bfc0c0d`
(which contains F01–F06) closes them together, as `state.md` §"F06 fresh-clone re-check" and
DR-47 E anticipated. Each row names the feature-era expectation where the backlog recorded
one and the measured HEAD result.

| Item | Authorized action | Evidence at `bfc0c0d` | Status |
|---|---|---|---|
| `B-03-02` | Commit F01 (`59dbb3a`) + fresh-clone re-check | commit `59dbb3a phase-03: fitness package skeleton, FITNESS_CONFIG and vdotFromResult [F01]` present in the clone; clone clean; install 0; lint 0; typecheck **8** `Done`; `pnpm test` **56 files / 1486 tests** ×4 `NODE_ENV` (superset of the F01-era 51/1190); format 0; build = pinned baseline; `tests/f01` **77/77** with the exact flat **16**-file `src` set (F01-era 6 → 16 after F01…F06); Phase 03 QA **742 + 207** (superset of the F01-era 99 + 39) | **CLOSED** |
| `B-03-04` | Commit F02 (`377ecd8`) + fresh-clone re-check | commit `377ecd8 phase-03: equivalent race times by bisection [F02]` present in the clone; `tests/f02` **38/38**; Phase 03 `f02` **178/178**; `f02-package-contract` 15/15 + `f02-source-scan` 10/10 with 0 `not ok`; cumulative `pnpm test` **56 / 1486** ×4 (superset of the F02-era 52/1247); Appendix C rows 2 + 5 exact (probe) | **CLOSED** |
| `B-03-07` | Commit F03 (`ee437ba`) + fresh-clone re-check | commit `ee437ba phase-03: training paces from VDOT [F03]`; Phase 03 `f03` **88/88**; `f03-package-contract` 19/19 + `f03-source-scan` 10/10 with 0 `not ok`; Appendix C rows 3 + 6 inside ±2 s/km (probe: 0/0/0/0/+1/+1 and exact); `tests/f01` **77/77**; cumulative `pnpm test` **56 / 1486** ×4 | **CLOSED** |
| `B-03-08` | Commit F04 (`7683733`) + fresh-clone re-check | commit `7683733 phase-03: baseline VDOT selection and smoothing [F04]`; Phase 03 `f04` **129/129**; `f04-package-contract` 21/21 + `f04-source-scan` 11/11 with 0 `not ok`; owner result → `stale` 29.72 ±0.05, inclusive 56/57-day window edges, `smoothVdot` 30.9 / 33 exact (probe); `tests/f01` 77/77 | **CLOSED** |
| `B-03-09` | Commit F05 (`20631fb`) + fresh-clone re-check | commit `20631fb phase-03: feasibility label and B-goal table [F05]`; Phase 03 `f05` **100/100**; `f05-package-contract` 21/21 + `f05-source-scan` 15/15 with 0 `not ok`; owner scenario `ambitious` at `neededRate` 0.27265 and Appendix C row 8 marathon column Δ 0 s (probe); `tests/f01` 77/77 | **CLOSED** |
| `B-03-10` | Commit F06 (`bfc0c0d`) + fresh-clone re-check | commit `bfc0c0d phase-03: volume readiness [F06]` is HEAD; Phase 03 `f06` **148/148** (incl. `f06-nonfinite-guard.acceptance.test.ts` 17); `f06-package-contract` 22/22 + `f06-source-scan` 14/14 with 0 `not ok`; `packages/fitness` **8 files / 347 tests** (src/volume.test.ts 88); the three F06 non-finite classes throw `RangeError` naming argument and value while `1e-9 → 1e9 @10 %` still returns 435 weeks (probe — `D-03-F06-1` stays closed); `pnpm-lock.yaml`, `packages/fitness/package.json` and `tsconfig.json` unchanged and out of every commit | **CLOSED** |

Not in the closure list, unchanged and still open as non-blocking observations (no Phase 3
code action): **`B-03-01`** (README drift, deferred to the Phase 4 card — README unchanged
here; `tests/phase-02/f11-readme-phase2` 19/19 green), **`B-03-03`** (48 h bracket
reachability, Phase 9 display handling), **`B-03-05`** (build-bearing suites run sequentially
— honoured in this report), **`B-03-06`** (`Symbol`/`TypeError` class, minor, backlogged),
**`B-03-11`** (forward note for the Phase 4 `generatePlan` card). Closed Phase 01/02 items
are not reopened.

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | — | **None found.** No blocker, major or minor defect in the clone at `bfc0c0d`. |

The two first-run failures inside the independent probe were QA's own probe-input errors
(corrected in the scratch probe; see above) — not product defects and not delivered tests.

## Notes / Observations (non-blocking)

- `N-R-01`: **`docs/reports/decisions.md` has no `DR-46` / `DR-47` sections**, although
  `state.md`, `status.md`, `backlog.md` (`B-03-10`), the F06 reports, `memory-bank/` and
  `activeContext.md` cite those records (the file's last heading is `## DR-45` at line
  2388 and its tail is DR-45 content). Documentation drift only — no product, config or test
  effect, and PM-owned (QA must not edit it). Recommend PM write the two entries before the
  phase gate so the record is complete.
- `N-R-02`: the Phase 03 expected counts are supersets of every feature-era count:
  `pnpm test` 51/1190 (F01) → 52/1247 → 53/1275 → 54/1344 → 55/1398 → **56/1486**; Phase 03
  QA Vitest 99 → 277 → 365 → 494 → 594 → **742**; Phase 03 `node --test` 39 → 66 → 97 →
  131 → 169 → **207**; `packages/fitness/src` 6 → 8 → 10 → 12 → 14 → **16**; runtime surface
  2 → 3 → 4 → 6 → 7 → **8**. Every number was measured, not tuned.
- `N-R-03`: the captured install tail carries only the expected non-fatal pnpm notice
  `Ignored build scripts: esbuild, workerd.` (`B-01-03` class); install exited 0 and left
  `pnpm-lock.yaml` unchanged (`B-01-05`'s unmet-peer notice was not reproduced in this
  install output and affects none of the commands in the matrix).
- `N-R-04`: the Phase 03 QA suites are `tests/phase-03/fNN-*/**` with the QA-owned
  `tests/phase-03/vitest.config.ts`, run isolated (DR-35 C). In that isolated usage the
  longest Phase 03 test was 1506 ms and the two 10,000-case Phase 02 property suites finished
  inside the 5 s default (`Duration 8.63s` total) — `B-02-22` did not reproduce.
- `N-R-05`: `pnpm test:e2e` is the honest placeholder (no tests run, Phase 9 notice). Phase 3
  has no UI, so no 375 px / offline manual check applies; the PWA precache is unchanged at
  7 entries / 347.71 KiB.
- `N-R-06`: `tsc` reports `Scope: 8 of 9 workspace projects`; the ninth is the root package,
  which has no `typecheck` script by contract (`B-01-01` guard pins the 8 workspace
  manifests, and `pnpm typecheck` printed **8** `Done` lines).
- `N-R-07`: the working repository still carries `?? .openidea/` and a modified
  `.commandcode/taste/taste.md`. Neither is Phase 03 work, neither is in any of the six
  Phase 03 commits, and the clone has neither. QA did not touch them. Note that
  `.openidea/` is **not** covered by the tracked `.gitignore` (unlike `.vite/`, which is);
  `git check-ignore` exits 1 for it. Only a `git add -A` (forbidden by the workflow) could
  sweep it in; no phase-03 commit did.
- `N-R-08`: `trainingPaces(29.7)` returns interval 356 s/km and repetition 337 s/km where
  the Appendix prints 5:55 (355) and 5:36 (336) — a +1 s/km integer-rounding effect already
  documented in the plan §Risks and inside the 2 s/km tolerance; `trainingPaces(37.9)` is
  exact. Not a defect; nothing lowered.
- `N-R-09`: Appendix C row 7 (Riegel 4:56:49) is asserted in the probe strictly as
  "for comparison only"; the package exports no Riegel or `predictedTimes` helper (exact
  8-name runtime surface), matching the spec's "the app uses VDOT".
- `N-R-10`: the mutation-control evidence for F06 is a **targeted 7-control set** (6 killed /
  1 equivalent `M05`) recorded in DR-47 C, not an overall mutation score; no mutation run was
  performed in this regression (QA harnesses were not re-run — the delivered 44/742 + 207
  and the 95-assertion probe are the evidence here).

## Verdict

**PASS** — clean clone at `bfc0c0daeecc5f2768ac2b4a09b855f024b5a38b` (`phase-03-fitness-model`,
`phase-03: volume readiness [F06]`): `pnpm install --frozen-lockfile` (exit 0), `pnpm lint`
(0), `pnpm typecheck` (**8** `Done`), `pnpm test` under `NODE_ENV` unset / `development` /
`test` / `production` (**56 files / 1486 tests** each, `packages/fitness` **8 / 347**),
`pnpm format:check` (0), `pnpm build` (pinned baseline: 0.57 kB HTML / 7.22 kB CSS /
348.14 kB JS gzip 108.18 kB / precache 7 entries 347.71 KiB), `pnpm test:e2e` (Phase 9
notice) and `wrangler deploy --dry-run` (exit 0, no deploy) all pass. Phase 01 suites
**513/513** (f01 77, f02 38, f03–f07 398 sequential); Phase 02 `node --test` guards
**264/264** ×3 with zero `not ok`; Phase 03 `node --test` guards **71 suites / 207 tests**
×3 with zero `not ok`; the isolated Phase 02 Vitest runner **47 files / 2371 tests**
(+ production); the isolated Phase 03 Vitest runner **44 files / 742 tests** ×3
(+ production); the Phase 02 Vitest runner was also green under `NODE_ENV=production` — every expected number matched, determinism confirmed. Every Phase 3
acceptance criterion (Build Plan v2 Phase 2 + §3.2/§3.3/§3.3b/Appendix A/B/C, DR-37…DR-47)
passes with delivered-suite evidence plus **95 independent spec-derived probe assertions**
across four host timezones and four `NODE_ENV` values. **0 defects** (0 blocker / 0 major /
0 minor) — one non-blocking PM documentation note (`N-R-01`, missing DR-46/DR-47 entries in
`decisions.md`). All six outstanding fresh-clone items (`B-03-02`, `B-03-04`, `B-03-07`,
`B-03-08`, `B-03-09`, `B-03-10`) are **closed**; `B-03-01`, `B-03-03`, `B-03-05`,
`B-03-06`, `B-03-11` stay open as recorded, non-blocking. Phase 3 is ready for the PM phase
report and gate and **stops for owner review** (no owner approval implied, nothing merged,
no milestone tag).
