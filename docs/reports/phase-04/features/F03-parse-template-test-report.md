# F03 Test Report

## Scope

F03 — `parseTemplate(json | csv)`: `packages/planner/src/parse-template.ts` (+ the additive barrel
lines and `index.test.ts` names), re-verified in **rework round 1** against
`docs/reports/phase-04/features/F03-parse-template.md` (REQ-F03-1 … REQ-F03-8, **AC-F03-1 …
AC-F03-12**), `docs/reports/phase-04/plan.md`, `COACH_APP_BUILD_PLAN_V2.md` §4.1-§4.2,
DR-27/DR-49/DR-50/DR-51, the **rework instruction R-01** in `F03-parse-template-gate.md` §2 and the
authorizations in **DR-53 C, DR-54 B and DR-55 C/D**.

Round 1 (before the gate) verified AC-F03-1 … AC-F03-11 and reported `D-04-F03-1`. Round 2 (this
pass) verifies the **closure of `D-04-F03-1` against the new AC-F03-12 without touching the round-1
acceptance test**, re-measures every standing gate, and adds an additive AC-F03-12 matrix plus bite
controls. QA read `parse-template.ts` only to inspect the rework delta and to complete the
coverage-gap review. No production, config, manifest or PM-owned file was edited by QA.

## Environment

- Branch: `phase-04-planner` (HEAD `5ddd74f`, `phase-04: pace tokens and expression parser [F02]`).
- Working tree: F03 delivered uncommitted (`packages/planner/src/parse-template{,.test}.ts` new,
  `src/index{,.test}.ts` modified in round 0) + QA test files + PM doc edits + the pre-existing
  `.commandcode/taste/taste.md` / `.openidea/` entries (not F03, not touched by QA).
- Node `v22.19.0`, pnpm `v10.18.0`, `pnpm install --frozen-lockfile` clean.
- Clean clone: **no** (F03 is uncommitted by contract — `B-04-01` is a gate decision).
- Runners: QA-owned `tests/phase-04/vitest.config.ts` and the phase-02/phase-03 configs each run
  **isolated** (DR-51 A); the `node --test` guard families run in separate invocations
  (`tests/phase-02` / `tests/phase-03` with `--test-concurrency=1`).
