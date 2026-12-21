# Phase 04 Regression Report — Template engine and plan generator (`packages/planner`)

## Scope

Full Phase 4 regression at committed HEAD `e0862d4` on branch `phase-04-planner`:

- Fresh-clone verification of every Phase 4 acceptance criterion in `COACH_APP_BUILD_PLAN_V2.md`
  "Phase 3: Template engine and plan generator" (the four deliverables, the CSV format line, the
  test list and the acceptance line "tests pass; the generated plan for the owner passes a snapshot
  test; malicious templates are rejected"), §4.1 (template file, declarative data only, unknown
  fields / 256 KB / 500-char limits, the `<token>[±Ns]` pace grammar, the `fill`/`progress`/
  `progress-<N>` distance tokens, the hand-written `max`/`min`/`round` parser, no `eval`), §4.2
  (the six generation steps), §4.3 (re-baseline: future weeks only, past frozen, diff before
  apply), Appendix A (owner profile), Appendix B (weekly structure, Saturday quality / Sunday long,
  +1 km/week to 30 km, 70 % recovery week every fourth week, 8 km marathon-pace finish, 3-week
  taper, half test at ≈55 %, strength Mon A / Wed B / Thu C) and Appendix C (paces at 29.7), as
  constrained by **DR-49 … DR-63**.
- Root toolchain matrix: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`,
  `pnpm test` under four `NODE_ENV` values, `pnpm format:check`, `pnpm build`, `pnpm test:e2e`,
  `pnpm --filter @coach/api exec wrangler deploy --dry-run` (dry-run only — no deploy, no secret
  command).
- Both durable regression layers plus the two Phase 4 layers:
  Phase 01 QA suites `tests/f01` … `tests/f07` (**514** expected, run **sequentially** per
  `B-03-05` / DR-42 C), Phase 02 `node --test` guards (**265** expected, zero `not ok`), the
  isolated Phase 02 Vitest runner (**47 files / 2371** expected, per `B-02-22`), the Phase 03
  `node --test` guards (**71 suites / 207 tests** expected) and the isolated Phase 03 Vitest runner
  (**44 files / 742** expected), and the **isolated** Phase 04 runner (**48 files / 1100 tests**
  expected) three times under the `B-04-08` / `B-04-19` policy (DR-57 / DR-62).
- Independent QA probe written from the spec and the seven feature cards, **not** from the
  delivered tests: **43 assertions**, three consecutive runs, plus an `NODE_ENV` × `TZ` output
  fingerprint sweep. The probe lives in the session scratchpad
  (`<scratchpad>/probe/ac.test.ts`, run with the clone's `vitest`) — **no file inside the
  repository was created or edited for this regression other than this report**.
- Clone hygiene, commit scope, dependency allowlist, purity, security and secret checks.
- Fresh-clone closure of the outstanding backlog items **`B-04-01`**, **`B-04-02`**,
  **`B-04-03`**, **`B-04-04`**, **`B-04-07`**, **`B-04-10`**, **`B-04-17`**, **`B-04-18`** and
  **`B-04-21`**.

Out of scope by decision, not by omission: UI / rendering / 375 px / offline checks (no UI in
Phase 4 — `state.md` §Working Notes), storage and export-import (Phase 5), activity import
(Phase 6), review UI (Phase 7), the rule engine and race/test week handling (Phase 8 — owners of
`B-04-09`, `B-04-13`, `B-04-14`, `B-04-16`), the predicted-times screen (Phase 9 — `B-03-03`), the
diff display order (Phase 9 — `B-04-20`) and the AI coach (M3). `B-02-08`'s Phase 8 half
(`Adjustment.params` string values) belongs to the Phase 8 rule-engine card.

## Environment

- clean clone: **yes** — `git clone /Users/user/Documents/Latihan/coachy
  <scratchpad>/coachy-phase04` + `git checkout phase-04-planner` (outside the repository; no
  worktree, no shared worktree state)
- branch/commit: `phase-04-planner` / `e0862d4bfb42b5a3acda3735f6d096601bd38c46` (HEAD; subject
  `phase-04: README Phase 4 refresh [F07]`)
- Phase 04 commits present in the clone (7):
  `c8931d9` F01 planner skeleton, workspace links, `PLANNER_LIMITS` (39 files, `+4298/−32`) ·
  `5ddd74f` F02 pace tokens and expression parser (32 files, `+4457/−69`) ·
  `8fdb9b8` F03 parse template from JSON and CSV (37 files, `+6181/−54`) ·
  `88e660d` F04 generate plan (35 files, `+9244/−63`) ·
  `cef4551` F05 built-in marathon template and owner snapshot (27 files, `+6833/−62`) ·
  `bbdb127` F06 diff and rebaseline plans (36 files, `+6311/−68`) ·
  `e0862d4` F07 README Phase 4 refresh (13 files, `+1783/−87`).
  Range `f5de866..e0862d4`: **123 files, +38 749 / −77**
- clone `git status --porcelain`: **0 lines before** the first command and **0 lines after** every
  command (re-checked after install, after `pnpm build`, after all suites, at the end
  `2026-12-21T05:51:29Z`); `pnpm-lock.yaml` unchanged
- Node `v22.19.0`; pnpm `10.18.0`; OS `Darwin 26.6.2 arm64`; clone 514 MB after install and build
- No network-dependent test beyond `pnpm install --frozen-lockfile`; no deploy, no secret command
  (only `wrangler deploy --dry-run`)
- The clone contains **no** `.openidea/`, **no** `apps/web/.vite/`, **no** `.env`/`.dev.vars`, no
  tracked `dist/`, and no taste modification (`git ls-files | grep -cE '\.env|\.dev\.vars|dist/'`
  → **0**). The working repository carries the pre-existing, unrelated `?? .openidea/` and a
  modified `.commandcode/taste/taste.md`; **neither is in any Phase 04 commit**
  (`git log --name-only f5de866..e0862d4 | grep -cE '\.vite/|\.openidea/|taste\.md|\.env'` → **0**)
  and QA did not touch them.

## Commands Run

| Command | Result | Evidence excerpt |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `+ vitest 3.2.7` … `Ignored build scripts: esbuild, workerd.` (`B-01-03`) … `Done in 4.9s using pnpm v10.18.0`; clone `git status` 0 lines after install |
| `pnpm lint` | PASS (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | PASS (exit 0) | `Scope: 8 of 9 workspace projects`; **8** `… typecheck: Done` lines: `apps/api`, `apps/web`, `packages/{agent,coach-engine,fitness,planner,shared,storage}` |
| `env -u NODE_ENV pnpm test` | PASS (exit 0) | `Test Files  64 passed (64)` / `Tests  1951 passed (1951)`, `Duration 7.03s` |
| `NODE_ENV=development pnpm test` | PASS (exit 0) | `Test Files  64 passed (64)` / `Tests  1951 passed (1951)`, `Duration 6.44s` |
| `NODE_ENV=test pnpm test` | PASS (exit 0) | `Test Files  64 passed (64)` / `Tests  1951 passed (1951)`, `Duration 6.81s` |
| `NODE_ENV=production pnpm test` | PASS (exit 0) | `Test Files  64 passed (64)` / `Tests  1951 passed (1951)`, `Duration 6.76s` |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) | `dist/registerSW.js 0.13 kB`, `dist/manifest.webmanifest 0.43 kB`, `dist/index.html 0.57 kB │ gzip 0.34 kB`, `dist/assets/index-By-q5NCC.css 7.22 kB │ gzip 2.29 kB`, `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip 108.18 kB`, `✓ built in 1.02s`; `PWA v2.0.0` / `precache 7 entries (347.71 KiB)` / `dist/sw.js`, `dist/workbox-abeb32eb.js` — the pinned baseline exactly (non-fatal Rollup `@__PURE__` notices in `zod/v4/core` persist, `B-01-10`) |
| `pnpm test:e2e` | PASS (exit 0) | One stdout line: `test:e2e placeholder: the end-to-end suite is not implemented in Phase 1. Real browser e2e coverage (Playwright) arrives in Phase 9 (onboarding and dashboard UI). No tests were run and no results are reported.` |
| `pnpm --filter @coach/api exec wrangler deploy --dry-run` | PASS (exit 0) | `⛅️ wrangler 4.173.1` / `Total Upload: 63.35 KiB / gzip: 16.08 KiB` / `env.DB (coach-app-db)  D1 Database` / `--dry-run: exiting now.` |
| `node --test --test-concurrency=1 tests/f0[1-7]/*.test.mjs` | PASS (exit 0) | `# tests 514 # pass 514 # fail 0 # cancelled 0 # skipped 0 # todo 0`; `not ok` lines: **0** (sequential per DR-42 C / `B-03-05`) |
| `node --test --test-concurrency=1 tests/f01/*.test.mjs` (per-dir re-measure) | PASS | `# tests 78 # pass 78 # fail 0`, `not ok` **0** |
| … `tests/f02` / `f03` / `f04` / `f05` / `f06` / `f07` (same form) | PASS | `38/38`, `76/76`, `121/121`, `89/89`, `56/56`, `56/56`; `not ok` **0** in each |
| `node --test tests/phase-02/f*/*.test.mjs` | PASS (exit 0) | `# tests 265 # pass 265 # fail 0` (`# suites 69`); `not ok` lines: **0** |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` (isolated) | PASS (exit 0) | `Test Files  47 passed (47)` / `Tests  2371 passed (2371)` |
| `node --test tests/phase-03/f*/*.test.mjs` | PASS (exit 0) | `# tests 207 # pass 207 # fail 0` (`# suites 71`); `not ok` lines: **0** |
| `pnpm vitest run --config tests/phase-03/vitest.config.ts` (isolated) | PASS (exit 0) | `Test Files  44 passed (44)` / `Tests  742 passed (742)` |
| `pnpm vitest run --config tests/phase-04/vitest.config.ts` ×3 (isolated) | PASS (exit 0) ×3 | every run: `Test Files  48 passed (48)` / `Tests  1100 passed (1100)`; zero `FAIL`/`×` — **`D-04-F06-1` / `B-04-19` did not reproduce** (see `N-R-01`) |
| `pnpm vitest run --config tests/phase-04/vitest.config.ts f01` | PASS (exit 0) | `Test Files  5 passed (5)` / `Tests  57 passed (57)` (`B-04-04` closure) |
| `pnpm vitest run packages/planner` | PASS (exit 0) | `Test Files  9 passed (9)` / `Tests  466 passed (466)` — `B-04-18`'s `packages/planner` **9 / 466** |
| `node --test tests/phase-02/f11-readme-phase2-refresh/*.test.mjs` | PASS (exit 0) | `# tests 19 # pass 19 # fail 0` — the adapted F11 suite (`B-03-01` / `B-04-21`) |
| Independent QA probe (`vitest run ac.test.ts`, scratchpad) ×3 | PASS | `Tests  43 passed (43)` ×3 |
| Probe output fingerprint under `NODE_ENV` ∈ {production, development, test}, `TZ` ∈ {UTC, America/Adak, Asia/Jakarta, Europe/Berlin, Pacific/Kiritimati, Australia/Adelaide} | PASS | identical hashes every run: `plan=3a9410b9d1684b7d`, `warnings=914f3cd33b98eb13`, `rebased=649f7d74a90cb89e`, `diff=a05d39af153842ea` |

