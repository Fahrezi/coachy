# Phase 04 Report — Template engine and plan generator (`packages/planner`)

## Summary

Phase 04 replaces the `packages/planner` placeholder with the pure plan engine the rest of M1
consumes, and (via `B-03-01`) refreshes `README.md` for the two packages that became real.

Delivered — `packages/planner` is a real, **pure, dependency-free-of-anything-external** TypeScript
package linked only to `@coach/shared` + `@coach/fitness` (`workspace:*`; no `zod` declaration, no new
external dependency), exactly **17** flat `src` files (9 of them colocated Vitest suites) and a barrel
runtime surface of exactly **9** names — `PLANNER_LIMITS`, `parsePaceToken`, `parseExpression`,
`evaluateExpression`, `TemplateValidationError`, `parseTemplate`, `generatePlan`, `diffPlans`,
`rebaselinePlan`:

- `src/config.ts` — deep-frozen `PLANNER_LIMITS` with exactly the **10** contracted keys
  (`maxTemplateBytes` 262 144, `maxStringLength` 500, `maxExpressionDepth` 8, pace-offset ceiling
  600, the eight §4.1 pace tokens, the three named functions, four expression variables, three
  distance tokens, four warning codes, four phases).
- `src/pace-token.ts` — one anchored regex for `<token>[+−<N>s]`; the eight tokens with a signed
  offset `1…600 s`; `null` for everything else (never throws, never coerces).
- `src/expression.ts` — hand-written recursive-descent parser for `max`/`min`/`round` over a **closed
  six-variant** AST (DR-53 D), 500-char and depth-8 limits, **no `eval`/`Function`/dynamic `RegExp`,
  zero imports**; a `typeof`-first evaluator with **no precedence logic** that fails closed with
  `RangeError`.
- `src/parse-template.ts` — `parseTemplate(json | csv)`: validation through the shared zod schemas,
  unknown fields rejected at every level, > 256 KB / > 500-char strings rejected, control characters
  **rejected, never stripped** (`B-02-08` Phase 4 half), CSV parsed against a caller-supplied header
  with the `distance_km` cell validated **unconditionally** (rework 1, `AC-F03-12`).
- `src/generate-plan.ts` — `generatePlan(template, profile, goal, vdotInfo, now)` → `Plan` +
  warnings: start = next Monday, whole weeks to the race, 30 weeks for the owner; Saturday quality /
  Sunday long in every week; the +10 % weekly-volume cap with the documented carve-outs; recovery
  every fourth week at ×0.7; 3-week taper; paces from the current VDOT blended toward the goal
  (capped at `FITNESS_CONFIG.realisticMaxRate`); stale-fitness week-1 5K time trial; half test at
  `fraction:0.55`; strength Mon A / Wed B / Thu C; four warning codes; deterministic `inputHash` and
  ULIDs.
- `src/diff.ts` / `src/rebaseline.ts` — `diffPlans(a, b)` and `rebaselinePlan(plan, newVdot, now)`:
  **past weeks frozen byte-identical** (`startDate <= now`), future weeks re-priced from
  `trainingPaces(newVdot)`, `version + 1`, `updatedAt` from `now`, every other envelope field
  verbatim, `diff` computed before apply.
- `templates/marathon-2day-v1.json` (**4 573 B**, §4.1 header verbatim + 13 sessions) and
  `templates/marathon-2day-v1.csv` (**896 B**, header + 13 rows, LF, comma-free cells) — the built-in
  30-week marathon template, plus the QA-owned owner snapshot
  (`tests/phase-04/f05-builtin-template/owner-plan.snapshot.json`, **75 222 B**).
- `README.md` — one refresh (`30 9`, 7 hunks) in the three permitted regions: summary (two real
  packages + `templates/`, derived placeholder count 2), workspace layout, and "What exists after
  Phase 4 — and what does not exist yet".

No UI, no storage, no network, no AI, no secrets, no root-config change, no new dependency. Every
Phase 4 output is a pure function of its inputs: identical bytes on every host timezone and every
`NODE_ENV` (measured).

