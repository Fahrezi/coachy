# Phase 08 Regression Report — rule engine, adjustment pipeline, 7-day review rules

## Scope

The single DR-98 phase-end QA pass (`B-08-12`): the one cross-phase guard re-pin consolidation
(`B-08-02`, `tests/f01/lib.mjs` + `tests/f01/workspace-contract.test.mjs`), one fresh `git clone`
outside the repository at the F01–F04 HEAD, and one full **Phase 01–08** regression (root matrix in all
four `NODE_ENV` values, build baseline, every `tests/f0*` / `tests/phase-0*` `node --test` guard family
with zero `not ok`, and the isolated Phase 02–08 Vitest runners). It covers the Phase 8 acceptance map
(`docs/reports/phase-08/plan.md`, DR-95 … DR-105): `AC-F01-1…11`, `AC-F02-1…7`, `AC-F03-1…9`,
`AC-F04-1…9`, and the `B-08-*` closure list.

Out of scope by decision, not omission: any production, config, script, lockfile, PM document or
other-phase test edit; any `git` write, commit, merge, tag, deploy or secret command; `.openidea/` and
taste files; mutation testing, timezone matrix, real-browser e2e (Phase 9 placeholder), AI, Strava.
`docs/reports/phase-08/phase-report.md`, `phase-gate.md` and `OWNER_APPROVED.md` are PM-owned and are
**not** written here.

## Environment

- branch: **`phase-08-engine`**, HEAD **`2166311`** (`216631125a6adee1a953586cf0bd725c497452db` —
  `phase-08: evaluate, rule registry, final barrel [F04]`)
- Phase 08 commits: `51dc69d` F01 (`B-08-01`), `d6c8c29` F02 (`B-08-08`), `89f9de7` F03 (`B-08-10`),
  `2166311` F04 (`B-08-11`) — all four landed. Range `4fdb887..2166311`: **157 files, +30 414 / −108**
  — 69 `packages/**` (66 `packages/coach-engine`, 3 `packages/shared`), 61 `tests/**`, 23
  `docs/reports/**`, 2 `memory-bank/**`, `pnpm-lock.yaml`, `README.md`. **No change** to `apps/**`,
  `db/`, `templates/`, `scripts/`, root `package.json`, root `vitest.config.ts`
- fresh clone: **yes** — `git clone --no-hardlinks <repo> $COMMANDCODE_SCRATCHPAD/clone-p08`, outside the
  repository; `git status --porcelain` **0 lines** before the first command; checked out at `2166311`
- QA diff applied to the clone: `qa-pins.patch` — `tests/f01/lib.mjs` (+8 / −0) and
  `tests/f01/workspace-contract.test.mjs` (+14 / −17); **2 files, +22 / −17, test-only**. After applying,
  the clone's `git status --porcelain` shows **exactly those 2 `M tests/...` files** and nothing else
- the QA diff is **uncommitted** in the working tree (QA may not commit): `git diff --numstat -- tests` →
  `8 0 tests/f01/lib.mjs`, `14 17 tests/f01/workspace-contract.test.mjs`
- pre-existing working-tree changes **not touched by QA**: `.commandcode/taste/taste.md` (modified),
  `docs/reports/phase-08/time-log.md` (modified, PM-owned), `.openidea/` (untracked)
- Node `v22.19.0`, pnpm `10.18.0`, macOS arm64
- host note: load average **12–28** during the phase-02 re-runs (unrelated GUI processes — WebKit,
  VS Code, Spotify, OpenIDEA). This is the load context for `D-08-R-01` (§6)
- no network-dependent command beyond `pnpm install --frozen-lockfile` (store-backed); no deploy, no
  secret command, no `git` write; QA data is synthetic only (fixed clocks, seeded generators)
- all regression logs live in the session scratchpad, outside the repository

## 1. Guard Re-Pin Consolidation (the one pass; exact, nothing loosened)

