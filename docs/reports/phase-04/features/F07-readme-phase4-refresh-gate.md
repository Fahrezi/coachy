# F07 Gate

- Result: **ACCEPT**
- Rework loop: **0 / 3** (no rework round consumed; F04's loop 1 and F05/F06's loop 0 stay closed)
- Evidence checked: dev report, QA test report, the adapted `tests/phase-02/f11-…` file and the new
  `tests/phase-04/f07-…` suite read by PM, `README.md` read by PM, PM-run fact checks in the repo
- Open defects: **none** (0 blocker / 0 major / 0 minor). Backlog: **`B-04-21`** (F07 commit +
  fresh-clone re-check, AUTHORIZED); **`B-04-19`** (`D-04-F06-1`) stays open, deferred to the phase
  regression policy
- Next: orchestrator commits F07 (`phase-04: README Phase 4 refresh [F07]`, explicit paths only) →
  **Phase 04 phase regression** (QA full regression, isolated phase-04 runner) → PM writes
  `phase-report.md` + `phase-gate.md` and sets `state.md` to `awaiting_owner`

## 1. Verdict and rule applied

QA verdict **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **AC-F07-1 … AC-F07-8 all PASS**.
The workflow ACCEPT rule applies verbatim (`docs/workflow/WORKFLOW.md` §2d: `PASS` or `PASS WITH
NOTES` with no blocker/major → ACCEPT). Nothing was waived, nothing was backlogged in place of a fix,
and no acceptance criterion, guard, count, path pin or security/privacy assertion was lowered.

F07 is documentation-only (`README.md`, three permitted regions) and discharges **`B-03-01`** — the
last Phase 04 feature and the only one whose contract is a prose inventory rather than code.

## 2. Accepted delivery

- `README.md` — `git diff --numstat` `30 9` (one file), **7 hunks**, all inside the three permitted
  regions: (a) the opening summary (two real packages named, `templates/` named, derived placeholder
  count **2** stated, the stale "four placeholder packages" / "no training logic ships yet" claims
  gone, and the no-UI / no-storage / no-import / no-rule-engine / no-AI sentence kept);
  (b) the `## Workspace layout` block (`fitness/` + `planner/` describe the real packages, one
  `templates/` entry naming the directory and both `marathon-2day-v1` files, `coach-engine/` and
  `agent/` byte-identical to the Phase 1 fixture); (c) `## What exists after Phase 4 — and what does
  not exist yet` (workspace bullet now four real / two placeholder, two new bullets, training bullet
  reduced to what is still missing, `Phases 5–11`).
- No code, script, root config, manifest, lockfile or `templates/**` change; the developer edited no
  `tests/**` file.
- QA side (authorized, QA-only): the three Phase 02 F11 validators adapted with positive pinning in
  `tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs` (`+325 −35`) and the new
  independent suite `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts`
  (**390 lines / 15 tests**). `tests/f07/**` and the fixture `f11-phase1-baseline.md` untouched.

## 3. PM-read evidence (not report-only)

- `README.md` read in full: summary lines 10-16 state `packages/fitness` (VDOT, baseline selection and
  smoothing, equivalent times, training paces, feasibility, volume readiness) and `packages/planner`
  (`parseTemplate`, `generatePlan` with its four warnings, `diffPlans`, `rebaselinePlan`) plus the
  built-in `templates/` marathon template, "Two packages (`coach-engine` and `agent`) are still
  placeholders", and one plain "no UI flow, local database, activity import, rule engine or AI ships
  yet"; the layout block carries exactly the two `templates/` lines (`templates/` + the
  `marathon-2day-v1.*` file line) and both placeholder lines unchanged; the what-exists section keeps
  every Phase 1 bullet verbatim and lists `Phases 5–11` as still missing.
- `packages/planner/src` = exactly **17** `*.ts` files (`glob`); `index.ts` value exports = **9** names
  (`PLANNER_LIMITS`, `diffPlans`, `evaluateExpression`, `parseExpression`, `generatePlan`,
  `parsePaceToken`, `TemplateValidationError`, `parseTemplate`, `rebaselinePlan`) — the README claims
  match the delivered surface, nothing is overstated.
- The adapted F11 file is **scoping-only and stricter** (read, not taken on trust):
  `packageInventory()` derives placeholders from `packages/*/src/index.ts` containing `PACKAGE_NAME`
  with guards (`>= 6` manifests, not every package a placeholder);
  `statesCount()` accepts a digit or the English word but still pins the **derived** number;
  `checkLayout` keeps `deepEqual(stripAdapted(current), stripAdapted(base))` (only the four real
  package lines and the `templates/` lines may differ) and the exact length check became
  `base.length + templateLines.length` **plus** `templateLines.length === 2`; `checkWhatExists` keeps
  every Phase 1 "Exists now" / later-phase "Does not exist yet" bullet verbatim, forbids
  `fitness model` / `plan generator` / `template engine` in the missing bullet (they exist now),
  requires the eight still-missing items, derives the later range and rejects any start `< 5`, and
  rejects an **empty** does-not-exist block (no false completeness claim). The five other validators
  and the seven helpers are unchanged; 19 `it`s before and after (no test added or removed).

