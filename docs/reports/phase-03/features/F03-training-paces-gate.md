# F03 Gate

- Result: **ACCEPT**
- Rework loop: **0**
- Feature: F03 — `trainingPaces(vdot)`: the six derived paces in seconds per kilometre
  (`docs/reports/phase-03/features/F03-training-paces.md`, REQ-F03-1 … REQ-F03-8, AC-F03-1 …
  AC-F03-8)
- Evidence checked: developer report (`…-dev-report.md`: files changed, per-requirement notes,
  measured command table, assumptions 1-6, known gaps 1-5, safety-critical flags), QA test report
  (`…-test-report.md`: AC table, command table, 10-row mutation table, adaptation table, defect
  table, extra checks), PM diff review of the QA-owned guard files named in the card
- Open defects: **none blocking** — 0 blocker / 0 major; **1 minor `D-03-F03-1`** backlogged as
  **`B-03-06`** (§2). QA-test defects `D-03-F03-2` … `D-03-F03-5` were QA's own, corrected in
  QA-owned files (§4).
- Next: **F04** — `selectBaselineVdot` + `smoothVdot` (`features/F04-baseline-vdot.md`), rework loop 0

## 1. Decision

ACCEPT at rework loop 0. QA verdict **PASS WITH NOTES** with **0 blocker / 0 major**, all eight
acceptance criteria PASS on QA-produced evidence, and no criterion reinterpreted, no tolerance
widened and no assertion lowered by anyone. The developer stayed inside the card's Allowed Files:
`packages/fitness/src/paces.ts` (new), `src/paces.test.ts` (new, 28 colocated tests), `src/index.ts`
(+2 lines, the card's Interface Contract form) and `src/index.test.ts` (one additive name
`'trainingPaces'`, pre-authorized by DR-41 A); `tests/**`, `config.ts`, `vdot.ts`,
`equivalent-time.ts`, `package.json`, `tsconfig.json`, `pnpm-lock.yaml` and every root config are
untouched by the developer (QA-confirmed). The developer correctly **stopped and reported** the
red QA-owned point-in-time pins instead of editing `tests/**` (Known Gaps 1-2) — the `D-01-F06-1`
class did not recur.

| AC | Verdict | Evidence excerpt (QA-run) |
|---|---|---|
| AC-F03-1 | PASS | `trainingPaces(29.7)` = `{easySlow:526, easyFast:443, marathon:415, threshold:387, interval:356, repetition:337}`; deviations vs printed row 3 **0/0/0/0/+1/+1**, all within **±2 s/km inclusive** (half-up rounding, card §Risks); `easyFast < easySlow`; six keys in contract order, all integers |
| AC-F03-2 | PASS | `trainingPaces(37.9)` = `{437,366,341,319,293,277}` — **exact** match to Appendix C row 6 (±2 s/km) |
| AC-F03-3 | PASS | composition from the measured `vdotFromResult(21097.5, 8542)` = 29.72 ±0.05 → easyFast 443 / easySlow 526 / marathon 415 / threshold 387 (±2); `easyFast < easySlow`; sub-4:00 composition marathon 341 / threshold 319 / interval 293 |
| AC-F03-4 | PASS | grid `{15,20,29.7,37.9,50,70}`: strict `easySlow > easyFast > marathon > threshold > interval > repetition`, six positive integers, exact six-key `Object.keys` — on every grid cell **and** all 10 000 seeded VDOTs |
| AC-F03-5 | PASS | `trainingPaces(40)` strictly faster than `trainingPaces(30)` in all six fields; 10 000 seeded `vdot → vdot+0.25` pairs never slow down |
| AC-F03-6 | PASS (1 minor note) | `0`, `-0`, `-0.5`, `-1`, `-1000`, `NaN`, `±Infinity` → `RangeError` naming `vdot` **and** the value; non-number casts (`'29.7'`, `null`, `undefined`, `{}`, `[]`, `true`, `42n`, script payloads) → `RangeError`; extreme finite `1e21` / `Number.MAX_VALUE` → `RangeError`; dense sweep 15…80 by 0.5 never yields NaN/Infinity/non-integer/non-positive. `Symbol()` → `TypeError` = **`D-03-F03-1`**, outside the enumerated list → §2 |
| AC-F03-7 | PASS | repeat calls `Object.is`-identical, order-independent, fresh object per call, arity 1; byte-identical payload across all **8** `NODE_ENV` × `TZ` child-process combinations (child echoes its own zone + `NODE_ENV`, anti-vacuity preserved); source scan: imports only `./config` + `./equivalent-time`, all five fractions only from `FITNESS_CONFIG` with no fraction literal, no `for`/`while`/`do`/`break`, no `vdotFromResult`, no pct/`Math.exp`, `42.195` and `1000/60` in named top-level constants, no clock/random/I-O/storage/`console`/env/`any`/`eval` |
| AC-F03-8 | PASS | barrel runtime surface exactly `['FITNESS_CONFIG','equivalentTime','trainingPaces','vdotFromResult']` by identity, no `PACKAGE_NAME`/private leaks, `tsc --strict` type probe for `TrainingPaces` passes and the negative string probe fails; `packages/fitness/src` = exactly **10** files, flat; `package.json` dependency-free, lockfile importer `{}`; root gates below |