`B-08-02` (the optional `tests/f01/lib.mjs` consolidation, DR-96 / DR-98) executed as the **only** high
level change of this pass: it moves the `coach-engine` two-name dependency allowlist from a local map
inside the guard file into the single shared `DR14_PACKAGE_DEPS` table, so every importer arm resolves
through one exact map. No production, config, lockfile, PM or other-phase test file was touched.

| # | File | Before → after (exact) | Result |
|---|---|---|---|
| 1 | `tests/f01/lib.mjs` | `DR14_PACKAGE_DEPS` gains the entry **`'coach-engine': ['@coach/shared', '@coach/fitness']`** (exactly two internal workspace links — no external package, no `zod`, no dev/peer/optional); commented as the Phase 08 QA-only re-pin under DR-96/DR-98. Every existing entry byte-identical; `+8 / −0` | shared by all importer arms below |
| 2 | `tests/f01/workspace-contract.test.mjs` | local `COACH_ENGINE_DEPS` + local `PACKAGE_DEPENDENCY_ALLOWLIST = {...DR14_PACKAGE_DEPS, 'coach-engine': …}` **deleted**; the four consumers now read `DR14_PACKAGE_DEPS` directly — the `coach-engine` `dependencies` exact-set assertion, the manifest importer arm, the lockfile importer arm and the "every package arm" loop. Allowed sets are **identical** before and after (`@coach/shared`, `@coach/fitness`); all `deepStrictEqual` exact-set comparisons kept; no arm deleted, lowered, skipped or widened; `+14 / −17` | `tests/f01` **79/79** before and after |

Nothing was added, deleted, skipped, focused or `todo`-ed; no tolerance or threshold moved; no assertion
removed. Test-count check: `tests/f01` = `clean-clone` 13 + `scope-boundary` 7 + `workspace-contract` 59 =
**79**, identical on both sides of the diff, zero `not ok`.

**Recorded baseline.** Build baseline unchanged and re-measured in the clone: precache **8 entries /
973.70 KiB** (Phase 07 baseline was 973.39 KiB; F01's `packages/coach-engine` accounts for the +0.31 KiB;
no UI was added). No test pins a byte count.

## 2. Commands Run

### 2.1 Fresh clone @ `2166311` **with** the QA diff applied (the reported matrix)

| Command | Result | Evidence excerpt |
|---|---|---|
| `git apply qa-pins.patch` | PASS | 2 `M tests/...` files only |
| `pnpm install --frozen-lockfile` | PASS (0) | `Lockfile is up to date, resolution step is skipped` … `Done in 4.6s using pnpm v10.18.0` |
| `pnpm lint` | PASS (0) | `> eslint .` — no findings |
| `pnpm typecheck` | PASS (0) | **8** `Done` |
| `env -u NODE_ENV pnpm test` | PASS (0) | `Test Files 143 passed (143)` / `Tests 2769 passed (2769)` |
| `NODE_ENV=development pnpm test` | PASS (0) | `143 / 2769` |
| `NODE_ENV=test pnpm test` | PASS (0) | `143 / 2769` |
| `NODE_ENV=production pnpm test` | PASS (0) | `143 / 2769` |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (0) | `✓ built in 2.19s`; `precache 8 entries (973.70 KiB)`; `Done` |
| `pnpm test:e2e` | PASS (0) | Phase 9 placeholder line, no tests run |
| `node --test --test-concurrency=1 tests/f0[1-7]/*.test.mjs` (per dir) | PASS | 79 / 38 / 76 / 122 / 89 / 56 / 56 = **516**, zero `not ok` |
| `node --test --test-concurrency=1 tests/phase-0{2,3,5,6,7,8}/**/*.test.mjs` (per dir) | PASS | 271 / 207 / 148 / 57 / 62 / 60 = **805**, zero `not ok` |
| phase-03 / phase-04 / phase-05 / phase-06 / phase-07 / phase-08 Vitest runners (isolated) | PASS | 44/742, 48/1100, 29/553, 27/142, 31/184, **35/164** |
| phase-02 Vitest runner (isolated) | **see §6** | clone run: `1 failed | 46 passed (47)` / `1 failed | 2371 passed (2372)` — `f10-merge-property` 5000 ms timeout under host load; re-runs in §6 |