- Deterministic: fixed fixtures, fixed clock-free code paths, no network, no sleeps, no unseeded
  randomness. No test is skipped, focused or expected-fail (checked: the F03 suite contains no
  `skip`/`todo`/`only`).

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F03-1 — §4.1 example round-trips, expressions untouched, no derived values, deterministic | `f03-json-roundtrip.test.ts` (6 tests) | **PASS** | `toStrictEqual` vs the decoded JSON; `templateSchema.safeParse(...).success === true`; `progression.long.startKm === 'max(longestRecentRunKm + 1, 10)'`; tokens `fill`/`progress`/`progress-8`/`threshold+5s` verbatim; `JSON.stringify` identical across two calls; `format` default `json` |
| AC-F03-2 — unknown field rejected at any level with the parent path | `f03-strict-schema.test.ts` (27 tests) | **PASS** | 11 exact parent paths (`$`, `target`, `weeks`, `constraints`, `weekPattern`, `phases.0`, `progression`, `progression.long`, `sessions.0`, `sessions.0.segments.0`, `tests.0`); missing field; wrong types; schema bounds; `__proto__`/`constructor` payloads rejected with no `Object.prototype` pollution; array/`null`/number/string/boolean/empty-string roots at `$`; `{}` → per-field issues; malformed JSON → `TemplateValidationError` at `$` with no document echo |
| AC-F03-3 — 256 KB / 500-character limits, checked before interpretation | `f03-limits.test.ts` (10 tests) | **PASS** | exactly `262 144` bytes accepted; `262 145` rejected at `$`; 10 MB rejected at `$`; 140 000 `é` (280 000 UTF-8 bytes) rejected at `$` → byte counting, not code units; 500-char `startKm` accepted / 501-char rejected; 501-char `name` rejected; non-string sources (`5`, `null`, `undefined`, `{}`, `[]`, `true`, `7n`, `Symbol`) are `$`-rooted issues, never `RangeError`; unknown `format` fails closed |
| AC-F03-4 — control characters rejected with the field path, never stripped | `f03-control-characters.test.ts` (15 tests) + **new** `f03-csv-distance-cell.test.ts` (5 cell cases) | **PASS** | `\u0000`, `\n`, `\t`, `\u007f`, `\u000b`, `\r`, `\u0001`, `\u0007` across `name`, `author`, sessions/segments/tests fields and `startKm`; a clean UTF-8 name stays byte-faithful; rejection never repairs; **CSV cell**: control chars at leading / middle / trailing / DEL-only / VT positions → exactly one `row 1` issue, message carries neither the control char nor the cell text |
| AC-F03-5 — eval-like strings rejected wherever an expression is accepted; nothing executes | `f03-grammar.test.ts` (90 tests) + `f03-purity.test.ts` (11 tests) | **PASS** | `eval('1')`, `Function("return 1")()`, `max(1); process.exit(1)`, `constructor`, `__proto__`, `prototype`, `globalThis`, `process.exit(1)`, `require("fs")`, `import("fs")` rejected in **both** `startKm` slots; a `globalThis` marker leaves no side effect; `<img onerror>`/`<script>` kept verbatim as data; production modules scanned for `eval`/`new Function`/`Function(`/`new RegExp` with bite controls |
| AC-F03-6 — pace tokens through the F02 grammar | `f03-grammar.test.ts` | **PASS** | all eight tokens bare accepted; `+1s`/`+5s`/`-5s`/`+600s`/`-600s` accepted; `+601s`, `+0s`, `-0s`, `+1.5s`, `+s`, `+1m`, `easy`, `EASY_SLOW`, `''`, `+5s`, `threshold+1s+1s`, `threshold 5s`, `' threshold'` → issue at `sessions.1.segments.1.pace`; token kept verbatim |
| AC-F03-7 — semantic rules; issues aggregated and sorted | `f03-semantics.test.ts` (34 tests) + `f03-error-contract.test.ts` | **PASS** | undeclared session phase, phase outside `base\|build\|peak\|taper`, duplicate phase, fractions `0.99`/`1.01`, `1 + 5e-10` accepted / `1 + 2e-9` rejected, `weeks.min > ideal > max`, `quality === long`, `progress-0`/`progress-201`/`fill-2` at the segment path, the `tests[].week` matrix, `taperWeeks` boundary (N-01), `stepKm: 0` accepted / negative rejected; a five-error document reports exactly `['phases','sessions.0.phase','sessions.1.segments.1.distanceKm','tests.0.week','weekPattern']`; a 1 000-issue document reports all 1 000 in 108 ms, messages ≤ 200 chars |
| AC-F03-8 — CSV converts to the same `Template`; contracted `row <n>` issues | `f03-csv.test.ts` (28 tests, **all green** — `[D-04-F03-1]` now PASS **unedited**) | **PASS** | valid table → `toStrictEqual` sessions (`csv-1`/`csv-2`, phase/slot/kind/segments) and `templateSchema`-valid; ids `csv-1..csv-3`; CRLF + blank lines accepted; row `distance_km` fills the first segment only when that item declares none; missing/null/`sessions`-carrying header → `header`; supplied header byte-identical afterwards and reference-disjoint; wrong header rows, 4-/6-cell rows, unknown day/phase, empty kind, bad pace, empty segment item → `row 1`; two bad rows → `row 1` + `row 3`; empty table → `sessions`; control char in a cell → `sessions.0.kind` |
| AC-F03-9 — error contract, no mutation, `RangeError`-free | `f03-error-contract.test.ts` (8 tests) + `f03-csv.test.ts` | **PASS** | `instanceof Error`/`TemplateValidationError`, `name`, frozen `issues` (a `push` throws), every issue is exactly `{path,message}`, stack present, count-bearing summary, a 401-char payload and `<script>`/`SECRET-MARKER` bodies never appear, every message ≤ 200 chars, non-string sources are `TemplateValidationError` and never `RangeError`, `header` never mutated |
| AC-F03-10 — purity and no `zod` import | `f03-purity.test.ts` (11 tests) | **PASS** | exact flat **10**-file `src` set; the five production modules pass the 19-pattern table as raw text with 10 planted-code bite controls; AST import scan over all 10 files allows only relative modules, `@coach/shared`, `@coach/fitness`, `vitest`; AST bite control still bites on a real `import`/`require`/`import()`; **the rework added no import** (`@coach/shared`, `./config`, `./expression`, `./pace-token` only) |
| AC-F03-11 — barrel +2 runtime names, +4 types; `tests/f01` 78/78 | `f03-barrel.test.ts` (8) + `f03-scope-boundary.test.ts` (6) + `node --test tests/f01/*.test.mjs` | **PASS** | `Object.keys(barrel).sort()` is exactly the six names `['PLANNER_LIMITS','TemplateValidationError','evaluateExpression','parseExpression','parsePaceToken','parseTemplate']`; barrel identities, parse + throw through the barrel, the four types; barrel relative-only, no `zod`/`@coach/`/`node:`, `PACKAGE_NAME` absent; `tests/f01` **78/78**, `# fail 0` |
| **AC-F03-12** — the CSV `distance_km` cell is validated **unconditionally** (added at the F03 gate, `D-04-F03-1`) | **round-1 test unchanged**: `f03-csv.test.ts` › `[D-04-F03-1] …`; **new additive matrix**: `f03-csv-distance-cell.test.ts` (38 tests) | **PASS — `D-04-F03-1` CLOSED** | `[D-04-F03-1]` (`base,sat,quality,miles,easy:fill`) passes **unedited**; 13 off-grammar cells on an *unused* cell position (`miles`, `progress-0`, `progress-201`, `progress-01`, `fill-2`, `-2`, `0`, `0.0`, `.0`, `' '`, `progress-`, `FILL`, 400-digit `Infinity` string) → **exactly one** issue at `row 1`; 5 control-char positions → exactly one `row 1` issue, never stripped/carried; empty cell with **and** without an explicit item distance → `row 1`; later row → `row 2`; two broken rows → `row 1` + `row 3`; a valid unused cell (`fill`/`progress`/`progress-1`/`progress-200`/`0.5`/`42`/`0.001`) is accepted and discarded with **no** issue and the explicit item distance wins; a valid cell still fills `segments[0].distanceKm` when that item declares none; `easy:miles` inside the segments cell still reports at `sessions.0.segments.0.distanceKm` |

