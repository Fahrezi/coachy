# F01 — Workspace and root tooling

## Goal
Create the pnpm workspace skeleton and root tooling so every later package and app has a
home, one lint/typecheck/test entry point, and pinned toolchain rules. Also create the six
placeholder logic packages and `db/migrations` so the roadmap repo layout exists from day
one, with no real product logic yet.

## Spec References
- `COACH_APP_BUILD_PLAN_V2.md` "Phase 0: Scaffold" prompt (pnpm workspace, packages list,
  eslint, prettier, vitest, scripts).
- `COACH_APP_BUILD_PLAN_V2.md` Section 2 "Repo layout (pnpm workspace)".
- `COACH_APP_CLINE_PLAYBOOK.md` Section 7.2 "Step 1".
- `docs/reports/decisions.md` DR-06 (approved dependencies), DR-07 (Phase 1 defaults).
- `docs/reports/phase-01/plan.md` §Interface Contracts.

## Requirements
- REQ-F01-1: `pnpm-workspace.yaml` declares packages `apps/*` and `packages/*`.
- REQ-F01-2: Root `package.json` is `"private": true`, `"type": "module"`, pins
  `packageManager` (pnpm), declares `engines.node` `>=20`, and defines exactly the scripts
  in `plan.md` §Root scripts: `dev`, `dev:web`, `dev:api`, `build`, `test`, `lint`,
  `typecheck`, `format:check`, `deploy:api`, `deploy:web`, `test:e2e`.
- REQ-F01-3: `tsconfig.base.json` sets `strict: true`, `noUnusedLocals`,
  `noUnusedParameters`, `noFallthroughCasesInSwitch`, `forceConsistentCasingInFileNames`,
  `module`/`moduleResolution` for bundlers, `target` ES2022, `jsx: react-jsx`,
  `isolatedModules`, `skipLibCheck`, `noEmit: true`.
- REQ-F01-4: `eslint.config.js` (flat config, eslint + typescript-eslint recommended) with
  `@typescript-eslint/no-explicit-any: 'error'`, ignoring `dist/`, `.wrangler/`,
  `coverage/`, `node_modules/`, `docs/`, `memory-bank/`, `.commandcode/`.
- REQ-F01-5: `.prettierrc.json`, `.prettierignore` (must ignore `docs/`, `memory-bank/`,
  `.commandcode/`, `*.md`, `pnpm-lock.yaml`, `dist/`, `.wrangler/`, `coverage/`), and
  `.editorconfig`.
- REQ-F01-6: Root `vitest.config.ts` runs all workspace tests through Vitest projects
  covering `packages/*` (and `apps/*` once they exist), default environment `node`.
- REQ-F01-7: Create `packages/shared`, `packages/fitness`, `packages/planner`,
  `packages/coach-engine`, `packages/agent`, `packages/storage`, each with:
  `package.json` (`name` per `plan.md`, `private: true`, `type: module`, `typecheck` script),
  `tsconfig.json` extending the base, `src/index.ts` exporting
  `export const PACKAGE_NAME = '<@coach/name>'`, and colocated `src/index.test.ts` asserting
  it. No other exports and no imports between packages.
- REQ-F01-8: `db/migrations/README.md` records that later migrations may only create
  `users`, `sessions`, `public_templates` (Build Plan v2 Section 2) and that Phase 1
  contains no SQL migrations.
- REQ-F01-9: `.gitignore` covers `node_modules/`, `dist/`, `coverage/`, `.wrangler/`,
  `.env`, `.env.*`, `.dev.vars`, `*.local`, `.DS_Store`.
- REQ-F01-10: Dependencies limited to the DR-06 allowlist; no runtime dependency is added to
  the root or to the placeholder packages.
- REQ-F01-11: No app code, no `apps/` directory, no `scripts/` directory, no docs edits.

## Scope In
- Root config files and lockfile.
- Six placeholder packages and `db/migrations/README.md`.

## Scope Out
- `apps/web` and `apps/api` (F02, F03).
- Any schemas, fitness, planner, engine, agent, or storage logic (later phases).
- CI workflows, hooks, release config, `.env.example`.
- `scripts/test-e2e-placeholder.mjs` (F07).

## Interface Contract
- Package names: `@coach/shared`, `@coach/fitness`, `@coach/planner`,
  `@coach/coach-engine`, `@coach/agent`, `@coach/storage`.