**Guard total: 516 + 805 = 1321 `node --test` assertions, 1321 pass, 0 fail, zero `not ok`.**

### 2.2 Working tree (QA diff uncommitted, branch `phase-08-engine` @ `2166311`)

The same matrix was taken in the working tree and matches the clone: install 0 (`Already up to date`),
lint 0, `typecheck` **8** `Done`, `143 / 2769` ×4 `NODE_ENV`, format 0, build 0 (precache 8 / 973.70 KiB),
e2e 0, guards 516 + 805 = **1321**, Vitest phase-03 742 / phase-04 1100 / phase-05 553 / phase-06 142 /
phase-07 184 / phase-08 164, and **phase-02 47 files / 2372 tests passed** on that run.

## 3. Per-Suite Totals (post-re-pin)

| Layer | Expected | Actual | Status |
|---|---|---|---|
| Root Vitest projects (`pnpm test`) | 143 files / 2769 tests | 143 / 2769 ×4 `NODE_ENV` (clone and working tree) | PASS |
| `tests/f01` guards | 79 | 79 (clean-clone 13 + scope-boundary 7 + workspace-contract 59) | PASS, zero `not ok` |
| `tests/f02` guards | 38 | 38 | PASS |
| `tests/f03` guards | 76 | 76 | PASS |
| `tests/f04` guards | 122 | 122 | PASS |
| `tests/f05` guards | 89 | 89 | PASS |
| `tests/f06` guards | 56 | 56 | PASS |
| `tests/f07` guards | 56 | 56 | PASS |
| Phase 02 `node --test` | 271 | 271 (15 files) | PASS |
| Phase 03 `node --test` | 207 | 207 | PASS |
| Phase 05 `node --test` | 148 | 148 | PASS |
| Phase 06 `node --test` | 57 | 57 | PASS |
| Phase 07 `node --test` | 62 | 62 | PASS |
| Phase 08 `node --test` (4 files) | 60 | 60 (F01 11, F02 22, F03 17, F04 10) | PASS |
| Phase 02 runner (isolated) | 47 / 2372 | clone: 1 failed / 2371; working tree: 47 / 2372; isolated re-runs **4 of 6 green** (§6) | PASS WITH NOTE (`D-08-R-01`) |
| Phase 03 runner (isolated) | 44 / 742 | 44 / 742 | PASS |
| Phase 04 runner (isolated) | 48 / 1100 | 48 / 1100 | PASS |
| Phase 05 runner (isolated) | 29 / 553 | 29 / 553 | PASS |
| Phase 06 runner (isolated) | 27 / 142 | 27 / 142 | PASS |
| Phase 07 runner (isolated) | 31 / 184 | 31 / 184 | PASS |
| Phase 08 runner (isolated) | 35 / 164 | 35 / 164 (F01 50, F02 48, F03 49, F04 17) | PASS |
| Phase 08 acceptance caps | ≤ 50 Vitest / ≤ 15 guard files per feature | F01 50 + 1 guard, F02 48 + 1, F03 49 + 1, F04 17 + 1 = 35 Vitest files / 4 guard files | PASS |

**Guard total across all families: 1321 `node --test` assertions, zero `not ok`.** **Root: 143 files /
2769 tests ×4 `NODE_ENV`; typecheck 8 `Done`; install/lint/format/build/e2e exit 0; precache 8 /
973.70 KiB.** No mutation testing was run.

## 4. Phase 8 Acceptance Verification Summary

Evidence was produced at the four feature gates by QA (`F0{1..4}-…-test-report.md`, all **PASS**, 0
blocker / 0 major / 0 minor) and is re-confirmed here against the measured suites; no AC, REQ, threshold,
cap or guardrail was moved at any gate or in this pass.

