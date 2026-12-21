# F05 Developer Report

## Task

F05 — the built-in `marathon-2day-v1` template as a shipped data pair (`templates/marathon-2day-v1.json`
+ `templates/marathon-2day-v1.csv`) expressing `COACH_APP_BUILD_PLAN_V2.md` Appendix B in **relative**
terms only, plus the developer-side test that reads both files through the F03 trust boundary. The
owner 30-week snapshot itself is QA-owned (REQ-F05-7) and was **not** written here.

## Files Changed

- `templates/marathon-2day-v1.json` — new (4 180 bytes, 142 lines, ≤ 16 KB, 2-space indent, LF,
  trailing newline, no control character, no absolute date, no numeric pace). The §4.1 header
  verbatim (`schemaVersion 1`, `id`, `name`, `author: "owner"`, `target.distance_m 42195`,
  `runsPerWeek 2`, `weeks 20/30/40`, the six constraints `10 / 0.6 / 4 / 0.7 / 30 / 3`, `weekPattern`
  sat/sun + mon/wed/thu, phases `0.50 / 0.35 / 0.10 / 0.05`, progression long
  `max(longestRecentRunKm + 1, 10)` → 30 step 1 and quality 6 → 14) and **11 sessions** expressing
  Appendix B (base strides · base tempo · base long · build tempo · build cruise · build long · peak
  race-pace · peak long · peak long marathon finish · taper sharp · taper long), plus the
  `fraction:0.55` half-marathon test.
- `templates/marathon-2day-v1.csv` — new (782 bytes, 12 lines: the exact `week,day,kind,distance_km,
  segments` header + one row per template session, LF only, no comment line, no quoting).
- `packages/planner/src/builtin-template.test.ts` — new (396 lines, 10 colocated tests). The **only**
  file under `packages/planner/src` that imports `node:` (`node:fs`); paths resolve from
  `import.meta.url`, never `process.cwd()`.
- `docs/reports/phase-04/features/F05-builtin-marathon-template-dev-report.md` — this report.

Nothing else changed: `packages/planner/src` is exactly **13** files (12 → 13, `builtin-template.test.ts`
only, no new module), the planner runtime surface stays **7** names (no new export), and no
`packages/shared`, `packages/fitness`, `packages/planner/{package.json,tsconfig.json}`,
`pnpm-lock.yaml`, root config, app, spec or `tests/**` file was touched. `git status --porcelain`:
`?? templates/`, `?? packages/planner/src/builtin-template.test.ts` (plus the pre-existing
`.commandcode/taste/taste.md` modification and the untracked `.openidea/`).

## How To Run

```sh
# root gates (all measured below)
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test                                   # x4 NODE_ENV
pnpm format:check
pnpm build

# focused: the planner project (seven files, incl. the new one)
pnpm vitest run --config vitest.config.ts packages/planner

# the two shipped files only
pnpm vitest run --config vitest.config.ts packages/planner/src/builtin-template.test.ts

# isolated QA runners (measured for the hand-off, not edited)
pnpm vitest run --config tests/phase-04/vitest.config.ts
node --test tests/f01/*.test.mjs
node --test tests/f04/*.test.mjs
pnpm vitest run --config tests/phase-02/vitest.config.ts
pnpm vitest run --config tests/phase-03/vitest.config.ts
```

## Tests Added

`packages/planner/src/builtin-template.test.ts` — 10 cases:

- **JSON parse + exact header** (AC-F05-1): `parseTemplate(jsonText)` returns a `Template` with zero
  issues and the exact contracted `schemaVersion`/`id`/`name`/`author`/`target`/`runsPerWeek`/`weeks`/
  six `constraints`/`weekPattern`/four `phases`/both `progression` values.
- **§4.1 sessions verbatim** (REQ-F05-1): `q-base-strides`, `q-base-tempo`, `l-easy`, `l-mp-finish`
  deep-equal the build plan §4.1 example.
- **Tests list** (AC-F05-3): exactly `{ week: 'fraction:0.55', kind: 'race', distance_m: 21097,
  label: 'Half marathon test' }` — the week-1 5K time trial is generated, not listed.
