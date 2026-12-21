# F05 — Built-in template `marathon-2day-v1` (JSON + CSV) + owner plan snapshot

## Goal

Ship the owner's 30-week marathon plan as a built-in template expressed in **relative** terms
(`templates/marathon-2day-v1.json`, Appendix B weekly structure) plus the CSV example of the same
session table (`templates/marathon-2day-v1.csv`), and prove the Phase 4 headline: the generated plan
for the Appendix A owner profile is a stable, snapshot-tested 30-week plan.

## Spec References

- `COACH_APP_BUILD_PLAN_V2.md` "Phase 3" prompt line ("Ship the owner's 30-week marathon plan as a
  built-in template file (`templates/marathon-2day-v1.json`) expressed in relative terms (use
  Appendix B as the reference for the weekly structure). Add a CSV example.") and the acceptance
  line ("the generated plan for the owner passes a snapshot test").
- `COACH_APP_BUILD_PLAN_V2.md` §4.1 (the template JSON example: `marathon-2day-v1`, 2 runs/week,
  `weeks` 20/30/40, the six constraints 10 / 0.6 / 4 / 0.7 / 30 / 3, `weekPattern` sat/sun +
  mon/wed/thu, phases 0.50/0.35/0.10/0.05, `progression` long `max(longestRecentRunKm + 1, 10)` →
  30 at step 1 and quality 6 → 14, the four example sessions, the half-marathon test at
  `fraction:0.55`), Appendix A (owner profile + expected VDOT 29.7, `stale`, `ambitious`, week-1 5K
  time trial), Appendix B (the weekly structure to express).
- `docs/reports/decisions.md` DR-27, **DR-50 §A2/§A5**, DR-49, DR-51, **DR-55** (QA pin authorization),
  **DR-60** (this card's pre-QA correction: the exact `node:fs` allowance, the taper amendment and the
  JSON-only CSV `count`/`seconds` ruling); `packages/planner` F03/F04 contracts.

## Requirements

- REQ-F05-1: `templates/marathon-2day-v1.json` is a single `Template` document that `parseTemplate`
  (JSON) accepts with **zero** issues: `schemaVersion: 1`, `id: "marathon-2day-v1"`,
  `name: "Marathon, 2 runs per week"`, `author: "owner"`, `target: { "distance_m": 42195 }`,
  `runsPerWeek: 2`, `weeks: { "min": 20, "ideal": 30, "max": 40 }`, `constraints:
  { "maxWeeklyIncreasePct": 10, "allowLongRunShareAbove": 0.6, "recoveryWeekEvery": 4,
  "recoveryWeekFactor": 0.7, "maxLongRunKm": 30, "taperWeeks": 3 }`, `weekPattern:
  { "quality": "sat", "long": "sun", "strength": ["mon", "wed", "thu"] }`, `phases` base 0.50 /
  build 0.35 / peak 0.10 / taper 0.05, `progression` long `{ "startKm": "max(longestRecentRunKm + 1,
  10)", "peakKm": 30, "stepKm": 1 }` and quality `{ "startKm": 6, "peakKm": 14 }`.
- REQ-F05-2: The sessions express Appendix B in relative terms only (no absolute dates, no absolute
  paces, no per-week numbers): `base` quality = easy + strides and a short tempo (warmup 1.5 km
  `easy_slow`, tempo `progress` at `threshold+5s`, cooldown 1.5 km `easy_slow`); `build` quality =
  a longer tempo and cruise intervals at threshold pace; `peak` quality = race-pace segments
  (`marathon` / `goal`); `taper` quality = shorter volume with a few race-pace kilometres; the long
  run is an easy long run (`easy_slow` on its first segment) in every phase — `base` / `build` / `peak`
  use the bare `progress` token, and `taper` uses **three relative reduction sessions** `progress-16` /
  `progress-20` / `progress-24` (→ **14 / 10 / 6** km against the 30 km `progression.long.peakKm`), one
  per taper week (**DR-60 B**, card correction 2026-12-17: the first delivery's literal `progress`
  taper resolved to the held 30 km peak in weeks 28-30, the last on the race date `2027-06-20`, so it
  is replaced) — plus, in `peak`, a version that finishes with the last 8 km at `goal` pace
  (`progress-8` + 8 km `goal`). Every segment `pace` uses the F02 token grammar; every `distanceKm` is
  a number or an F02 distance token.
- REQ-F05-3: `tests` contains the half-marathon test `{ "week": "fraction:0.55", "kind": "race",
  "distance_m": 21097, "label": "Half marathon test" }` (the week-1 5K time trial is added by
  `generatePlan` for a stale baseline, not listed in the template).
- REQ-F05-4: The JSON file is human-readable (2-space indent, trailing newline), ≤ 16 KB, contains
  no control character and no absolute date.
- REQ-F05-5: `templates/marathon-2day-v1.csv` is the **same** session table in the documented CSV
  format: header line `week,day,kind,distance_km,segments`, then one row per template session
  (`week` = phase name, `day` = `sat`/`sun`, `kind`, `distance_km`, `segments` as `;` separated
  `type[:distanceKm[:pace]]` items); the template header fields for the CSV round trip are supplied
  by the caller (REQ-F03-6) and mirrored in the test, not duplicated in the CSV. The CSV contains no
  comment line, no quoting beyond the format, and CRLF-free LF endings. The cell grammar
  `type[:distanceKm[:pace]]` (REQ-F03-5) **cannot** carry a repetition `count` or a `seconds` duration,
  so the §4.1 strides `count: 4` / `seconds: 20` and the cruise `count: 3` exist in the JSON only
  (**DR-60 C** — accepted, JSON-only; widening the cell grammar is `parse-template`'s contract, not
  F05's → `B-04-12`). The CSV round trip therefore compares order, `phase`/`slot`/`kind` and pace
  tokens, and nothing else (AC-F05-4).
- REQ-F05-6: A colocated dev test (`packages/planner/src/builtin-template.test.ts`) reads both files
  with `node:fs` (test file only — the package modules stay import-free of `node:`), asserts
  `parseTemplate(json)` and `parseTemplate(csv, { format: 'csv', header })` succeed, and asserts the
  JSON and CSV session lists describe the same kinds/pace tokens. Paths resolve from
  `import.meta.url` (no `process.cwd()`), so the test passes from any working directory and in a
  fresh clone.
- REQ-F05-7: The owner snapshot is **QA-owned** (`tests/phase-04/f05-builtin-template/**`): the
  Appendix A profile + this template + `now = '2026-11-23'` → `weeks.length === 30`, warnings
  `['stale_fitness', 'long_run_share_above_limit']` (order/contents as delivered and reviewed),
  and a full snapshot of `{ plan, warnings }` written **after** reading the delivered output.
  The snapshot is a regression lock, not a PM-authored table.

## Scope In

- `templates/marathon-2day-v1.json`, `templates/marathon-2day-v1.csv`,
  `packages/planner/src/builtin-template.test.ts`.

## Scope Out

- Any change to `parse-template.ts` / `generate-plan.ts` behavior (a defect found here goes back to
  that feature's card, not into this one), `README.md` (F07), `diffPlans`/`rebaselinePlan` (F06).
- No other file under `templates/**` (one template, one CSV example).

## Interface Contract

- Data files with the shapes fixed by REQ-F05-1…REQ-F05-5; nothing new is exported from
  `@coach/planner`. The CSV round trip uses `parseTemplate(csvText, { format: 'csv', header })`
  where `header` is `Template` minus `sessions` (built in the test from the JSON template).

## Allowed Files

Developer:

- `templates/marathon-2day-v1.json`
- `templates/marathon-2day-v1.csv`
- `packages/planner/src/builtin-template.test.ts`
- `docs/reports/phase-04/features/F05-builtin-marathon-template-dev-report.md`

**Developer — card correction `DR-60 B` (ordered 2026-12-17, before QA; F05's rework loop stays 0):**
the same four paths are the allowed files for the taper long-run correction (REQ-F05-2 / AC-F05-2 /
**AC-F05-9**): replace the single bare-`progress` `taper` long session with **three** (`progress-16`,
`progress-20`, `progress-24`, each `easy_slow` first segment) in the JSON, mirror them in the CSV (three
new rows, same order), and update the colocated test's taper assertions and JSON ↔ CSV signature to the
new session list; append a **`## Card Correction 1 (DR-60)`** section to the dev report with the
before → after session list, the re-measured plan rows (taper weeks 28-30) and the re-run check table.
**Not allowed:** `parse-template.ts`, `generate-plan.ts`, `config.ts`, `index.ts`, any `tests/**` file,
the CSVs' dialect rules, or any AC/tolerance/threshold. Expected after the edit: `packages/planner/src`
stays exactly **13** files, runtime surface stays **7** names, **13** sessions in the JSON (CSV = header
+ 13 rows), and the colocated suite still serialising JSON ↔ CSV.

**QA-only (pre-authorized, DR-51):** `tests/f01/workspace-contract.test.mjs` — planner exact `src`
set **12 → 13** files (`builtin-template.test.ts`, one file, no new module) — additive and exact.
`tests/phase-04/f05-builtin-template/**` (incl. the snapshot) is QA's own suite. `templates/**` is
new: no existing guard pins it (PM re-checked: `tests/f01/scope-boundary` scans `src/` only;
`tests/f07` README pins stay green because the README is untouched until F07).

**QA-only — `node:`-import allowance in the same file (pre-authorized, DR-60 A, 2026-12-17):** the
`no module in src imports zod, a node builtin or a package outside the workspace links` test in
`tests/f01/workspace-contract.test.mjs` must gain a **scoped, exact** allowance for this card's read
seam, under DR-55 (1)-(5): **(1)** only `file === 'builtin-template.test.ts'` is exempt from the
`node:` arm and only for the **exact specifier string `node:fs`** (no `node:*` wildcard, no
`node:fs/promises`, no second `node:` specifier); **(2)** the exemption is **positive-pinned** — that
file must actually import `node:fs`; **(3)** every other file keeps the byte-identical
`['node:','zod','dexie','hono']` loop, `zod`/`dexie`/`hono` still apply to the exempt file, and the
`@coach/shared` / `@coach/fitness` / `vitest` allowlist arm plus the `files.length >= 8` floor are
unchanged; **(4)** bite proofs reported on scratch copies — `node:path` in `builtin-template.test.ts`
→ red, `node:fs` in `generate-plan.ts` → red; **(5)** the before → after diff reported per assertion.
This is **not** a loosening: AC-F05-8 itself says "outside the test file" and REQ-F05-6 names the file.
The `tests/phase-04/f02-…/f02-scope-boundary.test.ts` `ALLOWED_PRODUCTION_PATHS` **+3**
(`builtin-template.test.ts`, `templates/marathon-2day-v1.json`, `templates/marathon-2day-v1.csv`) is
likewise authorized — all three are this card's Scope In, so the extension is additive, not a widening.

**QA-only (standing rule, DR-53 C — added at the F02 gate-prep):** the F01 phase-04 suite carries the
same point-in-time facts and **must** be extended in this feature's QA pass, additively and exactly,
nothing removed or lowered:

- `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-package-and-purity.test.ts` — exact
  `SRC_FILES` **8 → 13** (both usage arms, still a flat exact `toEqual` set).
- `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-barrel.test.ts` — runtime surface
  stays **7** names (this feature adds no runtime export); pin it exactly as it stands.
- `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-guard-bite.test.ts` — title/comment
  text only ("eight-file pin" → "thirteen-file pin"); assertions unchanged.

**QA-only (standing rule, DR-55 — added at the F03 QA authorization; supersedes the DR-53 C
enumeration):** **every** earlier phase-04 QA pin file is in scope for this feature's QA pass —
`tests/phase-04/f01-…/**` and `tests/phase-04/f02-…/**`, `f03-…/**`, `f04-…/**` and, going forward,
`tests/phase-0N/f0M-…/**` for every `M < N` — because each carries the same point-in-time facts this
feature invalidates. QA may extend them **additively, exactly and strictly, without another PM round
trip**, under all five of: **(1) exact sets** — each exact `SRC_FILES` / `src` set /
`PRODUCTION_MODULES` / `COLOCATED_TEST_FILES` / `ALLOWED_PRODUCTION_PATHS` / `RUNTIME_SURFACE` /
barrel array extended to the exact post-feature list, still a flat exact `toEqual` / `deepStrictEqual`
/ `length` pin, never a wildcard, `>=`, "contains at least", or a set derived from the filesystem or
from the module's own exports; **(2) no deletions, skips or loosening** — nothing deleted,
`skip`/`todo`/`only`, early-returned or swallowed, no tolerance/threshold/timeout change, no allowlist
widened beyond this card's enumerated paths, and no assertion that is not a point-in-time fact
touched; **(3) pin new symbols** — every runtime symbol this card's Interface Contract enumerates
added to every exact surface/barrel array (this card adds none: the surface stays **7**), every new
file to every exact file set; **(4) preserve bite controls** — every negative control, bad sample and
guard-bite/mutant proof kept and still biting on a removed **or** extra entry; **(5) report diffs** —
the QA test report lists each edited file with the before → after value per assertion and states that
(1)-(4) hold, and the PM gate reviews that diff. Anything that cannot be done under (1)-(4) — a
genuine loosening, a production-behaviour dispute, or a red caused by delivered code — is **not**
edited: QA **stops and reports** it. Production code, the rest of `tests/f01/**` (beyond the DR-51
`workspace-contract.test.mjs` extension and the DR-60 A allowance), `tests/f02…f07/**`,
`tests/f04/**`, `tests/phase-02/**`, `tests/phase-03/**`, the snapshot (written after reading the
delivered output, per REQ-F05-7 — never to make a red go away) and every AC/tolerance/threshold are
**out of scope**.

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F05-1 | `parseTemplate(jsonText)` returns a `Template` with **zero** issues and the exact contracted field values of REQ-F05-1; the file is ≤ 16 KB and contains no control character | QA + `builtin-template.test.ts` |
| AC-F05-2 | The sessions express Appendix B with relative terms only: no absolute date, no numeric pace, no per-week absolute distance; every pace cell uses the eight tokens (and their offsets); a `peak` long session has the 8 km goal-pace finish; the `base`/`build`/`peak` long sessions use the bare `progress` token while the three `taper` long sessions use `progress-16` / `progress-20` / `progress-24` (DR-60 B) | QA |
| AC-F05-3 | `tests` carries exactly the half-marathon test at `fraction:0.55` | QA |
| AC-F05-4 | `templates/marathon-2day-v1.csv` parses with `parseTemplate(csv, { format: 'csv', header })` to a `Template` whose session kinds and pace tokens match the JSON session list (phase by phase, in order) | QA |
| AC-F05-5 | **The owner plan snapshot:** Appendix A profile + this template + `now = '2026-11-23'` → `generatePlan` returns a plan with `weeks.length === 30`, `version === 1`, `templateId === 'marathon-2day-v1'`, valid per `planSchema`, and the snapshot of `{ plan, warnings }` matches (stored snapshot file) | `tests/phase-04/f05-builtin-template/**` (snapshot) |
| AC-F05-6 | Snapshot invariants (also asserted independently of the snapshot): Saturday sessions are quality, Sunday sessions are long in every week, the taper is the last 3 weeks, recovery weeks every 4th non-taper week, weekly volume rises ≤ +10 % except the allowed cases, every pace token resolves to an integer in `[1, 3600]` s/km, the half test lands in week `roundHalfUp(0.55 × 30)`, the week-1 5K time trial is present | QA |
| AC-F05-7 | The CSV example and JSON template are shipped in the repository and read by the tests via `import.meta.url` paths (working tree and fresh clone alike, no `process.cwd()`) | `builtin-template.test.ts` + clone re-check |
| AC-F05-8 | The built-in files are the only `templates/**` content; nothing in `packages/planner/src` imports `node:fs` **outside the test file** (the single exception is `builtin-template.test.ts`, importing exactly `node:fs` — DR-60 A); `tests/f01` measured **78/78** after the additive `src`-set extension (78 measured at the F01 gate, DR-52 G) | QA scan + `tests/f01` |
| AC-F05-9 | **The taper reduces volume (DR-60 B):** the template declares exactly three `taper` long sessions whose `distanceKm` are `progress-16`, `progress-20`, `progress-24` (that rotation order), each with `easy_slow` on its first segment and none using a bare `progress` token; in the AC-F05-5 owner plan the three taper weeks resolve to long runs of **14.0 / 10.0 / 6.0** km with `plannedKm` **18.0 / 14.0 / 10.0** km, strictly decreasing and all below the last non-taper week, and week 30's Sunday session is ≤ 6 km (no 30 km session on the race date `2027-06-20`); the taper quality session stays the fixed 4 km one | QA + snapshot |

## Required Test Coverage

- happy path: JSON parse, CSV parse, owner plan generation + snapshot.
- boundaries: `weeks` clamp values reachable (25-week and 40-week horizons with the same template);
  a profile whose `longestRecentRunKm` is 11 → start 12 (expression round trip); `longestRecentRunKm`
  = 2 → start 10 (the `max` floor); **the taper rotation** — the three `taper` long sessions resolve to
  14 / 10 / 6 km on weeks 28-30 and a pre-DR-60 bare-`progress` taper session (30 km) is a negative
  control that must fail AC-F05-9.
- invalid input: a CSV missing the header, a CSV row with a bad pace token, a JSON with an added
  unknown field — each rejected (the model file itself must stay valid).
- failure modes: snapshot drift is a failure with the diff; a template file edited by hand without
  updating the snapshot fails.
- security/XSS: the built-in files contain no executable expression beyond `max(...)`, no HTML, no
  URLs, no secrets; the **`node:` seam** is exactly one test file importing exactly `node:fs`
  (AC-F05-8 / DR-60 A), and a `node:` specifier planted in any production module must fail the guard.
- privacy invariants: the owner profile is the Appendix A synthetic fixture — no real health data,
  no personal identifiers.
- offline / 375 px: not applicable (no UI).

## Risks / Notes

- The snapshot locks the delivered per-week numbers. If a later Phase 4 feature legitimately changes
  generation output, the snapshot is regenerated with the reason recorded in that feature's gate —
  never edited silently.
- The built-in template has no absolute paces, so it survives a VDOT change and stays usable by the
  rebaseline (F06).
- `templates/` is a new root directory; the README refresh (F07) mentions it in the layout region.
- **DR-60 B (taper):** the previous delivery's literal `progress` / `easy_slow` taper long run resolved
  to the held 30 km peak in weeks 28-30 (the last on race day `2027-06-20`), which contradicts
  Appendix B's "3-week taper … shorter volume". It is **retired**: a plan resolving a 30 km Sunday long
  run in any taper week now fails AC-F05-9. `F04` has no taper scaling, so the taper can only be
  expressed by the template's own distances — hence the three relative `progress-N` sessions.
- **DR-60 A (the `node:` seam):** `builtin-template.test.ts` is the one file under
  `packages/planner/src` allowed to import `node:fs`; the allowance is exact and positive-pinned. Any
  future need for a second `node:` import or a second file is a new PM decision, not an extension.
- **DR-60 C (CSV limits):** the CSV cannot carry `count`/`seconds` (`B-04-12`), so the CSV example is
  the *session table*, not a byte-equivalent serialization; AC-F05-4 compares order/kinds/pace tokens.

## Amendment Log

- **2026-12-17 — `DR-60` (PM, pre-QA; F05 rework loop stays 0).** Additive only:
  - **REQ-F05-2 / AC-F05-2 amended:** the `taper` long run is three relative reduction sessions
    `progress-16` / `progress-20` / `progress-24` (→ 14 / 10 / 6 km) instead of one bare `progress`
    (which resolved to the held 30 km peak). Base/build/peak stay `progress`.
  - **AC-F05-9 added:** the taper-reduction criterion (three token values, rotation order, 14.0 / 10.0 /
    6.0 km resolved long runs, `plannedKm` 18.0 / 14.0 / 10.0 km strictly decreasing and below the last
    non-taper week, week 30's Sunday session ≤ 6 km, taper quality still the fixed 4 km one).
  - **REQ-F05-5 annotated** with the `count`/`seconds` CSV limitation (**accepted, JSON-only** → `B-04-12`).
  - **Allowed Files:** a `DR-60 B` developer correction block (same four paths, no code modules, no
    `tests/**`) and the `DR-60 A` QA-only, scoped, exact `node:fs` allowance in
    `tests/f01/workspace-contract.test.mjs` (+ the `ALLOWED_PRODUCTION_PATHS` **+3** confirmation).
  - **Nothing weakened:** no threshold, tolerance, AC-1/3/4/5/6/7/8, pace-token rule, size rule or CSV
    dialect rule changed; AC-F05-9 asserts strictly more.

