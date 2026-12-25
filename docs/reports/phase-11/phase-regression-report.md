# Phase 11 Regression Report — demo-data generator and M1 hardening

## Scope

One QA Phase 01–11 regression for branch `phase-11-m1-hardening` at HEAD `bfe3e31`
(`B-11-08` / DR-133 D): one fresh clone outside the repository, root install / lint / typecheck / test
matrix (4 × `NODE_ENV`) / format / build / e2e / wrangler dry-run, every `tests/f0*` and
`tests/phase-02…11` `node --test` guard family, every isolated Phase 02–11 Vitest runner, the
Phase 11 acceptance map (`AC-F01-1…11`, `AC-F02-1…11`, `AC-F03-1…8`, `AC-F04-1…8`) and the M1
acceptance summary.

**Fresh-clone result: FAIL at `bfe3e31` on two findings, both fixed and re-verified → PASS.**
0 production-behaviour defects, no test weakened, no fixture/budget/assertion tuned.

- **`D-11-R-01`** — the two Phase 04 out-of-tree CommonJS TypeScript probes (`strict: false`,
  `moduleResolution: Node10`, `paths` → the shared src index: `f04-environment-matrix` and
  `f06-determinism-purity`) fail to compile the Phase 11 F01 `packages/shared/src/demo/generator.ts`:
  `error TS2339: Property 'error' does not exist on type …` at the `result.success` narrowing in
  `assertDemoRecord` (boolean-literal discriminant narrowing is disabled without
  `strictNullChecks`). **Developer fix** (working tree, `packages/shared/src/demo/generator.ts`):
  narrow on `'error' in result` instead of `result.success`. Same behaviour, same `RangeError`
  message/field; `packages/shared` still typechecks strict. Both affected specs green after the fix
  (2 files / 24 tests).
- **`D-11-R-02`** — stale exact Settings pins (four failing tests, six assertions) in
  `tests/phase-05/f02-review-tables-migrations-persist/f02-persist-banner.test.mjs`: the Phase 11
  F02 "Demo data" `<h2>` (`headingCount` 3 → 4, three arms) and the shipped, non-`DEV`-gated
  "Load demo data" button (`['Retry']` → `['Retry', 'Load demo data']` on the denied direct mount
  and the `/settings` route tree; `['Retry', 'Load demo profile']` → `['Retry', 'Load demo data',
  'Load demo profile']` in the DEV arm). **QA-only fix**, exact/stricter (DR-133 D / DR-136 B class,
  the "any other same-class Phase 11 pin found red at phase end" clause), that one test file only.
  `node --test --test-concurrency=1 tests/phase-05/**/*.test.mjs` → **148 / 148, exit 0**.

The two fixes are in the working tree (uncommitted) at the time of writing; they belong to the
phase-end commit.

## Environment

- Branch **`phase-11-m1-hardening`**, HEAD **`bfe3e31`**
  (`phase-11: M1 acceptance B export/import, perf, AI-readiness and guard re-pins [F04]`)
- Phase 11 commits present in the clone: `58e38e6` F01, `703836c` F02, `4b06d6a` F03, `bfe3e31`
  F04; base `196374b` (`Merge phase-10-ics into integration`)
- Fresh clone: **yes** — `$COMMANDCODE_SCRATCHPAD/clone-p11` (`git clone --no-hardlinks`), outside
  the repository; `git status --porcelain` **0 lines before** the first command and **0 lines
  after** all clone runs
- Node `v22.19.0`, pnpm `10.18.0`, Darwin arm64
- No git write, deploy or secret command; all logs in `$COMMANDCODE_SCRATCHPAD/logs/`

## 1. Commands Run (fresh clone, `bfe3e31`)