Root `pnpm test` arithmetic (measured): F02 **52 files / 1247 tests** → **53 files / 1275 tests**
(+1 file / +28 tests = the new `paces.test.ts`; no earlier test removed). Phase 3 QA Vitest
**22 files / 365 tests** ×3 isolated (was 15 / 277; +7 files / +88 tests from the F03 suites) and
F03 `node --test` **31/31** ×3 with zero `not ok` (plus F01+F02 `node --test` **66/66**).

## 2. `D-03-F03-1` — ruled: **BACKLOG (`B-03-06`), not rework, F03 does not reopen**

Defect: `trainingPaces(Symbol('x'))` throws `TypeError: Cannot convert a Symbol value to a string`
from the `` `${vdot}` `` interpolation in the module-private `assertVdot`, where the dev report
claims non-number casts produce `RangeError`.

**Why it is not a rework (five reasons, in order of weight):**

1. **Outside the card's contract as written.** REQ-F03-5 binds `RangeError` on "non-finite or
   `vdot <= 0`" and AC-F03-6 enumerates the invalid table (`0`, `-1`, `NaN`, `Infinity`,
   `-Infinity`). QA's own wider matrix (10 non-number casts, 6 XSS payloads, extreme finite VDOTs)
   was **extra** coverage beyond the card and passes for every value except `Symbol`. Nothing in
   the card, and no acceptance criterion, is violated — so accepting does **not** weaken anything.
2. **Unreachable through the typed surface.** The signature is `(vdot: number)`; TypeScript strict
   rejects a Symbol at every call site. `packages/fitness` is a pure engine with **no** untyped
   entry point (DR-37: no I/O, no network, no zod boundary in this package — Phase 4's
   `parseTemplate` is the validation boundary and hands the function numbers). The documented
   precedent agrees: `D-01-F08-1` was SEND BACK because a *typed* input (`'2026-02-30T10:00:00Z'`)
   was accepted, contradicting the package's own schema; `D-01-F02-1`, `D-01-F09-1`-style notes
   outside the contracted set were accepted as-is.
3. **Fail-closed, not fail-open.** The call throws; it never returns a wrong pace, a clamp, `NaN`,
   `Infinity` or a non-integer. No silent wrong plan, no data exposure.
4. **A per-feature rework would fix the wrong scope.** The same hazard (interpolating an arbitrary
   received value into the message before a type check) is latent in `vdot.ts` and
   `equivalent-time.ts`'s guards, which passed QA without a Symbol probe. Patching `paces.ts`
   alone would buy consistency that is not there — this wants **one** package-wide decision, and
   the QA source scan (`String(`/`toString`/`JSON.stringify` banned; template literals allowed
   only inside `throw new RangeError(...)`) must not be weakened by whatever form it takes.
5. **Cost/benefit.** No QA suite is red, so nothing blocks the phase gate; a rework loop would
   spend a full developer → QA → gate cycle and hold back the F03 commit and the two outstanding
   fresh-clone re-checks (`B-03-02`, `B-03-04`) for a statically-impossible call.