## Rework round 1 — closure of `D-04-F03-1` (verified, not trusted)

### 1. The round-1 acceptance test flipped PASS **unedited** (no QA edit)

- `tests/phase-04/f03-parse-template/f03-csv.test.ts` mtime **`Dec 19 14:48:40`**; the reworked
  `packages/planner/src/parse-template.ts` mtime **`Dec 19 15:44:28`** and
  `parse-template.test.ts` **`Dec 19 15:38:06`** — the QA test file predates the fix and was not
  touched afterwards. `git status --short` shows `tests/phase-04/f03-parse-template/` as a single
  untracked directory from round 1; in round 2 QA added **one new file**
  (`f03-csv-distance-cell.test.ts`) and changed **nothing** in the 11 round-1 files.
- Targeted run (measured): `pnpm exec vitest run --config tests/phase-04/vitest.config.ts f03-csv -t
  "D-04-F03-1"` → `✓ … [D-04-F03-1] rejects an off-grammar distance cell even when the first segment
  declares its own distance (REQ-F03-6) 7ms` / `Tests 1 passed | 65 skipped (66)`.
- Whole F03 suite: **12 files / 281 tests passed** (round-1 set: **11 files / 243 tests passed**,
  measured at 15:46 before the additive file).

### 2. The fix is the change, not the test — mutation control on a copy (production untouched)

QA copied the tree to the session scratchpad (repo copy without `node_modules`/`.git`, deps
symlinked) and restored the **round-0 fail-open** there by replacing

```ts
const rowDistance = parseRowDistanceCell(distanceCell);
if (rowDistance === null) { issues.push({ path: rowPath, message: CSV_DISTANCE_MESSAGE }); return null; }
```

