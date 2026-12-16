# F06 Gate

- Result: **ACCEPT**
- Rework loop: **0** (of max 3) — 0 blocker, 0 major, 0 minor; the card was never amended
- Evidence checked: dev report (`features/F06-advice-adjustment-agent-schemas-dev-report.md`),
  QA test report (`features/F06-advice-adjustment-agent-schemas-test-report.md`, verdict **PASS
  WITH NOTES**, 0 blocker / 0 major / 0 minor, **10/10** ACs PASS), the QA command tables
  (working tree of branch `phase-02-shared-schemas`; **162** QA tests = **132** Vitest + **30**
  `node --test`; **21 mutants / 21 kills** in a throwaway copy outside the repo), and PM
  read-only spot-checks in the repo: `packages/shared/src/domain/advice.ts` (strict object,
  `...recordBaseShape`, two-direction `ruleId` `.superRefine`, `safeTextSchema(400)`),
  `packages/shared/src/domain/adjustment.ts` (`adjustmentTypeSchema` = exactly the four v2
  types, flat `adjustmentParamsSchema` with the ≤ 20-key refine + 1-50-char keys +
  `string ≤ 200 | number | boolean | null` value union, strict `adjustmentSchema` with
  `...recordBaseShape` and the same `ruleId` rule),
  `packages/shared/src/domain/agent.ts` (`agentSnapshotSessionSchema`,
  `proposedAdjustmentSchema` defined **once** and used by both
  `snapshotEngineSchema.proposedAdjustments` and `agentOutputSchema.proposedAdjustments`,
  `agentSnapshotSchema` with `snapshotVersion: z.literal(1)` and no envelope,
  `agentOutputSchema` with required `schemaVersion: z.literal(1)`,
  `safetyFlags` duplicate refine, `allowedAdjustmentTypes` capped at 4; no `eval` / `Function(` /
  `.default(` / `.passthrough()` / `console.` / clock / randomness / network),
  `packages/shared/src/index.ts` (17 pure relative re-exports; `./domain/adjustment`,
  `./domain/advice`, `./domain/agent` added alphabetically),
  `tests/f01/workspace-contract.test.mjs` (recursive exact **39**-file `packages/shared/src`
  pin, floor 33 → 39),
  `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (`F06_EXPORTS` — the eight
  REQ-F06-9 runtime symbols inside the still-`toEqual` exact **48**-symbol set)
- Open defects: **none** — 0 blocker, 0 major, 0 minor
- Follow-ups: **`B-02-11`** (F06 uncommitted at gate time → orchestrator commit + QA
  fresh-clone re-check), **`B-02-12`** (duplicated module-private enums forced by the exact
  barrel pin — Phase 8 card decides), **`B-02-08`** extended to `params` string values;
  `B-02-02`/`B-02-03`/`B-02-04`/`B-02-07`/`B-02-09` unchanged
- Next: **F07 — review enums (versioned constants) + English translation file**
  (`features/F07-review-enums-and-translation.md`; its QA-owned line is amended at this gate:
  the two `tests/f01` / barrel guard files are named with the expected numbers)

## Gate Basis

Per `docs/workflow/WORKFLOW.md` §2d, a QA verdict of `PASS WITH NOTES` with no blocker/major is
accepted. QA reports **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, and every one of
`AC-F06-1` … `AC-F06-10` is evidenced by an automated test or a reproduced command. Dev and QA
numbers agree on every figure (`pnpm test` **40 files / 881 tests** ×4 `NODE_ENV`,
`packages/shared` **20 files / 680 tests** (+109 colocated: advice 22, adjustment 35, agent 52),
`pnpm typecheck` **8** `Done`, `pnpm build` identical to the pinned baseline, `tests/f01`
**75/75**, `tests/f04` **121/121**, QA F06 suites **132** Vitest + **30** `node --test`,
`tests/phase-02` total **1716** Vitest across 29 files + **137** `node --test`). No acceptance
criterion, threshold, tolerance, guardrail or test was weakened: both test-file changes are
QA-owned guard adaptations that each made the pin **stricter**, and the developer edited no file
outside the card's Allowed Files — it **stopped and reported** the two red point-in-time pins
(dev Known Gaps 1-2) instead of touching `tests/**` (DR-10 rule 1 / DR-14 item 5).

| Criterion | Result | Evidence (QA report) |
|---|---|---|
| AC-F06-1 `Advice` parses; both `ruleId` cross-field directions | PASS | engine advice (`ruleId: 'R09'`, `severity: 'warn'`, both links `null`) parses and round-trips with exactly the 12 contract keys; `source: 'engine'` + `null` → issue at path `ruleId`; `source: 'ai'` + `'R09'` → issue at path `ruleId`; `source: 'ai'` + `null` passes; mutant **M1** killed |
| AC-F06-2 exactly the four v2 §5.4 adjustment types | PASS | all four accepted standalone and inside `Adjustment`; all **seven** Review §6.2 types (`swap_quality_for_easy`, `extend_recovery`, `strength_hold`, `strength_reduce`, `strength_add_set`, `strength_increase_weight`, `strength_move_earlier`) rejected on path `type` (DR-02); mutant **M4** killed |
| AC-F06-3 `Adjustment` happy path + rejection table | PASS | all three statuses with `appliedAt: null`, the card's `{ weeks: 1, deltaSecPerKm: -10, note: 'x' }` params round-trip with exactly the 14 contract keys; 21-key `params` → issue at `params`; nested object/array/5000-deep chain rejected; 201-char param string → `params.note`; 401-char `reason`; non-ULID `targetSessionId`; `targetWeekNo` 0/105/1.5; extra key `unrecognized_keys` (mutants **M5**–**M9**) |
| AC-F06-4 §5.3 snapshot parses; `lastActivity: null` / `last4Weeks: []` accepted | PASS | §5.3 example (owner-like synthetic numbers, `userNote`, engine advice + one proposal, `limits.allowedAdjustmentTypes`) parses and round-trips byte-identically with exactly the 10 root keys; nested key sets pinned at all 11 levels |
| AC-F06-5 `AgentSnapshot` rejection table | PASS | `snapshotVersion` 2/0/`'1'`/missing → `snapshotVersion`; unknown key rejected on the parent path at **12** levels; `confidence: 'unknown'`, `feasibility: 'impossible'`, `phase: 'recovery'`, `injuryHistory: 'chronic'` rejected on their own paths; `easyPaceRange` with 0/1/3 entries rejected; 201-char `userNote`; 13 `last4Weeks`; out-of-scope `allowedAdjustmentTypes` (mutants **M13**–**M15**) |
| AC-F06-6 `AgentOutput` happy path + rejection table | PASS | valid §5.4 output **plus required `schemaVersion: 1`** parses with exactly the 7 contract keys; missing/`=2` `schemaVersion` rejected; 5 vs 6 observations, 4-5 vs 6 recommendations, 4-5 vs 6 proposals, 2 vs 3 questions; 401-char `summary`; `priority: 'urgent'`; `safetyFlags: ['injury']`; duplicate flags; envelope keys rejected (mutants **M11**, **M12**) |
| AC-F06-7 untrusted AI text | PASS | six C0/C1 control characters stripped in every AI-facing string, `\n`/`\t` kept, max checked **before** the strip; `<script>alert(1)</script>` and the prompt-injection sentence returned **verbatim** in all six output text positions and in every snapshot/advice/adjustment text field, no escaping; 2k-100k strings rejected; mutant **M19** killed |
| AC-F06-8 `proposedAdjustmentSchema` defined once, reused by both | PASS | source scan: exactly one definition (`domain/agent.ts`), one `params:`/`reason:` pair, `z.array(proposedAdjustmentSchema` twice, no second proposal literal; **10 vectors** give identical accept/reject outcomes through standalone + `engine.proposedAdjustments` + `AgentOutput.proposedAdjustments`; mutant **M16** killed |
| AC-F06-9 no record envelope on either document | PASS | `id`/`createdAt`/`updatedAt`/`deletedAt` rejected as `unrecognized_keys` on the root path of both documents (`schemaVersion`/`snapshotVersion` likewise); declared `.shape` key sets contain no envelope field; `agent.ts` contains no `recordBaseShape`/`createdAt`/`updatedAt`/`deletedAt`/bare `id:`; mutant **M17** killed |
| AC-F06-10 readable errors, barrel, root commands | PASS | every rejection carries an issue `path` array + non-empty message (`assertReadableIssues` on every vector); barrel exports the eight runtime symbols **by identity** + the six types (source scan), exact 48-symbol runtime set (mutant **M20**); `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`), `pnpm test` **881/881** ×4 `NODE_ENV`, `pnpm format:check` 0, `pnpm build` 0 = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7 entries / 347.71 KiB) |

QA's **21 mutation controls (21 kills)** in a throwaway copy (repo untouched) cover the safety
surface this gate cares about: the `Advice` cross-field rule (M1), `ruleId`/`message` ceilings
(M2, M3), an out-of-scope adjustment type (M4), `params` key/string ceilings (M5, M6),
`targetWeekNo` ceiling (M7), `appliedAt` grammar (M8), `status` enum (M9), `userNote` ceiling
(M10), the duplicate-`safetyFlags` refine (M11), the required `AgentOutput.schemaVersion` (M12),
`snapshotVersion` literal (M13), `lastActivity` made optional (M14), the `easyPaceRange` tuple
(M15), a second inline proposal literal (M16), an envelope key leaking into `AgentOutput` (M17),
a `console.debug` in `agent.ts` (M18), `summary` losing `safeTextSchema` (M19), a private helper
exported to the barrel (M20), a stray source file (M21). Baseline restored → F06 132/132, source
scan 30/30, `tests/f01` src pin 1/1, all four touched files `cmp`-identical to the repo.
Red-first evidence recorded (pre-F06 copy: all six suites fail to load, source scan 25/30 red).

## QA Guard Adaptations Confirmed in Writing (DR-10 / DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A / DR-27 A — scoping-only, stricter)

Both are QA-owned, named in the F06 card's "QA-owned only" line with these exact numbers, and
each was measured **red before** the edit and green after. PM read both files and confirms
**scoping-only, no weakening**; recorded as **DR-28 A**:

1. `tests/f01/workspace-contract.test.mjs` — the recursive, **exact** `packages/shared/src` pin
   is now **39** files (`domain/{advice,adjustment,agent}{,.test}.ts` added in sorted position)
   and the "no cross-package / node builtin import" floor follows (33 → 39). Any extra, renamed
   or missing file still fails (mutant M21). Red before: 54/55 on the `src` layout test; after
   **55/55** (`tests/f01` **75/75**, ×3). Diff `+18/−5`, test count unchanged, no assertion
   removed.
2. `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — an `F06_EXPORTS` block with
   the eight REQ-F06-9 runtime symbols (`adviceSchema`, `adjustmentTypeSchema`,
   `adjustmentParamsSchema`, `adjustmentSchema`, `agentSnapshotSessionSchema`,
   `agentSnapshotSchema`, `proposedAdjustmentSchema`, `agentOutputSchema`) joins the exact
   runtime-surface comparison, which stays `toEqual([...].sort())` = **48** symbols (was 40).
   The six F06 types are erased at runtime; module-private helpers stay out (mutants M20).
   Red before: 205/206 with a measured diff of **exactly** the eight contracted symbols; after
   **206/206**. Diff `+24/−0`.

No other `tests/**` file was touched: `tests/f04/dependency-contract.test.mjs` needed no F06
action (`B-02-06` closed at the F05 gate — `tests/f04` **121/121**).

## PM Rulings on the QA Notes (no code change, no rework)

1. **Dev bounds the card does not state are deliberately not pinned** (`weeksLeft` 0-104,
   `vdot`/`goalVdot` > 0 ≤ 100, `plannedKm`/`doneKm` 0-500, `lastActivity.kind` 1-50,
   `avgPace_s_per_km` ≥ 0, `avgHr` 25-250, `maxWeeklyIncreasePct` 0-100,
   `currentWeek.sessions` ≤ 14, `allowedAdjustmentTypes` ≤ 4) — **confirmed as PM defaults in
   force; accept as-is.** QA pinned only what the card states and did not turn a DR-18 default
   into a requirement (it accepts 14 sessions without pinning a ceiling) — correct. The
   **Phase 18 context-builder card** and the **Phase 8 rule-engine card** may tighten any of
   them with their own card line + record; nothing is weakened here.
2. **`__proto__` inside `params` is skipped by zod's `z.record`, not rejected** (dev
   Assumption 4, QA probe) — **accept as-is, no code change, no backlog.** What matters is the
   security invariant, which QA pinned: no `Object.prototype` pollution, the parsed record's
   prototype unchanged, only JSON-stable primitives materialized, ≤ 20 keys, and a nested
   object under `constructor` **is** rejected (`invalid_union` at `['constructor']`); an own
   `__proto__` key on `AgentOutput` **is** rejected (`unrecognized_keys` on the root path).
   A future card that wants an explicit `__proto__` rejection can add it; the boundary stays
   safe either way because the schema never recurses into untrusted structure.
3. **`params` string values are not control-character-stripped** — **accept as-is; `B-02-08`
   extended** (literal REQ-F06-2: plain `string ≤ 200`; same class as the F04/F05 plain-bounded
   fields). `reason`, `message`, `userNote` and every other AI-facing text field do go through
   `safeTextSchema`. The **Phase 8 diff/undo UI** must render `params` values as text
   (AGENTS.md untrusted-free-text rule); the Phase 8 rule-engine card may decide whether
   `params` values must be stripped, with its own card line + record.
4. **Duplicate entries in `limits.allowedAdjustmentTypes` are accepted** — **accept as-is, no
   backlog.** Only `safetyFlags` bans duplicates, exactly as REQ-F06-7 states; the array is
   still capped at 4, so the surface is bounded and the Phase 8/21 validator dedupes.
5. **One extra erased type export, `AgentSnapshotSession`** — **accept as-is, no backlog**
   (same class as the accepted F05 `PlannedTarget`, DR-27 B). It is erased at runtime, the exact
   48-symbol runtime pin is unaffected, the source scan pins the runtime export list exactly,
   and Phases 18-21 can name the block without re-inferring it. It may be dropped on request.
6. **Duplicated module-private enums** (`engine|ai`, `info|warn|alert`,
   `quality|long|strength`, `base|build|peak|taper` and the `ruleId` 1-20 bound) — **accept
   as-is for Phase 2; deviation from DR-17 recorded; new `B-02-12` (non-blocking).** The
   developer is right that the exact 48-symbol barrel pin leaves no option inside this card:
   exporting one shared definition would widen the public surface and break the DR-27 A pin,
   while importing a private schema across modules is impossible. `injuryHistorySchema` (F03),
   `fitnessProfileSchema.shape.*`, `goalSchema.shape.*`, `adjustmentTypeSchema`/
   `adjustmentParamsSchema`, `recordBaseShape`, `ulidSchema`, `localDateSchema`,
   `weekdaySchema`, `isoDateTimeSchema` and `safeTextSchema` **are** reused, and
   `proposedAdjustmentSchema` is defined once (AC-F06-8). **Owner of the fix: the Phase 8
   rule-engine card**, which is the first consumer that needs those literals outside one
   module — it may export single shared definitions if it also widens the barrel pin in its own
   card. DR-17's "one definition per enum" stays the standing rule for new enums.
7. **`safeTextSchema` usage vs plain bounded strings inside the snapshot** —
   **accept as-is.** Every AI-facing text field (`summary`, `observations[]`,
   `recommendations[].text`/`basis`, `questionsForUser[]`, narrative `reason`, `userNote`,
   engine/advice `message`) goes through `safeTextSchema`; `lastActivity.kind` and
   `agentSnapshotSession.kind` are plain `1-50` structural labels, same as
   `PlannedSession.kind`/`Template` session `kind` (F05 → `B-02-08`). No new requirement.
8. **Guardrail logic is deliberately not in the schema** ("never harder after pain", "AI never
   proposes harder training") — **confirmed as the contract.** These belong to
   `validateAdjustment` (Phase 8) and `validateAgentOutput` (Phase 21); the schemas fix shape
   and bounds only. A parsed `AgentOutput` must never be read as "safe to apply".

Other dev assumptions accepted as-is, no backlog: `adjustmentParamsSchema` reporting the 21-key
rule on the record path and a bad value on the value's own path; `z.number()` rejecting `NaN`/
`Infinity` in zod 4.6.7 so no `.finite()` is needed; `lastActivity` required-and-nullable while
`last4Weeks: []`/`sessions: []` are accepted; `neededRatePerWeek` a plain finite number (it may
legitimately be negative); the `ruleId` cross-field rules implemented as a `.superRefine` that
still returns the same `ZodObject`; `agentSnapshotSessionSchema` not cross-checking `done`
against a derived session status (F05/DR-18 stores no status); no source scans inside the
colocated tests (`node:` imports are forbidden under `packages/shared/src` — QA owns those).

## Records

- **`B-02-11` — OPEN (new, must close before the Phase 02 gate):** F06 is **uncommitted at gate
  time** (branch `phase-02-shared-schemas` + uncommitted F06 working tree), so all F06 evidence
  is working-tree evidence (same class as `B-02-02`/`B-02-03`/`B-02-04`/`B-02-07`/`B-02-09`).
  **Commit is AUTHORIZED** (`phase-02: advice, adjustment and agent output schemas [F06]`,
  explicit paths only — never `git add -A`, so `apps/web/.vite/` and `.openidea/` cannot be
  swept in), then QA re-runs from a fresh `git clone` at that commit: `pnpm install
  --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`), `pnpm test` **40 files
  / 881 tests** with `NODE_ENV` unset, `development`, `test`, `production`, `pnpm format:check`
  0, `pnpm build` 0 (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, PWA
  artifacts, precache 7 entries / 347.71 KiB), `tests/f01` **75/75**, `tests/f02` 38/38,
  `tests/f03` 76/76, `tests/f04` **121/121**, `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07`
  56/56 (510), QA Phase 02 suites **1716** Vitest (f01 206 + f02 312 + f03 401 + f04 339 + f05
  326 + f06 132) + **137** `node --test` (107 + 30). One commit/clone may cover
  `B-02-02`…`B-02-04`/`B-02-07`/`B-02-09` too if F01–F06 are committed together, with explicit
  paths only and every number verified.
- **`B-02-12` — OPEN (new, non-blocking):** the F06 `agent.ts`/`advice.ts`/`adjustment.ts`
  module-private enum literals (`engine|ai`, `info|warn|alert`, `quality|long|strength`,
  `base|build|peak|taper`, the `ruleId` 1-20 bound) repeat literals that F05/F04 also keep
  private — a **DR-17 deviation forced by the exact 48-symbol barrel pin**. The **Phase 8
  rule-engine card** (first multi-module consumer) decides whether to export single shared
  definitions with its own barrel widening; DR-17 stays the standing rule for new enums.
- **`B-02-08` — extended (non-blocking):** now also names `Adjustment.params` string values
  (plain `string ≤ 200`, no control-character stripping; literal REQ-F06-2). The **Phase 8
  diff/undo UI** must render `params` values as text.
- **`B-02-02` / `B-02-03` / `B-02-04` / `B-02-07` / `B-02-09`** — unchanged, still required
  before the Phase 02 gate unless the orchestrator has already committed F01–F05.
- **`B-02-05` / `B-02-10`** — unchanged (non-blocking).
- **`B-01-01` / `B-02-01` / `B-02-06`** — closed, not reopened. Standing gate checks passed
  again here: **8** `Done` lines; four-environment `pnpm test`.
- **DR-28** (new, in `docs/reports/decisions.md`) — A: the two F06 QA guard adaptations
  confirmed in writing (39-file `src` pin, 48-symbol barrel pin); B: the eight note rulings
  (1 → PM defaults confirmed in force, 2 → `__proto__` skip accepted, 3 → `B-02-08` extended,
  4/5/7/8 → accepted as-is, 6 → duplicated private enums accepted for Phase 2 → `B-02-12`).
- **Card amendment (PM-owned, no scope change):** the **F07** card's "QA-owned only" line did
  not name the guards F07 will invalidate. Named now: `tests/f01/workspace-contract.test.mjs`
  (recursive exact `packages/shared/src` pin **39 → 43/44** files — `review/enums.ts`,
  `review/translation.en.ts` plus the colocated `review/*.test.ts` files the dev report lists)
  and `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (exact runtime surface
  **48 → 93** symbols, the 45 REQ-F07 runtime exports: `REVIEW_ENUMS_SCHEMA_VERSION`, the 20
  id/range arrays, the 21 schemas incl. `oneToFiveSchema`, `describeRpe`, `REVIEW_ENUMS` and
  `REVIEW_TRANSLATION_EN`; QA confirms the measured exact set, PM re-confirms at the F07 gate).
  `tests/f04/dependency-contract.test.mjs` needs **no** F07 action (`B-02-06` closed).

## Regression State After This Gate

- `tests/f01` **75/75** (×3), `tests/phase-02` Vitest **1716/1716** across 29 files (×3
  identical: f01 206 + f02 312 + f03 401 + f04 339 + f05 326 + f06 **132**), `tests/phase-02`
  `node --test` guards **137/137** (f01-source-scan 10, f01-vite-ignore-config 14,
  f01-workspace-manifest 9, f02-source-scan 8, f02-timezone-sweep 3, f03-source-scan 20,
  f04-source-scan 20, f05-source-scan 23, **f06-source-scan 30**), `tests/f04` **121/121**.
- Root: `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`),
  `pnpm test` **40 files / 881 tests** in all four `NODE_ENV` environments (was 37/772 at the
  F05 gate; +3 colocated files, +109 tests), `packages/shared` **20 files / 680 tests**,
  `pnpm format:check` 0, `pnpm build` 0 matching the pinned baseline.
- Phase 01 suites: `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` **121/121**, `tests/f05`
  89/89, `tests/f06` 56/56, `tests/f07` 56/56 — **no red suite anywhere** (the full phase
  regression per `WORKFLOW.md` §3 runs at the phase gate).
- No file outside `packages/shared/src/**` (three new modules, three colocated test files, the
  barrel), `tests/f01/workspace-contract.test.mjs`, `tests/phase-02/f06-*/**`, the F06 test
  report and the reports was touched by F06. `apps/api`, `apps/web`, root `package.json`, root
  `vitest.config.ts`, `pnpm-lock.yaml`, `scripts/**`, `db/**` untouched — no network, no UI, no
  storage, no dependency, no secret in this feature. `packages/shared/src/units/barrel.test.ts`
  was **not** edited.

No escalation: no behavior-changing spec contradiction arose in F06. The owner-awareness items in
`plan.md` §"Owner Decisions Needed" (DR-18 defaults incl. the required
`AgentOutput.schemaVersion`, DR-20, DR-22) are unchanged and non-blocking.
