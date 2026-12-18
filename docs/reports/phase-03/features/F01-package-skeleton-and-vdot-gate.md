# F01 Gate

- Result: **ACCEPT**
- Rework loop: **0**
- Feature: F01 — `packages/fitness` skeleton, the single `FITNESS_CONFIG` object, `vdotFromResult`
  (`docs/reports/phase-03/features/F01-package-skeleton-and-vdot.md`, REQ-F01-1 … REQ-F01-8,
  AC-F01-1 … AC-F01-9)
- Evidence checked: dev report (`…-dev-report.md`), QA test report (`…-test-report.md`) including
  the AC table, the independent-recomputation table, the `NODE_ENV` × `TZ` matrix, the 19 mutation
  controls and the QA-run root-gate command table; PM arithmetic and guard-diff review.
- Open defects: **none** (0 blocker / 0 major / 0 minor; QA verdict **PASS WITH NOTES**)
- Next: **F02** — `equivalentTime` (`features/F02-equivalent-time.md`)

## 1. Decision

ACCEPT at rework loop 0. All nine acceptance criteria pass on QA-produced evidence; no acceptance
criterion was reinterpreted, no tolerance widened, no assertion lowered. The developer stayed inside
the F01 Allowed Files (only `packages/fitness/src/{config,vdot,index}{,.test}.ts` + the dev report);
`packages/fitness/package.json`, `tsconfig.json`, `pnpm-lock.yaml`, every root config and every
`tests/**` file are untouched by the developer (QA-confirmed).

| AC | Verdict | Evidence excerpt (QA-run) |
|---|---|---|
| AC-F01-1 | PASS | `vdotFromResult(21097.5, 8542)` = `29.72477198378049`, delta **0.0048** ≤ 0.05; asserted not rounded |
| AC-F01-2 | PASS | `vdotFromResult(42195, 14400)` = `37.904316180851566`, delta **0.0043** ≤ 0.05; not rounded |
| AC-F01-3 | PASS | 8-row table vs an independent Python §3.2 implementation (incl. `5000/1500` → `38.30936290766015`, `5000/1800` → `30.82197992450007`, `10000/2400` → `51.9440826680247`, `10000/3600` → `32.28038976120979`, `400/60` → `68.866154394533`, `42195/21600` → `22.684617560817305` exp-underflow row), all ±0.05 |
| AC-F01-4 | PASS | 5 faster times at 5 km and 5 longer distances at 3600 s, strict `toBeGreaterThan` only |
| AC-F01-5 | PASS | `Object.keys` = the 15 contracted keys, `toEqual(EXPECTED)`; `Object.isFrozen` true on the object and both arrays; 7 mutation attempts throw `TypeError` and leave values intact; 10 threshold patterns match `config.ts` as code and **nothing** in `index.ts`/`vdot.ts` |
| AC-F01-6 | PASS | 15-row rejection matrix + 8 non-numeric casts + `-0` in both positions → `RangeError` naming argument and value (`/distance_m\|time_s/`, `/200001/`, `/604801/`, `/NaN/`, `/Infinity/`), `not.toBeInstanceOf(TypeError)`; 56-cell accepted grid finite only; ceilings inclusive and **not clamped** (`200000/604800` → `-1.1785344230284696`) |
| AC-F01-7 | PASS | 23-pattern purity scan over every `packages/fitness/src` file with synthetic bite samples; config + 5 VDOT values **byte-identical** in all **8** `NODE_ENV` (unset/development/test/production) × `TZ` (`UTC`/`Asia/Jakarta`) child processes, child echoing its own TZ/`NODE_ENV` so the matrix cannot go vacuous |
| AC-F01-8 | PASS | no `dependencies`/`devDependencies`/`peerDependencies`/`optionalDependencies`; `tsconfig.json` deep-equals `{extends, noEmit, include:['src']}`; barrel = relative re-exports of `./config` + `./vdot`, no `import`, no `PACKAGE_NAME`; `src` = exactly 6 flat files; every specifier relative; lockfile importer `packages/fitness: {}`; runtime surface exactly `['FITNESS_CONFIG','vdotFromResult']` |
| AC-F01-9 | PASS | `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm typecheck` 0 with **8** `Done`; `pnpm test` **51 files / 1190 tests** ×4 `NODE_ENV`; `pnpm format:check` 0; `pnpm build` = pinned baseline; `tests/f02` 38/38, `f03` 76/76, `f04` 121/121, `f05` 89/89, `f06` 56/56, `f07` 56/56; `tests/phase-02` 264/264 |