- Root scripts exactly as in `plan.md` §Root scripts (script bodies may be adjusted by the
  later card that needs them, but names and default commands stay).
- Every placeholder package exports `PACKAGE_NAME: string` and a `typecheck` script
  `tsc --noEmit`.
- `pnpm test` from the root is the canonical test command; `pnpm typecheck` runs
  `pnpm -r run typecheck`.

## Allowed Files
- `package.json`
- `pnpm-workspace.yaml`
- `tsconfig.base.json`
- `eslint.config.js` (or `eslint.config.mjs`)
- `.prettierrc.json`
- `.prettierignore`
- `.editorconfig`
- `vitest.config.ts`
- `.gitignore`
- `pnpm-lock.yaml`
- `packages/shared/package.json`, `packages/shared/tsconfig.json`, `packages/shared/src/index.ts`, `packages/shared/src/index.test.ts`
- `packages/fitness/package.json`, `packages/fitness/tsconfig.json`, `packages/fitness/src/index.ts`, `packages/fitness/src/index.test.ts`
- `packages/planner/package.json`, `packages/planner/tsconfig.json`, `packages/planner/src/index.ts`, `packages/planner/src/index.test.ts`
- `packages/coach-engine/package.json`, `packages/coach-engine/tsconfig.json`, `packages/coach-engine/src/index.ts`, `packages/coach-engine/src/index.test.ts`
- `packages/agent/package.json`, `packages/agent/tsconfig.json`, `packages/agent/src/index.ts`, `packages/agent/src/index.test.ts`
- `packages/storage/package.json`, `packages/storage/tsconfig.json`, `packages/storage/src/index.ts`, `packages/storage/src/index.test.ts`
- `db/migrations/README.md`

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F01-1 | `pnpm install` succeeds from a clean clone with the committed lockfile | clean clone + `pnpm install --frozen-lockfile` |
| AC-F01-2 | `pnpm lint` exits 0 with no errors or warnings-as-errors | `pnpm lint`; QA negative test: a file with `any` fails lint |
| AC-F01-3 | `pnpm typecheck` exits 0 for all six packages | `pnpm typecheck`; QA negative test: deliberate type error fails |
| AC-F01-4 | `pnpm test` exits 0 and runs one test file per placeholder package (6 files) | `pnpm test` output shows 6 files / 6 tests passed |
| AC-F01-5 | `pnpm format:check` exits 0 and does not touch `docs/` or `*.md` | `pnpm format:check`; `pnpm exec prettier --check docs/reports/phase-01/plan.md` reports ignored |
| AC-F01-6 | Workspace contains `packages/{shared,fitness,planner,coach-engine,agent,storage}` and `db/migrations` | directory listing |
| AC-F01-7 | `db/migrations` contains no `.sql` files and its README states the three-table rule | file listing + README content test |
| AC-F01-8 | No dependency outside the DR-06 allowlist appears in any `package.json` | QA script reads all `package.json` files and checks names |
| AC-F01-9 | `.gitignore` covers every path in REQ-F01-9 (no build output, secrets, or `.wrangler` committable) | QA grep of `.gitignore` + `git status --short` after a build |

## Required Test Coverage
- happy path: fresh install, lint, typecheck, and the six placeholder tests run green.
- boundaries: `pnpm typecheck` recurses into all six packages; an empty package count cannot
  pass silently (vitest reports the file list).
- invalid input: lint rejects `any`; typecheck rejects a type error (QA negative checks,
  reverted before handoff; QA keeps its own copies under `tests/`).
- failure modes: `pnpm typecheck` fails if a package omits its `typecheck` script (verify the
  script fails loudly rather than skipping).
- security: `.gitignore` prevents `.env`/`.dev.vars`/build output from being committed; no
  secrets or credentials in any file.
- offline/375 px: not applicable (no UI).
- privacy invariants: not applicable (no server or storage code).
- dependency check: all package.json dependencies are on the DR-06 allowlist.

## Risks / Notes
- `pnpm install` needs registry access; offline install blocks the phase (owner action).
- `pnpm -r --if-present run build` legitimately produces no output at F01 because no package
  has a `build` script yet. Do not present that as build evidence.
- Keep placeholders minimal; Phase 2+ replaces `src/index.ts` in each package.
- Pin exact versions in `package.json` only as normal ranges; do not add libraries beyond
  DR-06 without a PM record.
