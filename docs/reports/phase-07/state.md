# Phase 07 State

- Phase: 07
- Title: reviews (7B run review UI, 7C strength logging and review UI)
- Status: **awaiting_owner** (phase complete, stopped for owner review, `DR-94`)
- Branch / HEAD: `phase-07-reviews` / **`aa7a82e`** (`phase-07: cross-phase guard re-pins [gate]`);
  features `c8beae6` F01, `c88d96f` F02, `2ed6803` F03, `d3cc381` F04
- Current feature: **none — all four features ACCEPT at rework loop 0** (F01, F02, F03, F04)
  (`features/F0{1,2,3,4}-*-gate.md`)
- Feature order: F01, F02, F03, F04 — **complete**
- Rework loop: 0 (phase budget: one rework, unspent)
- Regression: **PASS WITH NOTES** — 0 product defects, 1 minor QA-owned guard-debt defect (`D-07-R-01`)
  closed in the pass, one fresh clone outside the repository (`phase-regression-report.md`)
- Blocked: no; escalations open: none
- Next: **STOP — owner review of Phase 07** (owner gate **REQUIRED**; **`OA-10`** in
  `docs/reports/owner-actions.md` §"Phase 07 owner review"). Only the owner writes
  `docs/reports/phase-07/OWNER_APPROVED.md` (`Authorized next phase: 08`); no merge, no tag. Report
  `phase-report.md`, gate `phase-gate.md`, decisions **DR-83 … DR-94**.

## Phase end record (2026-12-23 — `awaiting_owner`, `DR-94`)

**4/4 features ACCEPT at rework loop 0** (F01 `c8beae6`, F02 `c88d96f`, F03 `2ed6803`, F04 `d3cc381`).
QA full Phase 01–07 regression **PASS WITH NOTES**: **0 blocker / 0 major / 1 minor QA-owned guard-debt
defect `D-07-R-01` (closed in the pass) / 0 production defects**; **one** guard re-pin pass (5 `tests/**`
files, `+30 / −6`, exact/additive/stricter — `tests/f03/source-guards.test.mjs` zod allowlist 3 → 4 paths
(`B-07-14`), `tests/f06/node-env-invariance.test.mjs` `EXPECTED_CASES` 10 → 15, `tests/phase-05/f01|f02|f03`
source scans add the three review paths); pristine `d3cc381` was red in 5 files / 8 subtests (all stale QA
pins, 4 of the 5 files unrecorded → `D-07-R-01`), **after: 1258 `node --test` assertions, zero `not ok`**.
Root, in all four `NODE_ENV` values and in the fresh clone: **112 files / 2607 tests**, typecheck **8**
`Done`, lint/format/install/e2e 0, build 0 (worker 362.21 kB, CSS 9.14 kB, main 624.70 kB │ gzip 194.20,
precache 8 / **973.39 KiB** → `B-07-09`); guards f01–f07 **515** (78/38/76/122/89/56/56) and
phase-02…07 **743** (269/207/148/57/62); isolated runners **2372 / 742 / 1100 / 553 / 142 / 184**. All
**16** Phase 7 acceptance rows PASS (7B + 7C verified; **no 7D/7E**, no AI, no network, no new
dependency, no route/nav change; 375 px / 44 px / keyboard / no colour-only). **`aa7a82e`** commits the
re-pin diff and the regression report, so the branch HEAD is the state the regression measured green
(**`B-07-15` CLOSED**). Also **CLOSED**: `B-07-04` / `B-07-08` / `B-07-12` / `B-07-13` (clone halves),
`B-07-14`, `B-07-09`; `B-07-10` / `B-07-11` re-verified CLOSED. **Open, non-blocking, unchanged:**
`B-07-01`, `B-07-02` (Phase 9), `B-07-03` (Phase 11), `B-07-05`, `B-07-06` (Phase 9/10), `B-07-07`
(Phase 9). Time: measured wall span `2026-12-22 17:42:45` → `2026-12-23 12:06:32` (+07:00) =
**18 h 23 min 47 s** incl. an unattended overnight gap; logged span **17 h 37 min 14 s**; phase-end tail
uninstrumented; **0 of 13 pre-closeout rows carry active minutes** → the 4 h active target is **not certifiable**, no
smaller figure claimed (`phase-report.md` §Time). **No `OWNER_APPROVED.md`, nothing merged, no tag; PM
made no code, test, config or git write.**