| # | Area (AC) | Suite(s) | Result | Evidence |
|---|---|---|---|---|
| 1 | **R01–R14** — 14 rule modules with exact ids/codes, non-empty plain `why`, `evaluate`, `Rule` from `../types`; every rule ≥ 3 colocated tests; triggers fire and no-trigger fixtures stay silent; every pinned boundary (R01 110 % + recovery weeks, R02/R03 7-day/future, R04 missing HR + 3-run edge, R05 15 s/km, R06 exact `easyFast − 15`, R07 5-day pair, R08 pain alert, R09 18 km, R10 48 h + follow-up override, R11 labels, R12 two 14-day windows, R13 > 10 s/km, R14 56 days); determinism, non-mutation, plain text ≤ 400 chars, no clock/random/host-TZ (`AC-F02-1…7`) | `tests/phase-08/f02-r01-r14/**` (15 Vitest files / 48 tests) + `f02-source-pins.test.mjs` 22/22 | **PASS** | phase-08 runner 35/164 includes F02 48/48; gate DR-102 (rework loop 1 spent and closed: `D-08-F02-1` kind-first classification and `D-08-F02-2` planned-session link, both closed inside `rule-helpers.ts`, 5 red QA tests flipped PASS unedited) |
| 2 | **Adjustment pipeline** — `proposeAdjustment` fail-closed and non-mutating, `validateAdjustment` rejecting every guardrail breach with its stable code while accepting compliant boundaries, `applyAdjustment` applying all 12 adjustment types with deterministic diff and untouched input, `undoAdjustment` restoring each step, invalid dates `RangeError` naming argument + value, deep-frozen `ENGINE_CONFIG` with `REVIEW_CONFIG` reused by identity, exact 12-type shared enum (`AC-F01-1…11`) | `tests/phase-08/f01-engine-foundation/**` (5 Vitest files / 50 tests) + `f01-source-pins.test.mjs` 11/11 | **PASS** | phase-08 runner F01 50/50; gate DR-100; `repeat_week` pace/intensity exemption accepted as-is (`B-08-04`, then discharged by the F04 property suite) |
| 3 | **R15–R22 + readiness §6.1** — `computeReadiness` red/amber/green matrix with exact reason codes and stable order; the eight rule modules `r15-pain-escalation.ts` … `r22-low-feel-streak.ts` with exact ids/codes/plain `why`; shared pure `rules/strength-helpers.ts`; R15 alert-on-pain / warn-only niggle, R16 shared translation tip + inclusive 14-day cooldown with null-tip `other` silent, R17 `repeat_week` only on 2 missed key sessions, R18/R19 phase + green-readiness gates and plate rounding, R20 hold then 3rd-occurrence reduce (peak/taper reduce-only), R21 soreness + 48 h conflict with 2-occurrence move/lighter, R22 3-review low-feel streak; amber/red suppress every load increase while R20 still lowers; determinism, non-mutation, purity, advice ≤ 400 chars (`AC-F03-1…9`) | `tests/phase-08/f03-readiness-r15-r22/**` (12 Vitest files / 49 tests) + `f03-source-pins.test.mjs` 17/17 | **PASS** | phase-08 runner F03 49/49; gate DR-104 |
| 4 | **`evaluate` + 22-entry registry** — `RULES` is the frozen **22**-entry registry in exact `R01…R22` order with unique non-empty id/code/why and a module-load completeness check; `evaluate` returns exactly `{ advice, adjustments }`, runs every rule in registry order with the same context, is id-ordered, deterministic, pure, non-mutating, fails closed with `RangeError` naming the field/value on malformed `now`/context/`newActivity`, and returns rule drafts unchanged (REQ-F04-3 as ruled); final barrel exposes exactly the **9** runtime names (`ENGINE_CONFIG`, `proposeAdjustment`, `validateAdjustment`, `applyAdjustment`, `undoAdjustment`, `AdjustmentValidationError`, `computeReadiness`, `evaluate`, `RULES`) with no individual rule export (`AC-F04-1…3`, `AC-F04-6…9`) | `tests/phase-08/f04-evaluate-integration/**` (3 Vitest files / 17 tests) + `f04-source-pins.test.mjs` 10/10 | **PASS** | "has all 22 rules in exact id order R01…R22"; "exposes exactly the nine contracted runtime names and re-exports evaluate/RULES by identity"; "runs every rule in RULES order and combines its advice/adjustments unchanged"; gate DR-105 |
| 5 | **10,000-case seeded property suite** — every `validateAdjustment`-accepted draft applied via `applyAdjustment` keeps every guardrail (weekly +10 %/template cap + 0.11 km, race date immutable, past/horizon sessions byte-identical, mutable-window containment, one-per-7-day `weekly_limit` unless red, no faster-than-allowance target); 12-step red-readiness sequences keep every guardrail with `undoAdjustment` restoring each step; `computeReadiness` deterministic; repeated `evaluate` deep-equal with deep-frozen inputs unchanged (`AC-F04-4/5`) | `f04-property.acceptance.test.ts` (5 `it` blocks, mulberry32, fixed seeds) | **PASS** | "never lets an accepted adjustment break a guardrail over 10,000 seeded cases"; "keeps the weekly cap, race date, past freeze and one-per-week rule across 10,000 seeded sequences"; "is deterministic, non-mutating and keeps computeReadiness deterministic over 10,000 cases" |
| 6 | **No strength increase in `peak`/`taper` or after a pain alert / red readiness** — no `strength_increase_weight` / `strength_add_set` proposal survives `peak`, `taper`, red readiness or a pain alert, in the evaluated pipeline and over the seeded sweep (`AC-F04-4`, `DR-97 §6`) | `f04-property.acceptance.test.ts`, `f04-guardrails.ts`, `f03-strength-proposals.acceptance.test.ts`, `f03-readiness-raise-not-lower.acceptance.test.ts` | **PASS** | "rejects strength increases in peak/taper, red readiness or after a pain alert over 10,000 cases"; amber/red suppress every load increase while R20 still lowers |
| 7 | **No AI, no UI, no network, no new dependency** — `packages/coach-engine` lists **exactly its two internal workspace links** (`@coach/shared`, `@coach/fitness` — `workspace:*`; no external package, no `zod`, no dev/peer/optional dependency); the only lockfile delta in the phase is the `packages/coach-engine` importer (`+8 / −1`, two `link:` workspace entries); range `4fdb887..2166311` touches **no** `apps/**`, `db/`, `templates/`, `scripts/`, root `package.json` or root `vitest.config.ts`; `grep -rnE "fetch\(|axios|openai|anthropic|llm|WebSocket|Math\.random|Date\.now|console\." packages/coach-engine/src` → **0 hits** (`DR-96`, `DR-95`) | `tests/f01/workspace-contract.test.mjs` (59/59), `tests/f04/dependency-contract.test.mjs` 9/9, `f01–f04-source-pins.test.mjs` 60/60, `git diff 4fdb887..2166311` | **PASS** | dependency allowlist exact-set arms green in the clone (part of `tests/f01` 79/79); `packages/coach-engine` = 66 files, `packages/shared` = 3 files, nothing else under `packages/**` |
| 8 | **Barrel purity and source pins** — relative barrel re-exports only, relative imports only, exact file inventories (`src` 15 flat + `src/rules` 50), exact runtime surface, no `./rules` re-export other than `./rules/registry` exporting only `RULES` | `f01/f02/f03/f04-source-pins.test.mjs` (11 + 22 + 17 + 10 = **60/60**), `scope-boundary` 7/7 | **PASS** | phase-08 `node --test` 60/60, zero `not ok`; `tests/f01` 79/79 incl. `scope-boundary` and `clean-clone` |

