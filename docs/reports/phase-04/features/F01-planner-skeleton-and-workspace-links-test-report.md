# F01 Test Report — `packages/planner` skeleton, workspace links, `exports` keys, `PLANNER_LIMITS`

## Scope

F01 (`docs/reports/phase-04/features/F01-planner-skeleton-and-workspace-links.md`), verified against
the phase-04 plan, DR-49 / DR-50 / DR-51 and the dev report
(`docs/reports/phase-04/features/F01-planner-skeleton-and-workspace-links-dev-report.md`).

QA deliverables (only files written by QA):

- Acceptance tests: `tests/phase-04/vitest.config.ts`,
  `tests/phase-04/f01-planner-skeleton-and-workspace-links/{helpers.ts, f01-manifest-and-exports.test.ts, f01-config-limits.test.ts, f01-barrel.test.ts, f01-package-and-purity.test.ts, f01-guard-bite.test.ts, fixtures/limits-positive-probe.ts, fixtures/limits-negative-probe.ts}`.
- Pre-authorized QA-only guard adaptations (DR-49 §C / card §"Allowed Files", scoping-only, no
  weakening): `tests/f01/lib.mjs`, `tests/f01/workspace-contract.test.mjs`,
  `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs`,
  `tests/f04/dependency-contract.test.mjs`.
- This report.

No production code, config, PM doc, memory-bank, `.openidea/` or taste file was edited by QA.

## Environment

- clean clone: no — branch `phase-04-planner` at `f5de866` with the uncommitted F01 working-tree
  changes (orchestrator commits after the gate). Clean-copy install/commands were exercised in a
  temp copy by `tests/f01/clean-clone.test.mjs` (passes).
- branch/commit: `phase-04-planner` / `f5de866` (+ F01 working tree)
- Node 20+ / pnpm 10.18.0 per root manifest; dependencies installed from the committed lockfile.

### Test-first note

