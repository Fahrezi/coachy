# F04 Gate — `generatePlan(template, profile, goal, vdotInfo, now)`

- **Result (final, round 2): ACCEPT — rework loop 1 spent and closed.**
- Rework loop: **1/3** (round 1 was SEND BACK under DR-58; rework 1 landed and QA round 2 verified it.
  **No rework loop 2 is opened by this gate.**)
- Blocked: **no**
- Open defects: **none.** `D-04-F04-1` **CLOSED**, `D-04-F04-2` **CLOSED**, `D-04-F04-3`
  **CLOSED as a card clarification + backlog `B-04-11`** (§R2.3 — minor, non-blocking).
- Evidence checked (round 2): QA test report `features/F04-generate-plan-test-report.md` §"Rework
  Round 1" (verdict **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor**), dev report
  `features/F04-generate-plan-dev-report.md` §"Rework 1" (Assumptions R1-1…R1-5, R2-1…R2-3, Known
  Gaps 1-4), the amended card text (REQ-F04-3/REQ-F04-5, AC-F04-3/AC-F04-4/AC-F04-13/AC-F04-14), and
  the round-1 record below (§1-§7, historical).
- Next: orchestrator commits F04 (**`B-04-10`, AUTHORIZED**, §R2.4) + QA fresh-clone re-check; then
  **F05 dev**.
- State: `state.md` current feature **F05**, phase status `in_progress`, not blocked; record **DR-59**.

## R2. Round 2 — ACCEPT at rework loop 1 (DR-59, 2026-12-17)

### R2.1 What closed, measured

Rework 1 landed exactly the gate's scope (`generate-plan.ts`, `generate-plan.test.ts`, the dev
report's `## Rework 1`) — `src` still exactly **12** files, runtime surface still exactly **7** names,
no new export/file/signature/`PLANNER_LIMITS` key, no fifth warning code, `config.ts`/`index.ts`
untouched, **no `tests/**` edit by the developer**.

- **`D-04-F04-1` (R-01) — CLOSED.** The three gate reds flipped PASS **unedited** (mtime proof:
  QA files `2026-12-20`, `generate-plan.ts` `2026-12-21 01:05`): `f04-volume-rule › 500 deterministic
  cases` 277 → **0** violations; `every=2 / factor=0.5` week 2 **9.5 → 6.5** (long 6.4 + quality floor
  0.1), week 18 **10.6 → 7.6**; `recoveryViolations ≡ []` on the default owner plan, the every=2 and
  every=1 arms and the 500-case grid; the pins hold (week 1 = 18.0, week 4 = 14.7, week-17 long 15.2,
  recovery longs `10.5/13.3/16.1/18.9/21.0/21.0`, qualities 4.2); the default plan is byte-identical to
  the round-1 table. `AC-F04-4` / `AC-F04-13` **PASS**.
- **`D-04-F04-2` (R-02) — CLOSED.** The 26 km fixture yields week 6 = **26.1** km (was 44.0), long run
  at the reachable floor, remainder **0.1** ≤ 25.41, c2 `26.1 ≤ 25.41 + 26.0 + 0.11`; the QA
  re-baseline is exactly the two authorized files (`helpers.ts` + `f04-volume-rule.test.ts`,
  215 → 217 tests, the other nine F04 files byte-identical, diff table reported per DR-58 §4
  conditions 1-5 incl. the shrink assertion `≤ 26.2` and two added bite controls); the pre-fix
  delivery (`44.0`) and a planner-caused `56.3` are both still reported. `AC-F04-3` (exception (c)) /
  `AC-F04-14` (bounds) **PASS**.
