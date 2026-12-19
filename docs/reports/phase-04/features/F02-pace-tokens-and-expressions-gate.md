# F02 Gate — Pace-token grammar and named-function expression parser

- Result: **ACCEPT** (rework loop 0; one **QA-only** condition, **DR-54**, must close before the
  Phase 04 phase gate)
- Rework loop: **0/3**
- Evidence checked: dev report `features/F02-pace-tokens-and-expressions-dev-report.md`; QA test
  report `features/F02-pace-tokens-and-expressions-test-report.md` (verdict **PASS WITH NOTES**,
  **0 blocker / 0 major / 1 minor `D-04-F02-1`**, **AC-F02-1 … AC-F02-8 PASS**); commands and
  excerpts in both reports; PM review of the five authorized DR-53 B test diffs and of the
  delivered contract (pace grammar, closed six-variant AST, evaluator, barrel).
- Open defects: **none against F02.** `D-04-F02-1` (minor, **QA-owned guard overreach, pre-existing,
  not F02 code**) is **fix-authorized now, QA-only** → §2, **DR-54**, backlog **`B-04-04`**; no
  rework loop consumed, state not blocked, F02 does not reopen for it.
- Next: **F03** — `parseTemplate(json | csv)` (`features/F03-parse-template.md`) → developer builds
  F03; the next QA pass applies the DR-54 fix (unless the orchestrator schedules a dedicated QA
  pass first) and re-measures the phase-04 suite green.

## 1. Why ACCEPT

QA verdict is **PASS WITH NOTES** with **0 blocker / 0 major** and every acceptance criterion
evidenced by QA's own measured commands (WORKFLOW.md §2d). F02's own suite is
`tests/phase-04/f02-pace-tokens-and-expressions` — **6 files / 281 tests, 3× green, zero flakes**.
The single minor defect is a **pre-existing QA-owned guard overreach in an F01 pin**, outside F02's
allowed files and outside F02's contract (§2); it is fixed now rather than backlogged, so it does not
weaken F02's acceptance.

