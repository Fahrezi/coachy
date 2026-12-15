# F01 Test Report

## Scope
F01 — Workspace and root tooling

## Environment
- clean clone: no (F01 files are still uncommitted, so a `git clone` would not contain them). QA ran the existing clean-copy simulation `tests/f01/clean-clone.test.mjs`, which copies the working tree minus `node_modules/`, `.git/`, `.openidea/`, `.commandcode/`, `memory-bank/`, `dist/`, `coverage/`, `.wrangler/` to a temp dir and runs every root command there.
- branch/commit: `phase-01-scaffold` (working tree, F01 files uncommitted per `git status --short`)
- tooling: Node v22.19.0, pnpm 10.18.0 (matches pinned `packageManager`)
- QA test command: `node --test tests/f01/*.test.mjs` from repo root
- Result: **71 tests / 19 suites, 71 pass, 0 fail, 0 skipped, 0 todo** (duration ~20.7 s). Repo left clean (`git status --short` unchanged after run).

## Acceptance Evidence
| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F01-1 | `node --test tests/f01/*.test.mjs` (clean-clone test) + `pnpm install --frozen-lockfile` in clean copy | PASS | Clean-copy test passed: install exit 0, `node_modules` created, committed `pnpm-lock.yaml` byte-unchanged. Negative: adding `left-pad` to root `package.json` makes `pnpm install --frozen-lockfile` exit non-zero. Caveat: this is a working-tree copy, not a `git clone` of a commit — QA should repeat after the orchestrator commits F01. |
| AC-F01-2 | `pnpm lint`; QA negative test (clean-copy test) | PASS | Repo root: `> eslint .`, exit 0, no output. Clean copy: exit 0. Negative: temp `packages/shared/src/negative-lint.ts` with `export const bad: any = 1;` → lint exit 1, `@typescript-eslint/no-explicit-any`. |
| AC-F01-3 | `pnpm typecheck`; QA negative test (clean-copy test) | PASS | Repo root: `Scope: 6 of 7 workspace projects`, one `packages/<pkg> typecheck: Done` per package (agent, coach-engine, fitness, planner, shared, storage), exit 0. Clean copy asserts 6/6 `Done` lines. Negative: temp `packages/shared/src/negative-type.ts` with `export const bad: number = "not a number";` → exit non-zero, `TS2322`. |
| AC-F01-4 | `pnpm test`; clean-copy test + no-project boundary test | PASS | Repo root: `Test Files  6 passed (6)` / `Tests  6 passed (6)` across `packages/{planner,coach-engine,shared,fitness,storage,agent}`. Boundary: with `packages/` moved aside, `pnpm test` exits non-zero with `No projects were found` / Startup Error. |
| AC-F01-5 | `pnpm format:check`; clean-copy test incl. docs markdown probe | PASS | Repo root: `Checking formatting...` / `All matched files use Prettier code style!`, exit 0. Clean copy: probe `docs/negative-format-probe.md` (badly formatted) → `prettier --check` exit 0 and `format:check` exit 0 (docs markdown ignored). Negative: unformatted `packages/shared/src/negative-format.ts` → `format:check` exit non-zero naming the file. |
| AC-F01-6 | Static contract tests + directory listing | PASS | `packages/` contains exactly `agent`, `coach-engine`, `fitness`, `planner`, `shared`, `storage`; `db/migrations/README.md` present (`find db -type f` → only `db/migrations/README.md`). `tests/f01/scope-boundary.test.mjs` suite passed. |
| AC-F01-7 | `tests/f01/workspace-contract.test.mjs` (REQ-F01-8) + `find db -name '*.sql'` | PASS | `db/migrations/README.md` names `` `users` ``, `` `sessions` ``, `` `public_templates` `` and states "Phase 1 contains no SQL migrations"; `find db -name '*.sql'` returns nothing. |
| AC-F01-8 | `tests/f01/workspace-contract.test.mjs` (REQ-F01-10) | PASS | Root devDependencies ⊆ DR-06 allowlist (`typescript`, `eslint`, `@eslint/js`, `typescript-eslint`, `prettier`, `vitest`, `@vitest/coverage-v8`); all six package `package.json` declare no dependencies; lockfile importers parse to allowlisted names only and all six `packages/*` importers are `{}`. |
| AC-F01-9 | `tests/f01/workspace-contract.test.mjs` (REQ-F01-9) + `git check-ignore` | PASS | `.gitignore` lists all REQ-F01-9 entries; `git check-ignore` returns 0 for `node_modules/x`, `dist/x`, `coverage/x`, `.wrangler/x`, `.env`, `.env.local`, `.env.production`, `.dev.vars`, `foo.local`, `.DS_Store`, and non-zero for `packages/shared/src/index.ts`. No `.env*`/`.dev.vars`/`dist`/`coverage`/`.wrangler` in working tree. |
| REQ-F01-1..11 static contracts | `tests/f01/workspace-contract.test.mjs` + `scope-boundary.test.mjs` | PASS | All 71 tests pass, including exact root script names+bodies, `tsconfig.base.json` strict flags, eslint ignore list + `no-explicit-any` error, prettier ignore list + `.editorconfig`, vitest `environment: 'node'` + `packages/*`/`apps/*` discovery (probe `apps/probe` test picked up → 7 files passed), placeholder package manifest/tsconfig/`src` shape, DR-06 allowlist, no secrets in F01 files. |

