# F01 — `packages/planner` skeleton, workspace links, `exports` keys, `PLANNER_LIMITS`

## Goal

Turn the `packages/planner` placeholder into a real pure package wired to
`@coach/shared` and `@coach/fitness`, with the frozen `PLANNER_LIMITS` vocabulary every later
Phase 4 feature reads, and retire the planner placeholder pins. No planning logic yet.

## Spec References

- `COACH_APP_BUILD_PLAN_V2.md` "Phase 3: Template engine and plan generator" (deliverables in
  `packages/planner`), §4.1 (reject unknown fields, files > 256 KB, strings > 500 chars; the eight
  pace tokens; the named functions `max`, `min`, `round`; `distanceKm` tokens), §4.2 (the four
  warning kinds), Appendix A/B.
- `AGENTS.md` Architecture Invariants (pure packages, zod at the boundary, strict TypeScript, units
  meters/seconds/seconds-per-km, no new dependency without a PM record).
- `docs/reports/decisions.md` **DR-49** (this feature's dependency record + the pre-authorized QA
  adaptations), DR-50, DR-51, DR-17, DR-37.

## Requirements

- REQ-F01-1: `packages/planner/package.json` declares **exactly** two runtime dependencies,
  `"@coach/shared": "workspace:*"` and `"@coach/fitness": "workspace:*"`, and no
  `devDependencies`, `peerDependencies` or `optionalDependencies`. **No `zod` declaration** — the
  planner validates through the shared schemas (`templateSchema`, `planSchema`) and never imports
  `zod` directly.
- REQ-F01-2: `packages/shared/package.json` and `packages/fitness/package.json` each gain **one
  additive key only**: `"exports": { ".": "./src/index.ts" }` so a workspace consumer resolves the
  package under `moduleResolution: Bundler`. Nothing else in those manifests changes (no
  `dependencies`, no `scripts`, no `version`, no `main`). If `pnpm typecheck` rejects the `exports`
  target, the developer **stops and reports** — no `paths` mapping in `tsconfig.base.json`, no
  `packages/shared/src` change, no second attempt form.
- REQ-F01-3: `pnpm install` is run once and the resulting `pnpm-lock.yaml` is committed. The only
  lockfile change is the `packages/planner` importer (the two `link:` workspace entries) plus the
  workspace link resolution; no external package version changes.
- REQ-F01-4: `packages/planner/src/config.ts` exports the single deep-frozen `PLANNER_LIMITS`
  object (typed `PlannerLimits`) with exactly these keys: `maxTemplateBytes: 262_144`,
  `maxStringLength: 500`, `maxExpressionDepth: 8`, `maxPaceOffsetSeconds: 600`,
  `paceTokens` (the eight §4.1 tokens, in the §4.1 order: `easy_slow`, `easy_fast`, `threshold`,
  `interval`, `rep`, `marathon`, `goal`, `current_race`), `expressionFunctions` (`max`, `min`,
  `round`), `expressionVariables` (`longestRecentRunKm`, `avgWeeklyKm4w`, `runsPerWeek`,
  `experienceMonths`), `distanceTokens` (`fill`, `progress`, `progress-`), `warningCodes`
  (`compressed_plan`, `stale_fitness`, `long_run_share_above_limit`, `volume_ramp_unreachable`),
  `planPhases` (`base`, `build`, `peak`, `taper`). Frozen at every level; no other module
  re-declares these literals.
- REQ-F01-5: `packages/planner/src/index.ts` is a barrel of relative re-exports only:
  `PACKAGE_NAME` is retired, no `import` line, no `@coach/`, `zod` or `node:` specifier. At F01 it
  re-exports `PLANNER_LIMITS` and the `PlannerLimits` type from `./config`.
- REQ-F01-6: `packages/planner/src/index.test.ts` becomes the barrel test (imports from `./index`,
  asserts `PLANNER_LIMITS` identity, asserts `PACKAGE_NAME` is absent with `toBe(false)`), and
  `packages/planner/src/config.test.ts` pins the frozen object (deep freeze, exact key set, exact
  values, no mutation leaks).
- REQ-F01-7: Purity: nothing in `packages/planner/src` reads a clock, uses `Math.random`, `eval`,
  `new Function`, `console.`, I/O or a `node:` builtin; imports are `@coach/shared`, `@coach/fitness`,
  relative modules, plus `vitest` in test files only. No `any` unless commented.
- REQ-F01-8: `packages/planner/tsconfig.json` stays unchanged (`extends ../../tsconfig.base.json`,
  `noEmit`, `include: ["src"]`).

## Scope In

- The three manifest edits (`packages/planner/package.json`, the additive `exports` key in
  `packages/shared/package.json` and `packages/fitness/package.json`), `pnpm-lock.yaml`,
  `packages/planner/src/config.ts`, `config.test.ts`, `index.ts`, `index.test.ts`.

## Scope Out

- Any parser, generator, diff or template file (F02–F06), `templates/**` (F05), `README.md` (F07).
- Any change to `packages/shared/src/**`, `packages/fitness/src/**`, root configs, root scripts,
  `apps/**`, or any `tests/**` file (developer never edits tests).

## Interface Contract

```ts
export interface PlannerLimits {
  readonly maxTemplateBytes: number;        // 262_144
  readonly maxStringLength: number;         // 500
  readonly maxExpressionDepth: number;      // 8
  readonly maxPaceOffsetSeconds: number;    // 600
  readonly paceTokens: readonly string[];
  readonly expressionFunctions: readonly string[];
  readonly expressionVariables: readonly string[];
  readonly distanceTokens: readonly string[];
  readonly warningCodes: readonly string[];
  readonly planPhases: readonly string[];
}
export const PLANNER_LIMITS: PlannerLimits;  // deep-frozen
```

