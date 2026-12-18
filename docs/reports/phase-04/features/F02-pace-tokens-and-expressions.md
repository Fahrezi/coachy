# F02 — Pace-token grammar and named-function expression parser

## Goal

Give Phase 4 the two hand-written, pure parsers the template rules depend on: the regex-only pace
grammar (`<token>[+N s|-N s]`) and a tiny expression language with the three named functions
`max`, `min`, `round` — no `eval`, no `Function`, no general evaluator. Nothing here touches a
template document; both are plain functions later features compose.

## Spec References

- `COACH_APP_BUILD_PLAN_V2.md` §4.1 ("Pace grammar (parse with a regex, never `eval`):
  `<token>` or `<token>+<N>s` or `<token>-<N>s`. Tokens: `easy_slow`, `easy_fast`, `threshold`,
  `interval`, `rep`, `marathon` (from the current VDOT), `goal` (from the goal time),
  `current_race`") and ("Expression strings like `"max(longestRecentRunKm + 1, 10)"` must be
  implemented as a small fixed set of named functions (`max`, `min`, `round`) with a hand-written
  parser, not a general evaluator").
- `AGENTS.md` Architecture Invariants (no `eval`, no `Function`, strict TypeScript, pure package).
- `docs/reports/decisions.md` DR-49, **DR-50 §A1-§A3** (the PM grammar/limit defaults), DR-51.

## Requirements

- REQ-F02-1: `packages/planner/src/pace-token.ts` exports `parsePaceToken(source: string): PaceToken
  | null` — a **single anchored regex** over the eight tokens from `PLANNER_LIMITS.paceTokens`,
  optional `+N s` / `-N s` suffix with `1 ≤ N ≤ PLANNER_LIMITS.maxPaceOffsetSeconds` (600).
  Anything else returns `null` (never throws, never `eval`). `null` for non-strings, empty string,
  leading/trailing space, an unknown token, `+0s`, `-0s`, a lowercase/uppercase variant, `+s`,
  `+1.5s`, `+1m`, `+001s`, or a second sign.
- REQ-F02-2: `PaceToken = { base: PaceBase; offsetSeconds: number }` where `PaceBase` is the union
  of the eight `PLANNER_LIMITS.paceTokens` literals and `offsetSeconds` is a signed integer
  (positive for `+Ns`, negative for `-Ns`, `0` when absent). No other field; a fresh object per call;
  inputs are strings (untrusted) — the parser never coerces, never strips, never guesses.
- REQ-F02-3: `packages/planner/src/expression.ts` exports `ExpressionNode` (a closed union of
  `{ kind: 'number', value }`, `{ kind: 'variable', name }`, and the three call nodes, each with a
  `kind` that names the function and an `arguments` array) and
  `parseExpression(source: string): { ok: true; node: ExpressionNode } | { ok: false; message: string }`.
  Grammar: `expr := term (('+'|'-') term)*`, `term := factor (('*'|'/') factor)*`,
  `factor := number | variable | call | '(' expr ')'`, `call := ('max'|'min'|'round') '(' expr
  (',' expr)* ')'`. Precedence and left-associativity as written — no unary minus except as the
  leading character of a numeric literal, no exponent operator, no strings, no booleans.
- REQ-F02-4: Accepted tokens are only: decimal numeric literals (`10`, `1.5`, no `1e3`, no hex), the
  four variables of `PLANNER_LIMITS.expressionVariables`, the three functions of
  `PLANNER_LIMITS.expressionFunctions`, `+ - * / ( ) ,` and spaces. Everything else is rejected with
  a message naming the offending fragment: any other identifier (incl. `eval`, `Function`,
  `constructor`, `__proto__`, `prototype`, `globalThis`, `process`, `require`, `import`), strings,
  backticks, `;`, `{`, `}`, `[`, `]`, `=>`, `=`, `.`, `!`, `&`, `|`, `?`, `:`, `^`, `%`, or a
  newline. Length > `PLANNER_LIMITS.maxStringLength` (500) characters is rejected; nesting depth >
  `PLANNER_LIMITS.maxExpressionDepth` (8) is rejected.
- REQ-F02-5: Arity rules enforced at parse time: `max`/`min` take **at least 2** arguments, `round`
  takes **exactly 1**. An empty argument list, a trailing comma, or `round(a, b)` is rejected.
- REQ-F02-6: `evaluateExpression(node: ExpressionNode, variables: ExpressionVariables): number` is
  pure and deterministic: `max`/`min` of all arguments, `round` = `Math.round` (half up toward
  +∞), arithmetic in IEEE-754 doubles. It throws a `RangeError` naming the problem when an unknown
  variable name reaches it, when a variable value is not a finite number, when the result is not
  finite (`NaN`/`±Infinity`, including division by zero), or when the node is not a valid
  `ExpressionNode` (a `typeof` check first, so a `Symbol` cast cannot produce a `TypeError` —
  `B-03-06` lesson). The AST and the variables object are never mutated.
- REQ-F02-7: Neither module imports anything (no `@coach/shared`, no `zod`, no `node:`); no `eval`,
  `new Function`, `RegExp` built from user input (the pace regex is a module-level literal), no
  clock, no randomness, no `console.`.
- REQ-F02-8: `packages/planner/src/index.ts` re-exports the runtime symbols
  (`parsePaceToken`, `parseExpression`, `evaluateExpression`) by relative path and their types with
  `export type`; the barrel stays relative-only.

## Scope In

- `packages/planner/src/pace-token.ts`, `packages/planner/src/expression.ts`, one colocated
  `*.test.ts` per module, the `src/index.ts` re-export lines, the barrel test update.

## Scope Out

- Template document parsing (`parseTemplate`, F03), pace **resolution** from a VDOT/goal (F04 —
  this feature only parses a token into `{ base, offsetSeconds }`), distance tokens, CSV, anything
  in `templates/**`.

## Interface Contract

```ts
export type PaceBase = 'easy_slow' | 'easy_fast' | 'marathon' | 'threshold' | 'interval' | 'rep'
  | 'goal' | 'current_race';
export interface PaceToken { base: PaceBase; offsetSeconds: number }
export function parsePaceToken(source: string): PaceToken | null;

export type ExpressionNode =
  | { kind: 'number'; value: number }
  | { kind: 'variable'; name: 'longestRecentRunKm' | 'avgWeeklyKm4w' | 'runsPerWeek' | 'experienceMonths' }
  | { kind: 'max'; arguments: ExpressionNode[] }
  | { kind: 'min'; arguments: ExpressionNode[] }
  | { kind: 'round'; arguments: [ExpressionNode] };
export interface ExpressionVariables {
  longestRecentRunKm: number; avgWeeklyKm4w: number; runsPerWeek: number; experienceMonths: number;
}
export function parseExpression(source: string):
  | { ok: true; node: ExpressionNode } | { ok: false; message: string };
export function evaluateExpression(node: ExpressionNode, variables: ExpressionVariables): number;
```

## Allowed Files

Developer:

- `packages/planner/src/pace-token.ts`, `packages/planner/src/pace-token.test.ts`
- `packages/planner/src/expression.ts`, `packages/planner/src/expression.test.ts`
- `packages/planner/src/index.ts`, `packages/planner/src/index.test.ts` (additive: **three** new
  runtime names — `parsePaceToken`, `parseExpression`, `evaluateExpression`; runtime surface
  **1 → 4** names — corrected at the F01 gate, DR-52 G)
- `docs/reports/phase-04/features/F02-pace-tokens-and-expressions-dev-report.md`

**QA-only (pre-authorized, DR-51):** `tests/f01/workspace-contract.test.mjs` — the planner exact
`src` set extends additively **4 → 8** files (`expression{,.test}.ts`, `pace-token{,.test}.ts`);
the block stays exact `deepStrictEqual`, nothing removed or lowered. `tests/phase-04/f02-*` is QA's
own new suite.

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F02-1 | Every token × every offset form parses: the eight tokens bare, with `+Ns` and `-Ns` for `N` ∈ {1, 5, 30, 600} → `{ base, offsetSeconds }` with the sign applied | `pace-token.test.ts` + QA table |
| AC-F02-2 | Invalid pace strings return `null` (never throw): non-strings, `''`, spaces, unknown token, `+0s`, `+601s`, `+1.5s`, `+s`, `+1m`, `easy_slow+1s+1s`, `EASY_SLOW`, `easySlow`, `<script>alert(1)</script>`, 501-char string | `pace-token.test.ts` + QA matrix |
| AC-F02-3 | `parseExpression('max(longestRecentRunKm + 1, 10)')` → `ok: true` with the contracted AST and evaluates to `max(longestRecentRunKm + 1, 10)`; nesting, parentheses and precedence (`1 + 2 * 3` = 7, `(1 + 2) * 3` = 9) correct | `expression.test.ts` |
| AC-F02-4 | Eval-like and hostile sources are rejected (`ok: false`): `eval('1')`, `Function('return 1')()`, `constructor`, `__proto__`, `globalThis`, `process.exit(1)`, backticks, `=>`, `;`, `1; eval(1)`, `[1]`, `{a:1}`, `1e3`, `0x10`, `10 % 3`, `a.b`, `max()`, `max(1)`, `round(1, 2)`, `max(1,)`, `(1`, `1 2`, newline, 501-char source, depth 9 | `expression.test.ts` + QA matrix |
| AC-F02-5 | `evaluateExpression` fails closed with `RangeError` naming the problem for division by zero, an unknown variable, a non-finite variable, a `Symbol`/`null` node cast; the AST and the variables object are not mutated; results are deterministic | `expression.test.ts` |
| AC-F02-6 | No `eval`, `new Function`, dynamic `RegExp`, clock, randomness or import in either module (QA source scan with bite controls) | QA source scan |
| AC-F02-7 | The barrel re-exports the three runtime symbols by identity and the three types; `packages/planner/src/index.test.ts` runtime-surface array gains exactly the three names | `index.test.ts` + `tests/f01` |
| AC-F02-8 | No file outside the allowed list changed; `tests/f01` measured **78/78** after the additive `src`-set extension (78 was measured at the F01 gate; the extension changes no test count) | `tests/f01` |

## Required Test Coverage

- happy path: the eight tokens, the three functions, variables, arithmetic, precedence, nesting to
  depth 8, a 500-character accepted expression.
- boundaries: `N` = 1 / 600 accepted, 0 / 601 rejected; depth 8 accepted, 9 rejected; length 500
  accepted, 501 rejected; `max` with 2 arguments accepted, 1 rejected; `round` exactly 1.
- invalid input: the full invalid matrices above, non-string casts (`null`, `undefined`, numbers,
  objects, arrays, `Symbol`) on both functions.
- failure modes: division by zero, non-finite variable, unknown variable at evaluation, malformed
  `ExpressionNode` cast.
- security/XSS: eval-like sources, `__proto__`/`constructor` chains, script payloads, no dynamic
  code execution path, no dynamic regex.
- privacy invariants: no I/O, no network, no logging of inputs.
- offline / 375 px: not applicable (no UI).

## Risks / Notes

- The grammar is intentionally narrow: no exponent, no unary minus, no functions beyond the three.
  A template needing more is rejected at `parseTemplate` — the correct fail-closed behavior for
  external data (DR-50 §A1).
- `B-03-06` precedent: every guard checks `typeof` before interpolating a value into a message.
- The accepted offset ceiling (600 s) is a PM default; it bounds a hostile offset without inventing
  a pacing rule (real offsets are ≤ 60 s).
