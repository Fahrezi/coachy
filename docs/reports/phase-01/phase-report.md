# Phase 01 Report — Scaffold + minimal app shell

## Summary

Phase 01 delivered the whole repository skeleton so every later phase has a place to live, at
commit `dcc44045f2109d619d5d3d17d9bb422a748521b4` on branch `phase-01-scaffold`
(`phase-01: test:e2e placeholder and README setup commands [F07]`):

- pnpm workspace with root tooling (eslint flat config, prettier, root vitest projects,
  `tsconfig.base.json`, `.gitignore`) and the 11 contracted root scripts; six placeholder
  packages `packages/{shared,fitness,planner,coach-engine,agent,storage}` plus
  `db/migrations/README.md` stating the three-table rule and "no SQL migrations".
- `apps/api` (`@coach/api`): Cloudflare Worker on Hono with exactly one route,
  `GET /api/health` → `200`, `content-type: application/json; charset=UTF-8`, body byte-exact
  `{"status":"ok","service":"coach-api"}`; no logging, no CORS, no auth; `wrangler.toml` with a
  single placeholder D1 binding (`env.DB (coach-app-db)`); `wrangler deploy --dry-run` green.
- `apps/web` (`@coach/web`): Vite + React 19 + Tailwind v4 + react-router 7 shell — routes `/`,
  `/plan`, `/reviews`, `/settings`, `*` inside `AppShell` (header, 4-item
  `<nav aria-label="Primary">`, `<main>`), 375 px fluid layout, no external origins; a
  zod-validated health client (`/api/health`, 5000 ms `AbortController` timeout, four reason
  codes, never throws, never logs) behind a Vite `/api` → `http://127.0.0.1:8787` dev proxy,
  with Home rendering `Checking API…` / `API: ok` / `API: unreachable (<reason>)`; a PWA
  (manifest, 192/512 icons, generated service worker, `navigateFallback '/index.html'` with
  `/^\/api\//` denylist, `/api/` `NetworkOnly`, no SW in dev); and the DR-01 development-only
  "Load demo profile" stub (`localStorage['coach.dev.demoProfileStub'] = '1'`, fully eliminated
  from `dist/**`).
- `scripts/test-e2e-placeholder.mjs` + root `README.md` (setup, checks, the sanctioned
  dry-run, owner-only deploy boundary, 11-key root script inventory, what does not exist yet).

All seven features were built, verified by QA, and gated ACCEPT; the full phase regression at
the F07 commit passed 506/506 QA tests from a fresh `git clone`. No paid or third-party hosted
service, no secret, no deploy command, no AI code, and no `.env` file was introduced.

Phase 01 is now **complete pending owner approval** (`awaiting_owner`). No
`OWNER_APPROVED.md` exists; the branch is not merged and not tagged.

## Features Accepted

| Feature | Gate | Evidence |
|---|---|---|
| F01 — workspace + root tooling + placeholder packages | ACCEPT (rework loop 0) `features/F01-workspace-root-tooling-gate.md` | QA PASS WITH NOTES, 0 blocker, 0 major, 2 minor (`B-01-01`, `B-01-02` — `B-01-02` closed at F02 gate); `tests/f01` 71/71; `pnpm lint`/`typecheck`/`test` (6 files, 6 tests)/`format:check` exit 0 from a clean copy |
| F02 — API worker: Hono + `GET /api/health` + D1 binding config | ACCEPT (rework loop 0) `features/F02-api-worker-health-gate.md` | QA PASS WITH NOTES, 0 blocker, 0 major, 1 minor `D-01-F02-1` accepted as-is (RFC 9110 GET⇒HEAD, no extra route, no data leak → `B-01-04` closed); `tests/f02` 38/38; dry-run lists `env.DB (coach-app-db) D1 Database`; fresh `git clone` at `8fd2dcf` (closed `B-01-02`) |
| F03 — web app shell (Vite + React + Tailwind + router + nav) | ACCEPT (rework loop 0) `features/F03-web-app-shell-gate.md` | QA PASS WITH NOTES, 0 blocker, 0 major, 2 minor (`D-01-F03-1` → `B-01-06`, `D-01-F03-2` → `B-01-07`, both later closed); 10/10 AC; first real `pnpm build` evidence; DR-09 dependency record verified |
| F04 — web calls `/api/health` (zod client, dev proxy, Home states) | ACCEPT (rework loop 0) `features/F04-web-health-integration-gate.md` | QA PASS WITH NOTES, 0 blocker, 0 major, 1 minor `D-01-F04-1` accepted as a test-scope scoping adaptation (→ DR-10); 12/12 AC; `tests/f04` 119/119; **`B-01-06` and `B-01-07` closed** — all four QA suites green for the first time; QA ran negative mutations M1–M8, every one caught |
| F05 — PWA: manifest, icons, service worker, offline shell | ACCEPT (rework loop 0) `features/F05-web-pwa-gate.md` | QA PASS WITH NOTES, 0 blocker, 0 major, 0 minor, 7 notes triaged; 11/11 AC (`AC-F05-11` structural PASS + owner action `OA-03`); `tests/f05` 89/89; fail-first run (34/29/26) plus mutations M1–M6 all caught; DR-11 (dependency record + QA adaptation confirmation) |
| F06 — dev-only "Load demo profile" stub (DR-01) | **ACCEPT at rework loop 1** `features/F06-web-demo-profile-stub-gate.md` | Round 0 **FAIL** on 1 major `D-01-F06-1` (root `pnpm test` red under `NODE_ENV` unset/`development` because the F03 `pages.test.tsx` buttons guard was DEV-implicit — a PM card omission); **closed in rework 1** with no product/config change (`pages.test.tsx` made DEV-aware, 5 → 10 cases, guard kept DEV-aware not dropped); round 1 QA **PASS**, 0 open defects; QA added `tests/f06/node-env-invariance.test.mjs` |
| F07 — `test:e2e` placeholder + README setup commands | ACCEPT (rework loop 0) `features/F07-readme-e2e-placeholder-gate.md` | QA PASS WITH NOTES, 0 blocker, 0 major, 0 minor; 8/8 AC; `tests/f07` 56/56; root `package.json` needed no edit; DR-13 (A: QA adaptation confirmed, B: `.env` doc ruling, C: real e2e arrives in Phase 9) |

