# Phase 09 Regression Report — onboarding, dashboard UI, 7E review displays

## Scope

One QA Phase 01–09 regression for branch `phase-09-ui` at HEAD `99fb5af` (`B-09-14` / DR-111 B):
one fresh clone outside the repository, root install/lint/typecheck/test matrix/format/build/e2e and
Worker dry-run, every `tests/f0*` and `tests/phase-0*` `node --test` guard family, every isolated
Phase 02–09 Vitest runner (Phase 09 = **190** Vitest tests), and the Phase 9 acceptance map
(`AC-F01-1…12`, `AC-F02-1…13`, `AC-F03-1…11`, `AC-F04-1…12`).

The fresh-clone pass initially returned **FAIL** on one deterministic stale Phase 06 pin (`D-09-R-01`).
DR-118 then authorized a QA-only, exact/stricter update of **one** test file —
`tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx` — and its closure rerun is green:
the isolated Phase 06 runner is **27 files / 142 tests** and the verdict below is **PASS** with
`D-09-R-01` **CLOSED**. QA wrote only that one test file (DR-118) and this report; no production,
config, dependency, other `tests/**` file, PM document, git, deploy, secret, `.openidea` or taste
change was made.

## Environment

- Branch **`phase-09-ui`**, HEAD **`99fb5af`** (`99fb5af19b408dc3f05547ad2a0fb811bae60e4d`,
  `phase-09: plan, activity detail, strength log, trends and 7E review displays [F04]`)
- Phase 09 commits all present: `b45c93f` F01, `dc6cd4e` F02, `c4aa16e` F03, `99fb5af` F04
- Fresh clone: **yes** — `$COMMANDCODE_SCRATCHPAD/clone-p09`, outside the repository;
  `git status --porcelain` **0 lines before** the first command and **0 lines after** all runs
- Commit range `d3e02e3..99fb5af`: **205 files, +37 188 / −772**; `apps/web` 105, `tests/**` 73,
  `docs/reports/**` 24, `memory-bank` 2, `pnpm-lock.yaml` 1. No `packages/**`, `apps/api/**`, `db/**`,
  `templates/**`, `scripts/**`, root `package.json`, `vitest.config.ts`, `tests/f02/**` or
  `tests/f07/**` change
- Node `v22.19.0`, pnpm `10.18.0`, Darwin arm64
- DR-118 closure rerun: same branch HEAD `99fb5af` working tree (no commit); QA edited only
  `tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx` and this report
- No deploy, secret or git write; all logs in the session scratchpad

## 1. Commands Run (fresh clone)

| Command | Result | Evidence |
|---|---|---|
| `git clone --no-hardlinks <repo> clone-p09` | PASS | HEAD `99fb5af`, branch `phase-09-ui`, status clean |
| `pnpm install --frozen-lockfile` | PASS (0) | lockfile up to date; 602 packages; `Done in 4.4s` |
| `pnpm lint` | PASS (0) | `eslint .` no findings |
| `pnpm typecheck` | PASS (0) | **8** `Done` |
| `env -u NODE_ENV pnpm test` | PASS (0) | **168 files / 2964 tests** |
| `NODE_ENV=development pnpm test` | PASS (0) | **168 / 2964** |
| `NODE_ENV=test pnpm test` | PASS (0) | **168 / 2964** |
| `NODE_ENV=production pnpm test` | PASS with note | first run `167 passed / 1 failed` files, `2963 / 2964` tests — known `SettingsPage` flake (`B-09-13`); isolated `SettingsPage.test.tsx` **3 × 26/26**, rerun **168 / 2964** |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (0) | 385 modules; precache **8 entries / 1283.41 KiB** |
| `pnpm test:e2e` | PASS (0) | Phase 1 placeholder; no tests run |
| `pnpm --filter @coach/api exec wrangler deploy --dry-run` | PASS (0) | wrangler 4.173.1; total upload 63.35 KiB / gzip 16.08 KiB; binding `env.DB (coach-app-db) D1 Database`; `--dry-run: exiting now.` |
| `node --test --test-concurrency=1 <dir>/*.test.mjs` | PASS | all families, **zero `not ok`** (§2) |
| Isolated Vitest phase runners (initial fresh clone) | **1 FAIL** | phase-02/03/04/05/07/08/09 green; **phase-06 red** (`D-09-R-01`: 26/27 files, 141/142 tests) |
| `pnpm exec prettier --write/--check tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx` | PASS (0) | `All matched files use Prettier code style!` (DR-118 closure) |
| `pnpm exec eslint tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx` | PASS (0) | no findings (DR-118 closure) |
| `pnpm vitest run --config tests/phase-06/vitest.config.ts` | **PASS (0)** | after DR-118 re-pin: **27 files / 142 tests** passed (closure rerun) |
| `pnpm exec vitest run --config tests/phase-06/vitest.config.ts f04-manual-entry-matching/f04-plan-page.acceptance.test.tsx` | PASS (0) | **1 file / 4 tests** |
| `pnpm exec vitest run --config tests/phase-09/vitest.config.ts f04-plan-activity-trends-7e/f04-plan.acceptance.test.tsx` | PASS (0) | **1 file / 6 tests** |
| `node --test --test-concurrency=1 tests/phase-06/f03-import-ui/*.test.mjs` | PASS (0) | **12 / 12** tests, zero `not ok` |

