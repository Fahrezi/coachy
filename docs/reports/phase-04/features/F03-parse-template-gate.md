# F03 Gate — `parseTemplate(json | csv)`

- Result: **ACCEPT** (round **2**, at rework loop **1** — the loop is spent and closed)
- Rework loop: **1/3 used, closed** (max 3; no further loop needed)
- Evidence checked: dev report `features/F03-parse-template-dev-report.md` incl. `## Rework 1`; QA test
  report `features/F03-parse-template-test-report.md` round 2 (verdict **PASS WITH NOTES**, **0
  blocker / 0 major / 0 open F03 minor**, **AC-F03-1 … AC-F03-12 PASS**, `D-04-F03-1` **CLOSED**);
  every command table in both reports; PM review of the rework delta
  (`packages/planner/src/parse-template.ts`: `parseRowDistanceCell` **:417-426**, called from
  `buildCsvSession` **:313-321** **before** `buildCsvSegments(segmentsCell, rowDistance, …)` **:323**,
  reusing the REQ-F03-5 predicate `isValidDistance` **:573-597** + `DECIMAL_CELL_PATTERN`, imports
  unchanged `@coach/shared` / `./config` / `./expression` / `./pace-token`); QA's round-1 red test
  `tests/phase-04/f03-parse-template/f03-csv.test.ts` (mtime `Dec 19 14:48:40` — untouched) and the
  new additive `f03-csv-distance-cell.test.ts` (38 tests).
- Open defects: **none in F03.** `D-04-F03-1` **CLOSED** (§2). `D-04-F03-2` is a **minor, pre-existing,
  QA-owned phase-04 test-infrastructure** item, **not F03 code** → backlog **`B-04-08`** with the
  timeout policy in §4.
- Next: **F04 — `generatePlan` + the four warnings** (`features/F04-generate-plan.md`). F03 commit +
  QA fresh-clone re-check → **`B-04-07`** (§6, **AUTHORIZED**).
- State: `state.md` current feature **F04**, rework loop **1** (spent, closed), **not blocked**.

## 1. Why ACCEPT now

Round 1 was SEND BACK for one reason only: `D-04-F03-1` was a **requirement violation in delivered
code** and both ACCEPT routes would have breached a rule PM may not breach (backlog would have forced
QA to weaken/delete its red test — forbidden, and a QA suite cannot be red at a phase gate; a card
amendment would have deleted the unconditional half of REQ-F03-6 — a guardrail weakening). Rework 1
fixed it and QA re-verified the fix **without touching its acceptance test**, so both objections are
moot and the workflow default (WORKFLOW.md §2d: `PASS` / `PASS WITH NOTES` with no blocker/major →
ACCEPT) applies with no override.

- **`D-04-F03-1` is CLOSED on evidence**, not on assertion (§2): the cell is validated
  **unconditionally** before any use or discard, exactly one `row <n>` issue, no partial session, control
  characters rejected and never stripped, the mapping rule unchanged, and the round-1 red test flipped
  PASS **unedited** (mtime isolation + an executed mutation control on a throwaway copy).
- **AC-F03-12 (added at the round-1 gate) is PASS**, and AC-F03-1 … AC-F03-11 re-pass unchanged.
- **Nothing was lowered, widened or deleted** in this pass: the QA pin edits remain the six DR-53 C /
  DR-54 / DR-55 scoping-only edits confirmed in writing at the round-1 gate (unchanged in round 2), and
  the round-2 additions are **additive** (one new QA file + 38 tests, +6 dev colocated tests).
- **`B-02-08`'s Phase 4 half is CLOSED** (§5) — control characters are rejected, never stripped, in
  JSON **and** in every CSV cell; the Phase 8 half stays open with its Phase 8 owner.

## 2. Closure of `D-04-F03-1` (round 1 → round 2)