**`B-03-06` (open, non-blocking, no Phase 3 code action required):** the **Phase 3 phase-regression
card** (or a later hardening card) decides whether to add a `typeof vdot !== 'number'` early guard
in front of the message interpolation in `paces.ts` (recommended form: throw `RangeError` naming
`vdot` and `typeof value`, never interpolating the value itself, so the QA source scan stays
intact), and applies the same decision to the `vdot.ts` / `equivalent-time.ts` guards for one
consistent class-wide contract. Closing it with "typed-signature boundary sufficient, no code
change" is an acceptable outcome. Any future card that takes untyped input into `packages/fitness`
(e.g. a Phase 4 `parseTemplate` token path) must convert or reject before calling these functions.

## 3. QA-owned guard adaptations — CONFIRMED in writing (DR-10 / DR-42 D terms)

All five files were named in the card's QA-owned line and its §Test-Only Requirements; every pin
stays an exact `deepStrictEqual`/`toEqual` set, additive only, nothing deleted/skipped/loosened.
PM read the landed assertions:

| File | Change (verified) | Authorization |
|---|---|---|
| `tests/f01/workspace-contract.test.mjs` | exact `packages/fitness/src` set **8 → 10** (`paces.ts`, `paces.test.ts` listed; `files.length >= 6` scan guard unchanged; the ten-name `deepStrictEqual` still exact) + the barrel-line regex gained **only** an optional `(?:type\s+)?` before the `{…}` re-export set (`/^export\s+(?:\*(?:\s+as\s+\w+)?\|(?:type\s+)?\{[^}]*\})\s+from\s+['"]\.\/[\w./-]+['"];?$/`) | F03 card §"QA-owned only" + §Test-Only Requirements; DR-42 D |
| `tests/phase-03/f01-package-skeleton-and-vdot/f01-package-contract.test.mjs` | `F01_SRC_FILES` exact set **8 → 10**, same one-alternative regex extension, no other rule touched | F03 card §"QA-owned only" bullet 1 (DR-42 D) |
| `tests/phase-03/f01-package-skeleton-and-vdot/f01-barrel.acceptance.test.ts:21` | exact runtime-surface `toEqual` gains **`trainingPaces`** — four names, still exact | F03 card §"QA-owned only" bullet 2 |
| `tests/phase-03/f02-equivalent-time/f02-package-contract.test.mjs` | `F02_SRC_FILES` exact set **8 → 10** **and** `assert.equal(F02_SRC_FILES.length, 10)` (`:109`), same one-alternative regex extension | F03 card §"QA-owned only" bullet 3 (DR-42 D) |
| `tests/phase-03/f02-equivalent-time/f02-barrel.acceptance.test.ts:20` | exact runtime-surface `toEqual` gains `trainingPaces` — four names | F03 card §"QA-owned only" bullet 4 |

**The barrel-line regex extension is confirmed as scoping, not weakening (dev Known Gap 2 ruled).**
The card's Interface Contract mandates `export type { TrainingPaces } from './paces';`, so the
type-only re-export is the contracted artifact, not a developer liberty. The extension admits only
`export type { … } from './<relative>'` while keeping every other property of the assertion intact:
relative-only specifiers (no external module, no `node:`), no `* as` relaxation added, the
`PACKAGE_NAME`/private-leak pins and the identity pins unchanged, and the regex is still an
`assert.match` per barrel line over the whole file. Both added lines (value + type) are therefore
checked rather than counted. QA measured `tests/f01` **77/77** (same count — the two red pins flip
green, no test added) with zero `not ok`. PM confirms the arithmetic: 76 red-free + 1 unchanged
count on both sides.

**Forward note (all four QA-owned barrel-line regexes are now type-aware):** `tests/f01/workspace-contract.test.mjs`, `f01-`, `f02-` and the new `f03-package-contract.test.mjs`
(`:138`) all admit an optional `type` qualifier, so F04's three typed exports
(`RunResultLike`, `BaselineConfidence`, `BaselineVdot`) need **no** further regex edit — only the
named additive set/array extensions the F04 card already lists (`src` 10 → 12, runtime surface
4 → 6 in `f01-`, `f02-`, `f03-` barrel suites and `index.test.ts`).

## 4. QA-test corrections `D-03-F03-2` … `D-03-F03-5` — ACCEPTED as informational

