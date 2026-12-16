# F07 Gate

- Result: **ACCEPT**
- Rework loop: **0** (of max 3)
- Evidence checked: dev report (`features/F07-readme-e2e-placeholder-dev-report.md`), QA test
  report (`features/F07-readme-e2e-placeholder-test-report.md`, verdict **PASS WITH NOTES**,
  0 blocker, 0 major, 0 minor), QA command tables (working tree + fresh `git clone` at
  `a663a76`), and a PM read of `scripts/test-e2e-placeholder.mjs`, root `package.json` and
  `tests/f01/scope-boundary.test.mjs`
- Open defects: **none** — 0 blocker, 0 major, 0 minor. Follow-up backlog item `B-01-17`
  (F07 uncommitted → orchestrator commit + QA fresh-clone re-check; must close before the
  phase-01 gate)
- Next: **Phase 01 completion** — orchestrator commits F07, QA runs the full phase regression
  at the F07 commit, PM writes `phase-report.md` + `phase-gate.md` and stops for owner review

## Gate Basis

Per `docs/workflow/WORKFLOW.md` §2d, a QA verdict of `PASS WITH NOTES` with no blocker/major
is accepted. QA reports **PASS WITH NOTES** with **0 blocker, 0 major, 0 minor** ("None
found" in the defects table) and 8/8 acceptance criteria evidenced by commands. The dev and QA
reports agree on every number, and the two figures that moved since the card was written are
explained and benign (below). No acceptance criterion, threshold, tolerance, guardrail, or
test was weakened: the one QA adaptation is **stricter** than the guard it replaced.

| Criterion | Result | Evidence |
|---|---|---|
| AC-F07-1 `pnpm test:e2e` exits 0 + notice | PASS | exit 0; one-line notice naming Phase 9 and "No tests were run and no results are reported"; `tests/f07/e2e-placeholder.test.mjs` |
| AC-F07-2 no `pass`/`passed`/`passing`/`green`, no fake counts | PASS | 0 matches for the forbidden words and for digit+test-word/runner-summary patterns on script output; a fail-first baseline run before the script existed exited 1 |
| AC-F07-3 runs with `node` alone | PASS | imports only `node:process`; exit 0 as a lone file in an empty dir, from an unrelated cwd, with extra args and from `pnpm`; no `fetch`/`http`/`WebSocket`/URL in source |
| AC-F07-4 every README command runs except owner-only deploys | PASS (note 1) | `pnpm install --frozen-lockfile`, `test:e2e`, `lint`, `typecheck` (8 `Done`), `test` (21/202), `format:check`, `build`, `wrangler deploy --dry-run` all exit 0; `dev:api` → `GET /api/health` 200 `{"status":"ok","service":"coach-api"}`, `dev:web` → 200 HTML, `pnpm dev` → both 200; `deploy:api`/`deploy:web` documented, not run |
| AC-F07-5 script inventory matches root `scripts` keys both ways | PASS | PM read of root `package.json`: exactly the 11 contracted keys, `test:e2e` = `node scripts/test-e2e-placeholder.mjs`; `tests/f07/readme-inventory.test.mjs` confirms 11 = 11, no missing and no dangling `pnpm` command, `@coach/*` targets real |
| AC-F07-6 prerequisites, ports, dry-run, owner-only deploy, no-paid, local-only M1 | PASS | `tests/f07/readme-content.test.mjs` order test + snippet pins: Node ≥ 20, corepack pnpm `10.18.0`, "No secrets and no `.env` files are needed in Phase 1.", ports 5173/8787, exact `pnpm --filter @coach/api exec wrangler deploy --dry-run`, deploy labeled owner-only + "Agents never run them", no paid/third-party hosted service, M1 stores training data only on the device, Worker serves only `GET /api/health`, manual owner checks (health visible, 375 px, offline shell) stated as manual |
| AC-F07-7 no secrets, credentials, `.env` instructions, real health data | PASS (clarified, note 2) | no key/token/assignment patterns, no PII/health data, no external URL (localhost/127.0.0.1 only), no `.env`/`.env.example`/`.dev.vars` at root, no raw deploy command beyond `--dry-run`; `.env` occurs once, in the REQ-F07-3-mandated negative sentence |
| AC-F07-8 `lint`, `typecheck`, `test`, `build` still pass | PASS | `pnpm lint` 0, `pnpm typecheck` 0 with **8** `Done` (`B-01-01` standing check), `pnpm test` **21 files / 202 tests** in all four `NODE_ENV` environments (DR-12 B rule 5), `pnpm format:check` 0, `pnpm build` 0 (`precache 7 entries (347.71 KiB)`, `dist/sw.js`, `dist/workbox-*.js`) |
| REQ-F07-1..7 | PASS | dev report Files Changed + QA scope-boundary test (no Playwright dep/config, no `e2e/`, `scripts/` holds only the placeholder); root `package.json` and lockfile unchanged, no new dependency, no config/CI/API/storage change |

## QA Carryover Adaptation — PM confirmation in writing (DR-10, → DR-13 A)

`tests/f01/scope-boundary.test.mjs` was the F01 point-in-time guard "no `scripts/` directory
exists yet" (`scripts/ belongs to F07`), which F07 legitimately invalidates. QA replaced it
with **positive pinning**, not a deletion. PM confirmed this by reading the file:

- `scripts/` must now **exist**;
- it must contain exactly one entry — regular file `test-e2e-placeholder.mjs`
  (`assert.deepStrictEqual` on `{name, isFile}`, so any extra or nested entry fails);
- a recursive listing must contain **no** `*.test.*` / `*.spec.*` file (no fake e2e coverage);
- no other F01 assertion changed (apps/ allowlist, no env files, no build/coverage dirs, no
  SQL under `db/`, DB README table guard all intact).

**Scoping-only, no weakening** — the guard is strictly narrower than "anything goes" and it
now also protects against fake e2e tests. `tests/f01` **71/71** in the working tree and 71/71
from the fresh clone at `a663a76` (pre-F07 guard). The dev report disclosed it correctly
(Known Gaps 1) and the developer did **not** edit `tests/**` — DR-10 rule 1 followed.
Recorded as **DR-13 A** in `docs/reports/decisions.md`.

## Notes Accepted / Clarified

1. **AC-F07-4 and the F07 commit (`B-01-17`).** F07 is uncommitted, so the clean-clone half of
   AC-F07-4 was exercised on a clean **directory copy** of the working tree, not a `git clone`
   (QA N-01 / N-07 — same class as `B-01-02`/`B-01-11`/`B-01-12`/`B-01-16`). The `tests/f01`
   70/71 seen in that copy was solely `AC-F01-9`'s `git check-ignore` with no `.git` present;
   the real fresh clone at `a663a76` was 71/71. Not a defect — the missing fresh-clone check is
   carried as `B-01-17` and must close before the phase-01 gate.
2. **AC-F07-7 `.env` wording tension (QA N-02) — resolved as written.** AC-F07-7 forbids
   "`.env` references" while REQ-F07-3 *requires* stating that no `.env` is needed in Phase 1.
   PM ruling: the AC means **no `.env` instruction, assignment, or file**; the single required
   negative prerequisite sentence ("No secrets and no `.env` files are needed in Phase 1.") is
   mandated by REQ-F07-3 and is compliant. The QA security test already allows only negated
   `.env` lines and forbids any instruction/assignment — that is the intended strictness. No
   card change, no rework.
3. **"Which later phase adds it" = Phase 9 (QA N-04, dev report Assumption 1) — confirmed.**
   `COACH_APP_CLINE_PLAYBOOK.md` Step 7 (roadmap Phase 9) requires Playwright end-to-end tests
   and `COACH_APP_BUILD_PLAN_V2.md` Phase 9 says "add Playwright smoke tests"; Phase 9 is
   therefore the first phase that installs real browser e2e. README line 181 carries the same
   statement. No change.
4. **`pnpm test:e2e` raw stream is 3 lines (QA N-03)** — the script prints exactly one line;
   pnpm prepends its own 2-line `> coach-app@0.0.0 test:e2e` banner, which contains no
   forbidden wording or counts. Pinned as script-output single line. Not a defect.
5. **Root `package.json` needed no edit (dev report Assumption 2)** — `test:e2e` has been
   exact since F01, and QA guards pin the full root script object; PM verified the file
   contains exactly the 11 contracted script keys. Correct call, no scope creep.
6. **No colocated unit test for the script (dev report Known Gap 2)** — the root Vitest
   projects collect only `apps/*` and `packages/*`; QA `tests/f07/**` (56 tests / 7 files) is
   the coverage. Accepted.
7. **README drift risk (dev report Known Gap 4)** — README documents the Phase 1 state only;
   later phase cards must update the workspace layout, script table and "what exists" lists as
   features land. Recorded for Phase 2 planning; not a Phase 1 gap.
8. **No `OWNER_APPROVED.md` exists for Phase 01.** Phase 01 stays `in_progress` until explicit
   owner approval at the phase gate; PM never creates it.

## Regression — all suites green, root suite green in all four environments

- Root `pnpm test`: **21 files / 202 tests** with `NODE_ENV` unset, `development`, `test` and
  `production` (DR-12 B rule 5 four-environment matrix satisfied).
- `pnpm lint` 0, `pnpm typecheck` 0 with **8** `Done` lines (`B-01-01` standing check),
  `pnpm format:check` 0, `pnpm build` 0 (PWA artifacts + precache 7 entries / 347.71 KiB),
  `pnpm --filter @coach/api exec wrangler deploy --dry-run` 0.
- QA suites: `tests/f01` **71/71** (adapted guard), `tests/f02` **38/38**, `tests/f03`
  **76/76**, `tests/f04` **120/120**, `tests/f05` **89/89**, `tests/f06` **56/56**, `tests/f07`
  **56/56** (×3 identical) — **506 tests, zero red**.
- `B-01-16` **CLOSED**: QA fresh `git clone` at committed HEAD `a663a76` (`phase-01: dev-only
  demo profile stub [F06]`) matched every expected number — install 0, lint 0, typecheck **8**,
  `pnpm test` **21 files / 202 tests** in all four `NODE_ENV` values, format 0, build 0 (PWA
  artifacts, precache 7 entries / 347.71 KiB), `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03`
  76/76, `tests/f04` 120/120, `tests/f05` 89/89, `tests/f06` 56/56. **F06 does not reopen.**

## Records at This Gate

- **`B-01-17`** (new): F07 uncommitted at gate time. Orchestrator commits F07
  (`phase-01: test:e2e placeholder and README setup commands [F07]`) including `README.md`,
  `scripts/test-e2e-placeholder.mjs`, `tests/f01/scope-boundary.test.mjs` (DR-10 adaptation),
  `tests/f07/**`, the F07 reports and PM doc updates. `.commandcode/taste/taste.md` (modified)
  and `.openidea/` (untracked) are **not** F07 and must stay out of the commit (QA N-06). Then
  QA re-runs from a fresh `git clone` at that commit — expect `pnpm install --frozen-lockfile`
  0, `pnpm test:e2e` 0 with the notice, `pnpm lint` 0, `pnpm typecheck` **8** `Done`,
  `pnpm test` **21 files / 202 tests** in all four `NODE_ENV` values, `pnpm format:check` 0,
  `pnpm build` 0, dry-run 0, `tests/f01` **71/71**, `tests/f02` 38/38, `tests/f03` 76/76,
  `tests/f04` 120/120, `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` **56/56**. **Must
  close before the phase-01 gate.**
- **`B-01-16`** **closed** (evidence above).
- **`B-01-01`** (`pnpm typecheck` skips a package with no `typecheck` script) still open — the
  standing check was satisfied at this gate (8 `Done`); the root-script body decision remains
  for a later card (candidate: a Phase 2 tooling card).
- **`B-01-10`** unchanged (bundle/CSS/precache figures identical to F06; README and the
  placeholder script add nothing to `dist/**`).
- **`B-01-15`** unchanged: observation + standing gate check; the four-environment matrix was
  run at this gate and is green.
- **`B-01-03`**, **`B-01-05`**, **`B-01-09`**, **`B-01-13`** unchanged (observations /
  candidate later cards); `B-01-14` closed earlier.
- **DR-13** recorded in `docs/reports/decisions.md` (A: PM written confirmation of the
  `tests/f01/scope-boundary.test.mjs` DR-10 adaptation; B: the AC-F07-7 `.env` ruling; C:
  Phase 9 confirmed as the phase that adds real browser e2e).
- No escalation, no requirement or acceptance criterion changed, no rework loop used.

## Phase 01 Status After This Gate

All seven Phase 01 features are **ACCEPT** (F01–F05 rework 0, F06 rework 1, F07 rework 0) and
every QA suite is green with 0 open defects. Phase 01 moves to **completion**: orchestrator
commits F07 → QA runs the full phase regression at the F07 commit → PM writes
`docs/reports/phase-01/phase-report.md` and `phase-gate.md` → orchestrator sets `state.md`
status to `awaiting_owner` and **stops for owner review**. Owner actions `OA-01` (health
visible in the browser), `OA-02` (manual 375 px check), `OA-03` (offline app shell) and
`OA-04` (hosting target / real D1 id) are due before/at that review.