Root `pnpm test` arithmetic (measured, not predicted): 49 files / 1140 tests → **51 files / 1190
tests** = +2 colocated files (`config.test.ts`, `vdot.test.ts`), +50 tests (51 new − 1 retired
placeholder assertion).

## 2. QA guard / test adaptations — confirmed in writing (DR-10, DR-39)

**A. `tests/f01/workspace-contract.test.mjs` (the one authorized adaptation).** CONFIRMED, exactly
the DR-39 scoping-only form:

- Five Phase 01 placeholder `it`s retired **for `packages/fitness` only** (by excluding `fitness`
  from `PLACEHOLDER_PACKAGES`, the `packages/shared` / `packages/storage` mechanism); `planner`,
  `coach-engine`, `agent` keep the identical five assertions; the `shared`/`storage` positive-pinning
  blocks are byte-identical (`git diff` touches no other block).
- Replaced by the six positive pins the card lists in a
  `describe('packages/fitness — positive pinning (Phase 03 F01)')`: (1) manifest contract **and**
  dependency-free (four dependency fields `undefined`), (2) `tsconfig` extends base + `noEmit` +
  `include: ['src']`, (3) barrel of relative re-exports, no `PACKAGE_NAME`, no `zod`/`@coach/`/
  `node:`, (4) `index.test.ts` as the barrel test, (5) the exact **6**-file flat `src` set and no
  subdirectory, (6) no cross-package / node-builtin / `zod` / `dexie` import.
- Diff `+117 / −4`; `git diff --name-status -- tests/` shows only that file (modulo the new
  `tests/phase-03/` tree). Nothing deleted, skipped, focused or loosened.
- **Arithmetic confirmed: 76 − 5 + 6 = 77**, measured **77/77** ×3 with zero `not ok`. (The dev
  report's "75 − 5 + 6 = 76" used an F09-era baseline and is superseded; the gate records the
  measured value.)
- Red-first proof: the pre-adaptation file run in a throwaway copy fails exactly the two expected
  assertions (`src/index.ts exports only PACKAGE_NAME…`, `src contains exactly index.ts and
  index.test.ts`). Bite: `MG1` (seventh `src` file) and `MG2` (`zod` dependency) each turn the new
  block red; `MV11` (`PACKAGE_NAME` reintroduced) turns the new block plus the Phase 3 barrel suites
  red.

**B. No other `tests/**` file was touched** — PM diff review matches the report.

## 3. AC-F01-5 scan resolution (`0.8`) — CONFIRMED (rule note → DR-40)

The developer flagged that a bare `\b8\b` also matches the §3.2 `pct(t)` intercept `0.8`. PM ruling:
**the resolution QA applied is correct and is not a weakening.**

- `0.8` is one of the constants the card's own §3.2 formula prints, and AC-F01-5 itself scopes the
  scan to a threshold **"as a threshold literal"** — so `0.8` is out of scope by the AC's wording,
  not by a PM afterthought.
- Implemented with **digit-aware boundaries**: `(?<![\w.])8(?![\w.])` (ignores `0.8`, `18`, `80`,
  `0.88`, `172_800`) and `(?<![\w.])200(?![\w.])` (ignores the DR-18 bound `200_000`, matches
  `bisectionIterations: 200`). The other eight patterns are unchanged.
- The scoping **cannot go vacuous**: 12 positive bite samples prove every pattern matches a real
  literal, 7 negative samples pin the documented non-matches, comments are stripped before matching
  (so prose "the 8-week window" neither satisfies a control nor creates a false hit), `MV9` (a
  repeated `0.15` in `vdot.ts`) is killed, `MV8` (`8 → 4`) is killed.
- No pattern was removed, no assertion loosened; the threshold set stays exactly the 10 the card
  enumerates.

**Rule (DR-40 item 1):** a formula constant the card prints in the spec is not a threshold; excluding
it is allowed **only** via digit-aware boundaries **plus** positive and negative bite controls, and
records the excluded token here. Consistent with DR-10 rule 2 (scoping only, never weakening).

## 4. Notes N1-N6 — ruled

- **N1** (`0.8` scanner scoping) — **resolved** in §3 above; the dev report's flag is closed, no
  developer action.