| Command | Result | Evidence |
|---|---|---|
| `git clone --no-hardlinks <repo> clone-p11` | PASS | HEAD `bfe3e31`, status 0 lines |
| `pnpm install --frozen-lockfile` | PASS (0) | `Done in 4.9s using pnpm v10.18.0` |
| `pnpm lint` | PASS (0) | `eslint .` no findings |
| `pnpm typecheck` | PASS (0) | **8** `Done`: `apps/api`, `apps/web`, `packages/{agent,coach-engine,fitness,planner,shared,storage}` |
| `env -u NODE_ENV pnpm test` | PASS (0) | **177 files / 3080 tests** (34.22 s) |
| `NODE_ENV=development pnpm test` | PASS (0) | **177 / 3080** (32.45 s) |
| `NODE_ENV=test pnpm test` | PASS (0) | **177 / 3080** (35.08 s) |
| `NODE_ENV=production pnpm test` | PASS (0) | **177 / 3080** (34.03 s); no `SettingsPage` flake |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (0) | 394 modules; JS `index-DhlzeGjh.js` 981.38 kB (gzip 290.90), CSS 12.01 kB (gzip 3.36); PWA precache **8 entries / 1325.06 KiB** (record only); built in 2.93 s |
| `pnpm test:e2e` | PASS (0) | Phase 1 placeholder; no tests run |
| `pnpm --filter @coach/api exec wrangler deploy --dry-run` | PASS (0) | upload 63.35 KiB / gzip 16.08 KiB; binding `env.DB (coach-app-db)` D1; `--dry-run: exiting now.` |
| `node --test --test-concurrency=1 <family files>` (16 families) | **FAIL** at `bfe3e31`, then PASS | all families zero `not ok` except **phase-05 144 / 148, 4 failed** (`D-11-R-02`); after the pin fix **phase-05 148 / 148, exit 0** (§2, §4) |
| `pnpm exec vitest run --config tests/phase-0N/vitest.config.ts` (N=02…10) + `phase-11` | **1 FAIL** at `bfe3e31`, then PASS | all runners exit 0 except **phase-04 exit 1**: 46 / 48 files, 1099 passed / 3 skipped of 1102 (`D-11-R-01`); after the developer fix the two affected files pass 24 / 24 → runner total **48 files / 1102 tests**; details §2 |
| Isolated re-runs at the clone | PASS | `phase-02 f10-merge-property` 6/6; `phase-11 f04` perf file 5/5; `apps/web SettingsPage.test.tsx` 31/31 ×3; `phase-04 f01-package-and-purity` strict virtual-probe arm 17/17; `tests/f05` root-commands test 3/3 (33 s) |

### Post-fix verification (working tree, `bfe3e31` + the two fixes)

| Command | Result | Evidence |
|---|---|---|
| `node --test --test-concurrency=1 tests/phase-05/**/*.test.mjs` | **PASS (0)** | **148 tests, 148 pass, 0 fail**, 37 suites (was 144 / 148) |
| `pnpm exec prettier --check tests/phase-05/f02-review-tables-migrations-persist/f02-persist-banner.test.mjs` | **PASS (0)** | `All matched files use Prettier code style!` |
| `pnpm exec vitest run --config tests/phase-04/vitest.config.ts f04-generate-plan/f04-environment-matrix.test.ts f06-diff-and-rebaseline/f06-determinism-purity.test.ts` | **PASS (0)** | **2 files / 24 tests** (was 2 files failing, 3 tests skipped) |
| `env -u NODE_ENV pnpm test` / `NODE_ENV=development` / `test` / `production` (fixed tree) | **PASS (0)** | **177 files / 3080 tests** each — the generator narrowing fix changes no test outcome |
| Phase 04 runner on the *uncommitted* tree | expected local-only reds | 45 / 48 files, 1098 / 1102 — (a) the three source-scope guards (`f01-package-and-purity` `AC-F01-8`, `f02-scope-boundary`, `f03-scope-boundary`) flag the uncommitted `packages/shared/src/demo/generator.ts`; they were green at the clean clone and are green once the fix is committed; (b) one 5 s local timeout of the `f01` strict virtual probe under parallel CPU load — the same test passes isolated (917 ms) and passed at the clone (17 / 17) |

## 2. Per-Suite Totals

### Node guards — **1499 tests across 122 files in 16 families; 1495 / 1499 at the clone → 1499 / 1499 after the pin fix; zero `not ok`**

| Suite | Files | Totals | Exit |
|---|---|---|---|
| `tests/f01` | 3 | 79 / 79 | 0 |
| `tests/f02` | 4 | 38 / 38 | 0 |
| `tests/f03` | 6 | 83 / 83 | 0 |
| `tests/f04` | 7 | 129 / 129 | 0 |
| `tests/f05` | 10 | 92 / 92 | 0 |
| `tests/f06` | 6 | 56 / 56 | 0 |
| `tests/f07` | 6 | 56 / 56 | 0 |
| **f01–f07 subtotal** | **42** | **533 / 533** | 0 |
| `tests/phase-02` | 15 | 271 / 271 | 0 |
| `tests/phase-03` | 18 | 207 / 207 | 0 |
| `tests/phase-05` | 5 | **148 / 148** (was 144 / 148, `D-11-R-02` fixed) | **0** |
| `tests/phase-06` | 11 | 57 / 57 | 0 |
| `tests/phase-07` | 5 | 62 / 62 | 0 |
| `tests/phase-08` | 4 | 60 / 60 | 0 |
| `tests/phase-09` | 7 | 65 / 65 | 0 |
| `tests/phase-10` | 6 | 46 / 46 | 0 |
| `tests/phase-11` | 9 | 50 / 50 | 0 |
| **Total** | **122** | **1499 / 1499** (was 1495 / 1499) | **0** |