`tests/f01/clean-clone.test.mjs` (13 assertions, the fresh-clone guard) ran and is **green** in this pass
(it had been deferred to the phase-end pass at every feature gate).

## 5. Fresh-Clone Closure List (`B-08-*`)

| Item | Status before | Status at this regression | Evidence |
|---|---|---|---|
| `B-08-01` (F01 commit) | commit half discharged — F01 landed `51dc69d`; clone half owed | **CLOSED** | `51dc69d` present at clone HEAD ancestry; F01 suite 50/50, phase-08 runner 35/164 and the full Phase 01–08 matrix green in the clone + QA diff |
| `B-08-08` (F02 commit) | commit half discharged — F02 landed `d6c8c29`; clone half owed | **CLOSED** | `d6c8c29` present; F02 suite 48/48, `f02-source-pins` 22/22 and full matrix green in the clone |
| `B-08-10` (F03 commit) | commit half discharged — F03 landed `89f9de7`; clone half owed | **CLOSED** | `89f9de7` present; F03 suite 49/49, `f03-source-pins` 17/17 and full matrix green in the clone |
| `B-08-11` (F04 commit) | commit AUTHORIZED — `2166311` landed; clone half owed | **CLOSED** | `2166311` is clone HEAD; F04 suite 17/17, `f04-source-pins` 10/10, phase-08 runner 35/164 and full matrix green in the clone |
| `B-08-02` (optional `tests/f01/lib.mjs` coach-engine consolidation) | open — non-blocking, optional for the phase-end re-pin pass | **CLOSED** | §1: the two-name entry now lives once in `DR14_PACKAGE_DEPS` (`tests/f01/lib.mjs`), the local `COACH_ENGINE_DEPS` / `PACKAGE_DEPENDENCY_ALLOWLIST` pair is deleted, every importer arm resolves through the one exact map; allowed sets identical, `tests/f01` 79/79 |
| `B-08-03` (DR-99 B under-inclusive enumeration; 4 bad-id pick lists) | closed — ruled at the F01 gate (DR-100 B) | **CLOSED — re-verified** | `tests/phase-02/f06-…/f06-property.test.ts` value lists only, seeds/case counts/families/bounds byte-identical; phase-02 `node --test` 271/271 and the phase-02 runner green (§6) |
| `B-08-04` (`repeat_week` pace/intensity exemption) | closed at the F04 gate (DR-105) | **CLOSED — re-verified** | exemption carried inside the 10,000-case guardrail sweep while weekly volume, race date, one-per-week and past freeze stay asserted; no copied target faster than the allowance; `f04-property` green |
| `B-08-05` (F02 SEND BACK / rework loop 1) | closed — rework 1 executed, both majors closed (DR-102) | **CLOSED — re-verified** | F02 48/48, `f02-source-pins` 22/22 in the clone; both defects `D-08-F02-1`/`D-08-F02-2` closed |
| `B-08-07` (dev-reported lint/format blockage, not reproducible) | closed — resolved at QA verification | **CLOSED — re-verified** | root `pnpm lint` and `pnpm format:check` both exit **0** over the whole repo in the clone and in the working tree |
| `B-08-06` (`ENGINE_CONFIG` threshold gap — `RULE_THRESHOLDS`, `REVIEW_SERIES_THRESHOLDS`, `STRENGTH_THRESHOLDS` accepted as-is) | open — non-blocking, later F01/PM config pass | **OPEN — unchanged** | no threshold object was moved in this pass; owner a later F01/PM config pass |
| `B-08-09` (`LOWER_BODY_EXERCISE_PATTERN` in `rules/strength-helpers.ts`, no `ENGINE_CONFIG` key) | open — non-blocking, later F01/PM config pass | **OPEN — unchanged** | same owner, same class as `B-08-06`; R21 classification unchanged |
| `B-08-12` (this DR-98 phase-end pass) | open — the phase-end item | **QA HALF DISCHARGED** | re-pin consolidation (§1), one fresh clone (§2.1), one full Phase 01–08 regression (§2–§3) done; the PM `phase-report.md` + `phase-gate.md` and the owner-review stop remain |
| **new** `B-08-13` (proposed) | — | **OPEN — commit/gate action** | the QA diff is **uncommitted** (`tests/f01/lib.mjs` +8/−0, `tests/f01/workspace-contract.test.mjs` +14/−17) plus **this report** (`docs/reports/phase-08/phase-regression-report.md`). Orchestrator commits with **explicit paths only, never `git add -A`**, keeping `.commandcode/taste/taste.md` (modified), `.openidea/` (untracked) and `docs/reports/phase-08/time-log.md` (PM-owned, modified) out; no production, config, lockfile or PM document belongs to it |
| **new** `D-08-R-01` (note, QA test asset / environment) | — | **OPEN — non-blocking note** | §6: the pre-existing 10,000-case `f10-merge-property` test can exceed Vitest's default 5000 ms per-test budget on a loaded host; **no test file was tuned**, no product defect |