- **Everything else re-PASSes unchanged:** AC-F04-1, 2, 5, 6, 7, 8, 9, 10, 11, 12.
- **Measured gates (QA round 2, as measured):** F04 suite **11 files / 217 tests** green ×3;
  phase-04 runner **34 files / 837 tests** green ×3 (0 red); `pnpm test` **61 files / 1844 tests** ×4
  `NODE_ENV`; `packages/planner` **6 files / 359 tests**; `pnpm install --frozen-lockfile` 0;
  `pnpm lint` 0; `pnpm typecheck` **8** `Done`; `pnpm format:check` 0; `pnpm build` = pinned baseline
  (`0.57 kB` / `7.22 kB` / `348.14 kB │ gzip 108.18 kB`, precache 7 entries / 347.71 KiB);
  `tests/f01` **78/78**, `tests/f04` **121/121**, `tests/f05` **89/89**, `tests/f02` 38/38,
  `tests/f03…f07` **398/398** sequential (`--test-concurrency=1`); `tests/phase-02` **265/265**
  zero `not ok` + isolated Vitest **47 / 2371**; isolated Phase 03 **44 / 742** + `node --test`
  **71 suites / 207 tests** zero `not ok`. Bite evidence: the dev's scratchpad pre-rework copy reds
  **7 of 359** colocated tests; QA's pre-fix numbers still red on the unchanged recovery checker.

### R2.2 `D-04-F04-3` — ruling: **ACCEPT as a card clarification**, no rework loop 2

**What QA found (minor, disclosed by the developer as Assumption R2-3).** In one class — a week whose
shrinkable sessions cannot reach the 0.1 km floor because a **template session's own fixed segments**
bind (`progress-4` + a fixed 4 km finish ⇒ 4.1 km), `shrinkWeekToCap` keeps the **template targets**
once the floor build still exceeds the cap. Measured: `stepKm = 0` + `OWNER_MEASURED` fixture week 17
= **34.1 km, long run 13.0** (cap value 20.9; a floor build would give 25.2); `40 km test in week 17`
fixture = **69.0 km, long 29.0** (cap value 36.3; floor build 44.1). Both fixtures satisfy **both**
amended bounds — c1 `34.1 − 21.1 = 13.0 ≤ 20.9` and c2 `34.1 ≤ 20.9 + 21.1 + 0.11 = 42.11`;
c1 `69.0 − 40.0 = 29.0 ≤ 36.3` and c2 `69.0 ≤ 36.3 + 40.0 + 0.11 = 76.41` — and a floor build would
red `f04-warnings:101` (`Set([13_000])` → `Set([13_000, 4_100])`), which DR-58 §4 does **not**
authorize re-baselining. QA correctly did not touch that pin and did not weaken it.

**Ruling: the clause is read as "the shrink's endpoint", not as an unconditional mandate.** AC-F04-14's
floor clause ("all other run sessions of that week sit at the 0.1 km floor") is read together with the
same sentence's own stop rule ("stopping as soon as the week fits") and with REQ-F04-5's "(c) may be
used only when the floor is reached and the week still cannot fit", i.e.:

1. the shrink runs long-run → quality in 0.1 km steps **while the week does not fit**;
2. it **stops at the first point where the week fits** — where "fits" is the normative test, (c1)
   `plannedKm − fixedTestKm ≤ cap × prev + 0.11`, with (c2) bounding the total;
3. the floor is the **reachable** minimum, which for a pure `fill`/`progress` session is 0.1 km and for
   a session with template-declared fixed segments is that session's own minimum (4.1 km in the cited
   shape) — a session can never be shrunk below the template's own declared segments;
4. **template-authored volume that already satisfies (c1)/(c2) is not shrunk further**; the planner
   adds nothing of its own, which is exactly what the clause exists to guarantee.

**Why this reading is the only coherent one (four independent reasons, all evidenced):**

- **The clause contradicts itself if read unconditionally.** The same sentence mandates "stopping as
  soon as the week fits"; in the retained class the week *does* fit at the template targets (c1 holds
  with 9 km to spare), so the shrink has already stopped correctly. Delivering 4.1 km would be
  shrinking **past** the fit point.
- **A criterion no implementation could satisfy is a drafting defect, not a code defect.** The default
  owner plan's week 17 is structurally the *same* fixture (a 21.097 km fixed test in a week whose long
  run absorbs the cap, long 15.2 km = the cap exactly). AC-F04-13, gate §2.8 and the QA pins all
  require that week to stay at **15.2**; an unconditional floor clause would require 4.1. AC-F04-13 and
  AC-F04-14 cannot both be literal, and the pinned, acceptance-bearing one governs.