All acceptance tests were written from the feature card, the Interface Contract and DR-49/50/51
before reading `packages/planner/src/*`. The implementation was already delivered in the working
tree when QA started (workflow order: dev build → QA verify), so the production acceptance tests
could not be observed red on a stub; instead the mutation/guard-bite suite
(`f01-guard-bite.test.ts`) proves the pins fail closed on **seven** simulated deviations in a temp
copy, and `f01-config-limits.test.ts` includes a negative `tsc` probe that fails when the readonly
contract is weakened. Failure evidence is recorded below.

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F01-1 (resolves/typechecks against both workspace packages; `pnpm typecheck` 8 Done; `pnpm test` ×4) | `pnpm typecheck`; `pnpm test` (unset, `development`, `test`, `production`); QA `f01-package-and-purity.test.ts` virtual-probe tests; `f01-manifest-and-exports.test.ts` link tests | PASS | `typecheck_done_count=8` (last: `packages/planner typecheck: Done`); each `pnpm test` run: `Test Files 57 passed (57)` / `Tests 1503 passed (1503)`; TS API resolves `@coach/shared` → realpath `packages/shared/src/index.ts`, `@coach/fitness` → `packages/fitness/src/index.ts`; strict program over a virtual `packages/planner/src/__qa_resolution_probe__.ts` importing both packages has `diagnostics = []`; `packages/planner/node_modules/@coach/{shared,fitness}` realpaths match the two packages |
| AC-F01-2 (no new external dependency; planner importer only two `link:` workspace entries, no dev/optional, no `zod`; frozen lockfile 0) | `pnpm install --frozen-lockfile`; QA `f01-manifest-and-exports.test.ts`; guard-bite mutations; `tests/f01`, `tests/f04` | PASS | install: `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 507ms`; QA asserts planner manifest keys `['dependencies','name','private','scripts','type','version']`, deps exactly `{'@coach/shared':'workspace:*','@coach/fitness':'workspace:*'}`, no dev/peer/optional, no `zod`; lockfile importer exact `{'@coach/fitness': {specifier:'workspace:*', version:'link:../fitness'}, '@coach/shared': {specifier:'workspace:*', version:'link:../shared'}}`; bite: adding a `zod` devDependency / extra dependency / extra src file / resurrected `PACKAGE_NAME` / dropped shared `exports` / external lockfile dep all produce `not ok` (guard exit ≠ 0); stale planner manifest fails `pnpm install --frozen-lockfile` with `ERR_PNPM_OUTDATED_LOCKFILE` |
| AC-F01-3 (shared/fitness gain only `exports`; every other field byte-identical) | `git diff -- packages/shared/package.json packages/fitness/package.json`; QA `f01-manifest-and-exports.test.ts`; phase-02 manifest guard | PASS | diffs are exactly `+ "exports": { ".": "./src/index.ts" }` in each manifest (3 added lines each, no other field changed); QA asserts exact key sets (`shared`: + `exports`, `fitness`: + `exports`), values (`version 0.0.0`, `private true`, `type module`, `scripts {typecheck}`, shared deps `{zod:'^4.6.7'}`), no `main`/`types`; exports target files exist |
| AC-F01-4 (`PLANNER_LIMITS` exact contracted keys/values, deep-frozen, mutation leaks nothing) | `f01-config-limits.test.ts` (13 tests incl. tsc probes); `packages/planner/src/config.test.ts` | PASS | `Object.keys` equals the 10 contracted keys; `toEqual(EXPECTED)` values (`262_144`, `500`, `8`, `600`, 8 pace tokens in §4.1 order, functions/variables/distance/warnings/phases); object + all six arrays `isFrozen`; scalar writes / push / pop / sort / splice / index / length / new key / `Object.assign` all throw `TypeError` with values unchanged; spread override leaks nothing; positive `tsc --strict` probe reads all ten fields and overrides; negative probe fails with `error TS` |
| AC-F01-5 (barrel re-exports `PLANNER_LIMITS` by identity from relative modules only; `PACKAGE_NAME` absent) | `f01-barrel.test.ts` (7 tests); `tests/f01/workspace-contract.test.mjs` planner positive pinning | PASS | `barrel.PLANNER_LIMITS === PLANNER_LIMITS`; `Object.keys(barrel).sort()` = `['PLANNER_LIMITS']`; `'PACKAGE_NAME' in barrel` false; source only `export { … } from './config'` / `export type { … } from './config'`, no `import`, no `zod`/`@coach/`/`node:`; guard block green |
| AC-F01-6 (placeholder pins retired & replaced by positive pinning; `tests/f01`, `tests/f04`, Phase 02 guards zero `not ok`) | `node --test tests/f01/*.test.mjs`; `node --test tests/f04/*.test.mjs`; `node --test $(find tests/phase-02 -name '*.test.mjs' \| sort)`; `pnpm vitest run --config tests/phase-02/vitest.config.ts`; guard-bite suite | PASS | `tests/f01`: `# tests 78 # pass 78 # fail 0`; `tests/f04`: `# tests 121 # pass 121 # fail 0`; phase-02 node: `# tests 265 # pass 265 # fail 0`; phase-02 vitest isolated: `Test Files 47 passed (47)` / `Tests 2371 passed (2371)`; bite baselines green and all 7 mutations fail closed |
| AC-F01-7 (purity scan: no clock/randomness/`eval`/`Function`/`console.`/I/O/`node:`; no uncommented `any`) | `f01-package-and-purity.test.ts` (13 tests) + source inspection | PASS | Scan of all four `packages/planner/src` files finds none of `Date.now`, `new Date`, `performance.now`, `Math.random`, `eval(`, `new Function`, `Function(`, `console.`, `node:` imports, `process.`, `require(`, `fetch(`, `XMLHttpRequest`, `dangerouslySetInnerHTML`, `innerHTML =`, storage/window/document; imports limited to relative, `@coach/shared`, `@coach/fitness` and `vitest` in colocated tests only; no `zod`/`dexie`/`hono`; no uncommented `any`; no `.only/.skip/.todo` in QA tests |
| AC-F01-8 (no file outside allowed list changed; shared/fitness `src`, root scripts/configs untouched) | QA `f01-package-and-purity.test.ts` git-status pin; `git status --porcelain`; `git diff --stat` | PASS | `git status --porcelain -- packages/shared/src packages/fitness/src apps tsconfig.base.json packages/planner/tsconfig.json package.json vitest.config.ts eslint.config.js pnpm-workspace.yaml` is empty; production changes are exactly `packages/{shared,fitness,planner}/package.json`, `packages/planner/src/{index.ts,index.test.ts,config.ts,config.test.ts}`, `pnpm-lock.yaml`; `packages/planner/tsconfig.json` exact `{extends, compilerOptions:{noEmit:true}, include:['src']}`; `tsconfig.base.json` has no `paths`/`baseUrl` |

