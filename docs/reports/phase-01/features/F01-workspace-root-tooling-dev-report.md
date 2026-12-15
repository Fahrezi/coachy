# F01 Developer Report

## Task
F01 — Workspace and root tooling

Resumed run: the previous developer run errored after writing the F01 files. This run
verified the partial work against every REQ/AC in `F01-workspace-root-tooling.md`,
re-ran the full command set (including a clean-clone simulation), and wrote this report.

**Verification outcome: no source change was required.** All 11 requirements and all 9
acceptance criteria of the card are met by the existing files. One card item in
"Required Test Coverage" (failure mode: `pnpm typecheck` must fail loudly when a package
omits its `typecheck` script) does **not** hold with the card-mandated command
`pnpm -r run typecheck` — see Known Gaps. It does not affect AC-F01-3.

## Files Changed
None in this run (verification-only). The feature deliverables below were created by the
previous run and were verified unchanged:

- `package.json`
- `pnpm-workspace.yaml`
- `tsconfig.base.json`
- `eslint.config.js`
- `.prettierrc.json`
- `.prettierignore`
- `.editorconfig`
- `vitest.config.ts`
- `.gitignore`
- `pnpm-lock.yaml`
- `packages/{shared,fitness,planner,coach-engine,agent,storage}/package.json`
- `packages/{shared,fitness,planner,coach-engine,agent,storage}/tsconfig.json`
- `packages/{shared,fitness,planner,coach-engine,agent,storage}/src/index.ts`
- `packages/{shared,fitness,planner,coach-engine,agent,storage}/src/index.test.ts`
- `db/migrations/README.md`

Report file (this run): `docs/reports/phase-01/features/F01-workspace-root-tooling-dev-report.md`.

No files outside the card's "Allowed Files" were touched. `.openidea/`,
`.commandcode/taste/taste.md`, PM docs, and QA areas were left untouched.

## How To Run
```sh
# from repo root, Node >= 20 and pnpm 10.18.0 (corepack)
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm format:check
pnpm build            # expected: exit 0, no package has a build script yet (see Risks)
```

## Tests Added
No new tests needed in this run. Existing colocated placeholder tests (one per package)
were verified as the F01 test surface:

- `packages/shared/src/index.test.ts` — asserts `PACKAGE_NAME === '@coach/shared'`
- `packages/fitness/src/index.test.ts` — asserts `PACKAGE_NAME === '@coach/fitness'`
- `packages/planner/src/index.test.ts` — asserts `PACKAGE_NAME === '@coach/planner'`
- `packages/coach-engine/src/index.test.ts` — asserts `PACKAGE_NAME === '@coach/coach-engine'`
- `packages/agent/src/index.test.ts` — asserts `PACKAGE_NAME === '@coach/agent'`
- `packages/storage/src/index.test.ts` — asserts `PACKAGE_NAME === '@coach/storage'`

No test was weakened, skipped, or focused. QA-owned paths (`tests/`, `e2e/`) were not touched.

## Commands Run

Environment: Node v22.19.0, pnpm 10.18.0 (matches pinned `packageManager`), macOS.
All commands run at repo root on branch `phase-01-scaffold`.

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Scope: all 7 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 347ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (exit 0) | `> eslint .` (no findings) |
| `pnpm typecheck` | PASS (exit 0) | `Scope: 6 of 7 workspace projects` … `packages/fitness typecheck: Done` / `packages/shared typecheck: Done` / `packages/storage typecheck: Done` |
| `pnpm test` | PASS (exit 0) | 6 lines `✓ \|packages/{fitness,coach-engine,storage,planner,agent,shared}\| src/index.test.ts (1 test)` / `Test Files  6 passed (6)` / `Tests  6 passed (6)` |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) | `> pnpm -r --if-present run build` / `Scope: 6 of 7 workspace projects` — no build scripts exist yet, so there is **no build output**; per card Risks this is not build evidence |

### Clean-clone simulation (AC-F01-1)
Copied the working tree to a scratch directory excluding `node_modules/`, `.git/`,
`.openidea/`, `.commandcode/`, `memory-bank/`, then from that clean copy:

