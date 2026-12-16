# F06 Developer Report

## Task
F06 — Schemas: `Advice`, `Adjustment`, `AgentSnapshot`, `AgentOutput`

Branch: `phase-02-shared-schemas`. Implemented exactly the F06 card contract: three schema
modules in `packages/shared/src/domain/`, the barrel update, and three colocated unit-test
files. No `tests/**`, PM doc, spec, config, dependency, `apps/**` or `.openidea/` file was
touched.

## Files Changed
- `packages/shared/src/domain/advice.ts` (new) — `adviceSchema`, `type Advice` (REQ-F06-1).
- `packages/shared/src/domain/adjustment.ts` (new) — `adjustmentTypeSchema`,
  `type AdjustmentType`, `adjustmentParamsSchema`, `adjustmentSchema`, `type Adjustment`
  (REQ-F06-2, REQ-F06-3).
- `packages/shared/src/domain/agent.ts` (new) — `agentSnapshotSessionSchema`,
  `agentSnapshotSchema`, `type AgentSnapshot`, `proposedAdjustmentSchema`,
  `type ProposedAdjustment`, `agentOutputSchema`, `type AgentOutput` (REQ-F06-4…REQ-F06-7).
  Also exports `type AgentSnapshotSession` (see Assumptions 7).
- `packages/shared/src/index.ts` (edited) — three added `export *` lines
  (`./domain/adjustment`, `./domain/advice`, `./domain/agent`) so the eight REQ-F06-9 runtime
  symbols reach the barrel (REQ-F06-9).
- `packages/shared/src/domain/advice.test.ts` (new) — 22 tests.
- `packages/shared/src/domain/adjustment.test.ts` (new) — 35 tests.
- `packages/shared/src/domain/agent.test.ts` (new) — 52 tests.
- `docs/reports/phase-02/features/F06-advice-adjustment-agent-schemas-dev-report.md` (this
  report).

`packages/shared/src` now holds exactly **39** files (was 33): the six new files are
`domain/{advice,adjustment,agent}{,.test}.ts`. The barrel exposes exactly **48** runtime
symbols (was 40); verified by bundling the barrel with esbuild and listing `Object.keys`:
`count: 48`, including `adviceSchema`, `adjustmentTypeSchema`, `adjustmentParamsSchema`,
`adjustmentSchema`, `agentSnapshotSessionSchema`, `agentSnapshotSchema`,
`proposedAdjustmentSchema`, `agentOutputSchema`. All seven F06 types (`Advice`, `Adjustment`,
`AdjustmentType`, `AgentSnapshot`, `AgentSnapshotSession`, `ProposedAdjustment`,
`AgentOutput`) are erased at runtime.

## How To Run
```sh
cd /Users/user/Documents/Latihan/coachy
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test                      # ×4 NODE_ENV: unset, development, test, production
pnpm format:check
pnpm build

# F06 modules only
npx vitest run --root packages/shared src/domain/advice.test.ts \
  src/domain/adjustment.test.ts src/domain/agent.test.ts
```

## Tests Added
Colocated Vitest unit tests (`packages/shared/src/domain/*.test.ts`), 109 tests total,
written from the requirement before the implementation:

| File | Tests | Coverage |
|---|---|---|
| `advice.test.ts` | 22 | happy path engine + AI advice, cross-field `source`/`ruleId` both directions (AC-F06-1), source/severity accept-reject, `ruleId` 1-20 + null, `message` 400/401, control-char stripping with `\n`/`\t` kept, HTML + prompt-injection text kept verbatim, date/ULID links, envelope identity + `schemaVersion`/`deletedAt` hygiene, unknown key, non-object `safeParse`, barrel identity |
| `adjustment.test.ts` | 35 | exactly the four v2 §5.4 types and rejection of all seven Review §6.2 types (AC-F06-2), flat `params` accept/reject (20 vs 21 keys, 200 vs 201-char string, 1 vs 51-char key, empty key, nested object/array/deep chain, non-record, function, `Infinity`), `__proto__` key dropped without pollution, every status + `appliedAt` null/ISO, `targetWeekNo` 1-104/null, non-ULID `targetSessionId`, 400/401 `reason`, cross-field `ruleId`, envelope identity, unknown key, undeclared `params` keys treated as data, barrel identity |
| `agent.test.ts` | 52 | compact session shape/bounds (AC-F06-4/5), full §5.3 snapshot happy path with owner-like synthetic numbers, `lastActivity: null` / `last4Weeks: []` / empty engine arrays, boundaries (20 vs 21 advice, 10 vs 11 engine proposals, 12 vs 13 `last4Weeks`, 14 vs 15 sessions), every AC-F06-5 rejection (`snapshotVersion: 2`, `confidence: 'unknown'`, `feasibility: 'impossible'`, `phase: 'recovery'`, 1 or 3-entry `easyPaceRange`, 201-char `userNote`, out-of-scope `allowedAdjustmentTypes`), unknown key at **every** nesting level, envelope-free assertions (AC-F06-9), §5.4 output happy path + every AC-F06-6 rejection (missing/`=2` `schemaVersion`, 6 observations, 3 questions, 6 recommendations, 6 proposals, 401-char summary, `priority: 'urgent'`, `safetyFlags: ['injury']`, duplicate flags), untrusted text for `summary`/`observations`/`recommendations[].text|basis`/`questionsForUser`/`userNote`/`reason` (AC-F06-7), credential-looking keys rejected, `proposedAdjustmentSchema` reused by snapshot engine and output (same accept/reject outcome), `safeParse` never throws, barrel identity |

Test-helper conventions follow the existing colocated suites: strict-object unknown-key
failures are asserted on the **parent** path with the key name in `issue.keys` and in
`issue.message` (DR-25 B); every rejection also asserts a non-empty message.