## Adaptations and Rulings

- **N-01 — AC-F01-4 key count (rule by precedence, no defect).** AC-F01-4 says "the **11**
  contracted keys", but REQ-F01-4 ("exactly these keys"), the Interface Contract (10 fields) and
  DR-50 A4 all enumerate **10** named keys (`maxTemplateBytes`, `maxStringLength`,
  `maxExpressionDepth`, `maxPaceOffsetSeconds`, `paceTokens`, `expressionFunctions`,
  `expressionVariables`, `distanceTokens`, `warningCodes`, `planPhases`); no 11th key is defined
  anywhere in the card, plan or decisions record. The authoritative enumeration (REQ + Interface
  Contract + DR-50 A4) is the contract; the AC count is a wording slip. QA therefore pins the exact
  **10**-key set (an 11th invented key, a missing key, wrong value or freeze leak would fail). The
  delivered implementation satisfies the contract exactly — **no contract violation, no defect**.
  PM may correct the AC wording.
- **N-02 — Guard adaptation counts as measured.** The card's "measured" numbers were pre-QA
  (`tests/f01` 77, `tests/f04` 121, Phase 02 264). After the pre-authorized DR-49 §C adaptations the
  measured totals are `tests/f01` **78/78** and Phase 02 node **265/265** (`tests/f04` stays
  121/121): the retired planner placeholder block had 5 tests and the positive pinning replacement
  has 6, and Phase 02 gained one additive planner-importer positive pin. All changes are additive
  or exact-set extensions (stricter); nothing was deleted, skipped, focused or lowered. The
  Phase-02 lockfile membership check now accepts pnpm's optional quotes around scoped keys
  (`'@coach/shared'`), still requiring the exact allowlisted name at the dependency key position.
  No `tests/phase-02/f01` or f04 assertion outside the named DR-49 §C items changed.
- **N-03 — Dev report numbers reproduced.** Developer-reported `tests/f01` 72/77, `tests/f04`
  120/121, phase-02 6/9 failures were all in the four pre-authorized guard families; after QA's
  adaptations all four are green with zero `not ok`. Dev's `pnpm test` ×4 (57 files / 1503 tests),
  `pnpm typecheck` 8 Done, lint/format/build baseline were reproduced independently.
- **N-04 — Working-tree scope note.** `git status` also shows PM-owned
  `docs/reports/{backlog,decisions,status}.md`, `memory-bank/{activeContext,progress}.md`, new
  `docs/reports/phase-04/**` plus pre-existing `.openidea/` and modified
  `.commandcode/taste/taste.md`. None belongs to the F01 developer deliverable (card Allowed Files)
  and QA did not touch them; production-file diffs are exactly the F01 allowed list.

## Extra Checks

- security/XSS: no `eval`/`Function`, no HTML sink (`innerHTML`, `dangerouslySetInnerHTML`), no
  network (`fetch`, `XMLHttpRequest`), no `document`/`window`, no secrets in
  `packages/planner/src`; `PLANNER_LIMITS` is plain frozen data only.