| AC | Result | Evidence accepted (as measured by QA) |
|---|---|---|
| AC-F02-1 | PASS | 8 tokens × `N ∈ {1,5,30,600}` × `{bare,+Ns,-Ns}` = 32 exact `toStrictEqual({base, offsetSeconds})` cases with sign applied; boundaries `N ∈ {1,59,60,599,600}` accepted, `0`/`601` rejected; fresh two-field object per call (no shared reference) |
| AC-F02-2 | PASS | ~73-entry invalid matrix, one parameterized test each: non-strings / 14 casts (`null`, `undefined`, numbers, `NaN`, booleans, objects, arrays, `Symbol`, function, `new String`, hostile `toString`), spaces/padding/control/NBSP, unknown + case variants, `+0s`/`-0s`/`+00s`/`+001s`, `+601s`…`+1000s`, `+1.5s`/`+1.0s`/`+1.s`/`+.5s`, `+s`/`+`/`-`, `+1m`/`+5S`/`+1e2s`/`+1_0s`, double signs, `easy_slow+1s+1s`, `<script>alert(1)</script>`, 500/501-char sources → `null`, no throw, no coercion |
| AC-F02-3 | PASS | `parseExpression('max(longestRecentRunKm + 1, 10)')` pinned by **exact `toStrictEqual` over the closed six-variant union incl. `binary`**; 8 further trees by deep equality; **no "contains a node of this kind" pinning** (DR-53 D), plus an in-test `not.toStrictEqual` wrong-tree control; `2 + 3 * 4` = 14 and `8 / 4 / 2` = 1 **through structure only**; `max(...)` = 11 / 10 / 101 for 10 / 4 / 100; `round` half toward +∞; depth 8 accepted / 9 rejected (parens and calls); 500-char accepted / 501 rejected; every accepted tree re-validated against the closed union with exact per-variant field sets |
| AC-F02-4 | PASS | 100+-entry hostile matrix, one test each: `eval('1')`, `Function('return 1')()`, `constructor`, `__proto__`, `prototype`, `globalThis`, `process.exit(1)`, `require('fs')`, `import('fs')`, `import.meta`, backticks, `${…}`, quotes, `;`, `[1]`, `{a:1}`, `1e3`/`0x10`/`0b10`/`0o10`, `10 % 3`, `a.b`, `=>`/`=`/`!`/`&`/`&#124;`/`?`/`:`, wrong arities, `(1`, `1 2`, `1, 2`, `1 +`, `.5`, `1.`, `1.2.3`, `1_000`, newline/CRLF/tab/NUL/NBSP/full-width digit, depth 9, 501 chars; every `ok:false` message names the offending fragment; 15 non-string casts → `ok:false`; `globalThis.__pwned` stays `undefined` |
| AC-F02-5 | PASS | `RangeError` (asserted `toBeInstanceOf(RangeError)`, never `TypeError`) for `1 / 0`, `0 / 0`, `1 / (2 - 2)`, overflow literals/results, unknown variable at evaluation, missing/`undefined`/`NaN`/`±Infinity`/`'4'`/`null`/`{}`/`[]`/`true`/`Symbol`/`4n` variable values, malformed variable nodes/containers, and **20 malformed `binary` casts** (`%`/`Symbol`/`null`/`undefined`/`''`/`=` operator; missing/`null`/`Symbol`/string/number/`{}`/`[]` `left`/`right`; malformed nested `left`) with `typeof`-first checks, no `TypeError` from `Symbol` interpolation (`B-03-06`); deep-frozen AST + frozen variables evaluate with no mutation; repeated evaluation deterministic; IEEE-754 (`1/3*3` = 1, `0.1+0.2`) |
| AC-F02-6 | PASS | `pace-token.ts` and `expression.ts`: `importSpecifiers(source) === []`, no `from '…'`, no `require(`, no `export * from`; 8-rule purity table (eval, `Function`, dynamic `RegExp`, clock, randomness/crypto, `console.`, I/O, `node:`) → `[]`; pace regex is a module-level anchored literal; no `innerHTML`/`document`/`window`/`WebAssembly`/`Atomics`/`importScripts`; **14 planted-code bite controls** + an allowed anchored-regex/division control; AST kinds limited to the six contracted variants with exact field sets (negative controls fail) |
| AC-F02-7 | PASS | `barrel.parsePaceToken/parseExpression/evaluateExpression` `toBe`-identical to the module exports; `Object.keys(barrel).sort()` = `['PLANNER_LIMITS','evaluateExpression','parseExpression','parsePaceToken']` in **both** the QA and the dev suite (exact sorted `toEqual`); barrel source only the three relative `export … from` lines + three `export type` lines, no `import`, no `zod`/`@coach/`/`node:`, `PACKAGE_NAME` absent; the four types usable through the barrel |
| AC-F02-8 | PASS (with `D-04-F02-1`) | `packages/planner/src` = exact flat **8**-file set; `packages/planner/` = `node_modules package.json src tsconfig.json`; manifest/dependency pin unchanged (no new dependency, no lockfile change); watched production roots contain **only** the card's allowed production paths; `tests/f01` **78/78**, `tests/f04` **121/121** (`dependency-contract.test.mjs` **8/8**), `tests/f05` **89/89**, Phase 02 node guards **265/265**, isolated Phase 02 Vitest **47 files / 2371 tests**; every **DR-53 B** exact pin green (8-file set, 4-name surface, scoped purity scan, 3-literal scan, bite title). The one remaining red in that F01 file is `D-04-F02-1` (§2) |

Root gates reproduced by QA: `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0
with **8 `Done`**, `pnpm test` **59 files / 1704 tests** in all four `NODE_ENV` values (unset,
`development`, `test`, `production`), `pnpm format:check` 0, `pnpm build` = pinned baseline
(`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7 entries /
347.71 KiB); planner project **4 files / 219 tests** (config 15, index 5, pace-token 73,
expression 126). No file outside the F02 allowed list changed; the developer edited no `tests/**`
file and flagged both gaps before the gate. **`B-04-02`'s closure measurement reproduces:
`node --test tests/f05/*.test.mjs` → 89/89, zero `not ok`** (the former `D-04-F01-01` red is closed).

## 2. `D-04-F02-1` — DECIDED: fix now, QA-only (DR-54); no rework, not backlog-only

