# F01 Gate — `packages/planner` skeleton, workspace links, `exports` keys, `PLANNER_LIMITS`

- Result: **ACCEPT**
- Rework loop: **0**
- Evidence checked: dev report `features/F01-planner-skeleton-and-workspace-links-dev-report.md`;
  QA test report `features/F01-planner-skeleton-and-workspace-links-test-report.md` (verdict
  **PASS WITH NOTES**, 0 blocker / 0 major / 1 minor `D-04-F01-01`, **AC-F01-1 … AC-F01-8 all PASS**);
  commands and excerpts in both reports; QA's guard-bite mutant suite; PM diff review of the four
  pre-authorized QA guard adaptations.
- Open defects: **none against F01.** `D-04-F01-01` (minor, pre-existing, **not F01 code**,
  PM-owned doc) is **RESOLVED at this gate, PM-doc-side, no test edit** — see §2 (**DR-52**);
  recorded as `B-04-02` (closed).
- Next: **F02** — pace-token grammar + named-function expression parser
  (`features/F02-pace-tokens-and-expressions.md`) → developer builds F02.

## 1. Why ACCEPT

QA verdict is **PASS WITH NOTES** with **0 blocker / 0 major** and every acceptance criterion
evidenced with measured commands (WORKFLOW.md §2d). The single minor `D-04-F01-01` is a
pre-existing Phase 01 QA guard colliding with a **PM-owned** documentation row, outside F01's
allowed files and outside F01's card — not a developer or product defect (§2).

| AC | Result | Evidence accepted (as measured) |
|---|---|---|
| AC-F01-1 | PASS | `pnpm typecheck` exit 0 with **8** `Done` lines (last: `packages/planner typecheck: Done`); `pnpm test` **57 files / 1503 tests** in all four `NODE_ENV` values (unset, `development`, `test`, `production`); TS API resolves `@coach/shared` → `packages/shared/src/index.ts` and `@coach/fitness` → `packages/fitness/src/index.ts`; strict virtual probe importing both packages has `diagnostics = []` |
| AC-F01-2 | PASS | `pnpm install --frozen-lockfile` exit 0 (`Lockfile is up to date, resolution step is skipped` / `Already up to date`); planner manifest keys exactly `['dependencies','name','private','scripts','type','version']`, deps exactly `{'@coach/shared':'workspace:*','@coach/fitness':'workspace:*'}`, no dev/peer/optional, no `zod`; lockfile importer exactly the two `link:` entries (`link:../shared`, `link:../fitness`); a stale manifest fails with `ERR_PNPM_OUTDATED_LOCKFILE`; adding `zod` / an extra dependency / an external lockfile dep makes the guard fail closed |
| AC-F01-3 | PASS | `git diff` on the two manifests is exactly `+ "exports": { ".": "./src/index.ts" }` each (3 added lines, no other field changed); exact key sets and values asserted; no `main`/`types`; both export targets exist |
| AC-F01-4 | PASS | `Object.keys(PLANNER_LIMITS)` equals the **10** contracted keys (REQ-F01-4, Interface Contract, DR-50 A4) with the contracted values (`262_144`, `500`, `8`, `600`, the eight §4.1 pace tokens in order, the three functions, four variables, three distance tokens, four warning codes, four phases); object + all six arrays frozen; scalar writes, `push`/`pop`/`sort`/`splice`/index/length, new key and `Object.assign` all throw `TypeError` with values unchanged; positive and negative `tsc --strict` probes. Card wording corrected 11 → 10 (§3) |
| AC-F01-5 | PASS | `barrel.PLANNER_LIMITS === PLANNER_LIMITS`; runtime surface exactly `['PLANNER_LIMITS']`; `'PACKAGE_NAME' in barrel` → `false`; the barrel is relative re-exports only (no `import`, no `@coach/`, no `zod`, no `node:`) |
| AC-F01-6 | PASS | planner placeholder block retired and replaced by positive pinning; `tests/f01` **78/78**, `tests/f04` **121/121**, Phase 02 `node --test` **265/265**, Phase 02 Vitest isolated **47 files / 2371 tests**, all with **zero `not ok`**; seven simulated deviations fail closed in the guard-bite suite |
| AC-F01-7 | PASS | purity scan over all four `packages/planner/src` files: no `Date.now`/`new Date`/`performance.now`/`Math.random`/`eval(`/`new Function`/`Function(`/`console.`/`node:`/`process.`/`require(`/`fetch(`/`XMLHttpRequest`/HTML sinks/storage/window/document; imports only relative, `@coach/shared`, `@coach/fitness` (+ `vitest` in colocated tests); no `zod`/`dexie`/`hono`; no uncommented `any`; no `.only/.skip/.todo` in QA tests |
| AC-F01-8 | PASS | `git status --porcelain` over `packages/shared/src`, `packages/fitness/src`, `apps`, root configs, `packages/planner/tsconfig.json` is empty; production changes are exactly `packages/{shared,fitness,planner}/package.json`, `packages/planner/src/{config,config.test,index,index.test}.ts`, `pnpm-lock.yaml`; `tsconfig.base.json` has no `paths`/`baseUrl` |