- **"The 0.1 km floor" is arithmetically unreachable for the class itself** — the very case the
  card's own **Stop-and-report** clause anticipates ("if a template shape makes … the 0.1 km floors
  arithmetically unreachable, stop and report the fixture"). The developer reported it instead of
  clamping; that is the contracted behaviour.
- **Nothing is left unbounded.** In both fixtures the excess over the cap is the template's own
  progression (`progression.long.startKm`/`stepKm` delivered under REQ-F04-4), not planner-added
  volume, and (c1) bounds planner-chosen volume at `cap × prev` in every case. A planner-caused
  overshoot is still a violation (QA's `56.3` control fires c1 **and** c2; the dev's `40.0` control
  fires both).

**Why not "fix now".** The one-condition "unconditional floor build" the developer measured
(`f04-warnings:101` red, 1 of 835) buys **no** guardrail: it does not tighten (c1)/(c2), it overrides a
template author's declared 13 km long run for no rule reason, it spends rework loop 2 of 3 on a
drafting ambiguity, and it needs a QA re-baseline DR-58 does not authorize (and would set a precedent
for re-baselining a pin the gate declared immutable). Cost/benefit is decisively against. **The clause
is therefore clarified in the card, the class is recorded in `B-04-11`, and no code or test changes.**

**Nothing weakened — checked clause by clause:** the cap, exception (c)'s (c1)/(c2), the
`maxWeeklyIncreasePct` factor, the `0.11` km tolerance, the 0.1 km floors, the two original exceptions
(recovery return, share flag), the shrink order, the four warning codes and their fixed messages, the
26 km arm's `26.1` / floor-list / `fixedTestKm 26.0` assertions, its shrink assertion (`≤ 26.2`) and
both bite controls are all **byte-unchanged**. AC-F04-14 keeps its two binding bounds; its floor clause
gains the reading above (card §"Gate round 2", DR-59).

### R2.3 Backlog delta

- **`B-04-11` (new, non-blocking)** — the retained class of `shrinkWeekToCap` (above), accepted as
  clarified. Owner: the **owner at the Phase 04 review** or a later planner/hardening card, **if** a
  template-declared long run beside a large fixed test should be minimized anyway (then: one condition
  in `shrinkWeekToCap` + a PM-authorized re-baseline of `f04-warnings:101` + the default week-17 pin
  re-checked).
- **`B-04-10` — commit AUTHORIZED** (§R2.4). **`B-04-09`** unchanged (spike signalling → Phase 8 R01).
- `B-04-01`, `B-04-02` (clone half), `B-04-03`, `B-04-04` (clone half), `B-04-07` unchanged — the F04
  clone in §R2.4 closes **all of them plus `B-04-10`** in one run. `B-04-05`, `B-04-06`, `B-04-08`
  unchanged, non-blocking.

### R2.4 Commit authorization (`B-04-10`) + fresh-clone re-check

Orchestrator commits **`phase-04: generate plan [F04]`** with **explicit paths only, never
`git add -A`** so `apps/web/.vite/`, `.openidea/` and the pre-existing `.commandcode/taste/taste.md`
modification stay out: `packages/planner/src/generate-plan.ts`, `packages/planner/src/generate-plan.test.ts`,
`packages/planner/src/index.ts`, `packages/planner/src/index.test.ts`,
`tests/f01/workspace-contract.test.mjs`, the nine edited `tests/phase-04/**` pin files named in the QA
diff table (`f01-package-and-purity`, `f01-barrel`, `f01-guard-bite`, `f02-barrel`, `f02-scope-boundary`,
`f03-barrel`, `f03-purity`, `f03-scope-boundary`), `tests/phase-04/f04-generate-plan/**` (incl. the
re-baselined `helpers.ts` + `f04-volume-rule.test.ts`), the F04 reports (card, dev report, test report,
gate) and the PM doc updates. **Out:** `packages/planner/package.json`, `packages/planner/tsconfig.json`,
`pnpm-lock.yaml`, `packages/shared/**`, `packages/fitness/**`, `templates/**` (unchanged by F04).