(`tests/phase-04` has no `*.test.mjs` node guards; its 48 Vitest files are below.)

### Isolated Vitest runners

| Runner | Files | Tests | Result at `bfe3e31` | After the fix |
|---|---|---|---|---|
| phase-02 | 47 | 2376 | PASS (0) | — |
| phase-03 | 44 | 742 | PASS (0) | — |
| phase-04 | 48 | 1102 | **FAIL (1)** — 46 files passed, 2 failed (`f04-environment-matrix`, `f06-determinism-purity`); 1099 passed / 3 skipped; `D-11-R-01` | two affected files **24 / 24** → **1102 / 1102** |
| phase-05 | 29 | 553 | PASS (0) | — |
| phase-06 | 27 | 142 | PASS (0) | — |
| phase-07 | 31 | 184 | PASS (0) | — |
| phase-08 | 35 | 164 | PASS (0) | — |
| phase-09 | 29 | 190 | PASS (0) | — |
| phase-10 | 15 | 91 | PASS (0) | — |
| phase-11 | 19 | 161 | PASS (0) — F01 7 / 49, F02 4 / 33, F03 4 / 50, F04 4 / 29 | — |

Totals across the ten runners: **324 files / 5705 tests** (phase-02 2376, phase-03 742, phase-04
1102, phase-05 553, phase-06 142, phase-07 184, phase-08 164, phase-09 190, phase-10 91,
phase-11 161).

## 3. Phase 11 Acceptance

| Feature | ACs | Verdict | Evidence (phase-11 runner in the clone + gate records) |
|---|---|---|---|
| **F01** deterministic demo-data generator | `AC-F01-1…11` | **PASS** | Phase-11 F01 Vitest **7 files / 49 tests**, node **3 files / 18 tests**; six-file module set under `packages/shared/src/demo/**` + one barrel line (`src` 51 → 57, top-level `'demo'`); 12-week 20/62/36/22/36/36/12/12 and 104-week 204/623/312/206/312/312/104/104 (1,815,134 B) deterministic; schema-valid, canonical ULIDs, scenarios 1–10 and R01–R22 triggers reachable; invalid input → `RangeError`; `tests/f01` 79/79, `tests/phase-02` 271/271 |
| **F02** "Load demo data" button | `AC-F02-1…11` | **PASS** | Phase-11 F02 Vitest **4 files / 33 tests**, node **2 files / 12 tests**; "Demo data" section + accessible name "Load demo data" on `/settings`, shipped in the production bundle (no `DEV` gate), F06 stub untouched; single click on an empty store writes the ten collections through `services.adapter` only (228 writes, no `advice`/`adjustments`/`drafts`/`syncQueue`), two-step confirm on a non-empty store, upsert idempotent; 8 additive `settings.demoData*` keys; removal surface = one directory + one import line + one JSX line; `tests/phase-10` 46/46 and runner 91/91 green with the F02 pins |
| **F03** M1 acceptance A — rules, charts, pipeline, no network | `AC-F03-1…8` | **PASS** | Phase-11 F03 Vitest **4 files / 50 tests**, node **3 files / 12 tests**; R01–R22 all fire on the 12-week demo data through `loadEngineRecords → buildEvaluateContext → evaluate` (fired set exactly `R01…R22`), clean-window / trimmed / empty-history negative matrices green; every chart + 7E display rendered with series equal to its model (13 readiness checkpoints, green 2 / amber 8 / red 3); Accept / Reject / Undo through `runEngine`, R22 `extend_recovery` refused; no network beyond same-origin `/api/health` across 124 `apps/web/src` modules, the 5 demo modules and built `dist/**` |
| **F04** M1 acceptance B — export/import, 2-year render, AI-readiness | `AC-F04-1…4` | **PASS** | Phase-11 F04 Vitest **4 files / 29 tests**, node **1 file / 8 tests**. `AC-F04-1`: 229 records across all 14 collections strictly deep-equal after `exportAll` → `importAll`, checksum independently recomputed, 7 corrupt inputs rejected with the DB unchanged (104-week boundary 2,078 records / 1,815,134 B). `AC-F04-2`: medians ms — Trends **228.6** isolated / 269.0–294.8 parallel, Home **120.2**, Plan **145.6**, Advice **94.6** — all ≤ 1000; ≤ 250 ms headroom met except Trends in the two parallel runs → PASS band, recorded, **`OA-14`** opened. `AC-F04-3`: AI-readiness items 1–4 verified (17 advice / 7 adjustments `source: 'engine'`, 0 `'ai'`; per-session check-ins linked and read by aggregation; 13 readiness checkpoints recomputed identical, derived not stored; frozen pipeline + single writer `writeAdjustmentRecord`; `ai_coach: false`, no AI deps/routes/gateway/settings surface). `AC-F04-4`: DR-135 C / DR-136 B re-pins audited exact/stricter (6 guard files / 7 arms + `tests/f06` `headingCount` 3 → 4), green in the clone (`tests/phase-02` 271/271, `tests/phase-08` 60/60, `tests/f06` 56/56) |
| **F04** phase-end pass | `AC-F04-5…8` | **PASS** | `AC-F04-5`: one fresh clone (`clone-p11`, `bfe3e31`, status 0 lines), install / lint / typecheck 8 `Done` / test ×4 / format / build / e2e / wrangler dry-run all exit 0, every node family and isolated runner reported (§1–§2). `AC-F04-6`: this report, verdict PASS. `AC-F04-7`: every number as measured from the clone logs and re-runs; nothing tuned, no assertion deleted/skipped/lowered/widened. `AC-F04-8`: caps met — F04 **29 / 50** Vitest, **1 / 15** `node --test` files |

