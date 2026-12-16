# F07 Developer Report

## Task
F07 — `test:e2e` placeholder + README setup commands (REQ-F07-1 … REQ-F07-7,
AC-F07-1 … AC-F07-8).

## Files Changed
All inside the F07 card's Allowed Files. Nothing else in the repo was touched.

New:
- `scripts/test-e2e-placeholder.mjs` — dependency-free Node ESM script (single import:
  `node:process`). Prints one stdout line and exits 0:
  `test:e2e placeholder: the end-to-end suite is not implemented in Phase 1. Real browser e2e
  coverage (Playwright) arrives in Phase 9 (onboarding and dashboard UI). No tests were run
  and no results are reported.`
  No network, no filesystem I/O, no child process, no third-party import, no `require`; extra
  CLI arguments are ignored on purpose (nothing reads `process.argv`, so `--help`/`--foo`
  behave the same as no args); `process.exitCode = 0` is set explicitly. The source contains
  no `pass`/`passed`/`passing`/`green` wording and no digit followed by a test word.
- `README.md` (repo root) — the setup and check documentation, in the REQ-F07-3 order:
  1. one-paragraph project summary, 2. Prerequisites (Node.js 20 or newer with
  `engines.node >=20`; corepack-managed pnpm `pnpm@10.18.0`; "No secrets and no `.env` files
  are needed in Phase 1."), 3. Install (`pnpm install`), 4. Run both dev servers (`pnpm dev`,
  web 5173 / api 8787), 5. Run one app in dev (`pnpm dev:web`, `pnpm dev:api`),
  6. Checks (`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm format:check`) plus
  a "Manual browser checks (owner)" subsection (health visible on `http://localhost:5173/`,
  375 px, offline shell — stated honestly as manual owner actions), 7. End-to-end tests
  (`pnpm test:e2e`) with the **Placeholder warning** that it runs no tests and that the exit
  code is not evidence, 8. Worker dry-run
  (`pnpm --filter @coach/api exec wrangler deploy --dry-run`), 9. Deploy (owner only)
  (`pnpm deploy:api`, `pnpm deploy:web`; "Agents never run them"), 10. Root scripts inventory
  table with exactly the 11 root script keys, 11. Workspace layout, 12. What exists in Phase
  1 — and what does not exist yet (incl. no-paid-service, M1 local-only training data, and
  Worker serves only `GET /api/health`).
  No secrets, no credentials, no real health or personal data, no external URLs (only
  `http://localhost:5173` / `http://localhost:8787`), no instruction to read or commit `.env`
  files; `.env` is mentioned exactly once, in the required "not needed in Phase 1" line.
- `docs/reports/phase-01/features/F07-readme-e2e-placeholder-dev-report.md` — this report.

Verified unchanged:
- `package.json` (root) — **no edit was needed**: the `test:e2e` entry
  (`"test:e2e": "node scripts/test-e2e-placeholder.mjs"`) has been present since F01 and is
  byte-identical to `docs/reports/phase-01/plan.md` §Root scripts; the other 10 root script
  keys are unchanged. The full root script inventory is `dev`, `dev:web`, `dev:api`, `build`,
  `test`, `lint`, `typecheck`, `format:check`, `deploy:api`, `deploy:web`, `test:e2e`.

Not touched: `tests/**`, `e2e/**`, `tests/fixtures/**`, `docs/` (other than this report),
`memory-bank/`, `.openidea/`, `.commandcode/`, specs, `apps/**`, `packages/**`, `db/**`,
`vitest.config.ts`, `pnpm-lock.yaml`, `.env*`. No new dependency, no config/CI change.
No git command (not even read-only), no deploy command, no secret command was run; the only
wrangler invocation was the plan-sanctioned
`pnpm --filter @coach/api exec wrangler deploy --dry-run`.

## How To Run
```sh
pnpm install
pnpm test:e2e
pnpm lint
pnpm typecheck
pnpm test
pnpm format:check
pnpm build
# documented dry-run (the only wrangler subcommand agents may run):
pnpm --filter @coach/api exec wrangler deploy --dry-run
# owner-only, documented in README only, never run by agents:
# pnpm deploy:api
# pnpm deploy:web
```

## Tests Added
None in the repo, on purpose: the F07 card's Allowed Files are exactly `README.md`,
`scripts/test-e2e-placeholder.mjs` and the root `package.json` `test:e2e` entry, and
REQ-F07-7 forbids any further code change. The root Vitest projects cover only `apps/*` and
`packages/*`, so a colocated test under `scripts/` would not run under `pnpm test` anyway;
AC-F07-1/AC-F07-2 name QA-run command checks, and QA owns acceptance tests under `tests/`.