Then QA's fresh `git clone` re-check at that HEAD — expected, as measured: clone
`git status --porcelain` empty before and after; `pnpm install --frozen-lockfile` 0; `pnpm lint` 0;
`pnpm typecheck` **8** `Done`; `pnpm test` **61 files / 1844 tests** ×4 `NODE_ENV` (`packages/planner`
**6 / 359**); `pnpm format:check` 0; `pnpm build` = pinned baseline; `pnpm test:e2e` 0 (Phase 9
notice); `tests/f01` **78/78** (exact flat **12**-file planner `src` set, runtime surface **7** names),
`tests/f02` 38/38, `tests/f03…f07` **398/398** sequential (`--test-concurrency=1`) → Phase 01
**514/514**, `tests/f04` **121/121**, `tests/f05` **89/89**; `tests/phase-02` **265/265** zero
`not ok` + isolated **47 / 2371**; isolated Phase 03 **44 / 742** + `node --test` **71 suites / 207
tests** zero `not ok`; isolated phase-04 runner **34 files / 837 tests** ×3.

---

## Round 1 record — SEND BACK at rework loop 1 (DR-58) — historical, superseded by §R2

- Rework loop: **1/3** opened by the round-1 gate (F03's loop 1 is spent and closed, DR-57); the loop
  is **closed** by §R2.
- Round-1 verdict: QA **FAIL**, **0 blocker / 2 major / 0 minor**, AC-F04-3 / AC-F04-4 FAIL,
  phase-04 runner **34 files / 835 tests — 832 pass / 3 fail**; both defects in delivered code,
  reworked (R-01, R-02), no minor backlogged in place of a fix.
- Round-1 state: current feature **F04**, rework loop **1**, not blocked; record **DR-58**.

## 1. Why SEND BACK (not ACCEPT, not backlog)

Both defects are **requirement violations in delivered code** with **kept-red acceptance tests**, so
neither ACCEPT route is available:

- **ACCEPT with backlog** would leave two QA tests red at the gate. A QA suite cannot be red at a phase
  gate, and the only way to make it pass unedited is to fix the behaviour.
- **ACCEPT by waiving the criteria** would delete AC-F04-3's +10 % guardrail and AC-F04-4's recovery
  relationship. That is a forbidden weakening (AGENTS.md "never weaken acceptance criteria, tolerances,
  guardrails"), and both are spec load-bearing: §4.2 item 3 "obeying `maxWeeklyIncreasePct`", line 144
  "the planner must allow this explicitly (a template flag), **not silently break the 10% rule**",
  §6 line 519 "weekly volume never above +10 % of the previous week unless the template allows it".

`D-04-F04-2` **does** need a card amendment — but a **narrowing one that adds two bounds**, not an
exemption (§3.2). PM therefore rules: **card amended (PM-owned) + code reworked (developer) + QA
re-baseline of the one criterion that changed + QA re-verify**. Nothing else in F04 reopens; AC-F04-1,
2, 5, 6, 7, 8, 9, 10, 11, 12 stay PASS and must not regress.

## 2. `D-04-F04-1` — ruling: fix now (**R-01**), AC-F04-4 / REQ-F04-3

**The defect (QA, reproduced 3/3 identical).** A recovery week's volume does not track the previous
non-recovery week × `recoveryWeekFactor`:

- `f04-phase-recovery-taper › respects a different recoveryWeekEvery (2) and factor (0.5)`:
  `week 2 recovery km 9.5 vs 6.50`, `week 18 recovery km 10.6 vs 7.60`.
- `f04-volume-rule › 500 deterministic cases`: **277** violations (**all** recovery; the +10 %, taper,
  pace, schema and throw arms are 0), **267** of them at a phase boundary, 10 from rounding drift of
  0.11-0.15 km.

**Root cause (confirmed by PM in the delivered code's own description, not re-implemented).** The
recovery week re-derives its **own phase's** slot targets from the previous week's targets
(`generate-plan.ts:369-379, 1186-1238`) and scales each segment independently (`scaleTenths`,
`:1181`), so (a) at a phase boundary the shapes are not linear in the target (`q-peak` = `2 + progress-2
+ 2`), (b) when the previous week's quality day carried a test/5K TT the deleted quality target is
re-introduced and scaled in, and (c) independent per-segment rounding accumulates past 0.1 km.

**Ruling.** Fix now. Allowed files, and nothing else:
`packages/planner/src/generate-plan.ts`, `packages/planner/src/generate-plan.test.ts`, and the dev
report's `## Rework 1` section. **Not** `index.ts` / `index.test.ts` (no new export, no signature
change: `src` stays exactly **12** files, runtime surface stays exactly **7** names), **not**
`config.ts`, **not** `parse-template.ts`, **nothing** in `tests/**`.

### R-01 — exact expected behaviour

For every generated plan and every week `w` with `isRecovery === true`, let **P** be the nearest earlier
week with `isRecovery === false`:

1. **Base.** `base(P)` = the sum of P's run-session `plannedDistanceM` over sessions with
   `templateSessionId !== null` (template-derived run sessions only), in km, rounded half-up to 0.1 km.
   Fixed test / time-trial sessions (`templateSessionId === null`, `slot !== 'strength'`) are
   **excluded** from the base: REQ-F04-9 fixes their distance to `distance_m`, so they can be neither
   scaled nor inherited.
2. **The criterion.** The recovery week's template-derived run distance (`scalable(w)`, same definition
   as (1)) must satisfy `|scalable(w) − base(P) × recoveryWeekFactor| ≤ 0.11 km` — the AC's 0.1 km
   rounding plus one rounding step, **the factor and the tolerance unchanged**. Because a recovery week
   never introduces a test/TT (and a `tests[]` entry that resolves into a recovery week keeps its fixed
   `distance_m`, unscaled and excluded from both sides), this is the week's `plannedKm` in every
   fixture QA uses.
3. **No orphan slots.** A slot the previous week did **not** deliver as a template session (its quality
   day was a `tests[]` entry or the stale week-1 5K TT) is **not** re-introduced on top of the scale:
   the recovery week still carries one quality and one long session (AC-F04-2) and its **total** is
   reconciled down to `base(P) × factor`.
4. **Composition and floors.** Sessions keep the phase selection and cycling of REQ-F04-8, every run
   session stays ≥ **0.1 km** (REQ-F04-3 / REQ-F04-4), and `plannedKm` stays
   `roundHalfUp(sum(plannedDistanceM)/1000)` to 0.1 km (REQ-F04-5).
5. **Rounding reconciliation.** Independent per-segment rounding may **not** accumulate: after the
   sessions are resolved, apply the residual (in 100 m steps) to the last variable segment
   (`progress` / `fill` / `progress-<N>`) of the week's last template session so the week lands on the
   0.1 km grid. Measured drift must be ≤ 0.11 km in **every** case, including phase boundaries.
6. **A recovery week is never bigger than the week it recovers**: `plannedKm(w) ≤ plannedKm(P)`.
7. **Determinism and surface.** Byte-identical output for identical inputs (AC-F04-1 / AC-F04-11
   unchanged), no clock, no randomness, no new import, no new export/file/signature/`PLANNER_LIMITS`
   key.
8. **The currently-green pins must not move** (they are QA's existing acceptance evidence, measured
   green at this gate): default plan week 1 = **18.0**, week 4 = **14.7**, week-17 long run = **15.2**,
   `longKm(recovery) = roundToTenth(longKm(P) × factor)` for every recovery week, `qualityKm(recovery) =
   4.2` where P carries no test, every other week of the default plan and of the QA fixtures unchanged,
   and the dev-side stricter rule that compares a post-recovery week against the previous **non-recovery**
   week stays in force (it is stricter than QA's checker and is what pins week 17's 15.2).
9. **If a template shape makes (2) or (4) arithmetically unreachable** (floors above the target), the
   developer **stops and reports** with the fixture — do not silently deviate and do not clamp the
   factor.

## 3. `D-04-F04-2` — ruling: fix now (**R-02**), AC-F04-3 / REQ-F04-5, with a narrowing card amendment

**The defect (QA).** `f04-volume-rule › a large fixed test distance does not excuse a +10 % jump`:
the QA fixture + `OWNER_MEASURED` + `tests = [{ week: 6, kind: 'race', distance_m: 26_000, … }]` yields
week 5 = **23.0** → week 6 = **44.0** km (**+91 %**; allowed 25.41). The week's long-run share is
26/44 = **0.59 < 0.6**, so neither existing exception applies. `shrinkWeekToCap`
(`generate-plan.ts:1284-1290`) detects that the floor still exceeds the cap and then **keeps the
template targets** (18 km long run beside a 26 km test) instead of minimizing — the planner adds 18 km
of its own volume on top of a fixed race distance and reports nothing.

**Verified PM-side, and it is the key fact of this ruling:** for this fixture **no compliant plan
exists**. `26.0 + 0.1 (long floor) = 26.1` needs a preceding week ≥ 23.63 km; week 5 is bounded by the
template's own ramp (`long = 13 + 4×1 = 17`, `quality = 6`), i.e. 23.0, and raising it is forbidden by
REQ-F04-4 ("starts at `progression.long.startKm` … grows by `stepKm` per progression week"). So a pure
"make the plan fit" rework is impossible, and a pure "warn" rework cannot satisfy a criterion that
measures `plannedKm`. The **only** honest resolution is the one the spec itself points at (line 144 /
519: "*unless the template allows it*"): a fixed distance the **template** declares is not planner-chosen
volume — but it must be bounded, minimized, and never conflated with a planner-caused rise.

### 3.1 Ruling: **not** a test exemption, **not** fail-closed, **not** a new warning code

- **Not an exemption** ("tests are exempt"): unbounded, it would let a planner bug hide behind a test.
- **Not fail-closed** (`RangeError`): a `Template` that is valid under F03 and the shared schema would
  become unusable, and it contradicts AC-F04-8's own accepted evidence (a `fraction:0.55`-style test
  and a goal-distance test must yield a plan).