Four minor defects in **QA's own** new F03 files, all corrected in place inside
`tests/phase-03/f03-training-paces/**`; no product behaviour, no acceptance tolerance and no
delivered assertion involved:

- **D-03-F03-2** — the environment matrix asserted `TZ did not take effect: 'Asia/Calcutta' !==
  'Asia/Kolkata'`; macOS ICU canonicalises the requested zone. Fixed with a `TIME_ZONE_ALIASES`
  set (`UTC`|`Etc/UTC`, `Asia/Kolkata`|`Asia/Calcutta`) and the **anti-vacuity assertion preserved**
  (the child still echoes its own timezone and `NODE_ENV`). Accepted.
- **D-03-F03-3** — the source scan forbade all backticks, contradicting REQ-F03-5's mandate that
  the `RangeError` name the value. Fixed by a scanner that allows template literals **only** inside
  `throw new RangeError(...)` and still fails on any other string construction, **with a negative
  control**; `String(`/`toString`/`JSON.stringify` remain banned (PM read the landed assertions).
  This is a QA-owned scoping adaptation mandated by the card's own REQ-F03-5 — confirmed, nothing
  loosened.
- **D-03-F03-4** — the vectors negative control applied `Math.floor` to an already half-upped 356
  (`expected 356 to be 355`); fixed to check the raw pre-rounding pace ≈355.67. Accepted.
- **D-03-F03-5** — Prettier flagged 7 F03 test files (`format:check`); formatted with
  `prettier --write` on QA-owned files only; `pnpm format:check` and `tests/f01` exit 0. Accepted.

No acceptance assertion was lowered by any of the four; AC-F03-1's ±2 s/km, AC-F03-4's strict
ordering and AC-F03-6's `RangeError` matrix stand exactly as written.

## 5. Notes ruled

- **N1 — tiny-VDOT rounding plateau (QA boundary observation, not a defect).** `trainingPaces(1e-12)`
  and `Number.MIN_VALUE` return six positive whole `2411` s/km values (all six paces round to the
  same second at a vanishing VDOT); AC-F03-4's strict-ordering grid starts at 15 and no
  `NaN`/`Infinity` escapes. **Accepted as-is:** the ordering invariant is pinned on the contracted
  grid, the plateau is the half-up rounding's own behaviour at an unphysical input, and there is no
  `>= 1`-violating output. No card change; no backlog item (a stricter guard would be an invented
  requirement — the spec sets no minimum VDOT).
- **N2 — extreme finite VDOTs throw rather than clamp (dev Assumption 3).** `1e21` and
  `Number.MAX_VALUE` raise `RangeError` instead of returning a clamped pace. **Confirmed as the
  contract:** it is the only reading consistent with REQ-F03-1's `>= 1` integer invariant and
  DR-37's "never `NaN`, never `Infinity`, never a silent clamp". No card change.
- **N3 — marathon pace's bracket dependency (dev Assumption 4).** A positive VDOT whose marathon
  equivalent falls outside `equivalentTime`'s bracket propagates F02's `RangeError` unchanged;
  correct per the card §Risks and consistent with `B-03-03`. No action.
- **N4 — `MARATHON_DISTANCE_M = 42_195` as a named constant instead of
  `FITNESS_CONFIG.predictionDistancesM[3]` (dev Assumption 5).** **Confirmed:** REQ-F03-6 permits a
  named local constant, and an array-index read would be fragile; QA's source scan pins the named
  top-level constant form. No action.
- **N5 — one concurrent Phase 02 Vitest run alongside the Phase 01 late suite produced six 5 s
  timeouts in pre-existing 10 000-case property suites** (`local-date`, `f08`, `f09`, `f10`); alone
  twice → **2371/2371**. Same class as the F11-gate note (`B-02-22`): those suites do not import
  `packages/fitness`. **Ruling:** the standing rule already in force covers it — the phase-02
  Vitest runner is run **isolated** in every regression and fresh-clone claim (`B-02-22` stays
  open, non-blocking, no test edit).
- **N6 — 10 mutation controls, 10 killed, scratch mirror only** (repo never mutated), including
  the guard mutants M02/M04/M06/M07 (source scan), M08 (type probe), M09 (seventh key) and M10
  (dropped `'trainingPaces'` from the dev-owned `index.test.ts` pin). **Accepted**; the barrel and
  source-scan guards provably bite.

