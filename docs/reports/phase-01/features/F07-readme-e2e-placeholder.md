# F07 — `test:e2e` placeholder + README setup commands

## Goal
Close Phase 1 with the two documentation/tooling items the spec names: an honest
`pnpm test:e2e` placeholder script, and a root `README.md` that lists the real setup and
check commands of the workspace so the owner and QA can reproduce everything from a clean
clone.

## Spec References
- `COACH_APP_BUILD_PLAN_V2.md` "Phase 0: Scaffold" prompt ("Write README.md with setup
  commands") and "No paid or third-party hosted service".
- `COACH_APP_CLINE_PLAYBOOK.md` Section 7.2 Step 1: "Add a `test:e2e` script placeholder";
  tester: clean clone, then install, lint, typecheck, test, build.
- `AGENTS.md`: evidence rule (no unproven "passing" claims), agents never deploy.
- `docs/reports/phase-01/plan.md` §Root scripts.

## Requirements
- REQ-F07-1: `scripts/test-e2e-placeholder.mjs` is a dependency-free Node ESM script that
  prints a single-line notice stating that the end-to-end suite is not implemented in Phase 1
  and which later phase adds it, then exits with code 0. Its output must not contain the words
  `passed`, `passing`, or `green`.
- REQ-F07-2: Root `test:e2e` script runs `node scripts/test-e2e-placeholder.mjs`.
- REQ-F07-3: Root `README.md` documents, in this order: project summary (one paragraph),
  prerequisites (Node ≥ 20, pnpm via corepack; no secrets or `.env` needed in Phase 1),
  install (`pnpm install`), run both dev servers (`pnpm dev`, web on 5173, api on 8787),
  per-app dev (`pnpm dev:web`, `pnpm dev:api`), checks (`pnpm lint`, `pnpm typecheck`,
  `pnpm test`, `pnpm build`, `pnpm format:check`), `pnpm test:e2e` with the placeholder
  warning, Worker dry-run (`pnpm --filter @coach/api exec wrangler deploy --dry-run`),
  owner-only deploy scripts (`pnpm deploy:api`, `pnpm deploy:web`; agents never run them),
  workspace layout, and a short "what exists / what does not exist yet" section.
- REQ-F07-4: Every command in the README matches the actual root `package.json` scripts and
  package names; no documented script is missing and no root script is undocumented.
- REQ-F07-5: README states that no paid or third-party hosted service is used, that M1 stores
  training data only on the device, and that the Worker currently serves only `GET /api/health`.
- REQ-F07-6: README contains no secrets, no real health or personal data, and no instruction
  to read or commit `.env` files.
- REQ-F07-7: No code, config, dependency, or workflow-doc change beyond the two files and the
  root script entry.

## Scope In
- `README.md`, `scripts/test-e2e-placeholder.mjs`, root `package.json` `test:e2e` entry.

## Scope Out
- Playwright installation or any real e2e test (later phases).
- CI workflows (Phase 17).
- Deployment instructions beyond naming the owner-only scripts (Phase 17).
- `.env.example` or any secret/config documentation (later phases).
- Editing `docs/`, `memory-bank/`, or any spec file.

## Interface Contract
- Command: `pnpm test:e2e` → exit code 0, one-line placeholder notice, no test results.
- Documented ports: web `5173`, api `8787`.
- Documented dry-run command: `pnpm --filter @coach/api exec wrangler deploy --dry-run`.
- Root script inventory documented in README must equal the root `package.json` `scripts`
  keys: `dev`, `dev:web`, `dev:api`, `build`, `test`, `lint`, `typecheck`, `format:check`,
  `deploy:api`, `deploy:web`, `test:e2e`.

## Allowed Files
- `README.md`
- `scripts/test-e2e-placeholder.mjs`
- `package.json` (root, `test:e2e` + supporting script entries only)

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F07-1 | `pnpm test:e2e` exits 0 and prints the placeholder notice | QA runs the command and checks the exit code and text |
| AC-F07-2 | The `test:e2e` output contains no `pass`/`passed`/`passing`/`green` wording and no fake test counts | QA assertion on captured stdout/stderr |
| AC-F07-3 | The placeholder script runs with `node` alone (no dependencies, no network) | run from a clean clone after `pnpm install` |
| AC-F07-4 | Every command listed in the README runs successfully from a clean clone, except the owner-only deploy scripts which are only documented | QA executes each documented command |
| AC-F07-5 | README script list matches the root `package.json` `scripts` keys exactly (both directions) | assertion script |
| AC-F07-6 | README documents prerequisites, ports, dry-run command, owner-only deploy note, no-paid-service statement, and local-only M1 data statement | QA content checklist |
| AC-F07-7 | No secrets, credentials, `.env` references, or real health data in `README.md` or the script | grep assertion |
| AC-F07-8 | `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` still pass after the change | commands |

## Required Test Coverage
- happy path: `pnpm test:e2e` prints the notice and exits 0.
- boundaries: the script works when invoked from the repo root and when invoked via `node`
  directly; no dependency on cwd-relative paths beyond the repo root script entry.
- invalid input: not applicable; confirm the script ignores extra CLI arguments instead of
  failing (or document its behavior in one line).
- failure modes: the placeholder must not exit non-zero and must not silently print nothing.
- security: no secrets, tokens, or `.env` instructions; no external URLs fetched by the
  script.
- offline / 375 px: `pnpm test:e2e` needs no network; README documents the manual browser
  checks (health visible, 375 px, offline shell) honestly as manual/owner actions.
- privacy invariants: README states the Worker serves only `GET /api/health` and that no
  training data leaves the device in M1.

## Risks / Notes
- A placeholder e2e script that exits 0 can be misread as coverage. The notice wording and
  AC-F07-2 exist to prevent that; keep the word "placeholder" in the output.
- README must stay accurate as later features land; PM records updates needed in later phase
  cards instead of letting README drift.
- `deploy:web` uses the placeholder Cloudflare Pages target noted in `plan.md`
  "Owner Decisions Needed"; the README must label both deploy commands as owner-only.

## PM Post-Gate Notes (F07 ACCEPT, rework loop 0)

Written at the F07 gate (`features/F07-readme-e2e-placeholder-gate.md`); no requirement or
acceptance criterion was changed.

- **AC-F07-7 clarified (DR-13 B):** "no `.env` references" means no `.env` instruction,
  assignment, or file. The single negated prerequisite sentence mandated by `REQ-F07-3`
  ("No secrets and no `.env` files are needed in Phase 1.") is compliant; QA's strictness
  (only negated `.env` lines allowed) is the intended reading.
- **"which later phase adds it" = Phase 9 confirmed (DR-13 C):** `COACH_APP_CLINE_PLAYBOOK.md`
  Step 7 (roadmap Phase 9) requires Playwright e2e and `COACH_APP_BUILD_PLAN_V2.md` Phase 9
  says "add Playwright smoke tests"; the Phase 9 card that installs Playwright updates the
  notice and README.
- **Root `package.json` needed no edit** — `test:e2e` has been exact since F01 and QA guards
  pin the root script object; the 11 contracted script keys were verified by PM.
- **QA carryover adaptation confirmed in writing (DR-10 → DR-13 A):**
  `tests/f01/scope-boundary.test.mjs` "no `scripts/` directory exists yet" → positive pinning
  (`scripts/` must exist, exactly one regular file `test-e2e-placeholder.mjs`, no nested file,
  no `*.test.*`/`*.spec.*`); scoping-only, stricter than before, no other F01 assertion
  changed.
- **README drift:** later phase cards must update the workspace layout, root-script table and
  "what exists / what does not exist yet" sections as features land.
- **Follow-up:** `B-01-17` — orchestrator commits F07, QA re-runs the fresh-clone check at that
  commit; must close before the phase-01 gate.