**Defect (minor, QA-owned guard overreach, pre-existing, not F02 code).**
`tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-package-and-purity.test.ts` › "only
imports relative modules, @coach/shared, @coach/fitness and vitest in tests" scans **raw text** with
`importSpecifiers()`, whose regex also matches `require("fs")` / `import("fs")` **inside string
literals** — and AC-F02-4 *requires* exactly those hostile literals to exist in
`packages/planner/src/expression.test.ts:304-305,346-347`. Measured: `tests/phase-04/f01-…` **55/56**,
whole phase-04 suite **336/337**, deterministic 3/3. Evidence it pre-dates QA's DR-53 B edits:
`git show HEAD:…/f01-package-and-purity.test.ts` contains the identical arm and `expression.test.ts`
is unchanged by QA. The arm is green in every earlier gate because F02 is the first planner feature to
add colocated tests carrying eval-like literals.

**Both alternatives PM rejected:**

1. **Backlog only** — the phase-04 suite would still be **336/337** at the Phase 04 gate. A QA suite
   cannot be red at a phase gate (`B-01-06` precedent), and this red is a *false positive*: nothing is
   wrong with F02, so a red gate number would misstate the phase.
2. **"Strip string literals, then scan"** — wrong, and QA says so: every genuine module specifier in
   that arm *is* inside a string literal, so stripping would make the guard vacuous (always `[]`).

**Authorized (DR-54), QA-only, scoping-only and strictly stronger.** In that one arm of that one file,
replace the raw-text `importSpecifiers()` call with **TypeScript-AST detection** over the same exact
8-file set (`ts.createSourceFile` + a walk for `ImportDeclaration` / `ExportDeclaration` module
specifiers, `ImportEqualsDeclaration` external references, and `import()` / `require()`
**CallExpression** nodes). String literals are ignored **by construction**, so the AC-F02-4 payloads
stop being counted while every real specifier still is. Terms, binding on QA and on the gate:

- **Scope: that one file, that one arm**, plus the cosmetic title fix of N-05 (§4) and the removal of
  the now-dead raw-text helper from that file **only if** no other arm uses it. Nothing else in
  `tests/phase-04/f01-…/**`, `tests/f01/**`, `tests/phase-02/**`, `tests/f04/**`, `tests/phase-03/**`
  or the F02 suite changes.
- **Nothing lowered:** the exact flat **8**-file `src` set, the exact allowlist (relative modules,
  `@coach/shared`, `@coach/fitness`, `vitest` in tests), the 18-pattern purity table (byte-identical),
  the scoped production/test-file arms with their 14 bite controls, the `262144`/`262_144`/
  `compressed_plan` arms, the barrel assertions and the guard-bite suite stay as they are.
- **Stricter, provably:** the AST arm must keep a **bite control** — a genuine `import … from 'fs'` /
  `require('fs')` / `import('fs')` written as **code** still fails the arm, while the same text as a
  string literal is clean. No `skip`/`todo`/`only`, no early return, no empty-set shortcut.
- **Closure condition (reported as measured, not tuned):** the whole F01 phase-04 suite
  `f01-planner-skeleton-and-workspace-links` → **56/56** and the whole phase-04 runner
  `pnpm exec vitest run --config tests/phase-04/vitest.config.ts` → **all green (337 expected, any
  addition reported as measured)**, ×3 isolated, zero flakes; `tests/f01` stays **78/78**. **Must
  close before the Phase 04 phase gate.**
- **No F02 code change, no rework instruction, rework loop stays 0, state not blocked.** QA applies it
  in the next QA pass (F03 QA) or in a dedicated QA pass the orchestrator schedules first —
  either is acceptable; the phase gate cannot claim phase-04 green without it.

## 3. DR-53 confirmed in writing (adaptations and the contract amendment)

- **DR-53 B, all five edits reviewed by PM and confirmed as scoping-only, additive and stricter —
  nothing deleted, skipped, focused, weakened or tuned to a number:** (1) exact `SRC_FILES` **4 → 8**
  in **both** usage arms, still a flat exact `toEqual` set (no wildcard, prefix match, `>=` or
  length-only check); (2) the 18-pattern purity table **byte-identical**, applied to an **exact pinned
  list of the four production modules** (raw text — stricter than "whatever is in `src`") and to the
  colocated tests only after string/template-literal + comment stripping, with a bite control proving
  a planted `const x = eval('1');` written as code still fails; (3) the `longestRecentRunKm` literal
  arm replaced by a **behavioural equality pin** against `PLANNER_LIMITS.expressionVariables` /
  `paceTokens` (the overreach DR-53 B3 describes — a vocabulary token is not a limit), the
  `262144`/`262_144`/`compressed_plan` arms unchanged; (4) exact runtime surface
  `['PLANNER_LIMITS','evaluateExpression','parseExpression','parsePaceToken']` (exact sorted
  `toEqual`); (5) guard-bite **title text only**.
