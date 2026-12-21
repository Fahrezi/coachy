# F07 — `README.md` Phase 4 refresh (`B-03-01`)

## Goal

Bring `README.md` up to date with the two packages that became real since the last refresh
(`packages/fitness` in Phase 03, `packages/planner` + `templates/` in Phase 04), in the same three
permitted regions the Phase 02 F11 precedent used, and discharge **`B-03-01`**. Documentation only:
no behavior, no script, no config.

## Spec References

- `docs/reports/backlog.md` **`B-03-01`** (the README is stale about `packages/fitness`; the Phase 4
  card owns the fix and must name the three Phase 02 F11 assertions it adapts, authorize a QA-only
  scoping-only adaptation with positive pinning, and keep every other `tests/f07` README/root-script
  guard byte-identical).
- `docs/reports/decisions.md` **DR-35 A/B** (the Phase 02 F11 refresh shape and the D-01-F11-1
  clone-safe guard precedent), DR-13 C (the e2e notice stays), DR-21 (the QA runner stays
  undocumented), DR-49, DR-51.
- `tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs` (`checkSummary`,
  `checkLayout`, `checkWhatExists`, `checkUnchangedSections`, `checkScriptInventory`,
  `checkSectionOrder`, `checkPackageReferences`, `checkEnvAndSafety`), `tests/f07/**`
  (`readme-content`, `root-commands`, `readme-phase4` invariants).
- `COACH_APP_BUILD_PLAN_V2.md` §2 repo layout (the `templates/` directory), Phase 3 prompt
  (`templates/marathon-2day-v1.json`).

## Requirements

- REQ-F07-1: **Only three regions of `README.md` change** (the F11 precedent): (a) the opening
  summary paragraph — no "four placeholder packages" claim, no false claim about what exists;
  (b) the **layout block** — `packages/fitness/` and `packages/planner/` lines describe the real
  packages, and a `templates/` line names the built-in template directory; (c) the "what exists /
  what does not exist yet" section — add the fitness model and the planner/template bullets, and
  correct the does-not-exist list (training logic now partly exists: fitness model + plan generator;
  still missing: UI flows, storage, activity import, rule engine, AI). Every other section is
  **byte-identical**: Prerequisites (`.env` rule), Install, Run both dev servers, Run one app in
  dev, Checks, Manual browser checks, End-to-end tests (Phase 9 notice kept verbatim), Worker
  dry-run, Deploy (owner only), Root scripts table, "Root tooling files".
- REQ-F07-2: The `pnpm` command inventory stays **exactly 11** — the Phase 02 and Phase 04 QA suites
  and their Vitest configs stay undocumented (DR-21). URLs stay localhost-only. No `.env` instruction
  or assignment is added. The owner-only deploy boundary stays. The e2e placeholder notice stays.
- REQ-F07-3: Every `@coach/*` package name and every `--filter` target in the README resolves to a
  real manifest/package; every path mentioned exists in the tree (`templates/marathon-2day-v1.json`
  exists only after F05 — this feature depends on F05).
- REQ-F07-4: No claim the repository cannot back: the README states what `packages/fitness` and
  `packages/planner` export (fitness model, template parsing, plan generation, rebaseline/diff) and
  says plainly that no UI, storage, import, rule engine or AI ships yet.
- REQ-F07-5: No other file changes: no `package.json`, no script, no config, no `docs/**`, no
  `tests/**` by the developer.

## Scope In

- `README.md` (three regions).

## Scope Out

- Any code, script, root config or docs change; any `tests/**` edit by the developer; a README
  section for the Phase 4 QA runner.

## Interface Contract

- Documentation only; the README contract is the pinned section order, the 11-script inventory, the
  unchanged section bodies and the three adapters named in Allowed Files.

## Allowed Files

Developer:

- `README.md`
- `docs/reports/phase-04/features/F07-readme-phase4-refresh-dev-report.md`

**QA-only (pre-authorized, scoping-only — the developer must not edit these).** `B-03-01` terms,
the F11 precedent (DR-35 B), nothing deleted, skipped or lowered:

- `tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs` — adapt **exactly three**
  validators to the post-Phase-3/4 reality with **positive pinning**:
  - `checkSummary` — the placeholder-count regex (`/(?:four|4)\b[^.]*placeholder/i`) becomes a
    **derived** check: the number of placeholder packages is computed from the tree (the
    `packages/*/src/index.ts` files still exporting `PACKAGE_NAME`, expected **2**:
    `coach-engine`, `agent`) and the summary must state that count (and the summary no longer has to
    forbid the words "fitness model"/"planner"); add a positive assertion that the summary names
    what now exists.
  - `checkLayout` — the allowed-to-differ layout lines become the four real packages
    (`shared/`, `storage/`, `fitness/`, `planner/`); every other layout line stays byte-identical to
    the fixture, and the two remaining placeholder lines (`coach-engine/`, `agent/`) keep their
    placeholder description.
  - `checkWhatExists` — the exists-bullets may add the fitness and planner bullets and the
    does-not-exist block may drop what now exists; every Phase 1 exists bullet is still required,
    the placeholder count is still derived, and the does-not-exist block must still be non-empty
    (no false completeness claim).
  - Every other function (`checkUnchangedSections`, `checkScriptInventory`, `checkSectionOrder`,
    `checkPackageReferences`, `checkEnvAndSafety`) and all 12 negative controls stay
    **byte-identical** — the acceptance tests in that file are re-pointed only where they assert a
    literal that the refresh legitimately changes (each such assertion re-pins the **new** positive
    fact, never a weakened one), and the fixture `f11-phase1-baseline.md` is not edited.
