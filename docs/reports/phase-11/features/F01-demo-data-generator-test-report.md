# F01 — Deterministic demo-data generator — QA test report

**Verdict: PASS for F01** — all F01 acceptance, purity, pin and root gates are green. **No
production defect found.** Seven red assertions in six older cross-phase guard files remain outside
the DR-133 F01 pre-authorization; QA did not edit them and reports them for PM ruling (see
Findings). QA made only QA test/config/report changes; no production file, manifest, root config or
PM doc was touched.

## QA-owned changes made

### 1. Guard-bite self-test fixes (dev-flagged, QA-owned)

| File | Before → after | Bite preserved |
|---|---|---|
| `tests/phase-11/f01-demo-data-generator/f01-barrel-pins.test.mjs` | `BARREL_STATEMENT_GRAMMAR` accepts an optional trailing `;` (`…['"];?$`) | Existing semicolon-terminated barrel lines no longer false-fail; planted `import { z } from 'zod';` still fails the grammar (`false`) |
| `tests/phase-11/f01-demo-data-generator/f01-source-pins.test.mjs` | `FORBIDDEN_TOKENS` gains `[/\bfrom\s+['"]node:/, 'node: import']` | Guard-bite planted `import fs from 'node:fs';` is now caught; F01 production modules still report `[]` violations |

Both files now pass; neither assertion was lowered or removed.

### 2. Pre-authorized DR-133 C pins (exact / additive)