## 4. Measured (QA, independently reproduced)

F07 QA suite **15/15**; `tests/f07` **56/56** byte-untouched; adapted F11 suite **19/19 ×3** with
**zero `not ok`** (red-first: 12 pass / 7 fail before the adaptation, exactly the three adapted
validators + the aggregate line + NC-5/7/12); `tests/phase-02` **265/265** with zero `not ok`;
`pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm typecheck` 0 with **8** `typecheck: Done`;
`pnpm test` **64 files / 1951 tests** ×4 `NODE_ENV` (unset / `development` / `test` / `production`);
`pnpm format:check` 0; `pnpm build` = pinned baseline (`index.html` 0.57 kB, CSS 7.22 kB, JS
348.14 kB │ gzip 108.18 kB, precache 7 entries / 347.71 KiB); `pnpm test:e2e` 0 with the Phase 9
notice; `tests/f01` **78/78**, `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` **121/121**,
`tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` 56/56 → **514/514** sequential
(`--test-concurrency=1`); isolated Phase 02 Vitest **47 / 2371**; isolated Phase 03 **44 / 742** +
`node --test` **71 suites / 207 tests** zero `not ok`; isolated phase-04 runner **48 files / 1100
tests** — **3 of 6** isolated passes `1100/1100`, **3 of 6** `1099/1100` on `D-04-F06-1` only.

Bite evidence accepted: the Phase 1 fixture still fails all three adapted validators (25 / 22 / 17
problems); 9 QA mutants + the third-placeholder boundary + the empty-does-not-exist-block mutant each
fire the intended arm; the new F07 suite's 5 README mutants each fail 1-2 arms. No assertion deleted,
skipped, focused or early-returned; every changed assertion re-pins the **new** positive fact.

## 5. Rule notes N-01 … N-05

- **N-01 (card prediction, no defect).** AC-F07-7 predicts "`tests/phase-02` guard run is **264/264**
  (measured)"; the repository measures **265/265** (69 suites, 0 fail, **zero `not ok`**) — the same
  total the dev measured pre-adaptation (258 pass + 7 fail). The criterion's substance ("zero
  `not ok`") is met; only the PM-predicted denominator was one low. **Ruled:** the gate accepts
  **265/265 as measured**; the F07 card is corrected to 265 in its Amendment Log (numbers are recorded
  as measured, DR-51 C). No delivery defect, no rework.
- **N-02 (`D-04-F06-1` / `B-04-19` reproduced — pre-existing, QA-owned, NOT F07 code).** The F01 arm
  `f01-package-and-purity.test.ts › typechecks a virtual planner module … (strict)` timed out at the
  5 s default in **3 of 6** isolated phase-04 passes (`1099/1100`, 48 files; the other 3 passes
  `1100/1100`) and is green isolated 17/17 ×3. **Ruled: stays backlogged (`B-04-19`) and is deferred
  to the phase regression policy — unchanged from DR-62.** The real strict assertion and its bite
  control stay; no `skip`/`todo`/`only`, no retry-to-green, no deletion; the **Phase 04 phase
  regression runs the phase-04 runner isolated**, reports the red **in both forms** (aggregate + the
  isolated per-file re-run) and may apply a **QA-only load-headroom fix to that one arm** there
  (timeout raise and/or serialization, assertion kept, bite control intact, before → after reported);
  anything beyond → QA stops and reports. The arm is **byte-unchanged** by F07.
- **N-03 (dev Known Gaps reproduced exactly).** Pre-adaptation the F11 suite was 12 pass / 7 fail —
  AC-F11-1, AC-F11-2, AC-F11-3, the aggregate line and NC-5/NC-7/NC-12, i.e. exactly the seven the
  developer disclosed. The developer's stop-and-report on the QA-owned reds (instead of editing
  `tests/**`) was correct. Accepted.
- **N-04 (count wording).** The README states the derived count as words ("Two … placeholders",
  "four with real code"), and the adapted guard accepts digits or English words 0-10 while pinning the
  **tree-derived** number, so a stale literal still fails and a third placeholder package in the tree
  flips the guard red (proved). Accepted — no requirement was softened.
- **N-05 (`templates/` is two layout lines, not one).** The card says "a `templates/` line"; the
  delivery adds a directory line plus one line naming both built-in files. **Ruled: inside the
  authorized scope** (the card's own wording is "names the built-in template directory", and the
  backlog `B-03-01` terms already allow "plus a `templates/` line"), and it is **positively pinned**
  as exactly two lines that name the directory and both `marathon-2day-v1` files. Card clarified in
  the Amendment Log (no AC change, nothing lowered). The developer disclosed it, which is why it is a
  note and not a defect.

