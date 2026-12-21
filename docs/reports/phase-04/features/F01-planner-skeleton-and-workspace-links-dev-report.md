# F01 Developer Report

## Task

F01 — `packages/planner` skeleton, workspace links, `exports` keys, `PLANNER_LIMITS`
(card: `docs/reports/phase-04/features/F01-planner-skeleton-and-workspace-links.md`)

## Files Changed

- `packages/planner/package.json` — adds exactly `dependencies` `{ "@coach/shared": "workspace:*", "@coach/fitness": "workspace:*" }`; no dev/peer/optional field, no `zod`.
- `packages/planner/src/config.ts` (new) — `PlannerLimits` interface + deep-frozen `PLANNER_LIMITS` (10 contracted keys).
- `packages/planner/src/config.test.ts` (new) — colocated contract tests.
- `packages/planner/src/index.ts` — relative re-export barrel (`PLANNER_LIMITS` + type `PlannerLimits` from `./config`); `PACKAGE_NAME` retired, no `import`.
- `packages/planner/src/index.test.ts` — barrel test (identity, type, exact runtime surface, `PACKAGE_NAME` absent with `toBe(false)`).
- `packages/shared/package.json` — **one additive key only**: `"exports": { ".": "./src/index.ts" }`.
- `packages/fitness/package.json` — **one additive key only**: `"exports": { ".": "./src/index.ts" }`.
- `pnpm-lock.yaml` — only the `packages/planner` importer gained the two `link:` workspace entries (`+8 / −1` lines, no external version change).
- `docs/reports/phase-04/features/F01-planner-skeleton-and-workspace-links-dev-report.md` (this file).

Not touched: `packages/planner/tsconfig.json`, `packages/shared/src/**`, `packages/fitness/src/**`, root configs/scripts, `tests/**`, `templates/**`, `apps/**`.

## How To Run

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm format:check
pnpm build
# planner colocated tests only (from the repo root)
pnpm exec vitest run --project packages/planner
```

## Tests Added

- `packages/planner/src/config.test.ts` (15 tests): exact key set (10 keys, no eleventh), exact values, §4.1 pace-token order, numeric limits (`256 * 1024`, 500, 8, 600), no duplicates in any vocabulary, `expressionFunctions` = `max|min|round`, the four warning codes, the four phases, deep freeze (object + all six arrays), scalar reassignment throws `TypeError`, array `push`/`pop`/`sort`/`splice`/index-set throw, new key / `Object.assign` throw, spread copy override typed as `PlannerLimits` leaks nothing.
- `packages/planner/src/index.test.ts` (3 tests): barrel re-exports `PLANNER_LIMITS` by identity and frozen, `PlannerLimits` type usable by a consumer through `./index`, exact runtime surface `['PLANNER_LIMITS']`, `'PACKAGE_NAME' in barrel` → `toBe(false)`.

## Commands Run

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install` (once) | PASS exit 0 | `Scope: all 9 workspace projects` … `Done in 3.1s using pnpm v10.18.0`; lockfile diff `+8 / −1` = the `packages/planner` importer only (`'@coach/fitness'` / `'@coach/shared'`, `specifier: workspace:*`, `version: link:../…`) |
| `pnpm install --frozen-lockfile` | PASS exit 0 | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 481ms using pnpm v10.18.0` |
| `pnpm lint` | PASS exit 0 | no output (clean) |
| `pnpm typecheck` | PASS exit 0 | **8** `Done` lines; last: `packages/planner typecheck: Done` |
| `pnpm test` (`NODE_ENV` unset) | PASS | `Test Files 57 passed (57)` / `Tests 1503 passed (1503)`; `✓ \|packages/planner\| src/config.test.ts (15 tests)`, `✓ \|packages/planner\| src/index.test.ts (3 tests)` |
| `pnpm test` (`NODE_ENV=development`) | PASS | `Test Files 57 passed (57)` / `Tests 1503 passed (1503)` |
| `pnpm test` (`NODE_ENV=test`) | PASS | `Test Files 57 passed (57)` / `Tests 1503 passed (1503)` |
| `pnpm test` (`NODE_ENV=production`) | PASS | `Test Files 57 passed (57)` / `Tests 1503 passed (1503)` |
| `pnpm exec vitest run --project packages/planner` | PASS | `Test Files 2 passed (2)` / `Tests 18 passed (18)` (`config.test.ts` 15, `index.test.ts` 3) |
| `pnpm format:check` | PASS exit 0 | `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `dist/index.html 0.57 kB │ gzip: 0.34 kB`, `dist/assets/index-By-q5NCC.css 7.22 kB │ gzip: 2.29 kB`, `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB`, `dist/registerSW.js 0.13 kB`, `dist/manifest.webmanifest 0.43 kB`, `precache 7 entries (347.71 KiB)` — pinned baseline unchanged |
| `tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution Bundler --skipLibCheck packages/planner/.probe-resolution.ts` (throwaway probe, file deleted) | PASS exit 0 | file imported `templateSchema` from `@coach/shared` and `vdotFromResult` from `@coach/fitness`; probe file removed, `ls packages/planner` = `node_modules package.json src tsconfig.json` |
| `pnpm vitest run --config tests/phase-03/vitest.config.ts` (isolated) | PASS | `Test Files 44 passed (44)` / `Tests 742 passed (742)` (Phase 03 suite unaffected by the `exports` key) |
| `node --test tests/f02/*.test.mjs`, `f03`, `f06`, `f07` | PASS | 38/38, 76/76, 56/56, 56/56, zero `not ok` |