## 6. Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| `D-08-R-01` | note (QA test asset / host contention), **not a product defect** | `DR-98` phase-end regression; phase-02 QA runner | `pnpm exec vitest run --config tests/phase-02/vitest.config.ts` on a loaded host (load avg 12–28 from unrelated GUI processes) | Expected `47 files / 2372 tests` green. Actual in **2 of 6 isolated attempts in this turn** (and once in the clone run at 16:37): `1 failed | 46 passed (47)` / `1 failed | 2371 passed (2372)` — `f10-storage-adapter-and-merge/f10-merge-property.test.ts > REQ-F10-6 — 10,000 seeded property cases match the card oracle` **"Test timed out in 5000ms"** (Vitest's default per-test budget). **The assertions themselves pass**: the same test run alone with a longer CLI timeout finishes in **980 ms** (file 6/6 in 1.01 s) — it is a 10,000-case CPU-bound loop whose wall time crosses the 5 s default only when the host is contended. **4 of 6 isolated re-runs were green 47/2372**, and the working-tree regression run was green 47/2372. **No test, config or assertion was changed or tuned.** Pre-existing phase-02 F10 test, untouched by Phase 08 (`git status` shows only the two `tests/f01` QA files modified) |

**0 product defects.** No blocker and no major defect. No Phase 08 production file
(`packages/coach-engine/**`, `packages/shared/src/domain/adjustment.ts`) failed any acceptance test,
guard, pin or property assertion at any point in this pass, and every Phase 8 acceptance criterion in §4
is **PASS** on evidence measured in the fresh clone.

