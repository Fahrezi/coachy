# Phase 01 Gate

- Feature gates: **all 7 ACCEPT** — F01 (rework loop 0), F02 (0), F03 (0), F04 (0), F05 (0),
  **F06 (rework loop 1)**, F07 (0). No open defect: 0 blocker, 0 major, 0 minor across all
  seven features and the phase regression.
- Regression: **PASS** — 506/506 QA tests from a fresh `git clone` at committed HEAD
  `dcc44045f2109d619d5d3d17d9bb422a748521b4` (`phase-01: test:e2e placeholder and README setup
  commands [F07]`, branch `phase-01-scaffold`), clone `git status --porcelain` empty before and
  after all commands.
- Owner gate: **REQUIRED** — status **awaiting_owner**. No `OWNER_APPROVED.md` exists or is
  written by PM. The branch is not merged and not tagged.
- Milestone tag: **not yet** — `m1-ready` is only eligible after Phase 11 owner approval.
- Next: **stop for owner review** (hard stop, `docs/workflow/WORKFLOW.md` §3-4). Phase 02 may
  not start until `docs/reports/phase-01/OWNER_APPROVED.md` exists.

## Gate Basis

Evidence: `docs/reports/phase-01/phase-regression-report.md` (QA, verdict **PASS**, 0
defects), the seven feature gate reports `features/F01…F07-*-gate.md`, the seven dev and test
reports, and the command output excerpts in `docs/reports/phase-01/phase-report.md`.

### Feature gates

| Feature | Gate | Rework loop | QA verdict | Open defects |
|---|---|---|---|---|
| F01 workspace + root tooling + placeholder packages | ACCEPT | 0 | PASS WITH NOTES | 0 open (2 minor → `B-01-01`, `B-01-02`; `B-01-02` closed at F02) |
| F02 API worker: Hono + `GET /api/health` + D1 binding | ACCEPT | 0 | PASS WITH NOTES | 0 open (1 minor `D-01-F02-1` accepted as-is → `B-01-04` closed) |
| F03 web app shell | ACCEPT | 0 | PASS WITH NOTES | 0 open (2 minor → `B-01-06`, `B-01-07`, both closed in F04) |
| F04 web calls `/api/health` | ACCEPT | 0 | PASS WITH NOTES | 0 open (1 minor `D-01-F04-1` accepted as a scoping adaptation → DR-10) |
| F05 PWA: manifest, icons, SW, offline shell | ACCEPT | 0 | PASS WITH NOTES | 0 open (7 notes triaged, none a defect) |
| F06 dev-only "Load demo profile" stub | **ACCEPT** | **1** | round 0 **FAIL** (1 major `D-01-F06-1`) → round 1 **PASS** | 0 open (`D-01-F06-1` closed and independently re-verified) |
| F07 `test:e2e` placeholder + README | ACCEPT | 0 | PASS WITH NOTES | 0 open |

### Full regression evidence (fresh clone at `dcc4404`)

