# F06 Gate

- Result: **ACCEPT** (round 2 — closure of rework loop 1)
- Rework loop: **1** of max 3 (used; `D-03-F06-1` **CLOSED**)
- Feature: F06 — `volumeReadiness(profile, templateConstraints, weeksAvailable)` (+10 % weekly rule,
  long-run ramp, long-run share flag) (`docs/reports/phase-03/features/F06-volume-readiness.md`,
  REQ-F06-1 … REQ-F06-10, AC-F06-1 … AC-F06-8)
- Evidence checked: developer report §"Rework 1"
  (`F06-volume-readiness-dev-report.md`: files changed, the four guards as implemented, tests added,
  fail-before / pass-after output, re-measured command table), QA test report round-2 addendum
  (`F06-volume-readiness-test-report.md` §"Rework Loop 1 — QA Re-verification (round 2)": verdict
  **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **`D-03-F06-1` CLOSED**, **8/8 ACs PASS**,
  diff review of `volume.ts` 249 → 283 lines, two-sided repro probes, **8 files / 148** F06 Vitest
  ×3, **44 files / 742** Phase 3 QA Vitest ×3 isolated, **71 suites / 207** `node --test` with zero
  `not ok`, `tests/f01` **77/77**, root `pnpm test` **56 files / 1486 tests** ×4 `NODE_ENV`,
  `pnpm typecheck` **8** `Done`, `pnpm lint` / `format:check` 0, build = pinned baseline, targeted
  mutation set 6 killed / 1 equivalent, notes N7-N12), and the round-1 gate record retained in
  §History
- Open defects: **none** — 0 blocker / 0 major / 0 minor (`D-03-F06-1` closed in round 2;
  `D-03-F06-2` closed in the QA round-1 pass, accepted at the round-1 gate)
- Next: **orchestrator commits F06** (`phase-03: volume readiness [F06]`, explicit paths only,
  never `git add -A` — **`B-03-10` is now AUTHORIZED**) → **QA fresh-clone re-check** at that HEAD
  (one clone also closes `B-03-02`, `B-03-04`, `B-03-07`, `B-03-08` and `B-03-09`) → **QA Phase 03
  full regression** → **PM** writes `phase-report.md` + `phase-gate.md`, sets `state.md` to
  `awaiting_owner`. Owner gate REQUIRED; no `OWNER_APPROVED.md` is implied.
- Feature state: **F01, F02, F03, F04, F05, F06 — all six ACCEPT** (F01-F05 at rework loop 0, F06
  at rework loop 1, round 2). Phase 03 has **all features accepted**; none reopens.

## Round 2 — decision: ACCEPT

1. **`D-03-F06-1` is CLOSED, two-sided and unedited.** QA compiled the **pre-rework** module
   (round-1 249-line scratch copy) and the **delivered** module out of tree with the repo `tsc` and
   ran the three R-01 repro calls: **before**, all three **returned** with `Infinity`
   (`weeksNeededVolume`/`volumeMissingWeeks`/`missingWeeks`, and the long-run twin); **after**, all
   three **throw `RangeError`** naming the argument and the received value —
   `maxWeeklyIncreasePct … received 1e-15` (guard (a)), `avgWeeklyKm4w … received 5e-324`
   (guard (b)), `longRunStepKm … received 5e-324` (guard (c)). QA's new pin file was also run
   against the pre-rework mirror first: **8 failed / 9 passed**, then **17/17** against the delivered
   code — fail-before / pass-after on the criteria themselves.
2. **Scope is exactly R-01's allowed list (DR-46 C).** The complete diff of `volume.ts` is the four
   authorised hunks (guards (a)-(c) + the final finite-result invariant) plus the `@throws` docblock;
   `src/index.ts` and `src/index.test.ts` untouched (**no export change**), `packages/fitness/src`
   still exactly **16** files, runtime surface still exactly **8** names (`tests/f01` **77/77**,
   `f06-barrel` 8/8), nothing in `tests/**` edited by the developer, no manifest / lockfile /
   root-config change (the package stays dependency-free, DR-37).
