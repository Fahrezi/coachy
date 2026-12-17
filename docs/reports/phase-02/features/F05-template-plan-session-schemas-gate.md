# F05 Gate

- Result: **ACCEPT**
- Rework loop: **0** (of max 3) — 0 blocker, 0 major, 0 minor; the card was never amended
- Evidence checked: dev report (`features/F05-template-plan-session-schemas-dev-report.md`),
  QA test report (`features/F05-template-plan-session-schemas-test-report.md`, verdict **PASS
  WITH NOTES**, 0 blocker / 0 major / 0 minor, 9/9 ACs PASS), the QA command tables (working
  tree of branch `phase-02-shared-schemas`; 349 QA tests = 326 Vitest + 23 `node --test`;
  16 mutants / 17 kills in a throwaway copy outside the repo), and PM read-only spot-checks in
  the repo: `packages/shared/src/domain/template.ts` (`TEMPLATE_SCHEMA_VERSION = 1`, seven
  `z.strictObject` levels including the module-private helpers, `peakKm` `.gt(0).lte(200)` /
  `stepKm` `.gte(0).lte(200)`, no `eval` / `Function(` / `.default(` / `.passthrough()`),
  `packages/shared/src/domain/plan.ts` (four exported schemas + `PlannedTarget` type,
  `...recordBaseShape` in `planSchema`, `strengthTemplateSchema` imported from `./strength`,
  `.superRefine` cross-field rule), `packages/shared/src/index.ts` (15 pure relative
  re-exports, `./domain/plan` + `./domain/template` added alphabetically),
  `tests/f01/workspace-contract.test.mjs` (recursive exact **33**-file `packages/shared/src`
  pin incl. `domain/{plan,template}{,.test}.ts`, floor 29 → 33),
  `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (`F05_EXPORTS`, the six
  REQ-F05-8 runtime symbols inside the still-`toEqual` exact **40**-symbol set) and
  `tests/f04/dependency-contract.test.mjs` (`PACKAGE_IMPORTER_DEPS = { 'packages/shared':
  ['zod'] }`, the unchanged `blocks.size > 0` guard / empty-by-default arm / `FORBIDDEN` list,
  plus the added same-resolved-version assertion)
- Open defects: **none** — 0 blocker, 0 major, 0 minor
- Closed: **`B-02-06`** (`D-01-F04-1`) — the authorized QA-only DR-14 adaptation landed;
  `node --test tests/f04/*.test.mjs` → **121/121** (8/8 in `dependency-contract.test.mjs`)
- Follow-ups: **`B-02-09`** (F05 uncommitted at gate time → orchestrator commit + QA
  fresh-clone re-check), **`B-02-10`** (`Plan.version` upper bound / `peakKm`·`stepKm` bounds
  revisit — non-blocking), **`B-02-08`** extended to the F05 free-text fields;
  `B-02-02`/`B-02-03`/`B-02-04`/`B-02-07` unchanged
- Next: **F06 — `Advice`, `Adjustment`, `AgentSnapshot`, `AgentOutput`**
  (`features/F06-advice-adjustment-agent-schemas.md`; its QA-owned line is amended at this
  gate: `src` pin 33 → **39** files, barrel 40 → **48** symbols)

## Gate Basis

Per `docs/workflow/WORKFLOW.md` §2d, a QA verdict of `PASS WITH NOTES` with no blocker/major is
accepted. QA reports **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, and every one of
`AC-F05-1` … `AC-F05-9` is evidenced by an automated test or a reproduced command. Dev and QA
numbers agree on every figure (`pnpm test` **37 files / 772 tests** ×4 `NODE_ENV`,
`packages/shared` **17 files / 571 tests** (+82 colocated), `pnpm typecheck` **8** `Done`,
`pnpm build` identical to the pinned baseline, `tests/f01` **75/75**, `tests/f04` **121/121**,
QA F05 suites **326** Vitest + **23** `node --test`, `tests/phase-02` total **1584** Vitest
across 23 files + **107** `node --test`). No acceptance criterion, threshold, tolerance,
guardrail or test was weakened: the three test-file changes are QA-owned guard adaptations that
each made the pin **stricter**, and the developer edited no file outside the card's Allowed
Files (it stopped and reported the two red point-in-time pins instead of touching `tests/**` —
DR-10 rule 1 / DR-14 item 5, dev Known Gaps 1-2).

| Criterion | Result | Evidence (QA report) |
|---|---|---|
| AC-F05-1 §4.1 example template parses without grammar evaluation; template without `tests`/`author` parses | PASS | §4.1 example with all four sessions, `tests[0].week === 'fraction:0.55'`, `startKm === 'max(longestRecentRunKm + 1, 10)'`, `distanceKm` `'fill'`/`'progress'`/`'progress-8'`, `pace === 'threshold+5s'` parses and round-trips byte-identically (`stableStringify`); template without `tests`/`author` parses with both keys **absent** and `progression.quality.stepKm` absent |
| AC-F05-2 `templateSchema` rejection table (unknown keys at every level, bounds) | PASS | 125-case table + 13 unknown-key cases, each on its exact path: unknown key at root, `target`, `weeks`, `constraints`, `weekPattern`, `phases.0`, `progression.long`, `progression.quality`, `sessions.0`, `sessions.0.segments.0`, `tests.0`; `schemaVersion: 2`, missing `target`, `runsPerWeek` 0/15, `recoveryWeekEvery: 0`, `phases: []`, 501-char `name`/`startKm`, 51-char segment `pace`, duplicate strength weekdays (`['weekPattern','strength']`) |
| AC-F05-3 no template string is ever executed | PASS | `f05-source-scan.test.mjs` 23/23 + mutant **M6** (`eval(value)` in `template.ts`); no `eval(`/`new Function(`/`Function(`/`require(`/dynamic `import(` in any non-test module under `packages/shared/src`; five eval-like/HTML payloads accepted **verbatim** in 10 template and 3 planned-session string positions |
| AC-F05-4 valid plan parses; every session id is a ULID | PASS | two-week plan (6 sessions: 2 quality, 2 long, 2 strength) parses and `toEqual`s its input; every session id matches `^[0-7][0-9A-HJKMNP-TV-Z]{25}$` |
| AC-F05-5 `PlannedSession` rejection table; `targets: []` / `strengthTemplate: null` accepted | PASS | 47-case table: non-ULID `id` (also `lowercase`, 25-char, `81…`), `weekNo: 0`, `day: 'sunday'`, `date: '2026-12-6'`, `slot: 'easy'`, `plannedDistanceM: -1`, 201-char `title`, extra root key, envelope keys rejected; `targets: []` and `strengthTemplate: null` on a run slot accepted; 10 targets accepted / **11 rejected on `targets`** (mutant **M4**, **M15**) |
| AC-F05-6 strength cross-field rule both directions | PASS | `slot:'strength'` + `null` and `slot:'quality'|'long'` + `'A'` both report a `custom` issue on `['strengthTemplate']` naming the field (nested at `weeks.0.sessions.2.strengthTemplate`); `'strength'` + `'A'|'B'|'C'` passes; mutant **M1** (one-directional) killed |
| AC-F05-7 `PlanWeek` / `Plan` rejection table | PASS | `phase:'recovery'`, missing `isRecovery`, `plannedKm: -1`, 0/15 sessions, 0/105 weeks, `version: 0`, unknown key, each missing envelope field on its own path; `plannedKm` 0/500 and `weeks` 1/104 accepted |
| AC-F05-8 exact enums; single A/B/C definition | PASS | `phase` = exactly `base/build/peak/taper` (`'recovery'`/`'BASE'`/`'base '` rejected — mutant **M5**), `slot` = exactly `quality/long/strength`; `['A','B','C']` appears in exactly one module (`domain/strength.ts`), `plan.ts` imports `strengthTemplateSchema` (mutant **M8**) |
| AC-F05-9 readable errors; barrel exports; root commands | PASS | every rejection asserts exact `issue.path` + non-empty `issue.message`; unknown-key assertions use the parent path + `issue.keys` + `issue.message` (DR-25 B); barrel: 6 runtime symbols re-exported **by identity**, 4+1 types pinned by source scan, exact 40-symbol runtime set (mutants **M7**, **M13**); every rejection across all suites carries a path + message; `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`), `pnpm test` **772/772** ×4 `NODE_ENV`, `pnpm format:check` 0, `pnpm build` 0 = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7 entries / 347.71 KiB) |

QA's **16 mutation controls (17 kills)** in a throwaway copy (repo untouched) cover exactly the
safety surface this gate cares about: cross-field strength rule (M1), duplicate-strength-day
refine (M2), name ceiling (M3), targets ceiling (M4), phase enum (M5), an added `eval` path
(M6), helper-schema leak into the barrel (M7, M13), duplicated A/B/C enum (M8), envelope
re-declaration instead of `...recordBaseShape` (M9), extra/foreign lockfile importer deps
(M10, M11), a stray source file (M12), `id` losing `ulidSchema` (M14), `targets` gaining
`.min(1)` (M15), template session slot widened (M16). Baseline restored → F05 326/326,
source scan 23/23, `tests/f04` 8/8, `tests/f01` src pin 1/1.

## QA Guard Adaptations Confirmed in Writing (DR-10 / DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A / DR-26 B — scoping-only, stricter)

All three are QA-owned, named in the F05 card's "QA-owned only" line, and each was measured
**red before** the edit and green after. PM read all three files and confirms **scoping-only, no
weakening**; recorded as **DR-27 A**:

1. `tests/f01/workspace-contract.test.mjs` — the recursive, **exact** `packages/shared/src`
   pin is now **33** files (`domain/{plan,template}{,.test}.ts` added); the "no cross-package /
   node builtin import" floor follows the set (29 → 33). Any extra, renamed or missing file
   still fails (mutant M12). Red before: 54/55 on the `src` layout test; after: 55/55
   (`tests/f01` **75/75**).
2. `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — an `F05_EXPORTS` block with
   the six REQ-F05-8 runtime symbols joins the exact runtime-surface comparison, which stays an
   exact `toEqual` set = **40** symbols (was 34). Any extra export still fails (mutants M7,
   M13). Red before: 14 pass / 1 fail with a measured diff of exactly the six contracted
   symbols; after: 15/15.
3. `tests/f04/dependency-contract.test.mjs` (**`B-02-06`**, DR-26 B) — the `packages/*` arm is
   now per-package: `packages/shared` must declare exactly `zod`, the other five importers stay
   exactly `{}`, a newly added `packages/*` importer is still required empty by default, the
   per-importer structure / `blocks.size > 0` guard / `apps/web`·`apps/api` branches /
   `FORBIDDEN` list are unchanged, and QA added the stricter same-resolved-version assertion
   (DR-14 "one resolved copy"). Red before: 6 pass / 1 fail at line 165; after:
   **`node --test tests/f04/*.test.mjs` → 121/121** with 8/8 in `dependency-contract.test.mjs`.

**Closure ruling for `B-02-06`:** DR-26 B stated the closure condition as "`tests/f04/*.test.mjs`
→ 120/120 (7/7)". QA's adaptation produced **121/121 (8/8)** — the extra test is the stricter
same-version pin, which DR-26 B explicitly allows ("stricter is always allowed") and which lost
no assertion. PM reviews it as satisfying and exceeding the closure condition → **`B-02-06`
CLOSED**. Mutants M10 (extra `uuid` in the `packages/shared` importer) and M11
(`packages/fitness` non-empty) prove the adapted guard still fails on a violation.

## PM Rulings on the QA Notes (no code change, no rework)

1. **`Plan.version` has no upper bound** — **accept as-is; `B-02-10` (non-blocking).** REQ-F05-6
   says only "`version` (integer ≥ 1)", so `.int().gte(1)` is the literal contract and QA
   correctly pinned exactly that (`1`, `12` accepted; `0`, `-1`, `1.5`, `NaN`, `'1'`, `null`
   rejected) without inventing a ceiling. A cap (e.g. 100000) would be a new card line; the
   Phase 4 planner card (`generatePlan` / `rebaselinePlan`) decides whether to bound it.
2. **`progression.*.peakKm` / `stepKm` bounds are PM defaults** — **confirmed as recorded
   defaults; `B-02-10`.** REQ-F05-1/2 fix `startKm` but are silent on `peakKm`/`stepKm`, so the
   implementation uses `peakKm > 0 ≤ 200` and `stepKm ≥ 0 ≤ 200` (0 = "hold the value"),
   `quality.stepKm` optional and `long.stepKm` required (the §4.1 example prints it). QA pinned
   only what the card states (types, required/optional, nonsense-string rejection), so a PM
   default was not turned into a requirement — correct. `constraints.maxLongRunKm: 0` is
   accepted because the card's literal bound is `0-200`; nonsense in practice, card is the
   contract. No card change; the Phase 4 card may narrow these with its own record.
3. **`PlannedTarget` also reaches the barrel (as a type)** — **accept as-is, no backlog, no card
   change.** The card's Interface Contract declares the type, it is erased at runtime, and the
   exact 40-symbol runtime pin is unaffected; REQ-F05-8's ten-name list stays as written
   because the type is invisible to the runtime surface. Durability of the type exports is
   pinned by the QA source scan (six notes 3 + 6 — see below).
4. **Free-text-looking fields are plain bounded strings** (`Template.name`/`author`, session
   `kind`/`phase`, segment `type`/`pace`/`startKm`, test `label`, `PlannedSession.title`/
   `kind`/`templateSessionId`, `Plan.templateId`/`inputHash`, `PlannedTarget.label`) — **accept
   as-is; `B-02-08` extended.** Literal card contract, the same class as F04's
   `exerciseId`/`name`; security is proven by the verbatim round-trip tests (strings stay data,
   no execution path — mutant M6), not by escaping. The **Phase 4 `parseTemplate` card** and the
   **F09** review card decide whether an externally supplied template string must go through
   `safeTextSchema`; the UI must render all of it as text regardless (AGENTS.md untrusted-free-
   text rule).
5. **Structure-only template validation is deliberate** — **confirmed as the contract.**
   REQ-F05-3 explicitly defers pace grammar, `distanceKm` tokens, expression strings, fraction
   sums, `phase` cross-references and the 256 KB limit to Phase 4 `parseTemplate`. QA pinned the
   boundary **from both sides**: an undeclared session `phase`, fractions that do not sum to 1
   and off-grammar `pace`/`distanceKm` tokens are asserted to be **accepted**, and the
   no-execution scan is asserted separately. A parsed `Template` must never be read as "safe to
   generate from". Phase 4 adds the grammar/semantic/size layer over this schema with its own
   card + record; nothing is weakened here.
6. **Type-level barrel pins are erased at runtime** — **accept as-is, no backlog.** The durable
   pin for `Template`/`PlannedTarget`/`PlannedSession`/`PlanWeek`/`Plan` is the QA source scan
   plus the exact runtime symbol set (QA suites are outside every package `tsconfig`, so
   `pnpm typecheck` cannot see them). Noted for any later card where a type-only export
   becomes behaviourally significant.

Other dev assumptions accepted as-is, no backlog: duplicate strength weekdays reported by a
`.refine` on `['weekPattern','strength']` with a naming message; union-typed fields
(`startKm`, segment `distanceKm`, `tests[].week`) yielding one `invalid_union` issue on the
field's own path; the cross-field rule as a `.superRefine` that still returns the same
`ZodObject` (shape, strict unknown-key check and barrel pin all asserted); optional template
fields staying **absent** rather than `undefined`; `template.ts` comments avoiding the words
`eval`/`Function` so the literal AC-F05-3 scan stays clean (only comments are affected — mutant
M6 proves the scan catches real code); the colocated tests not doing source scans because
`tests/f01/workspace-contract.test.mjs` forbids `node:` imports under `packages/shared/src`
(QA owns those scans instead).

## Records

- **`B-02-06` — CLOSED** (`D-01-F04-1`, DR-26 B): QA-only DR-14 adaptation of
  `tests/f04/dependency-contract.test.mjs`; `node --test tests/f04/*.test.mjs` → **121/121**
  (8/8), per-package membership check kept, nothing lowered, PM diff review done.
- **`B-02-09` — OPEN (new, must close before the Phase 02 gate):** F05 is **uncommitted at gate
  time** (branch `phase-02-shared-schemas` + uncommitted F05 working tree), so all F05 evidence
  is working-tree evidence (same class as `B-02-02`/`B-02-03`/`B-02-04`/`B-02-07`). **Commit is
  AUTHORIZED** (`phase-02: template, plan and planned session schemas [F05]`, explicit paths
  only — never `git add -A`, so `apps/web/.vite/` and `.openidea/` cannot be swept in), then QA
  re-runs from a fresh `git clone` at that commit: `pnpm install --frozen-lockfile` 0,
  `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`), `pnpm test` **37 files / 772 tests** with
  `NODE_ENV` unset, `development`, `test`, `production`, `pnpm format:check` 0, `pnpm build` 0
  (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, PWA artifacts,
  precache 7 entries / 347.71 KiB), `tests/f01` **75/75**, `tests/f02` 38/38, `tests/f03` 76/76,
  `tests/f04` **121/121**, `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` 56/56 (510), QA
  Phase 02 suites **1584** Vitest (f01 206 + f02 312 + f03 401 + f04 339 + f05 326) + **107**
  `node --test` (84 + 23). One commit/clone may cover `B-02-02`…`B-02-04`/`B-02-07` too if
  F01–F05 are committed together, with explicit paths only and every number verified.
- **`B-02-10` — OPEN (new, non-blocking):** `Plan.version` has **no upper bound** (literal
  REQ-F05-6 `integer ≥ 1`) and `progression.*.peakKm`/`stepKm` bounds are PM defaults
  (`> 0 ≤ 200` / `≥ 0 ≤ 200`) recorded in DR-18/DR-27 C. The **Phase 4 planner card**
  (`generatePlan`/`rebaselinePlan`) decides whether to add a `version` ceiling or narrow the
  progression bounds; any change needs its own card line + record.
- **`B-02-08` — extended (non-blocking):** now also names the F05 plain-bounded-string fields
  (template `name`/`author`/`kind`/`phase`/`type`/`pace`/`startKm`, test `label`,
  `PlannedSession.title`/`kind`/`templateSessionId`, `Plan.templateId`/`inputHash`,
  `PlannedTarget.label`) alongside F04's `exerciseId`/`name`.
- **`B-02-02` / `B-02-03` / `B-02-04` / `B-02-07`** — unchanged, still required before the
  Phase 02 gate unless the orchestrator has already committed F01–F04.
- **`B-02-05`** — unchanged (non-blocking; `UserSettings` tightening deferred).
- **`B-01-01` / `B-02-01`** — closed at the F01 gate, not reopened. Standing gate checks passed
  again here: **8** `Done` lines; four-environment `pnpm test`.
- **DR-27** (new, in `docs/reports/decisions.md`) — A: the three F05 QA guard adaptations
  confirmed in writing (33-file `src` pin, 40-symbol barrel pin, the DR-26 B adaptation and the
  `B-02-06` closure); B: the six QA-note rulings (1 → `B-02-10`, 2 → confirmed defaults +
  `B-02-10`, 3/6 → accepted as-is, 4 → `B-02-08` extended, 5 → structure-only boundary
  confirmed with Phase 4); C: the `peakKm`/`stepKm`/`maxLongRunKm` field-bound confirmations.
- **Card amendment (PM-owned, no scope change):** the **F06** card's "QA-owned only" line did
  not name the guards F06 will invalidate. Named now with the expected numbers:
  `packages/shared/src` pin **33 → 39** files (`domain/{advice,adjustment,agent}{,.test}.ts`)
  and the barrel **40 → 48** symbols (the eight REQ-F06-9 runtime values: `adviceSchema`,
  `adjustmentTypeSchema`, `adjustmentParamsSchema`, `adjustmentSchema`,
  `agentSnapshotSessionSchema`, `agentSnapshotSchema`, `proposedAdjustmentSchema`,
  `agentOutputSchema`; the six types are erased). `tests/f04/dependency-contract.test.mjs`
  needs **no** further F06 action (`B-02-06` closed). The F05 card was already amended at the
  F04 gate and needed no change at this gate.

## Regression State After This Gate

- `tests/f01` **75/75** (×3, unchanged count), `tests/phase-02` Vitest **1584/1584** across 23
  files (×3 identical: f01 206 + f02 312 + f03 401 + f04 339 + f05 **326**), `tests/phase-02`
  `node --test` guards **107/107** (f01-source-scan 10, f01-vite-ignore-config 14,
  f01-workspace-manifest 9, f02-source-scan 8, f02-timezone-sweep 3, f03-source-scan 20,
  f04-source-scan 20, **f05-source-scan 23**), `tests/f04` **121/121** (was 119/120 at the F04
  gate — the two deltas are the DR-26 A/B adaptations, nothing removed).
- Root: `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`),
  `pnpm test` **37 files / 772 tests** in all four `NODE_ENV` environments (was 35/690 at the
  F04 gate; +2 colocated files, +82 tests), `packages/shared` **17 files / 571 tests**,
  `pnpm format:check` 0, `pnpm build` 0 matching the pinned baseline.
- Phase 01 suites: `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` **121/121**, `tests/f05`
  89/89, `tests/f06` 56/56, `tests/f07` 56/56 — **no red Phase 01 suite remains** (the full
  phase regression per `WORKFLOW.md` §3 runs at the phase gate).
- No file outside `packages/shared/src/**` (two new modules, their two colocated test files, the
  barrel), `tests/f01/workspace-contract.test.mjs`, `tests/phase-02/**`,
  `tests/f04/dependency-contract.test.mjs` and the reports was touched by F05. `apps/api`,
  `apps/web`, root `package.json`, root `vitest.config.ts`, `pnpm-lock.yaml`, `scripts/**`,
  `db/**` untouched — no network, no UI, no storage, no dependency, no secret in this feature.
  `packages/shared/src/units/barrel.test.ts` was **not** edited (F05's barrel assertions live in
  the QA suite, per the card).

No escalation: no behavior-changing spec contradiction arose in F05. The owner-awareness items in
`plan.md` §"Owner Decisions Needed" (DR-18 defaults, DR-20, DR-22) are unchanged and
non-blocking.
