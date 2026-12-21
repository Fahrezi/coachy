# F05 Test Report

## Scope

F05 — built-in template `marathon-2day-v1` (`templates/marathon-2day-v1.json` +
`templates/marathon-2day-v1.csv`) + the QA-owned owner 30-week plan snapshot.

Card: `docs/reports/phase-04/features/F05-builtin-marathon-template.md` (including the
2026-12-17 amendment: **REQ-F05-2 / AC-F05-2** taper reduction, **AC-F05-9**, the DR-60 A
`node:` allowance, the DR-60 B developer correction and the DR-60 C CSV ruling), phase plan
`docs/reports/phase-04/plan.md`, decisions **DR-49 … DR-60**.

Verified: AC-F05-1 … AC-F05-9, the card's required coverage matrix, the authorized QA-only pin
adaptations (DR-51 / DR-55 / DR-60 A), and the standing root + earlier-phase regression gates.

## Environment

- Branch: `phase-04-planner` at `88e660d` (`phase-04: generate plan [F04]`), working tree = the
  F05 delivery (untracked `templates/`, `packages/planner/src/builtin-template.test.ts`) plus this
  QA pass.
- Node `v22.19.0`, pnpm `10.18.0`, macOS, no network use in any test.
- Clean clone: **no**. The fresh-clone half of `B-04-02` is still open at the PM level (DR-55 §E);
  the equivalent properties were measured as (a) `import.meta.url` path resolution from a working
  directory **outside** the repository and (b) `tests/f01`'s own clean-copy contract test, both
  green (see the table).
- Deterministic: fixed clock (`now = '2026-11-23'`), fixed synthetic Appendix A fixture, no
  network, no sleep, no skipped/focused/expected-fail tests.

### Tests added / changed by QA

New QA suite `tests/phase-04/f05-builtin-template/**` — **90 tests in 5 files**
(`f05-template-json` 23, `f05-csv-parity` 15, `f05-owner-snapshot` 22, `f05-boundaries` 11,
`f05-scope-seam` 19) plus:

- `helpers.ts` — fixtures, file access, contract arithmetic and the AC-F05-6 / AC-F05-9 invariant
  checkers (written from the card and the build plan before reading `generate-plan.ts`).
- `owner-plan.snapshot.json` — the **QA-owned owner plan snapshot** (`{ plan, warnings }`, 75 222
  bytes), generated **after** reading the delivered output (REQ-F05-7) and never edited to make a
  red go away.

New tests fail first (failure evidence, first run of the suite before the authorised pin edits and
before the snapshot existed):