Behaviour was verified manually (read-only, no committed test files):
- `pnpm test:e2e` → exit 0, notice printed once (details in Commands Run).
- `node scripts/test-e2e-placeholder.mjs` → exit 0, stdout is exactly 1 line, `2>&1` output
  has **0** matches for `/pass|green/i` and **0** matches for `/[0-9]+ *(tests?|passed|failed|skipped)/`.
- `node scripts/test-e2e-placeholder.mjs --foo bar extra` → exit 0, `--help` → exit 0 (extra
  arguments ignored, documented in the script header comment).
- `(cd apps && node ../scripts/test-e2e-placeholder.mjs)` → exit 0 (no cwd-relative path
  dependency; the only path reference is the root script entry).
- A throwaway verification script (kept in the session scratchpad, **not** committed) checked
  README ↔ root `package.json` in both directions, section order, required snippets, the
  single `.env` mention, no external URL, no secret-like/email-like patterns, and the script's
  import/network/exit-code invariants: **53/53 checks PASS**. Key results: all 11 root scripts
  documented; every `pnpm <token>` in the README is a root script key, `install`, or the
  `--filter` flag of the contract dry-run command; no extra scripts documented.

## Commands Run
Environment: Node v22.19.0, pnpm 10.18.0, macOS, branch `phase-01-scaffold`, all commands
from the repo root. Ambient shell `NODE_ENV=production`.

| Command | Result | Last output lines |
|---|---|---|
| `pnpm test:e2e` (before the script existed) | FAIL (exit 1) | `> coach-app@0.0.0 test:e2e ...` / `> node scripts/test-e2e-placeholder.mjs` / `Error: Cannot find module '.../scripts/test-e2e-placeholder.mjs'` (baseline before the fix) |
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Ignored build scripts: workerd.` / `Done in 489ms using pnpm v10.18.0` (no lockfile/dependency change) |
| `pnpm test:e2e` | PASS (exit 0) | `> coach-app@0.0.0 test:e2e /Users/user/Documents/Latihan/coachy` / `> node scripts/test-e2e-placeholder.mjs` / `test:e2e placeholder: the end-to-end suite is not implemented in Phase 1. Real browser e2e coverage (Playwright) arrives in Phase 9 (onboarding and dashboard UI). No tests were run and no results are reported.` |
| `node scripts/test-e2e-placeholder.mjs` (`2>&1`) | PASS (exit 0) | `exit=0 lines=1` / notice line above; forbidden-word grep `/pass\|green/i` → `0`; digit+test-word grep → `0` |
| `node scripts/test-e2e-placeholder.mjs --foo bar extra` / `--help` / from `apps/` | PASS (all exit 0) | `direct+args exit=0` / `help exit=0` / `other-cwd exit=0` |
| `pnpm lint` | PASS (exit 0) | `> eslint .` — no findings (the new `.mjs` is linted and clean) |
| `pnpm typecheck` | PASS (exit 0), 8 `Done` lines | `apps/web typecheck: Done` / `packages/storage typecheck: Done`; `grep -c 'typecheck: Done'` → `8` (`B-01-01` standing check) |
| `pnpm test` | PASS (exit 0) | `Test Files  21 passed (21)` / `Tests  202 passed (202)` / `Duration  3.84s` |
| `env -u NODE_ENV pnpm test` | PASS (exit 0) | `Test Files  21 passed (21)` / `Tests  202 passed (202)` |
| `NODE_ENV=development pnpm test` | PASS (exit 0) | `Test Files  21 passed (21)` / `Tests  202 passed (202)` |
| `NODE_ENV=test pnpm test` | PASS (exit 0) | `Test Files  21 passed (21)` / `Tests  202 passed (202)` |
| `NODE_ENV=production pnpm test` | PASS (exit 0) | `Test Files  21 passed (21)` / `Tests  202 passed (202)` (four-env matrix `B-01-15` / DR-12 B rule 5) |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` (`README.md` is prettier-ignored via `*.md`; `scripts/test-e2e-placeholder.mjs` is checked and clean) |
| `pnpm build` | PASS (exit 0) | `apps/web build: dist/assets/index-By-q5NCC.css    7.22 kB │ gzip:   2.29 kB` / `apps/web build: dist/assets/index-CT6Zp-1k.js   348.14 kB │ gzip: 108.18 kB` / `apps/web build: ✓ built in 3.36s` / `precache  7 entries (347.71 KiB)` / `apps/web build:   dist/sw.js` / `apps/web build:   dist/workbox-abeb32eb.js` / `apps/web build: Done` |
| `pnpm --filter @coach/api exec wrangler deploy --dry-run` | PASS (exit 0) | `Total Upload: 63.35 KiB / gzip: 16.08 KiB` / `env.DB (coach-app-db)      D1 Database` / `--dry-run: exiting now.` |
| `pnpm exec prettier --file-info README.md` | `ignored: true` | `{ "ignored": true, "inferredParser": null }` (keeps `format:check` unaffected by docs, as in F01) |
| `pnpm exec prettier --file-info scripts/test-e2e-placeholder.mjs` | not ignored | `{ "ignored": false, "inferredParser": "babel" }` (checked by `format:check`, passes) |
| README ↔ scripts verification script (scratchpad, not committed) | PASS (exit 0) | `ALL CHECKS PASS` — 53 checks (11/11 root scripts documented; both directions clean; heading order; required snippets; `.env` exactly 1 mention; no external URL; no secret-like patterns) |