- **Not a fifth warning code in F04**: `PlanWarningCode` is contracted by the card, and a new code would
  have to enter `PLANNER_LIMITS.warningCodes` (`config.ts`, outside F04's allowed files) and every
  exact config/limit pin. The user-facing signal for a spike week already belongs to **Phase 8 rule R01
  `volume_jump`** (§6 line 502) → backlog **`B-04-09`**, non-blocking.

### R-02 — exact expected behaviour

1. **The cap still applies to everything the planner chooses**:
   `plannedKm(w) − fixedTestKm(w) ≤ maxWeeklyIncreasePct × plannedKm(prev non-recovery week) + 0.11`,
   where `fixedTestKm(w)` is the sum of the template-declared `tests[]` `distance_m` placed in week `w`
   (plus the stale week-1 5K TT, 5 000 m). A planner-caused overshoot (an unshrunk long run, a template
   session, a recovery week) is **still a violation**.
2. **Hard bound (new)**: `plannedKm(w) ≤ cap × plannedKm(prev) + fixedTestKm(w) + 0.11`. The week may
   exceed the cap **by at most the fixed distance itself**, never by more.
3. **Shrink before carving out (new, this is the code fix)**: `shrinkWeekToCap` must shrink the
   shrinkable run sessions toward the **0.1 km floor** — long run first, then quality, in 0.1 km steps —
   and **stop as soon as the week fits** the cap; the current "the floor still exceeds the cap, so keep
   the template targets" fall-back is **removed**. Only when the floor is reached and the week still
   cannot fit (which can then only be caused by the fixed test distance) is the carve-out (1)-(2) used.
   Expected for the QA fixture: week 6 = **26.0 + 0.1 = 26.1 km** (not 44.0), remainder **0.1 km** ≤
   25.41, hard bound 26.1 ≤ 25.41 + 26.0.
4. **Unchanged**: the two existing exceptions (the recovery return — a recovery week is not part of a
   consecutive non-recovery pair — and a rise justified by `allowLongRunShareAbove`), the shrink order,
   the 0.1 km floor, `maxLongRunKm`/`peakKm`, `planSchema` validity, AC-F04-2/5/7/9/11, the four
   warning codes and their fixed messages, determinism, and the surface (`src` 12, runtime surface 7).
5. **Non-regression**: the default owner plan and the 500-case grid stay at **0** violations; the
   `tests`-free grid keeps its +10 %/taper/pace/schema/throw arms at 0; the default plan's week 17
   (half test, preceded by a recovery week) keeps its 15.2 km long run; no `pnpm test` count changes
   beyond the developer's own added colocated cases.

### 3.2 Card amendment (PM-owned, DR-58 — additive, nothing lowered)

- **REQ-F04-5** gains the exception **(c)** and the two bounds of R-02 (1)-(2) plus the shrink-first
  rule of (3).
- **AC-F04-3** keeps its text and gains exception **(c)** = "a rise attributable to a **template-declared
  fixed test/time-trial distance** (`tests[].distance_m`, and the stale week-1 5K TT), bounded as in
  REQ-F04-5(c)".
- **New AC-F04-13** (recovery base + reconciliation) and **AC-F04-14** (fixed-test carve-out bound +
  shrink-to-floor) — additive criteria, no existing criterion reworded except by the two exception
  clauses above.

**Why this is not a weakening**: the guardrail now separates template-authored fixed distance from
planner-chosen volume, and the amended form asserts **more** than before (the remainder bound (1), the
hard bound (2), and the shrink-to-floor (3)) while the factor, the tolerance, the two original
exceptions and the 0.1 km floor are untouched; the spec's own escape hatch ("unless the template
allows it") is what exception (c) implements, and it is **observable** (the fixed distance is a
documented `Plan` field: `templateSessionId === null`). Spike signalling is deferred to Phase 8 R01
(`B-04-09`) because that is where §6 puts it.