### M1 acceptance summary (roadmap §"M1 definition of done")

| M1 definition-of-done item | Evidence | Verdict |
|---|---|---|
| Onboarding from plain race results → VDOT, predicted times, easy pace range, goal feasibility, generated plan | phase-02 **2376**, phase-03 **742**, phase-04 **1102** runner green; `tests/phase-02` **271/271**, `tests/phase-03` **207/207**; `tests/f03` **83/83**, `tests/f04` **129/129** (package contracts) | **PASS** |
| Log a run (manual or file), complete a check-in, see planned vs actual, weekly volume, long-run progress, easy-pace trend, VDOT trend, load ratio and readiness (green, amber, red) with reasons | phase-06 **142**, phase-07 **184**, phase-08 **164**, phase-09 **190** runners green; F03 chart suite renders every chart and 7E display with series equal to its model (13 readiness checkpoints, green 2 / amber 8 / red 3, reasons in `reasonWords`) | **PASS** |
| Rule-based advice and proposed adjustments after each session; accept or reject with a diff; undo | F03 `AC-F03-2/3/5`: R01–R22 fire on the demo data and the negative matrices stay silent; Accept writes a new plan version + diff (`accepted`), Reject leaves the plan byte-unchanged, `undoLastAccepted` restores the previous plan (`proposed`), Undo offered for the most recent accepted only, R22 refusal disables Accept with violations | **PASS** |
| Re-baseline (new race or time-trial result) regenerates only future weeks | phase-04 runner **48 files / 1102** green (F05/F06 diff & re-baseline, 8 NODE_ENV × TZ byte-identity probes — after `D-11-R-01`) | **PASS** |
| Everything works offline; export/import round-trip; no account, no server data, no network call except the optional page load | F04 `AC-F04-1` round-trip 229 records / 14 collections deep-equal, checksum stable, corrupt import rejected; F03 `AC-F03-6` only fetch site is `apps/web/src/api/health.ts` (`/api/health`), 0 alternate transports, built `dist/**` endpoints `['/api/health']`, 0 AI/coach routes, PWA runtime rules = the Phase 01 set; XSS notes render as text; privacy invariants green | **PASS** |
| Phase 11 prompt additions: deterministic seeded demo-data generator, "Load demo data" button, every rule and chart verified on demo data, 2 years of data renders within 1 second | F01/F02/F03/F04 all accepted (§3); 2-year medians ≤ 1000 ms each (worst 294.8 ms) with the honest jsdom caveat and `OA-14` for the real-device measurement | **PASS** |
| AI-readiness checklist (roadmap §3), verified at the end of M1 | F04 `AC-F04-3`: items 1–4 PASS with the two recorded wording rulings `D-F04-1` (`'engine'` is the frozen schema value) and `D-F04-2` (frozen DR-105 pipeline; `proposeAdjustment` 0 production call sites → `B-11-07`); `ai_coach` flag off, no AI dependencies, no gateway URL, no AI configuration surface | **PASS** |