Root gates reproduced by QA: `pnpm lint` 0, `pnpm format:check` 0 (`All matched files use Prettier
code style!`), `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB
│ gzip 108.18 kB, precache 7 entries / 347.71 KiB). `packages/planner/src` = exactly **4** files;
planner colocated **2 files / 18 tests** (config 15, index 3). Phase 04 QA runner
(`tests/phase-04/vitest.config.ts`, isolated) **5 files / 53 tests ×3 — 0 flakes**. Regression on
this branch: `tests/f01` 78/78, `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` 121/121,
`tests/f06` 56/56, `tests/f07` 56/56; `tests/phase-02` 265/265 zero `not ok` + isolated Vitest
2371/2371; `tests/phase-03` isolated 44 files / 742 tests.

No file outside the F01 allowed list changed. `packages/planner/package.json` adds the two workspace
links only; no new external dependency (DR-49 A). `packages/planner/tsconfig.json` unchanged.

## 2. `D-04-F01-01` — RESOLVED PM-doc-side, **no guard adaptation** (DR-52)

**Defect (minor, pre-existing, not F01 code).** `tests/f05/offline-manual.test.mjs` (`AC-F05-11`)
finds the `OA-03` row of `docs/reports/owner-actions.md` and asserts
`assert.match(row, /pending/i, 'OA-03 must stay pending until the owner runs it')`. The row read
`**discharged — Phase 01 owner approval, 2026-12-15**`, so `node --test tests/f05/*.test.mjs` was
**88/89** (1 `not ok`) at HEAD and in the F01 working tree.

**Which side is wrong — the doc, not the guard.** Facts checked by PM:

1. The guard was **green at the Phase 01 gate**: QA's Phase 01 regression from a fresh clone at
   `dcc4404` measured `tests/f05` **89/89**. The `discharged` wording was written afterwards, at /
   after the owner approval — a PM-owned doc edit that turned a green QA suite red without a re-run.
2. The only owner evidence is `docs/reports/phase-01/OWNER_APPROVED.md` — "Approved. Continue to
   next phase." — and `docs/reports/owner-feedback.md` is **empty** (no entry, no date, no report
   that the offline check was ever run).
3. `AC-F05-11` is the one F05 acceptance criterion not evidenced by automation (no browser harness
   in Phase 01, DR-07). Its guard encodes the only honest discharge condition: the owner **runs and
   reports** the check. Approval of a phase is not a report of a manual check.

**Decision (DR-52 B).** The PM-owned record is corrected, the guard is untouched:

- `docs/reports/owner-actions.md` rows **`OA-01`, `OA-02` and `OA-03`** are restored to
  **`pending — not yet reported by the owner`**, each with a dated note that the row was marked
  discharged on the Phase 01 approval (2026-12-15), that the approval note records no run of the
  check, and that the guard for `AC-F05-11` requires the row to stay pending until the owner runs
  it. The three rows keep their instructions verbatim (`preview`, `Offline`, `API: unreachable`,
  `375 px`) — only the status cell changed. No other phase's rows change (`OA-04` pending for
  Phase 12; `OA-05` and `OA-06` legitimately discharged, because those owner notes **do** answer
  the question — "Recorded defaults accepted as documented").
- **Not** reopened: Phase 01 stays approved and closed; none of the three checks gates a phase; they
  are optional owner verifications that can be reported in `docs/reports/owner-feedback.md` at any
  owner review. No production, config, test or dependency change; **no assertion edited, none
  lowered, nothing skipped**.
- **Rejected alternative — authorizing a QA-only adaptation of `tests/f05` `AC-F05-11` to accept a
  `discharged` row.** A "scoping-only" adaptation is legitimate when a guard's point-in-time
  assumption is invalidated by a **later PM decision or a spec fact** (DR-09/DR-14/DR-26 B class,
  `B-01-07`, `B-02-06`). Here there is no such fact: the assertion *is* the `AC-F05-11` guardrail,
  and relaxing it would let a phase record claim the offline check without an owner report —
  weakening an acceptance criterion, which the PM rules forbid. If the owner ever reports the check,
  the **row** flips to discharged and the guard stays byte-identical.
- **Adopted standing rule (DR-52 B, last paragraph):** an owner action in
  `docs/reports/owner-actions.md` is discharged **only** by an explicit owner report (an entry in
  `docs/reports/owner-feedback.md` or a specific owner note in `OWNER_APPROVED.md`), never by a
  phase approval alone.
- **Closure condition (next QA pass — F02 QA):** `node --test tests/f05/*.test.mjs` returns
  **89/89** with **zero `not ok`** lines on the DR-52 tree, reported as measured in the F02 test
  report; the correction is re-verified from a fresh clone in the `B-04-01` re-check. **Must be
  closed before the Phase 04 phase gate** — a QA suite cannot be red at the phase gate (`B-01-06`
  precedent; `B-03-05` sequential run for the build-bearing suites).

## 3. Card wording corrected — AC-F01-4 key count (QA note N-01)

AC-F01-4 read "the **11** contracted keys" while REQ-F01-4 ("exactly these keys"), the card's
Interface Contract and DR-50 A4 all enumerate **10** keys; no eleventh key exists anywhere in the
card, plan or decisions. The authoritative enumeration is the contract; the AC count was a wording
slip, the delivered object has exactly those 10 keys and a test pins the exact 10-key set. PM
corrected AC-F01-4 to **10** in `features/F01-planner-skeleton-and-workspace-links.md` (post-gate
wording correction, DR-52 C — no requirement changed, nothing loosened). AC-F01-6's pre-QA counts
were also updated to the **measured** values (`tests/f01` **78/78**, `tests/f04` **121/121**,
`tests/phase-02` **265/265**) per the standing "record as measured" rule (QA note N-02).

## 4. QA guard adaptations — confirmed in writing (DR-49 §C / DR-51 / DR-52 D)

PM reviewed the four adapted files. Every one is **scoping-only, additive or an exact-set
extension, stricter than before — nothing deleted, skipped, focused or lowered**; the developer
edited no `tests/**` file.

1. `tests/f01/lib.mjs` — `DR14_PACKAGE_DEPS` gains
   `planner: ['@coach/shared', '@coach/fitness']`; the allowlist stays a per-importer **membership**
   check (any name outside it fails).
2. `tests/f01/workspace-contract.test.mjs` — the `packages/planner` placeholder block retires and is
   replaced by the positive-pinning block (`PLACEHOLDER_PACKAGES` excludes `planner`);
   manifest/name/version/private/type/typecheck-script pins, deps exactly the two workspace links,
   `devDependencies`/`peerDependencies`/`optionalDependencies` `undefined`, no `zod`, tsconfig
   contract, barrel relative-re-export pins (`PLANNER_LIMITS` present, `PACKAGE_NAME` absent, no
   `import`), import allowlist `['@coach/shared', '@coach/fitness']` (+ `vitest` in tests), and the
   **exact flat 4-file `src` set**. Measured: 5 placeholder tests retired → 6 positive pins →
   `tests/f01` **77 → 78**. QA's quote-tolerant lockfile key regex
   (`^ {6}'?<name>'?:\s*$`, note N-02) is confirmed as **scoping, not weakening**: pnpm quotes
   scoped workspace-link keys, and the exact allowlisted name is still required at the dependency
   key position — no name is newly permitted.
3. `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs` —
   `DEPENDENCY_FREE_PACKAGES` loses `planner` (four remain: `agent`, `coach-engine`, `fitness`,
   `storage`); allowlist map gains `planner: ['@coach/shared', '@coach/fitness']`; the empty-importer
   test becomes "the other four packages"; **added** positive pin that the `packages/planner`
   importer is non-empty, `groups === ['dependencies']`, exactly the two links and no dev dependency;
   the `packages/shared` exact key list gains `'exports'` **and** its value is pinned
   (`{ '.': './src/index.ts' }`). Phase 02 node run **264 → 265**, zero `not ok`.
4. `tests/f04/dependency-contract.test.mjs` — `PACKAGE_IMPORTER_DEPS` gains
   `'packages/planner': ['@coach/shared', '@coach/fitness']`; the per-importer membership check, the
   `apps/web`/`apps/api` branches and the `FORBIDDEN` list stay byte-identical (`tests/f04`
   **121/121**).

## 5. Note rulings (no code change, no rework, no backlog item)

- **N-01** AC-F01-4 key count → §3, card corrected; no defect.
- **N-02** adapted guard counts measured (78 / 121 / 265) → accepted, card AC-F01-6 updated to the
  measured numbers; quote-tolerant lockfile regex confirmed scoping (§4).
- **N-03** dev-report numbers reproduced (72/77, 120/121, 6/9 were all in the four pre-authorized
  families; all green after the adaptations) → accepted.
- **N-04** working-tree scope: PM-owned docs + pre-existing `.openidea/` and
  `.commandcode/taste/taste.md` are not F01 → accepted; the `B-04-01` commit list keeps them out
  (explicit paths only, never `git add -A`).
- Dev assumptions 1-5 ruled accepted: the card filename on disk governs (the assigned
  `F01-planner-skeleton-and-limits.md` name is not a file); the key count is the contract's 10 (§3);
  the `exports` key position after `"scripts"` is semantically neutral and the guards compare
  parsed objects; `PlannerLimits` keeps `readonly string[]` (DR-37/DR-50 A4 precedent); purity of
  `packages/planner/src` is pinned by QA, not by colocated tests (DR-27 B precedent).
- Dev known gaps 2, 3, 4 accepted: `D-04-F01-01` → §2; the `exports` target is exercised by QA's
  resolution probes (and will be exercised by `pnpm typecheck` from F02, when a planner module first
  imports a workspace package — no `tsconfig.base.json` `paths`, no `packages/shared/src` change
  was needed); `packages/planner/node_modules/**` is gitignored and stays out of the commit.

## 6. `B-04-01` — F01 uncommitted at gate time: commit AUTHORIZED + fresh-clone re-check

All F01 evidence is working-tree evidence (QA Environment: branch `phase-04-planner` at `f5de866` +
the uncommitted F01 tree; same class as `B-03-02` … `B-03-10`). **Commit is now AUTHORIZED**
(this gate is ACCEPT). Orchestrator commits F01
(`phase-04: planner skeleton, workspace links, PLANNER_LIMITS [F01]`) with **explicit paths only**,
never `git add -A`, so `apps/web/.vite/`, `.openidea/` and the pre-existing
`.commandcode/taste/taste.md` modification stay out:

- `packages/planner/package.json`
- `packages/planner/src/config.ts`, `config.test.ts`, `index.ts`, `index.test.ts`
- `packages/shared/package.json`, `packages/fitness/package.json` (the one additive `exports` key each)
- `pnpm-lock.yaml` (planner importer only)
- `tests/f01/lib.mjs`, `tests/f01/workspace-contract.test.mjs` (DR-49 §C items 1-2)
- `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs` (DR-49 §C item 3)
- `tests/f04/dependency-contract.test.mjs` (DR-49 §C item 4)
- `tests/phase-04/vitest.config.ts`, `tests/phase-04/f01-planner-skeleton-and-workspace-links/**`
- the F01 reports (card, dev report, test report, this gate) and the PM doc updates
  (`docs/reports/owner-actions.md`, `docs/reports/backlog.md`, `docs/reports/decisions.md`,
  `docs/reports/status.md`, `docs/reports/phase-04/{plan,state}.md`, `memory-bank/**`)

`packages/planner/tsconfig.json`, `packages/shared/src/**`, `packages/fitness/src/**`, root
scripts/configs, `apps/**` and `templates/**` are unchanged and must stay out.

**Then QA re-runs a fresh `git clone` at that commit — expect (as measured, DR-52 E):**

- clone `git status --porcelain` empty before and after every command
- `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm format:check` 0
- `pnpm typecheck` 0 with **8** `Done`
- `pnpm test` **57 files / 1503 tests** in all four `NODE_ENV` values (unset, `development`, `test`,
  `production`); `packages/planner` **2 files / 18 tests**
- `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip
  108.18 kB, PWA artifacts, precache 7 entries / 347.71 KiB); `pnpm test:e2e` 0 with the Phase 9
  notice
- `tests/f01` **78/78** (exact flat **4**-file planner `src` set, runtime surface
  `['PLANNER_LIMITS']`), `tests/f02` 38/38, `tests/f03…f07` **398/398** sequential
  (`--test-concurrency=1`) → Phase 01 total **514/514**, all with zero `not ok` — in particular
  **`tests/f05` 89/89** after the DR-52 row correction (`D-04-F01-01` closure condition)
- `tests/phase-02` `node --test` **265/265 with zero `not ok`**; isolated Phase 02 Vitest **47 files
  / 2371 tests**
- isolated Phase 03 QA **44 files / 742 tests**; Phase 03 `node --test` **71 suites / 207 tests**
  with zero `not ok`
- isolated Phase 04 QA **5 files / 53 tests** ×3

**Must close before the Phase 04 phase gate.** One clone closes `B-04-01` and the `D-04-F01-01`
re-verification together.

## 7. Disposition

- **F01 ACCEPT at rework loop 0** — no rework instruction, rework loop stays 0, state not blocked.
- PM documents corrected: `features/F01-planner-skeleton-and-workspace-links.md` (AC-F01-4 → 10 keys;
  AC-F01-6 measured counts), `docs/reports/owner-actions.md` (rows `OA-01`/`OA-02`/`OA-03` back to
  pending, DR-52 B), `docs/reports/decisions.md` (**DR-52**), `docs/reports/backlog.md`
  (`B-04-01`, `B-04-02`), `docs/reports/status.md`, `docs/reports/phase-04/state.md`,
  `memory-bank/activeContext.md`, `memory-bank/progress.md`.
- Next feature: **F02** — pace-token grammar + named-function expression parser. The F02 card's
  QA-owned line already names the pins F02 extends (`tests/f01/workspace-contract.test.mjs` planner
  exact `src` set **4 → 8**, the dev-owned `packages/planner/src/index.test.ts` additive runtime
  names **1 → 4** (`parsePaceToken`, `parseExpression`, `evaluateExpression`), and the DR-49 §C
  families that stay green); F02 QA also re-measures `tests/f05` **89/89** (DR-52 closure condition)
  and reports it as measured. **Forward PM corrections in the same pass (DR-52 G, no contract
  change — the per-card enumerations govern):** the F02 Allowed-Files "(additive: two entries)" →
  **three**; DR-51 B's runtime-surface total **8 → 9** names at the phase gate (1 → 4 → 6 → 7 → 7 →
  9); and the stale `tests/f01` **77/77** prediction in the F02…F06 cards → **78/78** (as measured at
  this gate).
- No code, test, config or git write by PM. **No `OWNER_APPROVED.md` exists for Phase 04; nothing is
  merged, no tag, no deploy or secret command.** Phase 04 is **in_progress, current feature F02**.