- **Appendix B expression** (AC-F05-2): a quality session and an easy long session in every phase;
  every long session `kind: "long"` with `easy_slow` on its first segment; long tokens include
  `progress` and `progress-8`; the peak finish is `{ marathon, 8 km, goal }`; base = strides + short
  tempo (`q-base-strides`, `q-base-tempo`), build reaches `threshold` and a `cruise` segment, peak
  reaches both `marathon` and `goal`, taper quality is fixed-distance, shorter than
  `progression.quality.startKm` (4 km vs 6 km).
- **F02 grammar only** (REQ-F05-2): every `pace` cell parses through `parsePaceToken` and its base is
  one of the eight `PLANNER_LIMITS.paceTokens`; every `distanceKm` is a positive number or matches
  `fill` / `progress` / `progress-<N>` (`N` 1-200); the only parenthesised string in the whole
  document is `max(longestRecentRunKm + 1, 10)` (no `eval`-like text).
- **File hygiene** (REQ-F05-4): ≤ 16 KB, trailing newline, no CR, no control character besides LF, no
  `YYYY-MM-DD` date, no markup/URL, every line indented by an even number of spaces (2-space indent).
- **CSV round trip** (AC-F05-4): `parseTemplate(csvText, { format: 'csv', header })` with the header
  built from the JSON template yields **the same ordered phase/slot/kind/pace-token signature** as the
  JSON session list, ids `csv-1 … csv-11`.
- **CSV parity** (REQ-F05-5): the CSV-side header keeps the JSON `phases`, `weekPattern` and `tests`,
  the row phases are in JSON order.
- **CSV format** (REQ-F05-5/REQ-F05-4): LF only, no control character, no absolute date, line 1 is
  exactly `week,day,kind,distance_km,segments`, no `#` comment, no `"` quoting, row count =
  sessions + 1, every row has exactly 5 cells.
- **Directory** (AC-F05-8): `templates/` contains exactly `marathon-2day-v1.csv` and
  `marathon-2day-v1.json`.