- **N2** (`MAX_DISTANCE_M = 200_000` / `MAX_TIME_S = 604_800` module-private in `vdot.ts`, not
  `FITNESS_CONFIG` keys) — **CONFIRMED as the contract.** REQ-F01-2's key list has no sanity bound,
  DR-18 owns the bounds, and AC-F01-5's `200` is `bisectionIterations`. Consequence recorded: the
  guards are **not** config-overridable by design; F02 (which reuses `vdotFromResult`'s validation
  and must not add a second validation path) inherits them unchanged. Any later card that wants an
  overridable bound needs its own card line + record.
- **N3** (`index.test.ts` still names `PACKAGE_NAME`, only to assert its absence with `toBe(false)`)
  — **ACCEPTED as the stricter form** (`packages/shared` / `packages/storage` precedent): the card's
  "no longer asserts `PACKAGE_NAME`" is satisfied because the assertion is now an absence pin; QA's
  guard accepts a mention only when paired with `toBe(false)`. No change.
- **N4** (two point-in-time exact-set pins: `tests/f01` durable pin + this card's
  `f01-package-contract.test.mjs`) — **ACCEPTED; the F02 card is amended at this gate** to name
  `tests/phase-03/f01-package-skeleton-and-vdot/**` in its QA-owned line, so the 6 → 8 file-set
  extension and the barrel-surface extension are authorized QA work rather than a card omission
  (`D-01-F06-1` class). No assertion is weakened: both are extended additively.
- **N5** (QA suite TypeScript is outside every `tsconfig` include) — ACCEPTED (same class as
  DR-27 B); type-correctness is exercised at runtime plus the explicit `tsc --strict` widened-type
  probe **and** its negative control (exit ≠ 0), so the probe is not vacuous.
- **N6** (`config.ts` is the only threshold owner, `bGoalRates`/`predictionDistancesM` frozen twice)
  — ACCEPTED as delivered; the double freeze is a desirable belt-and-braces pin.

## 5. Standing gate checks re-confirmed at this gate

- `pnpm typecheck` → **8** `Done` lines (B-01-01). ✔
- `pnpm test` from the repo root with `NODE_ENV` unset / `development` / `test` / `production` →
  **51 files / 1190 tests** in all four (B-01-15, DR-12 B rule 5). ✔
- Every `node --test` claim reports **zero `not ok`** lines (DR-33 C): Phase 3 suite 39/39 ×3,
  `tests/f01` 77/77 ×3, `tests/phase-02` 264/264, `tests/f02…f07` green. ✔
- The Phase 3 Vitest runner runs **isolated** (DR-35 C): 7 files / **99** tests ×3 identical,
  no retry used to obtain green. ✔
- `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip
  108.18 kB, precache 7 entries / 347.71 KiB). ✔ No UI/network/storage/secret surface: the 375 px /
  offline / privacy manual checks remain not applicable (DR-39 last bullet).
- Mutation controls: **19 mutants / 19 killed, 0 surviving** (MV1-MV15, MG1-MG4), run in a throwaway
  copy — the repo was never mutated.

## 6. Guard watch — next extension

`tests/f01/workspace-contract.test.mjs` is the **only** invalidated guard (DR-39). Next step is
**6 → 8** files in F02 (`equivalent-time.ts` + `equivalent-time.test.ts`), reported as measured; the
`packages/fitness` lockfile importer must stay `{}` (`tests/f04/dependency-contract.test.mjs`, DR-37),
and the two Phase 02 package-wide source scans, `tests/f01/clean-clone.test.mjs`,
`tests/f01/scope-boundary.test.mjs`, `tests/f07/**` and `tests/phase-02/f11-readme-phase2-refresh/**`
stay untouched and green (measured above).

## 7. Fresh-clone status — NOT clean (commit authorized)

F01 is **uncommitted**, so every number above is **working-tree evidence** (QA Environment: "Clean
clone: no", HEAD `3ba2602`). Recorded as backlog **`B-03-02`** with the commit message, the explicit
path list and the expected fresh-clone numbers.

## 8. Backlog / records

- Opened: **`B-03-02`** — F01 uncommitted at gate time; orchestrator commit
  `phase-03: fitness package skeleton, FITNESS_CONFIG and vdotFromResult [F01]` **AUTHORIZED**
  (explicit paths only, never `git add -A`), then QA's fresh-`git clone` re-check at that commit.
- Unchanged and non-blocking: **`B-03-01`** (README drift, owned by the Phase 4 card).
- Records: **DR-40** (this gate — acceptance, the confirmed adaptation, the `0.8` rule, the N1-N6
  rulings, `B-03-02`).
- Repo hygiene: `apps/web/.vite/` (DR-22) and `.openidea/` are not Phase 3 work and appear in no
  card, commit or evidence.