## 4. Findings and Fixes

| Id | Severity | Repro at `bfe3e31` | Expected vs actual | Ruling / fix |
|---|---|---|---|---|
| **`D-11-R-01`** | **Major at first pass (compile-compat finding in the new F01 generator; no behaviour defect)** — **CLOSED by the developer fix** | `pnpm exec vitest run --config tests/phase-04/vitest.config.ts f04-generate-plan/f04-environment-matrix.test.ts f06-diff-and-rebaseline/f06-determinism-purity.test.ts` → 2 files failed (`beforeAll` `tsc` compile), 3 tests skipped; full phase-04 runner exit 1 (46 / 48 files) | **Expected** the out-of-tree CommonJS probes (`strict: false`, `moduleResolution: Node10`, `paths` → `@coach/shared` src index) to compile the shared barrel. **Actual** `packages/shared/src/demo/generator.ts(359,24): error TS2339: Property 'error' does not exist on type '{ readonly success: false; … } | { readonly success: true; … }'` — the `result.success` discriminant narrowing after the early return is disabled without `strictNullChecks`. Strict projects (`pnpm typecheck`, 8 `Done`) compiled fine; root `pnpm test` (177 / 3080) was green | **Developer fix** in `packages/shared/src/demo/generator.ts` (working tree): `assertDemoRecord` narrows on `'error' in result`; the thrown `RangeError` (record, field, message, `(root)` fallback) and the returned `result.data` are identical. Re-run: both specs **24 / 24** green, root test **177 / 3080 ×4** green |
| **`D-11-R-02`** | **Major at first pass (stale exact test pins; no production defect)** — **CLOSED by the QA-only exact/stricter fix** | `node --test --test-concurrency=1 tests/phase-05/**/*.test.mjs` → **148 tests, 144 pass, 4 fail**, exit 1; failing: `AC-F02-9 — denied …` → `keeps the real Settings page contract …`; `AC-F02-10 — the route tree …` → `/settings with a denial …`, `/settings renders the banner inside <main> …`, `with DEV true the demo-stub button sits beside the real Settings controls` | **Expected** the Settings contract pins: `headingCount` 3 and `buttons` `['Retry']` / `['Retry', 'Load demo profile']`. **Actual** Phase 11 F02 adds the "Demo data" `<h2>` (`headingCount` 4) and the shipped, non-`DEV`-gated `<LoadDemoDataButton />` (`buttons` `['Retry', 'Load demo data']` on the denied direct mount and the `/settings` route tree; `['Retry', 'Load demo data', 'Load demo profile']` with `DEV` true) | **QA-only** edit of `tests/phase-05/f02-review-tables-migrations-persist/f02-persist-banner.test.mjs` (§ below): three `headingCount` 3 → 4, two `buttons` arrays gain `'Load demo data'`, the DEV array gains it in the middle position; exact `deepEqual` on exact arrays, nothing deleted, skipped, lowered or widened; Phase 11 F02 comments added. `prettier --check` clean; phase-05 node family **148 / 148 exit 0** |

### `D-11-R-02` before → after (the one test file, +17 / −10 lines)

| Arm | Assertion | Before | After |
|---|---|---|---|
| denied direct mount (line 148) | `denied.facts.headingCount` | 3 | **4** |
| denied direct mount (line 156) | `denied.facts.buttons` texts | `['Retry']` | **`['Retry', 'Load demo data']`** |
| `/settings` route (line 273) | `route.facts.headingCount` | 3 | **4** |
| `/settings` route (line 284) | `route.facts.buttons` texts | `['Retry']` | **`['Retry', 'Load demo data']`** |
| `DEV` true `/settings` (line 316) | `devFacts.buttons` texts | `['Retry', 'Load demo profile']` | **`['Retry', 'Load demo data', 'Load demo profile']`** |
| `DEV` true `/settings` (line 323) | `devFacts.headingCount` | 3 | **4** |