## 2. Per-Suite Totals

### Node guards — **1403 / 1403 assertions, zero `not ok`**

| Suite | Totals | Exit |
|---|---|---|
| `tests/f01` | 79 / 79 | 0 |
| `tests/f02` | 38 / 38 | 0 |
| `tests/f03` | 83 / 83 | 0 |
| `tests/f04` | 129 / 129 | 0 |
| `tests/f05` | 92 / 92 | 0 |
| `tests/f06` | 56 / 56 | 0 |
| `tests/f07` | 56 / 56 | 0 |
| **f01–f07 subtotal** | **533 / 533** | 0 |
| `tests/phase-02` | 271 / 271 | 0 |
| `tests/phase-03` | 207 / 207 | 0 |
| `tests/phase-05` | 148 / 148 | 0 |
| `tests/phase-06` | 57 / 57 | 0 |
| `tests/phase-07` | 62 / 62 | 0 |
| `tests/phase-08` | 60 / 60 | 0 |
| **phase-02–08 subtotal** | **805 / 805** | 0 |
| `tests/phase-09` | **65 / 65** (7 files) | 0 |

### Isolated Vitest runners

| Runner | Files | Tests | Result |
|---|---|---|---|
| phase-02 | 47 | 2372 | **PASS** (f10 property did not time out in this run) |
| phase-03 | 44 | 742 | PASS |
| phase-04 | 48 | 1100 | PASS |
| phase-05 | 29 | 553 | PASS |
| phase-06 | 27 | 142 | **PASS after `D-09-R-01` closure (DR-118)** — initial fresh-clone pass 26 passed / 1 failed files, 141 passed / 1 failed tests; closure rerun **27 passed files / 142 passed tests**, exit 0 |
| phase-07 | 31 | 184 | PASS |
| phase-08 | 35 | 164 | PASS |
| phase-09 | 29 | **190** | PASS |

### Phase 09 node + Vitest claim

- Phase 09 `node --test`: **65 / 65**, zero `not ok` (F01 19, F02 11, F03 17, F04 18)
- Phase 09 Vitest: **29 files / 190 / 190** (F01 50, F02 49, F03 47, F04 44)
- Root matrix: **168 files / 2964 tests** green under `NODE_ENV` unset / `development` / `test`
  and production rerun; production first run hit the pre-existing SettingsPage flake only