3. **The scope guard held on every "not authorized" item.** No `Math.log1p`, no formula rewrite, no
   clamp/saturation/`Number.MAX_VALUE` ceiling: `grep -n "1e-14\|log1p\|1\.1\|1e-15\|1e-13\|MAX_VALUE\|MAX_SAFE"`
   over `volume.ts` → **no matches** (exit 1); the tolerance-free condition is
   `1 + maxWeeklyIncreasePct / PERCENT_SCALE === 1` with **no `1e-14` literal**; the AC-F06-7
   source scans (quoted-literal, magic-literal, purity) stay **14/14** green with the four new
   messages as template literals inside `throw new RangeError(...)`; the two conditional guards still
   accept `0`, negative, `Number.MIN_VALUE` and `1e-15` while the corresponding target is flat.
4. **The accepted/rejected boundary is finiteness, not magnitude** — the bite proof QA measured:
   `maxWeeklyIncreasePct: 1e-13` succeeds with a finite whole-week count; the oversized pair
   `avgWeeklyKm4w: 1e-9` → `peakWeeklyKm: 1e9` at 10 % returns **435** weeks (ready, 0 missing);
   `longRunStepKm: 1e-9` returns **18e9** whole weeks; a `1e300 / 1e-8 = 1e308` ratio (finite)
   succeeds while `1e300 / 1e-9 = 1e309` throws naming `avgWeeklyKm4w`.
5. **Every previously accepted F06 value is unchanged.** The AC-F06-1 owner `toEqual`
   (9 / 18 weeks, `missingWeeks` 0, `ready` true, share **0.682**, both flags true), the 8-week /
   18-week and 9-week cases (the `+10 %` rule never relaxed), AC-F06-3 boundaries, the AC-F06-4
   formula table, AC-F06-5 share edges, the **72**-row AC-F06-6 invalid-input matrix, AC-F06-7
   determinism / **8**-combination `NODE_ENV` × `TZ` byte-identity / source scans, and AC-F06-8
   barrel + package contract are all green and **unedited** (the 131 round-1 F06 Vitest tests + 38
   `node --test` tests pass as written); colocated `src/volume.test.ts` grew **79 → 88**.
6. **The finite-result invariant is asserted, not assumed.** A **175**-call valid-grid sweep
   (5 profiles × 8 constraint variants × 5 `weeksAvailable`) and a **10 000**-case seeded
   extreme-magnitude sweep (pools spanning `Number.MIN_VALUE` … `Number.MAX_VALUE`; oracle expects
   the `RangeError` for a degenerate tuple) report **no non-finite value in any of the eleven
   fields** on any successful call, and conversely that guard (a)/(b)/(c) fired 2 801 / 1 797 / 819
   times with **0** unexpected throws. The round-1 10 000-case property generator cannot reach a
   degenerate input (bounded pools; an unexpected throw is already a recorded failure) and its
   counters were **not** weakened (note N7).
