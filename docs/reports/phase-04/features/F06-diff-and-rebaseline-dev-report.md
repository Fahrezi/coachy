# F06 Developer Report

## Task

F06 — `diffPlans(a, b)` and `rebaselinePlan(plan, newVdot, now)` (`features/F06-diff-and-rebaseline.md`,
`COACH_APP_BUILD_PLAN_V2.md` §4.3 / §4.2 item 6, DR-50 §A9-§A10): the dynamic half of the plan — a
field-by-field diff of two plan versions, and a re-baseline that re-resolves **only future weeks**
from a new VDOT, freezes `startDate <= now` byte-for-byte and returns `{ newPlan, diff }`.

## Files Changed

- `packages/planner/src/diff.ts` — **new** (397 lines). `diffPlans(a, b)` plus the three contracted
  types (`SessionDiff`, `WeekDiff`, `PlanDiff`). Weeks matched by `weekNo` and reported ascending;
  sessions matched by `(day, slot, id)` and sorted by the same three string values; week-level
  `changedFields` in the REQ-F06-2 order `phase`, `startDate`, `plannedKm`, `isRecovery`, session-level
  in `date`, `kind`, `title`, `plannedDistanceM`, `targets`, `strengthTemplate`; `before` / `after`
  rebuilt field by field (deep copies). Pure: the only import is `@coach/shared` **types**.