- `tests/f07/**` — **byte-identical** (its guards are content-agnostic: `readme-content` requires
  the layout to mention all six package names, the 11-script table and the honest manual checks; the
  root-commands guards pin the root script bodies).

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F07-1 | `git diff --numstat -- README.md` touches only the three permitted regions (summary paragraph, layout block, what-exists section); every unchanged section is byte-identical | `tests/phase-02/f11-*` `checkUnchangedSections` + QA diff review |
| AC-F07-2 | The layout block mentions `templates/` and describes `packages/fitness` and `packages/planner` as real packages; `coach-engine` and `agent` keep their placeholder wording | QA |
| AC-F07-3 | The `pnpm` inventory is still exactly 11 commands; no QA runner documented | `checkScriptInventory` |
| AC-F07-4 | The stale claims are gone: no "four placeholder packages", no "Phases 3–11" training-logic bullet, no "no training logic" claim; the summary states the recorded placeholder count (derived: 2) | adapted `checkSummary` |
| AC-F07-5 | Every `@coach/*`, `--filter` target and path resolves; no `.env` instruction; URLs localhost-only; deploy boundary and Phase 9 e2e notice intact | `checkEnvAndSafety`, `checkPackageReferences`, `tests/f07/**` |
| AC-F07-6 | `tests/f07` **56/56** (measured) with `tests/f07/**` untouched; the three adapted F11 validators still bite (the Phase 1 fixture fails them, and the phase-02 baseline negative controls still fail on a violating README) | QA |
| AC-F07-7 | The adapted `tests/phase-02/f11-readme-phase2-refresh` suite is green with **zero `not ok`**, and `tests/phase-02` guard run is **264/264** (measured) | QA |
| AC-F07-8 | No file outside the allowed list changed; `pnpm lint` / `pnpm format:check` 0; `pnpm build` = pinned baseline | QA |

## Required Test Coverage

- happy path: the refreshed README passes every `tests/f07` guard and the adapted F11 validators.
- boundaries: the placeholder count is derived (a third placeholder package in the tree would break
  the summary claim); the inventory stays 11 with no 12th `pnpm` command.
- invalid input: the Phase 1 baseline fixture still fails the F11 validators (bite proof); a
  README that drops the e2e notice, reorders sections or adds an external URL still fails.
- failure modes: a false completeness claim (empty does-not-exist block) fails.
- security/XSS: no `.env` instruction, no secret, no external URL, no script/HTML.
- privacy invariants: nothing about the owner's training data beyond the existing on-device rule.
- offline / 375 px: the existing manual-check section stays byte-identical (unchanged).

## Risks / Notes

- `B-03-01` closes at this gate when the three validators are adapted with positive pinning and
  both suites are green with zero `not ok`.
- Scope discipline: the refresh documents `packages/fitness` (Phase 03) **and** `packages/planner`
  (Phase 04) once, so no second README round trip is needed.
- The `tests/f07` README/root-script guards must stay untouched — if one goes red the fix is in the
  README (or a PM amendment), never in `tests/f07`.

## Amendment Log

- **Post-gate (F07 gate, DR-63) — AC-F07-7 denominator corrected 264 → 265, measured.** The repository
  measures `tests/phase-02` at **265/265** (69 suites, 0 fail, zero `not ok`); the card's 264 was a
  PM prediction one low (QA note N-01). The criterion's substance ("zero `not ok`") is unchanged and
  was met as written. Numbers are recorded as measured (DR-51 C); no assertion, threshold or guard
  changes.
- **Post-gate (F07 gate, DR-63) — REQ-F07-1(b) wording clarified: "a `templates/` line" means one
  `templates/` **entry** — the directory line plus one line naming the built-in files.** The delivery
  adds exactly two layout lines (`templates/` and the `marathon-2day-v1.*` file line), which the QA
  adaptation pins positively as exactly two lines naming the directory and both
  `marathon-2day-v1.{json,csv}` files (QA note N-05). Additive clarification only — nothing lowered,
  no AC id changed.
- The QA-owned line is unchanged: the three Phase 02 F11 validators adapted with positive pinning,
  every other function and all 12 negative controls byte-identical, the fixture untouched, and
  `tests/f07/**` byte-identical. **All landed as written and are confirmed in the F07 gate §6.**
