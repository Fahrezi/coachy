# Phase 07 State

- Phase: 07
- Title: reviews (7B run review UI, 7C strength logging and review UI)
- Status: in_progress
- Current feature: **F02** — F01 **ACCEPT** at rework loop 0 (`features/F01-review-data-seam-gate.md`)
- Feature order: F01, F02, F03, F04
- Rework loop: 0 (phase budget: one rework, unspent)
- Blocked: no; escalations open: none
- Next: orchestrator commits F01 (authorized, `B-07-04`, explicit paths only, never `git add -A`); then
  developer builds **F02** (7B run review flow) while QA authors `tests/phase-07/f02-run-review/**` in
  parallel; PM gates F02 on the QA test report.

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
| F01 | Review data seam, drafts, pending derivation, Home pending card | **ACCEPT** (rework loop 0) — commit authorized (`B-07-04`) |
| F02 | 7B run review flow on `/reviews` | **current** — dev + QA authoring next |
| F03 | 7C strength session logging (templates, sets, skip, per-exercise answers) | pending |
| F04 | 7C after-session review, follow-up card, history + progress chart | pending |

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