- **DR-53 C applied forward:** the F03, F04, F05 and F06 cards name the three
  `tests/phase-04/f01-…/**` files with exact values (src **8 → 10 → 12 → 13 → 17**, runtime surface
  **4 → 6 → 7 → 7 → 9**); **DR-54 is added to the F03 card's QA-only line** (§5) so the next pass can
  apply the fix.
- **DR-53 D confirmed and satisfied:** the delivered `ExpressionNode` is the closed **six-variant**
  union, byte-identical to the card's amended contract; the evaluator carries **no precedence
  logic** (`2 + 3 * 4` = 14 through the tree); malformed `binary` → `RangeError`, never `TypeError`;
  QA pinned the AST by deep equality incl. `binary` and pinned the 20-case malformed-binary matrix
  (N-02). **No tolerance, threshold, guardrail or AC was changed anywhere in this feature.**

## 4. Note rulings (no code change)

- **N-01** — the five DR-53 B edits, as described in §3: **confirmed**; QA scanned all four colocated
  test files rather than F02's two, which is stricter than required (measured raw-text hits
  `eval`, `Function(`, `process.`, `require(` → after stripping none).
- **N-02** — QA replaced the pre-DR-53 structural AST pin with exact deep-equality pins: **accepted**,
  it is what DR-53 D requires (suite 268 → 281).
- **N-03** — `f02-mirror-equality.test.ts` behavioural equality pin (10 tests): **accepted as the
  preferred form** of the DR-53 B3 replacement; it pins the vocabulary and the three mirrored bounds
  at their edges by behaviour (500/501, depth 8/9, offset 600/601).
- **N-04** — QA's own `f02-scope-boundary` arm stopped watching PM-owned `plan.md`/`state.md`, which
  PM edits under DR-53 A/D in the same tree: **accepted** — a QA-suite scoping fix inside QA's **new**
  file; no production assertion was removed and the developer deliverable stays positively pinned.
- **N-05** — stale describe title in `f01-package-and-purity.test.ts` ("exact flat four-file F01 set"
  while asserting the exact 8-file set): **PM authorizes QA to correct the title text** in the same
  DR-54 pass — **cosmetic only, no assertion change**. (PM cannot edit `tests/**`.)
- **N-06** — QA independently reproduced every developer number (planner **4 / 219**, `tests/f04`
  **8/8**, root `pnpm test` **59 / 1704** ×4, `pnpm typecheck` **8 `Done`**, build = pinned baseline)
  and the dev-claimed `tests/f01` red is gone (**78/78**): **accepted**.
- **N-07** — DR-53 A enumerated six reds, QA measured **seven**: the record is corrected here — the
  seventh is `D-04-F02-1`, it pre-dates the DR-53 B edits and is not caused by them (§2). The sixth
  (guard-bite baseline leg at `tests/f01` 57/58) is green after the already-authorized extension.
- Dev assumptions 1-8 and Known Gaps 1-3: **accepted** — the `ExpressionNode` gap was a PM card
  defect closed by DR-53 D (no rework); the `tests/f01` red was the pre-authorized QA extension
  (landed, **78/78**); the depth definition, the leading-`-` literal, the ASCII-space-only rule, the
  decimal-literal syntax, the `typeof`-first evaluator guards and the single anchored pace regex are
  all confirmed as the contract.

## 5. Forward to F03

- **F03 card is already correct** for DR-53 C: it names `tests/f01/workspace-contract.test.mjs`
  (planner `src` **8 → 10**) and all three `tests/phase-04/f01-…/**` files with exact values
  (`SRC_FILES` **8 → 10**, runtime surface **4 → 6** per its own enumeration, bite title text only).
- **Added additively at this gate (DR-54):** `tests/phase-04/f01-planner-skeleton-and-workspace-links/
  f01-package-and-purity.test.ts` is **also** authorized for the DR-54 AST import-detection fix and
  the N-05 title text, if the fix has not landed before F03 QA starts.
- F03 QA must re-measure and report **as measured**: `tests/f01` **78/78** (unchanged by an additive
  `src` extension), the F01 phase-04 suite **56/56** post-DR-54, and the whole phase-04 runner green.