| Item | Round-1 state | Round-2 measured |
|---|---|---|
| Repro `base,sat,quality,miles,easy:fill` | returned a `Template`, cell silently dropped | exactly **one** issue at `row 1`, no `Template`, no partial session |
| Unconditional validation | only when the first segment item declared no `distanceKm` (`:382-385`), `parseDistanceCell` (`:390-393`) never validated | `parseRowDistanceCell(distanceCell)` runs in `buildCsvSession` **before** `buildCsvSegments` (`:313-321` → `:323`) on **every** row |
| One grammar (REQ-F03-5) | cell skipped that pipeline entirely | module-private `parseRowDistanceCell` (`:417-426`) reuses `isValidDistance` (`:573-597`, `PLANNER_LIMITS.distanceTokens` + `progress-<N>` `N` in `1..200`) + `DECIMAL_CELL_PATTERN`; only added `Number.isFinite` on the numeric branch (contracted "finite value `> 0`"); **no second token regex, no re-declared vocabulary, no new import** |
| Control characters (REQ-F03-3 / `B-02-08`) | `fi\u0000ll` silently dropped | rejected → one `row 1` issue; message (72 chars, fixed) carries neither the NUL/DEL nor the cell text — **never stripped, never carried** |
| Mapping rule | used-vs-dropped | **unchanged**: an explicit `type:<distanceKm>` wins, a valid unused cell is discarded with **no** issue, a valid cell still fills an undeclared first segment |
| Acceptance test | red (`[D-04-F03-1] …`) | **PASS unedited** — `f03-csv.test.ts` mtime `14:48:40` predates the fix (`15:44:28`); targeted run `1 passed \| 65 skipped (66)` |
| The fix, not the test | — | on a scratchpad copy with the round-0 fail-open restored the round-1 test **fails** (`expected a TemplateValidationError, but nothing was thrown`) and **24** AC-F03-12 cases fail; `Tests 25 failed \| 256 passed (281)` — the delta is confined to the CSV cell rule (the 25th red is `f03-scope-boundary`'s `.git` artifact in a copy) |
| Surface | `src` **10** / surface **6** | **unchanged** — 10 files, barrel still exactly 6 runtime names, no new export/file/signature, no new dependency, no `tests/**` edit by the developer |
| Dev assertions | — | six colocated cases added; one assertion **relocated and made stricter** (whole-list `toEqual` on the exact single `row 1` issue instead of a `sessions.0.*` `toContain`); nothing deleted or relaxed; red-first proven (4 failed → 280/280) |

## 3. Accepted QA evidence (round 2, as measured — no tuning)

- **AC coverage:** AC-F03-1 … AC-F03-12 **PASS**; F03 QA suite **12 files / 281 tests** green (the
  gate's round-1 set **11 files / 243 tests** green, then **281/281** ×3 after the additive file);
  round-1 `f03-csv.test.ts` **byte-untouched**.
- **Root gates:** `pnpm install --frozen-lockfile` 0 (`Lockfile is up to date`); `pnpm lint` 0;
  `pnpm typecheck` 0 with **8** `Done`; `pnpm test` **60 files / 1765 tests** ×4 `NODE_ENV`
  (unset / `development` / `test` / `production`); `pnpm format:check` 0; `pnpm build` = **pinned
  baseline** (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7
  entries / 347.71 KiB); planner project **5 files / 280 tests** (round 0: 274).
- **Regression:** `tests/f01` **78/78** (`# fail 0`), `tests/f04` **121/121**, `tests/f05` **89/89**
  zero `not ok`; `tests/phase-02` `node --test` **265/265** (69 suites) zero `not ok` + isolated
  Vitest **47 files / 2371 tests**; isolated Phase 03 Vitest **44 files / 742 tests** + Phase 03
  `node --test` **71 suites / 207 tests** zero `not ok`; F01 phase-04 suite **57/57**.
- **Phase-04 runner:** gate set **22 files / 581 tests — 581/581 green ×3**; with the additive AC-F03-12
  file **23 files / 619 tests — 11 of 13 full-runner invocations green, 2 with one load-sensitive
  timeout** (`D-04-F03-2`, §4).
- **Extra checks:** security/XSS (eval-like/script payloads rejected in both expression slots, kept as
  data, no side effect, `__proto__`/`constructor` rejected with no prototype pollution, messages ≤ 200
  chars, 10 MB and 1 000-issue documents bounded at 108 ms); purity (**exact 10-file** `src` set,
  19-pattern table + 10 planted-code bite controls, AST import scan with a bite control, no `zod`);
  privacy invariants (no I/O, network, `node:`, `console.`, logging or persistence — the trust boundary
  writes nowhere); offline/375 px **not applicable** (no UI in F03).
- **Scope:** watched production roots show only `packages/planner/src/{index,index.test,
  parse-template,parse-template.test}.ts`; the planner manifest keeps exactly the two `workspace:*`
  links, no dev/peer field, no `zod`.

**QA pin edits (6 files, DR-53 C / DR-54 / DR-55) — re-confirmed in writing at this gate:** exact sets
only (`SRC_FILES` 8 → **10** both arms, `PRODUCTION_MODULES`/`COLOCATED_TEST_FILES` +1/+1,
`RUNTIME_SURFACE` 4 → **6**, `ALLOWED_PRODUCTION_PATHS` +2, `tests/f01` planner `src` 8 → **10**,
`f02-barrel` 4 → **6**, `f02-scope-boundary` 8 → **10**), nothing deleted/skipped/focused/loosened,
every new symbol and file pinned, every bite control still biting (planted `extra.ts`, the new
`codeImports` AST control, the purity table's 10 controls), titles/comments text-only, before → after
diff table in the test report. **(1)-(5) of DR-55 C hold; `G-04-F03-01` stays CLOSED; no rework loop
was consumed by the pins.** `B-04-04` / `D-04-F02-1` **measured closed** (F01 phase-04 suite **57/57**
— DR-54 predicted 56; the +1 is DR-54's own required AST bite control).

## 4. `D-04-F03-2` — ruling: backlog `B-04-08` + the Phase 04 timeout policy

**The item.** `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-guard-bite.test.ts › a stale
lockfile (planner package.json drifts) fails pnpm install --frozen-lockfile` intermittently reports
`Test timed out in 120000ms` when the **whole** phase-04 runner (23 files) executes in parallel:
**2 of 13** full-runner invocations, both reds the same subtest, the other 22 files green
(`618/619`); **isolated the file is 8/8 in 3/3 runs** (~7 s) and the full runner is **619/619** in the
other **11** invocations; the gate's own set (22 files / 581) is **581/581 ×3**.

**Classification: minor, QA-owned test infrastructure, pre-existing (F01 era), NOT F03 code, and not an
F03 acceptance defect.** The subtest copies the tree and spawns a cold `pnpm install`, so it is
load-sensitive by construction; the behaviour under test (a drifted lockfile must fail
`--frozen-lockfile`) is real and still asserted. QA correctly did **not** change the timeout, delete the
test, or retry it to green (DR-55 C(2)).

**Policy (in force for the rest of Phase 04 and the phase gate):**

1. **The 120 000 ms timeout stays**, and no `skip`/`todo`/`only`, no early return, no retry-to-green, no
   deletion and no assertion change is authorized by this ruling (DR-55 C(2) is unchanged).
2. **Every phase-04 runner claim is reported as measured in both forms** — the aggregate result *and*,
   whenever a red appears, the **isolated per-file re-run** of the red file. A load-sensitive timeout is
   never silently dropped and never used to excuse any other red.
3. **The Phase 04 phase regression runs the phase-04 runner isolated** (per file, or one serialized
   invocation — the `B-02-22` / DR-35 C rule for the phase-02 runner, applied here), and reports the
   isolated result together with the full-parallel observation.
4. **A QA-only timeout-headroom raise on that one subtest (or runner serialization) is AUTHORIZED at the
   Phase 04 phase-regression pass if it reproduces** — headroom only: the subtest still performs the
   real copied-tree `pnpm install --frozen-lockfile` failure assertion, no assertion added, removed or
   lowered, no skip/retry, the stale-lockfile bite control still biting, and the before → after change
   reported per assertion in the QA report. Anything beyond that → **QA stops and reports**.
5. **Gate requirement:** the phase-04 runner must be **green in the form it is run at the gate**
   (isolated ×3), with the parallel observation disclosed. Nothing here weakens a criterion, threshold,
   tolerance or guardrail.

## 5. Round-2 note rulings (no code change)

- **N-10 — count movement is additive:** 243 → **281** (F03 suite), 581 → **619** (runner), 274 → **280**
  (planner), 1759 → **1765** (root), 60 files unchanged. Nothing deleted, skipped, focused or loosened;
  `f03-csv.test.ts` byte-untouched (mtime evidence in the test report).
- **N-11 — new bite controls:** the differential arm (same row shape with a valid `fill` cell still
  parses) and the fail-order text guard with moved/removed mutants, plus the executed scratch-copy
  mutation proof. Accepted as sufficient.
- **N-12 — self-inflicted reds, disclosed:** QA's own new test file was initially unformatted, which made
  `tests/f01` **76/78** and `tests/f05` **88/89** red (both suites run `format:check`); QA formatted
  **its own** file only and re-measured **78/78** and **89/89**. Accepted — self-disclosed, no other file
  touched, no assertion changed; the final numbers are what PM gates on.
- **N-13 — load-sensitivity of the pre-existing property suites** (`f09-property`, `f10-merge-property`,
  5 s default, `2 failed | 2369 passed` only under a concurrent runner; `2371/2371` isolated 4/4): same
  class as `D-04-F03-2` and already carried as **`B-02-22`**; §4(3) covers it for Phase 04. No change.
- **N-14 — evidence integrity:** all numbers were produced by QA in this session on the current working
  tree (branch `phase-04-planner`, HEAD `5ddd74f`); the only mutation was on a throwaway scratchpad copy,
  the repo itself was never mutated. Accepted.
- **Round-1 rulings stand** (N-01 … N-09, dev assumptions 1-11), and dev rework assumptions 1-6 are
  confirmed: 1 (no rename — the gate's `parseRow` is this file's `buildCsvSession`, cited from the gate's
  own excerpt), 2 (the new fixed 72-char row message, no user data, no pre-existing text altered),
  3 (`Number.isFinite` is part of the contracted "finite value `> 0`", the JSON-path predicate untouched),
  4 (leftmost-broken-cell-per-row shape), 5 (`row <n>` path — the cell never becomes a segment),
  6 (prose-only comment rewording forced by the AC-F03-10 raw-text purity table — **no test edited or
  relaxed**). Dev Known Gaps 1-3 accepted: the heavy families were re-measured by QA independently, and
  `B-04-05` correctly stays backlogged.
- **`B-02-08` Phase 4 half — CLOSED:** control characters are rejected, never stripped, in JSON and in
  every CSV cell (R-01 closed the last channel); the accept/reject boundary is proven from both sides.
  The **Phase 8 half** (`Adjustment.params` string values) stays open with its Phase 8 owner.
- **`B-04-05`, `B-04-06` stay open, non-blocking** — unchanged: CSV `distance_km` ergonomics (a
  grammar-valid cell is required even when every segment carries its own distance) and CSV dialect
  breadth (no quoting/escaping, cells not trimmed → F05's built-in CSV must stay comma-free inside cells,
  no CRLF, no padding).
- **`G-04-F02-01` / `G-04-F03-01` stay CLOSED**; `B-04-04` / `D-04-F02-1` stay closed.

## 6. Forward to F04 and the commit

- **F03 ACCEPT → F04 unblocked.** F04 (`generatePlan` + the four warnings,
  `features/F04-generate-plan.md`) delivers `packages/planner/src` **10 → 12** files and runtime surface
  **6 → 7** names; its card already carries the **DR-55** blanket bullet and the **DR-53 C** enumeration,
  so the `tests/phase-04/f01…f03/**` + `tests/f01/workspace-contract.test.mjs` pins are QA-extendable in
  one pass under the five conditions. `B-03-11` (seed a new runner's volume, no clamp) and `B-02-10`
  (no `Plan.version` ceiling) are due in that card.
- **`B-04-07` — F03 commit + fresh-clone re-check, AUTHORIZED:** orchestrator commits
  `phase-04: parse template from JSON and CSV [F03]` — **explicit paths only, never `git add -A`**, so
  `apps/web/.vite/`, `.openidea/` and the pre-existing `.commandcode/taste/taste.md` modification stay
  out: `packages/planner/src/parse-template.ts`, `parse-template.test.ts`, `packages/planner/src/index.ts`,
  `index.test.ts` (round-0 additive names), `tests/f01/workspace-contract.test.mjs`, the six edited
  `tests/phase-04/**` pin files, `tests/phase-04/f03-parse-template/**` (incl. QA's additive
  `f03-csv-distance-cell.test.ts`), the F03 reports (card, dev report incl. `## Rework 1`, test report,
  this gate) and the PM doc updates. `packages/planner/package.json`, `tsconfig.json`,
  `pnpm-lock.yaml`, `packages/shared/**` and `packages/fitness/**` are **unchanged and out**.
  Expected fresh-clone numbers: clone `git status --porcelain` empty before and after; `pnpm install
  --frozen-lockfile` 0; `pnpm lint` 0; `pnpm format:check` 0; `pnpm typecheck` **8** `Done`;
  `pnpm test` **60 files / 1765 tests** ×4 `NODE_ENV` (`packages/planner` **5 / 280**); `pnpm build` =
  pinned baseline; `pnpm test:e2e` 0 (Phase 9 notice); `tests/f01` **78/78** (exact flat **10**-file
  planner `src` set, runtime surface **6** names), `tests/f02` 38/38, `tests/f03…f07` **398/398**
  sequential → Phase 01 **514/514**, `tests/f04` **121/121**, `tests/f05` **89/89** unchanged
  (`B-04-02` clone half); `tests/phase-02` **265/265** zero `not ok` + isolated Vitest **47 / 2371**;
  isolated Phase 03 **44 / 742** + `node --test` **71 suites / 207 tests** zero `not ok`; isolated
  phase-04 runner **23 files / 619 tests** ×3 (§4(3)). **One clone closes `B-04-01`, `B-04-02` (clone
  half), `B-04-03`, `B-04-04` (clone half) and `B-04-07`; all must close before the Phase 04 gate.**
- `B-04-01` (F01 commit), `B-04-03` (F02 commit) and `B-04-04` (clone half) remain **due before the
  Phase 04 phase gate** — unchanged by this gate.

## 7. Disposition

- **F03 ACCEPT at rework loop 1 (round 2).** 0 blocker / 0 major / **0 open F03 minor**;
  AC-F03-1 … AC-F03-12 PASS; `D-04-F03-1` CLOSED; `D-04-F03-2` → **`B-04-08`** (non-blocking, policy §4).
  `B-02-08` Phase 4 half **CLOSED**.
- **Current feature moves to F04** (`state.md`); rework loop **1/3** spent and closed; **not blocked**;
  no escalation open.
- PM documents written/updated at this gate: this file, `docs/reports/phase-04/state.md`,
  `docs/reports/status.md`, `docs/reports/backlog.md` (`B-04-07`, `B-04-08`, `B-02-08` Phase 4 half
  closed), `docs/reports/decisions.md` (**DR-57**), `memory-bank/activeContext.md`,
  `memory-bank/progress.md`.
- **No code, test, config, manifest or git write by PM. No `OWNER_APPROVED.md` for Phase 04; nothing
  merged, no tag, no deploy or secret command.** Phase 04 is **in_progress, current feature F04,
  rework loop 1 (closed)**.

## History — round 1 (SEND BACK at rework loop 1, DR-56, superseded by §1-§2)

QA verdict **PASS WITH NOTES**, 0 blocker / 0 major, **1 minor `D-04-F03-1`** in delivered code,
AC-F03-1 … AC-F03-11 PASS, phase-04 runner **22 files / 581 tests — 580 pass / 1 fail** (the single red
deterministic 3/3). The CSV `distance_km` cell was assigned only when the first segment item declared no
`distanceKm` (`parse-template.ts:382-385`) and `parseDistanceCell` (`:390-393`) never validated, so
`miles` / `fi\u0000ll` / an empty cell was silently dropped and a `Template` returned — REQ-F03-6's
unconditional cell grammar + REQ-F03-3 "fail closed, do not strip". Ruled **SEND BACK, fix now (R-01)**
because neither ACCEPT route was available (backlog would require QA to weaken/delete its red test;
a card amendment would have deleted the unconditional half of REQ-F03-6). **R-01** (allowed files
`parse-template.ts`, `parse-template.test.ts`, the dev report): validate the cell unconditionally in
`parseRow` before `buildCsvSegments` — decimal finite `> 0` or a distance token reusing the existing
REQ-F03-5 predicate — one issue at `row <n>` with a fixed message and `null`, control characters rejected
never stripped, mapping rule unchanged, no new export/file/runtime name. Card amended at that gate
(REQ-F03-6 clarification, **AC-F03-12**, the `taperWeeks` / `MAX_TAPER_WEEKS = 16` note). Rework 1
landed exactly that scope and round 2 closed it.