- `packages/planner/src/rebaseline.ts` — **new** (288 lines). `rebaselinePlan(plan, newVdot, now)`:
  `week.startDate <= now` passes through untouched, every future week is re-priced from
  `trainingPaces(newVdot)` (+ the label's own `±N s` offset) for the six VDOT tokens only, `version + 1`,
  `updatedAt = ${now}T00:00:00.000Z`, every other envelope field verbatim, `planSchema.parse`, then
  `diff = diffPlans(plan, newPlan)`.
- `packages/planner/src/diff.test.ts` — **new** (483 lines, **27** tests).
- `packages/planner/src/rebaseline.test.ts` — **new** (871 lines, **66** tests).
- `packages/planner/src/index.ts` — **3 added lines**: `diffPlans` + `PlanDiff`/`SessionDiff`/`WeekDiff`
  type re-exports and `rebaselinePlan` (barrel runtime surface **7 → 9** names, DR-51 B / DR-52 G).
- `packages/planner/src/index.test.ts` — **+61 lines**: the runtime-surface array extended **additively
  and exactly** to the nine names, identity pins for the two new functions, an end-to-end
  `generatePlan → rebaselinePlan → diffPlans` barrel arm, and the three F06 type exports (9 → **11**
  tests in the file).
- `docs/reports/phase-04/features/F06-diff-and-rebaseline-dev-report.md` — this report.

**`packages/planner/src/generate-plan.ts` was not edited.** REQ-F06-7's label form is already the
delivered behaviour: `resolveTargets` uses `const label = segment.pace` (`generate-plan.ts:1123`) — the
**source token string including its offset** — and prices it through `parsePaceToken` in
`resolveTokenPace`, so `threshold+5s` / `marathon-10s` / `rep+20s` reach the plan verbatim. No silent
snapshot regeneration is needed and none happened: the QA-owned F05 owner snapshot is **22/22 green**
with this delivery (measured below). F06 is therefore **output-neutral for `generatePlan`** (N-05).

Nothing else changed: `packages/planner/src` is exactly **17** files (13 → 17, DR-51 B), no
`packages/shared`, `packages/fitness`, `templates/`, `package.json`, `tsconfig.json`,
`pnpm-lock.yaml`, root config or `tests/**` file was touched.

## How To Run

```sh
# root gates (all measured below)
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test                                   # x4 NODE_ENV
pnpm format:check
pnpm build

# focused: the planner project (nine files)
pnpm vitest run --config vitest.config.ts packages/planner

# the two new modules only
pnpm vitest run --config vitest.config.ts packages/planner/src/diff.test.ts
pnpm vitest run --config vitest.config.ts packages/planner/src/rebaseline.test.ts

# isolated QA runners (measured for the hand-off, not edited)
pnpm vitest run --config tests/phase-04/vitest.config.ts
node --test tests/f01/*.test.mjs
node --test --test-concurrency=1 tests/f04/*.test.mjs
node --test --test-concurrency=1 tests/f05/*.test.mjs
node --test --test-concurrency=1 tests/f06/*.test.mjs
node --test --test-concurrency=1 tests/f07/*.test.mjs
pnpm vitest run --config tests/phase-02/vitest.config.ts
pnpm vitest run --config tests/phase-03/vitest.config.ts
```

## Tests Added

`packages/planner/src/diff.test.ts` — 27 cases (hand-built `Plan` fixtures, so every difference under
test is exactly one field):

- **AC-F06-1** — `diffPlans(a, a)` is `identical` with `changedWeeks === []`; two deep-equal plans are
  identical; a changed pace is one changed session with `changedFields ['targets']` and both deep-copied
  sides; `date`-only, `title`+`plannedDistanceM` (canonical order), `kind`+`strengthTemplate` and
  `targets`-length changes; an added/removed session with the correct `null` side; a session that moved
  to another day is `removed` + `added`; a strength session with no targets is not reported beside its
  changed week-mate.
- **REQ-F06-2 / AC-F06-1** — a week `phase` change is `changedFields ['phase']` with `sessions: []`; the
  four week fields in canonical order; an added and a removed week with the correct `null` side (their
  sessions listed as `added` / `removed`); an unchanged week is never listed.
- **AC-F06-2** — weeks ascending by `weekNo` even when the input `weeks` arrays are out of order;
  sessions sorted by `(day, slot, id)` (asserted as explicit day ids `mon`, `sat`, `sun` and ids);
  determinism across calls and across an equal copy of the right-hand side (`JSON` byte equality).
- **AC-F06-2 (deep copies / purity)** — neither input is mutated (byte snapshots before/after); mutating
  `before` / `after` (label, title, `plannedKm`, `pop()`) never reaches either plan; no `before` / `after`
  object — down to `targets[0]` — is an input object by reference.
- **B-03-06 fail-closed** — eight hostile `a` / `b` values (`null`, `undefined`, array, string, number,
  symbol, missing `weeks`, week without `sessions`) each raise `RangeError` (never `TypeError`) naming the
  argument and the value (`Expected a to be a Plan object … null`,
  `Expected b.weeks to be an array of plan weeks … a string "nope"`).

`packages/planner/src/rebaseline.test.ts` — 66 cases. The plan under test is a real `generatePlan` result
from a synthetic eight-week template whose sessions carry **every** label form (`easy_slow`, `easy_fast`,
`marathon`, `threshold+5s`, `interval-5s`, `rep+20s`, `marathon-10s`, `goal`, `current_race`) plus
strength sessions with no targets; `now = '2026-12-17'` (a Thursday inside week 4) is the mid-plan case.

- **AC-F06-3 (frozen past)** — every week with `startDate <= now` (weeks 1-4) is `JSON`-byte-identical and
  deep-equal (ids, order, `plannedKm`, `isRecovery`, targets); `diff.changedWeeks` is exactly
  `[5, 6, 7, 8]`; the week-4 recovery week — the one the +10 %/recovery machinery would rewrite — is
  untouched; boundaries `now = '2026-12-14'` (that week frozen) / `'2026-12-15'` / `'2026-12-13'` (that
  week future); `now` on the last week changes nothing at all (`identical`, `changedWeeks []`) while
  `version` and `updatedAt` still move.
- **AC-F06-4 (future weeks)** — every VDOT-derived target equals `trainingPaces(32)[field] + offset`
  (all six tokens asserted present); `goal` and `current_race` targets are byte-equal to the originals
  (`goal` pace = the plan's own `roundHalfUp(time_s / km)`); every non-target field (distances, kind,
  title, date, day, slot, `plannedKm`, `phase`, `isRecovery`, ids, week order) is unchanged; every changed
  session reports exactly `['targets']` and every changed week exactly `[]`; strength sessions stay
  target-less and unlisted; `newVdot 32` is strictly faster and `newVdot 27` strictly slower;
  **no per-week re-blend** (all future `easy_slow` targets resolve to the same number); a future week
  whose only target is `goal` is reported `unchanged` (hand-built one-week plan).
- **AC-F06-5 (envelope)** — `id`, `schemaVersion`, `createdAt`, `deletedAt`, `templateId`, `inputHash`
  verbatim; `version + 1`; `updatedAt = ${now}T00:00:00.000Z`; `planSchema.safeParse(...).success === true`;
  same week count and order; `diff` deep-equals `diffPlans(plan, newPlan)`; the input plan is not mutated;
  two identical calls give `JSON`-identical results; a second re-baseline with the same `newVdot`/`now`
  leaves the weeks equal (idempotent in paces) and only moves `version`/`updatedAt`; `version`
  `Number.MAX_SAFE_INTEGER - 1` increments to `Number.MAX_SAFE_INTEGER`, `Number.MAX_SAFE_INTEGER` raises a
  `RangeError` naming `plan.version` (`B-02-10`).
- **AC-F06-6** — `now` one day before the plan / at the plan start − 1 day re-paces all eight weeks;
  `now` past the last week leaves every week equal and still bumps the envelope.
- **REQ-F06-7 / AC-F06-7 (labels)** — every `generatePlan` label parses via `parsePaceToken`; the exact
  nine-label set of the fixture is pinned (offset forms included); a re-baseline never rewrites a label;
  a hand-edited `'threshold+'` label in a future week raises a `RangeError` naming the label; a
  `'<script>alert(1)</script>'` label is rejected as data (message carries it as plain text, never
  rendered); a frozen week's unparseable label is never read (no throw, week unchanged).
- **AC-F06-8 (fail-closed)** — 14 invalid plans (`null`, `undefined`, string, array, symbol, `{}`, missing
  `weeks`, empty `weeks`, invalid week `startDate` `'2026-13-01'`, a week with no sessions, an empty target
  label, `paceSecPerKm 3601`, `version 0`, an unknown field) → `RangeError` naming `plan`; 10 invalid
  `newVdot` values (`0`, `-1`, `NaN`, `±Infinity`, string, `null`, `undefined`, boolean, symbol) →
  `RangeError` naming `newVdot`; 9 invalid `now` values (`''`, `'2026-2-3'`, `'2026-02-30'`, `'2026-13-01'`,
  an ISO instant, number, `null`, `undefined`, symbol) → `RangeError` naming `now`; **never a `TypeError`**;
  a `trainingPaces` `RangeError` propagates untouched (`newVdot 1e300` → the model's own
  "Expected a whole-second pace …"); an invalid argument leaves the plan byte-identical.
- **Adversarial / property** — a deterministic sweep over 11 `now` values × 7 `newVdot` values
  (24 … 45): the past is always byte-equal, only VDOT-token paces move, labels/dates/distances never
  change and no frozen week appears in the diff; plus a clock/TZ-independence arm (same arguments → same
  bytes, `updatedAt` derived from `now` only).

`packages/planner/src/index.test.ts` — the runtime surface is the exact nine names, the two new
functions are re-exported by identity, a plan generated through the barrel re-baselines through the
barrel (`version + 1`, `updatedAt`, `diff` equals `diffPlans(...)`), and the `PlanDiff` / `WeekDiff` /
`SessionDiff` types are consumed by a caller.

## Commands Run

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (0) | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 495ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (0) | `> eslint .` (no findings) |
| `pnpm typecheck` | PASS (0) | **8** `Done` lines (`apps/api`, `apps/web`, `packages/{agent,coach-engine,shared,storage,fitness,planner}` → `packages/planner typecheck: Done`) |
| `pnpm test` (`NODE_ENV` unset) | PASS | `Test Files  64 passed (64)` / `Tests  1951 passed (1951)` |
| `pnpm test` (`NODE_ENV=development`) | PASS | `Test Files  64 passed (64)` / `Tests  1951 passed (1951)` |
| `pnpm test` (`NODE_ENV=test`) | PASS | `Test Files  64 passed (64)` / `Tests  1951 passed (1951)` |
| `pnpm test` (`NODE_ENV=production`) | PASS | `Test Files  64 passed (64)` / `Tests  1951 passed (1951)` |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` (after `npx prettier --write` of the four new files) |
| `pnpm build` | PASS — pinned baseline | `dist/index.html 0.57 kB │ gzip: 0.34 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache 7 entries (347.71 KiB)` / `Done` (identical to the F04/F05 baseline) |
| `pnpm vitest run --config vitest.config.ts packages/planner` | PASS | `Test Files  9 passed (9)` / `Tests  466 passed (466)` — config 15, **diff 27**, expression 126, generate-plan 77, index **11**, pace-token 73, parse-template 59, **rebaseline 66**, builtin-template 12 (was 371, **+95**) |
| `pnpm vitest run --config tests/phase-04/vitest.config.ts` (isolated) | **20 QA-owned pin reds (Known Gaps 1)** | `Test Files  11 failed \| 28 passed (39)` / `Tests  20 failed \| 907 passed (927)` |
| the same, `f05-builtin-template/f05-owner-snapshot.test.ts` alone | **PASS 22/22** — `generatePlan` output-neutral | `✓ f05-builtin-template/f05-owner-snapshot.test.ts (22 tests) 36ms` / `Tests  22 passed (22)` |
| `node --test tests/f01/*.test.mjs` | **1 QA-owned pin red (Known Gaps 1-2)** | `# tests 78` / `# pass 77` / `# fail 1` — `not ok 7 - REQ-F01-7 placeholder packages` → `not ok 5 - src contains exactly the thirteen F05 files` |
| `node --test --test-concurrency=1 tests/f04/*.test.mjs` | PASS | `# tests 121` / `# pass 121` / `# fail 0` |
| `node --test --test-concurrency=1 tests/f05/*.test.mjs` | PASS | `# tests 89` / `# pass 89` / `# fail 0` |
| `node --test --test-concurrency=1 tests/f06/*.test.mjs` | PASS | `# tests 56` / `# pass 56` / `# fail 0` |
| `node --test --test-concurrency=1 tests/f07/*.test.mjs` | PASS | `# tests 56` / `# pass 56` / `# fail 0` |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` (isolated) | PASS | `Test Files  47 passed (47)` / `Tests  2371 passed (2371)` |
| `pnpm vitest run --config tests/phase-03/vitest.config.ts` (isolated) | PASS | `Test Files  44 passed (44)` / `Tests  742 passed (742)` |
| `ls packages/planner/src \| wc -l` | **17** (13 → 17) | `builtin-template.test.ts config.test.ts config.ts diff.test.ts diff.ts expression.test.ts expression.ts generate-plan.test.ts generate-plan.ts index.test.ts index.ts pace-token.test.ts pace-token.ts parse-template.test.ts parse-template.ts rebaseline.test.ts rebaseline.ts` |
| purity grep over `diff.ts`, `rebaseline.ts`, `index.ts` (`Date.now`, `new Date`, `performance.now`, `Math.random`, `eval(`, `new Function`, `Function(`, `new RegExp`, `console.`, `from 'node:`, `process.`, `require(`, `fetch(`, `XMLHttpRequest`, `dangerouslySetInnerHTML`, `innerHTML=`, `localStorage`, `window.`, `document.`, `zod`, `: any`, `as any`) | PASS | no match |
| `git status --porcelain` | expected scope | ` M packages/planner/src/index.ts`, ` M packages/planner/src/index.test.ts`, `?? packages/planner/src/diff.ts`, `?? packages/planner/src/diff.test.ts`, `?? packages/planner/src/rebaseline.ts`, `?? packages/planner/src/rebaseline.test.ts` (plus the pre-existing `.commandcode/taste/taste.md` modification and the untracked `.openidea/`) — **no** `generate-plan.ts`, config, lockfile, template or `tests/**` change |

### Dev-side smoke on the **real** owner plan (temporary probe, deleted — not a delivered test)

Built-in template `templates/marathon-2day-v1.json` + the Appendix A profile + `now = '2026-11-23'`,
then `rebaselinePlan(plan, 32, '2027-03-15')` (week 17 is the in-progress week):

```text
plan weeks 30 frozen 17 frozenByteIdentical true
changedWeeks 18,19,20,21,22,23,24,25,26,27,28,29,30
identical false schemaOk true
version 1 -> 2 updatedAt 2027-03-15T00:00:00.000Z inputHash fnv1a32:3fa935e1
changedFields ["targets"]
diffEq true
w17 2027-03-15 sun:easy_slow=496 sat:current_race=390 mon: wed: thu:
w16 (frozen) 2027-03-08 sat:easy_slow=498/threshold=365 sun:easy_slow=498 mon: wed: thu:
```

The prompt's headline test, measured: **every week with `startDate <= now` — the in-progress week 17
included — is byte-identical**, the diff names only weeks 18-30, `changedFields` is exactly
`["targets"]`, `inputHash`/`createdAt`/`id` are preserved, and the half-marathon `current_race` target
(week 17) is untouched.

## Assumptions

1. **`changedFields` is declared `readonly string[]`** exactly as the card's Interface Contract prints
   it; REQ-F06-2's `('phase' | 'startDate' | …)` / `('date' | …)` enumerations are the **closed value
   sets**, documented in the JSDoc and pinned by both suites (`toEqual(['targets'])`,
   `['phase','startDate','plannedKm','isRecovery']`, …). No union type alias is exported (REQ-F06-10
   fixes the barrel's type additions to `PlanDiff`, `WeekDiff`, `SessionDiff`).
2. **Session identity = `(day, slot, id)`**, and the sort compares those three fields as **strings**
   (`day` then `slot` then `id`), i.e. the literal reading of REQ-F06-1/REQ-F06-2 — `mon` < `sat` <
   `sun`, not Monday-first weekday order. A session that moves to another day is therefore
   `removed` + `added` (`day` is identity and can never be a `changedField`). Duplicate identities (not
   reachable from a schema-valid plan) pair one-to-one rather than collapsing.
3. **A whole-week add/remove** reports `changedFields: []` (there is no second side to compare) and lists
   every session of that week as `added` / `removed`; `startDate` is taken from `after ?? before`.
4. **`diffPlans` guards its arguments** with a `typeof`/shape check (`RangeError` naming `a` / `b`,
   `B-03-06`) but does **not** run `planSchema` — REQ-F06-9's deep validation belongs to
   `rebaselinePlan`, which parses the record.
5. **Validation order in `rebaselinePlan`: `plan` → `newVdot` → `now`** (argument order). The pace
   re-resolution then runs per future week, so `trainingPaces(newVdot)` is called **lazily and at most
   once**: an all-past plan never touches the model, while a model `RangeError` (e.g. `newVdot 1e300`)
   still propagates untouched from the first future target.
6. **The `[1, 3600]` s/km guard is kept but is not reachable through the delivered model** — measured
   `trainingPaces` values top out at `2411` s/km (`vdot 1e-7`) and the grammar's largest offset is
   `600`, so `3011 < 3600`. It stays as the fail-closed rule REQ-F06-5 states (no clamp) rather than
   being dropped; only a future model change can fire it. Every other out-of-range path is exercised
   (non-positive/non-finite `newVdot`, the model's own `RangeError`).
7. **`version` ceiling (`B-02-10`)** — no schema change; `plan.version + 1` must stay a safe integer, so
   `Number.MAX_SAFE_INTEGER` is a `RangeError` naming `plan.version` and `-1` increments normally.
8. **Idempotency** — a second call with the same `newVdot`/`now` produces identical weeks/paces;
   `version` and `updatedAt` still move, which is the recorded consequence REQ-F06-8 documents.
9. **`updatedAt = ${now}T00:00:00.000Z`** (the `generatePlan` form); `createdAt` never moves; the past
   weeks are returned as the schema-parsed copies of the input (deep-equal, `JSON`-byte-identical), and
   `planSchema.parse` re-builds the whole graph so `newPlan` shares no mutable object with the input.
10. **`generate-plan.ts` untouched** — the label is already the source token (incl. offset)
    (`generate-plan.ts:1123`), so REQ-F06-7 needed no edit and the F05 snapshot is unchanged (22/22).

## Known Gaps

1. **QA-owned point-in-time pins are red by design; nothing was edited (DR-51 B / DR-55 class).**
   Measured with the delivered code in place, isolated phase-04 runner **20 failed / 907 passed (927)**:
   - exact planner `src` set **13 → 17** (DR-51 B): `f01-package-and-purity` (×2 —
     `has no subdirectories and exactly the thirteen F05 files`, `pins the six production modules and the
     six colocated tests exactly`), `f02-scope-boundary`, `f03-purity`, `f03-scope-boundary`,
     `f04-determinism-purity`;
   - exact barrel runtime surface **7 → 9** (DR-51 B / DR-52 G): `f01-barrel`, `f02-barrel` (×2),
     `f03-barrel` (×2), `f04-barrel` (×2) — the two dev-owned `index.test.ts` pins are included, as the
     card requires them to move with the array;
   - `ALLOWED_PRODUCTION_PATHS` / "changed and untracked paths stay inside the allowed list"
     (`f02-scope-boundary`, `f03-scope-boundary`) — the four new files are the F06 Scope In paths;
   - `f01-package-and-purity` `the virtual probe never touches production sources on disk` — it rebuilds
     the set from the working tree;
   - three guard-bite "unmutated copy is green" baselines (`f01-guard-bite`,
     `f05-scope-seam` ×2) that shell out to the same `tests/f01` pins.
   Every one is an exact-set/`RUNTIME_SURFACE` fact about this feature's own Allowed Files — DR-55
   conditions (1)-(4) apply verbatim.
2. **`tests/f01` is 77/78**: the single red is `REQ-F01-7 → packages/planner — positive pinning →
   src contains exactly the thirteen F05 files` (13 → 17, the card's own pre-authorized QA-only line).
   The other two `tests/f01` files are green (`clean-clone` 13/13, `scope-boundary` 7/7).
3. **The F05 snapshot did not need regenerating** and was not touched — the QA-owned
   `owner-plan.snapshot.json` (75 222 B) matches the delivered `generatePlan` byte for byte
   (22/22 owner-snapshot tests green). If QA believes a regeneration is needed, that would contradict
   this measurement: the reason would have to be recorded in the F06 gate.
4. **`changedFields` breadth** (Assumption 1): the printed Interface Contract is `readonly string[]`.
   If PM wants the narrower declared unions instead, that is a one-line type change per interface, no
   behaviour and no runtime surface change.
5. **No diff rendering, no storage, no undo history** (Scope Out): `rebaselinePlan` returns `{ newPlan,
   diff }` only; keeping old versions for undo is Phase 5/9 storage work.
6. **A re-baseline never re-derives distances** (Scope Out): only paces move, because a distance change
   needs the template (Phase 8 adjustment), not a 3-argument call.

## Safety-Critical Code To Review

- **The frozen-week rule (`PlanWeek.startDate <= now`) is the safety boundary of this feature.** A
  mid-week pace change would move a session the runner may already have run. Guarded three ways: a
  boundary matrix (`now` = week start, ±1 day, plan start − 1, past the last week), a byte-equality
  check on every past week (including the recovery week the +10 %/recovery machinery would rewrite), and
  a 11 × 7 deterministic property sweep. The real owner plan was also smoke-checked (17/30 weeks frozen
  and byte-identical; the in-progress week 17 is history).
- **Fail-closed labels (REQ-F06-7).** A future-week target whose label does not parse raises a
  `RangeError` naming the (truncated, control-masked) label — never a guess, never a clamp. A frozen
  week's label is **never read**, so a hand-edited historical plan cannot block a re-baseline (tested).
  Labels stay data: a `<script>` payload is rejected by the parser and echoed only as plain text.
- **No hidden state, no drift (REQ-F06-5/REQ-F06-6).** `goal` and `current_race` targets are carried
  through untouched (they depend on the goal time and the template's target distance, which the
  3-argument signature deliberately cannot see), and `effectiveVdot = newVdot` flat for every future week
  (no reconstructed blend — tested by asserting every future `easy_slow` resolves to one value).
- **No clamp on a model's behalf (`B-03-03`).** `trainingPaces` `RangeError`s propagate untouched;
  the planner adds only its own `[1, 3600]` fail-closed check (Assumption 6).
- **No mutation, deep copies.** A re-baseline never mutates the input plan; `diffPlans` rebuilds
  `before`/`after` field by field, so a UI that mutates a diff cannot corrupt a plan (both tested with
  byte snapshots).
- **Purity (`AGENTS.md`, DR-49, REQ-F06-10).** `now` is the only clock; no `Date`, `Math.random`,
  `eval`/`Function`, dynamic `RegExp`, `console.`, I/O, `node:` or `zod` import; the source scan is clean.
  `diff.ts` imports `@coach/shared` **types only**; `rebaseline.ts` imports `trainingPaces` /
  `TrainingPaces` from `@coach/fitness`, `planSchema` / `isValidLocalDate` from `@coach/shared` and the
  relative `./diff` + `./pace-token`. Determinism is mapped twice (same args → same bytes; no ambient
  `TZ`/`NODE_ENV` read).
- **Contract surface.** The barrel gained exactly the two runtime names and the three types the card
  enumerates — nothing else is exported (verified by the exact nine-name array in `index.test.ts`).