## Per-Suite Totals

### Phase 01 durable regression (fresh clone, sequential)

| Suite | Expected | Actual | Pass | Fail | Skipped | `not ok` lines | Exit |
|---|---|---|---|---|---|---|---|
| `tests/f01` | 78 | 78 | 78 | 0 | 0 | 0 | 0 |
| `tests/f02` | 38 | 38 | 38 | 0 | 0 | 0 | 0 |
| `tests/f03` | 76 | 76 | 76 | 0 | 0 | 0 | 0 |
| `tests/f04` | 121 | 121 | 121 | 0 | 0 | 0 | 0 |
| `tests/f05` | 89 | 89 | 89 | 0 | 0 | 0 | 0 |
| `tests/f06` | 56 | 56 | 56 | 0 | 0 | 0 | 0 |
| `tests/f07` | 56 | 56 | 56 | 0 | 0 | 0 | 0 |
| **Total** | **514** | **514** | **514** | **0** | **0** | **0** | 0 |

`tests/f01` is **78/78** with the exact flat **17**-file `packages/planner/src` pin and the
**9**-name runtime surface (`PLANNER_LIMITS`, `TemplateValidationError`, `diffPlans`,
`evaluateExpression`, `generatePlan`, `parseExpression`, `parsePaceToken`, `parseTemplate`,
`rebaselinePlan`); `tests/f05` is **89/89** — the `D-04-F01-01` row (`OA-03` back to `pending`)
holds in the clone (`B-04-02` clone half).

