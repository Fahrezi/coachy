# F03 Developer Report

## Task
F03 — `parseTemplate(json | csv)`

Single trust boundary for an uploaded template: `packages/planner/src/parse-template.ts`
(+ colocated test), the additive `src/index.ts` re-exports, the additive `src/index.test.ts`
names, and this report. Implemented to the card's Interface Contract byte-for-byte
(`TemplateFormat`, `TemplateIssue`, `TemplateValidationError`, `TemplateHeader`,
`ParseTemplateOptions`, `parseTemplate`) plus DR-50 A1/A2 and DR-54's QA-only note (QA applies it;
the developer touched no test file).

## Files Changed
- `packages/planner/src/parse-template.ts` (new, 742 lines)
- `packages/planner/src/parse-template.test.ts` (new, 53 tests)
- `packages/planner/src/index.ts` (additive: `parseTemplate`, `TemplateValidationError` + the four
  types, as three single-line relative re-export statements — the barrel guard's per-line regex and
  Prettier's 100-column width both hold)
- `packages/planner/src/index.test.ts` (additive: identity of the two F03 runtime exports, a parse
  through the barrel, a throw through the barrel, the four types; exact runtime surface 4 → 6 names)
- `docs/reports/phase-04/features/F03-parse-template-dev-report.md` (this report)

`git status --short` for the feature:

```text
 M packages/planner/src/index.test.ts
 M packages/planner/src/index.ts
?? packages/planner/src/parse-template.test.ts
?? packages/planner/src/parse-template.ts
```

Pre-existing, untouched, outside this feature: ` M .commandcode/taste/taste.md`, `?? .openidea/`.
No file outside the card's Allowed Files was edited. `packages/shared`, `packages/fitness`, `apps`,
`templates`, root configs, `pnpm-lock.yaml` and `tests/**` are untouched (`AC-F01-8` arm of the
phase-04 suite stayed green).

## How To Run
```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
env -u NODE_ENV pnpm test
NODE_ENV=development pnpm test
NODE_ENV=test pnpm test
NODE_ENV=production pnpm test
pnpm format:check
pnpm build
# focused: the planner project (all five files)
pnpm exec vitest run --project packages/planner
```

## Tests Added
`packages/planner/src/parse-template.test.ts` — **53 tests** (planner project total 274).

- **Example round-trip (AC-F03-1, REQ-F03-1, REQ-F03-7):** the §4.1 example verbatim parses to a
  `Template` `toStrictEqual` the decoded JSON and valid under `templateSchema`; expression and pace
  strings stay verbatim; determinism; fresh object graph on every call (no shared references, no
  mutation leak); every one of the eight pace tokens bare/`+5s`/`-5s`; every distance token form
  (`fill`, `progress`, `progress-1`, `progress-200`) plus numeric distances; the four phase names in
  a different order; integer and fraction test weeks at the grammar boundaries; `taperWeeks =
  weeks.max - 1` accepted / `weeks.max` rejected; `stepKm: 0` accepted on both progressions.
- **Document limits (AC-F03-3, REQ-F03-3):** exactly 262 144 UTF-8 bytes accepted / 262 145 rejected
  at `$`; a 10 MB source rejected at `$` with no parse attempted; UTF-8 byte counting (not UTF-16
  code units) via 140 000 `é` (280 000 bytes); 500-character string accepted / 501 rejected;
  non-string sources (`5`, `null`, `undefined`, `{}`, `[]`, `true`) rejected with one `$` issue and
  never a `RangeError`; an unknown `format` value rejected.
- **Control characters (AC-F03-4):** `\u0000`, `\n`, `\t`, `\u007f` in `name`, plus a control char in
  a session `kind`, a segment `type` and a test `label` — each rejected with its field path and never
  stripped (the clean example stays byte-faithful).
- **Strict schema (AC-F03-2, REQ-F03-4):** unknown field rejected at the root and at ten nested
  levels (`target`, `weeks`, `constraints`, `weekPattern`, a phase, `progression`,
  `progression.long`, a session, a segment, a test) with the parent path; the root-key message carries
  the key name; missing required field; wrong type; `__proto__` and `constructor` payloads rejected at
  `$` with no `Object.prototype` pollution; array/`null`/number/string/boolean root; malformed JSON →
  exactly one fixed `$` issue that never echoes the source; empty string.
- **Grammar (AC-F03-5, AC-F03-6):** `eval('1')`, `Function('return 1')()`, `max(1); process.exit(1)`,
  `constructor`, `__proto__`, `globalThis`, `require("fs")` rejected in both `startKm` expression
  slots; an `<img onerror=…>`/`<script>` payload kept verbatim as data (accepted, never interpreted);
  unknown/`+601s`/`+0s`/`+1.5s`/empty pace tokens and `progress-0`/`progress-201`/`fill-2`/
  `progress-01`/`miles` distance tokens rejected with the segment path.
- **Semantic rules (AC-F03-7, REQ-F03-5):** undeclared session phase; phase outside
  `base|build|peak|taper`; duplicate phase; fractions summing to 0.99 and 1.01; `weeks.min >
  weeks.ideal` and `weeks.ideal > weeks.max`; `quality === long`; `fraction:1.5`,
  `fraction:0.55x`, `ab12`, `fraction:`, `fraction:0.1234567`; aggregation with an exact sorted path
  list; 1 000 issues for a 200-session document reported bounded, deterministic and each message
  ≤ 200 chars; never a partial `Template`.
- **CSV (AC-F03-8, REQ-F03-6):** a valid table + header `toStrictEqual` the expected `Template`
  (ids `csv-1`/`csv-2`, phase/slot/kind/segments, `templateSchema`-valid); every phase name, both
  contracted weekdays, a three-segment cell, and the documented rule that the row `distance_km`
  fills the first segment only when that item declares none; missing header / `null` header /
  structurally invalid header / a header carrying its own `sessions`; wrong header row, swapped
  columns, byte-order mark, blank-only table; wrong cell count, unknown day, unknown phase, empty
  kind, bad pace, empty segment item — all at `row <n>`; aggregated `row 1` + `row 3`; empty table
  (0 sessions) rejected at `sessions`; an off-grammar distance cell rejected through the shared
  semantic pipeline at `sessions.0.segments.0.distanceKm`; a control character carried by a cell
  rejected at `sessions.0.kind`; the supplied header is byte-identical afterwards and shares no
  reference with the result; the `header` option is ignored for `format: 'json'`.
- **Error contract (AC-F03-9, REQ-F03-2):** an `Error`/`TemplateValidationError` instance with
  `name`, a frozen `issues` array, the count-bearing message and a stack; no echo of a 401-char
  payload in the summary or in any issue; a hand-built issue list is deduplicated, sorted and
  counted.

`packages/planner/src/index.test.ts`: 5 → 7 tests (the exact runtime surface is now
`['PLANNER_LIMITS','TemplateValidationError','evaluateExpression','parseExpression',
'parsePaceToken','parseTemplate']`, pinned by exact sorted `toEqual`).

Red-first evidence: `parse-template.test.ts` was written first; before the module existed
`pnpm exec vitest run --project packages/planner` reported
`Test Files 1 failed | 4 passed (5)` / `Tests 219 passed (219)` with
`Cannot find module './parse-template'`. After the implementation the same command reports
`Test Files 5 passed (5)` / `Tests 274 passed (274)`.

## Commands Run
| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 502ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (exit 0) | `> eslint .` (no findings) |
| `pnpm typecheck` | PASS (exit 0, **8 `Done`**) | `packages/shared typecheck: Done` / `packages/planner typecheck$ tsc --noEmit` / `packages/planner typecheck: Done`; `Done` count = `8` |
| `env -u NODE_ENV pnpm test` | PASS (exit 0) | `Test Files  60 passed (60)` / `Tests  1759 passed (1759)` |
| `NODE_ENV=development pnpm test` | PASS (exit 0) | `Test Files  60 passed (60)` / `Tests  1759 passed (1759)` |
| `NODE_ENV=test pnpm test` | PASS (exit 0) | `Test Files  60 passed (60)` / `Tests  1759 passed (1759)` |
| `NODE_ENV=production pnpm test` | PASS (exit 0) | `Test Files  60 passed (60)` / `Tests  1759 passed (1759)` |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) | `dist/index.html 0.57 kB │ gzip: 0.34 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB │ gzip: 2.29 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache 7 entries (347.71 KiB)` |
| `pnpm exec vitest run --project packages/planner` | PASS (exit 0) | `Test Files  5 passed (5)` / `Tests  274 passed (274)` (config 15, expression 126, index 7, pace-token 73, parse-template 53) |
| `node --test tests/f01/workspace-contract.test.mjs` | 57 pass / 1 fail (expected, QA-only pin) | `# tests 58` / `# pass 57` / `# fail 1`; `not ok 5 - src contains exactly the eight F02 files` (the card's pre-authorized `src` 8 → 10 extension) |
| `node --test tests/f01/*.test.mjs` | 77 pass / 1 fail (same pin) | `# tests 78` / `# pass 77` / `# fail 1`, exactly `1` `not ok` line |
| `node --test tests/f04/*.test.mjs` | PASS (exit 0) | `# tests 121` / `# pass 121` / `# fail 0` |
| `node --test --test-concurrency=1 tests/phase-02/*/*.test.mjs` | PASS (exit 0) | `# tests 265` / `# pass 265` / `# fail 0` |
| `pnpm exec vitest run --config tests/phase-04/vitest.config.ts` | 326 pass / 11 fail (all point-in-time pins; see Known Gaps 1-4) | `Test Files  5 failed | 6 passed (11)` / `Tests  11 failed | 326 passed (337)` |

Increments vs the F02 gate baseline (`59 files / 1704 tests`): **+1 file** (`parse-template.test.ts`)
and **+55 tests** = 53 in `parse-template.test.ts` + 2 in `index.test.ts` (5 → 7); 1704 + 55 = 1759.

## Assumptions
1. **Path format.** Issue paths are dot-joined like `zod`'s own `issue.path.join('.')`
   (DR-25 B precedent): `sessions.0.segments.1.pace`, `progression.long.startKm`,
   `constraints.taperWeeks`, `phases.1.name`. The document root is `$` (REQ-F03-3's
   "`$`-rooted issue") and every CSV header issue is `header` (REQ-F03-6). CSV **row** issues are
   `row <n>` with `n` = the 1-based data-row index over non-empty lines (so it matches the produced
   id `csv-<n>`); a header-issue detail is `header.<field>`.
2. **Doc-wide length rule is a backstop, control rule is absolute.** Every string in the decoded
   value is checked for control characters **always**; the 500-character rule is reported when the
   shared schema **passes** (on a schema failure the schema's own, more precise per-field message is
   the one reported for that path, so a 501-character `startKm` yields one issue, not two). This is
   the card's design ("the 500-char rule is asserted doc-wide on top of the schema's per-field
   bounds"). The rule can only fire for a field a future schema leaves above 500 characters — no
   other field does today.
3. **Doc-wide limit denominator.** The byte limit is computed from code units with an explicit
   UTF-8 width table (no `TextEncoder`, no `node:` import) and stops at the first byte over the
   limit, so a 10 MB upload is cheap; a lone surrogate counts as 3 bytes (the replacement character),
   which is fail-closed.
4. **Aggregation scope.** Every schema-level and control-character issue of a malformed document is
   reported together; semantic rules run only after the schema passes (REQ-F03-5) and are merged into
   the same list when they fail. In the CSV path, header issues short-circuit the row scan (a table
   cannot be read without a valid header) and row issues short-circuit the assembled pipeline; each
   stage still aggregates internally.
5. **CSV `distance_km` mapping (card-silent; flagged for PM).** `TemplateSession` (F05, unchanged)
   has no session-level distance, so the row's `distance_km` becomes `segments[0].distanceKm` when
   that first item does not declare its own `distanceKm`; an explicit `type:<distanceKm>` in the
   segments cell wins. Items after the first keep exactly what the cell states. Documented and pinned
   by a test.
6. **CSV cell hygiene.** Only the **line** is trimmed (as REQ-F03-6 says for the header line) and
   empty lines are skipped; cells are not trimmed, so leading/trailing whitespace inside a cell is
   rejected by the cell grammar or by the doc-wide rules instead of being silently repaired. A `\r`
   is removed with the line trim, so CRLF tables work.
7. **CSV header validation.** The header is validated with the **shared schema**, not by a second
   hand-written validator: `templateSchema.safeParse({ ...header, sessions: [probe] })` with a
   schema-valid placeholder session, so the strict rules are the authority (no `zod` import). A failed
   probe reports `header` plus the field-level `header.<field>` details. A header carrying its own
   `sessions` is rejected at `header` rather than silently overridden.
8. **Pace/distance/expression messages are fixed English text** with no user data, and shared-schema
   messages are de-controlled and truncated to 200 characters — so no issue message can echo more
   than 200 characters of input, and the error summary carries only the issue count.
9. **`distanceKm` vocabulary derived from `PLANNER_LIMITS.distanceTokens`** (`fill`, `progress` exact;
   `progress-` prefix + `[1-9]\d{0,2}` and a numeric `1..200` bound); `planPhases`, `paceTokens` and
   `maxStringLength`/`maxTemplateBytes` are read from the same frozen object, never re-declared (the
   F01 literal guard stays green). The card's `1..200` progress bound and `1..104` test-week bound are
   module-local constants (no such key exists in `PLANNER_LIMITS` and `config.ts` is out of scope).
10. **Freshness.** The validated template is deep-copied with a JSON round-trip (a validated
    `Template` is JSON-safe by construction), so the result shares no reference with the decoded input
    or with `options.header`.
11. **`format` reading is defensive.** `options` is read through an `unknown` helper (a JavaScript
    caller may pass `null`), an absent `format` means `json`, and any value outside
    `'json' | 'csv'` is rejected with a `$` issue instead of guessing.

## Known Gaps
1. **`tests/f01/workspace-contract.test.mjs` is red locally (57/58, `tests/f01` 77/78)** — only
   `not ok 5 - src contains exactly the eight F02 files`. The card's QA-only line pre-authorizes the
   exact `src` set extension **8 → 10** (`parse-template.ts`, `parse-template.test.ts`). The developer
   edited no `tests/**` file. QA must apply it and re-measure `tests/f01` at **78/78**.
2. **The `tests/phase-04/f01-…` pins are red as pre-authorized (6 tests):**
   `f01-package-and-purity` → `SRC_FILES` (both arms) 8 → 10 and the exact `PRODUCTION_MODULES` /
   `COLOCATED_TEST_FILES` lists (+`parse-template.ts`, +`parse-template.test.ts`);
   `f01-barrel` → exact runtime surface 4 → **6**; `f01-guard-bite` → baseline leg green once
   `tests/f01` is extended (title/comment text "eight-file" → "ten-file"). All four files are named in
   the card.
3. **Card omission (PM/QA decision needed) — 5 further phase-04 reds are NOT named in the F03 card's
   QA-only line:** `tests/phase-04/f02-pace-tokens-and-expressions/f02-barrel.test.ts` (2)
   `dev-owned index.test.ts pins the exact four runtime names` and `exposes exactly the four runtime
   names (1 -> 4, additive)` → 6; and `f02-scope-boundary.test.ts` (3) `exact flat 8-file F02 set`,
   `stays flat (no nested files)` (`SRC_FILES` 8 → 10) and `changed and untracked paths under watched
   production roots stay inside the allowed list` (its `ALLOWED_PRODUCTION_PATHS` needs
   `parse-template{,.test}.ts`). Same class as the F02 gate's `G-04-F02-01` / DR-53 C: the F02 suite
   carries the same point-in-time facts. Measured with the phase-04 runner:
   **337 tests, 326 pass / 11 fail**, the other 6 being the card-named f01/dependency families. This
   is a card-scope gap, not a production defect — no developer file is at fault and nothing was
   lowered.
4. **DR-54's `D-04-F02-1` also shows up in that run** (`f01-package-and-purity` › `only imports
   relative modules, @coach/shared, @coach/fitness and vitest in tests`, failing on
   `expression.test.ts imports disallowed specifier "fs"`), exactly the pre-existing raw-text
   `importSpecifiers()` false positive the card's QA-only line authorizes QA to replace with
   TypeScript-AST detection. The F03 module's own specifiers are clean:
   `@coach/shared`, `./config`, `./expression`, `./pace-token`, and `vitest` in the colocated test.
5. **`packages/planner/src` is 10 files and the runtime surface is 6 names** — the numbers QA must
   pin, recorded as measured.
6. No other gaps: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck` (8 `Done`),
   `pnpm test` (60 files / 1759 tests ×4 `NODE_ENV`), `pnpm format:check`, `pnpm build` (pinned
   baseline), `tests/f04` 121/121 and the phase-02 node guards 265/265 (zero `not ok`) all pass.

## Safety-Critical Code To Review
- **The trust boundary itself (`parse-template.ts`)**: the only path from an uploaded file to a
  `Template`. Validation order is fixed (type → UTF-8 bytes → format → decode → doc-wide strings →
  strict shared schema → semantics) and every failure throws `TemplateValidationError`; no partial
  `Template` can escape, and nothing is ever repaired (control characters are rejected, not stripped
  — the Phase 4 half of `B-02-08`). **QA: adversarial matrices, the 262 144/262 145 and 500/501
  boundaries, `__proto__`/`constructor` payloads, control characters in every string position.**
- **No dynamic code**: `eval`, `Function`, dynamic `RegExp`, `Date`, randomness, logging, `node:`
  imports and network access are absent from the module (verified by grep for the F01 18-pattern
  table, which stays green); expression strings go to the hand-written F02 parser and are returned
  verbatim, never evaluated. **QA: source scan with bite controls + the eval-like template matrix.**
- **Aggregation cannot amplify**: issues are deduplicated, frozen and sorted by (path, message) with a
  code-unit comparator (no locale collation, no clock, no randomness), messages are de-controlled and
  capped at 200 characters, and the error summary carries only the count — so a 10 MB or 1 000-issue
  document cannot leak user text or blow up the caller. **QA: the 1 000-issue document, the
  401-character payload echo test, freeze/`name`/`instanceof` assertions.**
- **CSV parser**: line-oriented (no quoting, no dialect guessing), header row compared exactly, five
  cells enforced, `week` must equal a declared header phase, `day` must equal the header's quality or
  long weekday, pace cells must parse through `parsePaceToken`, ids are `csv-<n>`; the assembled
  document then re-enters the same schema/semantic pipeline. **QA: hostile tables (wrong columns, CRLF,
  BOM, empty cells, control characters, 0 rows) and the header-immutability proof.**
- **Fail-closed limit handling**: the byte limit and the string/control rules run before any
  interpretation, and the header probe means an invalid header can never steer row parsing.

---

## Rework 1

### Task
Gate `F03-parse-template-gate.md` → **SEND BACK**, rework loop **1**, instruction **R-01** only,
single defect **`D-04-F03-1`** (minor, delivered code, REQ-F03-3 + REQ-F03-6 / new AC-F03-12):
the CSV `distance_km` cell was validated only when the first segment item declared no distance of
its own, so an off-grammar token (`miles`), a control character (`fi\u0000ll`) or an empty cell was
silently dropped when it was unused. The cell is now validated **unconditionally** on every row,
before `buildCsvSegments` runs; a broken cell is exactly one issue at `row <n>` and the row yields
no session. Nothing else changed.

### Files Changed (rework 1)
- `packages/planner/src/parse-template.ts` — one new module-private constant, one new
  module-private predicate, one new check in the row parser (see "Change" below). No new export, no
  new file, no signature change; `packages/planner/src` stays exactly **10** files and the runtime
  surface exactly **6** names (`PLANNER_LIMITS`, `TemplateValidationError`, `evaluateExpression`,
  `parseExpression`, `parsePaceToken`, `parseTemplate`).
- `packages/planner/src/parse-template.test.ts` — **6** colocated tests added (274 → **280**) plus
  **one relocated assertion** (reported below, R-01 item 5).
- `docs/reports/phase-04/features/F03-parse-template-dev-report.md` — this `## Rework 1` section.

No edit to `tests/**`, PM docs, `.openidea/`, `.commandcode/taste/`, `package.json`,
`tsconfig.json`, `pnpm-lock.yaml`, `packages/shared/**`, `src/index.ts` or `src/index.test.ts`.
`git status --short` for the two delivered code files (both still untracked until the ACCEPT gate
authorizes the commit — the developer never commits):

```text
?? packages/planner/src/parse-template.ts
?? packages/planner/src/parse-template.test.ts
```

### Change (R-01 item 1-4)
`buildCsvSession` — the row parser the gate's line-numbered excerpt calls `parseRow`
(`parse-template.ts:260`, was `:277`; same function, only the gate's excerpt name differs, nothing
renamed) — validates cell 4 before the segments cell is built:

```ts
  const rowDistance = parseRowDistanceCell(distanceCell);
  if (rowDistance === null) {
    issues.push({ path: rowPath, message: CSV_DISTANCE_MESSAGE });
    return null;
  }

  const segments = buildCsvSegments(segmentsCell, rowDistance, issues, rowPath);
```

The new module-private predicate reuses the existing vocabulary — **no second token regex, no
re-declaration of the vocabulary, no new import**:

```ts
function parseRowDistanceCell(cell: string): number | string | null {
  const value = parseDistanceCell(cell);          // existing: DECIMAL_CELL_PATTERN -> number | string
  if (typeof value === 'number') {
    return isValidDistance(value) && Number.isFinite(value) ? value : null;
  }
  return isValidDistance(value) ? value : null;    // existing REQ-F03-5 predicate
}
```

- One shared source of truth: `isValidDistance` (`fill` / `progress` / `progress-<N>`, integer
  `1..200`) built on `PLANNER_LIMITS.distanceTokens`, so the CSV cell and a JSON `distanceKm`
  cannot diverge; a decimal cell is accepted only when it is finite and `> 0`
  (`DECIMAL_CELL_PATTERN` + `isValidDistance`'s `> 0` + `Number.isFinite` for `Number`'s
  `Infinity` edge).
- Failure shape is the existing row-level one: exactly **one** issue at the existing `row <n>`
  path, fixed English message `The distance cell must be a positive number or a distance token`
  (new module-private `CSV_DISTANCE_MESSAGE`, no user data echoed, 72 chars), then `return null` —
  identical in shape to the week/day/kind/cell-count errors above it. A control character is
  rejected by the grammar, never stripped or carried.
- Mapping untouched: a **valid** cell is still applied to `segments[0].distanceKm` only when that
  item declares none, and a valid-but-unused cell is still discarded with no issue. The
  segments-item distance path (`type:<distanceKm>` inside the cell) is unchanged and still reports
  through the semantic pipeline at `sessions.0.segments.0.distanceKm`.
- Untouched, as R-01 item 4 requires: header probing/BOM/column checks, week/day/kind/pace cell
  rules, ids `csv-<n>`, the assembled-document pipeline, doc-wide control/length rules,
  aggregation/sort/dedupe, the error contract, the JSON path, every pre-existing message text, the
  public surface and the barrel.

### Tests Added (R-01 item 5)
In `packages/planner/src/parse-template.test.ts`, CSV block (`REQ-F03-6`, `AC-F03-12`):

1. `rejects an off-grammar distance cell even when the first segment declares its own distance` —
   `miles`, `progress-0`, `progress-201`, `fill-2`, `0`, `0.0`, `-2` with segments `easy:fill`
   → exactly `['row 1']` each.
2. `rejects a control character in a distance cell and never strips it` — `fi\u0000ll`,
   `fill\u007f`, `\u0007progress` with `easy:fill` → exactly one issue at `row 1`, and the message
   contains neither the NUL nor the cell text (nothing stripped, nothing carried).
3. `rejects an empty distance cell even when the first segment declares its own distance` —
   `base,sat,easy,,easy:fill` → exactly one issue at `row 1`.
4. `accepts a valid distance cell the mapping rule then discards, mapping unchanged` — `fill`,
   `progress`, `progress-1`, `progress-200`, `0.5`, `42` with `easy:8` → accepted, and
   `segments[0]` is exactly `{ type: 'easy', distanceKm: 8 }` (the explicit item distance wins).
5. `keeps the used-cell mapping: the row value fills only an undeclared first segment` — `8` and
   `progress-1` applied to an undeclared first item, second item untouched (before/after identity
   of the used-cell mapping).
6. `still reports an off-grammar distance inside the segments cell at the segment path` —
   `easy:miles` in the segments cell still yields `sessions.0.segments.0.distanceKm`, i.e. the
   items' own grammar path is unchanged.

**Relocated assertion (reported per R-01 item 5, nothing deleted or relaxed):**
`rejects an off-grammar distance cell through the shared semantic pipeline` (which asserted
`sessions.0.segments.0.distanceKm` for `base,sat,easy,miles,easy`) is now
`rejects an off-grammar distance cell at the row path, before it can be used` and asserts the
**exact** single issue `{ path: 'row 1', message: <message> }`. The new `row <n>` path supersedes
the `sessions.0.*` path for the *same* rejection; the assertion was made stricter (whole-list
`toEqual` instead of a `toContain` membership check), and test 6 above keeps the `sessions.0.*`
coverage for the items' own distance grammar.

Red-first evidence: the four new/re-located row tests failed against the round-0 code —
`pnpm exec vitest run --project packages/planner` → `Test Files 1 failed | 4 passed (5)` /
`Tests 4 failed | 276 passed (280)`, each with `Error: Expected the source to be rejected`
(`parse-template.test.ts:789`, `:796`, `:808` and the exact-list assertion). After the fix the same
command reports `Test Files 5 passed (5)` / `Tests 280 passed (280)`.

### QA acceptance test
QA's red test `tests/phase-04/f03-parse-template/f03-csv.test.ts` › `[D-04-F03-1] rejects an
off-grammar distance cell even when the first segment declares its own distance (REQ-F03-6)` flips
**PASS unedited** (no developer edit to any `tests/**` file):

```text
$ npx vitest run --config tests/phase-04/vitest.config.ts f03-parse-template -t "D-04-F03-1" --reporter=verbose
 ✓ f03-parse-template/f03-csv.test.ts > AC-F03-8 — table and cell grammar > [D-04-F03-1] rejects an off-grammar distance cell even when the first segment declares its own distance (REQ-F03-6) 16ms
 Test Files  1 passed | 10 skipped (11)
      Tests  1 passed | 242 skipped (243)
```

Whole F03 QA suite: `Test Files 11 passed (11)` / `Tests 243 passed (243)` (was 242 pass / 1 fail).

### Commands Run (rework 1)
| Command | Result | Last output lines |
|---|---|---|
| `pnpm exec vitest run --project packages/planner` (before fix) | 4 fail (red-first) | `Test Files 1 failed \| 4 passed (5)` / `Tests 4 failed \| 276 passed (280)` / `Error: Expected the source to be rejected` |
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Done in 499ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (exit 0, 0 findings) | `> eslint .` (no output) |
| `pnpm typecheck` | PASS (exit 0, **8 `Done`**) | `packages/planner typecheck: Done` … `apps/web typecheck: Done`; `grep -c "typecheck: Done"` = **8** |
| `env -u NODE_ENV pnpm test` | PASS (exit 0) | `Test Files  60 passed (60)` / `Tests  1765 passed (1765)` |
| `NODE_ENV=development pnpm test` | PASS (exit 0) | `Tests  1765 passed (1765)` |
| `NODE_ENV=test pnpm test` | PASS (exit 0) | `Test Files  60 passed (60)` / `Tests  1765 passed (1765)` |
| `NODE_ENV=production pnpm test` | PASS (exit 0) | `Test Files  60 passed (60)` / `Tests  1765 passed (1765)` |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0, pinned baseline) | `dist/index.html 0.57 kB │ gzip: 0.34 kB` / `assets/index-By-q5NCC.css 7.22 kB │ gzip: 2.29 kB` / `assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache 7 entries (347.71 KiB)` |
| `pnpm exec vitest run --project packages/planner` | PASS (exit 0) | `Test Files  5 passed (5)` / `Tests  280 passed (280)` (config 15, expression 126, index 7, pace-token 73, parse-template 59) |
| `npx vitest run --config tests/phase-04/vitest.config.ts f03-parse-template` | PASS (exit 0) | `Test Files  11 passed (11)` / `Tests  243 passed (243)` |
| `npx vitest run --config tests/phase-04/vitest.config.ts` | PASS (exit 0) | `Test Files  22 passed (22)` / `Tests  581 passed (581)` — repeated **5 consecutive isolated runs, 581/581 each, 0 fail** |
| `node --test tests/f01/*.test.mjs` | PASS (exit 0) | `# pass 78` / `# fail 0` |
| `node --test tests/f04/*.test.mjs` | PASS (exit 0) | `# tests 121` / `# pass 121` / `# fail 0` |
| `node --test tests/f05/*.test.mjs` | PASS (exit 0) | `# tests 89` / `# pass 89` / `# fail 0` |

Increments: planner project 274 → **280** tests (+6); root suite 1759 → **1765** tests (+6), file
count unchanged at 60. `packages/planner/src` = **10** files (unchanged), runtime surface = **6**
names (unchanged, barrel untouched).

### Assumptions (rework 1)
1. **The gate's `parseRow` is this file's `buildCsvSession`** (`parse-template.ts:260`): the gate
   cited line numbers `277-322` from its own excerpt of the row parser. Nothing was renamed —
   renaming would be an unrequested change and a fresh name in the module.
2. **The row message is new and fixed** (`The distance cell must be a positive number or a distance
   token`, 72 chars, no user data). R-01 item 2 asks for a fixed English message without echoing
   user data; the row-level messages this sits beside use the same short declarative style
   (`The kind cell must not be empty`). No pre-existing message text was altered.
3. **`Number.isFinite` added on the numeric branch**: `Number('9'.repeat(400))` is `Infinity`, which
   `isValidDistance`'s `> 0` would accept. The card asks for a cell that "parses to a finite value
   `> 0`", so the finite check is part of the contracted rule, not a tightening of the JSON path
   (`isValidDistance` itself is untouched).
4. **Order inside a row is CSV column order**: week → day → kind → `distance_km` → segments, so a
   row with several broken cells reports the leftmost one (unchanged first-failure-per-row shape).
5. **Path choice**: the row cell reports at `row <n>` (the existing row-level path), not at
   `sessions.<i>.segments.0.distanceKm`, because the value never becomes a segment when the cell is
   broken; QA's row-error regex and the relocated dev assertion both accept `row <n>`, and the
   gate's AC-F03-12 names `row <n>`.
6. **One prose-only correction mid-rework**: the first wording of the new doc comment ended with
   "…the assembled document." — the F03 AC-F03-10 raw-text purity table
   (`/\bdocument\./`) matched that prose and turned `f03-purity.test.ts` red. The comment was
   reworded to "…the assembled template."; **no test was edited or relaxed** and the purity table
   still bites (its bite controls are asserted in the same file).

### Known Gaps (rework 1)
1. The gate's heavy regression families were **not re-run** in this rework pass beyond the ones
   listed above (`tests/f01` 78/78, `tests/f04` 121/121, `tests/f05` 89/89, phase-04 runner
   581/581; root vitest ×4 `NODE_ENV`; `tests/phase-02` and isolated Phase 03 were **not** re-run by
   the developer — the change is planner-local and QA re-verifies independently). Nothing was
   skipped or hidden: the phase-end regression runs everything.
2. `B-04-05` (an ergonomic empty `distance_km` cell for tables whose first item declares its own
   distance) stays **open as backlogged by PM** — this rework implements the gate's fail-closed
   grammar, exactly as R-01 requires; it does not change the CSV format.
3. No other gap: R-01 items 1-6 are implemented; the mapping rule, the public surface, the barrel,
   the JSON path and every pre-existing message are unchanged.

### Safety-Critical Code To Review (rework 1)
- **Fail-closed CSV cell (the defect fix)**: the row `distance_km` cell is now validated on every
  row before any use or discard, and a broken cell (off-grammar token, control character, empty)
  produces exactly one `row <n>` issue and no session — no repair, no strip, no silent drop. It
  reuses the REQ-F03-5 token predicate, so CSV and JSON cannot diverge. **QA: keep the
  `[D-04-F03-1]` case unedited, and extend the adversarial cell matrix (control characters at
  leading/trailing/middle positions, `progress-0`/`201`, `0`/`-0`/`Infinity`-shaped digit strings,
  empty cell with and without an explicit item distance) plus the valid-unused-cell no-issue case.**
- **No new runtime surface**: 10 `src` files, 6 barrel names, no new export, no new import, no
  dependency; the module stays pure (no clock, randomness, I/O, `node:`, `console.`, `eval`,
  `Function`; the AC-F03-10 table passes as raw text with its bite control intact).
