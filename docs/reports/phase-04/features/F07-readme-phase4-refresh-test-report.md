# F07 Test Report

## Scope

F07 — `README.md` Phase 4 refresh (`B-03-01`). Documentation-only feature: the README states
what `packages/fitness` (Phase 03) and `packages/planner` + `templates/` (Phase 04) now are,
inside the three permitted regions the Phase 02 F11 refresh established, with every other
section byte-identical, the 11-script `pnpm` inventory intact and the security/privacy clauses
untouched. Verified against the F07 card (`features/F07-readme-phase4-refresh.md`, REQ-F07-1 …
REQ-F07-5, AC-F07-1 … AC-F07-8), `plan.md`, DR-35 A/B, DR-13 C, DR-21, DR-49, DR-51, DR-60 … DR-62
and the dev report.

QA work in this pass: (1) the **card-authorized, QA-only, scoping-only adaptation** of exactly
three Phase 02 F11 validators (`checkSummary`, `checkLayout`, `checkWhatExists`) with positive
pinning — see §"Adaptation" for the per-assertion before → after; (2) a **new independent F07 QA
suite** `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts`
(`tests/phase-04/**` is QA-owned per plan §Scope In / DR-51 A) that pins the facts the F11 and
`tests/f07` guards cannot see (README paths resolve, the derived placeholder inventory, README
claims backed by real barrel exports, QA-runner silence, security/privacy arms); (3) the full
gate re-run. `tests/f07/**` and the fixture `f11-phase1-baseline.md` were **not** edited.

## Environment