| Check | Result | Excerpt |
|---|---|---|
| `tests/f01` | 71/71 | `# tests 71 / # pass 71 / # fail 0 / # skipped 0` |
| `tests/f02` | 38/38 | `# tests 38 / # pass 38 / # fail 0 / # skipped 0` |
| `tests/f03` | 76/76 | `# tests 76 / # pass 76 / # fail 0 / # skipped 0` |
| `tests/f04` | 120/120 | `# tests 120 / # pass 120 / # fail 0 / # skipped 0` |
| `tests/f05` | 89/89 | `# tests 89 / # pass 89 / # fail 0 / # skipped 0` |
| `tests/f06` | 56/56 | `# tests 56 / # pass 56 / # fail 0 / # skipped 0` |
| `tests/f07` | 56/56 | `# tests 56 / # pass 56 / # fail 0 / # skipped 0` |
| **QA suites total** | **506/506** | 71 + 38 + 76 + 120 + 89 + 56 + 56; zero failed, skipped or cancelled |
| `pnpm install --frozen-lockfile` | PASS (0) | `Packages: +588` … `Done in 4s using pnpm v10.18.0` |
| `pnpm lint` | PASS (0) | `> eslint .` (no findings) |
| `pnpm typecheck` | PASS (0) | `Scope: 8 of 9 workspace projects`; **8** `Done` lines (`B-01-01` standing check) |
| `pnpm test` ×4 `NODE_ENV` | PASS (0) each | `Test Files 21 passed (21)` / `Tests 202 passed (202)` with `NODE_ENV` unset, `development`, `test` **and** `production` (DR-12 B rule 5) |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` |
| `pnpm build` (PWA build) | PASS (0) | `dist/index.html 0.57 kB`, `dist/assets/index-*.css 7.22 kB`, `dist/assets/index-*.js 348.14 kB │ gzip 108.18 kB`, `dist/manifest.webmanifest 0.43 kB`, `dist/registerSW.js 0.13 kB`, `dist/sw.js`, `dist/workbox-abeb32eb.js`, `dist/icons/icon-{192,512}.png`; `PWA v2.0.0`, `precache 7 entries (347.71 KiB)` with no `/api/` URL |
| `pnpm test:e2e` | PASS (0) | one stdout line: `test:e2e placeholder: … Real browser e2e coverage (Playwright) arrives in Phase 9 (onboarding and dashboard UI). No tests were run and no results are reported.` |
| `wrangler deploy --dry-run` | PASS (0) | `⛅️ wrangler 4.173.1` / `Total Upload: 63.35 KiB / gzip: 16.08 KiB` / `env.DB (coach-app-db)      D1 Database` / `--dry-run: exiting now.` |
| Prod stub absent from `dist/**` | PASS | `grep -rn -E 'Load demo profile\|coach\.dev\.demoProfileStub\|LoadDemoProfileStub\|Demo profile stub loaded' apps/web/dist` exit 1 — no match over all 9 dist files (`AC-F06-5`, `tests/f06/build.test.mjs`) |
| Clean clone | PASS | fresh `git clone --no-hardlinks` at `dcc4404`; `git status --porcelain` empty before and after; the F07 commit contains neither `.openidea/` nor the working-tree `.commandcode/taste/taste.md` change |

No deploy, secret, or production-credential command was run at any point in Phase 01; the only
wrangler subcommand executed was `deploy --dry-run`. No paid or third-party hosted service, no
`.env` file, no secret, and no training/health data were introduced. Training data never
reaches the owner's server (the Worker serves only `GET /api/health`).

## Open Items

### Owner manual checks (pending — required before/at this review)

| Id | Action | Due |
|---|---|---|
| `OA-01` | `pnpm install` → `pnpm dev` → `http://localhost:5173` → confirm Home shows `API: ok` with service `coach-api` | before Phase 01 approval |
| `OA-02` | devtools device toolbar at 375 px → Home/Plan/Reviews/Settings: no horizontal scroll, nav links easy to tap | before Phase 01 approval |
| `OA-03` | `pnpm build` → `pnpm --filter @coach/web preview` → load once → devtools Offline → reload `/plan`: shell renders and Home shows `API: unreachable (network)` (`AC-F05-11`, the only F05 criterion not evidenced by automation) | before Phase 01 approval |
| `OA-04` | Confirm or override the `deploy:web` hosting default (Cloudflare Pages, `wrangler pages deploy dist`, project `coach-app-web`; add `--project-name coach-app-web` if the command prompts/fails non-interactively) and confirm the placeholder D1 `database_id` in `apps/api/wrangler.toml` is replaced when D1 is created in Phase 12 | at this review (clarification pending) |

These are owner-only and non-blocking for the regression (Phase 1 has no browser harness per
DR-07; automation evidences the API, client, states, PWA artifacts and structural 375 px
layout). They are not waived: the phase report does not claim browser, 375 px visual or offline
behaviour was observed. Record results in `docs/reports/owner-feedback.md`.

### Open minor / observation backlog (does not block the gate)

`B-01-01` (`pnpm typecheck` skips a package with no `typecheck` script — needs a later PM
script-contract decision), `B-01-03` (pnpm `Ignored build scripts: esbuild, workerd`),
`B-01-05` (unmet peer `vitest@^4.1.0 || ^5.0.0` from `@cloudflare/workers-utils`, no Phase 1
action per DR-08), `B-01-09` (health client does not check `content-type`), `B-01-10` (bundle
348.14 kB JS / 7.22 kB CSS and the bulk of the 347.71 KiB precache — later size review),
`B-01-13` (icon generator not committed — candidate later card), `B-01-15` (Vitest `DEV`
follows the ambient `NODE_ENV` — observation + standing four-environment gate check, F06 fix
and guard in place). All observations, none blocking. `B-01-18` (stale `dist/index.html` size
in PM docs, QA `N-R-01`) closed by correcting the PM docs. All other backlog entries from
Phase 01 are closed, including **`B-01-17`** (F07 uncommitted) — closed by the F07 commit
`dcc4404` and the fresh-clone regression above.

## Owner Decision Needed to Proceed

Approve or reject Phase 01. Approval requires the owner to write
`docs/reports/phase-01/OWNER_APPROVED.md` (date, phase, decision); the orchestrator then merges
`phase-01-scaffold` into `integration` (no milestone tag — `m1-ready` comes after Phase 11) and
`/phase 2` becomes allowed. Rejection: record notes in `docs/reports/owner-feedback.md`, stay
on the branch, and PM opens a rework loop from the owner feedback.

## Notes

- PM did not write `OWNER_APPROVED.md`. The branch is neither merged nor tagged.
- Phase 01 status: **awaiting_owner**; `state.md`, `docs/reports/status.md`,
  `memory-bank/activeContext.md` and `memory-bank/progress.md` all record "Phase 1 complete
  pending owner approval".
- Decision records in force: DR-06 (dependency allowlist), DR-07 (Phase 1 defaults),
  DR-08 (`hono` 4.x, wrangler/workers-types pins, vitest peer disposition), DR-09 (`apps/web`
  dev allowlist additions), DR-10 (colocated source-scan scoping rule), DR-11 (A:
  `vite-plugin-pwa ^2.0.0` record; B: F03 QA adaptation confirmation), DR-12 (A: F06 QA
  adaptation confirmation; B: DEV-aware page-contract rule + four-environment gate check),
  DR-13 (A: F07 QA adaptation confirmation; B: `.env` documentation ruling; C: real browser
  e2e arrives in Phase 9).
- No escalation was open at any point in Phase 01; the only owner question is the non-blocking
  `OA-04` hosting/D1 clarification.