### QA suites after F07 (read-only runs, for QA triage)
- `node --test --test-concurrency=1 tests/f01/*.test.mjs` → **70/71 pass, 1 fail**:
  `not ok 2 - no scripts/ directory exists yet` (`scripts/ belongs to F07`). This is the F01
  point-in-time scope guard that the test file's own header says F07 retires (see Known Gaps 1;
  I could not edit `tests/**`).
- `tests/f02` → **38/38**, `tests/f03` → **76/76**, `tests/f04` → **120/120**,
  `tests/f05` → **89/89**, `tests/f06` → **56/56** (all exit 0).

### Acceptance criteria status (self-check; QA owns verification)
| Id | Criterion | Status | Evidence |
|---|---|---|---|
| AC-F07-1 | `pnpm test:e2e` exits 0 and prints the placeholder notice | PASS | `pnpm test:e2e` exit 0, notice line quoted above |
| AC-F07-2 | Output has no `pass`/`passed`/`passing`/`green` wording and no fake test counts | PASS | `/pass\|green/i` → 0 matches; digit+test-word → 0 matches; single line |
| AC-F07-3 | Placeholder runs with `node` alone (no dependencies, no network) | PASS | only `node:process` imported; direct `node` runs exit 0; no `fetch`/`http` in source |
| AC-F07-4 | Every README command runs from a clean clone except the owner-only deploy scripts | PASS (dev-side) | install, test:e2e, lint, typecheck, test, format:check, build, dry-run all exit 0; `pnpm dev`/`dev:web`/`dev:api` not started here (server commands; QA executes) |
| AC-F07-5 | README script list matches root `scripts` keys exactly (both directions) | PASS | table lists all 11 keys; verification script confirms no missing/extra `pnpm` command |
| AC-F07-6 | Prerequisites, ports, dry-run command, owner-only deploy note, no-paid-service, local-only M1 data documented | PASS | README sections quoted; verification script checks each snippet |
| AC-F07-7 | No secrets, credentials, `.env` references, real health data in README or script | PASS | `.env` occurs once (required "not needed" line); no secret-like/email-like patterns; no external URLs |
| AC-F07-8 | `pnpm lint`, `typecheck`, `test`, `build` still pass | PASS | Commands Run (plus `format:check` and the four-`NODE_ENV` matrix) |
| REQ-F07-1..7 | Notice content/exit 0, `test:e2e` entry, README order + content, script inventory, privacy statements, no secrets, no scope creep | PASS | Files Changed + Commands Run + scratch verification |

## Assumptions
1. **"Which later phase adds it" = Phase 9 (onboarding and dashboard UI).** The card names no
   phase; `COACH_APP_CLINE_PLAYBOOK.md` Step 7 (roadmap Phase 9) requires Playwright end-to-end
   tests and `COACH_APP_BUILD_PLAN_V2.md` v2 Phase 9 says "add Playwright smoke tests", while
   roadmap Phase 11 reuses the generator in Playwright tests. Phase 9 is therefore the first
   phase that installs real browser e2e. The notice text and the README both say Phase 9; if PM
   prefers another reference it is a one-line constant change in the script (plus one README
   line).
2. **Root `package.json` needed no edit.** `test:e2e` was already present and exact since F01
   (and QA `tests/f06/source-guards.test.mjs` pins the full root script object with
   `deepEqual`), so changing it would have broken a QA guard for no benefit.
3. **Manual browser checks live as a subsection of `## Checks`** ("Manual browser checks
   (owner)") so the required top-level order (checks → test:e2e → dry-run → deploy → layout →
   what exists) is preserved while the manual health / 375 px / offline-shell checks are
   documented as owner actions per the Required Test Coverage.
4. **Extra section `## Root scripts`** (exact 11-key inventory table) sits between Deploy and
   Workspace layout so both-direction script matching is unambiguous; the REQ-F07-3 relative
   order of all required topics is unchanged.