- `B-04-01` (F01 commit + fresh-clone re-check) and `B-04-02`'s clone re-verification are still open
  and still must close before the Phase 04 gate; `tests/f05` **89/89** is now measured green in the
  working tree, so only the clone half is outstanding.

## 6. `B-04-03` — F02 uncommitted at gate time: commit AUTHORIZED + fresh-clone re-check

All F02 evidence is working-tree evidence (QA Environment: branch `phase-04-planner` at `c8931d9`
plus the uncommitted F02 tree; same class as `B-04-01`). **Commit is now AUTHORIZED** (this gate is
ACCEPT). Orchestrator commits F02 (`phase-04: pace tokens and expression parser [F02]`) with
**explicit paths only, never `git add -A`**, so `apps/web/.vite/`, `.openidea/` and the pre-existing
`.commandcode/taste/taste.md` modification stay out:

- `packages/planner/src/pace-token.ts`, `pace-token.test.ts`, `expression.ts`, `expression.test.ts`,
  `index.ts`, `index.test.ts` (the additive three runtime names, surface **1 → 4**)
- `tests/f01/workspace-contract.test.mjs` (planner exact `src` **4 → 8**)
- `tests/phase-04/f01-planner-skeleton-and-workspace-links/{f01-package-and-purity,f01-barrel,
  f01-guard-bite}.test.ts` (DR-53 B, plus the DR-54/N-05 edit **only if** it has landed)
- `tests/phase-04/f02-pace-tokens-and-expressions/**` (incl. `helpers.ts` unchanged and the new
  `f02-mirror-equality.test.ts`)
- the F02 reports (card, dev report, test report, this gate) and the PM doc updates
  (`docs/reports/{backlog,decisions,status}.md`, `docs/reports/phase-04/{plan,state}.md`,
  `memory-bank/**`)
- a **separate** commit is preferable for the DR-54 fix (`phase-04: AST import detection in F01 QA
  guard [gate]`) if it lands after the F02 commit, so the fix is attributable.

`packages/planner/package.json`, `packages/planner/tsconfig.json`, `packages/shared/**`,
`packages/fitness/**`, `pnpm-lock.yaml`, root configs, `apps/**` and `templates/**` are unchanged and
must stay out. **Then QA re-runs a fresh `git clone` at that HEAD — expect (as measured):** clone
`git status --porcelain` empty before and after; `pnpm install --frozen-lockfile` 0; `pnpm lint` 0;
`pnpm format:check` 0; `pnpm typecheck` 0 with **8 `Done`**; `pnpm test` **59 files / 1704 tests**
under `NODE_ENV` unset, `development`, `test`, `production` (`packages/planner` **4 / 219**);
`pnpm build` = pinned baseline; `pnpm test:e2e` 0 with the Phase 9 notice; `tests/f01` **78/78**
(exact flat **8**-file planner `src` set, runtime surface 4 names), `tests/f02` 38/38,
`tests/f03…f07` **398/398** sequential (`--test-concurrency=1`) → Phase 01 **514/514**, in
particular **`tests/f05` 89/89** and **`tests/f04` 121/121**; `tests/phase-02` `node --test`
**265/265 with zero `not ok`** and isolated Phase 02 Vitest **47 files / 2371 tests**; isolated
Phase 03 QA **44 / 742** + Phase 03 `node --test` **71 suites / 207 tests** with zero `not ok`;
isolated Phase 04 QA **11 files / 337 tests** ×3 — green with the DR-54 fix, **336/337** without it
(report as measured). **One clone closes `B-04-01`, `B-04-02` and this item.**

## 7. Disposition

- **F02 ACCEPT at rework loop 0** — no rework instruction, rework loop stays 0, state not blocked.
- PM documents written/corrected: this gate, `docs/reports/decisions.md` (**DR-54**),
  `docs/reports/phase-04/features/F02-pace-tokens-and-expressions.md` (§Risks/Notes: DR-54 + the
  authorized QA file), `features/F03-parse-template.md` (DR-54 bullet), `docs/reports/backlog.md`
  (`B-04-03`, `B-04-04`), `docs/reports/status.md`, `docs/reports/phase-04/state.md`
  (current feature **F03**), `memory-bank/activeContext.md`, `memory-bank/progress.md`.
- **No code, test, config or git write by PM. No `OWNER_APPROVED.md` for Phase 04; nothing merged,
  no tag, no deploy or secret command.** Phase 04 is **in_progress, current feature F03**.