with the round-0 `const rowDistance = parseDistanceCell(distanceCell);` (no cell validation before
the mapping). Against that mutant copy:

- The **round-1 test itself fails**: `[D-04-F03-1] …` →
  `Error: expected a TemplateValidationError, but nothing was thrown`. So the PASS above is produced
  by the delivered code, not by a test adaptation.
- All 24 AC-F03-12 cases fail (13 off-grammar cells, 5 control-char positions, empty cell, later-row,
  multi-row, and the two ordering pins); the mapping-unchanged/unused-cell arms and every other F03
  behaviour test still pass.
- Full F03 suite on the mutant: `Tests 25 failed | 256 passed (281)` — the 24 AC-F03-12 cases plus
  `f03-scope-boundary` › "changed and untracked paths under watched production roots…", which fails
  only because the copy has no `.git` (`warning: Not a git repository`, an artifact of the copy, not
  a behaviour difference). **No other F03 behaviour changed in the mutant → the rework delta is
  confined to the CSV cell rule.**

### 3. Delta inspection (unconditional cell, one row issue, no new export/file/surface, control chars)

The delivered file is untracked (`?? packages/planner/src/parse-template.ts`), so there is no git
baseline; the delta was verified four ways — mtime isolation, code reading, surface pins and the
mutation control above.

- **Only two production files changed in the rework window** (after 15:00): `parse-template.ts`
  (15:44) and `parse-template.test.ts` (15:38). `src/index.ts` (14:22) and `src/index.test.ts`
  (14:24) are round-0; `packages/planner/package.json` and `pnpm-lock.yaml` are `Dec 18`; no root
  config, `packages/shared/**`, `packages/fitness/**`, `apps/**`, `db/**` or `scripts/**` file was
  touched. `packages/planner/src` is exactly **10** files.
- **Unconditional validation, before any use or discard:** `buildCsvSession` (row parser) calls
  `parseRowDistanceCell(distanceCell)` and pushes at most one `row <n>` issue + `return null`
  (`parse-template.ts:313-321`) **before** `buildCsvSegments(segmentsCell, rowDistance, …)`
  (`:323`). A broken cell can therefore no longer reach the mapping.
- **One row issue:** a single `issues.push({ path: rowPath, message: CSV_DISTANCE_MESSAGE })` and an
  immediate `return null` — same shape as the week/day/kind/cell-count errors above it (measured:
  `toHaveLength(1)` in 20 of the new cases; a two-broken-row table reports exactly `row 1` + `row 3`).
- **One shared grammar:** the new module-private `parseRowDistanceCell` (`:417-426`) reuses the
  existing REQ-F03-5 predicate `isValidDistance` (`:573-597`, built on
  `PLANNER_LIMITS.distanceTokens` + the `1..200` progress bound) and `DECIMAL_CELL_PATTERN`, adding
  only `Number.isFinite` on the numeric branch; **no second token regex, no re-declared vocabulary,
  no new import** (imports remain `@coach/shared`, `./config`, `./expression`, `./pace-token`).
- **No new export / file / runtime surface:** the module exposes exactly the contracted six
  (`TemplateFormat`, `TemplateIssue`, `TemplateHeader`, `ParseTemplateOptions` types +
  `TemplateValidationError`, `parseTemplate`); `src` stays 10 files; the barrel is untouched and still
  exposes exactly six runtime names (`f03-barrel.test.ts`, `f01-barrel.test.ts`,
  `f02-barrel.test.ts` green).
- **Control characters rejected, never stripped:** `parseDistanceCell` keeps a control-carrying cell
  as a string, `isValidDistance` rejects it → one `row 1` issue; the fixed message
  (`The distance cell must be a positive number or a distance token`, 72 chars) carries no user data
  (asserted: no `\u0000`, no `\u007f`, no cell text).
- **Mapping rule unchanged:** an explicit `type:<distanceKm>` in the segments cell still wins
  (`{ type: 'easy', distanceKm: 8 }`), a valid unused cell is discarded with no issue, and a valid
  cell still fills an undeclared first segment.