## Commands Run
| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 499ms using pnpm v10.18.0` |
| `pnpm lint` | PASS | `> eslint .` (no findings, exit 0) |
| `pnpm typecheck` | PASS | 8 × `typecheck: Done` (`grep -c "typecheck: Done"` → `8`); tail `apps/web typecheck: Done` / `packages/storage typecheck: Done` / `packages/shared typecheck: Done` |
| `pnpm test` (NODE_ENV unset) | PASS | `Test Files  40 passed (40)` / `Tests  881 passed (881)` |
| `pnpm test` (`NODE_ENV=development`) | PASS | `Test Files  40 passed (40)` / `Tests  881 passed (881)` |
| `pnpm test` (`NODE_ENV=test`) | PASS | `Test Files  40 passed (40)` / `Tests  881 passed (881)` |
| `pnpm test` (`NODE_ENV=production`) | PASS | `Test Files  40 passed (40)` / `Tests  881 passed (881)` |
| `pnpm format:check` | PASS | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `apps/web build: files generated` / `dist/sw.js` / `dist/workbox-abeb32eb.js` / `apps/web build: Done` |
| `npx vitest run --root packages/shared` (module focus) | PASS | `advice.test.ts (22 tests)`, `adjustment.test.ts (35 tests)`, `agent.test.ts (52 tests)`, `Test Files 40 passed`, `Tests 881 passed` |

`packages/shared` has no `build` script (root `build` runs `pnpm -r --if-present run build`,
so the pure package contributes typecheck + tests only; the web build consumed nothing from
these modules).

## Assumptions
1. **`adjustmentParamsSchema` shape.** Implemented as
   `z.record(z.string().min(1).max(50), z.union([z.string().max(200), z.number(), z.boolean(), z.null()])).refine(≤ 20 keys)`,
   annotated with the card's `z.ZodType<Record<string, string | number | boolean | null>>`.
   Error paths: the 21-key rule reports on the record itself (`['params']` inside an
   adjustment); a bad **value** reports the value's own path (`['params','note']`,
   `['params','nested']`) — both pinned by tests.
2. **Bounds the card does not state** (DR-18 "sanity bounds everywhere"; no new requirement,
   only nonsense rejection): snapshot `weeksLeft` int 0-104; `vdot`/`goalVdot` > 0 ≤ 100;
   `neededRatePerWeek` a plain finite number (it may legitimately be negative when the athlete
   is already ahead); `easyPaceRange_s_per_km` entries ≥ 0 with cardinality enforced by
   `z.tuple` (the card prints `[number, number]` and no pace bound); `plannedKm`/`doneKm`
   0-500; `last4Weeks[].avgRpe` int 1-10 or null, `missed` int ≥ 0 with **no** ceiling (the
   card says "integer ≥ 0"); `lastActivity.avgPace_s_per_km` ≥ 0, `avgHr` int 25-250 or null,
   `rpe` int 1-10 or null, `kind` 1-50, `plannedKm`/`actualKm` 0-500; `engine.advice[].ruleId`
   1-20; `limits.maxWeeklyIncreasePct` 0-100; `currentWeek.sessions` ≤ 14 (the F05 plan-week
   ceiling); `allowedAdjustmentTypes` ≤ 4.
3. **`lastActivity` is required-and-nullable, not optional** (the card writes
   "`{...}` or `null`"), so `lastActivity: undefined` is rejected; `last4Weeks: []` and
   `sessions: []` are accepted (no lower bound in the card). Pinned both ways.
4. **`__proto__` in `params`.** zod 4.6.7's `z.record` skips a `__proto__` key entirely: it is
   neither validated nor materialized in the output, so it can never pollute a prototype and
   never counts toward the 20-key ceiling. Pinned in `adjustment.test.ts` (accepted, key
   absent, `Object.getPrototypeOf` unchanged, `({}).polluted === undefined`). Flagged for QA
   as a behavior note, not a defect.
5. **Duplicated private enum literals (deviation from DR-17's "one definition per enum").**
   `domain/plan.ts` (F05) keeps `quality|long|strength` and `base|build|peak|taper` in
   **module-private** schemas. The card fixes the barrel at exactly 48 runtime symbols, so
   `agent.ts` may not export or import a shared copy; it therefore repeats both literals as
   module-private consts (`snapshotSlotSchema`, `snapshotPhaseSchema`). The same applies to
   `engine|ai` and `info|warn|alert` (private in `advice.ts`, `adjustment.ts` and `agent.ts`)
   and to `ruleId`'s 1-20 bound. A future card that wants one shared export must widen the
   barrel pin in its own card. Everything that **is** exportable is reused, not repeated:
   `injuryHistorySchema` (F03), `fitnessProfileSchema.shape.experienceMonths`/`runsPerWeek`
   (F03), `goalSchema.shape.distance_m`/`time_s`/`raceDate` (F03),
   `adjustmentTypeSchema`/`adjustmentParamsSchema` (this feature), `recordBaseShape`,
   `ulidSchema`, `localDateSchema`, `weekdaySchema`, `isoDateTimeSchema`, `safeTextSchema`.
6. **`proposedAdjustmentSchema` is defined once** in `agent.ts` and used by both
   `agentSnapshotSchema.engine.proposedAdjustments` and
   `agentOutputSchema.proposedAdjustments` (REQ-F06-6). Its use is proven by tests that feed
   the same object to all three validators and get the same accept/reject outcome; a source
   scan for a second definition is QA's (AC-F06-8).
7. **One extra exported type**: `type AgentSnapshotSession` (the inferred type of
   `agentSnapshotSessionSchema`). It is erased at runtime, so the exact 48-symbol runtime pin
   is unaffected; it exists so later phases (18-21) can name the block without re-inferring
   it. Same class as the accepted F05 `PlannedTarget` type (DR-27 B). It can be dropped on
   request.
8. **`AgentOutput.schemaVersion` is required and literal `1`** (DR-18), even though the §5.4
   example omits it. `schemaVersion` is therefore also **not** an envelope key on the output:
   it is the document version. Phase 21 must state the field in the system prompt.
9. `z.number()` in zod 4.6.7 already rejects `NaN` and `Infinity`, so `params` numbers need no
   `.finite()`; `Infinity` as a `params` value is rejected (pinned).
10. No I/O, clock, randomness, `console.`, network call, `any`, `eval`/`Function` or
    `zod/mini` anywhere in the three modules; all free text goes through `safeTextSchema`.

## Known Gaps
1. **`tests/f01/workspace-contract.test.mjs` is red by design** — the point-in-time
   `packages/shared/src` file-set pin is still the F05 set (33 files) and the recursive
   listing now carries the six F06 files. Evidence: `node --test
   tests/f01/workspace-contract.test.mjs` → `# tests 55 / # pass 54 / # fail 1`; the single
   failure is `src contains only .ts files in the Phase 02 plan layout (F01 + F02 + F03 + F04
   + F05 set, extended per feature)` with exactly `domain/adjustment{,.test}.ts`,
   `domain/advice{,.test}.ts`, `domain/agent{,.test}.ts` as the diff. QA-owned: the card's
   "QA-owned only" line and DR-27 A fix the expected number at **39** files (33 → 39). Not
   edited by me (DR-10 rule 1 / DR-14 item 5).