## 4. QA re-baseline authorization (one file pair, PM-authorized, DR-58)

Because AC-F04-3's criterion itself changed, QA may re-baseline **only**
`tests/phase-04/f04-generate-plan/f04-volume-rule.test.ts` and the two checkers in
`tests/phase-04/f04-generate-plan/helpers.ts` (`volumeRuleViolations` + a new `fixedTestKm`), subject to
all of:

1. **Amended form exactly** — the remainder bound (R-02 (1)) and the hard bound (R-02 (2)); no third
   bound invented, no bound widened, the existing `VOLUME_ROUNDING_SLACK = 0.11` and the two original
   exceptions byte-unchanged.
2. **The 26 km arm asserts the shrink** — after the fix, week 6 `plannedKm` ≤ **26.2** (i.e. the
   template targets were **not** kept) **and** the amended checker reports `[]`.
3. **Bite controls preserved and extended** — the existing ×1.8 mutation arm stays and still bites on
   the default plan (which carries no test); add one control proving the amended checker still reports a
   **planner-caused** rise beside a test (remainder over the cap), and one proving the hard bound bites.
4. **Nothing else touched** — no other QA file, no `skip`/`todo`/`only`, no early return, no tolerance
   or timeout change, no assertion deleted; every other F04 test file byte-identical; no
   `tests/f01/**`, `tests/phase-04/f01…f03/**` edit (expected: no pin churn, `src` 12 / surface 7 stay).