- Dev colocated tests: planner project **5 files / 280 tests** (round 0: 274; the R-01 item-5 six new
  tests), including the reported relocation (now an exact single-issue `row 1` assertion, stricter
  than the previous `toContain('sessions.0.segments.0.distanceKm')`) and the retained
  `sessions.0.*` item-grammar case.

### 4. Bite control added in this pass (AC-F03-12)

`f03-csv-distance-cell.test.ts` carries two controls, so the acceptance rules cannot pass vacuously:

- **Differential control:** the identical row shape with a valid cell (`fill`) still parses to
  `csv-1`; a parser rejecting every row or every distance cell fails this arm.
- **Fail-order guard + mutant:** the module text must contain `parseRowDistanceCell(distanceCell)`
  *before* `buildCsvSegments(segmentsCell`; the guard is asserted **false** for a text mutant that
  moves the check after the segment build and for one with the check removed, and **true** for the
  delivered source. (The executed mutation proof is §2 above.)

## Adaptations — DR-55 / DR-54 authorized QA-only pin updates (round 1, unchanged in round 2)

Five conditions of DR-55 C hold for every round-1 edit: **(1)** exact sets (flat exact
`toEqual`/`deepStrictEqual`/`Object.keys`, never a wildcard/`>=`/"contains at least"/filesystem- or
exports-derived set); **(2)** nothing deleted, skipped, focused, early-returned or loosened — no
tolerance, threshold, timeout, allowlist or acceptance criterion changed; **(3)** every new F03
runtime symbol and both new files pinned; **(4)** every bite control preserved and still biting;
**(5)** this is the diff list. **Round 2 adds no edit to any of these files.**

| # | File | Assertion | Before → After |
|---|---|---|---|
| 1 | `tests/f01/workspace-contract.test.mjs` | planner exact `src` set | 8 exact names → the same + `'parse-template.test.ts','parse-template.ts'` (10, still exact `deepStrictEqual`); titles/text updated |
| 2 | `…/f01-package-and-purity.test.ts` | `SRC_FILES` (both arms) | 8 → 10 exact names |
| 2b | same | `PRODUCTION_MODULES` | 4 → 5 exact names (+`parse-template.ts`) |
| 2c | same | `COLOCATED_TEST_FILES` | 4 → 5 exact names (+`parse-template.test.ts`) |
| 2d | same | DR-54 B / `B-04-04` import arm | raw-text `importSpecifiers()` → TypeScript-AST `codeImports()` over the same exact 10-file set and allowlist, **plus a new bite-control test** (a real `import`/`import 'fs'`/`export * from 'node:fs'`/`require('fs')`/`import('fs')` still fails; string payloads do not) |
| 2e | same | cosmetic titles | text only, no assertion changed |
| 3 | `…/f01-barrel.test.ts` | exact runtime surface | 4 → 6 names; title updated |
| 4 | `…/f01-guard-bite.test.ts` | title text only | "eight-file pin" → "ten-file pin"; **every assertion unchanged** |
| 5 | `…/f02-barrel.test.ts` | `RUNTIME_SURFACE` | 4 → 6 names; identity loop 3 → 5 required names (stricter) |
| 6 | `…/f02-scope-boundary.test.ts` | `SRC_FILES` / `ALLOWED_PRODUCTION_PATHS` | 8 → 10 exact names; allowlist +2 planner paths; titles/comments updated |

**Bite controls after the edits (condition 4, round 2 re-measured):** `f01-guard-bite.test.ts` **8/8**
including *"baselines are green in the unmutated copy"*, *"an extra src file … fails the exact
ten-file pin"*, the resurrected-`PACKAGE_NAME` arm and the stale-lockfile arm; `f02-scope-boundary`'s
exact lists still fail on a removed **or** extra entry; the new `codeImports` AST control; the purity
table's 10 planted-code controls. Nothing deleted, skipped, focused or weakened.

## Extra Checks

- **security/XSS:** eval-like/script payloads rejected in every expression slot; `<img onerror>` /
  `<script>` kept as data and never interpreted; no `eval`/`Function`/dynamic `RegExp` in the module;
  `__proto__`/`constructor` payloads rejected with no prototype pollution; **control characters fail
  closed everywhere, including the previously-dropped CSV cell** (round-2 matrix); no message echoes
  more than 200 characters; a 10 MB and a 1 000-issue document stay bounded (108 ms).
