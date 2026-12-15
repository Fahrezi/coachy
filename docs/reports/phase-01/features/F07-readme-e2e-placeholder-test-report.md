# F07 Test Report

## Scope
F07 — `test:e2e` placeholder + README setup commands (REQ-F07-1 … REQ-F07-7, AC-F07-1 … AC-F07-8).

QA wrote acceptance tests under `tests/f07/` from the feature card and `plan.md` §Root
scripts **before** reading the developer implementation, then reviewed the implementation and
dev report for coverage gaps and added two security pins (localhost-only README URLs, no raw
deploy command beyond `--dry-run`).

Test files added (QA-owned):
- `tests/f07/helpers.mjs`
- `tests/f07/e2e-placeholder.test.mjs`
- `tests/f07/readme-inventory.test.mjs`
- `tests/f07/readme-content.test.mjs`
- `tests/f07/readme-security.test.mjs`
- `tests/f07/scope-boundary.test.mjs`
- `tests/f07/root-commands.test.mjs`

QA-owned carryover edit: `tests/f01/scope-boundary.test.mjs` (adapted guard, see Carryovers).

## Environment
- clean clone: fresh `git clone` at committed HEAD `a663a76` for B-01-16 (F07 files are still
  uncommitted, so that clone does **not** contain `README.md` or `scripts/`); plus a clean
  directory copy of the working tree **with** the F07 files for AC-F07-4 command execution.
- branch/commit: `phase-01-scaffold`, HEAD `a663a76` (`phase-01: dev-only demo profile stub [F06]`),
  F07 working-tree files uncommitted (`README.md`, `scripts/test-e2e-placeholder.mjs`,
  dev report, QA `tests/f07/**`, adapted `tests/f01/scope-boundary.test.mjs`).
- toolchain: Node v22.19.0, pnpm 10.18.0; ambient `NODE_ENV=production`.