Rework loops used: 1 (F06) of the 3 allowed. No escalation, no third-failure block, no
acceptance criterion, threshold, tolerance, guardrail or test was weakened anywhere.

## Commands / Regression

Full phase regression by QA at committed HEAD `dcc4404`
(`docs/reports/phase-01/phase-regression-report.md`), from a fresh
`git clone --no-hardlinks`, clone `git status --porcelain` empty before and after:

| Command | Result | Output excerpt |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (0) | `Packages: +588` … `Done in 4s using pnpm v10.18.0` (non-fatal `Ignored build scripts: esbuild, workerd` → `B-01-03`) |
| `pnpm lint` | PASS (0) | `> eslint .` (no findings) |
| `pnpm typecheck` | PASS (0) | `Scope: 8 of 9 workspace projects`; **8** `Done` lines (`B-01-01` standing check) |
| `pnpm test` (`NODE_ENV` unset) | PASS (0) | `Test Files 21 passed (21)` / `Tests 202 passed (202)` |
| `NODE_ENV=development pnpm test` | PASS (0) | `Test Files 21 passed (21)` / `Tests 202 passed (202)` |
| `NODE_ENV=test pnpm test` | PASS (0) | `Test Files 21 passed (21)` / `Tests 202 passed (202)` |
| `NODE_ENV=production pnpm test` | PASS (0) | `Test Files 21 passed (21)` / `Tests 202 passed (202)` |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (0) | `144 modules transformed`; `dist/registerSW.js 0.13 kB`, `dist/manifest.webmanifest 0.43 kB`, `dist/index.html 0.57 kB`, `dist/assets/index-*.css 7.22 kB`, `dist/assets/index-*.js 348.14 kB │ gzip 108.18 kB`; `PWA v2.0.0`, `precache 7 entries (347.71 KiB)`, `files generated: dist/sw.js, dist/workbox-abeb32eb.js` |
| `pnpm test:e2e` | PASS (0) | one stdout line: `test:e2e placeholder: the end-to-end suite is not implemented in Phase 1. Real browser e2e coverage (Playwright) arrives in Phase 9 (onboarding and dashboard UI). No tests were run and no results are reported.` |
| `pnpm --filter @coach/api exec wrangler deploy --dry-run` | PASS (0) | `⛅️ wrangler 4.173.1` / `Total Upload: 63.35 KiB / gzip: 16.08 KiB` / `env.DB (coach-app-db)      D1 Database` / `--dry-run: exiting now.` |
| `node --test --test-concurrency=1 tests/f01/*.test.mjs` | PASS (0) | `# tests 71 / # pass 71 / # fail 0 / # skipped 0` |
| `node --test --test-concurrency=1 tests/f02/*.test.mjs` | PASS (0) | `# tests 38 / # pass 38 / # fail 0 / # skipped 0` |
| `node --test --test-concurrency=1 tests/f03/*.test.mjs` | PASS (0) | `# tests 76 / # pass 76 / # fail 0 / # skipped 0` |
| `node --test --test-concurrency=1 tests/f04/*.test.mjs` | PASS (0) | `# tests 120 / # pass 120 / # fail 0 / # skipped 0` |
| `node --test --test-concurrency=1 tests/f05/*.test.mjs` | PASS (0) | `# tests 89 / # pass 89 / # fail 0 / # skipped 0` |
| `node --test --test-concurrency=1 tests/f06/*.test.mjs` | PASS (0) | `# tests 56 / # pass 56 / # fail 0 / # skipped 0` |
| `node --test --test-concurrency=1 tests/f07/*.test.mjs` | PASS (0) | `# tests 56 / # pass 56 / # fail 0 / # skipped 0` |
| `grep -rn -E 'Load demo profile\|coach\.dev\.demoProfileStub\|LoadDemoProfileStub\|Demo profile stub loaded' apps/web/dist` | PASS (grep exit 1 = no match) | dev-only stub fully eliminated from all 9 `dist` files (`AC-F06-5`) |