- offline / 375 px: not applicable (no UI, no rendering, no storage in F01).
- privacy invariants: no server/storage/network in F01; no training/health data, tokens or secrets
  in any planner source or test; test inputs are synthetic constants only.
- Determinism: all QA tests use fixed paths/constants, no clock, no randomness, no network; the
  guard-bite copy runs only in the OS temp directory and restores/cleans up; no sleeps.
- Flakiness: QA suite run 3× (`pnpm vitest run --config tests/phase-04/vitest.config.ts`):
  run 1, 2, 3 all `Test Files 5 passed (5)` / `Tests 53 passed (53)` — 0 flakes.
- Regression (earlier phases, this branch):
  - `tests/phase-03` isolated `vitest run --config tests/phase-03/vitest.config.ts`:
    `Test Files 44 passed (44)` / `Tests 742 passed (742)`
  - `node --test tests/f06/*.test.mjs`: `# tests 56 # pass 56 # fail 0`
  - `node --test tests/f07/*.test.mjs`: `# tests 56 # pass 56 # fail 0`
  - `node --test tests/f05/*.test.mjs`: `# tests 89 # pass 88 # fail 1` — the single pre-existing
    `AC-F05-11` failure (`D-04-F01-01`), reproduced at HEAD; not caused by F01 and not in a QA-owned
    F01 file.
  - Root gates: `pnpm lint` exit 0; `pnpm format:check` `All matched files use Prettier code
    style!`; `pnpm install --frozen-lockfile` exit 0; `pnpm typecheck` 8 `Done`; `pnpm test` ×4
    57/1503; `pnpm build` matches the pinned baseline (`dist/index.html 0.57 kB`,
    `dist/assets/index-By-q5NCC.css 7.22 kB`, `dist/assets/index-CT6Zp-1k.js 348.14 kB`,
    `precache 7 entries (347.71 KiB)`).
- Guard adaptations diff (QA-only, pre-authorized): `tests/f01/lib.mjs` (allowlist map +
  `planner`), `tests/f01/workspace-contract.test.mjs` (planner placeholder → positive pinning,
  exact 4-file src pin, quote-tolerant lockfile key check), Phase 02 manifest guard (dependency-free
  list 5 → 4, planner allowlist + positive importer pin, shared exact keys + `exports`),
  `tests/f04/dependency-contract.test.mjs` (`PACKAGE_IMPORTER_DEPS` + `packages/planner`).

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| D-04-F01-01 | minor (pre-existing, not caused by F01; PM-owned doc/guard reconciliation) | `tests/f05/offline-manual.test.mjs` (`AC-F05-11`), `docs/reports/owner-actions.md` row `OA-03` | `node --test tests/f05/*.test.mjs` (on this branch, owner-actions.md unmodified from HEAD) | Expected: `OA-03` row matches `/pending/i` until the owner runs the offline check. Actual: row reads `**discharged — Phase 01 owner approval, 2026-12-15**`, so `AC-F05-11 manual offline check` is `not ok` (`# tests 89 # pass 88 # fail 1`). Reproduced at HEAD; outside F01's allowed files, so QA left it untouched for PM routing (fix doc or guard; backlog/PM decision). |

No blocker or major defects against F01 were found.

## Verdict

PASS WITH NOTES

- F01 acceptance criteria AC-F01-1 … AC-F01-8 all verified with measured evidence; zero `not ok`
  across `tests/f01` (78/78), `tests/f04` (121/121), Phase 02 node guards (265/265) and Phase 02
  Vitest (2371/2371), plus all root gates and build baseline.
- Notes: N-01 (AC-F01-4 "11" vs authoritative 10-key contract — implementation conforms to the
  contract), N-02 (adapted guard test counts measured), N-04 (PM/pre-existing working-tree files).
- One minor pre-existing out-of-scope defect recorded (`D-04-F01-01`, `tests/f05` 88/89) for PM
  routing.
