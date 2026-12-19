# F02 Test Report — Pace-token grammar and named-function expression parser

## Scope

F02 (`docs/reports/phase-04/features/F02-pace-tokens-and-expressions.md`, **DR-53 amended**), verified
against the phase-04 plan, DR-49 / DR-50 / DR-51 / **DR-53** and the dev report
(`docs/reports/phase-04/features/F02-pace-tokens-and-expressions-dev-report.md`).

QA deliverables (only files QA wrote in this pass):

- Acceptance suite `tests/phase-04/f02-pace-tokens-and-expressions/`
  (`helpers.ts`, `f02-pace-token.test.ts`, `f02-expression.test.ts`, `f02-purity-scan.test.ts`,
  `f02-barrel.test.ts`, `f02-scope-boundary.test.ts`, **`f02-mirror-equality.test.ts`** — new, DR-53 B3).
- DR-53 B authorized QA-only scoping edits to the F01 phase-04 suite:
  `tests/phase-04/f01-planner-skeleton-and-workspace-links/{f01-package-and-purity,f01-barrel,f01-guard-bite}.test.ts`.
- Pre-authorized `tests/f01/workspace-contract.test.mjs` planner `src` `4 → 8` extension (applied in
  the interrupted earlier pass; re-measured here). `tests/phase-04/**/helpers.ts` is **byte-identical**
  (no additive constant was needed).
- This report.

No production code, config, PM doc, memory-bank, `.openidea/` or taste file was edited by QA
(`git status --short -- tests/` lists only the four test files above plus the new `f02-*` directory).

## Environment

- clean clone: no — branch `phase-04-planner` at `c8931d9` with the uncommitted F02 working tree
  (the orchestrator commits after the gate; same convention as the F01 report).
- Node/pnpm per root manifest; dependencies from the committed lockfile
  (`pnpm install --frozen-lockfile` → `Lockfile is up to date, resolution step is skipped`).
- QA runner: `pnpm exec vitest run --config tests/phase-04/vitest.config.ts` (isolated, QA-owned).

### Test-first note

The implementation was already in the working tree (workflow order), so the AC tests could not be
observed red against a stub. Red→green evidence that *was* measurable:

1. **Guard adaptations (DR-53 B) are real red→green transitions.** Before the authorized edits the
   F01 phase-04 suite was red on the point-in-time pins F02 invalidates; after them those pins are
   green and still exact (8-file `src` set, 4-name runtime surface, stripped-but-biting purity scan).
   The failure messages of the six DR-53 A reds were reproduced, plus **one more** that DR-53 does
   not enumerate — see `D-04-F02-1`.
2. **QA's own F02 suite had a measurable red** that the scoping fix removed
   (`f02-scope-boundary` watched PM-owned `plan.md`/`state.md`, which PM legitimately edited under
   DR-53 A/D): `AssertionError: unexpected production changes: docs/reports/phase-04/plan.md,
   docs/reports/phase-04/state.md`. See N-04.