## 6. Standing gate checks re-confirmed

- `pnpm install --frozen-lockfile` 0, lockfile untouched (no dependency — DR-37). ✔
- `pnpm lint` 0; `pnpm format:check` 0. ✔
- `pnpm typecheck` → **8** `Done` (`typecheck_done=8`, B-01-01). ✔
- `pnpm test` from the repo root with `NODE_ENV` unset / `development` / `test` / `production` →
  **53 files / 1275 tests** in all four (B-01-15, DR-12 B rule 5). ✔
- Every `node --test` claim reports **zero `not ok`** lines (DR-33 C): F03 **31/31** ×3, F01+F02
  **66/66**, `tests/f01` **77/77**, `tests/f02` 38/38, `tests/f03…f07` **398/398** run
  **sequentially** (`--test-concurrency=1`, DR-42 C note N4 → `B-03-05`; total **513/513**),
  `tests/phase-02` **264/264**. ✔
- The Phase 3 Vitest runner runs **isolated** (DR-35 C): **22 files / 365 tests** ×3 identical, no
  retry used to obtain green. ✔
- `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip
  108.18 kB, precache 7 entries / 347.71 KiB). ✔
- No UI / network / storage / secret surface: the 375 px, offline and privacy manual checks remain
  not applicable (DR-39). Privacy invariants proven by the purity scan over all 10
  `packages/fitness/src` files with synthetic Appendix C values only. ✔
- Mutation controls **10/10 killed**, in a throwaway scratch mirror — repository never mutated. ✔

## 7. Guard watch — next extension (F04)

F04 adds `baseline.ts` + `baseline.test.ts` and **two** runtime barrel names
(`selectBaselineVdot`, `smoothVdot`) plus three erased types, so the pins move additively
(QA-owned except one):

- `tests/f01/workspace-contract.test.mjs`: exact `packages/fitness/src` set **10 → 12**;
- `tests/phase-03/f0{1,2,3}-*/f0N-package-contract.test.mjs`: each `F0N_SRC_FILES` exact set
  **10 → 12** (incl. its `length` assertion);
- `tests/phase-03/f0{1,2,3}-*/f0N-barrel.acceptance.test.ts`: each exact runtime-surface array
  gains `selectBaselineVdot` and `smoothVdot` (**six** names);
- **developer-owned** (already in F04's Allowed Files, DR-41 A forward rule):
  `packages/fitness/src/index.test.ts` — the exact array gains exactly those two names.

All of the above are named in the F04 card's QA-owned line (DR-42 D standing form). The barrel-line
regex needs **no** further edit (§3 forward note). Not invalidated: the two Phase 02 package-wide
scans (`packages/shared/src` only), `tests/f04/dependency-contract.test.mjs` (`packages/fitness`
importer stays `{}`), `tests/f01/clean-clone.test.mjs`, `tests/f01/scope-boundary.test.mjs`
(no `negative|scratch|tmp|probe` file names), `tests/f07/**`,
`tests/phase-02/f11-readme-phase2-refresh/**` (README untouched — `B-03-01`).

## 8. Fresh-clone status — NOT clean (`B-03-07`)

- QA Environment: **clean clone: no** — branch `phase-03-fitness-model`, working tree, F03
  untracked (`packages/fitness/src/paces.ts`, `paces.test.ts`,
  `tests/phase-03/f03-training-paces/**`). Every F03 number above is working-tree evidence; same
  class as `B-03-02` / `B-03-04`. The orchestrator owns the commit; QA owns the re-check.
- **`B-03-07` (opened, must close before the Phase 03 gate — commit AUTHORIZED)** — orchestrator
  commit `phase-03: training paces from VDOT [F03]`, **explicit paths only**, never `git add -A`
  (`apps/web/.vite/`, `.openidea/`, the pre-existing `.commandcode/taste/taste.md` modification
  stay out): `packages/fitness/src/paces.ts`, `packages/fitness/src/paces.test.ts`,
  `packages/fitness/src/index.ts`, `packages/fitness/src/index.test.ts`,
  `tests/f01/workspace-contract.test.mjs`,
  `tests/phase-03/f01-package-skeleton-and-vdot/f01-package-contract.test.mjs`,
  `tests/phase-03/f01-package-skeleton-and-vdot/f01-barrel.acceptance.test.ts`,
  `tests/phase-03/f02-equivalent-time/f02-package-contract.test.mjs`,
  `tests/phase-03/f02-equivalent-time/f02-barrel.acceptance.test.ts`,
  `tests/phase-03/f03-training-paces/**`, the F03 reports (card, dev report, test report, gate) and
  the PM doc updates. `packages/fitness/package.json`, `packages/fitness/tsconfig.json` and
  `pnpm-lock.yaml` are **unchanged and must stay out**.
- **Recommended: ONE clone after the F03 commit covers all three outstanding items**
  (`B-03-02`, `B-03-04`, `B-03-07`). Expected from a fresh `git clone` at that HEAD:
  clone `git status --porcelain` empty before and after; `pnpm install --frozen-lockfile` 0;
  `pnpm lint` 0; `pnpm format:check` 0; `pnpm typecheck` **8** `Done`; `pnpm test` **53 files /
  1275 tests** with `NODE_ENV` unset / `development` / `test` / `production` (`packages/fitness`
  **5 files / 136 tests**, derived 108 + 28); `pnpm build` = pinned baseline (`dist/index.html`
  0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7 entries / 347.71 KiB);
  `pnpm test:e2e` 0 with the Phase 9 notice; `tests/f01` **77/77** (exact flat **10**-file `src`
  set, type-aware barrel regex), `tests/f02` 38/38, `tests/f03…f07` **398/398** with
  `--test-concurrency=1` (total **513/513**); `tests/phase-02` **264/264 with zero `not ok`**;
  Phase 3 QA Vitest **22 files / 365 tests** (isolated, ×3); Phase 3 QA `node --test`
  **f03 31/31** and **f01+f02 66/66** (×3, zero `not ok`).

## 9. Backlog / records

- **`B-03-06`** (new, non-blocking) — `D-03-F03-1`: `trainingPaces(Symbol())` throws `TypeError`
  instead of `RangeError`; out of the card's enumerated invalid list, unreachable through the typed
  `(vdot: number)` signature, fail-closed. Owner: the Phase 3 phase-regression card / a later
  hardening card (§2).
- **`B-03-07`** (new, must close before the Phase 03 gate — commit AUTHORIZED) — F03 uncommitted
  (§8).
- Unchanged: **`B-03-01`** (README drift, Phase 4 card), **`B-03-03`** (48 h bracket reachability,
  Phase 9 / F05), **`B-03-04`** (F02 commit + fresh-clone re-check, AUTHORIZED), **`B-03-05`**
  (build-bearing suites run sequentially), **`B-03-02`** (F01 commit landed at `59dbb3a`; re-check
  outstanding). **`B-02-22`** (phase-02 runner isolated) unchanged, non-blocking.
- Records: **DR-43** (this gate — ACCEPT at rework loop 0, `D-03-F03-1` → `B-03-06`, the five
  confirmed QA-owned adaptations incl. the type-aware barrel-line regex, the four QA-test
  corrections accepted, notes N1-N6 ruled, `B-03-07` authorized).
- Repo hygiene: `apps/web/.vite/` (DR-22) and `.openidea/` are not Phase 3 work and appear in no
  card, commit or evidence.

## 10. Next feature — F04 (`selectBaselineVdot` + `smoothVdot`)

Card `docs/reports/phase-03/features/F04-baseline-vdot.md` (unchanged at this gate; QA-owned line
already names the point-in-time pins via DR-42 D): `packages/fitness/src/baseline.ts` +
`src/baseline.test.ts`, four barrel lines (two values + three types), the two additive names in the
dev-owned `index.test.ts` pin, QA-owned `tests/phase-03/f04-baseline-vdot/**` plus the additive
pin extensions of §7. Headline evidence expected: the owner result → `stale` with `vdot` 29.72
±0.05; the inclusive 56-day window (`'2026-10-22'` in, `'2026-10-21'` out); `null` on an empty
array; future-dated results ignored; component-checked local dates (`'2026-02-30'` throws, never
rolls over); `smoothVdot(30, 33, false) === 30.9` and `(30, 33, true) === 33`; `src` exactly **12**
files. Rework loop 0; no escalation open.