- clean clone: **no** (working tree at the F07 delivery; HEAD `bbdb127`, branch `phase-04-planner`)
- pre-existing, untouched by QA: `.commandcode/taste/taste.md` (modified) and untracked `.openidea/`
- `tests/f07/**`: `git status --short -- tests/f07` → empty (byte-untouched)
- fixture `tests/phase-02/f11-readme-phase2-refresh/f11-phase1-baseline.md`: `git status --short` → empty
- QA files written: `tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs`
  (adapted, `+325 −35`), `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts`
  (new, 390 lines / 15 tests), this report. No production/config/PM doc, no git/deploy/secret
  command, no `.openidea/` or `.commandcode/taste/` touch.

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F07-1 | `git diff --numstat -- README.md` + `git diff -U0 -- README.md \| grep '^@@'` + F11 `checkUnchangedSections` | PASS | `30	9	README.md` (one file). 7 hunks only: `@@ -9,2 +9,8 @@` (opening summary), `@@ -140,2 +146,2 @@` + `@@ -144,0 +151,2 @@` (layout block: `fitness/`, `planner/`, `templates/`), `@@ -158 +166 @@` + `@@ -162,2 +170,3 @@` + `@@ -171,0 +181,11 @@` + `@@ -186,2 +206,3 @@` (what-exists section incl. its heading and the two new bullets). No other section touched: `checkUnchangedSections` green on Prerequisites, Install, Run both dev servers, Run one app in dev, Checks (incl. the manual 375 px / offline checks), End-to-end tests, Worker dry-run, Deploy (owner only), Root scripts, plus the "Root tooling files" paragraph (`checkLayout`) |
| AC-F07-2 | F11 `checkLayout` (adapted) + explicit layout pins | PASS | `checkLayout(README, BASELINE)` → `[]`. Four real package lines describe real packages: `fitness/  @coach/fitness — fitness model: VDOT, equivalent times, paces, feasibility, volume readiness`, `planner/  @coach/planner — template parser, plan generator, diff + re-baseline, built-in templates`; the two `templates/` lines name the directory and **both** built-in files (`built-in marathon template: marathon-2day-v1.json + marathon-2day-v1.csv`); `coach-engine/  @coach/coach-engine — placeholder stub, pure (Phase 8)` and `agent/  @coach/agent — placeholder stub, pure (Phases 18 and later)` are **byte-identical** to the fixture (asserted line-for-line) |
| AC-F07-3 | F11 `checkScriptInventory` + `tests/f07/readme-inventory` + new F07 arms | PASS | `grep -c '^\| \`pnpm' README.md` → `11`; documented set `deepEqual` the 11 root scripts; new arms: table rows exactly 11, no `vitest run`, no `node --test`, no `tests/phase-0[234]`, no `--config tests/` (DR-21 — the Phase 02/04 QA runners stay undocumented) |
| AC-F07-4 | F11 `checkSummary` (adapted) + stale-claim grep | PASS | Derived placeholder inventory = `{"placeholders":["agent","coach-engine"],"real":["fitness","planner","shared","storage"]}`; summary states it ("Two packages (`coach-engine` and `agent`) are still placeholders") and names both; `grep -nE "four placeholder\|no training logic\|Phases 3.11\|placeholder stub, pure \(Phase 3\)\|placeholder stub, pure \(Phase 4\)\|other four packages" README.md` → exit **1** (no match). The summary now pins what exists (`packages/fitness`, fitness model, `packages/planner`, template engine, plan generator, `templates/`, `parseTemplate`, `generatePlan`, `rebaselinePlan`, `diffPlans`) and still says plainly that no UI flow, local database, activity import, rule engine or AI ships yet |
| AC-F07-5 | F11 `checkEnvAndSafety` + `checkPackageReferences` + `tests/f07/**` (56/56) + new F07 arms | PASS | Exactly one `.env` line, negated and the Phase 1 prerequisites sentence byte-identical; no `.env.example`/`.dev.vars`; no secret-shaped value; URLs localhost-only; owner-only deploy boundary (`**Agents never run them**; the owner runs them manually.`) and the Phase 9 e2e notice intact; every `@coach/*`, every `--filter` target and every backticked repo path resolves (new arm); no `<script`/`<iframe`/`javascript:`/`onerror=` |
| AC-F07-6 | `node --test tests/f07/*.test.mjs`; `tests/f07` byte-identity; bite proofs | PASS | `# tests 56 / # suites 7 / # pass 56 / # fail 0`, zero `not ok` with `tests/f07/**` untouched. Bite: the Phase 1 fixture still fails all three adapted validators (summary, layout, what-exists); the 12 negative controls still reject (9 byte-identical, 3 re-pointed); 9 additional QA mutants + the third-placeholder boundary all fail the intended arms (§"Bite proofs") |
| AC-F07-7 | F11 suite ×3, whole Phase 02 node guard run | PASS | Before adaptation (red-first): `# tests 19 / # pass 12 / # fail 7` — exactly the 3 adapted validators, the aggregate line and negative controls 5/7/12. After: run 1/2/3 → `# tests 19 / # pass 19 / # fail 0`, **zero `not ok`** each. `node --test tests/phase-02/*/*.test.mjs` → `# tests 265 / # suites 69 / # pass 265 / # fail 0`, zero `not ok` (**measured 265**, the card predicted 264 — note N-01) |
| AC-F07-8 | `git status --short`, `pnpm lint`, `pnpm format:check`, `pnpm build` | PASS | Only `README.md` changed among non-QA files (plus QA's own two test files and the two report files); `pnpm lint` 0; `pnpm format:check` 0 (`All matched files use Prettier code style!`); `pnpm build` = pinned baseline (`dist/index.html 0.57 kB`, `dist/assets/index-By-q5NCC.css 7.22 kB`, `dist/assets/index-CT6Zp-1k.js 348.14 kB`, `precache 7 entries (347.71 KiB)`, `Done`) |

## Adaptation — the three authorized F11 validators (before → after)

Card authorization: `tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs` only;
"nothing deleted, skipped or lowered"; every other function and all 12 negative controls stay
byte-identical; positive pinning. Diff measured with `git diff`: `+325 −35`, one file.

**Machine-verified byte-identity** (function body comparison, HEAD vs working tree):
`checkUnchangedSections`, `checkScriptInventory`, `checkSectionOrder`, `checkPackageReferences`,
`checkEnvAndSafety` and the helpers `splitSections`, `sectionMatching`, `normalizeBlock`, `flat`,
`bullets`, `layoutLines`, `workspacePackageNames`, `documentedRootScripts` → **all
BYTE-IDENTICAL**. Test bodies: 19 `it`s before and after, **no test added or removed**; only
NC-5, NC-7 and NC-12 changed (anchor re-points), the other 9 negative controls and all 7
acceptance tests are byte-identical.

### `checkSummary` (AC-F11-2 → AC-F07-4)

| # | Before | After (positive pin) |
|---|---|---|
| 1 | required `['four placeholders', /(?:four\|4)\b[^.]*placeholder/i]` | **derived**: `packageInventory()` counts `packages/*/src/index.ts` still containing `PACKAGE_NAME` (guard: ≥ 6 manifests, not every package a placeholder) and `statesCount(intro, derivedCount, 'placeholder')` requires that count before "placeholder" in one sentence (digits or English word 0-10) → measured `2`. A third placeholder in the tree flips the guard red (proved) |
| 2 | required `['no training logic ships yet', /no training logic/i]` | **inverted** per AC-F07-4: `/no training logic/i` in the summary is now a *problem* ("training logic partly exists") |
| 3 | `/(fitness model\|plan generator\|local database\|rule engine\|dashboard UI\|onboarding UI)/i` → one blanket "claims a training-logic or UI feature" problem | **sentence-level negation-aware** over `local database`, `activity import`, `rule engine`, `dashboard UI`, `onboarding UI`, `\bAI\b` (`NEGATION` = `no\|not\|never\|without\|none\|nothing`); `fitness model`/`plan generator` removed as forbidden (they exist now). Strictly wider coverage (adds activity import and AI, and 6 per-term messages), still bites on a positive claim |
| 4 | — | **new** `/(?:no\|not\|never\|without)\b[^.]*\b(?:UI\|local database\|activity import\|rule engine\|AI)\b/i` → the summary must say plainly what does not exist yet (REQ-F07-4) |
| 5 | — | **new** 10 positive terms: `` `packages/fitness` ``, `fitness model`, `` `packages/planner` ``, `plan generator`, `template engine`, `` `templates/` ``, `parseTemplate`, `generatePlan`, `rebaselinePlan`, `diffPlans` |
| 6 | — | **new** every derived placeholder package name must appear in the summary |
| — | unchanged | the other 17 required terms, `/six\b[^.]*placeholder/i` |

### `checkLayout` (AC-F11-1 → AC-F07-2)

| # | Before | After (positive pin) |
|---|---|---|
| 1 | fixture-malformed early return for `shared/`, `storage/` | same early return for all six package lines (`shared`, `storage`, `fitness`, `planner`, `coach-engine`, `agent`) + "must keep exactly one `<dir>/` line" per package |
| 2 | `stripChanged` = copy minus `^\s{2}(?:shared\|storage)\/` | `stripAdapted` = copy minus the four real package lines (`shared\|storage\|fitness\|planner`) **and** the two `templates/` lines → every other line (apps, `packages/`, `coach-engine/`, `agent/`, `db/`, `scripts/`, `docs/`, `tests/`) `deepEqual` the fixture |
| 3 | `if (current.length !== base.length) → 'layout block added or removed lines'` | `if (current.length !== base.length + templateLines.length)` → the only permitted additions are the `templates/` lines; **plus** `templateLines.length === 2` (directory line + one file line) |
| 4 | — | **new** fitness line: `@coach/fitness`, `fitness model`, `VDOT`, `paces`, `readiness`, and not `/placeholder/i` / not `/Phase 3/i` |
| 5 | — | **new** planner line: `@coach/planner`, `template`, `plan generator`, `diff`, `re-baseline`, `built-in templates`, and not `/placeholder/i` / not `/Phase 4/i` |
| 6 | — | **new** `coach-engine/` and `agent/` must be **byte-identical** to the fixture line and still match `/placeholder/i` |
| 7 | — | **new** `templates/` entry: line 1 is exactly `templates/`, the next line names `marathon-2day-v1.json` **and** `marathon-2day-v1.csv` and says "built-in" |
| — | unchanged | shared line 8-term loop, storage line 3-term loop, "Root tooling files" paragraph compare |

### `checkWhatExists` (AC-F11-3 → AC-F07-1(c)/AC-F07-4)

| # | Before | After (positive pin) |
|---|---|---|
| 1 | workspace bullet: only `!/six\s+placeholder/i` | **derived** real count (4) + every real package name + **derived** placeholder count (2) + every placeholder name, all from the tree; the `six placeholder` arm kept |
| 2 | — | **new** `packages/fitness` bullet with `fitness model`, `VDOT`, `paces`, `readiness`; **new** `packages/planner` bullet with `parseTemplate`, `generatePlan`, `rebaselinePlan`, `diffPlans`, `templates/marathon-2day-v1.(json\|csv)` |
| 3 | training bullet found by `/^Training logic:/i` | `/^Training (?:logic\|features):/i` (the bullet legitimately became "Training features:") |
| 4 | `fitness model`, `plan generator` **required missing** in the training bullet; `onboarding and dashboard UI`; hard-coded `Phases 3–11`; forbid `Phases 2–11` | `fitness model`, `plan generator`, `template engine` **forbidden** there (they exist now — new dead-claim arms); still-missing list required: local database, activity import, check-ins, rule engine, **onboarding**, **dashboard**, **future-paces**, demo-data generator; the later range is **derived** (`Phases N–11` with `N ≥ 5`), replacing the literal 3–11 and generalizing the 2–11 arm to any start < 5 |
| 5 | — | **new** `missingBullets.length > 0` → an empty "Does not exist yet" block is a false completeness claim (failure mode from the card's Required Test Coverage) |
| — | unchanged | heading/`**Exists now:**`/`**Does not exist yet` presence, shared bullet 5 terms, storage bullet 2 terms, every Phase 1 "Exists now" bullet verbatim, every later-phase "Does not exist yet" bullet verbatim |

### Negative controls re-pointed (anchors only — the literals the refresh legitimately removes)

| Control | Before anchor → mutation | After anchor → mutation |
|---|---|---|
| NC-5 "claimed-but-missing feature in the summary" | `no training logic ships yet.` → `the plan generator, fitness model and dashboard UI ship now.` | `and no UI flow, local database, activity` → `and the local database, the rule engine, activity` (drops the negation, so the negation-aware arms fire: 6 messages) |
| NC-5 (second arm) | `other four packages are still placeholders` → `all six packages are placeholder stubs` | `Two packages\n(`coach-engine` and `agent`) are still placeholders` → `all six packages are placeholder stubs` |
| NC-7 "does-not-exist list that still claims schemas/units/storage contracts" | old `- Training logic: … (Phases 3–11).` bullet | the new `- Training features: … (Phases 5–11).` bullet → mutated to `schemas, units, storage contracts, fitness model, plan generator … (Phases 2–11)`; now bites on 4 arms (schemas/units/storage, dead fitness model, dead plan generator, range < 5) |
| NC-12 "all mutated READMEs rejected" | mutation 3 anchored on `no training logic ships yet.` | same re-pinned anchor as NC-5 (still `assert.notEqual(mutated, README)` guarded) |
| NC-1,2,3,4,6,8,9,10,11 | — | **byte-identical** |

No assertion was deleted, skipped, focused, early-returned or lowered; every changed assertion
re-pins the **new** positive fact.

## Bite proofs (adapted validators — scratch harness, not committed)

`adapted-f11.mjs` = the adapted file copied to the session scratchpad with `REPO_ROOT` /
`BASELINE_PATH` absolute and the three validators exported; `harness.mjs` + `boundary.mjs` drive
it. Controls: `CONTROL summary/layout/what-exists => GREEN`, derived inventory
`{"placeholders":["agent","coach-engine"],"real":["fitness","planner","shared","storage"]}`.

| Mutant | Arm that fired (message excerpt) |
|---|---|
| templates file line removed from the layout | `layout block must carry exactly two templates/ lines …, got 1` / `templates/ entry does not name both …` |
| `agent/` placeholder wording changed | `placeholder layout line agent/ changed from the Phase 1 baseline` |
| `fitness/` reverted to `placeholder stub, pure (Phase 3)` | `fitness layout line missing fitness model \| VDOT \| paces \| readiness \| … is still described as a placeholder` |
| an unrelated layout line (`migrations/`) changed | `layout lines other than the four real packages and the templates/ entry differ …` |
| summary claims "Three packages … placeholders" | `summary does not state the derived placeholder count (2)` |
| summary claims `the onboarding UI …` exist | 6 messages: `summary claims a local database/an activity import/a rule engine/an onboarding UI/an AI coach … which does not exist yet` + `summary does not say plainly that no UI … ships yet` |
| summary drops `` `templates/` `` | `summary missing templates/ directory` |
| **empty does-not-exist block** | `"Does not exist yet" block is empty (false completeness claim)` (+ missing-bullet messages) |
| does-not-exist still claims the fitness model is missing | `training bullet still claims the fitness model is missing` / `… work from Phases 3–11 is still missing` |
| workspace bullet back to "six still placeholder" | `workspace bullet does not state the derived real-package count (4)` / `… placeholder count (2)` |
| **third placeholder package in a synthetic tree** (`boundary.mjs`, fake repo with a `ghost` package) | derivation → `{"placeholders":["agent","coach-engine","ghost"],…}` and the unchanged README is rejected: `summary does not state the derived placeholder count (3)` + `summary does not name placeholder package ghost` + `workspace bullet …` |
| Phase 1 fixture (all three) | 25 / 22 / 17 problems — every adapted arm bites on the pre-F11 README |

### New F07 QA suite — 15/15 green, and it bites

`pnpm vitest run --config tests/phase-04/vitest.config.ts f07` → `Test Files 1 passed / Tests 15
passed`. Red-first evidence (temporary scratch copy reading a mutant README via an env var; the
copy was deleted in the same command — `git status` clean of it):

| README mutant | Failing F07 arms (count) |
|---|---|
| template `.csv` renamed to a non-existent file | 2 — "every backticked README path exists", "the built-in template files … exist and parse" |
| summary claims three placeholders incl. `ghost` | 2 — both derived-inventory arms |
| a 12th `pnpm test:qa` row documenting `pnpm vitest run --config …` | 2 — "documents exactly those 11 scripts", "QA runners stay undocumented (DR-21)" |
| external URL + `<script>` | 2 — "no script/HTML payload", "localhost-only URLs and the single negated .env sentence" |
| on-device training data claim replaced with an upload claim | 1 — "privacy invariants are unchanged" |

## Extra Checks

- security/XSS: no `.env` instruction or assignment (exactly one negated Phase 1 line), no
  secret-shaped value, no external URL, no HTML/script construct, no real deploy command
  (`wrangler … deploy` only as `--dry-run`), no `.env*`/`.dev.vars` file at the root.
- offline / 375 px: the "Checks" section (incl. the manual owner 375 px and offline checks) is
  byte-identical to the fixture — `checkUnchangedSections` green; no UI asset changed.
- privacy invariants: "**M1 stores training data only on the device**" and "no paid or
  third-party hosted service is used" byte-identical; every sentence mentioning sent/uploaded/
  synced training data carries a negation; the Worker still "serves only `GET /api/health`".
- honesty / over-claim: every capability the README attributes to a package is a real export
  (`vdotFromResult`, `equivalentTime`, `trainingPaces`, `feasibility`, `volumeReadiness`,
  `selectBaselineVdot`, `parseTemplate`, `generatePlan`, `diffPlans`, `rebaselinePlan`,
  `StorageAdapter`, `mergeRecords`); the planner barrel's value-export set is the exact 9-name
  F06 surface; no UI/storage/import/rule-engine/AI claim appears as shipped.
- property tests: not applicable (no engine code in this feature).
- regression (this feature pass; the phase-end regression is a later step):
  `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 with **8**
  `typecheck: Done`, `pnpm test` **64 files / 1951 tests ×4 `NODE_ENV`** (unset, development,
  test, production), `pnpm format:check` 0, `pnpm build` = pinned baseline, `pnpm test:e2e` 0
  with the Phase 1 notice; `tests/f01` 78/78, `f02` 38/38, `f03` 76/76, `f04` 121/121, `f05`
  89/89, `f06` 56/56, `f07` 56/56 (sequential, `--test-concurrency=1`, **514/514**, zero
  `not ok`); phase-02 node guards 265/265 zero `not ok` + isolated Vitest 47 files / 2371 tests;
  phase-03 isolated Vitest 44 files / 742 tests + node 71 suites / 207 tests zero `not ok`;
  isolated phase-04 runner **48 files / 1100 tests** (includes the new F07 suite).

## Notes (no defect)

- **N-01 — AC-F07-7's predicted count.** The card predicts "`tests/phase-02` guard run is
  **264/264** (measured)"; the repository measures **265/265** (69 suites, 0 fail, 0 `not ok`) —
  the same total the dev report measured before adaptation (265 = 258 pass + 7 fail). The AC's
  substance ("zero `not ok`") is met; only the predicted denominator in the card text is one low.
  Recorded for the gate, not a delivery defect (DR-51 C: numbers recorded as measured).
- **N-02 — `D-04-F06-1` / `B-04-19` reproduced (pre-existing, QA-owned, not F07).** The F01 arm
  `f01-package-and-purity.test.ts > AC-F01-1 / DR-49 B … typechecks a virtual planner module
  importing both workspace packages (strict)` timed out at `Test timed out in 5000ms` in **3 of
  6** isolated phase-04 runner passes (`1099/1100`, 48 files; the other 3 passes `1100/1100`) and
  is green isolated 17/17 ×3. Byte-unchanged by this pass, no AC depends on it, policy per
  DR-62 (`B-04-19`): real assertion and bite control kept, no `skip`/retry; the QA-only
  load-headroom fix is authorized **at the phase regression**, and is not consumed here.
- **N-03 — dev "Known Gaps" reproduced exactly.** Pre-adaptation the F11 suite was
  `12 pass / 7 fail`: AC-F11-1, AC-F11-2, AC-F11-3, the aggregate line, NC-5, NC-7, NC-12 — the
  same seven the dev report names.
- **N-04 — count wording.** The README states the derived count as the word "Two" (and "four" in
  the workspace bullet); the adapted guards accept digits or English words 0-10 so either spelling
  stays pinned to the tree-derived number, and a stale literal still fails.
- **N-05 — `templates/` is two layout lines, not one.** The card asks for "a `templates/` line";
  the delivery adds a directory line plus one file line naming both files. Inside the authorized
  scope (the dev report discloses it) and pinned positively as exactly two lines that name the
  directory and both `marathon-2day-v1` files.

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | — | None. 0 blocker / 0 major / 0 minor. |

## Verdict

**PASS WITH NOTES** — all eight acceptance criteria (AC-F07-1 … AC-F07-8) pass with measured
evidence; the three authorized F11 validators are adapted with positive pinning and every other
F11/`tests/f07` guard is byte-identical; `tests/f07` is 56/56 byte-untouched, the adapted F11
suite is 19/19 ×3 with zero `not ok`, the whole Phase 02 guard run is 265/265 with zero `not ok`,
and the root gates (`install`, `lint`, `typecheck` 8 `Done`, `test` ×4, `format:check`, `build`,
`test:e2e`) are green. Notes N-01 … N-05 are recorded; N-02 is the pre-existing `B-04-19`
stabilization item for the phase regression, not an F07 defect.
