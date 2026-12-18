# F02 Developer Report — `equivalentTime(vdot, distance_m)`

## Task

F02 — `equivalentTime(vdot, distance_m)`: equivalent race times by bisection
(`docs/reports/phase-03/features/F02-equivalent-time.md`), Phase 3 §3.2 / Appendix C rows 2 and 5.

**Status: implemented to contract, with one BLOCKED item — a card omission in a developer-owned
F01 pin file that is outside Allowed Files (see §"Blocked / Decision Needed" below and Known
Gaps 1).** No contract deviation was made. `pnpm lint`, `pnpm typecheck` (**8** `Done`),
`pnpm format:check` and `pnpm build` are green; root `pnpm test` is **1246/1247** in all four
`NODE_ENV` environments with the single failure being that F01 pin, not F02 code.

## Files Changed

| File | Change |
|---|---|
| `packages/fitness/src/equivalent-time.ts` | **new** (96 lines) — `equivalentTime`, module-private `toWholeSeconds` / `assertTargetVdot` |
| `packages/fitness/src/equivalent-time.test.ts` | **new** (384 lines) — 57 colocated Vitest tests |
| `packages/fitness/src/index.ts` | **+1 line** — `export { equivalentTime } from './equivalent-time';` (card Interface Contract form; `git diff --stat` = `1 file changed, 1 insertion(+)`) |
| `docs/reports/phase-03/features/F02-equivalent-time-dev-report.md` | this report |

Not touched: `config.ts`, `vdot.ts`, `config.test.ts`, `vdot.test.ts`, `index.test.ts` (outside
Allowed Files → Known Gaps 1), `tests/**` (QA-owned), `package.json`, `tsconfig.json`,
`pnpm-lock.yaml`, root scripts/config, PM docs, memory-bank, `.openidea/`, `.commandcode/`,
specs, `.env`. Read-only git commands only (`status`, `diff`); no commit/push/deploy/secret
command was run.

### Implementation notes (requirement by requirement)

- **REQ-F02-1** — `export function equivalentTime(vdot: number, distance_m: number): number`
  returns whole seconds (`Math.floor(seconds + 0.5)`, half-up; the midpoint is always `>= 1`).
- **REQ-F02-2** — pure bisection, bracket `[FITNESS_CONFIG.equivalentTimeMinSeconds,
  FITNESS_CONFIG.equivalentTimeMaxSeconds]` = `[1, 172 800]`, exactly
  `FITNESS_CONFIG.bisectionIterations` = **200** steps, `mid = (lo + hi) / 2`, `lo = mid` when
  `vdotFromResult(distance_m, mid) > vdot`, else `hi = mid`. No Newton step, no table, no early
  exit, no data-dependent loop count (no `while` in the file).
- **REQ-F02-3** — the result is the half-up rounding of the final bracket midpoint; `>= 1` and
  finite by construction (no clamp, no special case).
- **REQ-F02-4** — explicit bracketing: `vdotFromResult(distance_m, 1) < vdot` (target faster than
  the bracket) and `vdotFromResult(distance_m, 172_800) > vdot` (target slower than 48 h) each
  throw `RangeError` naming `vdot` and `distance_m`; no `NaN`, no `Infinity`, no silent clamp.
- **REQ-F02-5** — `RangeError` for non-finite or `vdot <= 0` (`assertTargetVdot`); `distance_m`
  non-finite / `<= 0` / `> 200 000` is rejected by `vdotFromResult`'s existing DR-18 guards, so
  there is **no second, divergent validation path** (card §"Risks / Notes", DR-40 (c) N2).
- **REQ-F02-6** — imports only `./config` and `./vdot` (relative), no `any`, no clock, no
  randomness, no I/O, no ambient read; the VDOT formula is not duplicated.
- **REQ-F02-7 / REQ-F02-8** — one barrel line; F01 **source** modules untouched.

