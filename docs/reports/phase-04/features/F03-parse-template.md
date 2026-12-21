# F03 — `parseTemplate(json | csv)`

## Goal

The single trust boundary for an uploaded template: `parseTemplate(source, options?)` validates a
JSON document (or a CSV session table plus header) into a `Template` — zod strict-schema first, then
the 256 KB / 500-character limits, the regex-only pace grammar, the distance tokens, the
named-function expression syntax, the phase cross-references and the `tests[].week` grammar.
Unknown fields, control characters and eval-like strings are **rejected**, never repaired.

## Spec References

- `COACH_APP_BUILD_PLAN_V2.md` §4.1 ("The template is declarative data only: no code, no
  expressions beyond the pace grammar below. Reject unknown fields, files larger than 256 KB, and
  strings longer than 500 characters"), the example JSON, the pace grammar and expression rules,
  and the Phase 3 prompt line "CSV format: `week,day,kind,distance_km,segments` (pace tokens) ->
  converted to the same Template structure".
- `COACH_APP_BUILD_PLAN_V2.md` §4.2 item 5 (`tests` placement), Appendix B (a 5K time trial in
  week 1 when fitness is stale, half-marathon test at ~55 %).
- `AGENTS.md` (validate all external input with zod; all free text is untrusted).
- `docs/reports/decisions.md` DR-27 (`Template` is structure-only; the Phase 4 boundary),
  **DR-50 §A1-§A4** (parseTemplate contract + the `B-02-08` Phase 4 half), DR-49, DR-51.
- `packages/shared/src/domain/template.ts` (the schema and its per-field bounds).

## Requirements

- REQ-F03-1: `parseTemplate(source: string, options?: ParseTemplateOptions): Template` in
  `packages/planner/src/parse-template.ts`. `options.format` defaults to `'json'`. It returns a
  `Template` (the shared schema's type, verbatim — expression strings stay strings, never
  evaluated), or throws `TemplateValidationError`.
- REQ-F03-2: `TemplateValidationError extends Error` with `name === 'TemplateValidationError'` and
  a readonly `issues: readonly TemplateIssue[]` where `TemplateIssue = { path: string; message:
  string }`; `message` is a fixed English summary including the issue count, and never echoes a
  user string longer than 200 characters (no HTML sink, no interpolation of the whole document).
  Issues are **aggregated** (not first-only) and emitted in a deterministic order (sorted by
  `path`, then `message`).
- REQ-F03-3: Limits, checked before any interpretation: `source` must be a string; its UTF-8 byte
  length must be ≤ `PLANNER_LIMITS.maxTemplateBytes` (262 144) — a 10 MB or 256 KB + 1 byte source
  is rejected with a `$`-rooted issue and **no parsing attempted**; every string anywhere in the
  document (after JSON/CSV decoding) must be ≤ `PLANNER_LIMITS.maxStringLength` (500) characters;
  **no string may contain a control character** (`U+0000`–`U+001F`, `U+007F`) — rejected with the
  field path (this is the Phase 4 half of `B-02-08`: fail closed, do **not** strip).
- REQ-F03-4: JSON path: `JSON.parse` inside a single guarded step (a malformed document is an issue
  with a fixed message, never an uncaught `SyntaxError` leak of document text); the decoded value
  must be a plain object; then `templateSchema.safeParse` from `@coach/shared` (the planner never
  imports `zod`); zod issues are mapped to `{ path: dotted path, message }`. Unknown keys are
  rejected by the strict schema at every level.
- REQ-F03-5: After the schema passes, the semantic checks (each an issue path + fixed message):
  - every `sessions[].phase` names a declared phase;
  - every `phases[].name` is one of `PLANNER_LIMITS.planPhases` (`base`, `build`, `peak`, `taper`),
    no duplicate phase name, `|Σ fractions − 1| ≤ 1e-9`;
  - `weeks.min ≤ weeks.ideal ≤ weeks.max`;
  - `weekPattern.quality !== weekPattern.long`;
  - every segment `pace` parses via `parsePaceToken` (F02) — `null` is an issue;
  - every string `distanceKm` is a `PLANNER_LIMITS.distanceTokens` form: `fill`, `progress`, or
    `progress-<N>` with integer `N` in `1..200`; a numeric `distanceKm` must be `> 0`;
  - every string `progression.long.startKm` / `progression.quality.startKm` parses via
    `parseExpression` (F02) with `ok: true`; a numeric `startKm` is accepted as is;
  - `progression.long.stepKm` / `quality.stepKm`: `0` means "hold" and is accepted; a negative value
    is rejected by the schema;
  - every `tests[].week` is an integer in `1..104` or a string matching
    `^fraction:(0(\.\d{1,6})?|1(\.0{1,6})?)$` (i.e. the fraction is in `[0, 1]`);
  - `constraints.taperWeeks` is `< weeks.max` (a taper longer than the plan cannot be placed).
- REQ-F03-6: CSV path: `options.header` is **required** for `format: 'csv'` (a
  `TemplateHeader`, i.e. the `Template` without `sessions`); a missing/invalid header is an issue at
  `header`. The CSV text is parsed line by line: the first non-empty line must be exactly
  `week,day,kind,distance_km,segments` (trimmed; no BOM, no other column, no other order); every
  later non-empty line is one session row with exactly five cells (a wrong cell count is an issue
  with a `row <n>` path). Cell grammar: `week` = a phase name declared in `header.phases` (the
  `phase` of the produced session); `day` = a weekday id that equals `header.weekPattern.quality`
  (slot `quality`) or `header.weekPattern.long` (slot `long`) — any other weekday is an issue;
  `kind` = a non-empty string; `distance_km` = a number or a distance token, **validated on every row,
  unconditionally, before the value is used or discarded** (an off-grammar token, a control character
  or an empty cell is an issue at `row <n>` — never silently dropped); `segments` = `;`
  separated items `type[:distanceKm[:pace]]` with a non-empty `type` (a `pace` cell must parse via
  `parsePaceToken`, a `distanceKm` cell as in REQ-F03-5). **CSV `distance_km` mapping** (PM default,
  DR-50 §A2 / the F03 gate N-04): a valid row value becomes `segments[0].distanceKm` **only when that
  first item declares none**; an explicit `type:<distanceKm>` in the segments cell wins; a valid but
  unused cell is discarded without an issue. Session ids are `csv-<rowNumber>` (the
  1-based data-row index; ≤ 100 chars). The assembled document (header + rows) then goes through
  **the same** schema + semantic pipeline as JSON, and the result is a `Template`.
- REQ-F03-7: The returned `Template` is a fresh object (no shared references with the input, no
  mutation of `options.header`), deterministic for the same input, and contains no evaluated
  expression, no pace number and no derived distance.
- REQ-F03-8: Purity: no clock, no randomness, no I/O, no `node:` import, no `console.`, no `eval`,
  no `new Function`; imports only `@coach/shared`, relative modules and (test files only) `vitest`.
  The barrel gains `parseTemplate`, `TemplateValidationError` and the `TemplateFormat`,
  `TemplateIssue`, `TemplateHeader`, `ParseTemplateOptions` types.

## Scope In

- `packages/planner/src/parse-template.ts` (+ colocated `parse-template.test.ts`), the `src/index.ts`
  re-export lines, `src/index.test.ts` additive names.

## Scope Out

- Generating a plan (F04), the built-in template files (F05), diff/rebaseline (F06). No change to
  `packages/shared/src/domain/template.ts` (its bounds stay what they are; the extra 500-char and
  control-character rules live in the planner's boundary).

## Interface Contract

```ts
export type TemplateFormat = 'json' | 'csv';
export interface TemplateIssue { path: string; message: string }
export class TemplateValidationError extends Error {
  readonly issues: readonly TemplateIssue[];
}
export type TemplateHeader = Omit<Template, 'sessions'>;
export interface ParseTemplateOptions { format?: TemplateFormat; header?: TemplateHeader }
export function parseTemplate(source: string, options?: ParseTemplateOptions): Template;
```

## Allowed Files

Developer:

- `packages/planner/src/parse-template.ts`, `packages/planner/src/parse-template.test.ts`
- `packages/planner/src/index.ts`, `packages/planner/src/index.test.ts`
- `docs/reports/phase-04/features/F03-parse-template-dev-report.md`

**QA-only (pre-authorized, DR-51):** `tests/f01/workspace-contract.test.mjs` — planner exact `src`
set **8 → 10** files (`parse-template{,.test}.ts`), additive and exact. `tests/phase-04/f03-*` is
QA's own suite.

**QA-only (standing rule, DR-53 C — added at the F02 gate-prep):** the F01 phase-04 suite carries the
same point-in-time facts and **must** be extended in this feature's QA pass, additively and exactly,
nothing removed or lowered:

- `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-package-and-purity.test.ts` — exact
  `SRC_FILES` **8 → 10** (both usage arms, still a flat exact `toEqual` set).
- `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-barrel.test.ts` — exact runtime
  surface **4 → 6** names, per this card's REQ/Interface Contract enumeration (the enumeration
  governs the names; DR-51 B gives the count).
- `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-guard-bite.test.ts` — title/comment
  text only ("eight-file pin" → "ten-file pin"); assertions unchanged.
- **Also authorized (DR-54, added at the F02 gate):** `f01-package-and-purity.test.ts`'s **import
  arm** — the raw-text `importSpecifiers()` scan false-positives on string-literal payloads (F02's
  AC-F02-4 `require("fs")` / `import("fs")`), leaving the F01 suite 55/56 and the phase-04 runner
  336/337 (`D-04-F02-1`, pre-existing, not F02 code). If the fix has not landed before this QA pass,
  apply it here: TypeScript-AST detection (`ImportDeclaration` / `ExportDeclaration` specifiers,
  `ImportEqualsDeclaration` external refs, `import()`/`require()` `CallExpression` nodes) over the
  same exact file set, allowing the exact same specifiers, **plus a bite control** (a real
  `import 'fs'` written as code still fails) — stricter, nothing lowered; naive literal-stripping is
  **rejected** as vacuous. Report as measured: F01 suite **56/56**, phase-04 runner green, `tests/f01`
  **78/78**.

**QA-only (standing rule, DR-55 — added at the F03 QA authorization; supersedes the DR-53 C
enumeration):** **every** earlier phase-04 QA pin file is in scope for this feature's QA pass —
`tests/phase-04/f01-…/**`, `tests/phase-04/f02-…/**` and, going forward,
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
added to every exact surface/barrel array, every new file to every exact file set; **(4) preserve bite
controls** — every negative control, bad sample and guard-bite/mutant proof kept and still biting on a
removed **or** extra entry; **(5) report diffs** — the QA test report lists each edited file with the
before → after value per assertion and states that (1)-(4) hold, and the PM gate reviews that diff.
Anything that cannot be done under (1)-(4) — a genuine loosening, a production-behaviour dispute, or a
red caused by delivered code — is **not** edited: QA **stops and reports** it. Production code,
`tests/f01/**`, `tests/f02…f07/**`, `tests/f04/**`, `tests/phase-02/**`, `tests/phase-03/**`, the F05
snapshot and every AC/tolerance/threshold are **out of scope**.

**Measured reds this QA pass must close (DR-55 §D; the `f02` reds are the `G-04-F03-01` card
omission):** the 6 card-named `f01` reds above, plus the **5 not previously named** —
`tests/phase-04/f02-pace-tokens-and-expressions/f02-barrel.test.ts` (2: "dev-owned index.test.ts pins
the exact four runtime names"; "exposes exactly the four runtime names (1 -> 4, additive)" → **6**
names) and `f02-scope-boundary.test.ts` (3: "exact flat 8-file F02 set"; "stays flat (no nested
files)" — `SRC_FILES` **8 → 10**; "changed and untracked paths under watched production roots stay
inside the allowed list" — `ALLOWED_PRODUCTION_PATHS` `+parse-template.ts`, `+parse-template.test.ts`).


## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F03-1 | The §4.1 example template parses to a `Template` equal to the decoded JSON (round-trip, expression strings untouched, no derived values) and is deterministic across calls | `parse-template.test.ts` + QA |
| AC-F03-2 | Unknown field at any level is rejected with a `TemplateValidationError` naming the parent path (root, `constraints`, a session, a segment, a test) | QA matrix |
| AC-F03-3 | Size limits: a 10 MB document and a 262 144 + 1 byte document are rejected at `$`; exactly 262 144 bytes is accepted; a 501-character string anywhere is rejected; a 500-character string is accepted | QA matrix |
| AC-F03-4 | Control characters in any string (`\u0000`, `\n`, `\t`, `\u007f`) are rejected with the field path and never stripped (`B-02-08` Phase 4 half) | QA matrix + round-trip proof |
| AC-F03-5 | An eval-like string (`"eval('1')"`, `"Function('return 1')()"`, `"max(1); process.exit(1)"`) is rejected wherever an expression is accepted, and a template containing one never executes anything (no `eval`/`Function` in the module) | QA scan + case table |
| AC-F03-6 | Pace tokens validated by the F02 grammar: an unknown token, `+601s`, `+0s`, `+1.5s` are issues; all eight tokens and their valid offsets are accepted | quote F02 table |
| AC-F03-7 | Semantic rules: undeclared session phase, a phase name outside `base|build|peak|taper`, duplicate phase, fractions summing to 0.99 / 1.01, `weeks.min > weeks.ideal`, `quality === long`, a bad `distanceKm` token (`progress-0`, `progress-201`, `fill-2`), a `tests[].week` of `fraction:1.5` / `fraction:0.55x` / `ab12`, `taperWeeks ≥ weeks.max` — each an issue with a deterministic path; the issue list is aggregated and sorted | QA matrix |
| AC-F03-8 | CSV: a valid CSV + `header` converts to a `Template` whose `sessions` carry the contracted `phase`/`slot`/`kind`/segments/ids; a missing header, a wrong header row, a wrong cell count, an unknown day, an unknown phase, a bad pace in the segments cell are issues with `row <n>` paths; the assembled template satisfies `templateSchema` | QA fixture + empty CSV (0 sessions → rejected: `sessions` min 1) |
| AC-F03-9 | No input mutation (the `header` object is byte-identical after the call); `TemplateValidationError` is an `Error` instance with `name`, `issues` readonly and a bounded message; non-string sources rejected with a `RangeError`-free issue | `parse-template.test.ts` |
| AC-F03-10 | Purity scan (no `eval`/`Function`/clock/randomness/`node:`/`console.`) and no `zod` import in `packages/planner/src` | QA source scan |
| AC-F03-11 | Barrel gains exactly `parseTemplate`, `TemplateValidationError` (runtime) + the four types; `packages/planner/src/index.test.ts` runtime-surface array grows by exactly two names; `tests/f01` measured **78/78** after the additive `src`-set extension (78 measured at the F01 gate, DR-52 G) | `index.test.ts` + `tests/f01` |
| AC-F03-12 | **Added at the F03 gate (rework 1, `D-04-F03-1`).** The CSV `distance_km` cell is validated **unconditionally**: an off-grammar token (`miles`), a control character (`fi\u0000ll`) and an empty cell are each an issue at `row <n>` and are never silently dropped, **including when the first segment item declares its own `distanceKm`**; a valid cell is applied to `segments[0].distanceKm` only when that item declares none, and a valid unused cell is discarded without an issue | QA `f03-csv.test.ts` › `[D-04-F03-1] …` (must flip PASS **unedited**) + the dev colocated cases in R-01 |

## Required Test Coverage

- happy path: the §4.1 example; the built-in CSV fixture; all eight pace tokens; all distance
  tokens; all four phase names in any order; `tests[].week` as integer and `fraction:0.55`.
- boundaries: 262 144 / 262 145 bytes; 500 / 501 characters; `progress-1` / `progress-200` /
  `progress-201`; `fraction:0` / `fraction:1` / `fraction:0.123456` / `fraction:0.1234567`;
  `taperWeeks` = `weeks.max - 1` accepted, `weeks.max` rejected; empty CSV rejected.
- invalid input: unknown field (every template level incl. module-private helpers), missing required
  field, wrong type, `__proto__`/`constructor` payload, JSON array/`null`/number root, malformed
  JSON, non-string source, CSV wrong header/columns/day/phase.
- failure modes: aggregated issues (≥ 2 issues in one document, all reported, sorted); a document
  with 1000 issues is still bounded and fast (no quadratic blowup); no partial `Template` returned.
- security/XSS: eval-like and script payloads in `name`, `author`, `label`, `kind`, `pace`,
  `startKm`; `<img onerror>` kept as data (accepted or rejected), never interpreted; control
  characters rejected; the message never echoes more than 200 characters of user data.
- privacy invariants: no I/O, no network, no logging of template content.
- offline / 375 px: not applicable (no UI).

## Risks / Notes

- `zod` is reached only through `@coach/shared`'s exported `templateSchema`; `safeParse` failure
  yields `error.issues`, so no zod import is needed (REQ-F01-4 / DR-49).
- The 500-char rule is asserted **doc-wide** on top of the schema's per-field bounds (the spec says
  "strings longer than 500 characters" without naming a field) — the schema's tighter field bounds
  continue to apply.
