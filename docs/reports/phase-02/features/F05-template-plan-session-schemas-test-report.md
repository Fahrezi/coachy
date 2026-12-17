# F05 Test Report — Schemas: `Template`, `Plan` (+ `PlanWeek`), `PlannedSession`

## Scope

Phase 02 F05 (`docs/reports/phase-02/features/F05-template-plan-session-schemas.md`):
REQ-F05-1 … REQ-F05-8, AC-F05-1 … AC-F05-9. QA wrote the acceptance suites from the card,
`COACH_APP_BUILD_PLAN_V2.md` §4.1/§4.2, `docs/reports/phase-02/plan.md` and DR-17/DR-18
**before reading `domain/template.ts` / `domain/plan.ts`**, then used the implementation only to
look for coverage gaps. QA also performed the three authorized guard adaptations (DR-14 item 3 /
DR-24 A / DR-25 A / DR-26 A and DR-26 B) and closed backlog `B-02-06`.

QA wrote no production code, changed no root config, ran no git/deploy/secret command, and did
not touch `.openidea/` or `.commandcode/taste/taste.md`.

## Environment

- clean clone: **no** (working tree, branch `phase-02-shared-schemas`)
- macOS (Darwin), Node **v22.19.0**, pnpm **10.18.0**
- `pnpm install --frozen-lockfile`: `Lockfile is up to date, resolution step is skipped` /
  `Already up to date` / `Done in 498ms using pnpm v10.18.0`
