# F02 Developer Report

## Task
F02 — Pace-token grammar and named-function expression parser

## Files Changed
- `packages/planner/src/pace-token.ts` (new)
- `packages/planner/src/pace-token.test.ts` (new)
- `packages/planner/src/expression.ts` (new)
- `packages/planner/src/expression.test.ts` (new)
- `packages/planner/src/index.ts` (additive barrel re-exports: `parsePaceToken`, `parseExpression`, `evaluateExpression` + types)
- `packages/planner/src/index.test.ts` (barrel identity/type tests; exact runtime surface 1 → 4)
- `docs/reports/phase-04/features/F02-pace-tokens-and-expressions-dev-report.md` (this report)

No file outside the card's Allowed Files was edited by the developer. `git status --short` also shows
pre-existing/unrelated entries (`.commandcode/taste/taste.md`, `.openidea/`) that were not touched.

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
# focused planner suite
pnpm exec vitest run --project packages/planner
```

## Tests Added
- `pace-token.test.ts` (73 tests):
  - exact vocabulary sync with `PLANNER_LIMITS.paceTokens` + `maxPaceOffsetSeconds` 600;
  - all 8 tokens × bare / `+Ns` / `-Ns` for magnitudes 1, 2, 5, 30, 59, 60, 599, 600;
  - fresh two-field object per call;
  - invalid matrix: non-strings, empty/whitespace, case variants, unknown tokens, `+0s`/`-0s`,
    `+601s`/`-601s`, `+1.5s`, `+01s`/`+001s`, `+s`, `+1m`, double sign, HTML/script payloads,
    control/Unicode whitespace, 501+ char strings;
  - non-string casts never throw.
- `expression.test.ts` (126 tests):
  - vocabulary sync with `PLANNER_LIMITS` variables/functions/maxStringLength/maxExpressionDepth;
  - contracted call AST + arithmetic, precedence, left-associativity, parentheses, variables,
    `max`/`min`/`round` (rounding half up toward +∞), nested calls, negative numeric literal as factor,
    IEEE-754 arithmetic, fresh parse results;
  - boundaries: parentheses depth 8 accepted / 9 rejected, call depth 8 accepted / 9 rejected,
    500-char expression accepted / 501 rejected, `max`/`min` 2+ args accepted / 1 rejected,
    `round` exactly 1;
  - invalid/hostile matrix: eval-like and `Function` strings, `constructor`, `__proto__`,
    `prototype`, `globalThis`, `process.exit(1)`, `require`, `import`, backticks, quotes, `;`,
    `=>`, `{}`, `[]`, `1e3`, `0x10`, `%`, `a.b`, wrong arity, trailing/empty commas, `(1`, `1 2`,
    newline, comments, control chars, oversize source;
  - offending-fragment message checks; non-string casts return `ok:false` without throwing;
  - `evaluateExpression`: division by zero, non-finite results/literals, unknown variable,
    non-finite/missing variable values, malformed `ExpressionNode` casts (`Symbol`/`null`/etc.)
    fail closed with `RangeError` (no `TypeError`), invalid variables container, no AST/variable
    mutation (deep-frozen inputs), deterministic repeated evaluation.
- `index.test.ts` (3 → 5 tests): identity of the three runtime functions, type re-export usability,
  exact runtime surface `['PLANNER_LIMITS','evaluateExpression','parseExpression','parsePaceToken']`,
  `PACKAGE_NAME` still absent.

## Commands Run
| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 491ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (exit 0) | `> eslint .` (no findings) |
| `pnpm typecheck` | PASS (exit 0, **8 `Done`**) | `packages/shared typecheck: Done` / `packages/planner typecheck$ tsc --noEmit` / `packages/planner typecheck: Done`; `Done` count = `8` |
| `env -u NODE_ENV pnpm test` | PASS (exit 0) | `Test Files  59 passed (59)` / `Tests  1704 passed (1704)` |
| `NODE_ENV=development pnpm test` | PASS (exit 0) | `Test Files  59 passed (59)` / `Tests  1704 passed (1704)` |
| `NODE_ENV=test pnpm test` | PASS (exit 0) | `Test Files  59 passed (59)` / `Tests  1704 passed (1704)` |
| `NODE_ENV=production pnpm test` | PASS (exit 0) | `Test Files  59 passed (59)` / `Tests  1704 passed (1704)` |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) | `apps/web build: dist/index.html 0.57 kB │ gzip: 0.34 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB │ gzip: 2.29 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache 7 entries (347.71 KiB)` |
| `pnpm exec vitest run --project packages/planner` | PASS (exit 0) | `Test Files  4 passed (4)` / `Tests  219 passed (219)` (config 15, index 5, pace-token 73, expression 126) |
| `node --test tests/f01/workspace-contract.test.mjs` | 57 pass / 1 fail (expected known gap) | `# tests 58` / `# pass 57` / `# fail 1`; `not ok 5 - src contains exactly the four F01 files` (`tests/f01` is QA-only; the pre-authorized additive `src`-set extension **4 → 8** is listed in the card for QA) |
| `node --test tests/f04/dependency-contract.test.mjs` | PASS (exit 0) | `# tests 8` / `# pass 8` / `# fail 0` |

Red-first evidence: before implementing, `pnpm exec vitest run --project packages/planner` failed with
`Test Files 3 failed | 1 passed (4)` because `./pace-token` and `./expression` did not exist; after
implementation the same command reports `4 passed (4)` / `219 passed (219)`.

## Assumptions
1. **Contract gap — `ExpressionNode` binary variant (flagged for PM).** The card's Interface Contract
   lists only `number`, `variable`, `max`, `min`, `round`, yet REQ-F02-3 requires `+ - * /` arithmetic
   and AC-F02-3 requires parsing/evaluating `max(longestRecentRunKm + 1, 10)`, `1 + 2 * 3`, `(1 + 2) * 3`.
   Those cannot be represented without an arithmetic node. I implemented the minimal additive closed
   variant `{ kind: 'binary'; operator: '+' | '-' | '*' | '/'; left: ExpressionNode; right: ExpressionNode }`
   alongside the five contracted variants; no contracted name/signature changed. This should be
   recorded/amended by PM rather than treated as a silent deviation.
2. **No imports in the two modules (REQ-F02-7 / AC-F02-6).** `pace-token.ts` and `expression.ts` import
   nothing; the eight pace tokens, offset bound (600), variable/function vocabularies, length limit (500)
   and depth limit (8) are module-local constants matching `PLANNER_LIMITS`, and the colocated tests pin
   exact equality with `PLANNER_LIMITS` so drift fails `pnpm test`.
3. **Nesting depth definition.** Depth counts recursive parenthesis and call-argument nesting (8 allowed,
   9 rejected); a flat binary chain does not increment depth, so a 500-character flat arithmetic expression
   is accepted as required.
4. **Negative numeric literal.** A `-` immediately followed by a digit in operand position is a numeric
   literal (`-5`, `max(-1, -2)`); elsewhere `-` is binary subtraction. Unary `+` is rejected and
   exponent/hex/binary/octal forms are rejected.
5. **Whitespace and characters.** Only ASCII space (`U+0020`) is accepted as whitespace; newline,
   carriage return, tab, other control characters and non-ASCII characters are rejected fail-closed.
6. **Numeric literals.** Syntax is digits with optional `.digits` (no leading `.`, no trailing `.`);
   a huge literal that overflows to `Infinity` parses as a decimal literal and `evaluateExpression`
   fails closed with `RangeError` because the result is non-finite.
7. **Evaluation.** `variables` must be a non-null non-array object; a reached variable without an own
   property throws `RangeError` naming the variable; malformed nodes are `typeof`-checked before any
   message interpolation (`B-03-06`).
8. **Pace grammar.** One module-level anchored literal regex over the eight tokens in §4.1 order plus
   `([+-])([1-9]\d{0,2})s`; the `1..600` bound is enforced numerically after the match (rejects `+0s`,
   `+601s`, `+001s`, `+1.5s`, `+1m`, double signs, spaces).

## Known Gaps
1. **Card AST gap (blocker for PM/QA decision, already flagged in Assumption 1):** `ExpressionNode`
   in the card omits arithmetic nodes required by its own grammar/AC-F02-3; delivered as additive
   `binary` node. PM should record/amend the card before the gate.
2. **`tests/f01/workspace-contract.test.mjs` is red locally (`57/58`) only on
   `src contains exactly the four F01 files`.** The card marks this QA-only (pre-authorized additive
   `src` set **4 → 8**, exact-set extension). The developer did not edit any `tests/**` file; QA must
   apply the extension and re-measure `tests/f01` (expected **78/78**).
3. No other gaps: `pnpm lint`, `pnpm typecheck` (8 `Done`), `pnpm test` (59 files / 1704 tests ×4
   `NODE_ENV`), `pnpm format:check`, `pnpm build`, and `tests/f04/dependency-contract.test.mjs` (8/8)
   pass as measured above.

## Safety-Critical Code To Review
- **Pace parser (`pace-token.ts`)**: regex-only, single module-level anchored regex literal (no dynamic
  `RegExp`, no `eval`, no code execution), zero imports; `typeof` guard returns `null` for non-strings;
  strict anchor rejects surrounding whitespace, unknown/case variants, second sign, `+0s`, `+601s`,
  `+001s`, `+1.5s`, `+1m`, script payloads, control chars; fresh object per call. **QA: adversarial/source
  scan + invalid matrix.**
- **Expression parser/evaluator (`expression.ts`)**: hand-written tokenizer + recursive descent, zero
  imports, no `eval`/`Function`/dynamic `RegExp`/clock/randomness/`console`/I/O; rejects every
  non-grammar character and unknown identifier (`eval`, `Function`, `constructor`, `__proto__`,
  `prototype`, `globalThis`, `process`, `require`, `import`, etc.), strings, template syntax, comments,
  control chars; enforces 500-char length and depth 8; arity `max`/`min` ≥ 2, `round` = 1.
  `evaluateExpression` is pure/deterministic, never mutates AST or variables, and fails closed with
  `RangeError` naming the problem for division by zero, non-finite variable/result, unknown variable,
  malformed nodes with `typeof`-first checks so `Symbol`/`null` casts cannot raise `TypeError`.
  **QA: source scan with bite controls + hostile input matrix + malformed-node casts + AST contract
  review (see Assumption 1).**