5. **Report the diff** — before → after per assertion in the QA test report, with the PM gate reviewing
   it, and a **before/after measurement**: on the pre-rework code (or a scratchpad copy of it) the
   amended criterion must be **red** (week 6 = 44.0 fails the shrink assertion), on the reworked code
   **green**.

`D-04-F04-1` needs **no** test edit: its two red tests must flip PASS **unedited**.

## 5. QA re-verify closure (both defects, before the F04 gate)

**R-01 (`D-04-F04-1`) closes when, measured:**

1. `f04-phase-recovery-taper › respects a different recoveryWeekEvery (2) and factor (0.5)` and
   `f04-volume-rule › 500 deterministic cases` are **PASS unedited** (mtime proof: test file predates
   the fix; plus a scratchpad copy of the pre-fix `generate-plan.ts` re-reds both).
2. `recoveryViolations ≡ []` over the default owner plan, the every=2/factor=0.5 arm, the every=1 arm
   and the 500-case grid; the grid's other arms stay 0 violations, 0 schema reds, 0 throws.
3. The §2.8 pins are unchanged (week 1 = 18.0, week 4 = 14.7, week-17 long 15.2, the recovery
   long/quality pins, every other week of the default plan and the QA fixtures).
4. `src` still exactly **12** files, runtime surface exactly **7** names, `tests/**` unedited by the
   developer, no `config.ts`/`index.ts` change.