| Pin | Before → after |
|---|---|
| `tests/f01/workspace-contract.test.mjs` — top-level `readdirSync` array | `… 'date', 'domain', …` → adds `'demo'` |
| `tests/f01/workspace-contract.test.mjs` — exact recursive `packages/shared/src` set | **51 → 57** files (adds `demo/{generator,index,prng}.ts` + `demo/{generator,index,prng}.test.ts`) |
| `tests/f01/workspace-contract.test.mjs` — floor | `>= 51` → `>= 57` |
| `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — exact runtime surface | **103 → 107** symbols: adds `DEMO_SEED`, `DEMO_PROFILE`, `generateDemoData`, `demoDatasetCounts` via `PHASE11_F01_EXPORTS`; `it.each` now covers the four names in addition to `CONTRACTED_EXPORTS` |

`tests/phase-05/**` source pins: **no change needed** — all three phase-05 source scans pass
(114/114).

### 3. QA formatting + Phase 11 runner

- `prettier --write` applied to `tests/phase-11/f01-demo-data-generator/**`,
  `tests/phase-11/vitest.config.ts` and the two edited pin files; fixed the Prettier warning in
  `f01-shape-schema.acceptance.test.ts`. `pnpm format:check` is green.
- Added `tests/phase-11/vitest.config.ts` (QA-owned, DR-133 A): five `@coach/*` source barrel
  aliases (`shared`, `storage`, `fitness`, `planner`, `coach-engine`), `zod`, React/router/Testing
  Library to `apps/web/node_modules`, `NODE_ENV: 'test'`, `include: ['f*/**/*.test.ts',
  'f*/**/*.test.tsx']`. Root `vitest.config.ts` / `test` script untouched.

Pin diff excerpts (before → after):

```diff
- it('src contains only .ts files in the Phase 02 plan layout (F01 + … + F09 set, …)', () => {
+ it('src contains only .ts files in the Phase 02 plan layout (F01 + … + F09 + Phase 11 F01 set, …)', () => {
    assert.deepStrictEqual(readdirSync(join(pkgDir, 'src')).sort(), [
      'date',
+     'demo',
      'domain',
…
+     'demo/generator.test.ts', 'demo/generator.ts',
+     'demo/index.test.ts', 'demo/index.ts',
+     'demo/prng.test.ts', 'demo/prng.ts',
…
-  files.length >= 51,
+  files.length >= 57,
```

```diff
+ const PHASE11_F01_EXPORTS = ['DEMO_SEED', 'DEMO_PROFILE', 'generateDemoData', 'demoDatasetCounts'] as const;
- it.each(CONTRACTED_EXPORTS)('re-exports %s', (name) => {
+ it.each([...CONTRACTED_EXPORTS, ...PHASE11_F01_EXPORTS])('re-exports %s', (name) => {
…
        ...F09_EXPORTS,
+       ...PHASE11_F01_EXPORTS,
        'ULID_LENGTH',
```

## Commands and evidence

| Command | Result |
|---|---|
| `pnpm exec prettier --check tests/phase-11/f01-demo-data-generator/` | PASS — “All matched files use Prettier code style!” |
| F01 Vitest ×2 (`pnpm vitest run --config tests/phase-11/vitest.config.ts`) | PASS both runs — **7 files / 49 tests passed (49)** each; final confirmation rerun also 7/49 |
| F01 `node --test --test-concurrency=1 tests/phase-11/f01-demo-data-generator/*.test.mjs` ×2 | PASS both runs — **18 tests / 13 suites, 18 pass, 0 fail** each |
| `node --test --test-concurrency=1 tests/f01/workspace-contract.test.mjs tests/f01/scope-boundary.test.mjs` | PASS — **66 tests, 66 pass** |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` (all phase-02 suites) | PASS — **47 files / 2376 tests** |
| phase-02 f01 node pins (`f01-source-scan`, `f01-workspace-manifest`, `f01-vite-ignore-config`) | PASS — `f01-source-scan` has no failures (it is in the 180/186 run below); manifest + vite-ignore-config **27/27** |
| `node --test tests/phase-02/f0{1..9}*/f0*-source-scan.test.mjs` | **180/186 pass, 6 fail** (all reported in Findings) |
| phase-05 source scans (`f01`, `f02`, `f03`) | PASS — **114 tests, 114 pass** |
| `node --test tests/f04/dependency-contract.test.mjs` | PASS — **9/9** |
| `node --test tests/phase-06/f04-manual-entry-matching/f04-status-and-write-pins.test.mjs` | PASS — **4/4** |
| `node --test tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs` | **10/11 pass, 1 fail** (shared src count 51, reported in Findings) |
| `pnpm install --frozen-lockfile` | PASS — “Lockfile is up to date … Already up to date” |
| `pnpm lint` | PASS — exit 0 |
| `pnpm typecheck` | PASS — **8 `Done`**: `apps/api`, `apps/web`, `packages/{agent,coach-engine,fitness,planner,shared,storage}` |
| `env -u NODE_ENV pnpm test` | PASS — **175 files / 3045 tests** |
| `NODE_ENV=production pnpm test` | PASS — **175 files / 3045 tests** |
| `pnpm format:check` | PASS — “All matched files use Prettier code style!” |
| `pnpm build` | PASS — Vite `✓ built in 2.63s`, PWA `precache 8 entries (1301.46 KiB)`, existing chunk-size warning only |

Phase rules: **no mutation suite, no TZ matrix, no per-feature fresh clone**; `tests/f01/clean-clone.test.mjs`
was therefore not run.

## Findings

### Production defects

**None.** The F01 contract is exercised green end to end: 49/49 acceptance assertions, 18/18 static
node guards, 66/66 `tests/f01` workspace/scope checks, all phase-02 vitest suites (2376), phase-05
source scans (114), dependency contract (9) and the full root suite twice (175 files / 3045 tests).

### Open red cross-phase QA pins — outside DR-133 F01 pre-authorization (not edited; PM ruling needed)

DR-133 C pre-authorized only `tests/f01/workspace-contract.test.mjs` and
`tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` for F01. The following older
package-wide guards now also match the legitimate new consumer `packages/shared/src/demo/generator.ts`;
QA stopped and did not modify them:

| File | Failing assertion(s) | Cause observed |
|---|---|---|
| `tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs` | 2: “A/B/C template literal defined in exactly one module”; “`activityLapSchema` and `ActivityLap` declared only in activity.ts” | `demo/generator.ts`: `const TEMPLATE_ORDER: readonly StrengthTemplate[] = ['A', 'B', 'C']` and the REQ-F01-7 `activityLapSchema` import/validation reference |
| `tests/phase-02/f05-template-plan-session-schemas/f05-source-scan.test.mjs` | 1: “`'A' \| 'B' \| 'C'` literal still defined in exactly one module” | same `['A', 'B', 'C']` in `demo/generator.ts` |
| `tests/phase-02/f07-review-enums-and-translation/f07-source-scan.test.mjs` | 1: “A/B/C template literal still defined only in domain/strength.ts” | same literal in `demo/generator.ts` |
| `tests/phase-02/f08-review-config-pain-late-helpers/f08-source-scan.test.mjs` | 1: “escalating character/effect ids appear only in F07 id lists and pain.ts” | `demo/generator.ts:503` pain entry `character: 'sharp'` (contracted R08/R11/R15 scenario) |
| `tests/phase-02/f09-review-schemas/f09-source-scan.test.mjs` | 1: “escalating pain ids stay in review/enums.ts and review/pain.ts only” | same `'sharp'` in `demo/generator.ts` |
| `tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs` | 1: “adds no export symbol and no file under packages/shared/src” — `57 !== 51` | expected F01 file count, not re-pinned for Phase 11 F01 |

These are guard-scope re-pins (single-definition regexes written before `demo/` existed), not
production-behavior defects: the generator must validate through `activityLapSchema` and must emit
the contracted synthetic template/pain values. Per DR-133 C “a red pin outside this list: QA stops
and reports; PM rules”; DR-133 D keeps the cross-phase re-pin pass for phase end. Recommended PM
ruling: authorize the phase-end re-pin (or a scoped F01 exception) rather than change production
data. Total: **7 failing assertions in 6 files**, all listed above.

## Scope / assumptions

- QA only touched `tests/phase-11/**`, the two DR-133 C pin files, and this report.
- `tests/phase-11/vitest.config.ts` was added because DR-133 A names it and the runner was absent
  from the tree (the dev report noted the same); no root config change.
- Historical feature-time assertions (e.g. `tests/phase-04/f01` clean-vs-HEAD snapshot) are not
  applicable beyond their own phase and were not counted as affected F01 pins.
- No `.openidea`/taste edits, no git writes, no deploy, no secrets.
