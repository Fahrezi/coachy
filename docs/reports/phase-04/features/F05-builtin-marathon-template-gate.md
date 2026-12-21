# F05 Gate

- Result: **ACCEPT**
- Rework loop: **0/3** — unchanged. `DR-60` was a PM **card correction ordered before any QA round
  ran** on F05 (the DR-41 / DR-56-narrowing precedent), so no loop is consumed; this is F05's first
  QA verify (round 0).
- Evidence checked: `F05-builtin-marathon-template-dev-report.md` (incl. `## Card Correction 1
  (DR-60)`), `F05-builtin-marathon-template-test-report.md` (**PASS WITH NOTES**, **0 blocker / 0
  major / 0 minor**, **AC-F05-1 … AC-F05-9 PASS**), the card (amended 2026-12-17), and the delivered
  artefacts read directly by PM (`templates/marathon-2day-v1.json`, `templates/marathon-2day-v1.csv`,
  `packages/planner/src/builtin-template.test.ts`, the edited `tests/f01/workspace-contract.test.mjs`
  guard).
- Open defects: **none.** Non-blocking backlog: `B-04-12`, `B-04-13` confirmed; `B-04-14`, `B-04-15`,
  `B-04-16`, `B-04-17` opened at this gate. `B-04-05`, `B-04-06`, `B-04-08`, `B-04-09`, `B-04-11`
  unchanged.
- Next: **F06 — `diffPlans` + `rebaselinePlan`** (`features/F06-diff-and-rebaseline.md`). The commit and
  fresh-clone re-check are `B-04-17` (authorized, explicit paths only, never `git add -A`).

## 1. Decision

**ACCEPT.** The workflow default applies with no PM override: QA verdict `PASS WITH NOTES` with **no
blocker and no major** (in fact **no defect at all**, the template's only defect was the card's own,
fixed pre-QA by `DR-60 B`), all nine acceptance criteria PASS, every authorised QA-only pin edit is
additive/exact/stricter, and no acceptance criterion, tolerance, threshold, grammar rule, size rule or
warning code moved at this gate. Nothing is waived, nothing is backlogged in place of a fix, and no
test or guard was weakened.