## F04 gate record (2026-12-23 — ACCEPT, rework loop 0)

QA verdict **PASS WITH NOTES**, **0 production defects**, **0 blocker / 0 major / 0 minor**,
**AC-F04-1 … AC-F04-9 all PASS**; F04 Vitest **38/38 ×2** (7 files, cap 50/50), F04 `node --test` guards
**18/18 ×2**, phase-07 runner **31 files / 184 tests** (F01+F02 97, F03 49, F04 38), F03 guards **16/16
×2**, `tests/f03/routes` **22/22 ×2**, DR-89 A guard **21/21 ×2 unedited** (`followUp.ts` imports
`nextDayFollowUpSchema` from `@coach/shared`), phase-07 guard total **62/62**. Root: `pnpm install
--frozen-lockfile` 0, `pnpm lint` **0**, `typecheck` **8** `Done`, `pnpm test` **112 files / 2607 tests**
×2 `NODE_ENV`, `pnpm format:check` **0**, `pnpm build` 0 (precache 8 / **973.39 KiB** → `B-07-09`). QA
fixed one harness defect of its own (`f04-dom.tsx` missing `expect` import, 3 `f04-save` tests) without
weakening an assertion, and executed only the two pre-authorized pins (F03 module list 4 → 9 additive,
`deepEqual` kept; the `/reviews` arm only of `tests/f03/routes.test.mjs:165-176`). **Nothing weakened; no
threshold, schema or AC moved; no rework loop consumed.** Bound items **CLOSED**: `B-07-10`
(`D-07-F03-1` — `reviewsPage.strengthPending` + its `<p>` removed, AC-F04-9 added) and `B-07-11`
(`pages.test.tsx:215` → positive `href` assertion for both routes). Rulings: **`B-07-07`** (`HomePage.tsx:78`
services in the render body) **ACCEPT AS-IS → backlog, owner Phase 9** (third skip; the fault is the PM
card — a bound item must name its file in Allowed Files; no AC fails, no user-visible defect, phase-end
pass is pins + regression + clone only) — `DR-93` A; the pre-existing **`tests/f03/source-guards.test.mjs:370`**
zod-allowlist failure on F01's `apps/web/src/reviews/draft.ts` → **the single phase-end re-pin pass**
(`B-07-14`, exact additive path, `deepStrictEqual` kept, green before the phase gate; PM-owned omission) —
`DR-93` B. Dev recorded defaults 1-7 accepted as recorded. **F04 commit AUTHORIZED → `B-07-13`**
(`phase-07: strength review, follow-up, history and chart [F04]`, explicit paths only, never
`git add -A`). **All four features ACCEPT; DR-88 phase-end items still owed and not claimed:** one guard
re-pin pass (incl. `B-07-14`, `B-07-09`), one full Phase 01–07 regression, one fresh clone (F01–F04 clone
re-checks ride on it).

## F03 gate record (2026-12-23 — ACCEPT, rework loop 0)