## Acceptance Evidence
| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F07-1 `pnpm test:e2e` exits 0 and prints the placeholder notice | `tests/f07/e2e-placeholder.test.mjs` (`AC-F07-1` tests) + `pnpm test:e2e` | PASS | `pnpm test:e2e` exit 0; script output: `test:e2e placeholder: the end-to-end suite is not implemented in Phase 1. Real browser e2e coverage (Playwright) arrives in Phase 9 (onboarding and dashboard UI). No tests were run and no results are reported.`; single-line script output; `direct node` exit 0; `pnpm test:e2e` ran the same notice line as direct node |
| AC-F07-2 output has no `pass`/`passed`/`passing`/`green` and no fake test counts | `tests/f07/e2e-placeholder.test.mjs` (`AC-F07-2` tests) | PASS | `\b(?:pass\|passed\|passing\|green)\b` 0 matches; digit+test-word/runner-summary patterns 0 matches on script output (pnpm's own 2-line banner `> coach-app@0.0.0 test:e2e` is not script output and contains no forbidden wording/counts) |
| AC-F07-3 placeholder runs with `node` alone (no dependencies, no network) | `tests/f07/e2e-placeholder.test.mjs` (`AC-F07-3` tests) + direct `node scripts/test-e2e-placeholder.mjs` | PASS | direct `node` exit 0, stdout 1 line, stderr empty; run from an unrelated empty cwd exit 0; lone copied file in an empty dir (no `package.json`/`node_modules`) exit 0; extra args `--unknown extra --flag=1` exit 0 same notice; `pnpm test:e2e -- --extra` exit 0; imports only `node:process`; no `fetch`/`http`/`WebSocket`/URL in source |
| AC-F07-4 every README command runs from a clean copy except owner-only deploys | clean copy of working tree (F07 files included) + working tree command runs | PASS | clean copy: `pnpm install --frozen-lockfile` 0, `pnpm test:e2e` 0, `pnpm lint` 0, `pnpm typecheck` 0 (8 `Done`), `env -u NODE_ENV pnpm test` 0 (21 files / 202 tests), `pnpm format:check` 0, `pnpm build` 0, dry-run 0. Dev-server smoke in working tree: `pnpm dev:api` → `GET http://localhost:8787/api/health` 200 `{"status":"ok","service":"coach-api"}`; `pnpm dev:web` → `http://localhost:5173/` 200 HTML; `pnpm dev` → both 200. `pnpm deploy:api`/`pnpm deploy:web` are owner-only and were not run |
| AC-F07-5 README script list matches root `package.json` `scripts` keys exactly (both directions) | `tests/f07/readme-inventory.test.mjs` | PASS | `Object.keys(scripts)` deep-equals the 11 contracted scripts; documented `pnpm <script>` set = 11 keys = `dev, dev:web, dev:api, build, test, lint, typecheck, format:check, deploy:api, deploy:web, test:e2e`; no missing and no dangling script; `@coach/*` mentions and `--filter` targets are all real workspace packages; `test:e2e` = `node scripts/test-e2e-placeholder.mjs` |
| AC-F07-6 README documents prerequisites, ports, dry-run, owner-only deploys, no-paid, local-only M1 | `tests/f07/readme-content.test.mjs` | PASS | Order test passes: summary → Prerequisites → `pnpm install` → `pnpm dev` → `pnpm dev:web`/`dev:api` → `pnpm lint`/`typecheck`/`test`/`build`/`format:check` → `pnpm test:e2e` → dry-run → `deploy:api`/`deploy:web` → workspace layout → what exists/does not exist. Content pins: Node ≥ 20 + corepack + "No secrets and no `.env` files are needed in Phase 1."; ports 5173 (web) / 8787 (api); exact `pnpm --filter @coach/api exec wrangler deploy --dry-run`; deploy labeled owner-only and "Agents never run them"; "no paid or third-party hosted service is used"; "**M1 stores training data only on the device**"; Worker "serves only `GET /api/health`"; layout lists apps/packages/db/scripts; manual owner checks for health visible, 375 px, offline shell |
| AC-F07-7 no secrets, credentials, `.env` instructions, real health data in README/script | `tests/f07/readme-security.test.mjs` | PASS | No private key/AWS/OpenAI/GitHub/key-assignment patterns in README or script; no email/PII/measured-health data; no `.env.example`/secret env assignments; README's single `.env` mention is the required negative prereq line; no `.env`/`.env.example`/`.dev.vars` at root; README URLs are localhost/127.0.0.1 only and the script has no URL; no raw `wrangler deploy`/`wrangler pages deploy` command beyond `--dry-run` |
| AC-F07-8 `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` still pass | `tests/f07/root-commands.test.mjs` + root commands | PASS | `pnpm lint` exit 0; `pnpm typecheck` exit 0 with exactly 8 `typecheck: Done` (6 packages + apps/api + apps/web); `pnpm test` 21 files / 202 tests in all four `NODE_ENV` values (unset/development/test/production); `pnpm format:check` exit 0 (`All matched files use Prettier code style!`); `pnpm build` exit 0 (`precache 7 entries (347.71 KiB)`, `dist/sw.js`, `dist/workbox-*.js`) |

### QA test suite results
| Command | Result | Evidence |
|---|---|---|
| `node --test tests/f07/*.test.mjs` | PASS | 56 tests / 7 suites, 56 pass, 0 fail, 0 skipped; repeated 3× identical 56/56 |
| `node --test tests/f01/*.test.mjs` (working tree, adapted guard) | PASS | 71/71 (40s) |
| `node --test tests/f02/*.test.mjs` | PASS | 38/38 |
| `node --test tests/f03/*.test.mjs` | PASS | 76/76 |
| `node --test tests/f04/*.test.mjs` | PASS | 120/120 |
| `node --test tests/f05/*.test.mjs` | PASS | 89/89 |
| `node --test tests/f06/*.test.mjs` | PASS | 56/56 |

### Working-tree root commands
| Command | Result | Last output lines |
|---|---|---|
| `pnpm test:e2e` | PASS (exit 0) | notice line above (script output 1 line; pnpm banner 2 lines) |
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Done in 654ms using pnpm v10.18.0`; no lockfile change |
| `pnpm lint` | PASS (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | PASS (exit 0) | `grep -c 'typecheck: Done'` → `8` |
| `env -u NODE_ENV pnpm test` | PASS (exit 0) | `Test Files 21 passed (21)` / `Tests 202 passed (202)` |
| `NODE_ENV=development pnpm test` | PASS (exit 0) | `Test Files 21 passed (21)` / `Tests 202 passed (202)` |
| `NODE_ENV=test pnpm test` | PASS (exit 0) | `Test Files 21 passed (21)` / `Tests 202 passed (202)` |
| `NODE_ENV=production pnpm test` | PASS (exit 0) | `Test Files 21 passed (21)` / `Tests 202 passed (202)` |
| `pnpm format:check` | PASS (exit 0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) | `dist/assets/index-By-q5NCC.css 7.22 kB`, `dist/assets/index-CT6Zp-1k.js 348.14 kB`, `precache 7 entries (347.71 KiB)`, `dist/sw.js`, `apps/web build: Done` |
| `pnpm --filter @coach/api exec wrangler deploy --dry-run` | PASS (exit 0) | `env.DB (coach-app-db) D1 Database` / `--dry-run: exiting now.` |

### Fresh clone at committed HEAD `a663a76` (B-01-16)
| Check | Result | Evidence |
|---|---|---|
| clone state | clean | `git status --short` → 0 entries; `scripts/` absent; `README.md` absent (F07 uncommitted) |
| `pnpm install --frozen-lockfile` | PASS | exit 0, `Done in 4.4s using pnpm v10.18.0` |
| `pnpm lint` | PASS | exit 0 |
| `pnpm typecheck` | PASS | exit 0, 8 `typecheck: Done` |
| `pnpm test` ×4 envs | PASS | 21 files / 202 tests each for unset, development, test, production |
| `pnpm format:check` | PASS | `All matched files use Prettier code style!` |
| `pnpm build` | PASS | exit 0, `precache 7 entries (347.71 KiB)` |
| `tests/f01` | PASS | 71/71 (committed pre-F07 guard) |
| `tests/f02` | PASS | 38/38 |
| `tests/f03` | PASS | 76/76 |
| `tests/f04` | PASS | 120/120 |
| `tests/f05` | PASS | 89/89 |
| `tests/f06` | PASS | 56/56 |

Every expected B-01-16 number matched (install 0, lint 0, typecheck 8, test 21/202 ×4, format 0,
build 0, f01 71, f02 38, f03 76, f04 120, f05 89, f06 56). **B-01-16 verified closed** (F07
itself is uncommitted — see Notes N-01).

## Carryovers
### F01 point-in-time guard adaptation (QA-owned, scoping-only)
`tests/f01/scope-boundary.test.mjs` previously asserted `scripts/` did not exist ("scripts/
belongs to F07"). Per F07 QA instruction it is now **positive pinning**, not removed:
- `scripts/` must exist;
- it must contain exactly one entry: regular file `test-e2e-placeholder.mjs`;
- recursive listing must equal `['scripts/test-e2e-placeholder.mjs']` and contain no
  `*.test.*` / `*.spec.*` files (no fake e2e coverage).

No other F01 assertion changed; the guard is narrower than "anything goes" and still rejects
any extra script, nested file, or fake test. Header comment updated with the adaptation note.
Verified: working tree `tests/f01` **71/71**; clean copy with F07 files adapted guard subtest
PASS; fresh clone at `a663a76` (which has the committed pre-F07 guard and no `scripts/`)
**71/71**. This matches the same class of adaptation accepted earlier for `B-01-07`/`DR-10`;
PM should record it.

### B-01-16 closure
Closed by the fresh-clone evidence above; no discrepancy from the expected numbers.

## Extra Checks
- security/XSS: `/` not applicable (no UI); `tests/f07/readme-security.test.mjs` pins no
  secrets/credentials/tokens, no `.env` instructions (the single negative prereq mention is
  required by REQ-F07-3), no `.env.example`/env files, no PII/health data, no external URLs
  (localhost only), no raw deploy command beyond `--dry-run`; `tests/f07/scope-boundary.test.mjs`
  confirms no Playwright deps/config/`e2e/` dir and `scripts/` holds only the placeholder;
  `e2e-placeholder.test.mjs` confirms script has no network APIs/URLs and no `require`/CJS.
- offline/375 px: `pnpm test:e2e` needs no network and runs as a lone file in an empty dir;
  README documents the manual owner browser checks honestly (health visible at
  `http://localhost:5173/`, 375 px device toolbar, installed PWA offline shell) as
  manual/owner actions with no fake automation claim.
- privacy invariants: README states no paid or third-party hosted service, Worker serves only
  `GET /api/health` (no user data), and M1 stores training data only on the device; no
  training data reaches the server.
- regression (phase end, working tree): all QA suites f01–f07 pass — f01 71/71, f02 38/38,
  f03 76/76, f04 120/120, f05 89/89, f06 56/56, f07 56/56 (total 506 tests); root lint,
  typecheck (8), test 21/202 ×4 envs, format:check, build, dry-run all exit 0.
- coverage checklist: happy path, boundaries (empty cwd, lone file, extra args), invalid
  input (N/A; extra CLI args ignored and pinned), failure modes (exit 0, non-empty stdout,
  empty stderr, no fake counts), security, offline/375, privacy, scope boundary. Seeded
  property tests with spec case counts: N/A for F07 (documentation/tooling feature, no engine
  code).
- fail-first note: acceptance tests were authored from the card before reading the
  implementation. Against the committed HEAD `a663a76` clone the F07 files (`README.md`,
  `scripts/`) are absent, i.e. every F07 AC is unsatisfied at HEAD; first local run had 5
  failures that were all bugs in QA test code (Prettier formatting, pnpm banner `0.0.0
  test:e2e` false-matching the fake-count regex, a `\b--filter` regex, a tree-layout regex,
  and an ESLint escape) — fixed in QA-owned test files only, never production code.

## Defects
| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | — | None found. 0 blocker, 0 major, 0 minor. |

## Notes / Observations
- **N-01 — F07 is uncommitted at verification time.** `README.md`, `scripts/test-e2e-placeholder.mjs`
  and QA `tests/f07/**` are working-tree only; committed HEAD `a663a76` has `test:e2e` already
  pointing at the then-missing script. Fresh-clone evidence for F07 itself therefore used a
  clean directory copy of the working tree (AC-F07-4) plus the `a663a76` clone for B-01-16 /
  f01–f06. After the orchestrator commits F07, QA should re-run the fresh `git clone` check
  (expect `tests/f07` 56/56 and adapted `tests/f01` 71/71) — same process as B-01-02/11/12/16.
- **N-02 — `.env` wording tension.** AC-F07-7 says "no `.env` references" while REQ-F07-3
  requires stating "no secrets or `.env` needed in Phase 1". Implementation mentions `.env`
  exactly once in the required negative prereq sentence (`README.md` line 14). Accepted: the
  spec explicitly requires that disclosure; the security test allows only negated `.env`
  lines and forbids any instruction/assignment.
- **N-03 — `pnpm test:e2e` raw stream is 3 lines.** The script itself prints exactly one
  stdout line; pnpm prepends its own 2-line `> coach-app@0.0.0 test:e2e` banner. Pinned as
  script-output single line; no defect (runner banner is not script output; no forbidden
  wording or counts in it).
- **N-04 — Phase 9 reference for real e2e.** Card says the notice must name "which later
  phase adds it" without fixing a number; implementation names Phase 9, consistent with
  `COACH_APP_CLINE_PLAYBOOK.md` Step 7 / `TIMELINE.md` Phase 9 (Playwright onboarding and
  dashboard) and README. Defensible assumption; PM may confirm.
- **N-05 — Workspace layout tree format.** README uses an indented `apps/` + `web/`/`api/`
  tree rather than literal `apps/web` paths; layout test accepts both flat and tree forms and
  pins both apps, all six packages, `packages/`, and `db/`.
- **N-06 — Unrelated working-tree noise.** `.commandcode/taste/taste.md` (modified) and
  `.openidea/` (untracked) were present before QA started and were not read or touched; they
  are not part of F07 and should not be included in the F07 commit. QA edited only
  `tests/f01/scope-boundary.test.mjs`, `tests/f07/**`, and this report.
- **N-07 — Clean copy without `.git`.** In the working-tree clean copy (no `.git`), `tests/f01`
  was 70/71 solely because `AC-F01-9` runs `git check-ignore` and there was no git repo; in
  the real fresh clone `tests/f01` was 71/71. Not a product defect.

## Verdict
PASS WITH NOTES