- **offline / 375 px:** not applicable — no UI in F03.
- **privacy invariants:** no I/O, no network, no `node:` import, no `console.`, no logging of template
  content, no persistence; the trust boundary writes nowhere (source scan + exact `SRC_FILES`/import
  pins).
- **regression (measured, current + earlier phases):** root `pnpm test` **60 files / 1765 tests** ×4
  `NODE_ENV`; `tests/f01` **78/78**; `tests/f04` **121/121**; `tests/f05` **89/89**; `tests/phase-02`
  node **265/265** (69 suites) zero `not ok`; isolated Phase 02 Vitest **47 files / 2371 tests**
  (green 4/4 isolated runs); isolated Phase 03 Vitest **44 files / 742 tests**; Phase 03 node
  **71 suites / 207 tests**; planner project **5 files / 280 tests**.
- **guard-scope lessons:** `G-04-F02-01` / `G-04-F03-01` stay closed; `B-04-04` / `D-04-F02-1` stay
  closed (F01 phase-04 suite **57/57**, `tests/f01` **78/78**).
- **scope:** `git status --porcelain` under the watched production roots still shows only
  `packages/planner/src/index.ts`, `index.test.ts`, `parse-template.ts`, `parse-template.test.ts`;
  the planner manifest keeps exactly the two `workspace:*` links, no dev/peer field, no `zod`.

## Commands Run (reproduced by QA in this pass, numbers as measured)