## How To Run

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck                     # expect 8 "typecheck: Done" lines
pnpm test                          # repo-wide; see Blocked item for the 1 expected failure
pnpm format:check
pnpm build

# F02 in isolation
pnpm vitest run packages/fitness/src/equivalent-time.test.ts
pnpm vitest run --project packages/fitness
```

## Tests Added

`packages/fitness/src/equivalent-time.test.ts` — **57 tests** (measured), all green:

| Group | Coverage |
|---|---|
| Appendix C row 2 (owner half 2:22:22 → VDOT 29.72) | composed `equivalentTime(vdotFromResult(21 097.5, 8542), d)` vs printed 30:55 / 1:04:19 / 2:22:22 / 4:51:56, each within **±1 s inclusive** (all four land exactly); fixed point 2:22:22 back out |
| Appendix C row 5 (marathon 4:00:00 → VDOT 37.90) | composed vs printed 25:14 / 52:22 / 1:56:06 / 4:00:00 ±1 s (all exact); fixed point 4:00:00 back out |
| DR-38 item 1 rationale | the 2-dp label `29.72` misses the printed marathon by > 1 s (measured 3 s) while the measured VDOT is within 1 s |
| AC-F02-3 inverse grid | 6 distances × 6 VDOTs = 36 cells: whole second in bracket + round-trip within the quantization-aware bound (see Known Gaps 2) + **tolerance-free** "returned second is the one whose VDOT is closest to the target" (checked against both integer neighbours) |
| Monotonicity (AC-F02-4) | higher VDOT → strictly faster at 5 km; longer distance → strictly longer time at VDOT 29.7247 and at VDOT 15 |
| Boundaries (AC-F02-5) | 1 m, 400 m, 200 km; `t = 1 s` reachable exactly; `t = 172 800 s` reachable exactly (at 200 km, see Known Gaps 4); 2-hour half; 6-hour marathon (the F01 underflow case); 200 km at 6 h; VDOT 37.90 at all four `predictionDistancesM` |
| Invalid input (AC-F02-6) | `vdot` 0 / −1 / `NaN` / ±`Infinity`; `distance_m` 0 / −5 / `NaN` / ±`Infinity` / 200 001; message names the argument **and** the value; non-numeric casts; "nothing but `RangeError` escapes" |
| Failure modes | fast-side bracket failure (1 m, VDOT 30), slow-side bracket failure (200 km, VDOT 5): `RangeError` naming both arguments, no bare bracket endpoint, no plausible-looking time; broad sweep (8 distances × 7 VDOTs) returns only positive whole seconds or an explicit `RangeError` |
| Determinism / purity (AC-F02-7 runtime half) | contracted arity 2, `typeof` number + `Number.isInteger`; identical `Number` repeats; order independence; two runs of the whole vector set byte-identical |

No test is skipped, focused or `todo`; no expectation is a decimal string; every expectation is
either an Appendix/Card number or a structural invariant.

## Commands Run

Environment: macOS, Node **v22.19.0**, pnpm **10.18.0**, branch `phase-03-fitness-model`,
ambient shell `NODE_ENV=production`, all commands from the repo root, working-tree evidence
(F02 is uncommitted).

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | **PASS** (exit 0) | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 498ms using pnpm v10.18.0` (no new dependency, lockfile untouched) |
| `pnpm lint` | **PASS** (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | **PASS** (exit 0), **8** `Done` | `packages/fitness typecheck: Done` / `apps/web typecheck: Done` / `packages/shared typecheck: Done`; `grep -c "typecheck: Done"` → `8` |
| `env -u NODE_ENV pnpm test` | **1 failure** (see Blocked item) | ` FAIL  \|packages/fitness\| src/index.test.ts > @coach/fitness public barrel (REQ-F01-5) > exposes only the runtime contracts and no placeholder PACKAGE_NAME` / `Test Files  1 failed \| 51 passed (52)` / `Tests  1 failed \| 1246 passed (1247)` |
| `NODE_ENV=development pnpm test` | same single failure | `Test Files  1 failed \| 51 passed (52)` / `Tests  1 failed \| 1246 passed (1247)` |
| `NODE_ENV=test pnpm test` | same single failure | `Test Files  1 failed \| 51 passed (52)` / `Tests  1 failed \| 1246 passed (1247)` |
| `NODE_ENV=production pnpm test` | same single failure | `Test Files  1 failed \| 51 passed (52)` / `Tests  1 failed \| 1246 passed (1247)` |
| `pnpm format:check` | **PASS** (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | **PASS** (exit 0) = pinned baseline | `dist/index.html 0.57 kB │ gzip: 0.34 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB │ gzip: 2.29 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache  7 entries (347.71 KiB)` / `Done` |
| `pnpm vitest run packages/fitness/src/equivalent-time.test.ts` | **PASS** 57/57 | `✓ \|packages/fitness\| src/equivalent-time.test.ts (57 tests)` / `Tests  57 passed (57)` |
| `TZ=Asia/Jakarta pnpm vitest run packages/fitness/src/equivalent-time.test.ts` | **PASS** 57/57 (identical) | `Tests  57 passed (57)` |
| `pnpm vitest run --project packages/fitness` | **107/108** (the F01 pin only) | `src/equivalent-time.test.ts (57 tests)` ✓, `src/vdot.test.ts (34)` ✓, `src/config.test.ts (13)` ✓, `src/index.test.ts (4 tests \| 1 failed)`; `Tests  1 failed \| 107 passed (108)` |
| `node --test tests/f01/*.test.mjs` | **74/77, 3 `not ok`** (read-only QA triage) | `# tests 77` / `# pass 74` / `# fail 3`; `not ok 1 - F01 clean-copy command contract` (subtests `not ok 4 - AC-F01-4: pnpm test runs one test file per placeholder package`, `not ok 11 - REQ-F01-6: vitest picks up a new apps/* project automatically`), `not ok 9 - REQ-F01-7 placeholder packages` — details in Blocked item / Known Gaps 1, 5 |
| `pnpm vitest run --config tests/phase-03/vitest.config.ts` | **98/99** (read-only QA triage) | `FAIL f01-package-skeleton-and-vdot/f01-barrel.acceptance.test.ts > AC-F01-8 … exposes exactly the two F01 runtime symbols` / `Test Files 1 failed \| 6 passed (7)` / `Tests 1 failed \| 98 passed (99)` — the pin the card authorizes QA to extend |
| `node --test tests/phase-02/*/*.test.mjs` | **PASS** 264/264, zero `not ok` | `# tests 264` / `# pass 264` / `# fail 0` |
| Source scan `packages/fitness/src/equivalent-time.ts` (purity) | **PASS** | no `Date.now`, `new Date`, `Date.parse`, `Math.random`, `crypto`, `fetch`, `console.`, `process.`, `node:`, `zod`, `@coach/`, `Function(`, no `while`; the only `eval` hit is the word "evaluation" in a doc comment (F01 precedent: comments are stripped before matching) |
| Literal scan `packages/fitness/src/equivalent-time.ts` | **PASS** | the file's only numeric literals are `2`, `1`, `0.5`, `0` in arithmetic/positivity; no `FITNESS_CONFIG` threshold is repeated, the bracket and the 200-step count are read from the config |
| `packages/fitness/src` file count | **8** | `config.ts`, `config.test.ts`, `equivalent-time.ts`, `equivalent-time.test.ts`, `index.ts`, `index.test.ts`, `vdot.ts`, `vdot.test.ts` |

Root `pnpm test` arithmetic: F01 baseline **51 files / 1190 tests** → now **52 files / 1247 tests**
(+1 file / +57 tests = the new `equivalent-time.test.ts`; no F01 test removed).

## Assumptions

1. **`distance_m` validation is delegated, not duplicated.** REQ-F02-5's distance guards are
   satisfied by `vdotFromResult`, which is called with the bracket endpoints before the loop
   (card: "do not add a second, divergent validation path"). The message names `distance_m`,
   matching F01's wording.
2. **`vdot` is validated locally before the bracket check**, so a non-finite/non-positive target
   never reaches the arithmetic; the message names `vdot` and the offending value.
3. **Round half-up = `Math.floor(x + 0.5)`** on a positive value (REQ-F02-1/REQ-F02-3);
   `Math.round` would differ on `.5` ties only for negatives, which cannot occur.
4. **The barrel line uses the card's Interface Contract form** (`export { equivalentTime } from
   './equivalent-time';`) next to the two F01 `export *` lines — one added line, as required.
5. **`FITNESS_CONFIG` is read, never copied**: bracket bounds and the iteration count come from
   the config, so the 200-step rule and the bracket stay single-sourced (DR-37).
6. **`equivalentTime(29.72, 42 195)` is deliberately not asserted as the Appendix vector** —
   DR-38 item 1 fixes the composition form; the colocated suite pins the composition, and records
   the 3 s difference of the rounded label as a *rationale* test, not as an accepted output.

## Blocked / Decision Needed

**B1 — card omission (`D-01-F06-1` class): `packages/fitness/src/index.test.ts` is a third
barrel-surface pin that F02 necessarily invalidates, but it is not in Allowed Files.**

The card's Allowed Files name only `equivalent-time.ts`, `equivalent-time.test.ts`,
`index.ts` ("one added re-export line") and this report; REQ-F02-8 says "the F01 files are not
modified except the barrel line". The F01 developer-owned barrel test
(`packages/fitness/src/index.test.ts:28`) is an **exact** runtime-surface pin:

```ts
expect(Object.keys(barrel).sort()).toEqual(['FITNESS_CONFIG', 'vdotFromResult']);
```

REQ-F02-7's mandated re-export adds `equivalentTime`, so this assertion is red by construction.
I did **not** edit it (not in Allowed Files, and the same class of omission was correctly stopped
and reported at Phase 01 F06 — `D-01-F06-1`, DR-12 B). Measured cascade:

- `pnpm test` (all four `NODE_ENV` values): `1 failed | 1246 passed (1247)`; the only failure is
  that one assertion (`expected [ 'FITNESS_CONFIG', …(2) ] to deeply equal [ 'FITNESS_CONFIG',
  'vdotFromResult' ]`, received `+ "equivalentTime"`).
- `tests/f01/clean-clone.test.mjs` (QA-owned, but **not** in the card's invalidated list and
  explicitly expected to stay untouched by DR-39) is red as a *consequence*: subtests `AC-F01-4:
  pnpm test runs one test file per placeholder package` and `REQ-F01-6: vitest picks up a new
  apps/* project automatically` both run `pnpm test` in a copy and fail with exactly that
  `index.test.ts` assertion in the copy's output. `tests/f01` measures **74/77** instead of the
  expected 76/77 (the third red line, `REQ-F01-7 placeholder packages`, is the QA-owned 6 → 8
  `src`-set extension the card already authorizes).

**Requested authorization (one line, additive, no assertion weakened):** add `'equivalentTime'`
to that expected array, mirroring DR-40 (c)/N4's rule for the two QA-owned barrel pins — i.e. add
`packages/fitness/src/index.test.ts` to the card's Allowed Files with the exact extension "the
exact runtime-surface array gains the single name `equivalentTime`". With that one-line change,
`pnpm test` returns to green (the copy's `Test Files 52 passed (52)` assertion then holds) and
`tests/f01` returns to 76/77, leaving only the two pin extensions the card already assigns to QA.

I did not treat this as a tolerance or test weakening in either direction: the pin stays an
exact-set comparison and gets **stricter** (a third contract name pinned).

## Known Gaps

1. **`packages/fitness/src/index.test.ts` red — see B1 above.** Root `pnpm test` is 1246/1247 in
   all four environments until B1 is authorized.
2. **AC-F02-3's `<= 0.05` round-trip bound is not attainable at 1 km (card/math conflict, for PM).**
   With whole-second output (REQ-F02-1/REQ-F02-3) the inverse quantises by up to half a second of
   the local VDOT gradient. Measured on the card's grid (`vdotFromResult(d, equivalentTime(v, d))
   − v`):

   | distance | worst measured deviation | cells |
   |---|---|---|
   | 1 000 m | **0.0727** (`v = 50`, `t = 208`) and **0.0597** (`v = 37.9`, `t = 265`) | 2 of 6 above 0.05 |
   | 5 000 m | 0.0431 (`v = 70`) | all ≤ 0.05 |
   | 10 000 m | 0.0093 | all ≤ 0.05 |
   | 21 097.5 m | 0.0064 | all ≤ 0.05 |
   | 42 195 m | 0.0026 | all ≤ 0.05 |
   | 100 000 m | 0.0019 | all ≤ 0.05 |

   Those two deviations are **not** an implementation artifact: the colocated suite's
   tolerance-free "nearest whole second in VDOT terms" check proves that both integer neighbours
   of the returned second are strictly worse in every one of the 36 cells (0 violations), so no
   whole-second implementation can do better at 1 km. The colocated suite therefore pins 0.05
   from 5 km up and a documented 0.1 at 1 km. **No card tolerance was changed** — QA/PM own
   AC-F02-3.
3. **AC-F02-3's "the two combinations that fall outside the bracket" do not exist (for PM).**
   Measured over all **36** cells of the card's grid: **0** combinations are outside the bracket
   (`vdotFromResult(d, 1) >= v` and `vdotFromResult(d, 172 800) <= v` for every cell), so the
   "two `RangeError`" expectation needs re-checking against QA's fixed table. The out-of-bracket
   behaviour itself is implemented and tested from both sides (1 m × VDOT 30 fast-side,
   200 km × VDOT 5 slow-side).
4. **The 48 h bracket endpoint is reachable only at long distances.** `vdotFromResult(d, 172 800)`
   is negative for `d < ≈ 72 660 m` (§3.2's `vo2(v)` is negative below ≈ 25.2 m/min), and
   REQ-F02-5 rejects `vdot <= 0`, so `t = 172 800 s` is only selectable from ≈ 72.7 km up. AC-F02-5
   is satisfied with the 200 km case; a QA attempt to reach the endpoint at 5 km or 42.195 km will
   get a `RangeError` from the `vdot > 0` guard, which is the correct reading of REQ-F02-5.
5. **QA-owned point-in-time pins are red as designed** (no developer action, both named in the
   card): `tests/f01/workspace-contract.test.mjs` (exact `src` set 6 → **8**, measured
   `not ok 9 - REQ-F01-7 placeholder packages`) and
   `tests/phase-03/f01-package-skeleton-and-vdot/f01-barrel.acceptance.test.ts`
   (`exposes exactly the two F01 runtime symbols` → gains `equivalentTime`). The
   `tests/phase-03/f01-package-contract.test.mjs` flat-set pin currently still passes at 6 files,
   so QA should extend it explicitly rather than rely on it failing.
6. **F02 is uncommitted** at report time — every number above is working-tree evidence (same class
   as `B-03-02` for F01). Expected fresh-clone numbers after the orchestrator commit and after B1:
   `pnpm test` **52 files / 1247 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, build =
   pinned baseline, `tests/f01` **76/77** → **77/77** after QA's 6 → 8 extension, Phase 3 QA suite
   green after QA's barrel-pin extension.
7. **Ambient `NODE_ENV=production`** in this shell; all four environments were run explicitly
   anyway and return identical counts.
8. Not in scope and untouched (card §"Scope Out"): `predictedTimes`, Riegel, caching/memoisation,
   unit conversion, pace formatting, `trainingPaces` (F03), the B-goal table (F05), README
   (`B-03-01`).

## Safety-Critical Code To Review

- **Bracketing and input guards (safety-adjacent, flagged for QA).** The two `RangeError` paths
  decide whether a caller (Phase 9 result screen, F05 B-goal table) gets a number at all; a clamp
  or an early exit would silently show a wrong predicted race time. The colocated suite pins both
  sides of the bracket, both failure directions, the message content (`vdot` **and** `distance_m`
  named) and "no `NaN`/`Infinity`/bare bracket endpoint ever escapes", plus a 56-combination
  sweep (8 distances × 7 VDOTs) asserting every success is a positive integer inside the bracket.
  QA should add the property/adversarial cases the card lists (seeded random distance × VDOT
  round-trip with a quantization-aware bound, `Number.MIN_VALUE`/`Number.MAX_VALUE`/subnormal
  inputs, and a dilution probe proving the 200-step count is not replaced by an early exit).
- **Determinism.** No clock, no `Math.random`, no ambient env/TZ read, fixed 200-step loop, config
  sourced bracket → identical output on every host. Verified: identical numbers on repeat calls,
  order-independent, identical under `TZ=Asia/Jakarta`, identical counts across the four
  `NODE_ENV` values. QA owns the formal source scan and the double-run matrix.
- **Privacy/security surface: none.** Numbers in, numbers out, no I/O, no storage, no network, no
  `console.`, nothing rendered; no untrusted text is parsed (string arguments are rejected with
  `RangeError`, proven by test).
- **Divergent-validation risk avoided.** `equivalentTime` does not re-validate distance beyond
  what `vdotFromResult` does, so the DR-18 bounds and their messages stay single-sourced (DR-40 (c)
  N2); a future change to those bounds must not be duplicated here.

---

# Addendum — developer round 1 under **DR-41 A** (2026-12-17, pre-QA; rework loop stays **0**)

DR-41 A authorized one additive name in the developer-owned F01 barrel pin, resolving **B1**. The
edit is applied; the gauntlet is re-measured. **No production code and no test other than that one
pin changed** — `equivalent-time.ts`, `equivalent-time.test.ts`, `index.ts` and the 57 colocated
tests are byte-identical to round 0. **No contract deviation, no tolerance or assertion weakened,
no new blocker.**

## Files Changed This Round (exactly 2)

| File | Change | Diff |
|---|---|---|
| `packages/fitness/src/index.test.ts` | **the single DR-41 A edit** — `'equivalentTime'` added to the exact runtime-surface array at `:28` | `1 file changed, 5 insertions(+), 1 deletion(-)` (the `-1/+5` is Prettier reflowing the now-over-100-columns array into a three-element multi-line array; the assertion is still `toEqual` on the exact set, now pinning **three** contract names — **stricter**) |
| `docs/reports/phase-03/features/F02-equivalent-time-dev-report.md` | this addendum | — |

The applied diff:

```diff
-    expect(Object.keys(barrel).sort()).toEqual(['FITNESS_CONFIG', 'vdotFromResult']);
+    expect(Object.keys(barrel).sort()).toEqual([
+      'FITNESS_CONFIG',
+      'equivalentTime',
+      'vdotFromResult',
+    ]);
```

Nothing deleted, skipped, focused, loosened or converted to a length/`≥` check; `PACKAGE_NAME`-
absence pin and the other three barrel tests untouched. Not touched: `config.ts`, `vdot.ts`,
`config.test.ts`, `vdot.test.ts`, `equivalent-time.ts`, `equivalent-time.test.ts`, `index.ts`,
`tests/**` (QA-owned), `package.json`, `tsconfig.json`, `pnpm-lock.yaml`, root scripts/config,
PM docs, memory-bank, `.openidea/`, `.commandcode/taste/`, specs, `.env`. Read-only git commands
only; no commit/push/deploy/secret command run.

## Commands Run (round 1, measured)

Environment: macOS, Node **v22.19.0**, pnpm **10.18.0**, branch `phase-03-fitness-model`,
ambient `NODE_ENV=production`, all commands from the repo root, **working-tree evidence** (F02 is
still uncommitted — Known Gaps 6).

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | **PASS** (exit 0) | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 486ms using pnpm v10.18.0`; `git status --porcelain` on `pnpm-lock.yaml`, `packages/fitness/package.json`, `packages/fitness/tsconfig.json` → empty |
| `pnpm lint` | **PASS** (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | **PASS** (exit 0), **8** `Done` | `packages/fitness typecheck: Done` / `apps/web typecheck: Done` / `packages/storage typecheck: Done`; `grep -c "typecheck: Done"` → **8** |
| `env -u NODE_ENV pnpm test` | **PASS** (exit 0) | `Test Files  52 passed (52)` / `Tests  1247 passed (1247)` |
| `NODE_ENV=development pnpm test` | **PASS** (exit 0) | `Test Files  52 passed (52)` / `Tests  1247 passed (1247)` |
| `NODE_ENV=test pnpm test` | **PASS** (exit 0) | `Test Files  52 passed (52)` / `Tests  1247 passed (1247)` |
| `NODE_ENV=production pnpm test` | **PASS** (exit 0) | `Test Files  52 passed (52)` / `Tests  1247 passed (1247)` |
| `pnpm format:check` | **PASS** (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | **PASS** (exit 0) = pinned baseline | `dist/manifest.webmanifest 0.43 kB` / `dist/index.html 0.57 kB │ gzip: 0.34 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB │ gzip: 2.29 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache  7 entries (347.71 KiB)` / `Done` |
| `pnpm vitest run --project packages/fitness` | **PASS** **4 files / 108 tests** | `✓ src/vdot.test.ts (34 tests)` / `✓ src/config.test.ts (13 tests)` / `✓ src/index.test.ts (4 tests)` / `✓ src/equivalent-time.test.ts (57 tests)` / `Test Files  4 passed (4)` / `Tests  108 passed (108)` |
| `node --test tests/f01/*.test.mjs` | **76/77**, 1 `not ok` (expected, QA-owned) | `# tests 77` / `# pass 76` / `# fail 1`; the single red is `not ok 5 - src contains exactly the six F01 files (the F02…F06 cards extend this set)` at `tests/f01/workspace-contract.test.mjs:337` → `deepStrictEqual` expected 6 files, actual **8** (`+ equivalent-time.test.ts`, `+ equivalent-time.ts`). The two round-0 cascade subtests are **green again**: `ok 4 - AC-F01-4: pnpm test runs one test file per placeholder package`, `ok 11 - REQ-F01-6: vitest picks up a new apps/* project automatically` — exactly the DR-41 A consequence |

Read-only QA triage, **evidence only** (not developer-owned, nothing edited):

| Command | Measured |
|---|---|
| `node --test tests/phase-03/f01-package-skeleton-and-vdot/*.test.mjs` | `# tests 39` / `# pass 38` / `# fail 1`; the single red is `not ok 1 - has no subdirectory and exactly the contracted file set` (`not ok 6 - AC-F01-8 — src contains exactly the six F01 files`) at `f01-package-contract.test.mjs:170` — the exact `src` set **6 → 8** |
| `pnpm vitest run --config tests/phase-03/vitest.config.ts` | `Test Files  1 failed \| 6 passed (7)` / `Tests  1 failed \| 98 passed (99)`; the single red is `f01-barrel.acceptance.test.ts:21` (`exposes exactly the two F01 runtime symbols`) → received `[ 'FITNESS_CONFIG', 'equivalentTime', 'vdotFromResult' ]` |

Both remaining reds are the **QA-owned** extensions named in **DR-41 B** (terms unchanged); the
developer did not touch `tests/**`.

Arithmetic: F02 round 0 was **52 files / 1247 tests** with **1 failure** (the pin); round 1 is
**52 files / 1247 tests** fully green in all four `NODE_ENV` environments — **+0 files, +0 tests**,
the pin edit flips one assertion from red to green. `packages/fitness` is **8** files /
**108** tests.

## Confirmations Requested by `state.md` (no edits needed)

- **Amended AC-F02-3 (DR-41 C) — already delivered, unchanged.** `equivalent-time.test.ts:114-121`
  carries the per-distance band (`1000 → 0.1`, `5000 / 10_000 / 21_097.5 / 42_195 / 100_000 →
  `VDOT_TOLERANCE` **0.05**), and `:137-153` is the **tolerance-free** nearest-second optimality
  check (`deviation <= |vdotFromResult(d, t±1) − v|` for both in-bracket neighbours) over the
  **36** cells. The 5 km+ band was **not** widened and the 1 km band was **not** tightened.
- **Amended AC-F02-5 (DR-41 D) — already delivered, unchanged.** The 48 h endpoint is asserted at
  **200 000 m** (`equivalent-time.test.ts:207-208`: `vdotFromResult(200_000, 172 800)` is positive
  and `equivalentTime(thatVdot, 200_000) === MAX_SECONDS`; also the 6 h / 200 km pair at
  `:220-221`). The `RangeError` cases at 5 000 m / 42 195 m are QA's per the card.
- **No colocated test, tolerance or expectation was edited in this round.**

## Known Gaps — status after round 1

1. **RESOLVED by DR-41 A.** `src/index.test.ts` is green; root `pnpm test` is
   **52 files / 1247 tests ×4 `NODE_ENV`** with zero failures, and the `tests/f01` clean-clone
   cascade is gone (76/77 → the only red is the QA-owned exact `src` set).
2. **RULED, not a gap (DR-41 C).** The 1 000 m round-trip band is **0.10** by ruling (whole-second
   quantisation floor); the 5 000 m+ band stays **0.05**. QA owns AC-F02-3; the developer changed
   nothing.
3. **RULED, not a gap (DR-41 C).** The "two out-of-bracket combinations" clause is retired as
   vacuous (0 of 36 measured); the real cases `equivalentTime(30, 1)` and `equivalentTime(5,
   200_000)` are the assertions.
4. **RULED (DR-41 D), backlog `B-03-03`.** 48 h reachable only from ≈72.7 km up; `RangeError` at
   5 km / 42 km is correct.
5. **CORRECTED by PM (DR-41 B, item 2) — accepted, and confirmed by measurement.** My round-0
   claim that `f01-package-contract.test.mjs` "still passes at 6 files" was **wrong**: its exact-set
   `deepStrictEqual` at `:170` **is** red at the 8 measured files (measured above, `not ok 1`). The
   only relaxed guard is the `files.length >= 6` scan at `:179`. Both QA-owned reds stay for QA to
   extend **additively**; the developer never edits `tests/**`.
6. **F02 is still uncommitted** — every number above is working-tree evidence. Expected
   fresh-clone numbers after the orchestrator commit and after QA's DR-41 B extensions:
   `pnpm test` **52 files / 1247 tests** ×4, `pnpm typecheck` **8** `Done`, build = pinned
   baseline, `packages/fitness` **4 files / 108 tests**, `tests/f01` **77/77**, Phase 3 QA Vitest
   **7 files / 99 tests** and Phase 3 QA `node --test` **3 files / 39 tests**, zero `not ok`.
7. **Ambient `NODE_ENV=production`**; all four environments were run explicitly and agree.
8. Scope Out unchanged and untouched (`predictedTimes`, Riegel, caching, unit conversion, pace
   formatting, `trainingPaces` (F03), B-goal table (F05), README `B-03-01`).

## Safety-Critical Code Flags — unchanged

No production code changed in this round, so the round-0 flags stand verbatim (bracketing and
input guards; determinism; no privacy/security surface; single-sourced distance validation). One
note for QA: the only edit made the public barrel pin **stricter** — the runtime surface is now
pinned as an exact three-name set, so an accidental fourth export (or a dropped `equivalentTime`)
fails the suite.