### Phase 02 `node --test` guards (15 files, 265 tests, zero `not ok`)

| File | Tests |
|---|---|
| `f01-record-envelope-and-ulid/f01-source-scan.test.mjs` | 10 |
| `f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs` | 14 (clone-safe, `B-02-20`) |
| `f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs` | 10 (was 9; `+` the F01 planner importer pin) |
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
| `f11-readme-phase2-refresh/f11-readme-phase2.test.mjs` | 19 (adapted, `B-03-01` closure) |
| **Total** | **265** (expected) |

`# suites 69`, `# pass 265`, `# fail 0`, zero `not ok` lines. The `264 → 265` delta is the
`tests/phase-02/f01-…/f01-workspace-manifest.test.mjs` `+1` positive planner pin added in Phase 4
F01 — measured, not tuned.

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

### Phase 03 `node --test` guards (18 files, 71 suites, 207 tests, zero `not ok`)

| Directory | Files | Tests |
|---|---|---|
| `f01-package-skeleton-and-vdot` | 3 | 39 |
| `f02-equivalent-time` | 3 | 27 |
| `f03-training-paces` | 3 | 31 |
| `f04-baseline-vdot` | 3 | 34 |
| `f05-feasibility` | 3 | 38 |
| `f06-volume-readiness` | 3 | 38 |
| **Total** | **18** | **207** |

### Phase 03 Vitest acceptance runner (44 files, 742 tests, isolated)

| Suite directory | Files | Tests |
|---|---|---|
| `f01-package-skeleton-and-vdot` | 7 | 99 |
| `f02-equivalent-time` | 8 | 178 |
| `f03-training-paces` | 7 | 88 |
| `f04-baseline-vdot` | 6 | 129 |
| `f05-feasibility` | 8 | 100 |
| `f06-volume-readiness` | 8 | 148 |
| **Total** | **44** | **742** |

### Phase 04 Vitest acceptance runner (48 files, 1100 tests, isolated ×3)

| Suite directory | Files | Tests | Covers (cards) |
|---|---|---|---|
| `f01-planner-skeleton-and-workspace-links` | 5 | 57 | AC-F01-1…8, purity/scope pins, guard bite |
| `f02-pace-tokens-and-expressions` | 6 | 281 | AC-F02-1…8 |
| `f03-parse-template` | 12 | 284 | AC-F03-1…12 |
| `f04-generate-plan` | 11 | 217 | AC-F04-1…14 |
| `f05-builtin-template` | 5 | 90 | AC-F05-1…9 (+ the owner snapshot fixture) |
| `f06-diff-and-rebaseline` | 8 | 156 | AC-F06-1…10 |
| `f07-readme-phase4-refresh` | 1 | 15 | AC-F07-1…8 |
| **Total** | **48** | **1100** | every Phase 04 card AC |

Three isolated runs, each `48 passed (48)` / `1100 passed (1100)`, exit 0 — **no red run in either
form**, so the `B-04-08` / `B-04-19` "report in both forms" obligation is satisfied trivially
(see `N-R-01`).

## Independent Verification (spec-derived probe, not the delivered tests)

`<scratchpad>/probe/ac.test.ts` (43 assertions) imports `packages/planner/src/index.ts` and
`packages/shared/src/index.ts` from the clone and re-derives every headline criterion from
`COACH_APP_BUILD_PLAN_V2.md` §4.1–§4.3, Appendix A/B/C and the seven feature cards. 3/3 runs green.

Measured by the probe (all from the delivered functions, `now = '2026-11-23'`,
Appendix A profile, `templates/marathon-2day-v1.json`):

- owner plan: **30 weeks**, week 1 `startDate` `2026-11-23` (a Monday), week 30 `2027-06-14`,
  `plan.version` 1, `templateId` `marathon-2day-v1`, `planSchema.safeParse` **success**, two calls
  byte-identical
- every week: exactly one `sat`/`quality` and one `sun`/`long` session (30/30)
- taper: weeks 28–30, long runs **14.0 / 10.0 / 6.0** km, `plannedKm` **18 / 14 / 10**, strictly
  decreasing, race-date Sunday `2027-06-20` carries **6 km** (not 30 km)
- recovery: `isRecovery` exactly at weeks **4, 8, 12, 16, 20, 24**; each ≈ previous non-recovery
  week × 0.7 within 0.11 km and never above the week it recovers
- volume: no consecutive non-recovery pair rises more than +10 % outside the documented carve-outs
  (recovery return, long-run-share flag, fixed test/TT distance)
- paces: every target is an integer in `[1, 3600]` s/km with a label that `parsePaceToken` accepts;
  week-1 long `easy_slow` = **526 s/km** (`trainingPaces(29.7)`), easy pace non-increasing across
  the plan
- tests: `stale` VDOT ⇒ week-1 `sat` session `kind: 'time_trial'`, 5000 m + `stale_fitness`;
  `measured` ⇒ none of both; the half test lands in **week 17** (`roundHalfUp(0.55 × 30)`), 21 097 m
- strengths: `mon:A`, `wed:B`, `thu:C` in every week, `plannedDistanceM === 0`, `targets === []`
- warnings observed for the owner plan: `stale_fitness` (week 1) and `long_run_share_above_limit`
  (week 18); a 14-week horizon ⇒ `compressed_plan` and < 20 weeks; a far horizon ⇒ exactly
  40 weeks and no `compressed_plan`; every emitted code is one of the four contracted codes
- `avgWeeklyKm4w: 0` / `longestRecentRunKm: 0` (brand-new runner) returns a schema-valid plan — no
  `volumeReadiness` `RangeError` (`B-03-11`)
- fail-closed: `currentVdot` `0`/`NaN`/`Infinity`, bad `now`, `raceDate` before the first week,
  `time_s: 0`, `distance_m: -1`, a `Symbol` profile cast and a non-`Template` first argument each
  raise **`RangeError`** (never `TypeError`); the profile/goal/VDOT objects are not mutated
- rollback of `parseTemplate`: the §4.1 example round-trips deep-equal (expressions untouched); a
  padded document of exactly **262 144** bytes is accepted and **262 145** / **10 MB** rejected;
  a **501**-character string is rejected and a **500**-character one accepted; `\u0000`, `\t`,
  `\n`, `\u007f` in `name` are rejected with the field path and nothing is stripped on the happy
  path (`name: 'Marathon  spaces  kept'` survives verbatim); `eval('1')`,
  `Function('return 1')()`, `max(1); process.exit(1)` are rejected wherever an expression is
  accepted; `__proto__` and non-object roots are rejected with no global pollution