## Assumptions

1. **Card filename.** The assigned task named `F01-planner-skeleton-and-limits.md`; the card on disk (and the Allowed Files list) is `F01-planner-skeleton-and-workspace-links.md`. I implemented that card and used its dev-report path.
2. **Key count.** AC-F01-4 says "the **11** contracted keys"; REQ-F01-4 ("exactly these keys"), the card's Interface Contract and DR-50 A4 all list **10** keys (`maxTemplateBytes`, `maxStringLength`, `maxExpressionDepth`, `maxPaceOffsetSeconds`, `paceTokens`, `expressionFunctions`, `expressionVariables`, `distanceTokens`, `warningCodes`, `planPhases`). Implemented **10** (the named set, nothing invented); a test pins the exact 10-key set. AC wording looks like a counting slip — PM/QA to confirm.
3. **`exports` key position.** Added after `"scripts"` in both manifests; JSON object key order carries no semantics and `tests/f01` compares parsed objects / exact key sets.
4. **`PlannerLimits` array element types** stored as `readonly string[]` (Interface Contract) rather than string-literal unions, so a consumer may pass a spread override and still typecheck (DR-37/DR-50 A4 precedent).
5. **No source scan inside the colocated tests** — purity of `packages/planner/src` is pinned by QA (DR-27 B precedent); the developer test files only read `./config`/`./index`.

## Known Gaps

1. **Four QA-owned guard families are expectedly red until QA applies the DR-49 §C / card §"QA-only" pre-authorized adaptations** (developer must not edit `tests/**`; measured on the delivered tree, no test weakened by me):
   - `node --test tests/f01/*.test.mjs` → **72/77**, 5 `not ok` (`packages/planner` placeholder block: `package.json matches the interface contract`, `src/index.ts exports only PACKAGE_NAME…`, `src contains exactly index.ts and index.test.ts`; `REQ-F01-10` allowlist: manifest allowlist + lockfile importer). All in the two pre-authorized files `tests/f01/lib.mjs` (`DR14_PACKAGE_DEPS`) and `tests/f01/workspace-contract.test.mjs` (placeholder → positive pinning, exact 4-file `src` set).
   - `node --test tests/f04/*.test.mjs` → **120/121**, 1 `not ok` (`lockfile importers stay per-importer and inside the allowlist` — `PACKAGE_IMPORTER_DEPS` needs `'packages/planner': ['@coach/shared', '@coach/fitness']`).
   - `node --test tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs` → **6/9**, 3 `not ok` (`packages/shared` exact key list must gain `'exports'`; `DEPENDENCY_FREE_PACKAGES` must lose `planner`; lockfile importer `packages/planner` is no longer `{}`).
   - Full phase-02 `f0*` node run measuring the same: **209/212** (3 leaves above only).
2. **Pre-existing, unrelated to F01:** `node --test tests/f05/*.test.mjs` → **88/89**, 1 `not ok` (`AC-F05-11` — `docs/reports/owner-actions.md` row `OA-03` reads `**discharged — Phase 01 owner approval, 2026-12-15**`; the guard requires `/pending/i`). `owner-actions.md` is unmodified by me, so this is red at HEAD; PM-owned doc/guard, flagged only as an observation.
3. **`exports` target not exercised by `pnpm typecheck` at F01** (no planner module imports a workspace package until F02). Verified separately with a throwaway `tsc` probe (exit 0, file deleted) that `@coach/shared` / `@coach/fitness` resolve under `moduleResolution: Bundler` through `"exports": { ".": "./src/index.ts" }`. No `tsconfig.base.json` `paths` and no `packages/shared/src` change were needed.
4. `pnpm install` created `packages/planner/node_modules/@coach/{shared,fitness}` symlinks (gitignored, expected).

## Safety-Critical Code To Review

- **Flag for QA:** `packages/planner/src/config.ts` is the frozen vocabulary every later Phase 4 feature (pace-token parser, expression parser, `parseTemplate`, `generatePlan`) reads; a drift here would weaken the 256 KB / 500-char / depth-8 / ±600 s limits. Pinned by deep-freeze + exact-set + exact-value tests (AC-F01-4) and the identity barrel test (AC-F01-5).
- This feature contains **no parser/evaluator/rule logic**: no `eval`/`new Function`, no clock, no `Math.random`, no `console.`, no I/O, no `node:` import; no `any` (only `as unknown as` casts in tests to attempt mutation). No HTML sink, no network, no secrets, no health data.