3. **Pin sensitivity (no prod mutation):** the deep-equality AST pin carries an in-test negative
   control (`mustParse('2 + 3 * 4')` is asserted **not** `toStrictEqual` the right-nested wrong tree)
   and the purity scan carries 14 planted-code bite controls plus a "planted as string ⇒ clean"
   control, so the pins are proven non-vacuous without touching production code.

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F02-1 (every token × every offset form) | `f02-pace-token.test.ts` (110 tests), `f02-mirror-equality.test.ts` | PASS | 8 tokens (`easy_slow`, `easy_fast`, `threshold`, `interval`, `rep`, `marathon`, `goal`, `current_race`) × `N ∈ {1, 5, 30, 600}` × `{bare, +Ns, -Ns}` = 32 parameterized cases, each `toStrictEqual({base, offsetSeconds})` with the sign applied; boundaries `N ∈ {1, 59, 60, 599, 600}`; `+600s`/`-600s` accepted, `+601s`/`-601s`/`+0s`/`-0s` rejected; fresh two-field object per call (no shared reference, mutation of a previous result leaks nothing); recorded `6 passed (6)` / `281 passed (281)` |
| AC-F02-2 (invalid pace strings → `null`, never throw) | `f02-pace-token.test.ts` | PASS | ~73-entry invalid matrix, one parameterized test each: `''`, spaces, leading/trailing/control/NBSP padding, unknown tokens (`tempo`, `fast`, `long`, `easy`, `easySlow`, `easy slow`, `easy-slow`), case variants (`EASY_SLOW`, `Goal`, `GOAL`), `+0s`/`-0s`/`+00s`/`+01s`/`+001s`, `+601s`/`+602s`/`+999s`/`+1000s`, `+1.5s`/`+1.0s`/`+1.s`/`+.5s`, `+s`/`+`/`-`, `+ 5s`/`+5 s`/`+5`/`+5m`/`+5S`, `+1m`, double signs (`++5s`, `+-5s`, `-+5s`, `--5s`), `+1_0s`, `+1e2s`, `easy_slow+1s+1s`, `<script>alert(1)</script>`, `` goal` ``, quotes, `goal+5s;alert(1)`, 500/501-char sources; 14 non-string casts (`null`, `undefined`, numbers, `NaN`, booleans, objects, arrays, `Symbol`, function, `new String`, hostile `toString`) → `null`, no throw, no coercion |
| AC-F02-3 (contracted AST incl. `binary`, precedence/nesting/evaluation) | `f02-expression.test.ts` (126 tests) | PASS | `parseExpression('max(longestRecentRunKm + 1, 10)')` pinned by **exact `toStrictEqual` over the closed six-variant union**, `binary` node included (`{kind:'binary',operator:'+',left:{kind:'variable',name:'longestRecentRunKm'},right:{kind:'number',value:1}}`); 8 further trees pinned by deep equality (`1 + 2 * 3`, `(1 + 2) * 3`, `2 + 3 * 4`, `10 - 3 - 2`, `8 / 4 / 2`, `2 * -3`, `max(1, 2) + 3`, `round((1 + 2) * 2.5)`) — **no "contains a node of this kind" pinning** (DR-53 D); evaluation `2 + 3 * 4` = 14 and `8 / 4 / 2` = 1 only through structure; `max(longestRecentRunKm + 1, 10)` = 11 / 10 / 101 for `longestRecentRunKm` 10 / 4 / 100; `round` half toward +∞ (`2.5→3`, `-2.5→-2`), variadic `max`/`min`; depth 8 accepted / 9 rejected (parens and calls), 500-char accepted / 501 rejected; every accepted tree re-validated against the closed union with **exact per-variant field sets** and negative controls (invented `sum` kind, extra field, `%` binary) |
| AC-F02-4 (eval-like/hostile sources rejected) | `f02-expression.test.ts` | PASS | 100+-entry hostile matrix, one parameterized test each: `eval('1')`, `eval("1")`, `Function('return 1')()`, `constructor`, `__proto__`, `prototype`, `globalThis`, `process.exit(1)`, `require('fs')`, `require('child_process')`, `import('fs')`, `import.meta`, backticks, `${eval("1")}`, `"1"`/`'1'`, `;`, `1; eval(1)`, `[1]`, `{a:1}`, `1e3`/`0x10`/`0b10`/`0o10`, `10 % 3`, `a.b`, `.toString()` chain, `& | ^ ? : = == =>! typeof void new this window document fetch Math.max foo(1) NaN Infinity`, wrong arities (`max()`, `max(1)`, `min(1)`, `round()`, `round(1, 2)`, `round(1, 2, 3)`, trailing/leading/empty commas), unbalanced parens, `max 1, 2`, `1 2`, `1, 2`, `1 +`, `.5`, `1.`, `1.2.3`, `1_000`, newline / CRLF / tab / NUL / NBSP / full-width digit, `<script>alert(1)</script>`, depth 9, 501-char source; every `ok:false` message names the offending fragment (`eval`, `Function`, `constructor`, `__proto__`, `globalThis`, `process`, `require`, `import`, `;`, `%`, `.`, `1e3`, `0x10`, backtick, `<`, `(`, arity, `,`); 15 non-string casts → `ok:false`, no throw; `globalThis.__pwned` stays `undefined` after parsing hostile payloads |
| AC-F02-5 (`evaluateExpression` fails closed, pure) | `f02-expression.test.ts` | PASS | `RangeError` (asserted `toBeInstanceOf(RangeError)`, never `TypeError`, never a bare string) for `1 / 0`, `0 / 0`, `1 / (2 - 2)`, overflow literals/results, unknown variable at evaluation (`/runsPerWeek/`), missing/`undefined`/`NaN`/`±Infinity`/`'4'`/`null`/`{}`/`[]`/`true`/`Symbol`/`4n` variable values, malformed variable nodes, malformed containers, and **20 malformed `binary` casts** (`%`, `Symbol`, `null`, `undefined`, `''`, `=` operators; missing/`null`/`undefined`/`Symbol`/string/number/`{}`/`[]` `left`/`right`; malformed nested `left`) — message names the problem (`operator`/`arithmetic`/`node`/`kind`/`left`/`right`/`finite`/`number`), no `TypeError` from `Symbol` interpolation (`B-03-06`); well-formed control node evaluates to 3; deep-frozen AST + frozen variables evaluate to 44 with no mutation (`JSON` snapshots unchanged, inputs still frozen); repeated evaluations deterministic; IEEE-754 (`1/3*3` = 1, `0.1+0.2`) |
| AC-F02-6 (no `eval`/`Function`/dynamic `RegExp`/clock/randomness/import in either module; closed AST) | `f02-purity-scan.test.ts` (23 tests), `f02-expression.test.ts` closed-union pin, **scoped F01 purity scan** | PASS | `pace-token.ts` and `expression.ts`: `importSpecifiers(source) === []`, no `from '…'`, no `require(`, no `export * from`; 8-rule table (eval, Function, dynamic `RegExp`, clock incl. `setTimeout`/`setInterval`, randomness/crypto, `console.`, I/O incl. `globalThis`, `node:` literal) → `purityViolations === []`; the pace regex is a module-level anchored literal (`/^…$/`), no `new RegExp`/`RegExp(`; no `innerHTML`/`dangerouslySetInnerHTML`/`document`/`window`/`WebAssembly`/`Atomics`/`importScripts`; 14 planted-code bite controls prove every rule fires, plus "allowed anchored regex/division is clean"; AST kinds limited to the six contracted variants with exact field sets (negative controls fail) |
| AC-F02-7 (barrel re-exports 3 runtime symbols by identity + 3 types; exact 4-name surface) | `f02-barrel.test.ts`, `f01-barrel.test.ts` (DR-53 B4), `packages/planner/src/index.test.ts` | PASS | `barrel.parsePaceToken/parseExpression/evaluateExpression` are `toBe`-identical to the module exports; `Object.keys(barrel).sort()` = `['PLANNER_LIMITS','evaluateExpression','parseExpression','parsePaceToken']` in **both** suites (exact sorted `toEqual`, no `toContain`/subset/length); barrel source only `export … from './config|./pace-token|./expression'`, three `export type` lines, no `import`, no `zod`/`@coach/`/`node:`, `PACKAGE_NAME` absent; types `PaceBase`/`PaceToken`/`ExpressionNode`/`ExpressionVariables` usable through the barrel; dev `index.test.ts` still pins the exact 4-name array |
| AC-F02-8 (no out-of-scope production change; `tests/f01` 78/78; F01 phase-04 suite green at the DR-53 B exact pins) | `f02-scope-boundary.test.ts`, `node --test tests/f01/*.test.mjs`, `f01-*` suite, `git status` | PASS (with `D-04-F02-1`) | `packages/planner/src` = exact flat 8-file set; `packages/planner/` = `node_modules package.json src tsconfig.json`; manifest dependency pin unchanged (no new dependency); watched production roots (`apps/ packages/ templates/ scripts/ db/ package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json eslint.config.js vitest.config.ts`) contain **only** the card's allowed production paths; `tests/f01` **78/78**, `tests/f04` **121/121** (and `dependency-contract.test.mjs` **8/8**), `tests/f05` **89/89**, Phase 02 node guards **265/265**, Phase 02 Vitest **47 files / 2371 tests**; DR-53 B pins green (8-file set, 4-name surface, scoped purity scan, 3-literal scan, bite title). One non-DR-53-B pin in the same F01 file remains red — `D-04-F02-1`, QA-owned false positive, no production impact, fix requires PM authorization |

## Adaptations and Rulings

- **N-01 — DR-53 B applied, exactly five edits, scoping-only and stricter.**
  1. `f01-package-and-purity.test.ts`: `SRC_FILES` → exact 8 (`config{,.test}.ts`, `expression{,.test}.ts`,
     `index{,.test}.ts`, `pace-token{,.test}.ts`), applied to **both** usage arms (`readdirSync` +
     `listFiles` + the virtual-probe arm) and still exact `toEqual` — no wildcard, `>=` or length check.
  2. Same file: the 18-pattern table is **byte-identical** and now applied (a) to an **exact pinned
     list of the four production modules**, raw text, and (b) to the colocated test files after
     **string/template-literal and comment stripping** via a single-pass scanner with an explicit
     string state (so a literal such as `'1 + 2 // comment'` is not treated as a comment), plus a
     bite control proving `const x = eval('1');` written as **code** still fails while the same
     text as a **string literal** is clean. QA scanned all four colocated test files, not only F02's
     two — stricter than DR-53 requires, and green. Measured raw-text hits in
     `expression.test.ts` before stripping: `eval`, `Function(`, `process.`, `require(` (exactly the
     AC-F02-4 payloads); after stripping: none.
  3. Same file: the literal re-declaration scan keeps `262144` / `262_144` / `compressed_plan` over
     all non-test `src` modules unchanged; the `longestRecentRunKm` arm is **removed** here and
     replaced by the behavioural equality pin in `f02-mirror-equality.test.ts` (N-03).
  4. `f01-barrel.test.ts`: exact sorted surface → `['PLANNER_LIMITS','evaluateExpression',
     'parseExpression','parsePaceToken']`; `PACKAGE_NAME` absence and the frozen-limit assertions
     untouched.
  5. `f01-guard-bite.test.ts`: title text only — "exact four-file pin" → "exact eight-file pin";
     every assertion unchanged (a planted `packages/planner/src/extra.ts` still fails the set,
     measured green).
  Nothing was deleted, skipped, focused or lowered; no tolerance, threshold or acceptance criterion
  moved.
- **N-02 — DR-53 D complied in QA's own suite.** The pre-DR-53 AC-F02-3 test pinned the AST
  *structurally* ("contains a node of this kind"), which DR-53 D forbids. It is replaced by exact
  deep-equality pins over the closed six-variant union including `binary` nodes, plus a
  `not.toStrictEqual` wrong-tree control, and by a 20-case malformed-`binary` `RangeError` matrix.
  My suite is authorized for this by DR-53 D ("QA must pin the AST by deep equality including the
  `binary` nodes … and must pin the malformed-binary matrix"). Suite size 268 → **281** tests.
- **N-03 — DR-53 B3 behavioural equality pin (new file `f02-mirror-equality.test.ts`, 10 tests).**
  `parsePaceToken` accepts exactly `PLANNER_LIMITS.paceTokens` (all eight parse with offset 0, `easy`
  / `tempo` / case variants → `null`, accepted set === contract set); `parseExpression` accepts
  exactly `PLANNER_LIMITS.expressionVariables` (each evaluates to its supplied value, a fifth
  identifier and `extra(...)` calls are `ok:false`, accepted set === contract set); the three
  contracted functions and no fourth; the mirrored bounds are pinned **behaviourally** at their
  edges — `maxStringLength` 500/501, `maxExpressionDepth` 8/9 (parens and nested calls), and
  `maxPaceOffsetSeconds` 600/601. The pre-existing text-scan arm on `longestRecentRunKm` was the
  overreach DR-53 B3 describes: a vocabulary token is now **provably equal** to the F01 authority
  rather than "absent from prose".
- **N-04 — QA's own scope-boundary arm scoped away from PM-owned docs.** `f02-scope-boundary`
  originally watched `docs/reports/phase-04/plan.md` and `state.md`; PM amends both in the same
  working tree under DR-53 A/D, so the arm measured the PM's authorship (measured red before the
  fix). The watched set is now production surfaces only; the developer deliverable stays positively
  pinned by the dev-report test and by `ALLOWED_PRODUCTION_PATHS`. This is a QA-suite scoping fix in
  QA's own file — no production assertion removed.
- **N-05 — Text left byte-identical where DR-53 B authorized assertions only.** The
  `AC-F01-6` describe title in `f01-package-and-purity.test.ts` still reads "exact flat four-file
  F01 set" while asserting the exact **8**-file set. DR-53 B1 authorizes the `SRC_FILES` constant,
  not titles (only B5 authorizes title text), so QA did not touch it. Cosmetic only; PM may amend
  the wording.
- **N-06 — Developer numbers reproduced independently.** `pnpm exec vitest run --project
  packages/planner` → `Test Files 4 passed (4)` / `Tests 219 passed (219)` (config 15, index 5,
  pace-token 73, expression 126); `node --test tests/f04/dependency-contract.test.mjs` → `8/8`;
  root `pnpm test` ×4 → `59 files / 1704 tests`; `pnpm typecheck` → **8 `Done`**;
  `pnpm build` → `dist/index.html 0.57 kB`, `dist/assets/index-By-q5NCC.css 7.22 kB`,
  `dist/assets/index-CT6Zp-1k.js 348.14 kB`, `precache 7 entries (347.71 KiB)` — identical to the
  pinned baseline. Dev report's claimed `tests/f01` red is gone (`78/78`).
- **N-07 — DR-53 A's red count is six; the measured count was seven.** The seventh
  (`f01-package-and-purity.test.ts` "only imports relative modules…") is described in
  `D-04-F02-1`. It pre-dates QA's DR-53 B edits and is not caused by them.

## Extra Checks

- security/XSS: no `eval`, `new Function`, dynamic `RegExp`, `import()`-execution, `WebAssembly`,
  `Atomics`, HTML sink or `document`/`window` in either module; every eval-like, template,
  prototype-chain (`__proto__`, `constructor`, `prototype`), `globalThis`/`process`/`require`/`import`
  payload is data and is rejected at parse; hostile strings never touch the global object
  (`globalThis.__pwned` undefined); pace parsing is regex-only against a module-level literal, with
  an explicit `typeof` guard (non-strings never throw, never coerce); `evaluateExpression` `typeof`-
  checks every node/operator/operand before message interpolation (`B-03-06`), so `Symbol`/`null`
  casts yield `RangeError`, never `TypeError`.
- privacy invariants: no I/O, no network, no logging, no storage, no clock, no randomness in either
  module; no request bodies, tokens, emails, notes or health data anywhere in the suite; all inputs
  are synthetic constants.
- boundaries: offsets 1/59/60/599/600 vs 0/601; expression length 500 vs 501; depth 8 vs 9 (parens
  and calls); `max`/`min` arity 2 accepted vs 1 rejected; `round` exactly 1; empty/min/max arguments;
  empty and whitespace-only sources; 500-char and 501-char pace sources.
- determinism/flakiness: no clock, no randomness, no network, no sleeps (the only timing-sensitive
  work is the pre-existing guard-bite temp copy, bounded at 60 s and green in 7.7 s). F02 suite run
  **3×**: `6 passed (6)` / `281 passed (281)` every time — zero flakes. The one red described in
  `D-04-F02-1` was reproduced 3× (deterministic, not a flake).
- offline / 375 px: not applicable (no UI, no rendering, no template document in this feature).
- regression (earlier phases, this branch): `tests/f01` **78/78**, `tests/f04` **121/121**,
  `tests/f05` **89/89** (the former `D-04-F01-01` / `B-04-02` red is closed — DR-53 E's 89/89
  measurement reproduces), Phase 02 node guards **265/265**, Phase 02 Vitest **47 files / 2371
  tests**, planner project **4 files / 219 tests**, root `pnpm test` ×4 **59 files / 1704 tests**,
  `pnpm lint` exit 0, `pnpm format:check` "All matched files use Prettier code style!",
  `pnpm install --frozen-lockfile` exit 0, `pnpm typecheck` 8 `Done`, `pnpm build` = pinned baseline.
  The only non-zero result in the whole sweep is `D-04-F02-1`.

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| D-04-F02-1 | minor (QA-owned guard overreach; **pre-existing**, not caused by F02 code, not by QA's DR-53 B edits; no production impact; needs a PM authorization record, no rework loop) | DR-53 B (guard scope) / F02 card §"Allowed Files"; F02 REQ-F02-4 & AC-F02-4 (the hostile literals must exist) | `pnpm exec vitest run --config tests/phase-04/vitest.config.ts f01-planner-skeleton-and-workspace-links` → `Test Files 1 failed \| 4 passed (5)` / `Tests 1 failed \| 55 passed (56)`; failing test `f01-package-and-purity.test.ts` › "only imports relative modules, @coach/shared, @coach/fitness and vitest in tests"; message `expression.test.ts imports disallowed specifier "fs": expected false to be true`. Root cause: that arm scans **raw text** with `importSpecifiers()`, whose regex matches `require("fs")` / `import("fs")` inside the **string literals** the AC-F02-4 matrix requires (`packages/planner/src/expression.test.ts:304-305,346-347`). Evidence it pre-exists: `git show HEAD:tests/phase-04/…/f01-package-and-purity.test.ts` contains the identical arm, and `expression.test.ts` is unchanged by QA. | Expected: the arm flags only **real** import/`require`/`import()` specifiers, so `expression.test.ts`'s hostile literals are data and the F01 suite is 56/56. Actual: `55/56`, one false positive attributable to text-inside-strings. **Fix not applied** (outside DR-53 B's five edits; a mechanism change needs PM sign-off). **Naive stripping would be wrong**: every genuine specifier in that arm lives in a string literal, so" strip literals" would make the guard vacuous (always empty). Proposed authorization-ready fix for **DR-54**: replace the raw-text `importSpecifiers()` call in that one arm with TypeScript-AST detection over the same 8-file set (`ts.createSourceFile` + walk for `ImportDeclaration` / `ExportDeclaration` module specifiers, `ImportEqualsDeclaration` external refs, and `import()`/`require()` **CallExpression** nodes), which ignores string literals by construction and keeps every allowed external (`@coach/shared`, `@coach/fitness`, `vitest` in `*.test.ts`) and the relative-only rule intact — stricter, not weaker. |

No blocker or major defect against F02 was found; no developer action is required for F02.

## Verdict

PASS WITH NOTES

- AC-F02-1 … AC-F02-7 verified green with measured evidence; AC-F02-8 verified for the production
  scope, `tests/f01` **78/78** and every **DR-53 B** exact pin.
- QA suite: `tests/phase-04/f02-pace-tokens-and-expressions` — **6 files / 281 tests, 3× green**
  (zero flakes, zero `not ok`). Phase-04 totals: **11 files / 337 tests, 336 passed, 1 failed** — the
  single failure is `D-04-F02-1`, a QA-owned false positive in an F01 pin that DR-53 B does not
  authorize QA to change.
- All root gates reproduce: install 0, lint 0, typecheck **8 `Done`**, test ×4 **59 files / 1704
  tests**, format 0, build = pinned baseline; regressions `tests/f01` 78/78, `tests/f04` 121/121,
  `tests/f05` 89/89, Phase 02 265/265 + 2371/2371.
- Notes: N-01 … N-07 above; DR-53 B's "six red" count measured as **seven** (N-07).
- **PM action requested before/at the gate:** record DR-54 authorizing the AST-based scoping fix for
  `D-04-F02-1` (text and rationale above) so the F01 suite can reach 56/56; until then F02 itself is
  fully verified and no rework loop is consumed.