- CSV: the shipped `templates/marathon-2day-v1.csv` with the header derived from the JSON parses to
  a `templateSchema`-valid `Template` with one session per data row (13), every pace cell inside the
  JSON's token set, the header object unmutated and the result deterministic; a wrong header row
  and a `threshold+601s` cell fail with `row <n>` / header paths; a header-only CSV is rejected
- built-in template: **4573 B** (≤ 16 KB), no control characters other than LF, exactly one test at
  `fraction:0.55` / 21 097 m, and the three `taper` long sessions are `progress-16` / `progress-20`
  / `progress-24` in that rotation; the CSV header row is exactly `week,day,kind,distance_km,segments`
- **owner snapshot**: `{ plan, warnings }` from the delivered `generatePlan` is **byte-identical** to
  `tests/phase-04/f05-builtin-template/owner-plan.snapshot.json`
- `rebaselinePlan(plan, 32, '2027-01-27')`: the **10** weeks with `startDate <= now` are
  byte-identical and appear in **no** `changedWeeks`; the 20 future weeks keep
  distance/phase/day/slot/`plannedKm` and re-resolve VDOT-token paces faster; `version` 2,
  `updatedAt` `2027-01-27T00:00:00.000Z`, `id`/`createdAt`/`templateId`/`inputHash` verbatim,
  `planSchema` valid, `diff` identical to `diffPlans(plan, newPlan)`
- `rebaselinePlan` after the race (`2027-07-01`): `diff.identical === true`, weeks byte-identical,
  `version` still bumped; before the plan start every week moves (30 changed weeks at `newVdot 40`)
- `diffPlans`: `identical` for `(a, a)`; a `+1 km` session reports `changedFields: ['plannedDistanceM']`;
  a removed session reports `change: 'removed'` with `before: null`; mutating the diff leaves the
  plans byte-identical
- fail-closed `rebaselinePlan`: `newVdot` `0`/`NaN`/`Infinity`, a `Symbol` cast, an invalid `now`,
  a `null` plan and a hand-edited unparseable label each raise `RangeError`; inputs unchanged;
  repeated calls byte-identical
- purity scan over all **9** non-test modules of `packages/planner/src`: no `Date.now`, `new Date`,
  `Math.random`, `eval`, `new Function`, `console.`, `node:` import, `zod` import or `fetch`; no
  `any` in production modules (`grep -rn ': any\|as any'` over `src/*.ts` minus `*.test.ts` → 0);
  `PLANNER_LIMITS` is frozen with exactly the **10** contracted keys and
  `maxTemplateBytes 262144` / `maxStringLength 500` / `maxExpressionDepth 8`
- pace grammar/expression: eight tokens × (`±1/5/30/600` s) = 56 accepted forms; 14 invalid forms
  plus five non-string casts return `null` (never throw); `max(longestRecentRunKm + 1, 10)` →
  13 (for 12) and 10 (for 2); `2 + 3 * 4` = 14 and `(2 + 3) * 4` = 20 from structure alone; 26
  hostile expression sources rejected; division by zero, an unknown variable and a malformed
  `binary` node raise `RangeError`

## Phase 4 Acceptance Criteria

Spec sources: `COACH_APP_BUILD_PLAN_V2.md` "Phase 3: Template engine and plan generator" + §4.1,
§4.2, §4.3, Appendix A, Appendix B, Appendix C, as split into the seven feature cards and ruled by
**DR-49 … DR-63**.