| Command | Result |
|---|---|
| `pnpm exec vitest run --config tests/phase-04/vitest.config.ts f03-parse-template` (**round-1 set, before the additive file**) | **11 files / 243 tests passed (243)** |
| same, **after** the additive AC-F03-12 file (×3) | **12 files / 281 tests passed (281)** — 3/3 identical |
| `pnpm exec vitest run --config tests/phase-04/vitest.config.ts f03-csv -t "D-04-F03-1"` | `1 passed` — the round-1 red test, **unedited** |
| `pnpm exec vitest run --config tests/phase-04/vitest.config.ts` (gate's set, ×3) | **22 files / 581 tests passed (581)** — 3/3 |
| same, after the additive file (13 full invocations) | **23 files / 619 tests** — **11 green runs**, 2 runs with **one** failure: `f01-guard-bite.test.ts › a stale lockfile … fails pnpm install --frozen-lockfile` → `Test timed out in 120000ms` (see `D-04-F03-2`) |
| `pnpm exec vitest run --config tests/phase-04/vitest.config.ts f01-guard-bite` (isolated, ×3) | **8/8 passed**, `real 6.9s / 6.5s / 7.7s` |
| mutant copy (round-0 fail-open restored, scratchpad) — F03 suite | `Tests 25 failed \| 256 passed (281)`; the round-1 `[D-04-F03-1]` test fails with `expected a TemplateValidationError, but nothing was thrown` |
| `pnpm install --frozen-lockfile` | exit 0 — `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 490ms using pnpm v10.18.0` |
| `pnpm lint` | exit 0 — `eslint .`, no findings |
| `pnpm typecheck` | exit 0 — **8** × `typecheck: Done` (`grep -c` = 8) |
| `env -u NODE_ENV pnpm test` | exit 0 — `Test Files 60 passed (60)` / `Tests 1765 passed (1765)` |
| `NODE_ENV=development pnpm test` | exit 0 — 60 / 1765 |
| `NODE_ENV=test pnpm test` | exit 0 — 60 / 1765 |
| `NODE_ENV=production pnpm test` | exit 0 — 60 / 1765 |
| `pnpm format:check` | exit 0 — `All matched files use Prettier code style!` |
| `pnpm build` | exit 0 — `dist/index.html 0.57 kB │ gzip 0.34 kB` / `index-By-q5NCC.css 7.22 kB │ gzip 2.29 kB` / `index-CT6Zp-1k.js 348.14 kB │ gzip 108.18 kB` / `precache 7 entries (347.71 KiB)` = pinned baseline |
| `pnpm exec vitest run --project packages/planner` | exit 0 — `Test Files 5 passed (5)` / `Tests 280 passed (280)` |
| `node --test tests/f01/*.test.mjs` | **78/78**, `# fail 0` |
| `node --test tests/f04/*.test.mjs` | **121/121**, `# fail 0` |
| `node --test tests/f05/*.test.mjs` | **89/89**, `# fail 0` |
| `node --test --test-concurrency=1 tests/phase-02/*/*.test.mjs` | **265/265** (69 suites), `# fail 0` |
| `pnpm exec vitest run --config tests/phase-02/vitest.config.ts` (isolated, ×4) | 47 files / **2371 tests**, exit 0 — 4/4 (under non-isolated CPU load: `2 failed \| 2369 passed`, timeouts — see N-13) |
| `pnpm exec vitest run --config tests/phase-03/vitest.config.ts` | 44 files / **742 tests**, exit 0 |
| `node --test --test-concurrency=1 tests/phase-03/*/*.test.mjs` | 71 suites / **207/207**, `# fail 0` |

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| `D-04-F03-1` (round 1, **CLOSED** in round 2) | minor → **closed** | card REQ-F03-6 (cell grammar) + REQ-F03-3 (control characters fail closed) / AC-F03-12 | `parseTemplate('week,day,kind,distance_km,segments\nbase,sat,quality,miles,easy:fill\n', {format:'csv', header})` returned a `Template` and dropped the cell | **Expected:** the cell is validated on every row before use or discard. **Actual round 1:** validated only when used. **Round 2 measured:** exactly one `row 1` issue, no `Template`; the round-1 test passes unedited and fails on a round-0 mutant copy — **closed** |
| `D-04-F03-2` (**new**, round 2) | **minor** (QA-owned test infrastructure, pre-existing, **not** F03 code) | Phase-04 standing gate "phase-04 Vitest runner isolated, zero flakes"; DR-55 C(2) forbids QA changing a timeout | `pnpm exec vitest run --config tests/phase-04/vitest.config.ts` (all 23 files in parallel) → intermittently `FAIL f01-planner-skeleton-and-workspace-links/f01-guard-bite.test.ts › a stale lockfile (planner package.json drifts) fails pnpm install --frozen-lockfile` / `Error: Test timed out in 120000ms` | **Expected:** the runner is deterministic. **Actual:** 2 of 13 full-runner invocations after the F03 suite reached 23 files hit that single 120 s timeout (both reds the same subtest; the other 22 files green, `618/619`); isolated the file is 8/8 in 3/3 runs (~7 s) and the full runner is green `619/619` in the other 11 invocations. It is the F01 guard-bite integration test that copies the tree and spawns `pnpm install`, so it is load-sensitive; QA did **not** change the timeout, delete the test or retry it to green. Route: backlog / PM ruling (raise that subprocess timeout or serialize the runner) — **no F03 acceptance impact** |

Defect summary for F03's own acceptance: **0 blocker / 0 major / 0 open minor** (`D-04-F03-1`
closed); one **open minor** in pre-existing phase-04 test infrastructure (`D-04-F03-2`).

## Notes

- **N-01 — `taperWeeks` boundary.** The card's `weeks.max - 1` / `weeks.max` pair is only reachable
  with `weeks.max ≤ 16` (shared schema `MAX_TAPER_WEEKS = 16`); QA exercises it with `{10,14,16}`.
  With the §4.1 `39`/`40` the value is a **schema** issue. PM added the card note; no criterion changed.
- **N-02 — validation order.** Schema failures report schema issues only; semantic rules run after the
  schema passes (REQ-F03-5). QA's aggregation tests use post-schema violations only.
- **N-03 — `{}` root** reports per-field issues (a plain object); `$` is for non-object roots,
  malformed JSON, limits and the `format` option.
- **N-04 — CSV `distance_km` mapping** is the PM default (DR-50 §A2 / gate N-04) and is unchanged by
  the rework; the mapping was never the defect.
- **N-05 — aggregation/sort/paths.** Dot-joined paths, `$` root, `header` for the CSV header,
  `row <n>` for CSV rows (now also covering the `distance_km` cell); sorted by path then message,
  deduplicated, messages ≤ 200 characters.