QA verdict **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor `D-07-F03-1`**, **AC-F03-1 … AC-F03-11
all PASS**; F03 Vitest **49/49 ×2** (11 files, cap 50/50), F03 `node --test` guards **16/16 ×2** (1 file,
cap 15); affected F01 **49/49**, F01+F02 **97/97**, `vitest --project apps/web src/reviews src/routes`
**21 files / 278 tests**, DR-89 A guard **21/21 unedited** (`sessionForm.ts` adds no second zod importer),
F02 guards **12/12 ×2** after QA's one DR-88 pre-authorized additive pin (`f02-source-pins.test.mjs` +
`'strength'`, `assert.deepEqual` kept), `tests/f03/routes` 22/22, phase-06 F03/F04 guards 27/27,
`tests/f06/component` 21/21. Root: `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `typecheck` **8**
`Done`, `pnpm test` **107 files / 2580 tests** ×2 `NODE_ENV`, `format:check` 0, `build` 0 (precache 8 /
**956.11 KiB**, folded into `B-07-09`). QA edited only its own tests (one pre-authorized pin) and this
report; dev's one reported stale pin (Known Gap 1) is closed by it. **`D-07-F03-1` (minor) — stale
`/reviews` intro copy** (`REVIEW_UI_EN.reviewsPage.strengthPending`, "Strength reviews arrive in a later
phase.", `translation.ts:188`, rendered at `ReviewsPage.tsx:52`, pinned at `pages.test.tsx:214` + its
shared `/later phase/` arm, indirectly keeping `tests/f03/routes.test.mjs:165-176` green): **ruled FIX
AT F04, BOUND — not backlog-only, not phase-end-only** (`B-07-10`, DR-92 A) — F04 removes the `<p>` and
the key (the single named DR-89 C exception; any replacement is a new accurate additive key), re-pins
`pages.test.tsx` and tightens its `:215` arm (`B-07-11`), F04 QA re-pins only the `/reviews` arm of
`tests/f03/routes.test.mjs` and adds AC-F04-9; no F03 REQ/AC moves and F03's suite stays green unedited.
QA notes N-2 (weak pin) → `B-07-11`, N-3 (save split; F04 owns the new-record write) / N-4 / N-5
accepted, dev Known Gap 4 and all dev recorded defaults (Appendix D lower bounds, template C 3×10,
prefill order, `weightKg: 0` = empty, out-of-range passed to the shared schema, `addSet` at 20,
effort omitted with no `done` set, skip chrome labels, restore order) accepted as recorded. **F03 commit
AUTHORIZED → `B-07-12`** (`phase-07: strength session logging [F03]`, explicit paths only, never
`git add -A`). DR-88 phase-end items still owed and not claimed: one guard re-pin pass, one full Phase
01–07 regression, one fresh clone (F01/F02/F03 clone re-checks ride on it).

## F02 gate record (2026-12-23 — ACCEPT, rework loop 0)

QA verdict **PASS**, **0 blocker / 0 major / 0 minor**, **AC-F02-1 … AC-F02-12 all PASS**; 48 F02 Vitest
acceptance tests (cap 50, ×2) and 1 `node --test` guard file / 12 guard tests (×2); affected F01 suite
49/49, combined guards 28/28, DR-89 A guard 21/21 unedited (F02 added no zod importer). Root evidence:
`pnpm lint` 0, `typecheck` **8** `Done`, `pnpm test` **103 files / 2532 tests** ×2 `NODE_ENV`,
`format:check` 0, `build` 0 (precache 8 / 937.39 KiB). The 2 failures the developer handed over were
QA-owned (AC-F02-5 compared stored `ChallengeId` ids to labels; `createFakeReviewStore.saveDraft`
appended instead of upserting) and were fixed by QA — no assertion weakened, no production change; QA
notes N-1/N-2/N-3 accepted as-is. Recorded defaults accepted: felt-strength accessible name is the shared
`REVIEW_TRANSLATION_EN` label only; the closed-window route guard (an existing live review stays
editable). **`B-07-07` not closed — re-bound to F04**: `HomePage.tsx:78` still calls
`getBrowserReviewServices()` in the render body (F02 skipped the `HomePage` touch under DR-90 C; the
`ReviewsPage` composition root resolves services in an effect); no AC fails, F04 already opens
`HomePage.tsx` for the follow-up card and owns the move into the provider/effect. **F02 commit
AUTHORIZED → `B-07-08`** (`phase-07: run review flow on /reviews [F02]`, explicit paths only, never
`git add -A`). DR-88 phase-end items still owed and not claimed: one guard re-pin pass, one full
Phase 01–07 regression, one fresh clone.

## F01 gate record (2026-12-22 — ACCEPT, rework loop 0)

QA verdict **PASS**, **0 blocker / 0 major / 0 minor**, **AC-F01-1 … AC-F01-8 all PASS**; 7 notes, all
non-blocking, ruled in the gate: **N-1** DR-87 label vs 2-dp `lateByHours` (< 18 ms window) **ACCEPT AS-IS**
→ `B-07-05`; **N-2** DST-at-local-midnight two-pass `Intl` **ACCEPT AS-IS** (card-mandated algorithm, no test
zone affected; owner Phase 9/10 with the real session times of `B-07-01`) → `B-07-06`; **N-3** HomePage
render-body composition root **ACCEPT with a bound follow-up** (lazy singleton, honest unavailable line, no AC
affected; **F02 owns moving it into the provider/effect**) → `B-07-07`; N-4/N-5/N-6/N-7 accepted as-is.
DR-89 executed as authorized (zod importer set 3 → 4 exact paths, `deepStrictEqual` kept; QA-owned lint red
fixed with the control-character coverage preserved; `format:check` 0; `tests/f01`/`f05`/`f07` green
unedited). Root evidence: `pnpm lint` 0, `typecheck` **8** `Done`, `pnpm test` **96 files / 2453 tests** ×2
`NODE_ENV`, `format:check` 0, `build` 0 (precache 8 / 910.01 KiB); phase-07 runner **49/49** (cap 50), guards
**16/16** (2 files). Nothing weakened. **DR-88 phase-end items still owed and not claimed:** one guard re-pin
pass, one full Phase 01–07 regression, one fresh clone (F01's clone re-check rides on it).

## DR-89 record (2026-12-22, after the F01 dev report, before the F01 QA round)

The F01 developer reported three flags (`features/F01-review-data-seam-dev-report.md`, Known Gaps 1-3). PM
ruled them in **DR-89**; **no requirement, acceptance criterion, threshold or tolerance changed**, and **no
rework loop opened** (F01's rework loop stays **0**).

1. **`tests/f04/source-guards.test.mjs` zod-importer pin (Known Gap 1)** — a PM card omission (`D-01-F06-1`
   class): REQ-F01-3/DR-86 require the web-local `draft.ts` schema, so `apps/web/src/reviews/draft.ts` imports
   `zod`, which the Phase 04 exact importer set does not allow and DR-88 did not name. **QA-only, exact
   additive re-pin authorized**: the fourth path joins `zodAllowlist` and the `deepStrictEqual` exact-set
   comparison stays. The same additive form is pre-authorized for any further `apps/web/src/reviews/**` zod
   importer in F02-F04 (exact path from the card's Interface Contract, before → after reported).
2. **`pnpm lint` / `pnpm format:check` red (Known Gap 2)** — all failures are QA-owned
   `tests/phase-07/f01-review-data-seam/**` (one `no-control-regex` error at
   `f01-draft-schema.acceptance.test.ts:66`, 9 Prettier files); `apps/web/src` is clean. **QA fixes its own
   assets**: the control-character coverage keeps the same characters and inputs (spelling of the check may
   change), formatting only QA files, and `tests/f01/clean-clone`, `tests/f05/root-commands`,
   `tests/f07/root-commands` are **not** edited — their lint subtests go green by themselves. Both commands
   must be **0** in the F01 QA report and at the phase gate.
3. **`apps/web/src/reviews/translation.ts` (Known Gap 3)** — a PM card split defect (DR-87 puts all chrome in
   that one file; the plan gave it to F01 only). **F02, F03 and F04 may add keys additively** (no existing key
   renamed/removed/re-typed/re-valued; no enum label duplicated; no second chrome file; `formatReviewUi` for
   interpolated values; F01 keeps the file's shape and its single-chrome-file pins). Cards F02-F04 amended in
   Allowed Files + Amendment Log; the F01 card's QA-owned line and Amendment Log updated.

## QA instruction — F01 round (DR-89)

Read the F01 card and ACs first, then the dev report. In this round QA:

- authors `tests/phase-07/f01-review-data-seam/**` + `tests/fixtures/phase-07/**` as before (caps ≤ 50 Vitest
  acceptance tests, ≤ 15 `node --test` guard files; no mutation, no TZ matrix, no per-feature clone);
- applies **only** the DR-89 A re-pin in `tests/f04/source-guards.test.mjs` (additive exact path; keep
  `deepStrictEqual`, the existing three paths and the health-client assertion byte-identical; report the
  before → after diff);
- fixes **only** its own `tests/phase-07/f01-review-data-seam/**` lint/format reds per DR-89 B (no assertion
  deleted, narrowed or skipped; no root-config, `tests/f01`/`f05`/`f07` or `.prettierignore`/`eslint.config.js`
  edit);
- re-runs the suite it touched and reports: F01 acceptance suite counts, `node --test tests/f04/*.test.mjs`
  (whole file, expected **121/121** with zero `not ok` lines), `pnpm lint` **0**, `pnpm format:check` **0**,
  and the F01 feature suite + `pnpm vitest run --project apps/web src/reviews src/routes`;
- reports verdict `PASS` / `PASS WITH NOTES` / `FAIL` in
  `docs/reports/phase-07/features/F01-review-data-seam-test-report.md` with commands and output excerpts.
- Anything else red → **stop and report** (DR-10 rule 1 / DR-88); QA never weakens an assertion and never
  edits production code.

## Phase start record (2026-12-22)

- Branch `phase-07-reviews`, created by the orchestrator from `integration` after
  `docs/reports/phase-06/OWNER_APPROVED.md` (2026-12-22: "Approved. Continue to next phase. Keep the faster
  execution rules."; `Authorized next phase: 07`).
- Trigger: Review spec §7 replaces Roadmap Phase 7. **7A is already delivered** (DR-03: schemas/enums/
  `derivePainLevel`/`computeLateByHours` + the five Dexie tables), so this phase is **7B + 7C only**.
  **Out:** 7D (Phase 8, DR-02), 7E (Phase 9), demo reviews (Phase 11), AI, Strava.
- Artifacts: `plan.md`, this file, four cards
  `features/F01-review-data-seam.md`, `F02-run-review.md`, `F03-strength-logging.md`,
  `F04-strength-review-followup.md`; execution rules `execution-rules.md` (Phase 6 speed rules carried);
  time log `time-log.md`.
- Decisions written at phase start: **DR-83** (scope + 4-card split; no `packages/**` change), **DR-84**
  (no new route/nav; `/reviews` hosts both flows via `?review=`/`?strength=`; Home hosts the cards; strength
  on Reviews, not Plan), **DR-85** (Vitest + jsdom instead of Playwright; real e2e stays Phase 9 /
  `B-06-11`), **DR-86** (`ReviewServices`/`ReviewStore` seam, `drafts` record shape, autosave/save semantics),
  **DR-87** (pending window anchored on the session's local noon; `STRENGTH_TEMPLATES` in `apps/web`;
  translation split), **DR-88** (test layout, caps, **pre-authorized QA pins**, one re-pin pass).
- Dependencies: **none new** — no chart library, no `user-event`, no i18n library; the chart is inline SVG.
- Packages: **no change** to `packages/shared/**` or `packages/storage/**`; every enum, translation string,
  schema and threshold is consumed read-only.

## Feature status

| Feature | Title | Status |
|---|---|---|
| F01 | Review data seam, drafts, pending derivation, Home pending card | **ACCEPT** (rework loop 0) — committed `c8beae6` (`B-07-04`) |
| F02 | 7B run review flow on `/reviews` | **ACCEPT** (rework loop 0) — committed `c88d96f` (`B-07-08`, `DR-91`) |
| F03 | 7C strength session logging (templates, sets, skip, per-exercise answers) | **ACCEPT** (rework loop 0) — committed `2ed6803` (`B-07-12`, `DR-92`); `D-07-F03-1` fixed in F04 (`B-07-10`, CLOSED) |
| F04 | 7C after-session review, follow-up card, history + progress chart | **ACCEPT** (rework loop 0) — commit authorized (`B-07-13`, `DR-93`); `B-07-10`/`B-07-11` CLOSED; `B-07-07` → backlog, owner Phase 9 |

## Gate rules in force

- One feature at a time; QA authoring in parallel with the developer, QA runs its suite after the developer
  finishes (execution rules).
- Caps per feature: **≤ 50 Vitest acceptance tests**, **≤ 15 `node --test` guard files**; no mutation, no
  timezone matrix, no per-feature clone or full gauntlet.
- **One** guard re-pin pass after F04, **one** full regression, **one** fresh clone at the phase end.
- Accept only on QA `PASS`/`PASS WITH NOTES` with no blocker/major and commands + output excerpts; minors →
  `docs/reports/backlog.md`; max **one** rework inside this phase's budget (execution rules §1), then stop
  and escalate.
- PM writes only `docs/reports/**` (not `*-dev-report.md`/`*-test-report.md`), `docs/workflow/**`,
  `memory-bank/**`. No code, tests, config or git.