| Id | Criterion (spec / card) | Test or command | Result | Evidence |
|---|---|---|---|---|
| P4-1 | §4.1 — `parseTemplate(json)` validates with the shared zod schema, rejects unknown fields at every level, never evaluates | QA `f03-strict-schema.test.ts`, `f03-json-roundtrip.test.ts`, `f03-error-contract.test.ts` (284 in `f03`); probe | PASS | probe: §4.1 example deep-equal round-trip, 5 unknown-field cases → `TemplateValidationError` with an issue path, deterministic; `f03` 284/284 |
| P4-2 | §4.1 — size and string limits: > 256 KB rejected, strings > 500 rejected | QA `f03-limits.test.ts`; probe | PASS | probe: exactly 262 144 B accepted, 262 145 B and 10 MB rejected; 500-char value accepted, 501-char rejected |
| P4-3 | §4.1 — pace grammar parsed by a regex only; the eight tokens + `±N s` resolve; invalid → rejected/null | QA `f02-pace-token.test.ts`, `f03-grammar.test.ts`; probe | PASS | probe 56 accepted token/offset forms, 14 invalid forms + 5 casts → `null` (no throw); `f02` 281/281 |
| P4-4 | §4.1 — hand-written `max`/`min`/`round` parser, no general evaluator, no `eval`/`Function` | QA `f02-expression.test.ts`, `f02-purity-scan.test.ts`; probe | PASS | probe AST/evaluation table + 26 rejected hostile sources + `RangeError` on hostile nodes; source scan: no `eval`/`new Function` anywhere |
| P4-5 | §4.1 — CSV `week,day,kind,distance_km,segments` converts to the same `Template` structure | QA `f03-csv.test.ts`, `f03-csv-distance-cell.test.ts`; probe | PASS | probe: shipped CSV (13 rows) → `templateSchema`-valid `Template`, header unmutated, `row <n>` paths on bad cells; `AC-F03-12` cell validated unconditionally (`D-04-F03-1` closure holds) |
| P4-6 | §4.2 — `generatePlan(template, profile, goal, vdotInfo, now)` returns a `Plan` + warnings; the plan satisfies `planSchema` | QA `f04-*` (217 in `f04`); probe | PASS | probe: valid plan, four-code warning whitelist, compressed/40-week/impossible-ramp cases; `f04` 217/217 |
| P4-7 | §4.2 step 1 — start = next Monday on/after `now`; weeks = whole weeks to the race; ≈ 30 weeks for the owner | QA `f04-weeks.test.ts`, `f05-owner-snapshot.test.ts`; probe | PASS | probe: 30 weeks, `2026-11-23` → `2027-06-14`, deterministic; clamps at `weeks.min`/`weeks.max` reproduced |
| P4-8 | Appendix B — Saturday = quality, Sunday = long, in every week | QA `f04-sessions-strength.test.ts`, `f05-template-json.test.ts`; probe | PASS | probe: 30/30 weeks exactly one `sat`/`quality` + one `sun`/`long` |
| P4-9 | §4.2 step 3 / Appendix B — weekly volume never rises more than +10 % except where allowed | QA `f04-volume-rule.test.ts` (500-case seeded grid + owner plan); probe | PASS | probe: 0 violations over the owner plan with the three documented carve-outs; `f04` 217/217 |
| P4-10 | §4.2 step 2 / Appendix B — recovery week every 4th (×0.7), 3-week taper last | QA `f04-phase-recovery-taper.test.ts`, `f05-*`; probe | PASS | probe: recovery exactly at 4/8/12/16/20/24 at ≈ 0.7 of the previous non-recovery week; taper = weeks 28–30 with long **14 / 10 / 6** km and `plannedKm` **18 / 14 / 10** |
| P4-11 | §4.2 step 4 — every pace token resolves to a number; paces come from the current VDOT and blend toward the goal | QA `f04-paces.test.ts`, `f02-expression.test.ts`; probe | PASS | probe: every target integer in `[1, 3600]` s/km with a parseable label; week-1 `easy_slow` 526 (= `trainingPaces(29.7)`), race week carries `goal` 341; easy pace non-increasing |
| P4-12 | §4.2 step 5 / Appendix B — `tests` placed: half test at ≈ 55 %, week-1 5K TT when the fitness data is stale | QA `f04-warnings.test.ts`, `f04-sessions-strength.test.ts`, `f05-*`; probe | PASS | probe: half test week **17** (21 097 m), `stale` ⇒ week-1 `time_trial` 5000 m + `stale_fitness`, `measured` ⇒ neither |
| P4-13 | Phase 3 acceptance line — **malicious templates are rejected** (unknown field, eval-like string, 10 MB) | QA `f03-strict-schema`, `f03-control-characters`, `f03-semantics`, `f03-limits`; probe | PASS | probe: 4 hostile documents each → `TemplateValidationError`; control characters rejected not stripped (`B-02-08` Phase 4 half); no `__proto__` pollution |
| P4-14 | Phase 3 acceptance line — **the generated plan for the owner passes a snapshot test** | `tests/phase-04/f05-builtin-template/f05-owner-snapshot.test.ts` + probe byte comparison | PASS | probe: `{plan, warnings}` **byte-identical** to the committed 75 222 B snapshot (30 weeks, version 1, `templateId` `marathon-2day-v1`) |
| P4-15 | §4.3 — `rebaselinePlan` regenerates **future weeks only**; past weeks frozen; diff shown first | QA `f06-rebaseline-frozen.test.ts`, `f06-diff.test.ts`; probe | PASS | probe at `now = 2027-01-27`: 10 past weeks byte-identical and absent from `changedWeeks`; 20 future weeks re-paced; `diff` = `diffPlans(plan, newPlan)` |
| P4-16 | §4.3 — envelope: `version + 1`, `updatedAt` from `now`, `id`/`createdAt`/`inputHash`/`templateId` preserved, plan still valid | QA `f06-envelope.test.ts`; probe | PASS | probe: version 2, `updatedAt` `2027-01-27T00:00:00.000Z`, four envelope fields verbatim, `planSchema` valid; after-race rebaseline bumps only the version |
| P4-17 | §4.2 step 6 / §4.3 — `diffPlans(a, b)` reports identical / changed pace / changed distance / added / removed, ordered and deep-copied | QA `f06-diff.test.ts`, `f06-bite-controls.test.ts`; probe | PASS | probe: `identical` for `(a,a)`, `['plannedDistanceM']` on a distance change, `removed` with `before: null`, mutating the diff leaves both plans byte-identical; order is `(weekNo)` then `(day, slot, id)` as contracted (`B-04-20`) |
| P4-18 | AGENTS.md invariant — the planner is **pure**: no I/O, no clock, no unseeded randomness, no `eval`/`Function`, no `console.`, no `node:`; no `any` | QA `f01-package-and-purity`, `f02-purity-scan`, `f03-purity`, `f04-determinism-purity`, `f06-determinism-purity` suites; probe scan | PASS | probe: 10-pattern scan over the 9 non-test modules → **0 hits**; no `any` in production modules; the only `node:` import in the package is `node:fs` in `builtin-template.test.ts` (`AC-F05-8` seam, `DR-60 A`) |
| P4-19 | §4.2/§4.3 — fail closed: `RangeError` naming the argument and value, never `TypeError`; inputs never mutated | QA `f04-input-contract.test.ts`, `f06-input-contract.test.ts`; probe | PASS | probe: 9 `generatePlan` cases + 6 `rebaselinePlan` cases all `RangeError`; profile/goal/VDOT/plan byte-identical after the calls |
| P4-20 | DR-50 A9 / AC-F04-11 / AC-F06-9 — determinism: same inputs ⇒ byte-identical `Plan` and `diff`, independent of `NODE_ENV` and `TZ` | QA `f04-environment-matrix.test.ts`, `f06-determinism-purity.test.ts`; probe fingerprint; `pnpm test` ×4 | PASS | probe: identical `plan`/`warnings`/`rebased`/`diff` hashes across `NODE_ENV` × 6 `TZ` values (incl. `Pacific/Kiritimati`, `America/Adak`); `pnpm test` 64/1951 ×4 `NODE_ENV` |
| P4-21 | F01 — workspace links only (`@coach/shared` + `@coach/fitness`), one additive `exports` key each, no new external dependency | `tests/f01` 78/78, `tests/f04` 121/121, `tests/phase-02` 265/265, `pnpm install --frozen-lockfile` 0 | PASS | frozen-lockfile install exits 0 with `pnpm-lock.yaml` unchanged; clone clean after install; the three manifest/lockfile guard families are green |
| P4-22 | AC-F05 — built-in `templates/marathon-2day-v1.{json,csv}` shipped, relative terms only, ≤ 16 KB, taper rotation `progress-16/20/24` | QA `f05-template-json.test.ts`, `f05-csv-parity.test.ts`, `f05-scope-seam.test.ts`, `f05-boundaries.test.ts` (90 in `f05`); probe | PASS | probe: 4573 B, no control characters, exactly one `fraction:0.55` test, three taper long sessions in rotation; `f05` 90/90; both files tracked by git |
| P4-23 | AC-F07 / `B-03-01` — one README refresh for the two packages that became real, `tests/f07/**` untouched | `tests/f07` 56/56, `tests/phase-02` 265/265 (adapted F11 **19/19**), QA `f07-readme4.test.ts` 15/15; clone README read | PASS | clone README carries "What exists after Phase 4 — and what does not exist yet", no "four placeholder packages"/"Phases 3–11"/"No training logic ships yet" strings; `tests/f07` byte-untouched and 56/56 |
| P4-24 | DR-50 A1 / `B-02-08` Phase 4 half — control characters are **rejected, never stripped**, with the field path | QA `f03-control-characters.test.ts`; probe | PASS | probe: `\u0000`/`\t`/`\n`/`\u007f` rejected with a `name`-path issue; `'Marathon  spaces  kept'` returns verbatim; CSV cells behave the same (`AC-F03-12`) |