### 6.1 Phase-02 isolated re-run — exact output tails

**Failing attempt** (observed twice in this turn; host load avg 12–28):

```
 FAIL  f10-storage-adapter-and-merge/f10-merge-property.test.ts > REQ-F10-6 — 10,000 seeded property cases match the card oracle > matches the oracle, keeps the union, never resurrects, stays sorted and never mutates
Error: Test timed out in 5000ms.
If this is a long-running test, pass a timeout value as the last argument or configure it globally with "testTimeout".
 ❯ f10-storage-adapter-and-merge/f10-merge-property.test.ts:73:3
     71| 
     72| describe('REQ-F10-6 — 10,000 seeded property cases match the card orac…
     73|   it('matches the oracle, keeps the union, never resurrects, stays sor…
       |   ^
     74|     const rng = createRng(0x5f10_a11ce);
     75|     const tokens = buildTokenPool(60);

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed | 46 passed (47)
      Tests  1 failed | 2371 passed (2372)
   Start at  16:41:50
   Duration  11.71s (transform 3.50s, setup 0ms, collect 13.78s, tests 62.37s, environment 25ms, prepare 9.19s)
```

**Green isolated re-run** (4 of 6 attempts; this one at load avg 27.88):

```
   ✓ F09 seeded property tests > 10,000 seeded pain lists: 4 entries are always rejected, 3 entries always accepted  613ms
   ✓ F09 seeded property tests > 10,000 seeded challenge lists: accepted only when ≤ 4, unique and in the run vocabulary  386ms
   ✓ F09 seeded property tests > 10,000 seeded notes: text is kept, control characters stripped, length never over 200  1115ms
   ✓ F09 seeded property tests > 10,000 seeded numeric scales accept exactly their inclusive bounds  857ms
   ✓ F09 seeded property tests > 10,000 seeded strength reviews: the stored painLevel rule holds there too  1793ms
 ✓ f10-storage-adapter-and-merge/f10-barrel.acceptance.test.ts (6 tests) 8ms

 Test Files  47 passed (47)
      Tests  2372 passed (2372)
   Start at  16:44:48
   Duration  7.76s (transform 1.69s, setup 0ms, collect 8.66s, tests 39.82s, environment 18ms, prepare 6.27s)
```