- **N-06 — 500-character acceptance** exercised on a real field (500-char `startKm` accepted, 501
  rejected).
- **N-07 — round-1 red carried into the gate** (`D-04-F03-1`) is closed: the F03 suite is
  **243/243** (round-1 set) / **281/281** (with the additive AC-F03-12 file) and the phase-04 runner
  has no F03 red.
- **N-08 — F01 phase-04 suite 57/57** (DR-54 predicted 56; the extra test is DR-54's own required AST
  bite control — additive).
- **N-09 — families not run in this pass** (`tests/f02`, `tests/f03`, `tests/f06`, `tests/f07` node
  families, e2e notice): accepted, F03 touches `packages/planner` only; the phase-end regression runs
  everything. The gate's own list (f01/f04/f05/phase-02/phase-03/root gates) is fully reproduced above.
- **N-10 — count movement is additive.** The gate's closure numbers reproduce exactly on the gate's
  test set (F03 **243/243**, runner **581/581** ×3). Round 2 adds **one** QA file with **38** AC-F03-12
  tests: F03 **12 files / 281** and runner **23 files / 619**. Nothing was deleted, skipped, focused
  or loosened, and `f03-csv.test.ts` (the round-1 red) is byte-untouched — mtime evidence in §Rework.
- **N-11 — bite controls added for the new rule:** the differential arm (same row shape, valid cell,
  parses) and the fail-order guard with moved/removed text mutants, plus the executed scratch-copy
  mutation proof (§2). The guard is a text pin with an explicit bite, not a wildcard check.
- **N-12 — self-inflicted reds, disclosed.** QA's new test file was initially unformatted, which made
  `tests/f01` **76/78** and `tests/f05` **88/89** red (both suites run root `pnpm format:check`).
  QA formatted **its own** test file (`prettier --write`) and re-measured **78/78** and **89/89**;
  no other file and no assertion was changed.
- **N-13 — load-sensitivity of pre-existing property suites (informational, not F03).** The isolated
  phase-02 Vitest runner reproduces `2 failed | 2369 passed` (and once `6 failed | 2365 passed`) with
  `Error: Test timed out in 5000ms` **only** when another Vitest runner is executing concurrently; the
  10 000-case property tests take 4-7 s each. Run isolated as the standing gate requires, it is
  **2371/2371** in 4/4 runs. No timeout was changed. Same class as `D-04-F03-2`.
- **N-14 — acceptance evidence integrity:** all numbers above were produced by QA in this session on
  the current working tree (branch `phase-04-planner`, HEAD `5ddd74f`); no developer output was reused
  as evidence. The repo itself was never mutated: the only mutation was on a throwaway copy under the
  session scratchpad.

## Verdict

**PASS WITH NOTES**

`D-04-F03-1` is **CLOSED on evidence**: the CSV `distance_km` cell is validated unconditionally
(exactly one `row <n>` issue, no partial session, control characters rejected and never stripped), the
round-1 red test flipped **PASS unedited** (mtime + mutation proof), the fix adds no export, file,
import, dependency or runtime surface, and the mapping rule is unchanged. AC-F03-1 … **AC-F03-12** all
**PASS** (F03 suite **243/243** on the gate's set, **281/281** with the additive AC-F03-12 matrix),
and every standing gate is green as measured: install 0, lint 0, typecheck **8 `Done`**, `pnpm test`
**60 / 1765** ×4 `NODE_ENV`, format 0, build = pinned baseline, `tests/f01` **78/78**, `tests/f04`
**121/121**, `tests/f05` **89/89**, phase-02 node **265/265** + isolated **2371**, phase-03 **742** +
**207**, planner project **280**.

Two notes for the PM gate: the phase-04 runner is **619/619** in 11 of 13 invocations with one
pre-existing, load-sensitive F01 guard-bite timeout (`D-04-F03-2`, minor, QA-owned infra, not F03
code, timeout unchanged); and the round-2 additions move the gate's counts additively (243→281,
581→619) under N-10. Neither is an F03 acceptance defect, so **no blocker and no major** — the
feature is ready for ACCEPT.