Phase record: branch `phase-04-planner` at **`e0862d4`** (`phase-04: README Phase 4 refresh [F07]`);
seven Phase 04 commits `c8931d9` F01 · `5ddd74f` F02 · `8fdb9b8` F03 · `88e660d` F04 · `cef4551` F05 ·
`bbdb127` F06 · `e0862d4` F07 (range `f5de866..e0862d4` = **123 files, +38 749 / −77`);
**7/7 feature gates ACCEPT** (F03 and F04 closed at rework loop 1, the rest at loop 0);
**QA full phase regression PASS with 0 defects**. Decision records **DR-49 … DR-64**; plan
`docs/reports/phase-04/plan.md`; state `docs/reports/phase-04/state.md` (`awaiting_owner`); QA
regression `docs/reports/phase-04/phase-regression-report.md`.

## Features Accepted

| Feature | Gate | Evidence |
|---|---|---|
| F01 — `packages/planner` skeleton, workspace links, additive `exports` keys, `PLANNER_LIMITS` | **ACCEPT** (rework loop 0) — `features/F01-planner-skeleton-and-workspace-links-gate.md` | QA **PASS WITH NOTES**, 0 blocker / 0 major, 1 minor **pre-existing PM-doc** `D-04-F01-01` (resolved PM-doc-side, no guard adaptation), **AC-F01-1 … AC-F01-8 PASS**. `pnpm install --frozen-lockfile` 0 (planner importer = the two `link:` entries, lockfile committed); manifest = exactly the two workspace links, no dev/peer/optional, no `zod`; one additive `"exports": {".": "./src/index.ts"}` per dependency-free package; `PLANNER_LIMITS` = 10 keys, frozen at every level with throwing write probes; `pnpm typecheck` **8** `Done`; `tests/f01` **78/78**, `tests/f04` 121/121, Phase 02 guards 265/265; seven guard-bite mutations fail closed. Four pre-authorized QA guard adaptations confirmed in writing (DR-52 D). DR-52 |
| F02 — pace-token grammar + named-function expression parser | **ACCEPT** (rework loop 0) — `features/F02-pace-tokens-and-expressions-gate.md` | QA **PASS WITH NOTES**, 0 blocker / 0 major, 1 minor **pre-existing QA-owned** guard overreach `D-04-F02-1` (fixed QA-only by DR-54, no rework), **AC-F02-1 … AC-F02-8 PASS**. 32 exact token/offset cases + a ~73-entry invalid matrix (casts, control characters, `+0s`/`+601s`/`+1.5s`, script payloads) → `null`, no throw; AST pinned by exact `toStrictEqual` over the closed six-variant union, `2 + 3 * 4` = 14 through structure alone; ~100-entry hostile source matrix rejected, `globalThis.__pwned` stays `undefined`; `RangeError` (never `TypeError`) incl. 20 malformed `binary` casts; 14 planted-code purity bite controls. F02 QA **6 files / 281 tests ×3, 0 flakes**; `pnpm test` **59 files / 1704 tests** ×4 `NODE_ENV`. DR-53 (pre-QA), DR-54 |
| F03 — `parseTemplate(json \| csv)` | **ACCEPT at rework loop 1 (round 2)** — `features/F03-parse-template-gate.md` | Round 1 was **SEND BACK** on `D-04-F03-1` (DR-56): the CSV `distance_km` cell was validated only when used, so an off-grammar token / control character / empty cell was silently dropped. Rework 1 (**R-01**) validated it **unconditionally** in `buildCsvSession` before `buildCsvSegments` via the new module-private `parseRowDistanceCell`, reusing the REQ-F03-5 predicate (no second regex, no re-declared vocabulary, no new import, `src` stays 10 / surface 6). Round 2: QA **PASS WITH NOTES**, 0 blocker / 0 major / **0 open F03 minor**, **AC-F03-1 … AC-F03-12 PASS**, **`D-04-F03-1` CLOSED** — QA's round-1 red test flipped PASS **unedited** (mtime proof) and **fails** on a scratchpad copy with the round-0 fail-open restored (24 AC-F03-12 cases red). 1 issue per bad row at `row <n>` with a fixed message, nothing stripped, mapping rule unchanged. F03 QA **12 files / 281 tests**; `pnpm test` **60 files / 1765 tests** ×4 `NODE_ENV`. **`B-02-08` Phase 4 half CLOSED.** DR-56, DR-57 |
| F04 — `generatePlan` + the four warnings | **ACCEPT at rework loop 1 (round 2)** — `features/F04-generate-plan-gate.md` §R2 | Round 1 was **SEND BACK** (QA **FAIL**, 0 blocker / **2 major**) on `D-04-F04-1` (a recovery week re-derived its own phase's targets, re-introduced a quality slot the previous week did not deliver and accumulated rounding — **277** of 500 grid cases) and `D-04-F04-2` (a template-declared fixed 26 km test bypassed the +10 % cap: 23.0 → 44.0 km, +91 %). Rulings **R-01** (base = the previous non-recovery week's delivered template-derived distance; fixed test/TT excluded; `≤ 0.11 km`; week-level reconciliation) and **R-02** (exception **(c)** with (c1) `plannedKm − fixedTestKm ≤ cap × prev + 0.11` and (c2) `plannedKm ≤ cap × prev + fixedTestKm + 0.11`, plus shrink-to-floor), card amended **additively** (new AC-F04-13 / AC-F04-14; factor, 0.11 km tolerance, 0.1 km floors, the two original exceptions and the four warning codes unchanged). Round 2: QA **PASS WITH NOTES**, 0 blocker / 0 major, **AC-F04-1 … AC-F04-14 PASS**, both majors **CLOSED** (three reds PASS **unedited**, 277 → **0** violations, week 2 **6.5** / week 18 **7.6**, 26 km fixture week 6 = **26.1**, pins unmoved: week 1 = 18.0, week 4 = 14.7, week-17 long 15.2); `D-04-F04-3` closed as a **card clarification** → `B-04-11`. F04 suite **11 files / 217 tests** ×3; phase-04 runner **34 / 837** green ×3; `pnpm test` **61 files / 1844 tests** ×4 `NODE_ENV`. **`B-02-10`** (no `Plan.version` ceiling) and **`B-03-11`** (non-degenerate `volumeReadiness` seeding, brand-new runner included) **discharged**. DR-58, DR-59 |
| F05 — built-in `marathon-2day-v1` template (JSON + CSV) + owner snapshot | **ACCEPT** (rework loop 0) — `features/F05-builtin-marathon-template-gate.md` | QA **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor** — the delivery had **no defect**; its only defect was the card's own, corrected **before** any QA round by `DR-60 B` (taper long runs `progress-16/20/24` → **14 / 10 / 6** km, `plannedKm` **18 / 14 / 10**, week-30 Sunday **6 km** on the race date, new **AC-F05-9**), so the loop stayed 0. **AC-F05-1 … AC-F05-9 PASS**: header deep-equals §4.1, 4 573 B ≤ 16 KB, LF only, no control characters; every pace cell re-parses and no absolute date/numeric pace appears; exactly one test at `fraction:0.55` / 21 097 m; CSV → the same 13 sessions in phase order; the owner snapshot (`now = '2026-11-23'`, Appendix A) is 30 weeks, `planSchema`-valid, warnings `['stale_fitness','long_run_share_above_limit']`, byte-identical ×3; `node:fs` is the **only** `node:` import in the package and only in the colocated test (`DR-60 A` allowance landed exactly as authorized, PM-read); taper long runs 14.0 / 10.0 / 6.0 km decreasing. phase-04 runner **39 / 927** green ×3; `pnpm test` **62 files / 1856 tests** ×4 `NODE_ENV`. DR-60, DR-61 |
| F06 — `diffPlans` + `rebaselinePlan` | **ACCEPT** (rework loop 0) — `features/F06-diff-and-rebaseline-gate.md` | QA **PASS WITH NOTES**, 0 blocker / 0 major, 1 minor **pre-existing QA-owned** F01 arm `D-04-F06-1` → `B-04-19` (not F06 code), **AC-F06-1 … AC-F06-10 PASS**. `src` **13 → 17**, runtime surface **7 → 9**, `generate-plan.ts` untouched so `generatePlan` is **output-neutral** and the F05 snapshot was **not** regenerated (`f05-owner-snapshot` 22/22). **Frozen past proven** at the mid-plan, week-start, ±1-day, all-future and all-past boundaries **and on the real owner plan** (17 of 30 weeks byte-identical, `changedWeeks` exactly `18…30`); only paces move, `goal`/`current_race` byte-equal; three delivered-code mutants killed (`<=` → `<`, dropped version bump, dropped label offset; restored copy 156/156). F06 suite **8 files / 156 tests ×3, zero flakes**; `pnpm test` **64 files / 1951 tests** ×4 `NODE_ENV` (planner **9 / 466**). DR-62 |
| F07 — `README.md` Phase 4 refresh (`B-03-01`) | **ACCEPT** (rework loop 0) — `features/F07-readme-phase4-refresh-gate.md` | QA **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **AC-F07-1 … AC-F07-8 PASS**, no rework round consumed. `README.md` only (`30 9`, 7 hunks) in the three permitted regions; capability claims match the delivered surface (PM-read: planner `src` **17**, barrel **9** — nothing overstated). The three Phase 02 F11 validators were adapted **QA-only, scoping-only and stricter** with positive pinning (derived placeholder inventory, exact remaining-line `deepEqual` + exactly two `templates/` lines, derived later range, required missing list, non-empty does-not-exist block, every Phase 1 bullet verbatim, five other validators + seven helpers byte-identical, 12 negative controls kept); `tests/f07` **56/56** byte-untouched. F07 QA suite **15/15**; adapted F11 **19/19 ×3** zero `not ok`. **`B-03-01` CLOSED.** DR-63 |

Feature gate totals: **7/7 ACCEPT**, **0 blocker / 0 major / 0 minor open**; rework loops spent and
closed: **F03 1/3**, **F04 1/3**; F01, F02, F05, F06, F07 at loop 0. `D-04-F01-01` resolved
PM-doc-side, `D-04-F02-1` fixed QA-only (not a rework), `D-04-F03-1` / `D-04-F04-1` / `D-04-F04-2`
closed in rework, `D-04-F03-2` / `D-04-F06-1` backlogged as pre-existing QA-owned infrastructure
(`B-04-08`, `B-04-19`) and **not reproduced** in the phase regression.

## Commands / Regression

QA full Phase 04 regression, **fresh clone** (`git clone … && git checkout phase-04-planner`) at
**`e0862d4bfb42b5a3acda3735f6d096601bd38c46`**, verdict **PASS**, **0 defects** (0 blocker / 0 major
/ 0 minor) — source `docs/reports/phase-04/phase-regression-report.md`. Clone
`git status --porcelain` **0 lines** before the first command and after every command.

| Command | Result | Evidence excerpt |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (0) | `Done in 4.9s using pnpm v10.18.0`; lockfile unchanged; only the expected `Ignored build scripts: esbuild, workerd.` notice (`B-01-03`) |
| `pnpm lint` | PASS (0) | `> eslint .` — no findings |
| `pnpm typecheck` | PASS (0) | `Scope: 8 of 9 workspace projects`; **8** `… typecheck: Done` lines (`apps/api`, `apps/web`, `packages/{agent,coach-engine,fitness,planner,shared,storage}`) |
| `env -u NODE_ENV pnpm test` | PASS (0) | `Test Files 64 passed (64)` / `Tests 1951 passed (1951)` |
| `NODE_ENV=development pnpm test` | PASS (0) | `Test Files 64 passed (64)` / `Tests 1951 passed (1951)` |
| `NODE_ENV=test pnpm test` | PASS (0) | `Test Files 64 passed (64)` / `Tests 1951 passed (1951)` |
| `NODE_ENV=production pnpm test` | PASS (0) | `Test Files 64 passed (64)` / `Tests 1951 passed (1951)` |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (0) — **pinned baseline** | `dist/index.html 0.57 kB`, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, `manifest.webmanifest 0.43 kB`, `registerSW.js 0.13 kB`, `sw.js`, `workbox-abeb32eb.js`, `precache 7 entries (347.71 KiB)` |
| `pnpm test:e2e` | PASS (0) | One stdout line — the honest Phase 9 placeholder notice (no tests run, no results claimed) |
| `pnpm --filter @coach/api exec wrangler deploy --dry-run` | PASS (0) — **no deploy, no secret command** | `⛅️ wrangler 4.173.1` / `Total Upload: 63.35 KiB / gzip: 16.08 KiB` / `env.DB (coach-app-db)  D1 Database` / `--dry-run: exiting now.` |
| `node --test --test-concurrency=1 tests/f0[1-7]/*.test.mjs` | PASS (0) | `# tests 514 # pass 514 # fail 0`; **0** `not ok` lines (sequential per DR-42 C / `B-03-05`) — f01 **78**, f02 38, f03 76, f04 **121**, f05 **89**, f06 56, f07 **56** |
| `node --test tests/phase-02/f*/*.test.mjs` | PASS (0) | `# tests 265 # pass 265 # fail 0` (`# suites 69`); **0** `not ok` lines |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` (isolated) | PASS (0) | `Test Files 47 passed (47)` / `Tests 2371 passed (2371)` |
| `node --test tests/phase-03/f*/*.test.mjs` | PASS (0) | `# tests 207 # pass 207 # fail 0` (`# suites 71`); **0** `not ok` lines |
| `pnpm vitest run --config tests/phase-03/vitest.config.ts` (isolated) | PASS (0) | `Test Files 44 passed (44)` / `Tests 742 passed (742)` |
| `pnpm vitest run --config tests/phase-04/vitest.config.ts` ×3 (isolated) | PASS (0) ×3 | every run `Test Files 48 passed (48)` / `Tests 1100 passed (1100)`, zero `FAIL` — **`D-04-F06-1` / `B-04-19` and `D-04-F03-2` / `B-04-08` did not reproduce** |
| `pnpm vitest run packages/planner` | PASS (0) | `Test Files 9 passed (9)` / `Tests 466 passed (466)` |
| `node --test tests/phase-02/f11-readme-phase2-refresh/*.test.mjs` | PASS (0) | `# tests 19 # pass 19 # fail 0` — the adapted F11 suite (`B-03-01` / `B-04-21`) |
| Independent spec-derived probe (`vitest run ac.test.ts`, scratchpad) ×3 | PASS | `Tests 43 passed (43)` ×3 |
| Probe fingerprint under `NODE_ENV` ∈ {production, development, test} × `TZ` ∈ {UTC, America/Adak, Asia/Jakarta, Europe/Berlin, Pacific/Kiritimati, Australia/Adelaide} | PASS | identical hashes every run: `plan=3a9410b9d1684b7d`, `warnings=914f3cd33b98eb13`, `rebased=649f7d74a90cb89e`, `diff=a05d39af153842ea` |

Independent probe highlights (**43 assertions**, written from the Build Plan v2 §4.1-§4.3 + Appendix
A/B/C + the seven cards, **not** from the delivered tests): the **owner plan is 30 weeks**, week 1
`startDate` `2026-11-23` (a Monday) → week 30 `2027-06-14` with the race on Sunday `2027-06-20`,
`version` 1, `templateId` `marathon-2day-v1`, `planSchema` valid, two calls byte-identical; exactly
one `sat`/`quality` and one `sun`/`long` session in **30/30** weeks; **recovery weeks exactly 4, 8,
12, 16, 20, 24** at ≈ ×0.7 of the previous non-recovery week and never above it; **taper weeks
28–30** with long runs **14.0 / 10.0 / 6.0** km and `plannedKm` **18 / 14 / 10** strictly decreasing,
race-day Sunday carrying **6 km**; no consecutive non-recovery pair above +10 % outside the
documented carve-outs; every target an integer in `[1, 3600]` s/km with a parseable label (week-1
`easy_slow` **526** = `trainingPaces(29.7)`); half test in **week 17** (21 097 m), `stale` fitness →
week-1 `time_trial` 5000 m + `stale_fitness`; strength `mon:A`/`wed:B`/`thu:C` with no distance in
every week; `avgWeeklyKm4w: 0` / `longestRecentRunKm: 0` (brand-new runner) returns a schema-valid
plan (`B-03-11`); fail-closed `RangeError` for bad VDOT/`now`/race date/test distance, a `Symbol`
cast and a bad template; `parseTemplate` round-trips the §4.1 example deep-equal, accepts exactly
262 144 B and rejects 262 145 B / 10 MB, accepts 500 chars and rejects 501, rejects control
characters with the field path while `'Marathon  spaces  kept'` survives verbatim, rejects
`eval('1')`/`Function(...)`/`__proto__` without prototype pollution; CSV header + 13 rows parse to
the same `Template`; the built-in JSON is 4 573 B with the three taper tokens `progress-16/20/24` and
the CSV header exactly `week,day,kind,distance_km,segments`; the owner `{plan, warnings}` is
**byte-identical** to the committed 75 222 B snapshot; `rebaselinePlan(plan, 32, '2027-01-27')`
leaves the **10** weeks with `startDate <= now` byte-identical and absent from `changedWeeks`,
re-paces the 20 future weeks, bumps `version` to 2 with `updatedAt` `2027-01-27T00:00:00.000Z` and
four envelope fields verbatim; rebaseline after the race → `diff.identical === true` with the version
still bumped; `diffPlans` reports identical / changed distance / removed with `before: null` and
deep-copies; purity scan over the planner modules → **0 hits** for `Date.now`/`new Date`/
`Math.random`/`eval`/`new Function`/`console.`/`node:`/`zod`/`fetch`, no `any` in production modules,
`PLANNER_LIMITS` frozen with exactly 10 keys.

Extra checks (regression report): **security/XSS** — no HTML sink exists in the package; script
payloads are rejected or kept strictly as data, no `eval`/`Function`, no prototype pollution;
**oversized input** — 10 MB, 262 145 B, 501-char strings/expressions, depth-9 nesting and a
1 000-issue document are rejected or bounded; **offline / 375 px** — not applicable (no UI, build
byte-identical to the pinned baseline); **privacy invariants** — the phase range touches no `apps/**`
and no `db/**` (`packages/planner/**`, two `package.json` files, `pnpm-lock.yaml`, `templates/**`,
`tests/**`, `docs/**`, `memory-bank/**`, `README.md` only), so training data cannot reach the owner's
server and no template/plan/warning message carries user text; **dependency hygiene** — no new
external dependency, lockfile unchanged, manifest guards green; **commit / clone hygiene** — seven
Phase 04 commits, 123 files `+38 749/−77`, **0** `.vite/`, `.openidea/`, `taste.md` or `.env` paths,
secret scan 0 hits, no tracked `dist/`/`.env`/`.dev.vars`; **skipped/focused tests** — 0 hits; **0
`not ok` lines** in every `node --test` run (DR-33 C); no flaky result (phase-04 runner 3/3 isolated
1100/1100, probe 3/3, fingerprint identical across 9 environment combinations); nothing was retried
until green and no test, tolerance or timeout was changed.

Fresh-clone closures — one clone at `e0862d4` **closed nine items together**: `B-04-01` (F01
`c8931d9`), `B-04-02` (the `D-04-F01-01` clone half: `tests/f05` **89/89**, zero `not ok`, `OA-03`
row reads `pending`), `B-04-03` (F02 `5ddd74f`), `B-04-04` (the DR-54 AST-import fix: F01 phase-04
suite **57/57**), `B-04-07` (F03 `8fdb9b8`), `B-04-10` (F04 `88e660d`), `B-04-17` (F05 `cef4551`),
`B-04-18` (F06 `bbdb127`), `B-04-21` (F07 `e0862d4`, HEAD; the clone's README is the Phase 4 README).
**`B-03-01`** was already closed at the F07 gate. Every expected number matched; no feature reopens.

## Known Issues / Backlog

**0 defects** in the phase regression. **Closed at this gate (9):** `B-04-01`, `B-04-02`, `B-04-03`,
`B-04-04`, `B-04-07`, `B-04-10`, `B-04-17`, `B-04-18`, `B-04-21` — all on the single clean clone at
`e0862d4`; **`B-03-01`** closed at the F07 gate.

**Open, non-blocking — each owned by a later card (12):**

- **`B-04-05`** — CSV `distance_km` ergonomics: after rework R-01 the cell is validated
  unconditionally, so a table whose first segment item declares its own `distanceKm` must still put a
  grammar-valid value in `distance_km`. Literal REQ-F03-6 and fail-closed by design. **Owner: a future
  template-format revision, or the owner now if a real CSV workflow hits it.**
- **`B-04-06`** — CSV dialect breadth: no quoting/escaping, cells not trimmed, header row exactly
  `week,day,kind,distance_km,segments`, and the CSV is outside `pnpm format:check`. A third-party CSV
  import would be a new card. **Owner: a later CSV-format / import-export card.**
- **`B-04-08`** (`D-04-F03-2`) — the F01 `f01-guard-bite` stale-lockfile arm (copies the tree, spawns
  a cold `pnpm install`, 120 s timeout) can time out under a **full-parallel** phase-04 run; **did not
  reproduce** in the isolated phase regression (green in 3/3 runs and standalone). Assertion, timeout
  and bite control untouched. **Owner: a later QA-infra card.**
- **`B-04-09`** — no user-facing warning for a template-declared fixed-distance week that exceeds
  `maxWeeklyIncreasePct`; the planner bounds and minimizes it but stays silent by design. **Owner:
  Phase 8 rule R01 `volume_jump`.**
- **`B-04-11`** — the `shrinkWeekToCap` "retained class" (a template session whose own fixed segments
  hold it above the 0.1 km floor keeps the template targets), accepted as clarified at the F04 gate
  (`D-04-F04-3`): the floor clause means the **reachable** minimum and the shrink stops at the first
  point where (c1) holds. **Owner: the owner at this review, or a later planner/hardening card.**
- **`B-04-12`** — the CSV cell grammar cannot carry a repetition `count` or `seconds`, so the §4.1
  strides/cruise detail is JSON-only. **Owner: a later CSV-format card.**
- **`B-04-13`** — the goal-race Sunday still carries a generated **6 km** session. **Owner: Phase 8
  race-week handling / Phase 9 calendar.**
- **`B-04-14`** — the strides week emits a quality session with **no targets** (§4.1-verbatim
  template; the `Plan` model has no per-segment detail). **Owner: the Phase 9 plan-display card, or a
  later card that widens the `Plan` shape.**
- **`B-04-15`** — the 30 km long-run peak is reached in week 18 and held to week 27 (the ramp is §4.1
  verbatim, `13 + 17`, arithmetically forced; the share warning fires). **Owner: the owner at this
  review / a later template-data card.**
- **`B-04-16`** — the week after the half-marathon test still carries the 30 km long run (no AC covers
  it; the only scaling axis is the recovery week). **Owner: Phase 8 rule engine with `B-04-13`.**
- **`B-04-19`** (`D-04-F06-1`) — the F01 virtual-module `typecheck` arm is load-sensitive under the
  full-parallel phase-04 runner; **did not reproduce** in the isolated phase regression (3/3 runs
  `1100/1100`, and the standalone `f01` suite 57/57), so **nothing was changed** — no `testTimeout`,
  no serialization, no `skip`, no retry. **Owner: a later QA-infra card.**
- **`B-04-20`** — `PlanDiff` session ordering is string-lexicographic `(day, slot, id)`
  (`mon < sat < sun`), the literal REQ-F06-2 contract. **Owner: the Phase 9 diff-display card** (sort
  for display only; the contract must not change).

**Discharged, not defects:** `B-02-10` (no `Plan.version` ceiling, reconfirmed at F06) and `B-03-11`
(`volumeReadiness` seeding / non-degenerate inputs) at F04; **`B-02-08`'s Phase 4 half stays CLOSED**
— its Phase 8 half (`Adjustment.params` string values) belongs to the Phase 8 rule-engine card.

Carried, non-blocking, from earlier phases (unchanged, no Phase 4 action): `B-01-03`, `B-01-05`,
`B-01-09`, `B-01-10`, `B-01-13`, `B-01-15`, `B-02-05`, `B-02-08` (Phase 8 half), `B-02-12`, `B-02-18`,
`B-02-22`, `B-03-03`, `B-03-05`, `B-03-06`.

Regression notes **N-R-01 … N-R-10** ruled (no defect): **N-R-01** the two load-sensitive QA-owned
arms did not reproduce and, under the DR-57 / DR-62 policy, are authorized a QA-only headroom fix
**only if they reproduce** — so nothing was changed; **N-R-02** `B-04-04`'s closure asked 56/56, the
measured suite is **57** (QA's own DR-55 additions) — met and exceeded, reported as measured;
**N-R-03** `rebaselinePlan` re-paces every future week from `trainingPaces(newVdot)` with **no
reconstructed goal blend** (DR-50 A9), so rebaselining to a faster VDOT can make late-plan **easy**
paces numerically slower where the original plan had blended toward the goal (measured taper-week
`easy_slow` 475 → **498** s/km at `newVdot 32`) — the recorded contract, not a defect, but worth an
owner review (see the review checklist); **N-R-04** at `newVdot 32` `changedWeeks` lists **29** of 30
because week 16's blended `easy_slow` coincides exactly with `trainingPaces(32).easySlow` (still
re-paced; at `newVdot 40` all 30 weeks are listed) — a value coincidence, not a frozen-week defect;
**N-R-05** the delivery-shape observations hold exactly as recorded (`B-04-14` … `B-04-20`);
**N-R-06** only the expected non-fatal pnpm notice, `8` `Done` lines (`Scope: 8 of 9` — the root
package has no `typecheck` script by contract, `B-01-01`); **N-R-07** the Phase 02 property suites did
not time out with the runner isolated (`B-02-22`); **N-R-08** `pnpm test:e2e` is the honest Phase 9
placeholder and no 375 px / offline check applies (no UI); **N-R-09** `?? .openidea/` and the modified
`.commandcode/taste/taste.md` are pre-existing, in **no** Phase 04 commit, and absent from the clone;
**N-R-10** the probe fingerprints are recorded for future diffs (`inputHash` of the owner plan =
`fnv1a32:3fa935e1`).

## Owner Review Checklist

- [ ] branch reviewed (`phase-04-planner` at `e0862d4`; seven commits `c8931d9 … e0862d4`, each
      containing only its feature's explicit paths — no `.vite/`, `.openidea/`, `taste.md` or `.env`)
- [ ] reports reviewed (`docs/reports/phase-04/phase-report.md`, `phase-gate.md`,
      `phase-regression-report.md`, `plan.md`, `state.md`, the seven `features/F01…F07-*` cards / dev
      reports / test reports / gates — the F03 and F04 gate files carry their **SEND BACK** rounds and
      rework instructions in §History — `docs/reports/backlog.md`, `docs/reports/decisions.md`
      **DR-49 … DR-64**)
- [ ] recorded contract defaults confirmed or overridden — **`OA-07`**
      (`docs/reports/owner-actions.md` §"Phase 04 owner review"): **DR-49** (workspace links + the two
      additive `exports` keys, no new dependency), **DR-50** (the §4.1-§4.3 contract defaults incl.
      control characters rejected not stripped, the CSV `header` requirement, the phase/recovery/taper
      and +10 % carve-out rules, the blend cap, the stale week-1 5K TT, determinism, the 3-argument
      `rebaselinePlan` contract with **`effectiveVdot = newVdot` and no reconstructed goal blend** —
      see `N-R-03`), **DR-52 / DR-53 / DR-54 / DR-55** (the QA-only guard-scope authorizations,
      confirmed as scoping-only/stricter), **DR-56 / DR-57 / DR-58 / DR-59** (the F03 and F04 SEND
      BACKs and their card amendments, incl. exception (c) bounds and AC-F04-13/14), **DR-60 / DR-61**
      (the `node:fs` allowance and the taper-long-run correction), **DR-62 / DR-63** (the two QA-owned
      backlog items and the F11 README adaptation), and **`B-03-01`** (closed)
- [ ] open non-blocking backlog acknowledged (`B-04-05`, `B-04-06`, `B-04-08`, `B-04-09`, `B-04-11`,
      `B-04-12`, `B-04-13`, `B-04-14`, `B-04-15`, `B-04-16`, `B-04-19`, `B-04-20` + the carried
      Phase 01/02/03 items)
- [ ] approve or reject with notes — write `docs/reports/phase-04/OWNER_APPROVED.md` (date,
      `Decision: APPROVED`, owner notes, `Authorized next phase: 05`) or record notes in
      `docs/reports/owner-feedback.md`

Optional local verification (all local; **never** run `deploy:api`/`deploy:web`):
`pnpm install && pnpm lint && pnpm typecheck && pnpm test`, and
`pnpm vitest run packages/planner` (9 files / 466 tests) to see the engine's colocated suite. Phase 04
QA layers are intentionally not wired into the root `pnpm test` (DR-51): run
`pnpm vitest run --config tests/phase-04/vitest.config.ts` (**isolated**) and
`node --test tests/phase-0{2,3}/f*/*.test.mjs`; run the build-bearing Phase 01 suites
(`tests/f03…f07`) **sequentially** (`--test-concurrency=1`).

No manual browser / 375 px / offline check applies (Phase 4 has no UI, no storage, no network).
Nothing is merged into `integration`, no tag exists (`m1-ready` is only eligible after the Phase 11
owner approval), and **no `OWNER_APPROVED.md` was written by PM** — the owner writes it.