2. **`tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` is red by design** — the
   exact runtime-surface pin still expects 40 symbols and now receives 48. Evidence:
   `npx vitest run --config tests/phase-02/vitest.config.ts` → `Test Files 1 failed | 22
   passed (23)`, `Tests 1 failed | 1583 passed (1584)`; the failure is `exports exactly the
   contracted runtime surface (plus ULID_LENGTH)` at `barrel.test.ts:121`, diffing in the
   eight F06 symbols. QA-owned: the card names the 40 → **48** extension and the eight
   symbols. Not edited by me.
3. `tests/f04/dependency-contract.test.mjs` needed (and got) no action — the card states the
   DR-14 adaptation landed in F05 and `B-02-06` is closed (DR-27 A); my run of the Phase 02
   config above shows no `tests/f04` failure.
4. **Duplicated module-private enums** (Assumption 5) — a DR-17 deviation forced by the exact
   barrel pin. PM may want to record it; a later card can add one exported definition if it
   also widens the pin.
5. `params` string values are bounded but **not** control-character-stripped: the card says
   plain `string ≤ 200`, while `reason`, `message`, `userNote` and every AI text field go
   through `safeTextSchema`. Same class as backlog `B-02-08`; the Phase 8 diff/undo UI must
   render `params` values as text. No code change made beyond the card.
6. `allowedAdjustmentTypes` accepts duplicate entries (only `safetyFlags` bans duplicates, as
   the card states). `agentSnapshotSessionSchema` accepts any `kind`/`slot` combination except
   the three fixed slots; it does not cross-check `done` against a session status (status is
   derived, not stored — F05/DR-18).
7. Guardrails ("never harder after pain", "AI never proposes harder training") are **not**
   schema rules, per the card: they belong to `validateAdjustment`/`validateAgentOutput`
   (Phase 8 / Phase 21).

## Safety-Critical Code To Review
- **`agentOutputSchema` is a trust boundary for LLM output** (external, adversarial input).
  QA should attack it beyond my tests: unknown keys at every level, over-long strings, nested
  `params` objects/arrays, `__proto__`/`constructor` keys, duplicate `safetyFlags`, prototype
  pollution, and JSON documents that claim to be a record (`id`/`createdAt` must fail).
- **`adjustmentParamsSchema` flattening** — property-based test idea: for any accepted
  `params`, every value is a primitive and `Object.keys(params).length ≤ 20`; for any input
  containing an object/array value at a non-`__proto__` key, parsing fails (no recursion, no
  throw). Pinned pointwise in `adjustment.test.ts`; a property test would harden it.
- **Untrusted free text** (`Advice.message`, `Adjustment.reason`, `AgentOutput.*`,
  snapshot `userNote`, `engine.advice[].message`): control characters stripped, `\n`/`\t`
  kept, HTML never escaped into markup and never executed, 400/200-char bounds enforced. QA
  owns the tree-level scans (no `eval`/`Function`, no `console.`, no I/O, no `apiKey`/`token`
  fields).
- **Purity**: no clock, no randomness, no I/O in the three modules; `AgentSnapshot.asOf` is
  supplied by the caller (Phase 18 builder), never read here.