**R-02 (`D-04-F04-2`) closes when, measured:**

5. The re-baselined 26 km arm is **PASS**: amended checker `[]`, `plannedKm(week 6) ≤ 26.2`, the two new
   bite controls bite, and the amended criterion is red on the pre-fix code (the 44.0 km week 6).
6. The default plan and the 500-case grid report **0** violations under the **amended** checker (so the
   amendment did not buy the fix any slack elsewhere), and the four warning codes / AC-F04-9 warning
   sets are unchanged.
7. The whole F04 suite (11 files, 215 tests + QA's additions) is green, and the phase-04 runner reports
   **0 red** (reported as measured in both forms per the `B-04-08` policy).

**Both — standing gates (unchanged, reported as measured):** `pnpm install --frozen-lockfile` 0;
`pnpm lint` 0; `pnpm typecheck` **8** `Done`; `pnpm test` ×4 `NODE_ENV` (dev baseline 61 files / 1834
tests, planner 6 / 349 — expected to grow only by the developer's added colocated cases); `pnpm
format:check` 0; `pnpm build` = pinned baseline (0.57 kB / 7.22 kB / 348.14 kB │ gzip 108.18 kB /
precache 7 entries / 347.71 KiB); `tests/f01` **78/78**, `tests/f04` **121/121**, `tests/f05` **89/89**
zero `not ok`, `tests/f02` 38/38, `tests/f03…f07` sequential **398/398**; `tests/phase-02`
**265/265** zero `not ok` + isolated **47 / 2371**; isolated Phase 03 **44 / 742** + `node --test`
**71 suites / 207 tests** zero `not ok`; phase-04 runner isolated ×3.

**AC set after the amendment (what QA must report):** AC-F04-1, 2, 5, 6, 7, 8, 9, 10, 11, 12 re-PASS
unchanged; **AC-F04-3** PASS under exception (c); **AC-F04-4** PASS with the R-01 base;
**AC-F04-13**, **AC-F04-14** (new) PASS. Verdict expected `PASS` or `PASS WITH NOTES` with **0
blocker / 0 major**; any surviving major → rework loop 2 (max 3, then owner escalation).

## 6. Backlog / forward

- **`B-04-09` (new, non-blocking)** — no user-facing warning for a template-declared fixed-distance week
  that exceeds `maxWeeklyIncreasePct`; the planner bounds and minimizes it (R-02) but stays silent by
  design. Owner: **Phase 8 rule R01 `volume_jump`** (§6 line 502, "warn + `reduce_volume`"), or the owner
  at the Phase 04 review if the spike weeks should be surfaced at generation time.
- **`B-04-10` (new)** — F04 is uncommitted and **no commit is authorized while the gate is SEND BACK**;
  the commit decision is taken at the ACCEPT gate with explicit paths only, never `git add -A`.
- Unchanged and due before the Phase 04 gate: **`B-04-01`**, **`B-04-02`** (clone half), **`B-04-03`**,
  **`B-04-04`** (clone half), **`B-04-07`** — one clone closes all five. **`B-04-08`** stays open,
  non-blocking (QA-owned infra, timeout policy in force). **`B-04-05`**, **`B-04-06`** unchanged.
  `B-02-08` Phase 4 half stays CLOSED; `B-02-10` / `B-03-11` were discharged in F04 (no
  `Plan.version` ceiling; non-degenerate `volumeReadiness` seeding, brand-new runner included).
- **Not a defect, recorded as accepted-stricter:** the developer's own comparison of a post-recovery
  week against the previous **non-recovery** week (QA's checker skips that pair) — this is stricter
  than QA's criterion and is what shrinks the week-17 long run to 15.2; R-01/R-02 must keep it.

## 7. State / memory

`state.md` (F04 in rework, loop **1/3**, not blocked, DR-58), `status.md`, `backlog.md`,
`decisions.md` (**DR-58**), `memory-bank/activeContext.md`, `memory-bank/progress.md` updated. PM wrote
no production code, no test, no config, no commit; no `OWNER_APPROVED.md`; nothing merged; no tag.