QA acceptance suites, fresh clone: **f01 71/71, f02 38/38, f03 76/76, f04 120/120, f05 89/89,
f06 56/56, f07 56/56 = 506/506**, zero failed, zero skipped, zero cancelled.

Phase 0 acceptance map (`COACH_APP_BUILD_PLAN_V2.md` Phase 0 + DR-01), all in the regression
report: install from a clean clone PASS · `test` PASS · `lint` PASS · `typecheck` PASS ·
`wrangler deploy --dry-run` PASS · `GET /api/health` contract PASS · shell routes render PASS ·
PWA artifacts + precache PASS · dev stub present in dev and absent from production build PASS ·
`test:e2e` placeholder PASS · README commands all execute PASS · no paid/third-party service
PASS. The two manual halves are owner actions (`OA-01` browser health, `OA-02` 375 px manual,
`OA-03` offline app shell), per DR-07 (Phase 1 has no browser harness).

## Known Issues / Backlog

No open defect from any feature or from the phase regression (0 blocker, 0 major, 0 minor).
QA regression notes `N-R-01`…`N-R-05` are non-blocking; `N-R-01` (stale `dist/index.html`
0.40 kB figure in PM docs) was corrected in `status.md`/`memory-bank/**` and recorded as
`B-01-18`. Open backlog summary (all minor / observation, none blocks the phase):

| Id | Item | Disposition |
|---|---|---|
| `B-01-01` | `pnpm typecheck` silently skips a package with no `typecheck` script (pnpm 10 has no inverse of `--if-present`) | open — needs a PM script-contract decision in a later card (candidate: Phase 2 tooling); standing gate check (8 `Done` lines) satisfied at every gate |
| `B-01-03` | `pnpm install` prints `Ignored build scripts: esbuild, workerd` | open — observation only |
| `B-01-05` | pnpm unmet peer `vitest@"^4.1.0 \|\| ^5.0.0": found 3.2.7` from `@cloudflare/workers-utils` | open — observation only, no Phase 1 action (DR-08) |
| `B-01-09` | health client does not check `content-type` | open — decide when an API route returns another content type |
| `B-01-10` | `apps/web` bundle 348.14 kB JS / 7.22 kB CSS and the bulk of the 347.71 KiB precache | open — later size review (e.g. narrower zod import or `zod/mini`, which needs a PM record + card) |
| `B-01-13` | icon generator is a throwaway script outside the repo, so the PNGs are not regenerable | open — candidate later card with `apps/web/scripts/**` |
| `B-01-15` | Vitest resolves `import.meta.env.DEV` from the ambient shell `NODE_ENV` | open — observation + standing gate check (four-environment matrix); F06 fix landed in rework 1 and `tests/f06/node-env-invariance.test.mjs` guards it |
| `B-01-18` | QA `N-R-01`: PM docs quoted `dist/index.html` 0.40 kB (F03) while the current build emits 0.57 kB | **closed** — corrected in `status.md`, `memory-bank/activeContext.md`, `memory-bank/progress.md` |

Closed during the phase: `B-01-02`, `B-01-04`, `B-01-06`, `B-01-07`, `B-01-08`, `B-01-11`,
`B-01-12`, `B-01-14`, `B-01-16`, **`B-01-17`** (closed at this phase gate — see below).

Standing duties carried into Phase 2 planning: a later card must decide `B-01-01`; README
drift is a later-card duty (README documents the Phase 1 state only); the Phase 9 card that
installs Playwright updates the `test:e2e` placeholder notice and README (DR-13 C).

## Owner Review Checklist

- [ ] branch reviewed — `phase-01-scaffold` at `dcc4404` (nothing merged to `integration` or
      `main`, no tag created; the F07 commit is the commit the phase regression ran against)
- [ ] reports reviewed — `docs/reports/phase-01/plan.md`, `state.md`,
      `phase-regression-report.md`, `features/F01…F07` cards/dev reports/test reports/gates
      (incl. the F06 round-0 SEND BACK and rework-1 instruction), `phase-report.md`,
      `phase-gate.md`, `docs/reports/backlog.md`, `decisions.md` DR-06…DR-13
- [ ] owner manual checks recorded in `docs/reports/owner-feedback.md`:
      `OA-01` health result visible in the browser · `OA-02` 375 px usability ·
      `OA-03` offline app shell (`AC-F05-11`, the only F05 criterion not automated)
- [ ] `OA-04` answered — confirm or override the web hosting default (Cloudflare Pages,
      `wrangler pages deploy dist`, project `coach-app-web`) and confirm the placeholder D1
      `database_id` is replaced in Phase 12
- [ ] approve (writes `docs/reports/phase-01/OWNER_APPROVED.md`, then merge + no tag — `m1-ready`
      only after Phase 11) **or** reject with notes in `docs/reports/owner-feedback.md`
      (phase stays on the branch and a rework loop starts)

PM never writes `OWNER_APPROVED.md`; only explicit owner approval creates it.