```text
Test Files  4 failed | 1 passed (5)
   × AC-F05-1 … carries exactly the §4.1 header of REQ-F05-1   (QA expectation gap, corrected)
   × boundaries … compressed plan length                        (QA expectation gap, corrected to REQ-F04-2)
   × DR-60 A item 4 … the unmutated copy is green               (the two QA pin reds the card authorises)
   ENOENT tests/phase-04/f05-builtin-template/owner-plan.snapshot.json   (snapshot not written yet)
```

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F05-1 — `parseTemplate(json)` zero issues, exact REQ-F05-1 header, ≤ 16 KB, no control character | `f05-template-json.test.ts` (5 cases) | PASS | `templateSchema.safeParse` success + `parseTemplate` no-throw; `headerOf(template)` deep-equals the contracted header (schemaVersion 1, id `marathon-2day-v1`, name `Marathon, 2 runs per week`, author `owner`, target 42 195, runsPerWeek 2, weeks 20/30/40, the six constraints `10 / 0.6 / 4 / 0.7 / 30 / 3`, weekPattern sat/sun + mon/wed/thu, phases 0.50/0.35/0.10/0.05, long `max(longestRecentRunKm + 1, 10)`→30 step 1, quality 6→14, tests); 13 sessions; measured **4 573 bytes** ≤ 16 384; LF only, trailing newline, no CR/control char, every line 2-space indented |
| AC-F05-2 — Appendix B in relative terms only; peak 8 km goal finish; base/build/peak bare `progress`, taper `progress-16/20/24` | `f05-template-json.test.ts` (11 cases) | PASS | every `pace` cell is a string and re-parses through `parsePaceToken` with a base in the eight tokens and in `PLANNER_LIMITS.paceTokens`; no `YYYY-MM-DD` in the file; numeric `distanceKm` values are exactly `{1, 1.5, 2, 8}` (fixed warm-up/cooldown/finish) and every long-run first segment is a token; base = strides (`count 4`, `seconds 20`) + tempo `progress`/`threshold+5s` with 1.5 km `easy_slow` warm-up/cooldown; build = tempo + cruise at `threshold` (`count 3`) and a smaller fixed warm-up/cooldown total than base (longer tempo); peak = `marathon` + `goal`; taper quality 4 km with a `goal` segment; every phase's long session `kind: "long"` + `easy_slow` first segment; peak finish `progress-8` + 8 km `goal`; the only parenthesised string in the document is `max(longestRecentRunKm + 1, 10)`, no `eval(`/`Function(`/`require(`/`import(` |
| AC-F05-3 — exactly the half test at `fraction:0.55` | `f05-template-json.test.ts` (2 cases) | PASS | `tests` deep-equals `[{ week: 'fraction:0.55', kind: 'race', distance_m: 21097, label: 'Half marathon test' }]`; no `time_trial`/`5000` entry in the template (the 5K TT is generated) |
| AC-F05-4 — CSV parses with the caller header; same session kinds/pace tokens phase by phase | `f05-csv-parity.test.ts` (4 AC-F05-4 cases + 5 dialect + 6 invalid-input cases) | PASS | `parseTemplate(csv, { format: 'csv', header })` returns 13 sessions; `signatureOf(csv)` deep-equals `signatureOf(json)` (phase, slot, kind, pace tokens in order); header/phases/weekPattern/tests preserved from the caller; the three taper long rows in rotation order; exact header line, 14 lines, 5 cells per row, LF only, no `#`, no quoting, no `count`/`seconds` cells (DR-60 C) |
| AC-F05-5 — owner plan snapshot | `f05-owner-snapshot.test.ts` (7 cases) | PASS | `weeks.length 30`, `version 1`, `templateId 'marathon-2day-v1'`, `planSchema` valid, week 1 `startDate 2026-11-23`, warnings exactly `['stale_fitness', 'long_run_share_above_limit']`; `plan` and `warnings` deep-equal `owner-plan.snapshot.json` and `JSON.stringify(ownerGeneration())` is byte-identical to the stored `{ plan, warnings }` |
| AC-F05-6 — snapshot invariants, asserted independently | `f05-owner-snapshot.test.ts` (9 cases) | PASS | Saturday quality + Sunday long in all 30 weeks (`placementViolations` = []); recovery weeks `[4, 8, 12, 16, 20, 24]`; taper weeks `[28, 29, 30]`; `volumeRuleViolations` = [] at +10 % with the share/test carve-outs; `paceViolations` = [] (every target an integer in 1..3600 s/km); half test in week `roundHalfUp(0.55 × 30) = 17` on Saturday at 21 097 m and in no other week; week-1 5K time trial on `2026-11-28` (Saturday) at 5 000 m; peak `l-mp-finish` in week 26 with a `goal` target; every session's `date` falls on its `day` and its `weekNo` matches the week; last week starts `2027-06-14` and its Sunday is `2027-06-20` |
| AC-F05-7 — shipped and read through `import.meta.url`, no `process.cwd()` | `f05-scope-seam.test.ts` (3 cases) + cwd probe | PASS | the seam file contains `import.meta.url`, `new URL(`, both file names, and its code (comments stripped) has no `process.`/`node:path`; both files exist; **probe**: `cd $SCRATCHPAD && vitest run --config vitest.f05-cwd.config.mjs` → `✓ packages/planner/src/builtin-template.test.ts (12 tests)`, `Tests 12 passed (12)` |
| AC-F05-8 — `templates/**` only these files; `node:fs` only in the test file; `tests/f01` 78/78 | `f05-scope-seam.test.ts` (19 cases: 6 seam + 4 bite/scope) + `node --test tests/f01/*.test.mjs` | PASS | AST scan: the only `node:` importer under `packages/planner/src` is `builtin-template.test.ts`, its node specifier set is exactly `['node:fs']`, and it imports `readFileSync` (positive pin); every other file keeps the `node:`/`zod`/`dexie`/`hono` ban and the `@coach/shared` / `@coach/fitness` allowlist; `templates/` contains exactly the JSON + CSV; `tests/f01`: `# tests 78 / # pass 78 / # fail 0` |
| AC-F05-9 — the taper reduces volume (DR-60 B) | `f05-template-json.test.ts` (3), `f05-owner-snapshot.test.ts` (5), `f05-boundaries.test.ts` (5) | PASS | template: exactly three `taper` long sessions (`l-taper-16/20/24`), single segment, `kind: long`, `easy_slow`, tokens `progress-16/20/24`, strict integer offsets 16 < 20 < 24 < the 30 km peak, no bare `progress`; plan: taper long runs **14.0 / 10.0 / 6.0 km**, `plannedKm` **18.0 / 14.0 / 10.0** (strictly decreasing and below week 27 = 36.0), week 30 Sunday **6.0 km on 2027-06-20**, taper quality fixed **4.0 km**; negative controls fail the criterion: bare `progress` → three 30 km taper long runs including race day, reversed rotation → growing 6/10/14, two sessions → non-decreasing |