- Files changed by QA (all QA-owned):
  - new `tests/phase-02/f05-template-plan-session-schemas/{f05-fixtures.ts,
    template.acceptance.test.ts, plan.acceptance.test.ts, barrel.acceptance.test.ts,
    f05-property.test.ts, f05-source-scan.test.mjs}`
  - `tests/f01/workspace-contract.test.mjs` (pin 29 → 33, floor 29 → 33)
  - `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (pin 34 → 40)
  - `tests/f04/dependency-contract.test.mjs` (`B-02-06` adaptation, DR-26 B)
  - this report
- `git diff --numstat` on QA-owned files: `tests/f01/workspace-contract.test.mjs` +14/−3,
  `tests/f04/dependency-contract.test.mjs` +89/−3,
  `tests/phase-02/f01-.../barrel.test.ts` +28/−1 — no assertion deleted, skipped, focused or
  loosened (the three removed lines are the superseded pin values/comments, each replaced by a
  stricter pin).

## QA Acceptance Suites Added

| File | Tests | Covers |
|---|---|---|
| `template.acceptance.test.ts` | 206 | REQ-F05-1/2/3, AC-F05-1/2/9: §4.1 example, document shape (13 keys, no envelope), the AC-F05-2 rejection table (125 cases incl. the coverage check), unknown keys at 11 levels + envelope keys, all lower/upper bounds (51 boundary cases), non-object failure modes, 501-char strings in 15 nested positions, structure-only (undeclared phase, fractions ≠ 1, off-grammar pace/distance tokens), eval-like payloads verbatim |
| `plan.acceptance.test.ts` | 99 | REQ-F05-4…8, AC-F05-4/5/6/7/8: `plannedTarget`/`plannedSession`/`planWeek`/`plan` shapes, ULID ids, all rejection vectors, strength cross-field rule both directions (also nested `weeks.0.sessions.2.strengthTemplate`), phase/slot enum sets, no session status/warnings stored, envelope identity, tombstone |
| `barrel.acceptance.test.ts` | 15 | REQ-F05-8/AC-F05-9: six runtime symbols as exact module bindings, module-private surface (no leaked helper schema), four+one types, through-barrel accept/reject, envelope reuse, F01-F04 surface regression, single `'A','B','C'` owner |
| `f05-property.test.ts` | 6 | 10,000 seeded out-of-range mutations naming the field; 10,000 seeded unknown keys on the parent path (DR-25 B); 1,000 seeded templates + 500 seeded plans round-trip unchanged; no input mutation; array ceilings at scale |
| `f05-source-scan.test.mjs` | 23 | AC-F05-3 (no `eval`/`new Function`/`Function(`/`require(`/dynamic import anywhere in `packages/shared/src`), strict-object/no-coercion/no-default forms, contracted export sets, `recordBaseShape` reuse, `strengthTemplateSchema` import, single A/B/C definition, no status/warnings vocabulary, purity (no I/O, network, logging, clock, randomness), barrel re-exports, colocated test hygiene |

**F05 total: 349 QA tests** (326 Vitest + 23 `node --test`).
All error assertions check the exact issue path and a non-empty message (AC-F05-9); all
strict-object unknown-key assertions check the **parent** path plus the key in `issue.keys` and
`issue.message` (DR-25 B). Every test is deterministic (fixed fixtures, `mulberry32` seeds
`20260205`…`20260210`, no clock, no network, no repo writes) and none is skipped/focused/todo.

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F05-1 | `template.acceptance.test.ts` "AC-F05-1 — the §4.1 example parses without grammar evaluation" (3 tests) | PASS | §4.1 example with all four sessions, `tests[0].week === 'fraction:0.55'`, `startKm === 'max(longestRecentRunKm + 1, 10)'`, `distanceKm` `'fill'`/`'progress'`/`'progress-8'`, `pace === 'threshold+5s'` parses and round-trips byte-identically (`stableStringify`); template without `tests`/`author` parses with both keys **absent** and `progression.quality.stepKm` absent; 3/3 tests in the block green |
| AC-F05-2 | `template.acceptance.test.ts` rejection table (125 cases) + unknown-key block (13) | PASS | every vector asserted on its exact path; unknown key rejected at root, `target`, `weeks`, `constraints`, `weekPattern`, `phases.0`, `progression.long`, `progression.quality`, `sessions.0`, `sessions.0.segments.0`, `tests.0`; `schemaVersion: 2`, missing `target`, `runsPerWeek` 0/15, `recoveryWeekEvery: 0`, `phases: []`, 501-char `name`/`startKm`, 51-char segment `pace`, duplicate strength weekdays all rejected |
| AC-F05-3 | `f05-source-scan.test.mjs` "AC-F05-3 — no template string is ever executed" | PASS | 23/23; no `eval(`/`new Function(`/`Function(`/`require(`/dynamic `import(` in `template.ts`, `plan.ts` or any non-test module under `packages/shared/src`; runtime payload round-trip tests (`"eval('1+1')"`, `'${process.exit()}'`, `<script>alert(1)</script>`, `'Function("return 1")()'`, `'"><img src=x onerror=alert(1)>'`) accepted **verbatim** in 10 template and 3 session string positions |
| AC-F05-4 | `plan.acceptance.test.ts` "REQ-F05-6/AC-F05-7 — planSchema" + "gives each planned session a canonical ULID id" | PASS | two-week plan (6 sessions: 2 quality, 2 long, 2 strength; per week quality/long/strength) parses and `toEqual`s its input; every session id matches `^[0-7][0-9A-HJKMNP-TV-Z]{25}$` |
| AC-F05-5 | `plan.acceptance.test.ts` "AC-F05-5 — PlannedSession rejection table" (47 tests) + boundaries | PASS | non-ULID id, `weekNo: 0`, `day: 'sunday'`, `date: '2026-12-6'`, `slot: 'easy'`, `plannedDistanceM: -1`, 201-char `title`, extra root key, `createdAt/updatedAt/deletedAt` all rejected on their path; `targets: []` and `strengthTemplate: null` on a run slot accepted; 10 targets accepted / 11 rejected on `targets` |
| AC-F05-6 | `plan.acceptance.test.ts` "the strength link is cross-field" + property M1 | PASS | `slot: 'strength'` + `null` → `custom` issue at `['strengthTemplate']` with `strengthTemplate` in the message; `slot: 'quality'|'long'` + `'A'` → same path/message; `'strength'` + `'A'|'B'|'C'` passes; nested failure reported at `weeks.0.sessions.2.strengthTemplate` |
| AC-F05-7 | `plan.acceptance.test.ts` planWeek + planSchema blocks | PASS | `phase: 'recovery'`, missing `isRecovery`, `plannedKm: -1`, 0 sessions, 15 sessions, 0 weeks, `version: 0`, unknown key, each missing envelope field (`id`, `schemaVersion`, `createdAt`, `updatedAt`, `deletedAt`) rejected on its own path; `plannedKm` 0/500 and `weeks` 1/104 accepted |
| AC-F05-8 | `plan.acceptance.test.ts` "enums are exact and share one definition" + `f05-source-scan.test.mjs` | PASS | `phase` accepts exactly `base/build/peak/taper` (set comparison, `'recovery'`/`'BASE'`/`'base '` rejected); `slot` accepts exactly `quality/long/strength`; `['A','B','C']` literal appears in exactly one module — `domain/strength.ts` — and `plan.ts` imports `strengthTemplateSchema` from `./strength` (no second literal) |
| AC-F05-9 | `barrel.acceptance.test.ts`; full gauntlet below | PASS | barrel re-exports the ten REQ-F05-8 names (6 runtime as the exact module bindings + 4 type declarations pinned by the source scan; `PlannedTarget` also reaches the barrel as a type, see Note 3); every rejection across all suites carries a path + non-empty message; `pnpm lint` 0, `pnpm typecheck` 8 `Done`, `pnpm test` 772/772 ×4 `NODE_ENV`, `pnpm format:check` clean, `pnpm build` OK |

## Commands Run (independent reproduction)

| Command | Result | Evidence (last lines) |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date` / `Already up to date` / `Done in 498ms` |
| `pnpm lint` | PASS | `> eslint .` — no problems (exit 0) |
| `pnpm typecheck` | PASS | `grep -c 'typecheck: Done'` = **8** (agent, coach-engine, api, planner, fitness, storage, shared, web), exit 0 |
| `pnpm test` (NODE_ENV unset) | PASS | `Test Files 37 passed (37)` / `Tests 772 passed (772)` |
| `NODE_ENV=development pnpm test` | PASS | `Test Files 37 passed (37)` / `Tests 772 passed (772)` |
| `NODE_ENV=test pnpm test` | PASS | `Test Files 37 passed (37)` / `Tests 772 passed (772)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 37 passed (37)` / `Tests 772 passed (772)` |
| `pnpm format:check` | PASS | `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `apps/web build: dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `PWA v2.0.0 … precache 7 entries (347.71 KiB)` / `apps/web build: Done` (identical to the F03/F04 baseline) |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` ×3 | PASS | `Test Files 23 passed (23)` / `Tests 1584 passed (1584)` on every run |
| `node --test tests/phase-02/f0*/*.test.mjs` ×3 | PASS | `# tests 107 # pass 107 # fail 0` on every run |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts f05-template-plan-session-schemas` | PASS | `Test Files 4 passed (4)` / `Tests 326 passed (326)` |
| `node --test tests/phase-02/f05-template-plan-session-schemas/*.test.mjs` | PASS | `# tests 23 # pass 23 # fail 0` |
| `node --test tests/f01/*.test.mjs` | PASS | `# tests 75 # pass 75 # fail 0` (workspace-contract 55, scope-boundary 7, clean-clone 13) |
| `node --test tests/f04/*.test.mjs` | PASS | `# tests 121 # pass 121 # fail 0` (dependency-contract 8) |

## Guard Adaptations (DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A / DR-26 B)

Each was **measured red before the edit** and green after; PM confirmation in writing is the
F05 card's "QA-owned only" line. No assertion was deleted, skipped, focused or loosened — all
three pins are exact-set comparisons and got stricter.

1. `tests/f01/workspace-contract.test.mjs` — recursive exact `packages/shared/src` file set
   **29 → 33** (`domain/{plan,template}{,.test}.ts` added) and the "no cross-package import /
   no node builtin" floor **29 → 33**. Red before: `# tests 55 # pass 54 # fail 1` on
   "*src contains only .ts files in the Phase 02 plan layout*". Green after: 55/55.
2. `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — `F05_EXPORTS` (6 REQ-F05-8
   runtime symbols) joins the exact runtime-surface pin **34 → 40**. Red before:
   `Tests 1 failed | 14 passed (15)`; the measured diff was **exactly** the six contracted
   symbols (`TEMPLATE_SCHEMA_VERSION`, `planSchema`, `planWeekSchema`,
   `plannedSessionSchema`, `plannedTargetSchema`, `templateSchema`) with no unexpected export.
   Green after: 15/15.
3. `tests/f04/dependency-contract.test.mjs` (`D-01-F04-1` / backlog **`B-02-06`**, DR-26 B) —
   the `packages/*` arm of the lockfile importer check is now per-package:
   `packages/shared` must declare **exactly `zod`** (specifier `^4.6.7`, resolved `4.6.7`, no
   dev/optional dependencies) and — an added, stricter pin — the **same resolved version as
   `apps/web`**; the other five package importers stay exactly `{}`, any newly added package
   importer is still required empty, and the per-importer structure, `blocks.size > 0` guard,
   `apps/web`/`apps/api` branches and `FORBIDDEN` list are unchanged. Red before:
   `# tests 7 # pass 6 # fail 1` at `dependency-contract.test.mjs:165`. Green after:
   **`node --test tests/f04/*.test.mjs` → `# tests 121 # pass 121 # fail 0`** (7 → 8 in
   `dependency-contract.test.mjs`; no test lost, one stricter test added). **`B-02-06` can
   close.**

## Red-First Evidence

Acceptance tests must fail against missing behaviour. In a throwaway copy of the working tree
outside the repo (scratchpad, never the repo), with `domain/template.ts`, `domain/plan.ts`, their
colocated tests and the two barrel lines removed (i.e. the pre-F05 tree):

- `vitest run --config tests/phase-02/vitest.config.ts f05-template-plan-session-schemas` →
  all four files fail to load:
  `Error: Cannot find module '../../../packages/shared/src/domain/plan' … Does the file exist?`
  (and the same for `domain/template`);
- `node --test …/f05-source-scan.test.mjs` → `# pass 3 # fail 20`;
- `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` → `Tests 1 failed | 14 passed`.

Restored copy: F05 `Tests 326 passed (326)`.

## Mutation Controls (16 mutants, 17 kills, throwaway copy)

Each mutant was applied to the copy, the targeted suite was run, and the mutant was reverted;
the post-restore sanity run was green (F05 326/326, source scan 23/23, f04 8/8, f01 src pin 1/1).

| # | Mutant | Killed by |
|---|---|---|
| M1 | strength cross-field rule made one-directional | `plan.acceptance.test.ts` (AC-F05-6) |
| M2 | duplicate-strength-weekday `.refine` removed | `template.acceptance.test.ts` (AC-F05-2) |
| M3 | `MAX_NAME_LENGTH` 200 → 500 | `template.acceptance.test.ts` |
| M4 | `MAX_TARGETS` 10 → 12 | `plan.acceptance.test.ts` (AC-F05-5) |
| M5 | phase enum gains `'recovery'` | `plan.acceptance.test.ts` (AC-F05-7/8) |
| M6 | `eval(value)` path added to `template.ts` | `f05-source-scan.test.mjs` (AC-F05-3) |
| M7 | `templateSegmentSchema` exported (helper leak) | `barrel.acceptance.test.ts` **and** the f01 exact barrel pin |
| M8 | `z.enum(['A','B','C'])` re-declared in `plan.ts` | `f05-source-scan.test.mjs` (AC-F05-8) |
| M9 | envelope re-declared instead of `...recordBaseShape` | `f05-source-scan.test.mjs` (REQ-F05-6) |
| M10 | extra `uuid` dependency in the `packages/shared` lockfile importer | `tests/f04/dependency-contract.test.mjs` |
| M11 | `packages/fitness` lockfile importer made non-empty | `tests/f04/dependency-contract.test.mjs` |
| M12 | stray `domain/stray.ts` added to `packages/shared/src` | f01 33-file pin |
| M13 | extra barrel export added | f01 exact 40-symbol pin |
| M14 | `PlannedSession.id` loses `ulidSchema` | `plan.acceptance.test.ts` (AC-F05-5) |
| M15 | `targets` given `.min(1)` | `plan.acceptance.test.ts` (AC-F05-5 accepts `targets: []`) |
| M16 | template session slot gains `'strength'` | `template.acceptance.test.ts` |

## Extra Checks

- **security/XSS:** five eval-like/HTML payloads accepted **verbatim** as plain data in
  `name`, `author`, `id`, session `kind`/`phase`, segment `type`/`pace`/`distanceKm`,
  `progression.long.startKm`, test `label`, `PlannedSession.kind`/`title`/`templateSessionId`
  and `Plan.templateId`/`inputHash`; byte-identical round-trip (`stableStringify`); no
  execution path exists in the package (source scan, M6). An expression `startKm` never
  becomes a number.
- **failure modes:** `safeParse` of `null`, `undefined`, `{}`, `[]`, scalars and arrays of
  documents returns failure without throwing for all four `plan.ts` schemas and
  `templateSchema`; 501-char strings fail in 15 nested template positions; multi-error
  payloads report every failing path in one pass.
- **privacy invariants:** both modules import only `zod`/relative modules and contain no
  `console.`, `fetch(`, timer, storage, `Date.now`, `new Date()`, `Math.random`, `crypto`,
  `process` or `navigator` (source scan); `Template` is a document with **no**
  `createdAt/updatedAt/deletedAt` (envelope keys rejected), `Plan` stores no session status and
  no planner warnings (`status`/`warnings`/`done`/`missed`/`diff` rejected).
- **offline / 375 px:** not applicable (no UI in this feature).
- **regression:** `tests/f01` 75/75, `tests/f04` 121/121, `tests/phase-02` Vitest 1584/1584 ×3
  and node guards 107/107 ×3. Phase 01 `tests/f02`, `tests/f03`, `tests/f05`-`tests/f07` are
  the phase-end regression scope (`WORKFLOW.md` §3), not this feature's.
- **flakiness:** every suite was run 3× (Vitest) plus 3× (node guards) with identical results;
  no test needed a retry.

## Notes (no defect; none changes behaviour the card fixes)

1. **`Plan.version` has no upper bound** (dev Assumption 2). REQ-F05-6 says only
   "`integer ≥ 1`", so `.int().gte(1)` is the literal contract; QA pins exactly that
   (`version: 1`, `12` accepted; `0`, `-1`, `1.5`, `NaN`, `'1'`, `null` rejected) and does not
   add a ceiling. Accepted as-is; a later card may bound it.
2. **`progression.*.peakKm` / `stepKm` bounds are PM defaults** (dev Assumption 1). The card
   fixes `startKm` (`> 0 … ≤ 200` or string 1-500) but says nothing about `peakKm`/`stepKm`;
   the implementation uses `peakKm > 0 ≤ 200` and `stepKm ≥ 0 ≤ 200` (0 = hold). QA pins only
   what the card states (types, required/optional, `quality.stepKm` optional, rejected
   nonsense strings) so the suite does not turn a PM default into a requirement.
   `constraints.maxLongRunKm: 0` is accepted because the card's literal bound is `0-200`
   (nonsense in practice, card is the contract).
3. **`PlannedTarget` reaches the barrel as a type** (dev Assumption 6) although REQ-F05-8's
   list names ten symbols (4 types). It is erased at runtime, so the exact 40-symbol runtime
   pin is unaffected; the card's Interface Contract declares the type, so exporting it is not
   a violation. PM may restate the barrel list as eleven names if preferred.
4. **Free-text-looking fields are plain bounded strings**, not `safeTextSchema` (`name`,
   `author`, session `kind`/`phase`, segment `type`/`pace`/`startKm`, test `label`,
   `PlannedSession.title`/`kind`/`templateSessionId`). That is the literal card contract, the
   same class as F04's `exerciseId`/`name` (`B-02-08`); the UI must render them as text and the
   Phase 4 `parseTemplate` card decides whether an external template string needs
   `safeTextSchema`. Security is proven by the verbatim round-trip tests, not by escaping.
5. **Structure-only validation is deliberate** (REQ-F05-3): undeclared session `phase`, phase
   fractions that do not sum to 1, off-grammar `pace`/`distanceKm` tokens and any file-size
   limit are **accepted** here and belong to the Phase 4 `parseTemplate` card. QA added an
   explicit test that these are accepted (not silently checked) plus the "no execution"
   scan, so the boundary between Phase 2 and Phase 4 is pinned from both sides.
6. **Type-level barrel pins are erased at runtime.** The durable pin for the five F05 types is
   the source scan (`export type Template/PlannedTarget/PlannedSession/PlanWeek/Plan`) plus the
   exact runtime symbol set; the QA suites are not typechecked by `pnpm typecheck` (tests are
   outside every package `tsconfig`).

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | — | No defect found: 0 blocker, 0 major, 0 minor |

## Verdict

**PASS WITH NOTES** — 9/9 acceptance criteria PASS with automated evidence, 0 blocker,
0 major, 0 minor. Backlog `B-02-06` is closed (`tests/f04` 121/121, `dependency-contract`
8/8) and the F05 guard extensions are scoping-only with stricter pins. The six notes above are
PM-default/literal-contract observations for the gate, not defects.