## Allowed Files

Developer:

- `packages/planner/package.json`
- `packages/planner/src/config.ts`, `packages/planner/src/config.test.ts`
- `packages/planner/src/index.ts`, `packages/planner/src/index.test.ts`
- `packages/shared/package.json` (**one additive key: `exports`**)
- `packages/fitness/package.json` (**one additive key: `exports`**)
- `pnpm-lock.yaml` (from `pnpm install` only)
- `docs/reports/phase-04/features/F01-planner-skeleton-and-workspace-links-dev-report.md`

**QA-only (pre-authorized, DR-49 §C — the developer must not edit these).** All four are
**scoping-only, additive or exact-set extensions, stricter than before; nothing deleted, skipped,
focused or lowered**:

- `tests/f01/lib.mjs` — `DR14_PACKAGE_DEPS` gains `planner: ['@coach/shared', '@coach/fitness']`
  (workspace links only); the allowlist map stays a per-importer membership check.
- `tests/f01/workspace-contract.test.mjs` — the `packages/planner` placeholder block retires and is
  replaced by a **positive pinning** block (same shape as the `packages/fitness` block): manifest
  name/private/type/typecheck-script, **exactly** `dependencies` `{ '@coach/shared':
  'workspace:*', '@coach/fitness': 'workspace:*' }` and no dev/peer/optional field, tsconfig
  contract, barrel relative-re-export rule (type-aware regex, `PACKAGE_NAME` absent), and the
  **exact flat `src` set** (at F01 exactly `config.test.ts`, `config.ts`, `index.test.ts`,
  `index.ts`; each later Phase 4 feature extends it additively, see DR-51).
- `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs` —
  `DEPENDENCY_FREE_PACKAGES` loses `planner` (four remain), the allowlist map gains
  `planner: ['@coach/shared', '@coach/fitness']`, the "other five packages have empty lockfile
  importers" test becomes four, and the `packages/shared` exact key list
  (`['dependencies','name','private','scripts','type','version']`) gains `'exports'`.
- `tests/f04/dependency-contract.test.mjs` — `PACKAGE_IMPORTER_DEPS` gains
  `'packages/planner': ['@coach/shared', '@coach/fitness']`; the per-importer membership check, the
  `apps/web`/`apps/api` branches and the `FORBIDDEN` list stay byte-identical.

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F01-1 | The planner resolves and typechecks against both workspace packages: `pnpm typecheck` prints **8** `Done` and `pnpm test` is green ×4 `NODE_ENV` | `pnpm typecheck`, `pnpm test` |
| AC-F01-2 | No new external dependency: the `packages/planner` lockfile importer lists only the two `link:` workspace entries and declares no dev/optional dependency; `packages/planner/package.json` declares no `zod` and no other package | `pnpm install --frozen-lockfile` 0; `tests/f01`, `tests/f04` |
| AC-F01-3 | `packages/shared/package.json` and `packages/fitness/package.json` gain only `exports`; every other field byte-identical | `git diff` on the two manifests + `tests/f01`, `tests/phase-02` manifest guards |
| AC-F01-4 | `PLANNER_LIMITS` has exactly the **10** contracted keys (REQ-F01-4 / Interface Contract / DR-50 A4 — the 10-key enumeration is the contract; wording corrected 11 → 10 at the F01 gate, DR-52 C) with the contracted values and is deep-frozen (mutation leaks nothing) | `packages/planner/src/config.test.ts` |
| AC-F01-5 | The barrel re-exports `PLANNER_LIMITS` by identity from relative modules only; `PACKAGE_NAME` is absent | `packages/planner/src/index.test.ts` + `tests/f01` |
| AC-F01-6 | The planner placeholder pins are retired and replaced by positive pinning; `tests/f01`, `tests/f04` and the Phase 02 guard run are green with **zero `not ok`** | `tests/f01` **78/78** (measured after the DR-49 §C adaptations; pre-QA card figure 77), `tests/f04` **121/121**, `tests/phase-02` **265/265** |
| AC-F01-7 | Purity scan: no clock/randomness/`eval`/`Function`/`console.`/I/O/`node:` in `packages/planner/src`; no `any` | static scan in the colocated tests + QA |
| AC-F01-8 | No file outside the allowed list changed (`packages/shared/src`, `packages/fitness/src`, root scripts/configs untouched) | `git status --porcelain` review |

## Required Test Coverage

- happy path: manifest + lockfile contract, `PLANNER_LIMITS` read by a consumer.
- boundaries: exact key set, exact values, exact `src` file set; `exports` target exists.
- invalid input: none (no parser in this feature).
- failure modes: a forbidden dependency field or a stale lockfile fails closed (guard bite).
- security/XSS: no `eval`/`Function`, no HTML sink, no `dangerouslySetInnerHTML`.
- privacy invariants: no secrets, no network, no health data.
- offline / 375 px: not applicable (no UI).

## Risks / Notes

- The `exports` key is the only mechanism that lets `@coach/planner` resolve `@coach/shared` /
  `@coach/fitness` under `moduleResolution: Bundler`; both packages are private workspaces and no
  consumer imports them by deep path. Additive only, no `main`/`types` added.
- GitHub-facing QA guard pins for later features: `tests/f01/workspace-contract.test.mjs` exact
  `src` set grows **4 → …** by one pair per Phase 4 feature; every later card names it (DR-51).
- `tests/phase-03/f01…f06/**` are untouched: their fitness manifest assertions are per-field and
  their `packages/fitness: {}` importer regex still holds (the fitness manifest declares no
  dependency).
- Reversibility: dropping the two lines from `packages/planner/package.json` and the two `exports`
  keys restores the Phase 03 state exactly.