- `parseTemplate` returns the shared `Template` type unchanged: the generator (F04) is the only
  consumer of the parsed expression strings and pace tokens. This keeps a template round-trip exact
  and the JSON file human-editable.
- `options.header` for CSV is a PM default (DR-50 §A2): one `Template` type, no hidden built-in
  coupling.
- **Gate amendment (rework 1, `D-04-F03-1`, AC-F03-12):** the CSV `distance_km` cell grammar is
  unconditional. The delivered round-0 code validated the cell only when it was used, so an off-grammar
  token, a control character or an empty cell was silently dropped when the first segment item
  declared its own distance — fail-open untrusted input at the trust boundary. Fixed in `parseRow`
  (validate before `buildCsvSegments`, reuse the REQ-F03-5 token predicate, issue at `row <n>`,
  return `null`); no new export, file or runtime name. QA's red test was the acceptance test and must
  flip PASS **unedited**.
- **Note (F03 gate N-01):** the shared schema bounds `constraints.taperWeeks` at `MAX_TAPER_WEEKS = 16`
  (`packages/shared/src/domain/template.ts:59`), so the `taperWeeks < weeks.max` rule above is only
  reachable with `weeks.max ≤ 16`; the §4.1 `weeks.max = 40` template exercises the **schema** bound
  instead. No criterion changed.
- **Ergonomics tension recorded** (backlog `B-04-05`): a table whose first segment declares its own
  distance still needs a grammar-valid `distance_km` cell (e.g. `fill`); a future template-format
  revision may allow an empty cell — not this phase.