Per-card AC roll-up (all PASS, no AC waived, none re-interpreted):
**AC-F01-1…8** (`f01` 57/57), **AC-F02-1…8** (`f02` 281/281), **AC-F03-1…12** (`f03` 284/284),
**AC-F04-1…14** (`f04` 217/217), **AC-F05-1…9** (`f05` 90/90 + snapshot), **AC-F06-1…10**
(`f06` 156/156), **AC-F07-1…8** (`f07` 15/15) — each card ACCEPT at its gate (F03/F04 at rework
loop 1, both closed; the rest at loop 0).

## Extra Checks

- **Security / XSS:** no HTML sink exists in Phase 4 (`dangerouslySetInnerHTML`, `innerHTML` absent
  from the package); script payloads (`<script>alert(1)</script>`, `<img onerror>`, `eval('1')`,
  `constructor`, `__proto__`, backticks, arrows) are rejected or retained strictly as data by
  `parsePaceToken`/`parseExpression`/`parseTemplate`; no `eval`/`new Function` in the package; the
  probe's `__proto__` payload leaves `Object.prototype` unpolluted.
- **Oversized input:** 10 MB document, 262 145 B, 501-char string, 501-char expression, depth-9
  nesting and a 1000-issue document are each rejected or bounded (probe + `f03-limits`).
- **Offline / 375 px:** not applicable — Phase 4 has no UI and no service-worker change; the build
  output is byte-identical to the pinned Phase 3 baseline (0.57 kB HTML / 7.22 kB CSS /
  348.14 kB JS gzip 108.18 kB / precache 7 entries 347.71 KiB).
- **Privacy invariants:** the phase range touches no `apps/**` and no `db/**` (verified by
  `git diff --name-only f5de866..e0862d4` reduced to top-level groups is exactly `packages/planner/**`,
  `packages/{shared,fitness}/package.json`, `pnpm-lock.yaml`, `templates/**`, `tests/**`, `docs/**`,
  `memory-bank/**`, `README.md`), so "training data never reaches the owner's server" cannot
  regress; the only runtime network command was `wrangler deploy --dry-run`. No template, plan or
  warning carries user text into a fixed message (probe: message strings are constant).
- **Dependency hygiene:** no new external dependency — `packages/planner/package.json` declares only
  the two `workspace:*` links, `pnpm-lock.yaml` unchanged by every command in this run, and the
  `tests/f01` / `tests/f04` / `tests/phase-02` manifest guards (which pin the per-importer
  allowlists) are green.
- **Commit / clone hygiene:** seven Phase 04 commits (`c8931d9 … e0862d4`), **123 files,
  +38 749/−77**; `git log --name-only` over the range contains **0** `.vite/`, `.openidea/`,
  `taste.md` or `.env` paths; secret scan over the range diff (`BEGIN … PRIVATE KEY`, `sk-…`,
  `ghp_…`, `AKIA…`) → **0 hits**; no tracked `dist/`/`.env`/`.dev.vars`; clone `git status` 0 lines
  before and after every command.
- **Skipped/focused tests:** `grep -rnE '(it|test|describe)\.(only|skip|todo)|xit\(|fit\(|xtest\('`
  over `tests/` and `packages/planner/src/` → **0 hits**.
- **No `not ok` lines anywhere:** every `node --test` run in this report was grepped for `^not ok` —
  **0** in the 514-test sequential run, in all seven per-directory reruns, in all 15 Phase 02 files
  (individually and in aggregate ×1) and in all six Phase 03 directories (DR-33 C).
- **No flaky result:** the Phase 04 runner is green 3/3 isolated (1100/1100 each), the probe 3/3 and
  the environment fingerprint identical across 9 environment combinations. Nothing was retried
  until green; no test, tolerance or timeout was changed.

## Fresh-Clone Item Closure

One clone at `e0862d4` (which contains F01–F07) closes the whole group, as the F05/F06/F07 gates
and `state.md` §"F07 commit and the one-clone group" anticipated. Each row names the authorized
action and the measured HEAD evidence.