| Command (clean copy) | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `+ prettier 3.10.3` / `+ typescript 5.9.3` / `+ typescript-eslint 8.76.0` / `+ vitest 3.2.7` / `Done in 896ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (exit 0) | `> eslint .` (no findings) |
| `pnpm typecheck` | PASS (exit 0) | `packages/shared typecheck: Done` / `packages/storage typecheck: Done` |
| `pnpm test` | PASS (exit 0) | `Test Files  6 passed (6)` / `Tests  6 passed (6)` |
| `pnpm format:check` | PASS (exit 0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) | `Scope: 6 of 7 workspace projects` (no build scripts yet) |

### Negative / failure-mode / contract checks (AC-F01-2, -3, -5, -8, and card coverage)
Temporary files were created, used, and deleted; `git status --short` after cleanup shows
no leftover artifacts and `packages/shared/src` contains only `index.ts` + `index.test.ts`.

| Check | Command | Observed |
|---|---|---|
| lint rejects `any` | temporary `packages/shared/src/negative-lint.ts` with `export const bad: any = 1;` then `pnpm lint` | exit 1 — `2:19 error Unexpected any. Specify a different type @typescript-eslint/no-explicit-any` / `✖ 1 problem (1 error, 0 warnings)` |
| typecheck rejects a type error | temporary `packages/shared/src/negative-type.ts` with `export const bad: number = 'not a number';` then `pnpm typecheck` | exit 2 — `packages/shared typecheck: src/negative-type.ts(1,14): error TS2322: Type 'string' is not assignable to type 'number'.` / `ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL @coach/shared@0.0.0 typecheck` |
| missing `typecheck` script | removed `scripts.typecheck` from `packages/shared/package.json`, then `pnpm typecheck` (file restored byte-identical; `diff` clean) | **exit 0 — package silently skipped** (see Known Gaps) |
| vitest cannot pass with zero projects | moved `packages/` aside in the clean copy, then `pnpm test` | exit 1 — `Startup Error` / `Error: No projects were found. Make sure your configuration is correct. The projects definition: [].` |
| prettier ignores docs/md/lockfile | `pnpm exec prettier --file-info <file>` | `docs/reports/phase-01/plan.md => { "ignored": true, ... }`, `memory-bank/activeContext.md => ignored: true`, `.commandcode/agents/developer.md => ignored: true`, `pnpm-lock.yaml => ignored: true`, `packages/shared/src/index.ts => ignored: false, inferredParser: typescript` |
| prettier check of a docs file | `pnpm exec prettier --check docs/reports/phase-01/plan.md` | exit 0, `All matched files use Prettier code style!` (file is ignored, therefore not formatted) |
| `.gitignore` rules effective | `git check-ignore -v node_modules/x dist/x coverage/x .wrangler/x .env .env.local .dev.vars foo.local .DS_Store` | all matched: `.gitignore:1 node_modules/`, `:2 dist/`, `:3 coverage/`, `:4 .wrangler/`, `:5 .env`, `:8 *.local` (`.env.local`), `:7 .dev.vars`, `:8 *.local`, `:9 .DS_Store` |
| no SQL in `db/migrations` | `find db/migrations -name '*.sql' \| wc -l` | `0` |
| workspace layout (AC-F01-6) | `ls -d packages/*/ db/migrations` | `db/migrations` + `packages/{agent,coach-engine,fitness,planner,shared,storage}/` |
| REQ/AC machine check | throwaway Node script (scratchpad, not committed) asserting workspace globs, all 11 root script names+bodies, all tsconfig flags, eslint ignores/rules, prettier ignores, vitest projects node env, all six package names/scripts/tsconfig/exports/no deps, DB README three-table rule + no `.sql`, `.gitignore` entries, DR-06 allowlist for every `package.json`, and absence of `apps/`/`scripts/` | `142/142 checks passed, 0 failed` |
| secret scan of F01 files | `grep -rInE '(API_KEY\|SECRET\|PASSWORD\|BEGIN .*PRIVATE KEY\|<email regex>)'` over all F01 files | `no matches` |

## Assumptions
- The card-mandated root command bodies in `plan.md` §Root scripts are treated as fixed
  (verified byte-for-byte); no script body was changed, including the
  `typecheck` body that produces the Known Gap below.
- `vitest.config.ts` discovers project dirs from `packages/*` and `apps/*` at runtime
  (`node:fs`). This is a root build-tool config, not a pure package, so filesystem use is
  acceptable; `apps/*` becomes a project automatically when F02/F03 add those directories.
  Once `apps/` exists, projects without test files are expected to contribute no files.
- `.prettierignore` additionally lists `.openidea/` (present in the working tree, not in
  REQ-F01-5). Harmless, keeps a local tool directory out of `format:check`; the required
  entries are all present.
- `packageManager` is pinned to `pnpm@10.18.0`, which matches the pnpm actually used here,
  so `--frozen-lockfile` needs no corepack download.
- AC-F01-1 was verified by copying the tree (all F01 files are still uncommitted, so
  `git clone` would not contain them). QA should repeat the clean-clone/commit-path check
  after the orchestrator commits F01.

## Known Gaps
1. **Failure mode not loud: `pnpm typecheck` silently skips a package without a
   `typecheck` script.** The card's Required Test Coverage asks to "verify the script fails
   loudly rather than skipping". Observed evidence: after deleting `scripts.typecheck`
   from `packages/shared/package.json`, `pnpm typecheck` (`pnpm -r run typecheck`) printed
   the other five packages and exited **0** with no error. pnpm 10.18 has no inverse of
   `--if-present` for recursive runs (`pnpm run --help` only offers
   `--if-present  Avoid exiting with a non-zero exit code when the script is undefined`),
   and the root `typecheck` body is fixed by `plan.md` §Root scripts, so this cannot be
   fixed inside F01 without changing the interface contract.
   - Impact: none on AC-F01-3 (all six packages currently define the script and are
     type-checked; the run prints one `typecheck$`/`Done` pair per package).
   - Options for PM: (a) accept and add a backlog note; (b) amend the script body in a
     later card to something that fails on a missing script (e.g. a workspace script that
     asserts six `typecheck` entries, or `tsc -b` with project references). A fix needs a
     PM decision plus a `scripts/` file or a different command, both outside F01's scope.
2. `pnpm build` legitimately produces no output at F01 (no package defines `build` yet).
   Exit code 0 is reported for completeness only; it is not build evidence (card Risks).
3. pnpm prints `Ignored build scripts: esbuild` on install. This is pnpm 10's default
   build-script policy; `vitest`/`vite` resolve esbuild's platform binary from optional
   dependencies, and lint/typecheck/test/format all run correctly. Approving build scripts
   (`pnpm approve-builds`) or adding `onlyBuiltDependencies` would change dependency
   build config, so it is left for a PM decision rather than done here.
4. `deploy:api` / `deploy:web` / `test:e2e` script bodies are present per contract but
   their targets do not exist yet (`apps/web`, `apps/api`, `scripts/test-e2e-placeholder.mjs`
   arrive in F02/F03/F07). Running them now would fail; none were run (deploy scripts are
   owner-only and must never be run by agents).

## Safety-Critical Code To Review
- No runtime logic, no parsers, no AI code, and no I/O code exist in F01 — nothing
  algorithmically safety-critical is introduced.
- Guardrail-adjacent surfaces QA should still confirm:
  - `.gitignore` (AC-F01-9) is the only thing preventing `.env`, `.env.*`, `.dev.vars`,
    `*.local`, `dist/`, `coverage/`, `.wrangler/` from being committed. Verified with
    `git check-ignore`; QA should re-check after the orchestrator commits.
  - `db/migrations/README.md` encodes the privacy boundary (only `users`, `sessions`,
    `public_templates`); it is documentation only, enforced later by QA/migrations review.
  - Root `deploy:api` / `deploy:web` scripts target owner-only deploys. They exist per
    contract but were not executed; agents must never run them.
  - `eslint.config.js` enforces `@typescript-eslint/no-explicit-any: 'error'` (negative test
    above), and `tsconfig.base.json` keeps `strict` on for every future package.