- DR-118 closure: isolated Phase 06 runner **27 files / 142 tests** green after the one-file
  exact/stricter re-pin (target file **1 file / 2 tests**; file's test count unchanged)

## 3. Phase 9 Acceptance Verification

| Area / AC | Result | Evidence |
|---|---|---|
| **Foundation** `AC-F01-1…12` | **PASS** | F01 Vitest 50/50, F01 node pins 19/19, root source/dependency pins green |
| **Onboarding + Fitness** `AC-F02-1…13` | **PASS** | F02 Vitest 49/49, F02 node pins 11/11; 6-step wizard, resume, ≤ 60 interactions, feasibility/plan/template oracles, demo profile, loading/error/empty |
| **Home + Advice + engine integration** `AC-F03-1…11` | **PASS** | F03 Vitest 47/47, F03 node pins 17/17; context/engine run/dedup, Accept/Reject/Undo byte-equal restore, Home/Advice cards + diff, loading/error/empty |
| **Plan + Activity + Strength + Trends + 7E** `AC-F04-1…12` | **PASS** | F04 Vitest 44/44, F04 node pins 18/18; plan weeks/statuses, session detail, activity summary/laps/reviews, strength templates + reuse, 5 Trends charts, 6-week challenges, readiness history, weekly review |
| **Phase 06 `/plan` page contract** `REQ-F03-8` / `AC-F03-11` (DR-118 closure) | **PASS** | `tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx` exact/stricter re-pin: idle `2 <p>` + `Import an activity` `<h2>` + removed placeholders absent + ready `PlanView` weeks/session dates/titles/targets/derived status words + honest empty state + error `p[role="alert"]`/`Retry`; phase-06 runner **27 files / 142 tests** green |
| **375 px / 44 px / a11y / keyboard / dark-light / offline** | **PASS** | F01–F04 UX/a11y/offline acceptance suites and source pins green (min-h-11, flex-wrap, one h1/main, text meaning, no console/network beyond `/api/health`) |
| **No AI / Coach tab / AI call / gateway URL** | **PASS** | `FLAGS.ai_coach = false`; no Coach route/nav; only fetch site is `apps/web/src/api/health.ts` (`/api/health`); source-scan acceptance green |
| **No external dependency beyond workspace links** | **PASS** | `apps/web` adds exactly `@coach/coach-engine`, `@coach/fitness`, `@coach/planner` as `workspace:*`; lockfile diff is apps/web importer only; dependency guards `tests/f01` 79/79 |
| **2-year render ≤ 1000 ms** | **PASS (test environment)** | Full phase-09 run: median **165.0 ms**, 1316 DOM nodes, runs 541.9/165/134 ms; isolated: **85.3 ms**, 1316 nodes; budget 1000 ms. jsdom only; real device remains `B-09-02` |
| **Fresh clone at HEAD** | **PASS** | clean clone at `99fb5af`; status 0 lines before and after |

## 4. Fresh-Clone Closure List (`B-09-*`)

| Item | Observed at fresh clone | Status |
|---|---|---|
| `B-09-01` TanStack Query absent | `useResource` shipped; no external dependency added | **OPEN** — non-blocking owner decision (`OA-12`) |
| `B-09-02` 2-year perf jsdom only | measured 165 ms full / 85.3 ms isolated, 1316 nodes; no real-device claim | **OPEN** — non-blocking, Phase 11 hardening |
| `B-09-03` onboarding reload/browser layout | jsdom only; no Playwright | **OPEN** — bound to `B-09-05` |
| `B-09-04` dark/light no manual toggle | follows `prefers-color-scheme`; no stored preference/toggle | **OPEN** — non-blocking owner decision (`OA-12`) |
| `B-09-05` Playwright milestone | no browser harness; `test:e2e` placeholder | **OPEN** — non-blocking owner decision |
| `B-09-06` F01 commit | `b45c93f` present in clone HEAD ancestry; baseline gates green | **LANDED; backlog row still reads "open — authorized"** — PM status-record drift |
| `B-09-07` documentation defect | closed at F01 gate (DR-114); no action | **CLOSED** |
| `B-09-08` F02 commit | `dc6cd4e` present in clone HEAD ancestry; gates green | **LANDED; backlog row still reads "open — authorized"** — PM status-record drift |
| `B-09-09` `@coach/planner` exports gap | still relative bridge + `@ts-expect-error`; no test fails | **OPEN** — non-blocking, later planner manifest card |
| `B-09-10` F03 commit | `c4aa16e` present in clone HEAD ancestry; gates green | **LANDED; backlog row still reads "open — authorized"** — PM status-record drift |
| `B-09-11` metric-only distances | F04 makes no `UserSettings.units` claim; no test fails | **OPEN** — non-blocking, later units card |
| `B-09-12` F04 commit | `99fb5af` is clone HEAD; all feature gates green | **LANDED; backlog row still reads "open — authorized"** — PM status-record drift |
| `B-09-13` `SettingsPage` timing flake | reproduced once in production root run; isolated 3/3 26/26; rerun 168/2964 green | **OPEN** — non-blocking QA stability card; note extended to the invalid-timezone test |
| `B-09-14` Phase 09 phase-end pass | QA regression executed in one fresh clone; `D-09-R-01` closed by the DR-118 one-file exact/stricter re-pin; phase-06 runner **27 files / 142 tests** green | **QA HALF DISCHARGED — PASS (`D-09-R-01` CLOSED)**; PM phase report/gate and `OA-12` remain |

## 5. Defects

| Id | Severity | Spec ref | Repro | Expected vs actual | Status |
|---|---|---|---|---|---|
| **`D-09-R-01`** | **Major (test/acceptance regression; no production defect proven)** | DR-111 B full Phase 01–09 regression; Phase 06 `AC-F03-11`; Phase 09 F04 PlanPage replacement | `pnpm exec vitest run --config tests/phase-06/vitest.config.ts f03-import-ui/f03-plan-page.acceptance.test.tsx` (reproduces isolated, 2 runs) | Expected the Phase 06 `/plan` acceptance test to be re-pinned for the Phase 09 F04 real `PlanPage`: it expects **3 `<p>`** paragraphs (old "later phase" placeholder + panel hint + `MatchSummary` empty state) and 1 manual-entry button. Actual: **2 `<p>`** `expected [ <p role="status">, … ] to have a length of 3 but got 2`. `tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx` is unchanged since Phase 06 (`91ad39b`) and was not in F04's 15 re-pinned files; the real `PlanPage` now initially renders `LoadingLine` + `ImportPanel`, so the old placeholder shape is stale. Phase-06 runner total: **26/27 files, 141/142 tests** (exit 1). No production file is implicated: the other `/plan` contracts and all F04 Plan acceptance tests (44/44) pass. | **CLOSED (DR-118)** — QA-only exact/stricter re-pin of the one Phase 06 `/plan` acceptance file; phase-06 runner closure rerun **27/27 files, 142/142 tests**, exit 0; no production defect |

**Production defects: 0 confirmed.** The initial regression gate was **RED** on `D-09-R-01`
because the required Phase 06 isolated runner did not pass; after the DR-118 one-file re-pin the
gate is **GREEN** and `D-09-R-01` is **CLOSED**.

### `D-09-R-01` closure (DR-118) — before → after per assertion

File: `tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx` (only test file changed; it
still has **2 `it` tests**, so the Phase 06 total remains **27 files / 142 tests**). No regex was
broadened, no `>=`/absence-only substitute, no `skip`/`todo`/`only`, and no timeout or tolerance
changed. The only deletions are the three stale placeholder assertions named in DR-118's terms
(the `toHaveLength(3)` count, the `later phase` regex, the `no planned sessions to match yet`
regex).

| Assertion in the file | Before (Phase 06 pin) | After (DR-118 exact/stricter) |
|---|---|---|
| Shell test: `h1` texts, zero `<a>`, `fileInput` defined | `['Plan']`, 0 links, file input present | **unchanged** |
| Idle bare mount: one `h1`, zero `<a>`, zero `<main>` | pinned | **unchanged** |
| Idle `<p>` count | `toHaveLength(3)` | `toHaveLength(2)` |
| `paragraphs[0]` | `toMatch(/later phase/)` | `role="status"` + exact `UI_TRANSLATION_EN.states.loading` (`Loading…`) |
| `paragraphs[1]` | `toMatch(/FIT, GPX or TCX/)` | **unchanged** |
| `paragraphs[2]` | `toMatch(/no planned sessions to match yet/i)` | **removed**; replaced by positive absence assertions that the page text matches neither `/later phase/i` nor `/no planned sessions to match yet/i` |
| Idle `<h2>`s | not pinned | exact `['Import an activity', 'Add a run manually']` (positive `Import an activity` `<h2>`) |
| Idle buttons | exactly 1, text `Enter a run manually` | **unchanged** |
| Idle `fileInput` + `label[for="import-file"]` | present + `Activity file` | **unchanged** |
| Ready state with a real two-week stored plan (injected `services` + fake `ActivityStore`) | none | **new**: `h1 ['Plan']`, zero `<main>`, `h2 ['Weeks', 'Import an activity', 'Add a run manually']`, `h3 ['Week 1', 'Week 2']`, week summaries `Phase: Base · Planned: 20 km · Normal week` / `Phase: Base · Planned: 8 km · Normal week`, status spans `['✕ Missed', '✓ Done', '○ Planned']`, per-row date/title/distance/status (`2026-12-01`, `10 km`, `✓ Done`; `2026-11-24`, `10 km`, `✕ Missed`; `2026-12-20`, `8 km`, `○ Planned`), session detail `Date: 2026-12-01`, `Distance: 10 km`, `Target paces`, `easy: 7:00 /km`, `tempo: 6:00 /km`; no `saveActivity` call |
| No-plan empty state (injected empty store) | none | **new**: `UI_TRANSLATION_EN.plan.empty` paragraph, no `p[role="status"]`/`p[role="alert"]`, exact `h2` pair, one `/onboarding` link reading `Open onboarding`, `fileInput` + `Activity file` label |
| Error state (injected store read failure) | none | **new**: exactly one `p[role="alert"]` with exact `UI_TRANSLATION_EN.states.error`, no `p[role="status"]`, buttons exact `['Retry', 'Enter a run manually']`, `fileInput` present, clicking `Retry` recovers to the empty state |

Measured closure totals (DR-118): `pnpm vitest run --config tests/phase-06/vitest.config.ts`
→ **27 / 27 files, 142 / 142 tests, exit 0** (was **26 / 27 files, 141 / 142 tests**). F04 plan
tests: phase-06 `f04-manual-entry-matching/f04-plan-page.acceptance.test.tsx` **4/4**, phase-09
`f04-plan-activity-trends-7e/f04-plan.acceptance.test.tsx` **6/6**. Focused F03 pins
(`node --test --test-concurrency=1 tests/phase-06/f03-import-ui/*.test.mjs`) **12/12**. The one
changed file passes `prettier --write`/`--check` (`All matched files use Prettier code style!`) and
`eslint` with no findings.

## 6. Notes

- **Known flakes re-checked:** phase-02 `f10-merge-property` was **green** in this clone run
  (47/47 files, 2372/2372 tests). `SettingsPage.test.tsx` failed once in the first
  `NODE_ENV=production` root run (`rejects an invalid timezone with a clear message and writes
  nothing` — element text not yet present); isolated under production it passed **3 × 26/26**, and
  the production rerun was **168/2964**. This is the same pre-existing timing class as `B-09-13`;
  no test or production file was changed or tuned.
- **Pin re-pin scope audit:** 29 existing `tests/**` files are modified across `d3e02e3..99fb5af`
  (all under `tests/f01`, `f03`, `f04`, `f05`, `f06`, `phase-02`, `phase-05`, `phase-06`,
  `phase-07`), plus new `tests/phase-09/**` and `tests/phase-09/vitest.config.ts`. No `tests/f02/**`,
  `tests/f07/**`, `packages/**` guard or privacy/no-network/no-AI assertion was touched. Removed
  assertion lines are the pre-authorized exact/stricter re-pins (4-link nav → 7-link nav, two
  DR-74 workspace links → five, placeholder removal, inventories). The missed Phase 06 acceptance
  update was `D-09-R-01`, now closed by the DR-118 QA-only exact/stricter update of
  `tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx` — the only test file changed
  after the fresh-clone pass.
- **DR-118 post-clone change:** one test file only
  (`tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx`, still 2 tests) plus this
  report; no production, config, dependency or other `tests/**` file was touched.
- **Backlog status drift:** `B-09-06`, `B-09-08`, `B-09-10` and `B-09-12` commits are present in
  the clone ancestry, but their backlog rows still read `open — authorized, orchestrator commit`.
  Documentation-only; PM may update at the phase gate.
- **Out of scope:** mutation testing, timezone matrix, real-browser Playwright, deploy, secrets.

## 7. Verdict

**PASS** — full Phase 01–09 regression is green after the DR-118 QA-only exact/stricter re-pin of
`tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx`; `D-09-R-01` is **CLOSED**.
The initial fresh-clone pass was red on that one stale Phase 06 pin only; everything else remains
green:

- fresh clone clean at `99fb5af`; install / lint / typecheck (8 `Done`) / format / build (8 entries,
  1283.41 KiB) / e2e / wrangler dry-run exit 0; root **168 files / 2964 tests** green (production
  rerun; one known flake isolated 3 × 26/26)
- **1403 / 1403 `node --test` assertions, zero `not ok`**; Phase 09 node **65/65**
- Phase 09 Vitest **29 files / 190 / 190**; phase-02/03/04/05/07/08 runners green;
  phase-06 closure rerun **27 files / 142 tests** green (target file 1 file / 2 tests; test count
  unchanged)
- F04 plan tests green: phase-06 `f04-plan-page` **4/4**, phase-09 `f04-plan` **6/6**; focused F03
  pins **12/12**; the one changed test file passes Prettier and ESLint with no findings
- Phase 9 ACs **all PASS** (`AC-F01-1…12`, `AC-F02-1…13`, `AC-F03-1…11`, `AC-F04-1…12`), perf
  **165.0 ms** full / **85.3 ms** isolated, 1316 DOM nodes, ≤ 1000 ms
- **0 confirmed production defects**; **`D-09-R-01` CLOSED (DR-118)**; known notes `B-09-13` and
  bumped `B-09-06/08/10/12` record status remain non-blocking documentation items
- `B-09-14`: **QA half discharged — PASS (`D-09-R-01` CLOSED)**; PM phase report/gate and `OA-12`
  remain