| Item | Authorized action | Evidence at `e0862d4` | Status |
|---|---|---|---|
| `B-04-01` | Commit F01 (`c8931d9`) + fresh-clone re-check | commit `c8931d9 phase-04: planner skeleton, workspace links, PLANNER_LIMITS [F01]` present; clone clean; install 0; lint 0; typecheck **8** `Done`; `pnpm test` **64 / 1951** ×4 `NODE_ENV` (superset of the F01-era 57/1503); format 0; build = pinned baseline; `tests/f01` **78/78** (exact flat **17**-file planner `src`, surface **9** — the F01-era figure was 4/1, superseded by F01…F06); `tests/f04` **121/121**; `tests/phase-02` **265/265** | **CLOSED** |
| `B-04-02` | `D-04-F01-01` clone half (`tests/f05` 89/89, zero `not ok`) | `node --test tests/f05/*.test.mjs` → `# tests 89 # pass 89 # fail 0`, `not ok` **0**; the `OA-01`/`OA-02`/`OA-03` rows in the clone read `pending` (DR-52 B) | **CLOSED** |
| `B-04-03` | Commit F02 (`5ddd74f`) + fresh-clone re-check | commit `5ddd74f phase-04: pace tokens and expression parser [F02]` present; `tests/f01` 78/78; phase-04 `f02` **281/281** (F02-era 337 for the then-11-file runner, superseded); `pnpm test` 64/1951 ×4 | **CLOSED** |
| `B-04-04` | `D-04-F02-1` DR-54 AST-import fix closure: F01 phase-04 suite green ×3, phase-04 runner green, `tests/f01` 78/78 | `tests/phase-04/f01-planner-skeleton-and-workspace-links` → `Test Files 5 passed (5)` / `Tests 57 passed (57)` (closure asked **56/56**, DR-55 additions make 57 — measured, not tuned); whole phase-04 runner **48 / 1100** ×3; `tests/f01` **78/78**; the suite no longer false-positives on AC-F02-4's `require("fs")`/`import("fs")` literals | **CLOSED** |
| `B-04-07` | Commit F03 (`8fdb9b8`) + fresh-clone re-check | commit `8fdb9b8 phase-04: parse template from JSON and CSV [F03]` present; phase-04 `f03` **284/284** (incl. the `AC-F03-12` cell arm and `f03-csv-distance-cell.test.ts`); `tests/f01` **78/78** (10-file planner `src` at that commit, extended to 17 by F04…F06); `tests/phase-02` 265/265 | **CLOSED** |
| `B-04-10` | Commit F04 (`88e660d`) + fresh-clone re-check | commit `88e660d phase-04: generate plan [F04]` present; phase-04 `f04` **217/217** (incl. the rework-1 `c1/c2` + shrink arms from DR-58/DR-59); `tests/f01` 78/78; probe reproduces the owner plan and the three AC-F04-13 measured pins (week 1 = 18.0, week 4 = 14.7, week-17 long 15.2) | **CLOSED** |
| `B-04-17` | Commit F05 (`cef4551`) + fresh-clone re-check | commit `cef4551 phase-04: built-in marathon template and owner snapshot [F05]` present; phase-04 `f05` **90/90**; the snapshot file is tracked and the probe's `{plan, warnings}` is **byte-identical** to it; `tests/f01` 78/78; `tests/f05` 89/89 | **CLOSED** |
| `B-04-18` | Commit F06 (`bbdb127`) + fresh-clone re-check | commit `bbdb127 phase-04: diff and rebaseline plans [F06]` present; phase-04 `f06` **156/156**; `packages/planner` **9 files / 466 tests** (the F06-era expectation exactly); phase-04 runner **48 / 1100** ×3 vs the F06-era 47/1085 (superseded by F07's `f07-readme4` file); `tests/f01` 78/78; `tests/f05` 89/89 | **CLOSED** |
| `B-04-21` | Commit F07 (`e0862d4`) + fresh-clone re-check | commit `e0862d4 phase-04: README Phase 4 refresh [F07]` is HEAD; the clone's README is the Phase 4 README (summary names `packages/fitness` + `packages/planner` + `templates/`, derived placeholder count 2, "What exists after Phase 4 — and what does not exist yet", no `four placeholder packages` / `Phases 3–11` / `No training logic ships yet`); adapted F11 **19/19**; `tests/phase-02` **265/265**; `tests/f07` **56/56** byte-untouched; `tests/phase-04/f07-readme4.test.ts` **15/15** | **CLOSED** |

`B-03-01` was already **CLOSED at the F07 gate** and its clone evidence is the row above.

Still open and non-blocking, unchanged by this regression (no Phase 4 code action):
`B-04-05` (CSV `distance_km` ergonomics — a future template-format revision or the owner at the
Phase 04 review), `B-04-06` (CSV dialect breadth: no quoting/escaping, exact header, cells not
trimmed, and the shipped CSV is outside `pnpm format:check`), `B-04-08` (`D-04-F03-2`, the
load-sensitive 120 s F01 guard-bite arm), `B-04-09` (no user-facing spike-week signal — Phase 8
R01), `B-04-11` (`shrinkWeekToCap` retained class, accepted as clarified), `B-04-12` (CSV cannot
carry `count`/`seconds`), `B-04-13` (the race-week Sunday still carries a generated **6 km**
session), `B-04-14` (the strides week emits a quality session with no targets), `B-04-15` (the
30 km peak is reached in week 18 and held to week 27), `B-04-16` (the week after the half test
holds the 30 km long run), `B-04-19` (`D-04-F06-1`, the load-sensitive F01 virtual-module
typecheck arm — not reproduced here, see `N-R-01`), `B-04-20` (diff session order is
string-lexicographic — a Phase 9 display card may sort for display only). `B-02-10` and `B-03-11`
stay discharged (F04); `B-02-08`'s Phase 4 half stays **CLOSED**, its Phase 8 half belongs to the
Phase 8 rule-engine card. Closed Phase 01/02/03 items are not reopened.

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | — | **None found.** No blocker, major or minor defect in the clone at `e0862d4`. |

`D-04-F06-1` / `B-04-19` and `D-04-F03-2` / `B-04-08` — the two load-sensitive QA-owned F01 arms —
**did not reproduce** in this regression: the isolated Phase 04 runner was `1100/1100` in 3/3 runs
and every `node --test` run was clean. Per the DR-57 / DR-62 policy the QA-only load-headroom fix
is authorized **only if the arm reproduces**, so **nothing was changed** — no `testTimeout`, no
serialization, no `skip`, no retry. Reported in both forms: aggregate `48 / 1100` ×3, and (no red
run to isolate). The four first-run probe failures were QA's own probe-input errors (wrong
`PLANNER_LIMITS` key casing, a raw-JSON newline treated as a control character, `PlanDiff` field
names, and an over-strict `changedWeeks === 30` expectation that ignores a genuine value
coincidence) — corrected in the scratch probe, never in the repository.

## Notes / Observations (non-blocking)

- `N-R-01`: **`D-04-F06-1` / `B-04-19` did not reproduce.** The isolated Phase 04 runner returned
  `Test Files 48 passed (48)` / `Tests 1100 passed (1100)` in **3 of 3** runs (exit 0 each), and
  `D-04-F03-2` / `B-04-08` (`f01-guard-bite` stale-lockfile arm, 120 s timeout) was green in the
  same runs and in the standalone `f01` suite run (`5 files / 57 tests`). F07 QA saw the arm fail
  in 3 of 6 runs, so the intermittency is real but **load-dependent and not reproducible on an
  otherwise idle machine** with the runner isolated, as DR-57/DR-62 require. Recommended for the
  PM gate: keep `B-04-19` / `B-04-08` open under the same policy (no headroom applied, no
  assertion touched) and let a later QA-infra card decide.