### Root command re-run (reproduced independently by QA at repo root)
| Command | Result | Last output lines |
|---|---|---|
| `pnpm lint` | PASS (exit 0) | `> eslint .` (no findings) |
| `pnpm typecheck` | PASS (exit 0) | `Scope: 6 of 7 workspace projects` … `packages/storage typecheck: Done` (all 6 `Done`) |
| `pnpm test` | PASS (exit 0) | `Test Files  6 passed (6)` / `Tests  6 passed (6)` |
| `pnpm format:check` | PASS (exit 0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) | `> pnpm -r --if-present run build` / `Scope: 6 of 7 workspace projects` — no package has a build script yet, so no build output (not build evidence, per card Risks) |

## Extra Checks
- security/XSS: no UI/rendering surface. Secret-pattern scan over all F01 deliverable files passed (no `API_KEY`/`SECRET`/`PASSWORD`/private key/emails). `.gitignore` verified via `git check-ignore`. Root `deploy:*` scripts were **not** executed (owner-only).
- offline/375 px: not applicable (no UI).
- privacy invariants: no server/storage code in F01; `db/migrations/README.md` three-table rule verified (documentation only).
- regression: F01 is the first feature of phase 01; no earlier phases to regress. Full root command set re-run green at repo root.
- worktree hygiene: `git status --short` before and after QA run identical (no test artifacts created in repo; clean-copy work done in OS temp dir).

### Dev-flagged gap independently reproduced (isolated copy in scratchpad, production untouched)
In a scratch copy of the tree, deleted `scripts.typecheck` from `packages/shared/package.json` and ran `pnpm typecheck`:
- Observed: **exit 0**, output lists only `agent`, `coach-engine`, `fitness`, `planner`, `storage` (`packages/shared` silently skipped, no error/warning).
- This contradicts the card's "Required Test Coverage / failure modes" item ("`pnpm typecheck` fails if a package omits its `typecheck` script (verify the script fails loudly rather than skipping)").
- The root script body `pnpm -r run typecheck` is fixed by `plan.md` §Root scripts, and pnpm 10.18 has no inverse of `--if-present` for recursive runs, so it can't be fixed inside F01 without a PM script-contract change.
- Severity: **minor** — AC-F01-3 itself is met (all six packages currently define `typecheck` and are checked, verified one `Done` per package). Impact is future-regression detection only; a package added later without a `typecheck` script would silently go unchecked.

## Defects
| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| D-01-F01-1 | minor | F01 card "Required Test Coverage / failure modes"; REQ/AC-F01-3 unaffected | In an isolated copy, remove `scripts.typecheck` from `packages/shared/package.json`; run `pnpm typecheck` at root | Expected: command fails loudly (non-zero) naming the package missing `typecheck`. Actual: exit 0, `packages/shared` silently skipped; only 5 packages type-checked. Root cause is the plan-fixed script body `pnpm -r run typecheck`; needs PM decision/backlog (e.g., assert all packages define `typecheck`, or switch to `tsc -b` project references). |
| D-01-F01-2 | minor | AC-F01-1 planned test "clean clone + pnpm install --frozen-lockfile" | Run `git clone` of branch `phase-01-scaffold` → F01 files are untracked, so clone cannot exercise F01 | Expected: committed F01 files installed from a fresh clone. Actual: F01 files exist only in working tree; QA clean-copy test copies the working tree instead. Note only — not a code defect; re-verify after orchestrator commits F01. |

No blocker or major defects.

## Verdict
PASS WITH NOTES