Evidence reproduced by QA independently of the developer (F05 dev-era numbers → QA numbers):
`pnpm test` **62 files / 1854 → 1856 tests** ×4 `NODE_ENV` (planner **7 / 369 → 371**, the two added
colocated cases), phase-04 runner **34 / 837 with 12 authorised reds → 39 files / 927 tests green ×3**
(F05's 5 files / 90 tests added; the 12 reds are exactly the DR-51/DR-55/DR-60 A pin facts), `tests/f01`
**76/78 → 78/78**, `node --test tests/f04` **121/121**, `tests/f05` **89/89**, `tests/phase-02`
**265/265** zero `not ok` + isolated **47 / 2371**, Phase 03 **44 / 742** + `node --test` **71 suites /
207 tests** zero `not ok`, install/lint/format 0, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned
baseline (`0.57 kB` / `7.22 kB` / `348.14 kB` gzip `108.18 kB` / precache 7 entries `347.71 KiB`).

## 2. Acceptance criteria

| AC | Verdict | PM-checked evidence |
|---|---|---|
| AC-F05-1 — JSON parses with zero issues, exact contracted header, ≤ 16 KB, no control character | PASS | QA `f05-template-json` 5 cases: `templateSchema.safeParse` success + no-throw; header deep-equals REQ-F05-1 (weeks 20/30/40, the six constraints `10 / 0.6 / 4 / 0.7 / 30 / 3`, `weekPattern`, phases `0.50/0.35/0.10/0.05`, both `progression` blocks); **4 573 B** ≤ 16 384, LF only, trailing newline, no CR/control char |
| AC-F05-2 — Appendix B in relative terms only; peak 8 km goal finish; base/build/peak bare `progress`, taper `progress-16/20/24` | PASS | every `pace` cell re-parses through `parsePaceToken` and its base is one of the eight `PLANNER_LIMITS.paceTokens`; no `YYYY-MM-DD`, no numeric pace, numeric `distanceKm` values exactly `{1, 1.5, 2, 8}`; long first segment `easy_slow` in every phase; PM file read: JSON `:55/:84/:103` bare `progress`, `:111` `progress-8` + `8 km goal`, `:131/:138/:145` the three taper tokens |
| AC-F05-3 — exactly the half test at `fraction:0.55` | PASS | `tests` deep-equals `[{week:'fraction:0.55', kind:'race', distance_m:21097, label:'Half marathon test'}]`; no `time_trial`/`5000` entry (the 5K TT is generated) |
| AC-F05-4 — CSV parses with the caller header to the same session kinds + pace tokens, phase by phase | PASS | `parseTemplate(csv, {format:'csv', header})` → **13** sessions; `signatureOf(csv)` deep-equals `signatureOf(json)`; exact header line, **14** lines, 5 cells per row, LF only, no `#`, no quoting, no `count`/`seconds` cell; three taper long rows in rotation order |
| AC-F05-5 — owner snapshot (Appendix A + template + `now = '2026-11-23'`) | PASS | `weeks.length 30`, `version 1`, `templateId 'marathon-2day-v1'`, `planSchema` valid, week 1 `startDate 2026-11-23`, warnings exactly `['stale_fitness', 'long_run_share_above_limit']`; stored `owner-plan.snapshot.json` (**75 222 B**) deep-equals `{plan, warnings}` and is byte-identical across 3 runs |
| AC-F05-6 — snapshot invariants asserted independently | PASS | Saturday quality + Sunday long in all 30 weeks (`placementViolations []`), recovery weeks `[4,8,12,16,20,24]`, taper `[28,29,30]`, `volumeRuleViolations []` at +10 % with the share/test carve-outs, `paceViolations []` (every target an integer in 1…3600 s/km), half test in week **17** = `roundHalfUp(0.55 × 30)` on Saturday at 21 097 m and nowhere else, week-1 5K TT on `2026-11-28`, peak `goal` finish in week 26, every `date` on its `day`/`weekNo`, last week `2027-06-14` with Sunday `2027-06-20` |
| AC-F05-7 — shipped files read through `import.meta.url`, no `process.cwd()` | PASS | seam scan (contains `import.meta.url` + `new URL(`, no `process.`/`node:path` in code) + both files present; cwd-independence probe from a working directory **outside** the repository → `✓ packages/planner/src/builtin-template.test.ts (12 tests)` |
| AC-F05-8 — `templates/**` holds only these files; `node:fs` only in the test file; `tests/f01` 78/78 | PASS | PM re-verified independently: `grep -rn "from 'node:" packages/planner/src` → **1 hit**, `builtin-template.test.ts:1:import { readdirSync, readFileSync } from 'node:fs';`; `packages/planner/src` = exactly **13** files; QA AST scan pins the seam's node-specifier set to exactly `['node:fs']`; `templates/` = the JSON + CSV only; `node --test tests/f01/*.test.mjs` → `# tests 78 / # pass 78 / # fail 0` |
| AC-F05-9 — the taper reduces volume (DR-60 B) | PASS | template: exactly three `taper` long sessions `l-taper-16/20/24`, single segment, `easy_slow`, tokens strictly increasing `16 < 20 < 24 < 30`, never the bare `progress`; plan: taper long runs **14.0 / 10.0 / 6.0 km**, `plannedKm` **18.0 / 14.0 / 10.0** strictly decreasing and below week 27 (**36.0**), week 30 Sunday **6.0 km on 2027-06-20**, taper quality fixed **4.0 km**; negative controls bite (bare `progress` → 3 × 30 km incl. race day, reversed rotation → 6/10/14 growing, two sessions → non-decreasing) |

## 3. QA-only adaptations — confirmed in writing (DR-51 / DR-55 / DR-60 A)

**`DR-60 A` landed exactly as authorised — PM verified the guard source, not just the report.**
`tests/f01/workspace-contract.test.mjs:551-554` introduces `NODE_FS_SEAM_FILE = 'builtin-template.test.ts'`
and `NODE_FS_SEAM_SPECIFIER = 'node:fs'` with
`isNodeFsSeam = (file, specifier) => file === NODE_FS_SEAM_FILE && specifier === NODE_FS_SEAM_SPECIFIER`;
(a) the `['node:','zod','dexie','hono']` loop (`:581-582`) exempts **only** `builtin-template.test.ts` **and
only** the `node:` arm — `zod`/`dexie`/`hono` still bite on that file; (b) the allowance is
**positive-pinned** (`:564-577`): the file must match `from 'node:fs'` **and** its node-specifier set must
deep-equal exactly `['node:fs']`, so no `node:*`, no `node:fs/promises` and no second `node:` specifier can
hide behind the exemption; (c) the `@coach/shared` / `@coach/fitness` / `vitest` allowlist arm gains only
`if (isNodeFsSeam(file, specifier)) continue;` (`:593`), every other file keeps the byte-identical loop, and
the `files.length >= 8` floor is unchanged (`:559`); (d) the exact planner `src` set is a flat
`deepStrictEqual` at **13** files (`:521-542`). Grounded in **AC-F05-8** ("outside the test file") and
**REQ-F05-6**, so it is the contract's own exception, not a loosening.

**`DR-55` conditions (1)-(5) hold for all seven edits** (QA report §"QA-only adaptations"): (1) every set
stays a flat exact `toEqual`/`deepStrictEqual` — no wildcard, no `>=`, no filesystem-derived set; (2)
nothing deleted, skipped, focused, early-returned, swallowed or loosened — no tolerance, threshold, timeout
or AC changed; (3) the new file is added to every exact set and no runtime symbol is added (the surface
stays **7**, so the four barrel pins are correctly **unedited**); (4) every pre-existing negative control and
bite proof is kept and still bites, with **four** bite proofs reported (`node:path` in the seam file → red;
`node:fs` in `generate-plan.ts` → red; the unmutated copy green; the same mutation reds `f03-purity` and
`f01-package-and-purity` on exactly their two allowance arms and nothing else); (5) the before → after value
per assertion is reported for each of the seven files. The `f02-scope-boundary` /
`f03-scope-boundary` `ALLOWED_PRODUCTION_PATHS` **+3** (`builtin-template.test.ts` + the two `templates/`
files) is additive because all three are F05's Scope In. No pin was widened beyond the card.

Files edited (all QA-only, all as carded): `tests/f01/workspace-contract.test.mjs`,
`tests/phase-04/f01-…/f01-package-and-purity.test.ts` (`SRC_FILES` 12 → 13, `COLOCATED_TEST_FILES` 6 → 7),
`f01-guard-bite.test.ts` (title only), `f02-…/f02-scope-boundary.test.ts` (`SRC_FILES` 12 → 13,
`ALLOWED_PRODUCTION_PATHS` +3), `f03-…/f03-purity.test.ts` (12 → 13, 6 → 7),
`f03-…/f03-scope-boundary.test.ts` (12 → 13, +3), `f04-…/f04-determinism-purity.test.ts` (12 → 13, 6 → 7).
Correctly **not** edited and measured green as they stand: the four barrel pins (`RUNTIME_SURFACE` **7**),
`f01-manifest-and-exports`, `f02-purity-scan` (scans the production modules only; the seam is pinned in the
other four places), `f03-strict-schema`/`f03-csv*`/`f03-limits`/`f03-control-characters`, `f04-*`,
`tests/f02…f07/**`, `tests/f04/**`, `tests/f05/**`, `tests/phase-02/**`, `tests/phase-03/**`.

`G-04-F02-01` / `G-04-F03-01` stay **CLOSED**; no new guard-scope omission arose (the only unnamed red,
the `tests/f01` `node:` guard, was the one `DR-60` ruled on **before** QA ran — no `G-04-F05-01` needed).

## 4. Notes ruled (N-01 … N-06)

- **N-01 (strides week carries no targets) — ACCEPTED as delivered, not an AC violation → `B-04-14`.**
  `q-base-strides` is §4.1-verbatim and declares no `pace`, so the `Plan` model emits a 6 km quality
  session with zero `targets` and no stride structure. `Plan`/`PlannedSession` have no per-segment detail
  (Phase 02 DR-18), `parseTemplate`/`generatePlan` are outside F05's scope, and AC-F05-1 requires the
  §4.1 header verbatim — inventing a pace for the strides would change the delivered contract. Owner: the
  **Phase 9 plan-display** card (or a later planner card that widens the `Plan` shape), non-blocking.
- **N-02 (the 30 km peak is reached in week 18 and held to week 27) — NOT a defect, Appendix-B reading
  question → `B-04-15`.** The ramp is the card's own (`progression.long.startKm =
  max(longestRecentRunKm + 1, 10)` → 13 for the Appendix A profile, `peakKm 30`, `stepKm 1`), i.e. §4.1
  verbatim: week 18 = 13 + 17, arithmetically forced. Appendix B's "peak around week 24" cannot be
  reached without changing `stepKm`/`peakKm`, which is a **card change**, not a delivery defect, and the
  +10 % rule bounds weekly volume rather than the long-run segment (the week-18 share warning
  `long_run_share_above_limit` fires, which is the contracted signal). Owner: the **owner at the Phase 04
  review** / a later template-data card.
- **N-03 (the week after the half-marathon test carries the 30 km long run) — NOT a defect → `B-04-16`.**
  No AC covers the week after a race test; Appendix B trims only the Saturday quality volume, and the F04
  generator's only scaling axis is the recovery week (every 4th). Adding a post-test rule is a
  **generation-rule** change (`generatePlan`, closed at F04/DR-59) or a template-shape decision — neither
  is F05's. Same class as `B-04-13`; owner: the **Phase 8 rule engine** (race/test handling) with
  `B-04-13`.
- **N-04 (`B-04-12` / `B-04-13` still open) — CONFIRMED as recorded.** `B-04-13` is now measured
  post-amendment: the race-week Sunday carries a generated **6 km** session on `2027-06-20` (no longer
  30 km), so the backlog row's wording stands unchanged.
- **N-05 (the snapshot is a 75 222-byte regression lock) — ACCEPTED; standing rule for F06/F07.** The
  snapshot is a QA-owned regression lock generated **after** reading the delivered (post-DR-60 B) output,
  never to make a red go away. Any later Phase 4 feature that legitimately changes `generatePlan` output
  must **regenerate it with the reason recorded in that feature's gate** and report before → after; F06
  (`diffPlans`/`rebaselinePlan`) is expected to be **output-neutral for `generatePlan`**, so a snapshot
  change in F06 is a finding, not a formality. QA re-verified byte-identity across 3 runs.
- **N-06 (the CSV is invisible to `pnpm format:check`) — ACCEPTED, no action.** Prettier has no CSV
  parser, so directory expansion skips it exactly as it skips any non-source file; the CSV is pinned
  instead by the 12 colocated dev tests (header/row/cell, LF, no quoting) and the QA `f05-csv-parity`
  suite. Recorded as a clause on `B-04-06` for a later CSV-format/import-export card. Nothing lowered: the
  JSON half **is** Prettier-clean.

**Dev-report form, accepted:** the delivery-time `## Files Changed` section still names the **11**-session
shape; the card ordered an **appended** `## Card Correction 1 (DR-60)` section, which carries the
authoritative before → after (13 sessions, 4 573 B / 896 B, 12 colocated tests) — the header section is the
point-in-time record, not drift.

## 5. Evidence integrity

- Dev-report claims reproduced: the corrected JSON/CSV sizes and row counts, `src` **13**, surface **7**,
  one `node:` importer, planner **7 files / 371 tests**, and the two **expected** red groups (the 12
  phase-04 pins + `tests/f01` 76/78) which QA then cleared under the authorised edits.
- No `tests/**` edit by the developer at any point (verified: the developer's `git status` shows only
  `templates/` and `builtin-template.test.ts` as new).
- No production module changed in F05 (`parse-template.ts`, `generate-plan.ts`, `config.ts`, `index.ts`
  untouched): the feature ships **data** plus one test.

## 6. Commit, fresh-clone note, and the one-clone rule (`B-04-17`)

F05 is **uncommitted** (HEAD `88e660d` = `phase-04: generate plan [F04]`; the new
`templates/**`, `packages/planner/src/builtin-template.test.ts`, `packages/planner/src/index.test.ts`
untouched, `tests/phase-04/f05-builtin-template/**` and the seven QA pin files are working-tree only).
QA's Environment line reads **clean clone: no**, so **the F05 commit + fresh-clone re-check are
AUTHORIZED** as `B-04-17`: commit `phase-04: built-in marathon template and owner snapshot [F05]`,
**explicit paths only, never `git add -A`** (`apps/web/.vite/`, `.openidea/` and the pre-existing
`.commandcode/taste/taste.md` modification stay out) —
`templates/marathon-2day-v1.json`, `templates/marathon-2day-v1.csv`,
`packages/planner/src/builtin-template.test.ts`, `tests/f01/workspace-contract.test.mjs`, the six edited
`tests/phase-04/f01…f04/**` pin files, `tests/phase-04/f05-builtin-template/**` (incl.
`owner-plan.snapshot.json`), the F05 reports and the PM doc updates.

**One clone at that HEAD closes the whole outstanding commit/clone group** — `B-04-01`, `B-04-02` (clone
half), `B-04-03`, `B-04-04` (clone half), `B-04-07`, `B-04-10` **and** `B-04-17` — because each item's
closure condition is "commit present **and** the regression re-check matches". **Those earlier rows'
per-feature expected numbers are superseded** by the F05-era numbers below (a clone must not be failed
against the stale F01/F02/F03/F04 expectations): clone `git status --porcelain` empty before and after;
install 0; lint 0; format 0; `pnpm typecheck` **8** `Done`; `pnpm test` **62 files / 1856 tests** ×4
`NODE_ENV` (planner **7 / 371**); `pnpm build` = pinned baseline; `pnpm test:e2e` 0; `tests/f01` **78/78**
(exact flat **13**-file planner `src`, runtime surface **7** names), `tests/f02` 38/38, `tests/f03…f07`
**398/398** sequential → Phase 01 **514/514**, `tests/f04` **121/121**, `tests/f05` **89/89**;
`tests/phase-02` `node --test` **265/265** zero `not ok` + isolated Vitest **47 / 2371**; isolated Phase 03
**44 / 742** + `node --test` **71 suites / 207 tests** zero `not ok`; isolated phase-04 runner **39 files /
927 tests** ×3, zero `not ok` lines anywhere.

## 7. Nothing weakened at this gate

No code, test, config or git write by PM. No AC, tolerance, threshold, pace-token rule, size rule, CSV
dialect rule, warning code or guardrail changed. No `OWNER_APPROVED.md` for Phase 04, nothing merged, no
milestone tag (`m1-ready` is only eligible after Phase 11 owner approval). F01–F04 do not reopen.