## Commands Run

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (0) | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 496ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (0) | `> eslint .` (no findings) |
| `pnpm typecheck` | PASS (0) | **8** `Done` lines (`apps/api`, `apps/web`, `packages/{agent,coach-engine,shared,storage,fitness,planner}` → `packages/planner typecheck: Done`) |
| `pnpm test` (`NODE_ENV` unset) | PASS | `Test Files  62 passed (62)` / `Tests  1854 passed (1854)` |
| `pnpm test` (`NODE_ENV=development`) | PASS | `Test Files  62 passed (62)` / `Tests  1854 passed (1854)` |
| `pnpm test` (`NODE_ENV=test`) | PASS | `Test Files  62 passed (62)` / `Tests  1854 passed (1854)` |
| `pnpm test` (`NODE_ENV=production`) | PASS | `Test Files  62 passed (62)` / `Tests  1854 passed (1854)` |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` — includes `templates/marathon-2day-v1.json` (the CSV has no Prettier parser, so directory expansion skips it, as before) |
| `pnpm build` | PASS — pinned baseline | `dist/index.html 0.57 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache 7 entries (347.71 KiB)` / `Done` (identical to the F04 baseline) |
| `pnpm vitest run --config vitest.config.ts packages/planner` | PASS | `Test Files  7 passed (7)` / `Tests  369 passed (369)` — config 15, expression 126, generate-plan 77, index 9, pace-token 73, parse-template 59, **builtin-template 10** |
| the same, `builtin-template.test.ts` alone | PASS | `✓ src/builtin-template.test.ts (10 tests) 30ms` |
| cwd-independence probe: `vitest run --config <scratchpad>/vitest.planner.config.mjs` with **cwd outside the repository** | PASS | `✓ src/builtin-template.test.ts (10 tests) 30ms` / `Tests  10 passed (10)` — the `import.meta.url` path resolution holds from any working directory (AC-F05-7) |
| owner-plan smoke (Appendix A profile + this template + `now = '2026-11-23'`, via `generatePlan`) | PASS | `weeks 30 version 1 templateId marathon-2day-v1` / `planSchema ok: true` / `warnings [{"code":"stale_fitness",…,"weekNo":1},{"code":"long_run_share_above_limit",…,"weekNo":18}]` |
| `pnpm vitest run --config tests/phase-04/vitest.config.ts` (isolated) | **12 QA-owned pin reds (Known Gaps 1)** | `Test Files  6 failed \| 28 passed (34)` / `Tests  12 failed \| 825 passed (837)` |
| `node --test tests/f01/*.test.mjs` | **2 QA-owned pin reds (Known Gaps 1-2)** | `# tests 78` / `# pass 76` / `# fail 2`, two `not ok` |
| `node --test tests/f04/*.test.mjs` | PASS | `# tests 121` / `# pass 121` / `# fail 0` |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` (isolated) | PASS | `Test Files  47 passed (47)` / `Tests  2371 passed (2371)` |
| `pnpm vitest run --config tests/phase-03/vitest.config.ts` (isolated) | PASS | `Test Files  44 passed (44)` / `Tests  742 passed (742)` |
| `grep -rn "from 'node:" packages/planner/src` | 1 hit, the test file | `builtin-template.test.ts:1:import { readdirSync, readFileSync } from 'node:fs';` |
| `grep -nE ':\s*any\b\|as\s+any\b\|as unknown as' packages/planner/src/builtin-template.test.ts` | PASS | no match (no `any`) |
| forbidden-token probe over both data files (`eval`, `Function`, `require(`, `import(`, `http(s)://`, `<`, `>`, `YYYY-MM-DD`) | PASS | no match; the only parenthesised text is `max(longestRecentRunKm + 1, 10)` |

**Owner-plan smoke, key rows as measured** (`now = '2026-11-23'`, race `2027-06-20`, VDOT 29.72 `stale`):

```text
w01 2026-11-23 base 18km     :: sat:quality/time_trial 5.0km [current_race=415] | sun:long/long 13.0km [easy_slow=526]
w04 2026-12-14 base/REC 14.7 :: sat:quality/quality 4.2km [easy_slow=520, threshold+5s=387] | sun:long 10.5km
w17 2027-03-15 build 36.3    :: sat:quality/race 21.1km [current_race=390] | sun:long 15.2km
w26 2027-05-17 peak 36       :: sat:quality/quality 6.0km [easy_slow=481, marathon=378, goal=341] | sun:long 30.0km [easy_slow=481, goal=341]
w28 2027-05-31 taper 34      :: sat:quality/quality 4.0km [easy_slow=478, goal=341] | sun:long 30.0km
w30 2027-06-14 taper 34      :: sat:quality/quality 4.0km [easy_slow=475, goal=341] | sun:long 30.0km (2027-06-20)
```

Facts QA can assert independently of the snapshot (all measured): `weeks.length === 30`,
`version === 1`, `templateId === 'marathon-2day-v1'`, `planSchema` valid, warnings exactly
`['stale_fitness', 'long_run_share_above_limit']` in that order (`weekNo` 1 and 18), recovery weeks
4/8/12/16/20/24, taper weeks 28-30, the half-marathon test in week 17 on the Saturday
(`roundHalfUp(0.55 × 30) = 17`), the week-1 5K time trial on 2026-11-28, the peak 8 km goal finish in
week 26, one Saturday quality-slot and one Sunday long-slot session in every week.

## Assumptions

1. **Session table (11 rows).** Appendix B is expressed as one or more sessions per `(phase, slot)`:
   `base` quality = `q-base-strides` (easy + 4 × 20 s strides) and `q-base-tempo` (1.5 km warm-up
   `easy_slow` + `progress` `threshold+5s` + 1.5 km cooldown); `base` long = `l-easy`; `build` quality
   = `q-build-tempo` (1.5 km warm-up + `progress` `threshold` + 1 km cooldown, i.e. a *longer* tempo
   than base) and `q-build-cruise` (1.5 km + `progress` `threshold` `count: 3` + 1.5 km, the cruise
   intervals); `build` long = `l-build-easy`; `peak` quality = `q-peak-racepace` (1.5 km warm-up +
   2 km `marathon` + `progress` `goal` + 1.5 km cooldown); `peak` long = `l-peak-easy` and
   `l-mp-finish` (§4.1 verbatim); `taper` quality = `q-taper-sharp` (1 km warm-up + 2 km `goal` +
   1 km cooldown = 4 km fixed, shorter than the 6 km quality target); `taper` long = `l-taper-easy`.
   Where a phase carries two sessions, `generatePlan`'s `phaseIndex % count` rotation (F04,
   `pickTemplateSession`) alternates them week by week inside that phase — that is the delivered
   behaviour, not a new rule.
2. **`progress`/`fill` mean "the rest of the slot target"** (the F04 resolution rule), so a quality
   session that names fixed warm-up/cooldown distances totals exactly the week's quality target
   (`1.5 + 3 + 1.5 = 6` km in base, `1.5 + 3.5 + 1 = 6` in build); the taper quality session
   deliberately names no token at all, so it is shorter than the target (4 km), which is how the
   card's "taper quality = shorter volume" is expressed inside the existing template grammar.
3. **The `q-base-strides` session stays §4.1-verbatim, so it declares no `pace`** — and therefore no
   session targets. It also carries `count`/`seconds`, which the CSV cell grammar
   (`type[:distanceKm[:pace]]`) cannot express (Known Gaps 3); the CSV row keeps the same `type`s,
   the same kinds and the same (empty) pace tokens, as REQ-F05-6 and AC-F05-4 require.
4. **The long run in `taper` is the card's literal `progress` / `easy_slow` easy long run**
   (REQ-F05-2: "the long run is an easy long run (`progress`, `easy_slow`) in every phase"). It
   resolves to the held 30 km peak, so weeks 28-30 carry a 30 km Sunday long run and week 30's sits
   on the race date `2027-06-20`. I did **not** deviate, because REQ-F05-2 is explicit — but this is
   a plan-quality/safety question the PM should rule on **before** the snapshot is locked
   (Known Gaps 2, recommended default below).
5. **The CSV header is the caller's** (REQ-F03-6 / DR-50 A2): the test builds it from the JSON
   template minus `sessions`. Nothing template-specific is duplicated in the CSV, and no template id
   is encoded in the row ids (`csv-1 … csv-11`).
6. **The file-reading seam is test-only.** `node:fs` appears in exactly one `src` file (the new test),
   the package modules stay import-free of `node:` (checked above), and both files are read as UTF-8
   through `node:fs` with `new URL(..., import.meta.url)`, never `process.cwd()`.

## Known Gaps

1. **QA-owned point-in-time pins are red by design; nothing was edited (DR-55 class).** Measured with
   my delivered code in place:
   - the isolated phase-04 runner: **825 pass / 12 fail (837)** over `34` files. The 12:
     `f01-package-and-purity.test.ts` (exact `SRC_FILES` 12 → **13**; `PRODUCTION_MODULES`/
     `COLOCATED_TEST_FILES` split; the "only imports relative modules, `@coach/shared`,
     `@coach/fitness` and `vitest` in tests" arm; the "virtual probe" `readdirSync` arm),
     `f01-guard-bite.test.ts` ("baselines are green in the unmutated copy" — the baseline leg runs
     `tests/f01`, red until the `src` pin moves), `f02-scope-boundary.test.ts` (exact set 12 → **13**,
     `ALLOWED_PRODUCTION_PATHS` **+3**: the test file and the two `templates/` files, plus the
     "stays flat" arm), `f03-purity.test.ts` (12 → **13**), `f03-scope-boundary.test.ts` (12 → **13**,
     allowed paths +3), `f04-determinism-purity.test.ts` (12 → **13**),
     `f01-guard-bite` and the barrel/`RUNTIME_SURFACE` pins are **not** red (no new runtime export:
     the surface stays **7**).
     All are exact-set facts about `packages/planner/src`, i.e. DR-55 C(1)-(4) apply.
   - `tests/f01/workspace-contract.test.mjs`: **76/78**, two `not ok` — (a) the card's pre-authorized
     planner `src` **12 → 13** extension; (b) **new and not enumerated in the card**:
     "no module in src imports zod, a node builtin or a package outside the workspace links" now
     matches `builtin-template.test.ts must not import node:`.
2. **Two rulings are needed at the PM gate before QA locks the snapshot (no code change made):**
   - **(a) The `node:`-import guard of `tests/f01/workspace-contract.test.mjs`** (Known Gaps 1b) is
     not in the card's QA-only enumeration, yet AC-F05-8 itself says "nothing in
     `packages/planner/src` imports `node:fs` **outside the test file**", i.e. the contract intends
     exactly this exception. Required: a scoped, exact allowance for the single colocated test file
     (the F04 precedent: a named, additive extension), or, if the PM prefers no exception, a card
     amendment moving the `node:fs` read out of `packages/planner/src` — I did not touch the guard.
   - **(b) The `taper` long run.** As delivered it is `progress`/`easy_slow` (REQ-F05-2 verbatim),
     so the last four weeks carry 30 km Sunday long runs, the last of them on the race date
     (`2027-06-20` is the Sunday of week 30). Appendix B's "3-week taper" reads as reduced volume,
     but the F04 generator has no taper scaling (~only recovery weeks scale), so the template can
     only express a taper through its own distances. If the PM wants the taper expressed: **three**
     `taper` long sessions using relative tokens (`progress-16` / `progress-20` / `progress-24`
     → 14 / 10 / 6 km against the 30 km peak) rotate one per taper week and stay fully relative;
     that is a **card amendment** (REQ-F05-2 would then say "`progress` in base/build/peak and a
     relative reduction in taper"), not a silent edit — and the snapshot must be produced after it.
3. **The CSV cannot carry `count`/`seconds`** (REQ-F05-5's cell grammar is `type[:distanceKm[:pace]]`),
   so the strides repetition count (4 × 20 s) and the cruise `count: 3` exist in the JSON only. The
   CSV is otherwise the same session table: same order, same `phase`/`slot`/`kind`, same pace tokens.
   Documented here and in the test's `SessionSignature` comment so QA's AC-F05-4 comparison is
   apples-to-apples.
4. **The `fraction:0.55` test week is week 17, a `build` week**, so that week's Saturday is the
   half-marathon test instead of `q-build-cruise`/`q-build-tempo` (F04 drops the template quality
   session when the week carries a test). That is F04 behaviour and is not asserted as a template
   property.
5. **`templates/marathon-2day-v1.csv` is invisible to `pnpm format:check`** (Prettier has no CSV
   parser, so directory expansion skips it, exactly as it skipped every non-source file before). The
   JSON half is Prettier-clean; the CSV is pinned by the test's header/row/cell assertions instead.

## Safety-Critical Code To Review

- **The template is untrusted data** and passes through the F03 boundary: `parseTemplate` accepts the
  shipped JSON only after the strict shared schema, the 500-character/control-character rules, the
  pace grammar, the distance tokens and the expression grammar. No behaviour was added here — the
  feature ships **data** — but the data is now the input every later phase reads, so the two-sided
  guarantee matters: no expression beyond `max(...)`, no `eval`-like string, no numeric pace, no
  date, no URL, no markup, no personal or health data (the only profile reference is the variable
  name `longestRecentRunKm` inside the §4.1 expression).
- **Snapshot-locking risk (REQ-F05-7 / plan Risks).** QA's snapshot becomes the regression lock for
  generated per-week numbers. It must be produced **after** reading the delivered output, and the two
  open rulings above (Known Gaps 2a/2b) should be settled first, otherwise the lock freezes a
  `node:`-guard red and a 30 km race-week long run into the phase.
- **Hand-edit drift.** A hand edit to either data file without re-deriving the CSV/JSON pair fails
  `builtin-template.test.ts` on the signature comparison; a hand edit that changes distances or kinds
  is expected to fail QA's snapshot with a diff (the card's failure mode).
- **Purity drift.** The test file is the single intended `node:` seam; any future `node:` import in a
  package module is a purity breach (`AGENTS.md`, DR-49), and the F01/F02/F03/F04 purity scans remain
  the guards once their exact sets are extended.

## Card Correction 1 (DR-60)

**Ordered by PM as DR-60 B on 2026-12-17, before any QA round ran on F05 → F05's rework loop stays
0** (a PM requirement correction, not a rework: DR-41 F02-round-1 / DR-56 precedent). Applies the card's
amended **REQ-F05-2 / AC-F05-2** and the new **AC-F05-9** in the four allowed paths only. Known Gaps 2b
of the first delivery is thereby **closed**; Known Gaps 2a (the `tests/f01` `node:` allowance) stays a
QA-only edit under DR-60 A.

### Before → after

| Item | Before (first delivery) | After (this correction) |
|---|---|---|
| `taper` long sessions | **1** × `l-taper-easy`, `distanceKm: "progress"` | **3** × `l-taper-16` / `l-taper-20` / `l-taper-24` with `progress-16` / `progress-20` / `progress-24` |
| Resolved taper long runs (w28 / w29 / w30) | 30.0 / 30.0 / 30.0 km | **14.0 / 10.0 / 6.0 km** |
| Week 30 Sunday (race date `2027-06-20`) | 30.0 km | **6.0 km** |
| Taper `plannedKm` (w28 / w29 / w30) | 34.0 / 34.0 / 34.0 | **18.0 / 14.0 / 10.0** |
| Taper quality session | `q-taper-sharp`, fixed 4.0 km | unchanged (`q-taper-sharp`, fixed 4.0 km) |
| JSON sessions | 11 | **13** |
| CSV rows (excl. header) / lines | 11 / 12 | **13 / 14** |
| JSON bytes / CSV bytes | 4 180 / 782 | **4 573 / 896** (JSON still ≤ 16 KB) |
| Colocated tests | 10 (396 lines) | **12** (464 lines) |
| `packages/planner/src` files | 13 | **13** (unchanged) |
| Planner runtime surface | 7 names | **7** names (unchanged, no new export) |
| `node:` importers under `src` | 1 (`builtin-template.test.ts`) | **1** (same file) |

Unchanged by design: `base` / `build` / `peak` long sessions keep the bare `progress` (the peak finish
keeps `progress-8` + 8 km `goal`), one quality + one long session per phase, every pace token, every
constraint / `weekPattern` / phase fraction / `progression` value, the §4.1 example sessions, the
`fraction:0.55` half-marathon test, and all file-hygiene properties (2-space indent, LF, trailing
newline, no control character, no date, no markup/URL).

### The new taper sessions (JSON, verbatim)

```json
{ "id": "l-taper-16", "phase": "taper", "slot": "long", "kind": "long",
  "segments": [{ "type": "easy", "distanceKm": "progress-16", "pace": "easy_slow" }] },
{ "id": "l-taper-20", "phase": "taper", "slot": "long", "kind": "long",
  "segments": [{ "type": "easy", "distanceKm": "progress-20", "pace": "easy_slow" }] },
{ "id": "l-taper-24", "phase": "taper", "slot": "long", "kind": "long",
  "segments": [{ "type": "easy", "distanceKm": "progress-24", "pace": "easy_slow" }] }
```

CSV rows, replacing the single `taper,sun,long,progress,easy:progress:easy_slow` row in the same
position (after `taper,sat,quality,…`):

```text
taper,sun,long,progress-16,easy:progress-16:easy_slow
taper,sun,long,progress-20,easy:progress-20:easy_slow
taper,sun,long,progress-24,easy:progress-24:easy_slow
```

**Why this needs no new grammar and no code change:** `progress-<N>` with `N` in `1..200` is the F02/F03
distance-token grammar (`parse-template.ts` `MAX_DISTANCE_PROGRESS = 200`, `PROGRESS_COUNT_PATTERN`), and
`generate-plan.ts:1178` resolves it as `max(0.1, targetTenths − N × 10)`, so 30 − 16 / 20 / 24 = **14 /
10 / 6** km against the 30 km `progression.long.peakKm`. `pickTemplateSession` walks
`matching[phaseIndex % matching.length]`, and the three sessions are in template order, so taper weeks
28 / 29 / 30 (phase indices 0 / 1 / 2) take `progress-16` / `progress-20` / `progress-24` — 14 / 10 / 6 km,
strictly decreasing. `parse-template.ts` and `generate-plan.ts` were **not** touched.

### Test changes (`packages/planner/src/builtin-template.test.ts`)

1. New constant `TAPER_QUALITY_KM = 4` (AC-F05-9's "the taper quality session stays the fixed 4 km one").
2. `expresses Appendix B …`: the long-token comment now states the split (bare `progress` in
   `base`/`build`/`peak`, `progress-8` for the peak goal finish, relative offsets in `taper`) and the
   taper-volume assertion gained `expect(taperTotal).toBe(TAPER_QUALITY_KM)` next to the existing
   `taperTotal < progression.quality.startKm`. No existing assertion was removed or loosened.
3. **New** `reduces the taper long-run volume through three relative sessions (DR-60 B, AC-F05-9)`:
   exactly three `taper`/`long` sessions with ids `['l-taper-16','l-taper-20','l-taper-24']` and
   `distanceKm` `['progress-16','progress-20','progress-24']` **in rotation order**; each `kind: "long"`,
   exactly one segment, never the bare `progress`, first-segment pace `easy_slow`; every offset an
   integer in `1..200`, **strictly increasing** (so the resolved long run shrinks week by week) and
   smaller than the 30 km peak (the smallest resolved long run stays positive).
4. **New** (CSV block) `mirrors the three taper long-run rows of the JSON in the same order (DR-60 B)`:
   the three literal rows `['taper','sun','long','progress-16','easy:progress-16:easy_slow'] …` — the
   row cells, not only the parsed signature, so a CSV/JSON drift fails on the row itself.
5. The JSON ↔ CSV comparison is unchanged in shape and now spans **13** sessions
   (`signatureOf(csv)` deep-equals `signatureOf(json)`; CSV ids `csv-1 … csv-13`; the header/phase/row
   parity and the `lines.length === sessions.length + 1` (14) format test follow automatically).
   `SessionSignature` is untouched: the cell grammar still cannot carry `count`/`seconds` (**DR-60 C**,
   `B-04-12`).

### Re-measured owner plan, taper weeks (Appendix A profile + this template + `now = '2026-11-23'`)

```text
w28 2027-05-31 taper planned 18.0 :: sat:quality/quality 4.0km[easy_slow=478,goal=341] tpl:q-taper-sharp
                                   :: sun:long/long 14.0km[easy_slow=478] tpl:l-taper-16
w29 2027-06-07 taper planned 14.0 :: sat:quality/quality 4.0km[easy_slow=476,goal=341] tpl:q-taper-sharp
                                   :: sun:long/long 10.0km[easy_slow=476] tpl:l-taper-20
w30 2027-06-14 taper planned 10.0 :: sat:quality/quality 4.0km[easy_slow=475,goal=341] tpl:q-taper-sharp
                                   :: sun:long/long 6.0km[easy_slow=475] tpl:l-taper-24 (race date 2027-06-20)
```

Long runs **14.0 > 10.0 > 6.0 km**, `plannedKm` **18.0 > 14.0 > 10.0** (strictly decreasing), every
taper week below the last non-taper week (w27 = 36.0 km), week 30's Sunday session **6.0 km ≤ 6 km**, and
the taper quality session unchanged at 4.0 km — i.e. every clause of **AC-F05-9** as measured. Plan-level
facts are otherwise identical: `weeks.length === 30`, `version === 1`,
`templateId === 'marathon-2day-v1'`, `planSchema` valid, warnings exactly
`['stale_fitness' (weekNo 1), 'long_run_share_above_limit' (weekNo 18)]` in that order, recovery weeks
4/8/12/16/20/24, taper weeks 28-30, half-marathon test in week 17, week-1 5K time trial on
`2026-11-28`, peak 8 km `goal` finish in week 26.

### Commands re-run after the correction

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (0) | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 498ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (0) | `> eslint .` (no findings) |
| `pnpm typecheck` | PASS (0) | **8** `Done` lines (`apps/api`, `apps/web`, `packages/{agent,coach-engine,shared,storage,fitness,planner}` → `packages/planner typecheck: Done`) |
| `pnpm test` (`NODE_ENV` unset) | PASS | `Test Files  62 passed (62)` / `Tests  1856 passed (1856)` |
| `pnpm test` (`NODE_ENV=development`) | PASS | `Test Files  62 passed (62)` / `Tests  1856 passed (1856)` |
| `pnpm test` (`NODE_ENV=test`) | PASS | `Test Files  62 passed (62)` / `Tests  1856 passed (1856)` |
| `pnpm test` (`NODE_ENV=production`) | PASS | `Test Files  62 passed (62)` / `Tests  1856 passed (1856)` |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` (incl. the regenerated `templates/marathon-2day-v1.json`; the CSV has no Prettier parser, as before) |
| `pnpm build` | PASS — pinned baseline | `dist/index.html 0.57 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache 7 entries (347.71 KiB)` / `Done` (identical to the F04/F05 baselines) |
| `pnpm vitest run --config vitest.config.ts packages/planner` | PASS | `Test Files  7 passed (7)` / `Tests  371 passed (371)` (was 369, **+2** new colocated tests) |
| the same, `builtin-template.test.ts` alone | PASS | `✓ src/builtin-template.test.ts (12 tests) 37ms` |
| cwd-independence probe (scratchpad config, cwd = scratchpad, **outside the repository**) | PASS | `✓ packages/planner/src/builtin-template.test.ts (12 tests) 29ms` / `Tests  12 passed (12)` — `import.meta.url` path resolution holds (AC-F05-7) |
| owner-plan smoke (Appendix A profile + this template + `now = '2026-11-23'`, via `generatePlan`) | PASS | `weeks 30 version 1 templateId marathon-2day-v1 schemaOk true` / warnings `stale_fitness` (w1) + `long_run_share_above_limit` (w18) / taper longs **14 / 10 / 6 km**, `plannedKm` **18 / 14 / 10** |
| `pnpm vitest run --config tests/phase-04/vitest.config.ts` (isolated) | **12 QA-owned pin reds — identical set to the first delivery (Known Gaps 1)** | `Test Files  6 failed \| 28 passed (34)` / `Tests  12 failed \| 825 passed (837)` — same 12 names (`f01-package-and-purity` ×4, `f01-guard-bite` ×1, `f02-scope-boundary` ×3, `f03-purity` ×1, `f03-scope-boundary` ×2, `f04-determinism-purity` ×1; all "exact twelve-file `src` set" / `ALLOWED_PRODUCTION_PATHS` / `node:`-arm facts) |
| `node --test tests/f01/*.test.mjs` | **2 QA-owned pin reds — identical (Known Gaps 1-2)** | `# tests 78` / `# pass 76` / `# fail 2` |
| `node --test tests/f04/*.test.mjs` | PASS | `# tests 121` / `# pass 121` / `# fail 0` |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` (isolated) | PASS | `Test Files  47 passed (47)` / `Tests  2371 passed (2371)` |
| `pnpm vitest run --config tests/phase-03/vitest.config.ts` (isolated) | PASS | `Test Files  44 passed (44)` / `Tests  742 passed (742)` |
| `ls packages/planner/src \| wc -l` | **13** (unchanged) | `builtin-template.test.ts config.test.ts config.ts expression.test.ts expression.ts generate-plan.test.ts generate-plan.ts index.test.ts index.ts pace-token.test.ts pace-token.ts parse-template.test.ts parse-template.ts` |
| `grep -rn "from 'node:" packages/planner/src` | 1 hit (the same test file) | `builtin-template.test.ts:1:import { readdirSync, readFileSync } from 'node:fs';` |
| `grep -nE ':\s*any\b\|as\s+any\b\|as unknown as\|process\.cwd' packages/planner/src/builtin-template.test.ts` | PASS | one match, the doc comment line ("never `process.cwd()`"); no `any`, no `as unknown as` |
| `git status --porcelain` | expected scope | `?? templates/`, `?? packages/planner/src/builtin-template.test.ts`, `?? …F05-…-dev-report.md` (plus the pre-existing `.commandcode/taste/taste.md` modification, PM-owned `docs/reports`/`memory-bank` edits and the untracked `.openidea/`) — **no** `packages/planner/src` module, config, lockfile or `tests/**` change by me |

### Notes / assumptions for the correction

1. **Session ids.** The card names the tokens but not the ids; I used `l-taper-16` / `l-taper-20` /
   `l-taper-24` (mirroring the existing `l-<phase>-<qualifier>` pattern) and kept them in the JSON in
   rotation order, which is what makes w28 / w29 / w30 resolve 14 / 10 / 6 km. Reordering those three
   sessions changes the weeks' values — the colocated test pins the order explicitly.
2. **Week 30's Sunday is still a generated 6 km session on the race date** `2027-06-20` (no longer 30 km).
   Modelling race day as a race instead of a training session is PM's `B-04-13` (Phase 8/9), explicitly
   not part of this correction.
3. **No AC, threshold or tolerance was changed**, and nothing was weakened: AC-F05-9 asserts strictly
   more than the retired `progress` taper. AC-F05-1 / 3 / 4 / 5 / 6 / 7 / 8 and every CSV dialect and
   size rule are byte-unchanged; the two added tests only add coverage.
4. **Known Gaps 1 stays QA's.** The 12 phase-04 pin reds and the 2 `tests/f01` reds are the same
   point-in-time facts as before this correction (DR-55 / DR-51 / DR-60 A); I did not touch `tests/**`.
   The owner snapshot (REQ-F05-7) must be locked by QA on this corrected output — the taper rows above
   are the values it should contain, and a pre-correction bare-`progress` taper (30 km) is the negative
   control AC-F05-9 requires.
5. **`templates/marathon-2day-v1.csv` is still invisible to `pnpm format:check`** (no Prettier CSV
   parser); its rows are pinned by the colocated test instead.
6. **Safety.** The taper fix removes a 30 km long run from the last three weeks (including the
   race-week Sunday), which is the plan-quality/safety defect DR-60 B describes; it is expressed only
   through existing F02/F03 grammar, so the trust boundary, the purity surface and the runtime API are
   unchanged.