## QA-only adaptations (authorised; DR-51, DR-55, DR-60 A — diffs, before → after)

All seven edits are **additive, exact and stricter**. DR-55 conditions (1)-(4) hold for every file:
**(1)** every set stays a flat exact `toEqual`/`deepStrictEqual` list (no wildcard, no `>=`, no
filesystem-derived set); **(2)** nothing was deleted, skipped, focused, early-returned, swallowed or
loosened — no tolerance, threshold, timeout or AC changed; **(3)** the new file is added to every
exact file set and no runtime symbol is added (the runtime surface stays **7**, unpinned edits
needed); **(4)** every pre-existing negative control and bite proof is kept and still bites (see the
bite-proof rows below).

| File | Before → after per assertion |
|---|---|
| `tests/f01/workspace-contract.test.mjs` | exact planner `src` set **12 files → 13** (`builtin-template.test.ts` inserted in the sorted `deepStrictEqual` list; it/comment text "twelve F04 files" → "thirteen F05 files", "stays flat at F04" → "at F05"). **DR-60 A**: the `['node:','zod','dexie','hono']` loop is byte-identical for every file **except** `file === 'builtin-template.test.ts'`, which skips the `node:` arm only; new positive pin — that file must match `from 'node:fs'` **and** its `node:` specifier set must be exactly `['node:fs']`; the `@coach/shared`/`@coach/fitness`/`vitest` allowlist arm gains only `if (isNodeFsSeam(file, specifier)) continue;` (`file === 'builtin-template.test.ts' && specifier === 'node:fs'`), `files.length >= 8` floor unchanged, `zod`/`dexie`/`hono` still bite on the exempt file |
| `tests/phase-04/f01-…/f01-package-and-purity.test.ts` | `SRC_FILES` **12 → 13** (+`builtin-template.test.ts`); `COLOCATED_TEST_FILES` **6 → 7**; `PRODUCTION_MODULES` **6 unchanged**; title/describe text "twelve" → "thirteen". Import arm: added the DR-60 A positive pin (`codeImports(seam)` contains `node:fs`, its `node:` list is exactly `['node:fs']`) and the single exact `isNodeFsSeam(...)` `continue`; every other arm unchanged |
| `tests/phase-04/f01-…/f01-guard-bite.test.ts` | title text only: "fails the exact twelve-file pin" → "fails the exact thirteen-file pin"; assertions unchanged |
| `tests/phase-04/f02-…/f02-scope-boundary.test.ts` | `SRC_FILES` **12 → 13**; `ALLOWED_PRODUCTION_PATHS` **+3** — `packages/planner/src/builtin-template.test.ts`, `templates/marathon-2day-v1.json`, `templates/marathon-2day-v1.csv` (all three are F05's Scope In, DR-60 A/DR-55 (2)-(3)); describe/it title "12-file F02+F03+F04" → "13-file … +F05" |
| `tests/phase-04/f03-…/f03-purity.test.ts` | `SRC_FILES` **12 → 13**; `COLOCATED_TEST_FILES` **6 → 7**; titles "twelve" → "thirteen"; the two import arms ("every import specifier is relative…" and "never imports zod, a node builtin…") gain the same positive pin + exact `isNodeFsSeam` `continue`; the `zod` check stays ahead of it for every file; all four purity-table bite cases unchanged |
| `tests/phase-04/f03-…/f03-scope-boundary.test.ts` | `SRC_FILES` **12 → 13**; `ALLOWED_PRODUCTION_PATHS` **+3** (same three paths); title "twelve-file F04" → "thirteen-file F05"; the `function parseTemplate`/`class TemplateValidationError` scope arm unchanged |
| `tests/phase-04/f04-…/f04-determinism-purity.test.ts` | `SRC_FILES` **12 → 13**; `COLOCATED_TEST_FILES` **6 → 7**; titles "twelve" → "thirteen"; `GENERATE_PLAN_FILES`, the 18-pattern table, the `any` arms, the envelope/determinism arms unchanged; the two import arms gain the same positive pin + exact `isNodeFsSeam` `continue` |

Not edited, and measured green as they stand: `f01-barrel.test.ts`, `f02-barrel.test.ts`,
`f03-barrel.test.ts`, `f04-barrel.test.ts` (runtime surface **7** names, no new export),
`f02-purity-scan.test.ts`, `f01-manifest-and-exports.test.ts`, `f03-strict-schema`/`f03-csv*`,
`f03-limits`, `f03-control-characters`, `f04-*`, `tests/f04/**`, `tests/f05/**`, `tests/phase-02/**`,
`tests/phase-03/**`, `tests/f02…f07/**`.

### DR-60 A bite proofs (scratch copies only; the repository is never mutated)

1. Real guard, unmutated copy: `tests/f01/workspace-contract.test.mjs` → exit 0, no `not ok`
   (in-suite, `f05-scope-seam.test.ts > the unmutated copy is green`).
2. `import { join } from 'node:path'` planted in `builtin-template.test.ts` → guard **red**
   (`not ok`, output names `builtin-template.test.ts`).
3. `import { readFileSync } from 'node:fs'` planted in `generate-plan.ts` → guard **red**
   (`not ok`, output names `generate-plan.ts`).
4. Phase-04 pins, planted `node:path` in the seam file on a scratch copy → `f03-purity` and
   `f01-package-and-purity` each go **red** on exactly their two allowance arms
   (`× … every import specifier is relative…`, `× … never imports zod, a node builtin…`,
   `× … only imports relative modules…`), every other arm still green.

## Commands run (as measured; reproduced independently, not taken from the dev report)

| Command | Result | Excerpt |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (0) | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 478ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (0) | `> eslint .` (no findings) |
| `pnpm typecheck` | PASS (0) | **8** `Done` lines (`… packages/planner typecheck: Done`) |
| `pnpm test` (`NODE_ENV` unset) | PASS | `Test Files 62 passed (62)` / `Tests 1856 passed (1856)` |
| `pnpm test` (`NODE_ENV=development`) | PASS | `Test Files 62 passed (62)` / `Tests 1856 passed (1856)` |
| `pnpm test` (`NODE_ENV=test`) | PASS | `Test Files 62 passed (62)` / `Tests 1856 passed (1856)` |
| `pnpm test` (`NODE_ENV=production`) | PASS | `Test Files 62 passed (62)` / `Tests 1856 passed (1856)` |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS — pinned baseline | `dist/index.html 0.57 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache 7 entries (347.71 KiB)` / `Done` (identical to the F04 baseline) |
| `pnpm vitest run --config vitest.config.ts packages/planner` | PASS | `Test Files 7 passed (7)` / `Tests 371 passed (371)` (`✓ src/builtin-template.test.ts (12 tests)`) |
| `pnpm vitest run --config tests/phase-04/vitest.config.ts f05-builtin-template` **×3** | PASS ×3, no flakes | `Test Files 5 passed (5)` / `Tests 90 passed (90)` each run |
| `pnpm vitest run --config tests/phase-04/vitest.config.ts` **×3** | PASS ×3, no flakes | `Test Files 39 passed (39)` / `Tests 927 passed (927)` each run (F04 baseline was 34 files / 837 tests with 12 authorised pin reds) |
| `node --test tests/f01/*.test.mjs` | PASS | `# tests 78` / `# pass 78` / `# fail 0` (zero `not ok`) |
| `node --test tests/f04/*.test.mjs` | PASS | `# tests 121` / `# pass 121` / `# fail 0` |
| `node --test tests/f05/*.test.mjs` | PASS | `# tests 89` / `# pass 89` / `# fail 0` |
| `node --test tests/phase-02/**/*.test.mjs` | PASS | `# tests 265` / `# pass 265` / `# fail 0` (69 suites) |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` | PASS | `Test Files 47 passed (47)` / `Tests 2371 passed (2371)` |
| `pnpm vitest run --config tests/phase-03/vitest.config.ts` | PASS | `Test Files 44 passed (44)` / `Tests 742 passed (742)` |
| `node --test tests/phase-03/**/*.test.mjs` | PASS | `# tests 207` / `# pass 207` / `# fail 0` (71 suites) |
| cwd-independence probe (config in the scratchpad, cwd outside the repository) | PASS | `✓ packages/planner/src/builtin-template.test.ts (12 tests)` / `Tests 12 passed (12)` |
| `grep -rn "from 'node:" packages/planner/src` | 1 hit | `builtin-template.test.ts:1:import { readdirSync, readFileSync } from 'node:fs';` |
| measured file sizes | as delivered | `marathon-2day-v1.json` **4 573 B**, 156 lines; `marathon-2day-v1.csv` **896 B**, 14 lines (header + 13 rows) |
| `git status --porcelain` | QA scope only | modified: `tests/f01/workspace-contract.test.mjs` + the six phase-04 pin files; untracked: `tests/phase-04/f05-builtin-template/`, `templates/`, `packages/planner/src/builtin-template.test.ts`, the F05 dev report (dev), PM docs (PM), `.openidea/` + `.commandcode/taste/taste.md` (pre-existing, not QA) |

## Extra Checks

- **Security / XSS:** both shipped files are inert data — no `eval(`, `Function(`, `require(`,
  `import(`, `http(s):`, `javascript:`, markup, `<>`, absolute host path or `__proto__`; the only
  expression-looking string is `max(longestRecentRunKm + 1, 10)`; the CSV has exactly five columns
  on every line, so no cell can smuggle a field. The single `node:` seam is one file, one exact
  specifier, positive-pinned, with three scratch-copy bite proofs (above).
- **Offline / 375 px:** not applicable (data + pure engine, no UI; no rendering path touched).
- **Privacy invariants:** the built-in files carry no athlete data — no `@`, email, phone, address,
  heart rate, weight or result row; `author` is `owner`; the CSV rows are session rows only. The
  owner snapshot uses the Appendix A **synthetic** demo fixture (12 km / 20 km / 2 runs,
  `mon/wed/thu`) and the Appendix C derived VDOT 29.72 — no identifier, no real health data.
- **Failure modes:** the snapshot is a drift lock — a hand-edited template (`l-taper-16`
  `progress-16` → `progress-18`) generates a plan that no longer equals the stored snapshot
  (`f05-owner-snapshot.test.ts > fails on drift`), and the AC-F05-9 negative controls (bare
  `progress`, reversed rotation, two taper sessions) fail the criterion while the shipped template
  passes it (non-vacuous).
- **Invalid input:** CSV without its header line, CSV with `threshold+5x`, CSV with a widened
  4-field cell, CSV supplied without the `header` option, JSON with an added root field and JSON
  with an added session field — all rejected with `TemplateValidationError`; the shipped pair parses
  clean afterwards.
- **Regression:** Phase 04 (39 files / 927 tests ×3), Phase 03 (44 / 742 + 207 node), Phase 02
  (47 / 2371 + 265 node), `tests/f01` 78/78, `tests/f04` 121/121, `tests/f05` 89/89 — all green,
  zero `not ok`, no flakes under 3× repetition. Root `pnpm test` 62 / 1856 ×4 `NODE_ENV`;
  `tests/phase-04` is deliberately outside the root Vitest projects, so its growth does not change
  the root count (1856 = the F05 dev baseline).
- **Coverage matrix (card §"Required Test Coverage"):** happy path (JSON/CSV parse, owner plan +
  snapshot) ✓; boundaries (25-/40-week horizons, `weeks.min` compressed case, `longestRecentRunKm`
  11→12 and 2→10, taper rotation + pre-DR-60 negative control) ✓; invalid input (the five rejections
  above) ✓; failure modes (snapshot drift, negative controls) ✓; security/XSS ✓; privacy ✓;
  offline/375 px n/a. No seeded property test is required — F05 ships data and one snapshot; the
  deterministic 30-week invariant sweep plus the 25/40-week sweeps act as the property harness, and
  the engine's own seeded property suites (F02/F04) are green.

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | — | None found. No blocker, major or minor defect against AC-F05-1 … AC-F05-9, the CSV dialect, the size/hygiene rules or the taper criterion (DR-60 B) on the delivered output. |

## Notes (non-blocking; PM decision)

- **N-01 — the strides week carries no targets.** `q-base-strides` declares no `pace`, so weeks 3,
  5, 7, … generate a 6 km `sat`/`quality` session with **zero `targets`** and no stride structure
  (the `Plan` model has no per-segment detail). Not an AC-F05 violation (the template mirrors §4.1
  verbatim and F04 behaviour is unchanged), but a plan-UI quality gap for a later card — candidate
  for `docs/reports/backlog.md`.
- **N-02 — the 30 km long run is reached in week 18 and held through week 27.** `stepKm: 1` from
  the 13 km start reaches the 30 km peak at week 18 (Appendix B says "peak around week 24 of 30");
  every week 18-27 sits at the cap. The +10 % rule bounds weekly volume, not the long-run segment,
  so the long run still steps 15.2 → 30.0 km from week 17 to week 18 (weekly `plannedKm` 36.3 →
  36.0, no rule breach) and the plan reports `long_run_share_above_limit` for week 18 (share
  30/36 = 0.83 > 0.6). Contract values are the card's own (REQ-F05-1/REQ-F05-2) and the ramp is
  "about 1 km/week", so this is an Appendix-B reading question, not a defect — PM may want a
  backlog item on the held peak.
- **N-03 — a half-marathon race test (week 17) is followed by a 30 km long run in week 18.** No
  AC covers the week after a test (Appendix B only trims the Saturday quality volume); flagged as
  a plan-quality risk in the same class as DR-60 B, for a PM ruling/backlog rather than rework.
- **N-04 — `B-04-13` and `B-04-12` remain open as recorded by the PM**: the race-week Sunday still
  carries a generated 6 km training session on `2027-06-20` (no longer 30 km after DR-60 B), and
  the CSV cell grammar cannot carry `count`/`seconds`.
- **N-05 — the snapshot is a 75 222-byte regression lock.** Any later Phase 4 feature that
  legitimately changes generation output must regenerate it **with the reason recorded in that
  feature's gate** (card Risks). It was generated here from the corrected (post-DR-60 B) output and
  verified byte-identical across 3 runs.
- **N-06 — the CSV is invisible to `pnpm format:check`** (Prettier has no CSV parser). Its rows are
  pinned by the colocated developer test and by this suite instead.

## Verdict

**PASS WITH NOTES**

All nine acceptance criteria are met by the delivered `templates/marathon-2day-v1.json` +
`templates/marathon-2day-v1.csv` and the locked owner snapshot; the seven authorised QA-only pin
extensions are additive and exact, `tests/f01` is 78/78, the isolated Phase 04 suite is 927/927
(×3, no flakes), and every root and earlier-phase gate reproduces. No defects; N-01 … N-06 are
observations for the PM gate/backlog, none of them an AC or tolerance change.