- `N-R-02`: `B-04-04`'s closure condition asked for the F01 phase-04 suite at **56/56**; the
  measured file set is `5 files / **57** tests` because QA's own DR-55 additions landed with F03.
  The closure criterion's substance (auto-import false positive gone, whole runner green, `tests/f01`
  78/78) is met and exceeded; the number is reported as measured.
- `N-R-03`: **`rebaselinePlan` re-paces every future week from `trainingPaces(newVdot)` with no
  reconstructed goal blend** (DR-50 A9: "`effectiveVdot = newVdot` for every future week — no
  reconstructed blend"). Consequence the owner should know: a rebaseline to a *faster* VDOT makes
  the late-plan **easy** paces numerically slower when the pre-rebaseline plan had already blended
  toward the goal line (measured: taper-week `easy_slow` 475 → **498** s/km at `newVdot 32`), while
  the VDOT-token paces of the same weeks get faster relative to week 1. This is the recorded
  contract, not a defect and not a QA-invented requirement, but it is worth an owner/PM review
  (`plan.md` §"Owner Decisions Needed" lists the spec-silent defaults) and it is the same surface
  `B-03-11`/`B-04-20` already flag for Phase 8/9.
- `N-R-04`: at `newVdot 32`, `diffPlans(plan, newPlan).changedWeeks` lists **29** of 30 weeks
  because the original week-16 blended `easy_slow` (498 s/km) **coincides exactly** with
  `trainingPaces(32).easySlow`; week 16 is still re-paced (its values simply do not change). At
  `newVdot 40` all **30** weeks are listed, so no week is treated as frozen ahead of `now` — a
  value coincidence, not a defect in AC-F06-6's "a rebaseline before the first week re-paces all
  weeks".
- `N-R-05`: the known delivery-shape observations still hold exactly as recorded and are not
  regressions: the strides weeks carry a `sat`/`quality` session with **no targets** (`B-04-14`),
  the 30 km long-run peak is reached in **week 18** and held to week 27 (`B-04-15`), the week after
  the half test still carries the 30 km long run (`B-04-16`), the race-day Sunday carries a 6 km
  session (`B-04-13`), and `PlanDiff` orders sessions string-lexicographically (`B-04-20`).
- `N-R-06`: `pnpm install` prints only the expected non-fatal notice
  `Ignored build scripts: esbuild, workerd.` (`B-01-03`); `pnpm typecheck` prints
  `Scope: 8 of 9 workspace projects` and **8** `Done` lines — the ninth project is the root package,
  which has no `typecheck` script by contract (`B-01-01` guard pins the eight workspace manifests).
  `B-01-05`'s unmet `vitest` peer notice did not appear in this install and affected no command.
- `N-R-07`: the two 10,000-case Phase 02 property suites finished well inside the 5 s default with
  the runner isolated (`B-02-22` did not reproduce); the Phase 04 runner's slowest file is the
  F01 guard-bite cold-install arm, which stayed green at its unchanged 120 s timeout.
- `N-R-08`: `pnpm test:e2e` is the honest Phase 9 placeholder (no tests run, no results claimed);
  Phase 4 has no UI, so no 375 px / offline manual check applies, and the PWA precache is unchanged
  at 7 entries / 347.71 KiB.
- `N-R-09`: the working repository still carries `?? .openidea/` and a modified
  `.commandcode/taste/taste.md`. Neither is Phase 04 work, neither appears in any Phase 04 commit,
  the clone has neither, and QA did not touch them. The only file QA wrote for this regression is
  this report.
- `N-R-10`: the probe's static fingerprints (recorded here so a future run can diff them):
  `plan=3a9410b9d1684b7d`, `warnings=914f3cd33b98eb13`, `rebased=649f7d74a90cb89e`,
  `diff=a05d39af153842ea` (SHA-256 prefixes of `JSON.stringify`) — identical under
  `NODE_ENV` unset/`development`/`test`/`production` and under six `TZ` values. `inputHash` of the
  owner plan is `fnv1a32:3fa935e1`.

## Verdict

**PASS** — clean clone at `e0862d4bfb42b5a3acda3735f6d096601bd38c46` (`phase-04-planner`,
`phase-04: README Phase 4 refresh [F07]`): `pnpm install --frozen-lockfile` (exit 0),
`pnpm lint` (0), `pnpm typecheck` (**8** `Done`), `pnpm test` under `NODE_ENV`
unset / `development` / `test` / `production` (**64 files / 1951 tests** each), `pnpm format:check`
(0), `pnpm build` (pinned baseline: 0.57 kB HTML / 7.22 kB CSS / 348.14 kB JS gzip 108.18 kB /
precache 7 entries 347.71 KiB), `pnpm test:e2e` (Phase 9 notice) and `wrangler deploy --dry-run`
(exit 0, no deploy) all pass. Phase 01 suites **514/514** sequential (f01 78, f02 38, f03 76,
f04 121, f05 89, f06 56, f07 56, zero `not ok`); Phase 02 `node --test` guards **265/265**
(69 suites, zero `not ok`); Phase 02 Vitest **47 files / 2371 tests** isolated; Phase 03
`node --test` guards **71 suites / 207 tests** (zero `not ok`); Phase 03 Vitest **44 files / 742
tests** isolated; the isolated Phase 04 runner **48 files / 1100 tests** in **3 of 3** runs;
`packages/planner` **9 files / 466 tests** — **every expected number matched** and the two
load-sensitive F01 arms did not reproduce. Every Phase 4 acceptance criterion (Build Plan v2
Phase 3 + §4.1/§4.2/§4.3 + Appendix A/B/C, DR-49…DR-63) passes with delivered-suite evidence plus
**43 independent spec-derived probe assertions** repeated three times and stable across
`NODE_ENV` × `TZ`. **0 defects** (0 blocker / 0 major / 0 minor). All nine outstanding fresh-clone
items (`B-04-01`, `B-04-02`, `B-04-03`, `B-04-04`, `B-04-07`, `B-04-10`, `B-04-17`, `B-04-18`,
`B-04-21`) are **CLOSED**; `B-03-01` was already closed at the F07 gate. The remaining backlog
items (`B-04-05`, `B-04-06`, `B-04-08`, `B-04-09`, `B-04-11`…`B-04-20`, `B-02-08` Phase 8 half,
`B-03-03`, `B-03-05`, `B-03-06`) stay open as recorded, non-blocking. Phase 4 is ready for the PM
phase report and gate and **stops for owner review** — no owner approval implied, nothing merged,
no milestone tag (`m1-ready` is only eligible after Phase 11).