## 6. F11 adaptation — PM confirmation in writing

The adaptation is **authorized, QA-only, scoping-only and stricter**: one file
(`tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs`), three validators
(`checkSummary`, `checkLayout`, `checkWhatExists`), positive pinning only. **Confirmed by PM file
review (§3):** the derived placeholder/real inventory, the four allowed-to-differ real package lines
plus the two pinned `templates/` lines, the exact remaining-line `deepEqual`, the derived later-phase
range, the still-missing item list, the non-empty does-not-exist block, and the verbatim preservation
of every Phase 1 bullet and of all five other validators + seven helpers. The 12 negative controls are
kept (9 byte-identical; NC-5/NC-7/NC-12 re-pointed only because their anchor literals are the stale
claims the refresh legitimately removes — each re-pins the new positive fact). The fixture
`f11-phase1-baseline.md` and `tests/f07/**` are byte-identical; the guard is proven to bite on the
pre-F11 README and on 10 mutants. **No assertion deleted, skipped or lowered; DR-55 (1)-(5) satisfied
(the exact-set condition applies to the derived inventory and the exact line sets).**

## 7. Commit and the one-clone group (`B-04-21`, AUTHORIZED)

F07 is **uncommitted** at gate time (QA Environment "clean clone: no", HEAD `bbdb127`; every F07
number is working-tree evidence). Orchestrator commits **`phase-04: README Phase 4 refresh [F07]`**
with **explicit paths only, never `git add -A`** (`apps/web/.vite/`, `.openidea/` and the pre-existing
`.commandcode/taste/taste.md` modification stay out):

- `README.md`
- `tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs` (the authorized adaptation)
- `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts` (new QA suite)
- the F07 reports (card, dev report, test report, this gate) and the PM doc updates

**Unchanged and out:** every `packages/**` module and manifest, `templates/**`, `pnpm-lock.yaml`, all
root configs, `tests/f01…f07/**`, `tests/phase-04/f01…f06/**`, the fixture `f11-phase1-baseline.md`.

Then QA's fresh `git clone` re-check at that HEAD — **one clone closes `B-04-01`, `B-04-02` (clone
half), `B-04-03`, `B-04-04` (clone half), `B-04-07`, `B-04-10`, `B-04-17`, `B-04-18` and `B-04-21`**:
clone `git status --porcelain` empty before and after; `pnpm install --frozen-lockfile` 0; `pnpm lint`
0; `pnpm format:check` 0; `pnpm typecheck` **8** `Done`; `pnpm test` **64 files / 1951 tests** ×4
`NODE_ENV` (`packages/planner` **9 / 466**); `pnpm build` = pinned baseline; `pnpm test:e2e` 0 (Phase 9
notice); `tests/f01` **78/78** (exact flat **17**-file planner `src`, surface **9** names),
`tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` **121/121**, `tests/f05` **89/89**, `tests/f06`
56/56, `tests/f07` **56/56** (**514/514** sequential, zero `not ok`); `tests/phase-02` `node --test`
**265/265 with zero `not ok`** (incl. the adapted F11 suite **19/19**) + isolated Vitest **47 / 2371**;
isolated Phase 03 **44 / 742** + `node --test` **71 suites / 207 tests** zero `not ok`; isolated
phase-04 runner **48 files / 1100 tests** ×3 with `D-04-F06-1` reported in both forms if it recurs.
A full-repo search of the clone must show the Phase 4 README (no "four placeholder packages", no
"No training logic ships yet", no `Phases 3–11` training bullet) and the adapted F11 file present.

## 8. Backlog and phase state after this gate

- **`B-03-01` — CLOSED** (the README refresh landed; both suites green with zero `not ok`).
- **`B-04-21`** opened (commit + clone, AUTHORIZED, must close before the Phase 04 gate).
- **`B-04-19`** (`D-04-F06-1`) unchanged, non-blocking, phase-regression policy (N-02 above);
  **`B-04-08`** (`D-04-F03-2`) unchanged under the same policy; **`B-04-05`**, **`B-04-06`**,
  **`B-04-09`**, **`B-04-11`**, **`B-04-12`**, **`B-04-13`**, **`B-04-14`**, **`B-04-15`**,
  **`B-04-16`**, **`B-04-20`** unchanged, non-blocking.
- **All seven Phase 04 features are ACCEPT** (F01, F02, F05, F06, F07 at rework loop 0; F03 and F04 at
  rework loop 1, both closed). **Phase 04 is not complete yet:** the F07 commit, the QA full phase
  regression (Phase 01-04, isolated phase-04 runner) and the PM phase report/gate are outstanding.
- Nothing merged, no tag, **no `OWNER_APPROVED.md`** for Phase 04 (`m1-ready` is only eligible after
  Phase 11 owner approval). PM wrote no code, test, config, script or git command.