7. **Root gates re-measured, as measured:** `pnpm install --frozen-lockfile` 0; `pnpm lint` 0;
   `pnpm typecheck` **8** `Done`; `pnpm test` **56 files / 1486 tests** under all four `NODE_ENV`
   settings (`packages/fitness` **8 files / 347 tests**, `src/volume.test.ts` **88**);
   `pnpm format:check` 0; `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB,
   JS 348.14 kB │ gzip 108.18 kB, precache 7 entries / 347.71 KiB); `tests/f01` **77/77**;
   `tests/f02` 38/38; `tests/f03…f07` **398/398** sequential (`--test-concurrency=1`, Phase 01 total
   **513/513**); `tests/phase-02` **2371** Vitest (isolated) + **264/264** `node --test`. Phase 3 QA:
   Vitest **44 files / 742 tests** ×3 isolated (**148** F06), `node --test` **71 suites / 207 tests**
   ×3 with **zero `not ok`** lines (**38** F06).
8. **Mutation controls — targeted set only, and recorded as such.** Round 2 ran a **7-control**
   set over the rework hunks on a scratch mirror: **6 killed** (guard (a)/(b)/(c) removed; the
   forbidden `1e-14` tolerance form; a magnitude ceiling instead of finiteness) and **1 equivalent
   survivor** (M05, the final invariant removed — unreachable by analysis once guards (a)-(c) hold;
   0 invariant throws in 10 000 extreme cases; note N8). **No overall mutation score is claimed for
   F06** — the round-1 28-mutant harness was interrupted and has no complete run. Accepted as an
   honest limitation, exactly as the round-1 gate recorded.

### Notes ruled (round 2)

- **N7** (round-1 property generator bounded, no counter weakened; the degenerate class covered by
  the new extreme-magnitude sweep whose oracle expects the `RangeError`) — **accepted**; no
  rework, no test weakened.
- **N8** (the final finite-result invariant is defensive / unreachable once guards (a)-(c) hold; M05
  equivalent) — **accepted as the contract**, not a coverage hole: it is R-01 item 4's belt-and-braces
  invariant and fails closed if a future change opens an uncovered path.
- **N9** (round-2 QA additions: one new file `tests/phase-03/f06-volume-readiness/f06-nonfinite-guard.acceptance.test.ts`,
  **17** tests; F06 QA totals **8 files / 148** Vitest + **38** `node --test`) — **accepted**; a QA
  file joins the commit paths below.
- **N10** (targeted 7-control mutation set only, 6 killed / 1 equivalent; no overall F06 mutation
  score) — **accepted and recorded**; M22's bite stays closed by the round-1 discriminator tests
  (`D-03-F06-2`).
- **N11** (F06 uncommitted at round 2, working-tree evidence at HEAD `20631fb`) — **confirmed**;
  the commit and the fresh-clone re-check are authorized now (§Next), `B-03-10`.
- **N12** (forward note `B-03-11` re-confirmed: the model now fails closed on degenerate
  magnitudes while finite-but-huge answers still succeed; the Phase 4 `generatePlan` card must
  resolve `maxWeeklyIncreasePct`, `longRunStepKm`, `avgWeeklyKm4w` and `peakWeeklyKm` and must not
  add a clamp on the model's behalf) — **accepted**; `B-03-11` stays open, non-blocking, no Phase 3
  action.

### Guard watch at this gate

- `packages/fitness/src` = exactly **16** files; runtime surface exactly **8** names
  (`FITNESS_CONFIG`, `equivalentTime`, `feasibility`, `selectBaselineVdot`, `smoothVdot`,
  `trainingPaces`, `vdotFromResult`, `volumeReadiness`); `src/index.test.ts` eight-name exact
  `toEqual` array (developer-owned, DR-41 A). **No movement in the rework** (no new module, no new
  export), so the round-1 QA-owned pin adaptations stand as confirmed and **no further pin edit and
  no barrel-line regex edit** is needed: `tests/f01/workspace-contract.test.mjs` exact `src`
  **14 → 16**; the five `f0N-package-contract.test.mjs` suites at **16** with their `length`
  assertions; the five earlier barrel runtime-surface arrays **7 → 8** names — additive, exact sets,
  nothing deleted/skipped/loosened (`tests/f01` **77/77**).
- The F06 commit paths (`B-03-10`, below) add QA's new `f06-nonfinite-guard.acceptance.test.ts` to
  `tests/phase-03/f06-volume-readiness/**`; nothing else in `tests/**` is in the commit.
- After this commit `tests/phase-03/f01…f06/**` are the **six** point-in-time suites the Phase 4
  cards must name (runtime surface **8** names, `src` **16** files).
- Records: **DR-46** (round-1 SEND BACK) and **DR-47** (this gate — ACCEPT at rework loop 1).
- Repo hygiene: `apps/web/.vite/` (DR-22) and `.openidea/` are not Phase 3 work and appear in no
  card, commit or evidence. No git, code, test or config change by PM.

## F06 commit + fresh-clone re-check (`B-03-10`, AUTHORIZED at this gate)

Commit message `phase-03: volume readiness [F06]` — **explicit paths only, never `git add -A`**
(`apps/web/.vite/`, `.openidea/` and the pre-existing `.commandcode/taste/taste.md` modification stay
out): `packages/fitness/src/volume.ts`, `packages/fitness/src/volume.test.ts`,
`packages/fitness/src/index.ts` (two contracted barrel lines), `packages/fitness/src/index.test.ts`
(the DR-41 A additive name `'volumeReadiness'`, eight names),
`tests/f01/workspace-contract.test.mjs`, the five earlier
`tests/phase-03/f01…f05` package-contract `F0N_SRC_FILES` sets + barrel runtime-surface arrays,
`tests/phase-03/f06-volume-readiness/**` (incl. `f06-nonfinite-guard.acceptance.test.ts`), the F06
reports (card, dev report incl. "## Rework 1", test report incl. the round-2 addendum, this gate) and
the PM doc updates. `packages/fitness/package.json`, `packages/fitness/tsconfig.json` and
`pnpm-lock.yaml` are **unchanged and must stay out**.

QA then re-runs from a fresh `git clone` at that HEAD and expects: clone `git status --porcelain`
empty before and after; `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm format:check` 0;
`pnpm typecheck` 0 with **8** `Done`; `pnpm test` **56 files / 1486 tests** with `NODE_ENV` unset,
`development`, `test` and `production` (`packages/fitness` **8 files / 347 tests**); `pnpm build` =
pinned baseline; `pnpm test:e2e` 0 with the Phase 9 notice; `tests/f01` **77/77** (exact flat
**16**-file `src` set), `tests/f02` 38/38, `tests/f03…f07` **398/398** **sequentially**
(`--test-concurrency=1`, Phase 01 total **513/513**), all with **zero `not ok`**;
`tests/phase-02` **264/264** with zero `not ok`; Phase 3 QA Vitest **44 files / 742 tests** (isolated,
×3) and Phase 3 QA `node --test` **71 suites / 207 tests** ×3 with zero `not ok`; barrel runtime
surface exactly **8** names. **That one clone also closes `B-03-02` (F01, `59dbb3a`), `B-03-04`
(F02), `B-03-07` (F03, `ee437ba`), `B-03-08` (F04, `7683733`) and `B-03-09` (F05).** Then the
Phase 03 completion: QA full regression → PM `phase-report.md` + `phase-gate.md` →
`awaiting_owner`.

---

## History — round 1 gate (SEND BACK at rework loop 1, **DR-46**) — superseded by round 2 above

- Result: **SEND BACK** (rework instruction R-01 below; the gate file is the rework instruction)
- Rework loop: **1** (of max 3) — *used; the rework 1 instruction below was executed and closed*
- Feature: F06 — `volumeReadiness(profile, templateConstraints, weeksAvailable)` (+10 % weekly rule,
  long-run ramp, long-run share flag) (`docs/reports/phase-03/features/F06-volume-readiness.md`,
  REQ-F06-1 … REQ-F06-10, AC-F06-1 … AC-F06-8) — *round-1 record*
- Evidence checked: developer report (`F06-volume-readiness-dev-report.md`: files changed,
  per-requirement notes, measured command table, assumptions 1-10, known gaps 1-6, safety-critical
  flags), QA test report (`F06-volume-readiness-test-report.md`: AC table, required-coverage list,
  7-row pin-adaptation table, command table, extra checks, mutation-controls section, defects,
  notes N1-N6, verdict), PM file review of `packages/fitness/src/volume.ts` (249 lines) and of the
  defect repro arithmetic
- Open defects: **`D-03-F06-1`** (minor by QA severity, **AC-breaching** — see §1) — 0 blocker /
  0 major / 1 minor. `D-03-F06-2` (QA-side test-bite gap) **CLOSED in the QA pass**, accepted.
- Next: **developer rework 1** on `D-03-F06-1` (Allowed Files §4), then **QA re-verifies F06**
  (round 2). No commit is authorized while the gate is SEND BACK (`B-03-10` deferred).
- Feature state: F01, F02, F03, F04, F05 **ACCEPT** (unchanged, none reopens). F06 is **not
  accepted**. No phase completion, no owner approval implied.

## 1. Decision — why SEND BACK and not ACCEPT-with-backlog

QA's verdict is **PASS WITH NOTES**, 8/8 ACs pass "with the noted edge", 0 blocker / 0 major /
1 minor. That normally allows ACCEPT with the minor backlogged (WORKFLOW §2d). PM sends the feature
back instead, because the open defect is not a note on an edge of the contract — it is a **breach of
the invariant the criterion itself states**:

- **REQ-F06-8**, last sentence: "No `NaN`, no `Infinity`, no negative week count."
- **AC-F06-6**, last clause: "no `NaN`/`Infinity`/negative week count in a successful result".
- `volume.ts`'s own docblock (`:110`): "No `NaN`, `Infinity` or negative week count ever escapes."

The defect returns **successfully** with `weeksNeededVolume: Infinity`, `volumeMissingWeeks: Infinity`
and `missingWeeks: Infinity` (and the long-run twin). Accepting with a backlog entry would convert a
stated acceptance criterion into a note — PM rule 2 (never weaken acceptance criteria, thresholds,
tolerances or guardrails) and the evidence rule (§2d "PASS WITH NOTES and no blocker/major").
The comparison with the earlier backlogged minors does not carry:

- `D-03-F03-1` / `B-03-06` (`trainingPaces(Symbol('x'))` → `TypeError`, extended to the
  `baseline.ts`/`feasibility.ts` guard sites) was backlogged because it sits **outside** the card's
  enumerated invalid-input list, is unreachable through the typed `(value: number)` signature (DR-37:
  no untyped entry point in `packages/fitness`), and fails **closed** (throws, never returns a wrong
  value). None of that holds here: the inputs are ordinary finite numbers inside the card's own
  accepted domain, and the failure **succeeds with a non-finite value** — open, not closed.
- `D-01-F09-1` / `D-01-F11-1` were fixed **now** rather than backlogged precisely because the
  invariant under them blocked a clean phase-gate claim. Same class, same ruling.

Two further reasons the fix belongs here and not in a later card:

1. **Fail-closed is what REQ-F06-8 exists for, and the card already ruled this exact class.** The
   card's §Risks resolves division-by-zero (`avgWeeklyKm4w: 0`) as a `RangeError` "rather than
   inventing an infinite-weeks answer"; F05 (DR-45 D, note N2) set the same precedent —
   unphysical-but-guard-valid inputs fail closed through a `RangeError`, **no clamp added**
   (`B-03-03`). `1 + pct/100 === 1` and a subnormal divisor are the same class and were simply not
   reached by the enumerable guard list.
2. **Phase 4 consumes the result directly.** `missingWeeks` / `volumeMissingWeeks` are the numbers the
   planner turns into warnings and week counts. An `Infinity` `missingWeeks` escaping the fitness
   model would be silently propagated through `generatePlan`; the phase-gate regression is not the
   place to discover that.

At the same time the rework is **narrow and cost-bounded**, which is why SEND BACK is proportionate:
one module, no new export, no new file, no signature change, no new dependency, and every accepted
value must stay byte-identical (so all of QA's F06 evidence is re-measured, not redesigned). Rework
budget used: **1 of 3**.

Accepted as-is in this pass (no action): `D-03-F06-2` (QA closed the `peakWeeklyKm: 0` /
`peakLongRunKm: 0` assertion gap with discriminating tests + a negative control, no production
change); the **seven QA-owned pin adaptations** (`tests/f01/workspace-contract.test.mjs` exact `src`
set **14 → 16**; the five earlier `f0N-package-contract.test.mjs` suites `F0N_SRC_FILES` **16** with
their `length` assertions; the five earlier barrel suites' exact runtime-surface arrays **7 → 8**
names — additive, exact sets, nothing deleted/skipped/loosened, `tests/f01` **77/77**); the
developer-owned `src/index.test.ts` additive pin (exactly `'volumeReadiness'`, now eight names);
the QA note N2 comment-only docblock correction. All **confirmed in writing**, no rework needed.

## 2. Rework instruction R-01 — `D-03-F06-1`

**Defect `D-03-F06-1`** (QA repro, reproduced by PM as IEEE-754 arithmetic):

| Class | Repro (all other inputs at the card's §4.1 / Appendix A values) | Actual | Expected |
|---|---|---|---|
| (a) log collapse | `maxWeeklyIncreasePct: 1e-15` (any value in `(0, ≈1.11e-14]`) with a rising volume target | `1 + 1e-15/100 === 1` in doubles → `Math.log(1) === 0` → `ln(2.2)/0`; the call **succeeds**, `weeksNeededVolume: Infinity`, `volumeMissingWeeks: Infinity`, `missingWeeks: Infinity` | `RangeError` naming the argument, or a finite whole-week answer — never `Infinity` in a successful result |
| (b) volume ratio overflow | `avgWeeklyKm4w: Number.MIN_VALUE` (`5e-324`), `peakWeeklyKm: 44` | `44 / 5e-324` overflows to `Infinity` → the call **succeeds** with `weeksNeededVolume: Infinity` | as above |
| (c) long-run quotient overflow | `longRunStepKm: Number.MIN_VALUE`, long-run target rising (`30` vs `12`) | `18 / 5e-324` overflows to `Infinity` → the call **succeeds** with `weeksNeededLongRun: Infinity` | as above |

### PM ruling (recorded as **DR-46**) — the required outcome

**Fail closed with `RangeError`. Not a clamp, not a saturation.** This keeps the card's own
`avgWeeklyKm4w: 0` ruling and F05's `B-03-03` "no clamp" precedent, and gives QA one deterministic
target to assert.

1. **Guard (a):** where the volume target rises (`peakWeeklyKm > avgWeeklyKm4w`) and the compounded
   growth factor collapses to 1, throw `RangeError` naming `maxWeeklyIncreasePct` **and** the
   received value. Condition must be the tolerance-free form — `1 + maxWeeklyIncreasePct /
   PERCENT_SCALE === 1` (equivalently `!(growthFactor > 1)`, equivalently
   `Math.log(growthFactor) === 0`) — **not** a new numeric constant: no `1e-14` (or any equivalent)
   literal may appear in the module, and the QA threshold-literal scan must stay green (REQ-F06-9).
2. **Guard (b):** where the volume target rises and `peakWeeklyKm / avgWeeklyKm4w` is not finite,
   throw `RangeError` naming `avgWeeklyKm4w` and its value (the near-zero divisor is the offender;
   naming `peakWeeklyKm` too is acceptable, the message must contain at least the responsible
   argument's name and value).
3. **Guard (c):** where the long-run target rises and `(peakLongRunKm - longestRecentRunKm) /
   longRunStepKm` is not finite, throw `RangeError` naming `longRunStepKm` and its value.
4. **Final invariant (required):** no successful `VolumeReadiness` may carry a non-finite number in
   **any** of the eleven fields (`weeksNeededVolume`, `weeksNeededLongRun`, `volumeMissingWeeks`,
   `longRunMissingWeeks`, `missingWeeks`, `peakLongRunShare`; the share is bounded in `(0, 1]` by the
   card's `peakLongRunKm <= peakWeeklyKm` guard and must still be finite).
5. Guards run **before** the arithmetic they protect; message style follows the module's existing
   form (argument name + received value); `RangeError` only, never `TypeError`; **no new export, no
   new file, no signature change, no config parameter**.

### Explicitly NOT authorized in this rework (scope guard)

- **No `Math.log1p` / formula rewrite.** REQ-F06-3 states the formula literally as
  `ceil(ln(peakWeeklyKm / avgWeeklyKm4w) / ln(1 + maxWeeklyIncreasePct / 100))`; the fix keeps it.
  If the developer concludes a numerically different form would be better, **stop and report** — PM
  rules on it, it is not for this rework.
- **No clamping, no saturation, no `Number.MAX_VALUE`/`Number.MAX_SAFE_INTEGER` ceiling.** A
  finite-but-huge answer stays accepted: QA's oversized pair (`avgWeeklyKm4w` `1e-9` → `peakWeeklyKm`
  `1e9`, 10 %) must still return `435` / `1e9` whole weeks. The line between accepted and rejected is
  **finiteness**, not magnitude — the bite proof for guards (b)/(c) is exactly that pair.
- No new upper bound on `weeksAvailable`, `peakWeeklyKm` or `avgWeeklyKm4w` beyond the existing
  finiteness/positivity rules; no change to the two conditional guards (`maxWeeklyIncreasePct` /
  `longRunStepKm` stay valid as `0` or negative while the target is **flat**); no change to the share
  rounding, the strict `>` comparison, the flag semantics, the `+10 %`-never-relaxed behaviour, or
  the eleven-field key order.
- Nothing in `tests/**` is edited by the developer (DR-10 rule 1 / DR-14 item 5); no
  `package.json`, `tsconfig.json`, `pnpm-lock.yaml` or root-config change (the package stays
  dependency-free, DR-37).

### 3. Allowed Files — rework 1 (developer)

- `packages/fitness/src/volume.ts`
- `packages/fitness/src/volume.test.ts`
- `docs/reports/phase-03/features/F06-volume-readiness-dev-report.md` (add a "## Rework 1" section:
  files changed, the three guards as implemented, tests added, re-measured command table)

**Not** in this rework: `packages/fitness/src/index.ts` and `src/index.test.ts` (no export changes —
the runtime surface stays exactly **8** names and `packages/fitness/src` stays exactly **16** files),
every other `packages/fitness/src/*`, all of `tests/**`, package manifests, the lockfile, root
configs.

QA-owned in round 2 (after the developer round): `tests/phase-03/f06-volume-readiness/**`,
`docs/reports/phase-03/features/F06-volume-readiness-test-report.md` (round-2 addendum). The
already-landed pin adaptations of §1 need no further edit.

### 4. Closure conditions (evidence required at the rework-1 gate)

Colocated (`packages/fitness/src/volume.test.ts`) — **fail-before / pass-after pins** for the three
classes plus the boundary that the guard is finiteness- not magnitude-based:
`maxWeeklyIncreasePct` `1e-15` → `RangeError`; `avgWeeklyKm4w: Number.MIN_VALUE` → `RangeError`;
`longRunStepKm: Number.MIN_VALUE` → `RangeError`; `maxWeeklyIncreasePct` `1e-13` (where
`1 + pct/100 > 1`) → **succeeds** with a finite whole-week count; the `1e-9 → 1e9` oversized pair →
**succeeds** (`435` / `1e9`); the two conditional guards still accept `0`/negative while flat.

QA round 2 must show, with commands and output excerpts:

- the three QA repro calls each throw `RangeError` naming the argument and the value
  (`maxWeeklyIncreasePct` / `avgWeeklyKm4w` / `longRunStepKm`), and that the same three calls
  **succeeded with `Infinity`** against the pre-rework code (the pin is two-sided — QA's recorded
  repro is the "before");
- a finite-invariant sweep over a valid grid **and** the 10 000 seeded property cases: every one of
  the eleven fields finite, non-negative week counts whole, on every successful call; if the
  generator can reach a degenerate input, the oracle must expect the throw — state how, without
  weakening the existing counters;
- **all previously accepted evidence unchanged**: the AC-F06-1 `toEqual` owner scenario, the
  AC-F06-2 8-week/18-week cases, the AC-F06-3 boundaries, the AC-F06-4 formula table, the AC-F06-5
  share edges, the AC-F06-6 invalid-input matrix (`72` tests), AC-F06-7 determinism / 8-combination
  `NODE_ENV` × `TZ` matrix / source scans (incl. **no new threshold literal**), AC-F06-8 barrel and
  package contract (`packages/fitness/src` exactly **16** files, runtime surface exactly **8** names,
  `index.test.ts` eight-name exact set);
- root gates **as measured**: `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm typecheck`
  **8** `Done`; `pnpm test` ×4 `NODE_ENV` (was **56 files / 1477 tests**; `packages/fitness` was
  **8 files / 338 tests**); `pnpm format:check` 0; `pnpm build` = pinned baseline (`dist/index.html`
  0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7 entries / 347.71 KiB);
  `tests/f01` **77/77**; Phase 3 QA Vitest (was **43 files / 725 tests**, ×3 isolated) and Phase 3
  QA `node --test` (was **71 suites / 207 tests**) with **zero `not ok`** lines (DR-33 C);
- verdict PASS / PASS WITH NOTES with **`D-03-F06-1` CLOSED** and no new blocker/major.

Not a rework reason, recorded again in round 2: **mutation controls were not run** (tool permission
denial on the previous run). Accepted as an honest limitation — no mutation score may be claimed for
F06; the bite evidence for this fix is the two-sided repro pin plus the colocated pins, and QA may
run mutation controls in round 2 only if the tool permits (if not, report "not run" again).

## 5. Notes ruled (this gate)

- **N1** (M22 analysis, bite now closed by `D-03-F06-2`) — accepted; no rework.
- **N2** (stale `f03`/`f04`/`f05` barrel-suite docblocks corrected, comment-only) — accepted, PM
  confirms no assertion was touched.
- **N3** (4 QA tests added, 127 → 131) — accepted.
- **N4** (`D-03-F06-2` closed inside QA, asserting the offending field is named and the valid
  neighbour is not) — accepted, no production change.
- **N5** (`avgWeeklyKm4w: 0` → `RangeError`, how Phase 4 seeds a brand-new runner's starting volume is
  a **Phase 4 card decision**) — confirmed as the contract; recorded as forward note **`B-03-11`**
  (with the F06 guard extension: the Phase 4 `generatePlan` card must resolve `maxWeeklyIncreasePct`,
  `longRunStepKm` and `avgWeeklyKm4w`/`peakWeeklyKm` to **meaningfully positive / non-degenerate**
  values, because the fitness model now fails closed on degenerate magnitudes rather than returning
  an infinite horizon).
- **N6** (the long-run share flag is reported, never applied; `longRunRampAllowed ===
  longRunShareExceedsLimit` on every call) — confirmed; no relaxation of the +10 % rule was reachable
  in QA's adversarial attempts. Accepted as the contract (REQ-F06-6/REQ-F06-7).
- **QA verdict scope:** PASS WITH NOTES stands as written; it is the **AC-F06-6 invariant breach**
  that makes the gate SEND BACK, not a QA error.

## 6. Guard watch / state at this gate

- `packages/fitness/src` = exactly **16** files; runtime surface exactly **8** names
  (`FITNESS_CONFIG`, `equivalentTime`, `feasibility`, `selectBaselineVdot`, `smoothVdot`,
  `trainingPaces`, `vdotFromResult`, `volumeReadiness`); `tests/f01` **77/77** (measured by QA);
  `src/index.test.ts` eight-name exact array (developer-owned, additive per DR-41 A).
- No file-set or runtime-surface movement in the rework (no new module, no new export), so no
  QA-owned pin changes and no barrel-line regex edit.
- F06 is **uncommitted** and the gate is SEND BACK → **no commit is authorized** (`B-03-10`, opened
  deferred: the F06 commit + fresh-clone re-check are authorized only at an ACCEPT gate; it will
  also join the single clone that closes `B-03-02`, `B-03-04`, `B-03-07`, `B-03-08` and `B-03-09`).
- Records: **DR-46** (this gate — SEND BACK at rework loop 1, the `D-03-F06-1` ruling: fail-closed
  `RangeError` for the three classes, no clamp, no formula rewrite, the scope guard, the closure
  conditions, notes N1-N6 ruled, `B-03-10`/`B-03-11` opened).
- Repo hygiene: `apps/web/.vite/` (DR-22) and `.openidea/` are not Phase 3 work and appear in no
  card, commit or evidence. No git, code, test or config change by PM.

## 7. Next

1. **Developer — rework 1**: implement guards (a)-(c) + the finite-result invariant in
   `packages/fitness/src/volume.ts`, add the colocated pins in `src/volume.test.ts`, add the
   "## Rework 1" section to the dev report, re-run the root gates and report them **as measured**.
   Allowed Files = §3. Nothing in `tests/**`.
2. **QA — round 2**: reproduce the three repros against the delivered code (and record that they
   succeeded with `Infinity` before), extend `tests/phase-03/f06-volume-readiness/**` with the
   discriminating pins, re-run the full F06 suite + root gates + Phase 3 guards, write the round-2
   addendum, and state the mutation-control limitation again.
3. **PM gate (rework 1)**: ACCEPT on `D-03-F06-1` CLOSED with no blocker/major → authorize the F06
   commit (`B-03-10`) → Phase 03 completion (regression, `phase-report.md`, `phase-gate.md`,
   `awaiting_owner`). If the fix fails, rework loop 2; at loop 3 the phase stops for owner
   escalation (AGENTS.md).