5. **Script wording avoids the substring `pass` entirely** (not just the three listed words),
   and the source comments also avoid those words, so a static grep over the script file cannot
   flag it. The script prints exactly one line on stdout and nothing on stderr; `pnpm`
   itself prints its two-line `> coach-app@0.0.0 test:e2e` banner before it, which is not
   script output.
6. **`pnpm install` in the README is the only non-script `pnpm` command documented** (besides
   the contract's `--filter` dry-run form); `corepack enable` is described rather than listed
   as a command, because it can need elevated permissions on some machines and AC-F07-4 asks
   QA to execute every listed command.

## Known Gaps
1. **QA-owned `tests/f01/scope-boundary.test.mjs` is now 70/71**: `not ok 2 - no scripts/
   directory exists yet` (`scripts/ belongs to F07`). The file's own header states: "When
   F02/F03 create `apps/` and F07 creates `scripts/`, the two 'directory must not exist yet'
   assertions below are expected to be retired by the feature that legitimately introduces
   them." Retiring/re-scoping it (e.g. `scripts/` must exist and contain only
   `test-e2e-placeholder.mjs`) is QA-owned and needs PM confirmation in writing (same class as
   the F02/F05/F06 DR-10 adaptations). I did not edit it.
2. **No colocated unit test for the placeholder script** — see Tests Added (Allowed Files are
   exactly three files; REQ-F07-7 forbids further code; the root Vitest projects do not collect
   `scripts/`). QA's acceptance tests under `tests/f07/` are the test coverage.
3. **`pnpm dev`, `pnpm dev:web`, `pnpm dev:api` were not started** in this run (long-running
   servers). Their script bodies are unchanged from F01/F02/F03 and were verified by the F02/
   F03/F04 gates; QA executes them per AC-F07-4.
4. **README drift risk**: the workspace layout, script table and "what exists" lists must be
   updated by later phase cards as features land (card Risks); this report documents the
   Phase 1 state only.
5. **Working tree uncommitted** (F07 files plus the F06 evidence already noted in `B-01-16`).
   The orchestrator commit is pending; the numbers above are working-tree evidence. Expected
   fresh-clone numbers: `pnpm install --frozen-lockfile` 0, `pnpm test:e2e` 0, `pnpm lint` 0,
   `pnpm typecheck` 0 (8 `Done`), `pnpm test` 21/202 in all four `NODE_ENV` values,
   `pnpm format:check` 0, `pnpm build` 0, dry-run 0, `tests/f01` 70/71 until Known Gap 1 is
   adapted, `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` 120/120, `tests/f05` 89/89,
   `tests/f06` 56/56.

## Safety-Critical Code To Review
- **No secrets / no `.env` guidance (flagged for QA, AC-F07-7).** `README.md` contains no
  tokens, credentials, real health or personal data, no email-like strings and no external
  URL; `.env` appears exactly once, in the required statement "No secrets and no `.env` files
  are needed in Phase 1." Prerequisites explicitly say none are needed, and there is no
  instruction anywhere to create, read, or commit `.env`/`.env.*`/`.dev.vars`.
- **Placeholder cannot be mistaken for coverage (AC-F07-2).** The notice keeps the word
  "placeholder", states the suite is not implemented in Phase 1, names the later phase, says
  "No tests were run and no results are reported", prints one line, and exits 0 without
  reading any CLI argument. The README's `pnpm test:e2e` section carries an explicit
  **Placeholder warning** that the exit code is not evidence. No `fetch`/network/child process
  in the script; no file I/O beyond the single stdout line.
- **Owner-only deploy boundary.** `README.md` labels `pnpm deploy:api` and `pnpm deploy:web`
  "owner only" and states "**Agents never run them**"; no raw `wrangler deploy` /
  `wrangler pages deploy` command text is written in the README (only the sanctioned
  `... wrangler deploy --dry-run` form). Neither deploy script was run; the only wrangler
  command run was the dry-run (exit 0, binding `env.DB (coach-app-db)`, `--dry-run: exiting
  now.`).
- **Privacy statements (REQ-F07-5).** README states no paid or third-party hosted service is
  used, that M1 stores training data only on the device (nothing sent to the Worker or any
  other server), and that the Worker currently serves only `GET /api/health`
  (`{"status":"ok","service":"coach-api"}`, no user data).
- **Adversarial checks for QA:** grep `README.md` + `scripts/test-e2e-placeholder.mjs` for
  `pass|green` (case-insensitive) and for `https?://` (localhost only); run
  `pnpm test:e2e -- --anything`, `node scripts/test-e2e-placeholder.mjs --help` and the script
  from a different cwd (all exit 0, same single line); confirm `pnpm test:e2e` output has no
  test counts; compare the 11 root script keys against the README's `## Root scripts` table in
  both directions; diff `package.json` (must be unchanged) and confirm no new dependency in
  `pnpm-lock.yaml`.