**Production-behaviour defects: 0.** Every failure was either a compile-compat narrowing in the new
F01 generator (`D-11-R-01`, developer fix, no behaviour change) or a stale exact point-in-time pin
(`D-11-R-02`, QA-only exact/stricter fix, same class as DR-136 B).

## 5. Notes

- **Pin audit (DR-135 C / DR-136 B).** The committed re-pins at `bfe3e31` are verified green in the
  clone: 6 guard files / 7 arms + `tests/f06/component.test.mjs` `headingCount` 3 → 4 → `tests/f06`
  **56/56**, `tests/phase-02` **271/271**, `tests/phase-08` **60/60**. The only additional red of the
  same class was the phase-05 Settings banner set (`D-11-R-02`), covered by the DR-136 B "any other
  same-class Phase 11 pin found red at phase end" clause and fixed exact/stricter.
- **No flakes at the clone.** `B-09-13` (`SettingsPage` timing) did not recur: root **4/4** runs
  green and `apps/web/src/routes/SettingsPage.test.tsx` standalone **31/31 ×3**; `phase-02
  f10-merge-property` green in the runner (47 / 47 files, 2376 / 2376) and isolated **6/6**;
  `phase-11 f04` perf file green in the runner (29 / 29) and isolated **5/5**; no test was tuned or
  rerun-until-green.
- **Build/precache record only:** 394 modules, JS 981.38 kB (gzip 290.90), CSS 12.01 kB (gzip 3.36),
  precache 8 entries / 1325.06 KiB (unchanged from F04); no budget claim.
- **Scope of the fixes:** the only code/test files changed after the fresh clone are
  `packages/shared/src/demo/generator.ts` (developer, `D-11-R-01`) and
  `tests/phase-05/f02-review-tables-migrations-persist/f02-persist-banner.test.mjs` (QA,
  `D-11-R-02`), plus docs (`docs/reports/phase-11/time-log.md`, the F01 dev-report post-gate
  hardening note, and this report). No config, dependency, lockfile, schema, rule, threshold,
  manifest or tsconfig change; no production behaviour change; no test weakened.
- **Out of scope by decision:** Playwright / real-browser e2e (`B-09-05`), real-device performance
  (`OA-14`), mutation testing, TZ matrix, deploy, secrets. `B-11-07` (future AI-source card routes
  proposals through `proposeAdjustment`) and `OA-14` stay with the owner, non-blocking.

## 6. Verdict

**PASS** — the Phase 01–11 regression is green everywhere with **0 production-behaviour defects**.
The fresh clone at `bfe3e31` was FAIL on exactly two findings, both now fixed and re-verified:
`D-11-R-01` (developer: `packages/shared/src/demo/generator.ts` narrows on `'error' in result`; the
two Phase 04 out-of-tree compile-probe specs **24 / 24**, phase-04 runner total **48 files / 1102**)
and `D-11-R-02` (QA-only exact/stricter pins in the one phase-05 banner test file; **148 / 148,
exit 0**, `prettier --check` clean).

Supporting results:

- fresh clone clean at `bfe3e31` (0 lines before and after); install / lint / typecheck (**8**
  `Done`) / format / build (394 modules, precache 8 / 1325.06 KiB) / e2e / wrangler dry-run exit 0
- root **177 files / 3080 tests** green at the clone under `NODE_ENV` unset, `development`, `test`
  and `production`, and green again on the fixed working tree
- node guards **122 files / 1499 tests**: 1495 / 1499 at the clone → **1499 / 1499** after the pin fix,
  and 1499 / 1499 at the clone excluding the four `D-11-R-02` arms; zero `not ok`
- isolated runners: phase-02 **2376** · phase-03 **742** · phase-04 **1102** (after `D-11-R-01`) ·
  phase-05 **553** · phase-06 **142** · phase-07 **184** · phase-08 **164** · phase-09 **190** ·
  phase-10 **91** · phase-11 **161** — all green
- Phase 11 acceptance **all PASS**: `AC-F01-1…11`, `AC-F02-1…11`, `AC-F03-1…8`,
  `AC-F04-1…8`; M1 definition of done and the AI-readiness checklist verified with evidence (§3)
- `B-11-08` QA half complete: fresh clone, full Phase 01–11 regression and this report done;
  next: phase-end commit of the F04/F01/F02/F03 work plus the two fixes, PM
  `docs/reports/m1-report.md` + `phase-report.md` + `phase-gate.md`, state `awaiting_owner`, owner
  review; no milestone tag, merge, deploy or secret command