**Diagnostic (not a test edit, not committed):** `pnpm exec vitest run --config
tests/phase-02/vitest.config.ts f10-merge-property --testTimeout=180000` → `Test Files 1 passed (1)` /
`Tests 6 passed (6)`, the 10,000-case test `980ms`, whole file `1014 ms`. The 5000 ms budget is the sole
cause; nothing in the suite fails.

## 7. Verdict

**PASS WITH NOTES** — **0 product defects**, **0 blocker / 0 major / 0 minor**, **all Phase 8 acceptance
criteria PASS** (`AC-F01-1…11`, `AC-F02-1…7`, `AC-F03-1…9`, `AC-F04-1…9`; R01–R14, the adjustment
pipeline, R15–R22 + readiness, the 22-entry `evaluate` registry, the 10,000-case property suite, the
no-strength-increase rule in `peak`/`taper`/pain, no AI/UI/network, workspace-links-only dependencies),
and every durable layer green in the fresh clone at `2166311` **with** the QA diff applied:

- root `pnpm install --frozen-lockfile` / `lint` / `format:check` / `build` / `test:e2e` exit **0**;
  `typecheck` **8** `Done`; `pnpm test` **143 files / 2769 tests** in all four `NODE_ENV` values
  (unset, `development`, `test`, `production`); precache **8 entries / 973.70 KiB**
- **1321 / 1321 `node --test` assertions, zero `not ok`** — f01 79, f02 38, f03 76, f04 122, f05 89,
  f06 56, f07 56 (516) + phase-02 271, phase-03 207, phase-05 148, phase-06 57, phase-07 62, phase-08 60
  (805)
- phase runners: phase-03 **742**, phase-04 **1100**, phase-05 **553**, phase-06 **142**, phase-07
  **184**, phase-08 **164** (35 files, F01 50 / F02 48 / F03 49 / F04 17), phase-02 **47 files / 2372
  tests** green in **4 of 6 isolated re-runs** — the other two hit the load-induced
  `f10-merge-property` 5000 ms default timeout (`D-08-R-01`, note only; assertions pass in 980 ms when
  the host is quiet; **no test was tuned**)
- no requirement, AC, interface, threshold, tolerance, cap or guardrail was moved or lowered; the only
  test change is the exact `B-08-02` consolidation (§1)

Notes for the gate:

1. **The QA diff is uncommitted** — `tests/f01/lib.mjs` (+8/−0), `tests/f01/workspace-contract.test.mjs`
   (+14/−17) and this report. Proposed **`B-08-13`**: commit with explicit paths only, never
   `git add -A`; keep `.commandcode/taste/taste.md`, `.openidea/` and
   `docs/reports/phase-08/time-log.md` out.
2. **`B-08-02` is CLOSED**; the clone halves of **`B-08-01` / `B-08-08` / `B-08-10` / `B-08-11` are
   CLOSED**; `B-08-03`, `B-08-04`, `B-08-05`, `B-08-07` re-verified closed; `B-08-06` and `B-08-09`
   remain **OPEN, non-blocking** with owner a later F01/PM config pass. `B-08-12`'s QA half is
   discharged — the PM `phase-report.md` + `phase-gate.md` and the owner-review stop remain.
3. `D-08-R-01` is a **note**, not a defect: the phase-02 F10 10,000-case property test exceeds Vitest's
   default 5000 ms per-test budget under host CPU contention. Recommendation for a later QA/config pass
   (out of scope here): give that one test an explicit per-test timeout or keep phase-02 runners off a
   loaded host. **No test, config or assertion was changed in this pass.**
4. This pass touched only `tests/f01/lib.mjs`, `tests/f01/workspace-contract.test.mjs` and this report;
   **no production, config, lockfile, other-phase test, PM document, `.openidea/`, taste, git, deploy or
   secret change**. The fresh clone and every log live in the session scratchpad, outside the
   repository.
