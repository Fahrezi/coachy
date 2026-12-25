# Progress

## Milestones

- [ ] M1 Monitor MVP (phases 1-11) — owner gate each phase — **phases 1–11 complete; Phase 11 `awaiting_owner` (`OA-15`); definition of done MET, `m1-ready` tag only after owner approval**
- [ ] M2 Accounts and cloud (phases 12-17) — owner gate each phase
- [ ] M3 AI coach (phases 18-23) — owner gate each phase

## Phase Checklist

### M1
- [ ] **11 Demo-data generator + M1 hardening (final M1 phase) — COMPLETE, `awaiting_owner`** (owner
  gate **REQUIRED**, **`OA-15`**; **`DR-139`**), **4/4 features ACCEPT at rework loop 0**
  (F01 DR-135, F02 DR-136, F03 DR-137, F04 DR-138; 0 open defects, rework budget unspent);
  **QA full Phase 01–11 regression PASS, 0 production-behaviour defects** (`D-11-R-01` developer
  fix — generator narrows on `'error' in result`, phase-04 runner **1102/1102**; `D-11-R-02`
  QA-only exact/stricter phase-05 Settings pins, phase-05 node **148/148**; both in the phase-end
  commit at HEAD `04bb5b0`); branch `phase-11-m1-hardening` (features `58e38e6` F01, `703836c` F02,
  `4b06d6a` F03, `bfe3e31` F04); fresh clone outside the repo at `bfe3e31`; root **177 files /
  3080 tests ×4 `NODE_ENV`**, typecheck **8 `Done`**, build 394 modules / precache 8 /
  **1325.06 KiB**, node guards **1499/1499 zero `not ok`**, isolated runners 2376 / 742 / 1102 /
  553 / 142 / 184 / 164 / 190 / 91 / **161**; perf proxy Trends **228.6** isolated / 269.0–294.8
  parallel, Home 120.2, Plan 145.6, Advice 94.6 (all ≤ 1000; `OA-14`); acceptance
  `AC-F01-1…11`, `AC-F02-1…11`, `AC-F03-1…8`, `AC-F04-1…8` all PASS; M1 definition of done and the
  AI-readiness checklist verified. Reports: **`docs/reports/m1-report.md`**, `phase-11/phase-report.md`,
  `phase-11/phase-gate.md`, state `phase-11/state.md` (`awaiting_owner`), decisions **DR-129 … DR-139**.
  Closed: `B-11-01/02/03/04/05/06/08/09`, `B-09-02`. Open non-blocking: `B-11-07`, `B-09-05`
  (Playwright — owner), `B-09-09`, `B-09-13`, `B-08-14`, `B-07-03` Settings UI half, `B-03-05`,
  `B-03-06`, `B-02-22`, `B-01-10` and every earlier carried item. **No `OWNER_APPROVED.md`, no
  merge, no tag (`m1-ready` only after owner approval), no deploy.** Time not certifiable — wall span
  32 h 43 min 37 s incl. unattended gaps, QA phase-end tail unlogged.
- [ ] 9 Onboarding + dashboard UI + 7E review displays (no AI) — **COMPLETE, `awaiting_owner`**
  (owner gate **REQUIRED**, **`OA-12`**; **`DR-119`**), **4/4 features ACCEPT at rework loop 0**
  (DR-114, DR-115, DR-116, DR-117); **QA full Phase 01–09 regression PASS, 0 product defects**
  (`D-09-R-01` CLOSED by the DR-118 QA-only one-file re-pin — phase-06 runner **27 files / 142
  tests**; re-pin + report committed at `e67f8ce`); branch `phase-09-ui` at **`e67f8ce`** (features
  `b45c93f` F01, `dc6cd4e` F02, `c4aa16e` F03, `99fb5af` F04; range `d3e02e3..e67f8ce` = **207
  files, +37 688 / −796**); root **168 files / 2964 tests** ×4 `NODE_ENV` (known `SettingsPage`
  flake note — isolated 3 × 26/26, rerun green), typecheck **8** `Done`, build precache 8 /
  **1283.41 KiB**, **1403 / 1403 `node --test` assertions zero `not ok`**, runners 2372 / 742 /
  1100 / 553 / 142 / 184 / 164 / **190**, perf **165.0 ms** / 1316 nodes (jsdom only), one fresh
  clone outside the repo at `99fb5af`; reports `phase-report.md` + `phase-gate.md`, state
  `awaiting_owner`, decisions **DR-107 … DR-119**; open non-blocking `B-09-01/02/03/04/05/09/11/13`;
  **no `OWNER_APPROVED.md`, no merge, no tag**. Time: wall span 19 h 28 min 30 s incl. a 15 h 51 min
  59 s overnight gap; active time not certifiable (Step 7 cap 10 h not certifiable). *(Historical
  detail below.)* Phase 08 owner-approved 2026-12-23 → `OWNER_APPROVED.md`, `OA-11` discharged, no
  milestone tag. **PM plan written (2026-12-23)**: `docs/reports/phase-09/plan.md`,
  `state.md`, four cards (`features/F01-app-foundation.md`, `F02-onboarding-and-fitness.md`,
  `F03-dashboard-home-advice.md`, `F04-plan-activity-trends-7e.md`), decisions **DR-107 … DR-113**,
  owner action **`OA-12`** opened. **Four cards, sequential F01 → F02 → F03 → F04, `apps/web` only**:
  F01 app foundation (3 internal workspace links `@coach/fitness`/`@coach/planner`/`@coach/coach-engine`,
  `AppServices` seam + `useResource`, route tree + 7-item nav, UI primitives + translation,
  `FLAGS.ai_coach = false`, real Settings screen, `HomePage` render-body fix `B-07-07`); F02 onboarding
  wizard 1-6 + Fitness screen + labelled Appendix A demo profile; F03 Home + Advice tab + engine
  integration (`evaluate` → advice/adjustments, Accept/Reject/Undo + diff); F04 Plan, Activity detail,
  Strength log, Trends + 7E displays + Sunday weekly review card. **Decisions of note:** no new external
  dependency (no TanStack Query — replaced by `useResource`; no chart library — SVG inside `ChartFrame`;
  DR-108 / `B-09-01`); **no Playwright** — jsdom integration smoke tests, root `test:e2e` placeholder and
  `tests/f07/**` untouched (DR-109; `B-06-11`/`B-07-02` → `B-09-05`); no new storage collection or Dexie
  migration — the `profile` collection holds the `Goal` too, templates are not stored (DR-110); QA pins
  pre-authorized exact/stricter (route/nav/placeholder pins `tests/f03`, `tests/f04`, `tests/phase-05/f02`,
  `tests/phase-06/f03,f04`, `tests/phase-07/f01…f04`; dependency allowlists `tests/f01/lib.mjs`,
  `tests/f01/workspace-contract`, `tests/f04/dependency-contract`; DR-111); 2-year render measured in
  jsdom, budget ≤ 1000 ms, reported honestly (DR-113 / `B-09-02`); new non-blocking backlog `B-09-01` …
  `B-09-05` (DR-112). **No AI/Coach tab, no AI call, no gateway URL.** No code, test, config or git write
  by PM. **F01 gate ACCEPT (rework loop 0, DR-114)** — `docs/reports/phase-09/features/F01-app-foundation-gate.md`:
  QA **PASS**, **0 defects**, **0 adaptations**, **AC-F01-1 … AC-F01-12 all PASS**; F01 Vitest **50/50**
  (5 files, cap 50) + F01 `node --test` pins **19/19 ×2** (2 files, cap 15); root install/lint/format/build
  0, `typecheck` **8** `Done`, `pnpm test` **150 files / 2839 tests** under `NODE_ENV` unset and
  `production`; precache 8 entries / **994.20 KiB** (was 973.70 — record only). **`B-07-07` CLOSED**
  (`HomePage` resolves the review services in an effect; one `h1`, health probe, pending card intact).
  Notes ruled as-is (import dry-run = validated import summary counts; delete-all skips already-soft-deleted
  rows; timezone IANA probe discharges the Phase 9 half of `B-02-05`; `LoadDemoProfileStub` stays in DEV
  until F02; browser timezone fallback). **26 `tests/**` pin files are re-pinned in the working tree
  (uncommitted, `+706 / −156`)** — QA's "no adaptations" = already current and measured green; the dev
  report's "no `tests/**` file is modified" is wrong (`B-09-07` closed); **twelve of the 26 sit outside
  DR-111 C's named list (PM omission recorded; class-of-pin reading, exact/stricter, audited at the
  DR-111 B phase-end pass)**. **F01 commit AUTHORIZED → `B-09-06`** (explicit paths only incl. the 26
  pin files, never `git add -A`; keep
  `.commandcode/taste/taste.md`, `.openidea/`, `phase-09/time-log.md` out). DR-113 measured at F04.
  **Next: F02 — onboarding wizard 1-6 + Fitness screen + labelled demo profile.** No code, test, config or
  git write by PM; nothing merged, no tag, no `OWNER_APPROVED.md`. (Superseded line: "no feature gated
  yet" — F01 is gated, F02 of four now current.)
  **F02 gate ACCEPT (rework loop 0, DR-115)** — `docs/reports/phase-09/features/F02-onboarding-and-fitness-gate.md`:
  QA **PASS**, **0 production defects**, AC-F02-1…13 all PASS; F02 Vitest **49/49** (cap 50) ×2, F02 pins
  **11/11 ×2**, F01 re-pin 50/50 ×2, affected guards **510/510**, root **150 files / 2839 tests** ×2
  `NODE_ENV`, lint/typecheck (8 `Done`)/format/build green, precache 8 / **1113.55 KiB** (record only).
  Shipped `/onboarding` wizard 1-6, `/fitness` edit + re-baseline preview, labelled Appendix A demo.
  **`B-09-09` opened** — `@coach/planner` has no `exports` map, so F02 uses a relative barrel bridge +
  a type-only `@coach/planner` import under `@ts-expect-error` (no test fails; PM card gap recorded;
  `@coach/coach-engine` declares `exports`, F03 needs no bridge). **`B-09-08`** = F02 commit
  authorization (F01 `B-09-06` first if not landed). **F03 gate ACCEPT (rework loop 0, DR-116)** —
  `docs/reports/phase-09/features/F03-dashboard-home-advice-gate.md`: QA **PASS**, **0 production
  defects**, 2 QA-owned test-code defects fixed (no assertion weakened), AC-F03-1…11 all PASS; F03
  Vitest **47/47** (cap 50) ×2, F03 pins **17/17 ×2**, Phase 09 QA **146/146**, affected guards
  **762/762** + remaining **587/587**, root **158 files / 2916 tests** ×2 `NODE_ENV`, lint/typecheck
  (8 `Done`)/format/build green, precache 8 / **1225.18 KiB** (record only). Shipped
  `apps/web/src/advice/**`, `apps/web/src/dashboard/**`, Home dashboard + Advice tab with engine
  integration (context builder, dedup, Accept/Reject/Undo + diff). Rule notes: malformed stored rows
  incl. a bad `plans` row IGNORED per DR-110 B (error line = `evaluate` throw/malformed result and
  adapter failures); unknown adjustment `type` seed = malformed-row fixture (ignored; unknown `ruleId`
  renders message without `why`). 10 QA-owned pin re-pins (6 outside DR-111 C's named list — PM
  enumeration gap recorded, class-of-pin reading). New: **`B-09-10`** (F03 commit, AUTHORIZED;
  `B-09-06`/`B-09-08` run first if not landed) and **`B-09-11`** (metric-only distances, owner
  F04/later units card, non-blocking). Next: **F04** Plan, Activity detail, Strength log, Trends + 7E
  displays, Sunday weekly review card (DR-113 measured at F04).
  **F04 gate ACCEPT (rework loop 0, DR-117)** — `docs/reports/phase-09/features/F04-plan-activity-trends-7e-gate.md`:
  QA **PASS**, **0 production defects**, 0 open, AC-F04-1…12 all PASS; first-run reds all QA-owned
  (fixed, no assertion weakened, no production code changed). F04 Vitest **44/44** (9 files, cap 50)
  ×2, F04 pins **18/18 ×2** (2 files, cap 15), full Phase 09 QA **190/190** (29 files), Phase 09
  node pins **65/65**, root guards **533/533**, Phase 02–08 guards **805/805**, root **168 files /
  2964 tests** ×2 `NODE_ENV` (web 80/906), lint/typecheck (8 `Done`)/format/build green (385
  modules), precache 8 / **1283.41 KiB** (record only). Rule notes: perf claim **test-environment
  only** (QA jsdom median **225.5 ms** / 1316 DOM nodes vs budget ≤ 1000; real device stays
  `B-09-02`); Trends SVG-series presentation recorded for **`OA-12`**; pre-existing `SettingsPage`
  flake → **`B-09-13`** (non-blocking, QA test-stability later card). **15 QA-owned pin re-pins**
  (7 outside DR-111 C's named list — PM enumeration gap recorded, class-of-pin reading, audited at
  the DR-111 B phase-end pass). **`B-09-12`** = F04 commit, AUTHORIZED (last feature commit;
  F01/F02/F03 landed `b45c93f`/`dc6cd4e`/`c4aa16e`); **`B-09-14`** = Phase 09 phase-end pass
  (DR-111 B): one cross-phase guard re-pin pass + one fresh clone outside the repo + one full Phase
  01–09 regression → PM phase report + gate, stop for owner review (`OA-12`). `B-09-11` unchanged.
  + adjustment pipeline + 7D review rules R15-R22 — **COMPLETE, `awaiting_owner`
  (2026-12-23), owner gate REQUIRED (`DR-106`, `OA-11`); branch `phase-08-engine` at HEAD `e1cc151`
  (`phase-08: guard allowlist consolidation and phase regression report [gate]`); 4/4 features ACCEPT**
  (F01 `51dc69d`, F02 `d6c8c29` at rework loop 1 · spent and closed, F03 `89f9de7`, F04 `2166311`;
  range `4fdb887..2166311` = 157 files, +30 414/−108; gate commit 3 files, +283/−17), not blocked, no
  escalation open. **QA full Phase 01–08 regression PASS WITH NOTES** (`docs/reports/phase-08/phase-regression-report.md`):
  **0 product defects**; one non-blocking note **`D-08-R-01`** (pre-existing phase-02 `f10-merge-property`
  10,000-case test exceeds Vitest's 5000 ms default on a loaded host — 4 of 6 isolated re-runs green
  47/2372, 980 ms alone; no test/config/assertion changed). One guard re-pin consolidation (`B-08-02`:
  2 `tests/f01` files, `+22/−17`, exact/stricter, allowed sets identical, `tests/f01` 79/79 before and
  after) committed at `e1cc151`; one fresh clone outside the repo at `2166311` clean; root
  install/lint/format/e2e 0, `typecheck` 8 `Done`, `pnpm test` **143 files / 2769 tests ×4 `NODE_ENV`**,
  `build` 0 (precache 8 / **973.70 KiB**), guards **1321 `node --test` assertions with zero `not ok`**
  (`tests/f01…f07` 516 = 79/38/76/122/89/56/56 + `tests/phase-02…08` 805 = 271/207/148/57/62/60),
  isolated runners 2372 (note) / 742 / 1100 / 553 / 142 / 184 / **164**; all 8 Phase 8 acceptance rows
  PASS (R01–R14; pipeline + guardrails; R15–R22 + readiness §6.1; `evaluate` + 22-entry registry +
  9-name barrel; 10,000-case property suite; no strength increase in `peak`/`taper`/red/pain; no AI/UI/
  network/new dependency; barrel purity + pins). **CLOSED:** `B-08-13`, `B-08-12`, `B-08-02`, `B-08-01` /
  `B-08-08` / `B-08-10` / `B-08-11`, `B-08-03` / `B-08-04` / `B-08-05` / `B-08-07`. **Open, non-blocking:**
  `B-08-06` (`ENGINE_CONFIG` threshold gap), `B-08-09` (`LOWER_BODY_EXERCISE_PATTERN`) — later F01/PM
  config pass — **`B-08-14`** (README stale note, later README refresh card). Reports
  `docs/reports/phase-08/phase-report.md` + `phase-gate.md`, state `awaiting_owner`, decisions
  **DR-95 … DR-106**. Time: wall span `2026-12-23 12:29:59` → `16:52:35` (+07:00) = **4 h 22 min 36 s**,
  same day, no overnight gap (11 h combined Phase 08 + Phase 10 cap not exceeded); active time not
  certifiable (logged rows 3 h 53 min 31 s; PM rows 27 min 36 s from ISO stamps; 3 rows still `~`; QA
  phase-end tail unlogged). **Next action: STOP — owner review of Phase 08**; only the owner writes
  `docs/reports/phase-08/OWNER_APPROVED.md` (`Authorized next phase: 09`). **No `OWNER_APPROVED.md`,
  nothing merged, no tag, no deploy or secret command; PM made no code, test, config or git write.**
- *(Superseded — Phase 08 in-progress record, F04 gate DR-105; kept as history.)* - [ ] 8 Rule engine R01-R14 + adjustment pipeline + 7D review rules R15-R22 — **in_progress** (`phase-08-engine`,
  **F01, F02, F03 and F04 of four ACCEPT (all features); next = the DR-98 phase-end pass**, not blocked):
  plan + state + four cards (`docs/reports/phase-08/{plan,state}.md`, `features/F01…F04-*.md`),
  **DR-95 … DR-105** recorded (**DR-105 F04 gate ACCEPT at rework loop 0** — QA **PASS**, 0 blocker / 0
  major / 0 minor, AC-F04-1…9 all PASS; `RULES` 22 entries `R01…R22`, `evaluate` exactly
  `{ advice, adjustments }` deterministic/pure/non-mutating/fail-closed, rule drafts unchanged per
  REQ-F04-3, final **9**-name barrel; **10,000-case** seeded property suite (guardrails, strength floor in
  `peak`/`taper`/red/pain, 12-step sequences with undo, determinism, non-mutation); F04 acceptance **3
  files / 17 tests ×2** + 1 guard file 10/10 ×2, phase-08 runner **35 files / 164 ×2**, F04 pins 10/10,
  F01 pins 11/11, F02 pins 22/22, F03 pins 17/17, workspace-contract 59/59 (barrel 7 → 9, flat `src`
  13 → 15, `src/rules` 48 → 50, `./rules` arm tightened), coach-engine colocated **32 files / 163**, root
  `pnpm test` **143 files / 2769** ×2 `NODE_ENV`, typecheck 8 `Done`, build 0 (precache 8 / 973.70 KiB);
  rulings: REQ-F04-3 draft pass-through accepted as documented, **`B-08-04` CLOSED**, `B-08-06`/`B-08-09`
  unchanged; **F04 commit AUTHORIZED `B-08-11`**, **new `B-08-12` = the DR-98 phase-end pass** — one
  cross-phase guard re-pin pass + one fresh clone + one full Phase 01–08 regression, then PM phase
  report/gate and stop for owner review); **DR-95 … DR-104** recorded
  (scope/cards, two workspace links in `packages/coach-engine`, contract defaults, test layout/caps/
  pre-authorized pins, DR-99 F01 amendments, DR-100 F01 gate rulings, DR-101 F02 gate SEND BACK, DR-102
  F02 gate ACCEPT, DR-103 F03 pre-gate pins (`tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs`,
  `tests/phase-08/f02-r01-r14/f02-source-pins.test.mjs` — barrel runtime 6 → 7, flat `src` 11 → 13,
  `src/rules` exact +18), **DR-104 F03 gate ACCEPT at rework loop 0** — F03 acceptance **12 files / 49
  tests ×2** (cap 50) + 1 guard file 17/17 ×2, phase-08 runner 32 files / 147 ×2, F01 pins 11/11, F02
  pins 22/22, workspace-contract 59/59, coach-engine colocated 30 files / 156, root `pnpm test` **141
  files / 2762** ×2 `NODE_ENV`, typecheck 8 `Done`, build 0 (precache 8 / 973.70 KiB); DR-103 pins
  applied exact/stricter; rulings: `LOWER_BODY_EXERCISE_PATTERN` no `ENGINE_CONFIG` key → **`B-08-09`**
  as-is, `REVIEW_SERIES_THRESHOLDS`/`STRENGTH_THRESHOLDS` as-is under `B-08-06` extended, dev gap 3
  closed, clean-clone/regression left to DR-98's one phase-end pass; **F03 commit AUTHORIZED `B-08-10`**).
  **F01 gate ACCEPT**
  (`features/F01-engine-foundation-adjustment-pipeline-gate.md`): QA **PASS**, **0 blocker / 0 major / 0
  minor**, AC-F01-1…11 all PASS; F01 Vitest **50/50 ×2** (5 files, cap 50/50) + **1** guard file
  (11/11 ×2); coach-engine colocated 5 files / 43 tests; root `pnpm install --frozen-lockfile` / `lint` /
  `format:check` 0, `typecheck` **8** `Done`, `pnpm test` **116 files / 2649 tests** ×2 `NODE_ENV`,
  `build` 0 (precache 8 / **973.70 KiB**, record only). Pins updated exact/additive
  (`tests/f01/workspace-contract` 59/59, `tests/f04/dependency-contract` 9/9, `tests/phase-02/f01-…`
  13/13, `tests/phase-02/f06-…` 132/132, `tests/phase-02/f11-…` 19/19, `tests/phase-04/f07-…` 15/15);
  `tests/f01/lib.mjs` byte-identical. **DR-99 A applied by the developer** (`agent.test.ts` 52/52);
  **DR-99 B applied by QA** — read as "the pick lists naming now-valid ids" (**4**, not 2; PM omission
  `B-08-03` closed). `repeat_week` pace/intensity exemption **accepted as-is**, bound to the F04 property
  suite (`B-08-04`). **F01 commit AUTHORIZED** → `B-08-01` (explicit paths only, never `git add -A`;
  fresh-clone re-check rides on DR-98's one phase-end pass). **F02 gate ACCEPT at round 2** (rework loop
  **1** spent and closed, `features/F02-rules-r01-r14-gate.md`, **DR-102**): QA **PASS**, **0 blocker / 0
  major / 0 minor**, **AC-F02-1…7 all PASS**; both round-1 majors **CLOSED** by rework 1 inside the
  allowed files (`rule-helpers.ts` + the 8 allowed dev colocated tests, all 14 rule modules untouched, no
  threshold/barrel/config move) — R-01 kind-first `classifySession` (strength → long → quality → easy,
  `slot` fallback only for unrecognised kinds; `q-base-strides` easy/strides is **easy**) +
  `classifyActivity` strength fall-through; R-02 `followUpsForStrengthSession` links by equal non-null
  `plannedSessionId`, else `null` + same date + template, `session.id` clause removed. **The 5 red QA
  tests flipped PASS unedited**: F02 acceptance **48/48** (15 files, cap 50) + 1 guard file 22/22;
  phase-08 runner **20 files / 98 tests ×2** (F01 50/50, F02 48/48); `workspace-contract` **59/59 ×2**;
  coach-engine colocated **20 files / 101 tests** (was 90); root install/lint/format 0, typecheck 8
  `Done`, `pnpm test` **131 files / 2707 tests** ×2 `NODE_ENV`, build 0 (precache 8 / 973.70 KiB). QA's
  applied pre-authorized pins accepted. **F02 commit AUTHORIZED → `B-08-08`** (`phase-08: rules R01-R14
  [F02]`, explicit paths only, never `git add -A`; fresh-clone re-check rides on DR-98's one phase-end
  pass). Backlog: `B-08-06` open (`ENGINE_CONFIG` threshold gap, **ACCEPT AS-IS**, PM ruling unchanged),
  `B-08-08` open (F02 commit); `B-08-05` (rework 1) and `B-08-07` closed. Scope: `packages/coach-engine`
  pure (`evaluate`, R01–R14 in own files, adjustment pipeline with diff/undo + guardrails, readiness
  §6.1, R15–R22, strength adjustment types, R10 next-day soreness) + shared `adjustmentTypeSchema`
  extension + narrow README refresh; no AI, no UI, no network, no new external dependency. **F03 (readiness
  §6.1 + R15–R22, `features/F03-readiness-and-r15-r22.md`) is in progress — developer delivered, QA round
  pending.** **Next: commit F02 (`B-08-08`), then QA's F03 round** — apply the DR-103 pins (exact/stricter,
  before → after per arm), run the F03 suite + `f01/f02-source-pins` + `tests/f01/workspace-contract` +
  the root gauntlet and report; **PM then gates F03** (carried: dev Known Gap 1 `LOWER_BODY_EXERCISE_PATTERN`
  config key, gap 3 QA-owned F03 formatting). F02's rework budget is spent and closed; F04 not opened.
- [x] 1 Scaffold + app shell — **approved by owner 2026-12-15**
  (`docs/reports/phase-01/OWNER_APPROVED.md`, authorized phase 02; branch `phase-01-scaffold`
  at `dcc4404`): all seven features ACCEPT (F01–F05 rework loop 0, F06
  rework loop 1, F07 rework loop 0); QA phase regression **PASS**, fresh `git clone` at
  `dcc4404`, QA suites **506/506** (71/38/76/120/89/56/56), root `install --frozen-lockfile`/
  `lint`/`typecheck` (8 `Done`)/`test` (21 files, 202 tests ×4 `NODE_ENV`)/`format:check`/
  `build` (PWA artifacts, precache 7 entries 347.71 KiB)/`test:e2e`/`wrangler deploy --dry-run`
  all exit 0, dev stub absent from `dist/**`. Phase report + phase gate written; the owner
  approved on 2026-12-15 (`OWNER_APPROVED.md`; `OA-01`/`OA-02`/`OA-03` manual checks were due
  before approval, `OA-04` hosting/D1 clarification stays open for Phase 12; **record corrected at
  the Phase 04 F01 gate, DR-52 B: the approval note records no run of those three manual checks →
  the rows are back to `pending — not yet reported by the owner`, optional and non-blocking, and
  Phase 01 stays closed and approved**). No milestone tag
  — `m1-ready` is only eligible after Phase 11 owner approval.
- [x] 2 Shared schemas + review schemas — **approved by the owner 2026-12-17**
  (`docs/reports/phase-02/OWNER_APPROVED.md`, "Approved. Continue to next phase. Recorded defaults
  accepted as documented.", authorized phase 03; **`OA-05` discharged with it**) (branch
  `phase-02-shared-schemas` at **`1984cef`**): plan + state
  + eleven feature cards written (F01–F11);
  **all eleven accepted** (F08 at rework loop 1; F01–F07, F09, F10 and **F11 at rework loop 0**),
  11/11 feature gates ACCEPT with **0 blocker / 0 major / 0 minor open**; QA's full phase
  regression **PASS** (`docs/reports/phase-02/phase-regression-report.md`, clean clone at
  `1984cef`, 0 defects: install 0, lint 0, `pnpm typecheck` **8** `Done`, `pnpm test` **49 files /
  1140 tests** ×4 `NODE_ENV`, format 0, `pnpm build` = pinned baseline, `test:e2e` 0, dry-run 0,
  `tests/f01`…`f07` **512/512**, Phase 02 `node --test` **264/264 with zero `not ok`** ×3,
  isolated Phase 02 Vitest **47 files / 2371 tests** ×3, `packages/shared/src` **51** files, barrel
  **103**); `phase-report.md` + `phase-gate.md` written (**DR-36**); **twelve backlog items
  CLOSED** (`B-02-02`, `B-02-03`, `B-02-04`, `B-02-07`, `B-02-09`, `B-02-11`, `B-02-13`, `B-02-15`,
  `B-02-16`, `B-02-19`, `B-02-20`, `B-02-21`); six non-blocking items carried to later cards
  (`B-02-05`, `B-02-08`, `B-02-10`, `B-02-12`, `B-02-18`, `B-02-22`); **owner review done** —
  approved 2026-12-17 (`docs/reports/phase-02/OWNER_APPROVED.md`), `OA-05` discharged;
  **no tag exists** (`m1-ready` only after Phase 11);
  DR-14…**DR-36** (**DR-36** = the Phase 02 gate: regression PASS at `1984cef`, the twelve backlog
  closures, regression notes N-R-01…N-R-08 ruled, owner gate REQUIRED)
  recorded (DR-20 and DR-22
  satisfied in F01, `B-01-01`/`B-02-01` closed; DR-23 = `recordBaseFields` not part of F01;
  DR-24 = F02 QA guard extensions confirmed + helper grammar bounds; DR-25 = F03 QA guard
  extensions confirmed + unknown-key assertion convention + `provider`/`model`/`timezone`
  tightening deferred; DR-26 = F04 QA guard extensions confirmed (29-file `src` pin,
  34-symbol barrel) + QA-only DR-14 adaptation of `tests/f04/dependency-contract.test.mjs`
  authorized + `weightKg` fractional ruling; **DR-27** = F05 QA guard extensions confirmed
  (33-file `src` pin, 40-symbol barrel) + **that adaptation landed and `B-02-06` is CLOSED**
  (`tests/f04` **121/121**) + the F05 note rulings; **DR-28** = F06 QA guard extensions
  confirmed (39-file `src` pin, 48-symbol barrel) + the eight F06 note rulings incl. the
  duplicated module-private enums accepted for Phase 2); **DR-29** = F07 QA guard adaptations
  confirmed (43-file `src` pin — the card's conditional "43/44" measured 43 — and 93-symbol
  barrel) + the six F07 note rulings (`REVIEW_ENUMS.feltStrength` = `FELT_STRENGTH_IDS`, the
  17-map translation contract confirmed, `TankValue` alias, no numeric `z.infer` aliases,
  unfrozen translation accepted); **DR-30** = F08 round-1 QA guard adaptations confirmed (49-file
  `src` pin, 97-symbol barrel) + the round-1 rulings (`D-01-F08-1` fixed in rework 1 with a
  module-local component check in `review/late.ts`, accepted instant grammar confirmed, literal
  `ReviewConfig` typing confirmed); **DR-31** = F08 gate **round 2 ACCEPT at rework loop 1**
  (`D-01-F08-1` **CLOSED** with the delivered test flipping PASS unedited and the grammar
  un-narrowed, 4 non-equivalent mutants killed with ML4/ML6/ML7 equivalent, notes N1-N4 ruled,
  **`B-02-14` CLOSED**, **`B-02-15` authorized**, F09 card QA-owned guard line amended 49 → **51**
  files / 97 → **103** symbols; **DR-32** = the F09 card omission closed — QA-only, scoping-only
  adaptation of the F04 Phase-02 source scan authorized, F09 card now names three QA-owned guard
  files). **DR-33** = F09 gate **ACCEPT at rework loop 0** (the three guard adaptations confirmed
  in writing — exact `src` **51**, exact barrel **103**, the DR-32 F04-scan form; **`D-01-F09-1`
  fixed now**, QA-only one-line class in the F02 guard file → `B-02-17`; **new standing rule: zero
  `not ok` lines in every `node --test` claim**; **`B-02-16` authorized**; F10/F11 re-checked).
  **DR-34** = F10 gate **ACCEPT at rework loop 0** (the DR-14 `packages/storage` guard adaptation and
  the `B-02-17` fix confirmed in writing; notes N1-N6 ruled — N1 accept `tests/f01` **76/76**
  (75 − 5 + 6), N2/N3 → **`B-02-18`** non-blocking, N4/N5/N6 accepted; **`B-02-17` CLOSED**;
  **`B-02-19` authorized**; F11 re-checked, no card amendment). **DR-35** = F11 gate **ACCEPT at
  rework loop 0** (6/6 ACs; the QA 19-test guard biting on the Phase 01 README fixture;
  `tests/f07` **56/56 with `tests/**` untouched**; README diff `21 11`; **`D-01-F11-1` fixed
  now, QA-only, scoping-only** — `f01-vite-ignore-config.test.mjs` cache-presence test
  working-tree-aware, `git check-ignore` probe path-existence-independent, bite proof in the
  clone, closure = fresh clone **264/264 with zero `not ok`** → **`B-02-20`**; notes N1-N4 ruled
  (N1 → **`B-02-22`** non-blocking, **phase regression runs the phase-02 runner isolated**;
  N2 → **`B-02-21`**; N3 QA-owned test defect; N4 dev claims reproduced); **`B-02-21`
  AUTHORIZED**; F11 card QA-owned line amended).
  Open: `B-02-02` (F01 uncommitted), `B-02-03` (F02 uncommitted),
  `B-02-04` (F03 uncommitted), `B-02-07` (F04 uncommitted), **`B-02-09`** (F05 uncommitted),
  **`B-02-11`** (F06 uncommitted), **`B-02-13`** (F07 uncommitted), **`B-02-15`** (F08
  uncommitted — commit authorized), **`B-02-16`** (F09 — commit landed at `45161f2`, fresh-clone
  re-check outstanding) and **`B-02-19`** (F10 uncommitted — **commit now authorized**)
  → commits + QA fresh-clone re-check, all ten must close
  before the Phase 02 gate; **new at the F11 gate: `B-02-20`** (`D-01-F11-1` QA-only fix of
  `f01-vite-ignore-config.test.mjs`, **AUTHORIZED** — it is the only thing blocking those ten
  re-checks), **`B-02-21`** (F11 uncommitted — **commit AUTHORIZED** + fresh-clone re-check) and
  **`B-02-22`** (non-blocking property-suite timeout headroom; the phase regression runs the
  phase-02 runner isolated); `B-02-05`, `B-02-08`, `B-02-10`, `B-02-12` and **`B-02-18`**
  (non-blocking:
  `UserSettings` leniencies for the Phase 9 / Phase 21 cards; plain-bounded free-text fields incl.
  F06 `params` strings for the F09 / Phase 4 / Phase 8 cards; `Plan.version` ceiling /
  `peakKm`·`stepKm` bounds for the Phase 4 planner card; duplicated private enums for the Phase 8
  rule-engine card; `mergeRecords` instant-grammar leniency / ms resolution for the Phase 5 / Phase
  13 cards) — `B-02-06`, `B-02-14` and **`B-02-17`** are **closed**.
- [x] 3 Fitness model — **approved by the owner 2026-12-17**
  (`docs/reports/phase-03/OWNER_APPROVED.md`, "Approved. Continue to next phase. Recorded defaults
  accepted as documented.", authorized phase 04; `OA-06` discharged with it): all six features
  ACCEPT (F06 at rework loop 1), QA regression PASS, 0 defects, clean clone at `bfc0c0d`, six
  backlog items closed (`B-03-02`, `B-03-04`, `B-03-07`, `B-03-08`, `B-03-09`, `B-03-10`); five
  non-blocking items carried to later cards (`B-03-01` → Phase 4 F07; `B-03-03` → Phase 9;
  `B-03-05`, `B-03-06`, `B-03-11` → Phase 4 card). No milestone tag (`m1-ready` only after Phase 11).
- [x] 4 Planner (template engine and plan generator) — **approved by the owner 2026-12-21**
  (`docs/reports/phase-04/OWNER_APPROVED.md`, "Approved. Continue to next phase with 4-hour
  active-time target.", authorized phase 05; the `awaiting_owner` text below is the historical
  record) — branch
  `phase-04-planner` at **`e0862d4`** (`phase-04: README Phase 4 refresh [F07]`; seven Phase 04 commits
  `c8931d9` F01 · `5ddd74f` F02 · `8fdb9b8` F03 · `88e660d` F04 · `cef4551` F05 · `bbdb127` F06 ·
  `e0862d4` F07; 123 files, `+38 749/−77`). **All seven features ACCEPT** (F01, F02, F05, F06, F07 at
  rework loop 0; **F03 and F04 at rework loop 1**, both rounds closed), **0 blocker / 0 major /
  0 minor open**; **QA Phase 04 full regression PASS, 0 defects** in a clean clone at `e0862d4`
  (`docs/reports/phase-04/phase-regression-report.md`): install 0, lint 0, `pnpm typecheck` **8**
  `Done`, `pnpm test` **64 files / 1951 tests** ×4 `NODE_ENV` (planner **9 / 466**), format 0,
  `pnpm build` = pinned baseline, `test:e2e` 0, `wrangler deploy --dry-run` 0 (no deploy); `tests/f01`
  **78/78** … `tests/f07` **56/56** = Phase 01 **514/514** sequential, Phase 02 **265/265** node +
  isolated **47 / 2371**, Phase 03 **71 suites / 207 tests** node + isolated **44 / 742**, isolated
  Phase 04 runner **48 files / 1100 tests ×3**, plus **43 independent spec-derived probe assertions
  ×3** stable across `NODE_ENV` × `TZ`. **`phase-report.md` + `phase-gate.md` written (DR-64)**;
  **nine backlog items CLOSED** on that one clone (`B-04-01`, `B-04-02`, `B-04-03`, `B-04-04`,
  `B-04-07`, `B-04-10`, `B-04-17`, `B-04-18`, `B-04-21`), `B-03-01` closed at the F07 gate, `B-02-10`
  and `B-03-11` discharged (F04), `B-02-08`'s Phase 4 half CLOSED (Phase 8 half open); twelve items
  stay open non-blocking (`B-04-05`, `B-04-06`, `B-04-08`, `B-04-09`, `B-04-11`, `B-04-12`, `B-04-13`,
  `B-04-14`, `B-04-15`, `B-04-16`, `B-04-19`, `B-04-20` + carried earlier items) — **both
  load-sensitive QA-owned F01 arms did not reproduce**, so nothing was changed in either. **Next:
  owner review — `OA-07`** (`docs/reports/owner-actions.md` §"Phase 04 owner review"); **`N-R-03`**
  (`rebaselinePlan` re-paces future weeks from `newVdot` with no reconstructed goal blend) is flagged
  for the owner. Historical feature record below —
  decisions **DR-49** (planner
  workspace links `@coach/shared` + `@coach/fitness`, the additive `exports` keys on the two
  dependency-free manifests, no new external dependency, four pre-authorized QA guard adaptations —
  **all four landed and confirmed in writing at the F01 gate**), **DR-50** (the Phase 4 contract
  defaults incl. `B-02-08` Phase 4 half — control characters rejected, `B-02-10` decided with no
  code change, `B-03-11` decided), **DR-51** (test layout `tests/phase-04/**`, the `tests/f01`
  planner `src` pin 4 → 8 → 10 → 12 → 13 → 17, the dev-owned barrel pin **1 → 4 → 6 → 7 → 7 → 9**
  names (DR-52 G), standing gate rules), **DR-52** (the F01 gate), **DR-53** (F02 gate-prep: the
  QA-only scoping authorization for the three `tests/phase-04/f01-…` pin files + the standing
  `tests/phase-04/f01-…` guard rule for F03…F07 + the `ExpressionNode` `binary`-variant contract
  amendment; rework loop stays 0), **DR-54** (the F02 gate: **ACCEPT at rework loop 0**, DR-53
  confirmed in writing, `D-04-F02-1` fixed now QA-only — TypeScript-AST import detection in the F01
  phase-04 guard, `B-04-03`/`B-04-04`), **DR-55** (F03 QA authorization: `G-04-F03-01` CLOSED — the
  `tests/phase-04/f02-…/**` pins the F03 card did not name are the `G-04-F02-01` class; standing
  QA-only, scoping-only, stricter authorization to extend **all** earlier phase-04 QA pins f01 … f0N
  in one pass with **no PM round trip**, five mandatory conditions; DR-54 folded into the F03 QA pass;
  rework loop stays 0), **DR-56** (the F03 gate: **SEND BACK at rework loop 1** — `D-04-F03-1`, the CSV
  `distance_km` cell validated only when used, so an off-grammar token/control character/empty cell was
  silently dropped; **R-01** authorizes one row-level validation step with no new export/file/runtime
  name; the QA pin edits confirmed in writing, `B-04-04` measured closed, `B-04-05`/`B-04-06` opened),
  **DR-57** (the F03 gate **round 2: ACCEPT at rework loop 1**, the loop spent and closed —
  `D-04-F03-1` **CLOSED** on evidence: unconditional CSV `distance_km` cell validation, one `row <n>`
  issue, control characters rejected never stripped, mapping unchanged, `src` **10** / surface **6**,
  QA's round-1 red test PASS **unedited** and failing on a round-0 mutant copy; `D-04-F03-2` → `B-04-08`
  with the **Phase 04 timeout policy**; `B-02-08` Phase 4 half CLOSED; `B-04-07` commit + clone
  AUTHORIZED), **DR-58** (the F04 gate: **SEND BACK at rework loop 1** — QA **FAIL**, 0 blocker / **2
  major**; `D-04-F04-1` recovery-week volume re-derives its own phase's targets, re-introduces a quality
  slot the previous week did not deliver and accumulates per-segment rounding (277/500 grid cases) →
  **R-01** base = the previous non-recovery week's delivered **template-derived** distance, fixed test/TT
  excluded, `≤ 0.11 km` everywhere, week-level reconciliation; `D-04-F04-2` a template-declared fixed
  26 km test bypasses the +10 % cap (23.0 → 44.0) → **R-02** exception **(c)** with (c1)
  `plannedKm − fixedTestKm ≤ cap × prev + 0.11` and (c2) `plannedKm ≤ cap × prev + fixedTestKm + 0.11`
  plus **shrink-to-floor** (fixture must yield week 6 = **26.1**); card amended additively (REQ-F04-3
  base, REQ-F04-5 (c1)/(c2), AC-F04-3 exception (c), AC-F04-4 base, **new AC-F04-13 / AC-F04-14**), QA
  re-baseline authorized for one file pair, `B-04-09` / `B-04-10` opened), **DR-59** (the F04 gate
  **round 2: ACCEPT at rework loop 1**, the loop spent and **closed** — QA **PASS WITH NOTES**, 0
  blocker / 0 major, `D-04-F04-1` + `D-04-F04-2` **CLOSED** on evidence, **`D-04-F04-3` closed as a
  card clarification** (`B-04-11`: the `shrinkWeekToCap` retained class — a template session whose own
  fixed segments hold it above 0.1 km keeps the template targets — is compliant because AC-F04-14's
  floor clause means the **reachable** minimum and the shrink stops at the first point where **(c1)**
  holds; a literal reading contradicts the same sentence's stop rule and AC-F04-13's pinned default
  week-17 long **15.2** km, and the 0.1 km floor is unreachable for that class by construction;
  nothing binding moved, **no code and no test change**), **`B-04-10`** F04 commit AUTHORIZED),
  **DR-60** (F05 pre-QA rulings, **rework loop stays 0** — **(A)** a QA-only, scoped, **exact**
  `node:fs` allowance for `builtin-template.test.ts` in the `tests/f01/workspace-contract.test.mjs`
  `node:`-import guard, positive-pinned, everything else byte-identical, two bite proofs + diff
  reported, with the `ALLOWED_PRODUCTION_PATHS` **+3** confirmed additive; **(B)** the taper long run
  **amended** to `progress-16` / `progress-20` / `progress-24` → **14 / 10 / 6** km with **new
  AC-F05-9**, after the literal `progress` form put a 30 km Sunday long run in weeks 28-30 (the last on
  race day `2027-06-20`); **(C)** CSV `count`/`seconds` **accepted JSON-only** → `B-04-12`; `B-04-13`
  opened), and **DR-61** (the **F05 gate: ACCEPT at rework loop 0** — QA PASS WITH NOTES, 0/0/0, AC-F05-1
  … AC-F05-9 PASS, no delivery defect; `DR-60 A` confirmed by reading the guard (one file, one exact
  specifier, positive pin, floor unchanged), `DR-55` (1)-(5) confirmed for the seven QA pin files (four
  bite proofs, per-assertion diffs, surface stays 7); notes N-01 → `B-04-14`, N-02 → `B-04-15`, N-03 →
  `B-04-16`, N-04 confirmed, **N-05 standing rule: F06 must be output-neutral for `generatePlan`**, N-06
  → `B-04-06`; **`B-04-17`** = F05 commit + fresh-clone re-check AUTHORIZED, one clone closing
  `B-04-01`/`B-04-02`/`B-04-03`/`B-04-04`/`B-04-07`/`B-04-10`/`B-04-17` with the F05-era numbers
  superseding the earlier per-feature ones), and **DR-62** (the **F06 gate: ACCEPT at rework loop 0** —
  QA PASS WITH NOTES, **0 blocker / 0 major / 1 minor** `D-04-F06-1` = a QA-owned **pre-existing** F01
  arm, **not** F06 code → **`B-04-19`**; **AC-F06-1 … AC-F06-10 PASS**, no rework round consumed;
  `diff.ts` **397** / `rebaseline.ts` **288** lines + 27 + 66 colocated tests, `src` **13 → 17**, surface
  **7 → 9**, `generate-plan.ts` untouched so `generatePlan` is **output-neutral** and the F05 snapshot was
  not regenerated; three delivered-code mutants killed and the frozen-past contract proven on the real
  owner plan; `DR-55` (1)-(5) confirmed for the twelve extended pin files; `D-04-F06-1` backlogged with
  the Phase 04 load-headroom policy extended to it; notes N-01…N-06 + dev assumptions 1-10 ruled;
  `B-04-18` = F06 commit + fresh-clone re-check AUTHORIZED, the one clone closing the whole group with the
  F06-era numbers superseding the F05-era ones; `B-04-19` and `B-04-20` opened non-blocking), and
  **DR-63** (the **F07 gate: ACCEPT at rework loop 0** — QA PASS WITH NOTES, **0 blocker / 0 major /
  0 minor**, **AC-F07-1 … AC-F07-8 PASS**, no rework round consumed; `README.md` only, `30 9` / 7 hunks
  in the three permitted regions, capability claims matching the delivered surface (planner `src` 17,
  barrel 9 — PM-read); the F11 adaptation confirmed in writing as QA-only/scoping-only/**stricter**
  (derived inventory, exact remaining-line `deepEqual` + exactly two `templates/` lines, derived later
  range, required missing list, non-empty does-not-exist block, Phase 1 bullets verbatim, five other
  validators + seven helpers byte-identical, 12 negative controls kept with 3 anchor re-points, fixture
  and `tests/f07/**` untouched, DR-55 (1)-(5) satisfied); notes N-01 (phase-02 denominator 264 → **265**
  measured, card corrected), **N-02 `D-04-F06-1` / `B-04-19` DEFERRED to the phase regression policy**
  (reproduced 3/6 isolated runs, byte-unchanged, assertion + bite control kept, red in both forms,
  QA-only load-headroom fix authorized at the regression), N-03 dev Known Gaps reproduced, N-04
  word/digit count accepted, N-05 `templates/` = two layout lines in scope and positively pinned;
  **`B-03-01` CLOSED**; **`B-04-21`** = F07 commit + fresh-clone re-check AUTHORIZED, the one clone
  closing `B-04-01`/`B-04-02`/`B-04-03`/`B-04-04`/`B-04-07`/`B-04-10`/`B-04-17`/`B-04-18`/`B-04-21` with
  the F07-era numbers superseding the F06-era ones).
  **F01 … F07 ACCEPT — ALL SEVEN Phase 04 features accepted** (F01, F02, F05, F06 and F07 at rework
  loop 0; F03's and F04's rework loop 1s spent and closed); **no feature in progress**; not blocked.
  **DISCHARGED — the F07 commit landed at `e0862d4`, QA ran the Phase 04 full regression in a clean
  clone (verdict **PASS**, **0 defects**, isolated phase-04 runner **48 / 1100 ×3**), PM wrote
  `phase-report.md` + `phase-gate.md` (**DR-64**) and this checklist item is now `awaiting_owner`.**
  No tag (`m1-ready` only after Phase 11 owner approval).
  - **F07 `README.md` Phase 4 refresh — ACCEPT at rework loop 0 (DR-63).**
    Gate `docs/reports/phase-04/features/F07-readme-phase4-refresh-gate.md`; QA **PASS WITH NOTES**,
    **0 blocker / 0 major / 0 minor**, **AC-F07-1 … AC-F07-8 PASS**. Accepted: `README.md` in the three
    permitted regions (summary names `packages/fitness`/`packages/planner`/`templates/` and states the
    **derived** placeholder count **2**; layout block describes the four real packages and carries the
    `templates/` entry = directory line + file line naming both `marathon-2day-v1` files;
    what-exists section adds the fitness/planner bullets and reduces the still-missing list to
    `Phases 5–11`) with every other section byte-identical, the 11-script inventory intact, URLs
    localhost-only, the owner-only deploy boundary and the Phase 9 e2e notice intact, and the privacy
    statements (`no paid or third-party hosted service`, "M1 stores training data only on the device")
    untouched. No code/script/config/manifest/lockfile/`templates/**` change; the developer edited no
    `tests/**` file. Measured: F07 QA suite **15/15**, `tests/f07` **56/56** byte-untouched, adapted F11
    **19/19 ×3** zero `not ok`, `tests/phase-02` **265/265** zero `not ok`, `pnpm test` **64 files /
    1951 tests** ×4 `NODE_ENV` (planner **9 / 466**), Phase 01 **514/514** sequential, isolated Phase 02
    **47 / 2371**, isolated Phase 03 **44 / 742** + `node --test` **71 suites / 207 tests**, isolated
    phase-04 runner **48 / 1100** (3/6 passes full, 3/6 with `D-04-F06-1`), install/lint/format 0,
    `pnpm typecheck` **8** `Done`, build = pinned baseline, `test:e2e` 0. **`B-03-01` CLOSED.**
  - **F06 `diffPlans` + `rebaselinePlan` — ACCEPT at rework loop 0 (DR-62).**
    Gate `docs/reports/phase-04/features/F06-diff-and-rebaseline-gate.md`; QA **PASS WITH NOTES**,
    **0 blocker / 0 major / 1 minor** (`D-04-F06-1`, QA-owned pre-existing F01 arm → `B-04-19`),
    **AC-F06-1 … AC-F06-10 PASS**. Accepted: `packages/planner/src/diff.ts` (**397** lines —
    `diffPlans` + the three contracted types; weeks by `weekNo`, sessions by `(day, slot, id)`,
    `changedFields` in the REQ-F06-2 order, `before`/`after` deep copies) and `rebaseline.ts` (**288**
    lines — `week.startDate <= now` frozen byte-for-byte, future weeks re-priced from
    `trainingPaces(newVdot)` + the label's own offset for the six VDOT tokens only, `version + 1`,
    `updatedAt` from `now`, every other envelope field verbatim, `planSchema.parse`, `diff` returned);
    one colocated test per module (**27** + **66**), the additive barrel + `index.test.ts` names;
    `src` **13 → 17**, surface **7 → 9**; **`generate-plan.ts` untouched** — REQ-F06-7's label form was
    already delivered, so no F05 snapshot regeneration (owner snapshot **22/22**). PM read the
    load-bearing facts in the repo (17 `src` files, 9 value exports, purity of the two modules,
    `generate-plan.ts:1123` `const label = segment.pace;`, the 17-file `tests/f01` pin, the exact 9-name
    QA array, the untouched F01 virtual-module arm). Evidence: frozen past byte-identical at five
    boundaries **and on the real owner plan** (17/30 weeks, `changedWeeks` `18…30`); mutants M1/M2/M3
    killed (7/6/4 reds), restored copy **156/156**; F06 suite **8 files / 156 tests ×3**, isolated
    phase-04 runner **47 / 1085** (**20/22** full-green, **2/22** `1084/1085` = `D-04-F06-1` only, that
    file isolated 17/17 ×3), `pnpm test` **64 / 1951** ×4 `NODE_ENV` (planner **9 / 466**), `tests/f01`
    **78/78**, `tests/f04` **121/121**, `tests/f05` **89/89**, phase-02 **265/265** + isolated
    **47 / 2371**, Phase 03 **44 / 742** + **71 / 207** zero `not ok`, install/lint/format 0,
    typecheck **8** `Done`, build = pinned baseline. **`D-04-F06-1` backlogged, not stabilized now**
    (2/22 exhaustive-isolated reds, green isolated 17/17 ×3 and in 19 later runs, arm byte-unchanged, no
    AC depends on it; the F03 gate §4 / DR-57 D policy extended — isolated runner at the phase
    regression, QA-only load-headroom fix there if it reproduces, claims in both forms). Notes ruled
    (N-01 guard reachable from below only; N-02 empty label fails through `planSchema`; N-03 session
    ordering is string-lexicographic → `B-04-20`; N-04 shape guard only in `diffPlans`; N-05
    output-neutral; N-06 pin effect) and **dev assumptions 1-10 confirmed with no card change** (the
    whole-week add/remove `changedFields: []` case recorded as the PM default; the `version`
    safe-integer throw is REQ-F06-9's own clause → **`B-02-10` stays discharged**). **`B-04-18`** = F06
    commit (`phase-04: diff and rebaseline [F06]`, explicit paths only, never `git add -A`) + the fresh
    clone that closes `B-04-01`/`B-04-02`/`B-04-03`/`B-04-04`/`B-04-07`/`B-04-10`/`B-04-17`/`B-04-18`.
  - **F05 `templates/marathon-2day-v1.{json,csv}` + owner snapshot — ACCEPT at rework loop 0 (DR-61).**
    Gate `docs/reports/phase-04/features/F05-builtin-marathon-template-gate.md`; QA **PASS WITH NOTES**,
    **0 blocker / 0 major / 0 minor**, **AC-F05-1 … AC-F05-9 PASS** — no defect in the delivery (its only
    defect was the card's own, fixed **before** any QA round by `DR-60 B`). Accepted: JSON **4 573 B**
    (§4.1 header verbatim + **13** sessions, taper longs `l-taper-16/20/24` → **14 / 10 / 6** km,
    `plannedKm` **18 / 14 / 10**, week 30 Sunday **6 km**), CSV **896 B** (header + **13** rows, LF,
    comma-free), `builtin-template.test.ts` (**12** colocated tests, the only `node:` importer,
    `import.meta.url` paths), QA snapshot **75 222 B**; `src` **12 → 13**, surface stays **7**, no
    `tests/**` edit by the developer. Measured (QA): phase-04 runner **34 / 837 with the 12 authorised
    reds → 39 files / 927 tests green ×3**; `pnpm test` **62 / 1856** ×4 `NODE_ENV` (planner **7 / 371**);
    `tests/f01` **76/78 → 78/78**; `tests/f04` **121/121**; `tests/f05` **89/89**; phase-02 **265/265**
    zero `not ok` + isolated **47 / 2371**; Phase 03 **44 / 742** + **71 suites / 207** zero `not ok`;
    install/lint/format 0; typecheck **8** `Done`; build = pinned baseline. **PM read the guard itself:**
    `DR-60 A` landed exactly (one file, one exact specifier, positive pin to `['node:fs']`, allowlist arm
    + `files.length >= 8` floor unchanged, `zod`/`dexie`/`hono` still biting) and **DR-55 (1)-(5) hold for
    all seven** edited QA files (four bite proofs, per-assertion diffs, barrel pins correctly unedited at
    7). Notes ruled: N-01 → `B-04-14`, N-02 → `B-04-15`, N-03 → `B-04-16` (none an AC violation);
    N-04 `B-04-12`/`B-04-13` confirmed; **N-05 standing rule — F06 must be output-neutral for
    `generatePlan`** (a legitimate change regenerates the snapshot with the reason in its gate + before →
    after); N-06 → folded into `B-04-06`. **`B-04-17` = F05 commit + fresh-clone re-check AUTHORIZED**
    (explicit paths only, never `git add -A`); **that one clone closes `B-04-01`, `B-04-02` (clone half),
    `B-04-03`, `B-04-04` (clone half), `B-04-07`, `B-04-10` and `B-04-17`**, and the F05-era expected
    numbers **supersede** the earlier per-feature ones. **Next: F06** (`src` 13 → 17, surface 7 → 9).
  - **F04 `generatePlan` + the four warnings — ACCEPT at rework loop 1 (round 2); the loop is spent and
    closed, not blocked (DR-59; the round-1 DR-58 SEND BACK is superseded).** *(Round-1 record, kept as
    history:)*
    Gate `docs/reports/phase-04/features/F04-generate-plan-gate.md` §1-§7; QA **FAIL**, **0 blocker /
    2 major / 0 minor**; AC-F04-1, 2, 5, 6, 7, 8, 9, 10, 11, 12 **PASS**, **AC-F04-3 / AC-F04-4 FAIL**;
    phase-04 runner **34 files / 835 tests — 832 pass / 3 fail** (3/3 identical); root gates green
    (`pnpm test` **61 / 1834** ×4 `NODE_ENV`, planner **6 / 349**, `tests/f01` **78/78**, `tests/f04`
    **121/121**, `tests/f05` **89/89**, phase-02 **265/265** zero `not ok` + isolated **47 / 2371**,
    Phase 03 **44 / 742** + **71 suites / 207**). Delivered `generate-plan.ts` +
    `generate-plan.test.ts` (67 colocated tests) + additive barrel/`index.test.ts` names → `src`
    **10 → 12**, runtime surface **6 → 7**; no `tests/**` edit by the developer.
    `D-04-F04-1` — `week 2 recovery km 9.5 vs 6.50`, `week 18 recovery km 10.6 vs 7.60`, **277**
    recovery violations in the 500-case grid (267 phase-boundary, 10 rounding drift 0.11–0.15 km).
    R-01 allowed files `generate-plan.ts`, `generate-plan.test.ts`, the dev report: base = the previous
    non-recovery week's **delivered template-derived** run distance (`templateSessionId !== null`; fixed
    test/TT distances excluded, never scaled or re-introduced), `|scalable − base × factor| ≤ 0.11 km`
    in every case (same phase, phase boundary, after a test/TT), week-level reconciliation of the
    0.1 km residual, recovery never larger than the week it recovers, AC-F04-2 + the 0.1 km floors +
    `plannedKm` unchanged, green pins preserved (week 1 = 18.0, week 4 = 14.7, week-17 long 15.2); QA's
    two red tests must flip PASS **unedited**; no new export/file/signature (`src` **12**, surface
    **7**). `D-04-F04-2` — 23.0 → 44.0 km (+91 %, share 0.59 < 0.6) because `shrinkWeekToCap` keeps the
    template targets once the floor still exceeds the cap. PM verified **no fully compliant plan exists**
    for that fixture (26.1 needs week 5 ≥ 23.63, the template's ramp fixes 23.0), so: **not** a blanket
    test exemption, **not** fail-closed (AC-F04-8 needs a plan), **not** a fifth warning code (Phase 8
    R01 → **`B-04-09`**) — exception **(c)** with (c1)/(c2) + **shrink-to-floor** (week 6 = **26.1**).
    Card amended additively (REQ-F04-3 recovery base; REQ-F04-5 (c1)/(c2) + shrink-first; AC-F04-3
    exception (c); AC-F04-4 base; **AC-F04-13**, **AC-F04-14**); factor, 0.11 tolerance, floors, the two
    original exceptions and the four warning codes untouched → nothing weakened. QA re-baseline
    authorized for exactly `f04-volume-rule.test.ts` + the `volumeRuleViolations`/`fixedTestKm` checkers
    in `.../helpers.ts` under five conditions (amended form; `plannedKm(week 6) ≤ 26.2`; bite controls
    preserved and extended; nothing else touched; before → after diff + red-on-pre-fix / green-on-fix).
    **Closure:** AC-F04-1 … AC-F04-14 PASS with 0 blocker / 0 major + the whole root/regression gate
    list; a surviving major → rework loop 2 (max 3). **`B-04-10`** = F04 uncommitted (HEAD `8fdb9b8`,
    clean clone **no**) → **no commit while the gate is SEND BACK**; decided at the ACCEPT gate,
    explicit paths only, never `git add -A`. The dev's stricter "post-recovery week vs the previous
    **non-recovery** week" rule is accepted-stricter and must survive (it pins week 17's 15.2 km).
    **Round-2 outcome (DR-59):** rework 1 landed exactly R-01/R-02 scope and the three round-1 reds
    flipped PASS **unedited** (mtime proof), `recoveryViolations ≡ []` on the owner plan, the every=2 and
    every=1 arms and the 500-case grid (277 → **0**), `every=2 / factor=0.5` week 2 **6.5** / week 18
    **7.6**, the 26 km fixture week 6 = **26.1** with the long run at the reachable floor and both bounds
    satisfied, the published pins unmoved, `src` **12** / surface **7**, `config.ts`/`index.ts` untouched,
    no `tests/**` edit by the developer; the QA re-baseline is exactly `helpers.ts` +
    `f04-volume-rule.test.ts` (215 → 217 tests, other nine files byte-identical, two bite controls added).
    QA round 2 verdict **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor `D-04-F04-3`**, **AC-F04-1 …
    AC-F04-14 PASS**; F04 suite **11 / 217** green ×3, phase-04 runner **34 files / 837 tests** green ×3,
    `pnpm test` **61 / 1844** ×4 `NODE_ENV` (planner **6 / 359**), `tests/f01` **78/78**, `tests/f04`
    **121/121**, `tests/f05` **89/89**, `tests/f02` 38/38, `tests/f03…f07` **398/398** sequential,
    phase-02 **265/265** + isolated **47 / 2371**, Phase 03 **44 / 742** + **71 suites / 207** zero
    `not ok`, build = pinned baseline. **`D-04-F04-3` closed as a card clarification → `B-04-11`** (the
    retained class keeps the template targets; AC-F04-14's floor clause = the reachable minimum, stop at
    the first (c1) fit; a literal reading contradicts its own stop rule and AC-F04-13's pinned week-17
    long 15.2, and is arithmetically unreachable for a session with template fixed segments); nothing
    binding moved and **no code/test change**. **`B-04-10`** F04 commit (`phase-04: generate plan [F04]`)
    **AUTHORIZED** — explicit paths only, never `git add -A`; its fresh-clone re-check closes `B-04-01`,
    `B-04-02` (clone half), `B-04-03`, `B-04-04` (clone half) and `B-04-07`. **F05 is next (dev).**
  - **[x] F03 `parseTemplate(json | csv)` — ACCEPT at rework loop 1 (round 2); the loop is spent and
    closed, not blocked (DR-57; the round-1 DR-56 SEND BACK is superseded).** Gate
    `docs/reports/phase-04/features/F03-parse-template-gate.md` §1-§7; QA round 2 verdict **PASS WITH
    NOTES**, **0 blocker / 0 major / 0 open F03 minor**, **AC-F03-1 … AC-F03-12 PASS**, **`D-04-F03-1`
    CLOSED**.
    QA's pass closed the 11 point-in-time reds under DR-55 (`G-04-F03-01` stays CLOSED, no rework loop
    consumed by the pins) and discharged the DR-54 AST-import fix (**`B-04-04` / `D-04-F02-1` measured
    closed**, F01 phase-04 suite **57/57**; `tests/f01` **78/78**). Measured: install 0, lint 0,
    `pnpm typecheck` **8** `Done`, `pnpm test` **60 files / 1759 tests** ×4 `NODE_ENV` (planner
    **5 / 274**), format 0, build = pinned baseline, `tests/f04` **121/121**, `tests/f05` **89/89** zero
    `not ok`, `tests/phase-02` **265/265** zero `not ok` + isolated **2371**, isolated Phase 03 **742**
    + **207** zero `not ok`, phase-04 runner **22 files / 581 tests — 580 pass, 1 fail**.
    **`D-04-F03-1`** — the CSV `distance_km` cell is only assigned when the first segment item declares
    no distance (`parse-template.ts:382-385`) and `parseDistanceCell` (`:390-393`) never validates, so
    `miles` / `fi\u0000ll` / an empty cell is **silently dropped** and a `Template` is returned →
    REQ-F03-6's unconditional cell grammar + REQ-F03-3 "fail closed, do not strip". **Ruled SEND BACK,
    fix now (R-01)** — ACCEPT+backlog would need QA to weaken/delete its red test (and a QA suite cannot
    be red at a phase gate); ACCEPT+card amendment would delete the unconditional half of REQ-F03-6 (a
    guardrail weakening). **R-01 allowed files:** `parse-template.ts`, `parse-template.test.ts`, the dev
    report's `## Rework 1` — validate the cell unconditionally in `parseRow` before `buildCsvSegments`
    (decimal `> 0` or a distance token reusing the existing REQ-F03-5 predicate from
    `PLANNER_LIMITS.distanceTokens`, `progress-<N>` `N` in `1..200`), one issue at `row <n>` with a fixed
    message and `null`, control characters rejected never stripped, mapping rule unchanged, no new
    export/file/runtime name (`src` **10**, surface **6**). **Closure (QA round 2):** `[D-04-F03-1]`
    flips PASS **unedited**, F03 suite **243/243**, phase-04 runner **581/581 ×3**, planner + root gates
    green, `tests/f01` **78/78** / `tests/f04` **121/121** / `tests/f05` **89/89** / phase-02
    **265/265** / Phase 03 **742 + 207** zero `not ok` — **before the Phase 04 gate**. Card amended
    (REQ-F03-6 clarification, **AC-F03-12**, the `taperWeeks`/`MAX_TAPER_WEEKS = 16` note); QA notes
    N-01 … N-09 and dev assumptions 1-11 ruled (N-04 confirms the CSV mapping default; N-07 = this SEND
    BACK); **`B-04-05`**, **`B-04-06`** opened non-blocking; `B-02-08`'s Phase 4 half closes at the F03
    ACCEPT gate.
    **Round 2 outcome (DR-57):** rework 1 landed exactly R-01's scope — the CSV `distance_km` cell is
    validated **unconditionally** in `buildCsvSession` (`parse-template.ts:313-321`, before
    `buildCsvSegments` :323) through the module-private `parseRowDistanceCell` (:417-426) reusing
    `isValidDistance` (:573-597) + `DECIMAL_CELL_PATTERN` with only `Number.isFinite` added; one
    `row <n>` issue with a fixed 72-char message and `null`; control characters rejected never stripped;
    mapping unchanged; **no** new export/file/import/signature (`src` **10**, surface **6**). QA's
    round-1 red test flipped PASS **unedited** (mtime proof) and **fails** on a scratchpad round-0 mutant
    copy (24 AC-F03-12 cases). Measured (round 2): install 0, lint 0, `pnpm typecheck` **8** `Done`,
    `pnpm test` **60 files / 1765 tests** ×4 `NODE_ENV` (planner **5 / 280**), format 0, build = pinned
    baseline, `tests/f01` **78/78**, `tests/f04` **121/121**, `tests/f05` **89/89** zero `not ok`,
    phase-02 **265/265** (69 suites) + isolated **47 / 2371**, isolated Phase 03 **44 / 742** + node
    **71 suites / 207** zero `not ok`, F03 QA **12 files / 281** (round-1 set 11 / 243), phase-04 runner
    gate set **22 / 581 ×3** and full set **23 / 619** (11/13 invocations). **`D-04-F03-2`** (minor,
    pre-existing **QA-owned** phase-04 infra, not F03 code: the F01 `f01-guard-bite` stale-lockfile
    subtest copies the tree and spawns a cold `pnpm install` → 120 s timeout in 2/13 full-parallel
    invocations, 8/8 isolated) → **`B-04-08`** with the **Phase 04 timeout policy** (timeout unchanged,
    no skip/retry/deletion/assertion change, runner claims reported in both forms, the **phase
    regression runs the phase-04 runner isolated**, a QA-only timeout-headroom raise or serialization
    AUTHORIZED at the phase regression if it reproduces, runner green in the form it is run at the
    gate). **`B-02-08` Phase 4 half CLOSED** (Phase 8 half open); `B-04-05` / `B-04-06` stay open
    non-blocking; round-2 notes N-10 … N-14 ruled (N-12 = QA's self-inflicted unformatted-file reds,
    self-disclosed and fixed on its own file only, re-measured 78/78 + 89/89); round-1 rulings and dev
    assumptions stand. **`B-04-07` — F03 commit `phase-04: parse template from JSON and CSV [F03]` +
    fresh-clone re-check AUTHORIZED** (explicit paths only, never `git add -A`); `B-04-01` … `B-04-04`
    still due before the Phase 04 gate — **one clone closes all five**. **F04 is unblocked and current.**
  - **[x] F02 `pace-token` grammar + named-function expression parser — ACCEPT at rework loop 0**
    (gate `features/F02-pace-tokens-and-expressions-gate.md`; QA **PASS WITH NOTES**, **0 blocker /
    0 major**, **1 minor `D-04-F02-1`** = a pre-existing **QA-owned** F01 guard overreach, **not F02
    code**, **AC-F02-1 … AC-F02-8 all PASS**, F02 QA suite **6 files / 281 tests ×3 green**).
    Delivered `packages/planner/src/{pace-token,expression}{,.test}.ts` + additive barrel and
    `index.test.ts` names: `packages/planner/src` **4 → 8** files, runtime surface
    `['PLANNER_LIMITS']` → **1 → 4**; single anchored pace regex (eight tokens, signed offset 1…600 s,
    `null` for everything else); recursive-descent expression parser over the **closed six-variant**
    `ExpressionNode` union (DR-53 D `binary` included; `max`/`min` ≥ 2, `round` exactly 1; 500 chars,
    depth 8; **zero imports**, no `eval`/`Function`/dynamic `RegExp`); pure `typeof`-first evaluator
    with **no precedence logic** (`2 + 3 * 4` = 14 through the tree), `RangeError` fail-closed incl.
    malformed `binary`, no mutation. Measured (QA-run): install 0, lint 0, `pnpm typecheck` **8**
    `Done`, `pnpm test` **59 files / 1704 tests** ×4 `NODE_ENV` (planner **4 / 219**), format 0,
    build = pinned baseline, `tests/f01` **78/78**, `tests/f04` **121/121**, **`tests/f05` 89/89 zero
    `not ok`** (`B-04-02` working-tree half), Phase 02 **265/265** + isolated **2371/2371**, Phase 03
    isolated **742** + node **207**, phase-04 runner **11 files / 337 tests — 336 passed, 1 failed**.
    **DR-53 confirmed in writing** (five edits scoping-only/stricter; DR-53 C in F03…F06; DR-53 D
    satisfied); notes N-01 … N-07 ruled (**N-05** cosmetic title authorized, **N-07** six → **seven**
    reds measured); **`G-04-F02-01` CLOSED**. **`D-04-F02-1` fixed now, QA-only (DR-54) → `B-04-04`:**
    the F01 import arm scanned raw text and false-positived on AC-F02-4's own `require("fs")` /
    `import("fs")` string literals; authorized form is **TypeScript-AST import detection** over the
    same exact 8-file set (string literals ignored by construction — stricter; naive stripping
    rejected as vacuous; bite control required; plus the cosmetic title fix); closure = F01 phase-04
    suite **56/56**, phase-04 runner green (337 expected, as measured) ×3, `tests/f01` **78/78**,
    **before the Phase 04 gate**. **`B-04-03`** — F02 uncommitted at gate time; commit
    `phase-04: pace tokens and expression parser [F02]` **AUTHORIZED** (explicit paths only, never
    `git add -A`; the DR-54 fix preferably its own commit) + fresh-clone re-check (expected numbers in
    the gate §6 / `state.md`); one clone closes `B-04-01`, `B-04-02` (clone half) and `B-04-03`.
    **No rework loop consumed; F02 does not reopen.**
  - **[x] F01 `packages/planner` skeleton, workspace links, `exports` keys, `PLANNER_LIMITS` —
    ACCEPT at rework loop 0** (`features/F01-planner-skeleton-and-workspace-links-gate.md`; QA
    verdict **PASS WITH NOTES**, 0 blocker / 0 major, 1 minor pre-existing **PM-doc**
    `D-04-F01-01` → `B-04-02`, **AC-F01-1 … AC-F01-8 all PASS**, seven guard-bite mutations fail
    closed). Delivered: `packages/planner/package.json` (exactly `@coach/shared` + `@coach/fitness`
    as `workspace:*`, no dev/peer/optional, no `zod`), `packages/planner/src/{config,config.test,
    index,index.test}.ts` (deep-frozen `PLANNER_LIMITS` with the **10** contracted keys — the card's
    AC-F01-4 "11 contracted keys" wording was corrected to **10**, the contract's enumeration;
    relative re-export barrel, `PACKAGE_NAME` retired), one additive
    `"exports": { ".": "./src/index.ts" }` key in `packages/shared/package.json` and
    `packages/fitness/package.json`, `pnpm-lock.yaml` planner importer only (`+8 / −1`, no external
    version change); `packages/planner/tsconfig.json`, `packages/shared/src/**`,
    `packages/fitness/src/**`, root configs and `tests/**` untouched by the developer;
    `packages/planner/src` = exactly **4** files, runtime surface `['PLANNER_LIMITS']`, colocated
    2 files / 18 tests. Evidence (as measured): `pnpm install --frozen-lockfile` 0; `pnpm lint` 0;
    `pnpm typecheck` **8** `Done`; `pnpm test` **57 files / 1503 tests** ×4 `NODE_ENV`; `pnpm
    format:check` 0; `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS
    348.14 kB │ gzip 108.18 kB, precache 7 entries / 347.71 KiB); `tests/f01` **78/78** (exact flat
    4-file planner `src` set), `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` **121/121**,
    `tests/f06` 56/56, `tests/f07` 56/56, `tests/phase-02` `node --test` **265/265** with zero
    `not ok`, isolated Phase 02 Vitest **47 files / 2371 tests**, isolated Phase 03 QA **44 / 742**,
    isolated Phase 04 QA **5 files / 53 tests ×3** (0 flakes).
  - **`D-04-F01-01` resolved PM-doc-side (DR-52 B) — no QA guard adaptation.** `tests/f05`
    `AC-F05-11` requires the `| OA-03 |` row of `docs/reports/owner-actions.md` to read `pending`
    ("must stay pending until the owner runs it"); the row read `discharged — Phase 01 owner
    approval, 2026-12-15`, so `tests/f05` was **88/89** (1 `not ok`) at HEAD. The guard was green at
    the Phase 01 gate (`dcc4404`: 89/89) — the `discharged` wording was a later PM doc edit, and the
    only owner evidence is "Approved. Continue to next phase." with `owner-feedback.md` empty.
    **The doc, not the guard, was wrong:** rows **`OA-01`/`OA-02`/`OA-03`** restored to `pending —
    not yet reported by the owner` (status cell only; instructions verbatim), the three narrative
    references corrected, `OA-06`'s row corrected to discharged on the owner's explicit note
    ("Recorded defaults accepted as documented"). A QA-only adaptation of the `AC-F05-11` assertion
    would have **weakened** the criterion (a phase record claiming the offline check with no owner
    report) → **rejected**. **Standing rule (DR-52 B): an owner action is discharged only by an
    explicit owner report, never by a phase approval alone.** Phase 01 stays closed and approved;
    nothing reopens; no code/config/test change. **Closure: `tests/f05` 89/89 with zero `not ok` in
    the next QA pass (`B-04-02`), re-verified in the `B-04-01` clone — must close before the Phase 04
    gate.**
  - **`B-04-01` — F01 uncommitted at gate time; commit AUTHORIZED** (`phase-04: planner skeleton,
    workspace links, PLANNER_LIMITS [F01]`; **explicit paths only, never `git add -A`**, so
    `apps/web/.vite/`, `.openidea/` and the pre-existing `.commandcode/taste/taste.md` modification
    stay out). Paths: `packages/planner/{package.json,src/{config,config.test,index,index.test}.ts}`,
    `packages/{shared,fitness}/package.json`, `pnpm-lock.yaml`, `tests/f01/{lib.mjs,
    workspace-contract.test.mjs}`, `tests/phase-02/f01-record-envelope-and-ulid/
    f01-workspace-manifest.test.mjs`, `tests/f04/dependency-contract.test.mjs`,
    `tests/phase-04/vitest.config.ts`, `tests/phase-04/f01-planner-skeleton-and-workspace-links/**`,
    the F01 reports and the PM doc updates. Then QA fresh-clone re-check: clone `git status
    --porcelain` empty before and after; `pnpm install --frozen-lockfile` 0; `pnpm lint` 0;
    `pnpm format:check` 0; `pnpm typecheck` **8** `Done`; `pnpm test` **57 files / 1503 tests** ×4
    `NODE_ENV`; `pnpm build` = pinned baseline; `pnpm test:e2e` 0 (Phase 9 notice); `tests/f01`
    **78/78** (exact flat 4-file `src` set, runtime surface `['PLANNER_LIMITS']`), `tests/f02` 38/38,
    `tests/f03…f07` **398/398** sequential (`--test-concurrency=1`) → Phase 01 **514/514**, in
    particular **`tests/f05` 89/89** (`B-04-02` closure); `tests/phase-02` **265/265** zero `not ok`
    + isolated Vitest **47 / 2371**; isolated Phase 03 **44 / 742** + Phase 03 `node --test`
    **71 suites / 207 tests** zero `not ok`; isolated Phase 04 **5 / 53** ×3. **One clone closes
    `B-04-01` and `B-04-02`; must close before the Phase 04 gate.** *(F02 gate update, DR-54: the
    clone is now expected at the F02 HEAD — use the cumulative `B-04-03` numbers, not the F01-era
    `5 / 53` Phase 04 figure.)*
  - **`B-04-03` — F02 uncommitted at gate time; commit AUTHORIZED** (`phase-04: pace tokens and
    expression parser [F02]`; **explicit paths only, never `git add -A`**): planner
    `src/{pace-token,pace-token.test,expression,expression.test,index,index.test}.ts`,
    `tests/f01/workspace-contract.test.mjs` (planner `src` **4 → 8**), the three
    `tests/phase-04/f01-planner-skeleton-and-workspace-links/*` files (DR-53 B + the DR-54/N-05 edit
    if landed), `tests/phase-04/f02-pace-tokens-and-expressions/**`, the F02 reports and the PM doc
    updates; the DR-54 fix preferably its own commit (`phase-04: AST import detection in F01 QA
    guard [gate]`). Fresh-clone expectations: `pnpm test` **59 files / 1704 tests** ×4 `NODE_ENV`
    (planner **4 / 219**), `tests/f01` **78/78**, `tests/f02` 38/38, `tests/f03…f07` **398/398**
    sequential → Phase 01 **514/514**, `tests/f04` **121/121**, `tests/f05` **89/89**,
    `tests/phase-02` **265/265** + isolated **2371/2371**, Phase 03 isolated **742** + node **207**,
    Phase 04 isolated **11 / 337** (green with the DR-54 fix). One clone closes `B-04-01`,
    `B-04-02` (clone half) and this item.
  - **`B-04-04` — `D-04-F02-1` QA-only AST fix, AUTHORIZED** (DR-54): the F01 import arm scanned raw
    text and false-positived on AC-F02-4's `require("fs")` / `import("fs")` string literals →
    TypeScript-AST import detection over the same exact 8-file set, **stricter**, bite control
    required, naive literal-stripping rejected; closure = F01 phase-04 suite **56/56**, phase-04
    runner green (337 expected, as measured) ×3, `tests/f01` **78/78**, **before the Phase 04 gate**.
  - **DR-52 G forward corrections (no contract change — the per-card enumerations govern):** F02
    Allowed Files "(additive: two entries)" → **three** runtime names (`parsePaceToken`,
    `parseExpression`, `evaluateExpression`; surface 1 → 4); DR-51 B's phase-gate runtime surface
    **8 → 9** names (1 → 4 → 6 → 7 → 7 → 9, F05 adds none); the stale `tests/f01` **77/77** prediction
    in the F02…F06 cards → **78/78**.
  Feature order: F01 skeleton/links → F02 pace tokens + expressions → F03 `parseTemplate` →
  F04 `generatePlan` → F05 built-in `templates/marathon-2day-v1.{json,csv}` + owner snapshot → F06
  `diffPlans` + `rebaselinePlan` → F07 README refresh (`B-03-01`).
- [ ] 3 Fitness model (historical record) — **`awaiting_owner`, phase complete (stopped for owner review)** — branch
  `phase-03-fitness-model` at **`bfc0c0d`** (`phase-03: volume readiness [F06]`), created from
  `integration` after the Phase 02 approval of 2026-12-17 (six Phase 03 commits `59dbb3a` F01 ·
  `377ecd8` F02 · `ee437ba` F03 · `7683733` F04 · `20631fb` F05 · `bfc0c0d` F06): **all six features
  ACCEPT (F01–F05 at rework loop 0, F06 at rework loop 1 round 2, `D-03-F06-1` CLOSED)**, **QA full
  Phase 03 regression PASS, 0 defects, clean clone at `bfc0c0d`**, `phase-report.md` + `phase-gate.md`
  written (**DR-48**), **six backlog items CLOSED** (`B-03-02`, `B-03-04`, `B-03-07`, `B-03-08`,
  `B-03-09`, `B-03-10`), **five open non-blocking** (`B-03-01`, `B-03-03`, `B-03-05`, `B-03-06`,
  `B-03-11`), **`OA-06`** opened for the owner; owner gate **REQUIRED**, **no `OWNER_APPROVED.md`**,
  nothing merged into `integration`, **no milestone tag** (`m1-ready` is only eligible after Phase 11
  owner approval). Regression evidence: clone `git status --porcelain` 0 lines before and after;
  `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm typecheck` **8** `Done`; `pnpm test`
  **56 files / 1486 tests** ×4 `NODE_ENV` (`packages/fitness` **8 / 347**); `pnpm format:check` 0;
  `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip
  108.18 kB, precache 7 entries / 347.71 KiB); `pnpm test:e2e` 0 (Phase 9 notice);
  `wrangler deploy --dry-run` 0 (**no deploy, no secret command**); `tests/f01` **77/77** (exact flat
  **16**-file `src` set, 8 runtime names), `tests/f02` 38/38, `tests/f03…f07` **398/398** sequential
  (Phase 01 total **513/513**); Phase 02 `node --test` **264/264** ×3 with zero `not ok` + isolated
  Phase 02 Vitest **47 files / 2371 tests** ×3 (+ production); Phase 03 `node --test` **71 suites /
  207 tests** ×3 with zero `not ok` + isolated Phase 03 Vitest **44 files / 742 tests** ×3 (+
  production); `pnpm exec vitest run packages/fitness/src` 8 / 347; **95 independent spec-derived
  probe assertions / 0 failures** across four host timezones and four `NODE_ENV` values (owner
  example **`ambitious`** at `neededRate` 0.27265; Appendix C rows exact/within tolerance — VDOT
  Δ 0.0048 / 0.0043, times Δ 0 s, paces 0/0/0/0/+1/+1 inside ±2 s/km, B-goal marathon column Δ 0 s);
  regression notes N-R-01…N-R-10 ruled (**N-R-01 fixed at this gate** — DR-46, DR-47 and DR-48
  written in `decisions.md`). Historical phase record below: `docs/reports/phase-03/plan.md` +
  `state.md` + **six feature cards** written (F01 skeleton/`FITNESS_CONFIG`/`vdotFromResult`,
  F02 `equivalentTime`, F03 `trainingPaces`, F04 `selectBaselineVdot` + `smoothVdot`,
  F05 `feasibility`, F06 `volumeReadiness`); **F01 ACCEPT at rework loop 0**
  (`features/F01-package-skeleton-and-vdot-gate.md`; QA **PASS WITH NOTES**, 0/0/0, 9/9 ACs,
  19/19 mutants, Phase 3 QA **99** Vitest ×3 isolated + **39** `node --test`, `tests/f01`
  **77/77**, `pnpm test` **51 files / 1190 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`,
  build = pinned baseline, `packages/fitness/src` = exactly **6** files, dependency-free;
  **committed at `59dbb3a`**, fresh-clone re-check outstanding) and **F02 ACCEPT at rework loop 0**
  (`features/F02-equivalent-time-gate.md`; QA **PASS WITH NOTES**, 0/0/0, **8/8 ACs**, **21 mutants
  / 20 killed / 1 equivalent**, Appendix C rows 2 + 5 exact (Δ 0 s), 36-cell grid 0 nearest-second
  violations, Phase 3 QA **15 files / 277 tests** ×3 isolated + **66/66** `node --test` ×3,
  `tests/f01` **77/77**, `tests/f01`…`f07` **513/513** with `tests/f03…f07` 398/398 sequential,
  `pnpm test` **52 files / 1247 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, build =
  pinned baseline, `packages/fitness/src` = exactly **8** files);
  **F03 ACCEPT at rework loop 0** (`features/F03-training-paces-gate.md`; QA **PASS WITH NOTES**,
  0 blocker / 0 major / **1 minor `D-03-F03-1` → `B-03-06`**, 8/8 ACs, **10/10 mutants**,
  `trainingPaces(29.7)` = 526 / 443 / 415 / 387 / 356 / 337 ±2 s/km, `trainingPaces(37.9)` exact,
  Phase 3 QA **22 files / 365 tests** ×3 isolated + F03 node **31/31** ×3, `tests/f01` **77/77**,
  `pnpm test` **53 files / 1275 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, build = pinned
  baseline, `packages/fitness/src` = exactly **10** files);
  **F04 ACCEPT at rework loop 0** (`features/F04-baseline-vdot-gate.md`; QA **PASS WITH NOTES**,
  **0 blocker / 0 major / 0 minor**, **8/8 ACs**, **20/20 mutants**; owner result → `stale` at
  `vdot === vdotFromResult(21097.5, 8542)` within ±0.05 of **29.72**, inclusive 56/57-day window
  edges, 10 000/10 000 property cases vs an independent oracle, 63 date tests with **no rollover**,
  `smoothVdot(30, 33, false)` = **30.9** / `(30, 33, true)` = **33**, deep-frozen immutability,
  8-combination `NODE_ENV` × `TZ` identity; Phase 3 QA **28 files / 494 tests** ×3 isolated + `node
  --test` **131/131** ×3 (F04 **34/34**), zero `not ok`; `tests/f01` **77/77**, `tests/f03…f07`
  436/436 sequential; `pnpm test` **54 files / 1344 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8**
  `Done`, build = pinned baseline, `packages/fitness/src` = exactly **12** files; records **DR-44** —
  the seven confirmed QA-owned pin adaptations, the card arithmetic corrections, the no-`Date`
  integer civil-calendar arithmetic confirmation, notes N1-N3 ruled, `B-03-06` extended,
  `B-03-08` authorized);
  **F05 ACCEPT at rework loop 0** (`features/F05-feasibility-gate.md`; QA **PASS WITH NOTES**,
  **0 blocker / 0 major / 0 minor**, **8/8 ACs**, **20/20 mutants**; the Phase 3 headline — owner
  scenario → `ambitious`, `goalVdot` 37.904316 ±0.05 of 37.90, `neededGain` 8.179544 ±0.1 of 8.18,
  `neededRate` 0.272651 ±0.002 of 0.2727, five rates `[0.1,0.15,0.2,0.25,0.3]`; Appendix C row 8
  marathon column **16 223 / 15 647 / 15 113 / 14 615 / 14 149** (Δ 0 s) and `vdotAfterWeeks`
  32.7248 … 38.7248, half/10K/5K columns Δ 0 s, table independent of the goal; four label
  boundaries on both sides (0.1500000012 → `ambitious` proving the unrounded comparison), negative
  and zero gain → `realistic`, three config overrides, full AC-F05-6 `RangeError` matrix with 1 m /
  200 000 m / 604 800 s accepted, 8-combination `NODE_ENV` × `TZ` identity, purity scan over 14
  files, 10 000 oracle cases; Phase 3 QA **36 files / 594 tests** ×3 isolated (F05 **8 / 100**) +
  `node --test` **169/169** ×3 (F05 **38/38**), zero `not ok`; `tests/f01` **77/77**; `pnpm test`
  **55 files / 1398 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, build = pinned baseline,
  `packages/fitness/src` = exactly **14** files; records **DR-45** — the nine confirmed QA-owned pin
  adaptations (no barrel-line regex edit needed), the F06 card arithmetic/suite-count amendment,
  the assumption rulings (incl. Phase 4 keeps the four ascending prediction distances), notes N1-N3
  ruled, `B-03-06` extended to the four `feasibility.ts` guard sites, `B-03-03` updated,
  `B-03-09` authorized);
  **F06 (`volumeReadiness`, last feature) — ACCEPT at rework loop 1 (round 2)**
  (`features/F06-volume-readiness-gate.md`; QA **PASS WITH NOTES**, **0 blocker / 0 major /
  0 minor**, **`D-03-F06-1` CLOSED**, **8/8 ACs PASS**; `D-03-F06-2` closed in the round-1 QA pass;
  records **DR-46** (round-1 SEND BACK) and **DR-47** (this gate)); rework 1 landed exactly R-01's
  scope in `packages/fitness/src/volume.ts` (249 → 283 lines: guard (a) tolerance-free
  `1 + maxWeeklyIncreasePct / PERCENT_SCALE === 1` with **no `1e-14` literal**, guard (b)
  `!Number.isFinite(peakWeeklyKm / avgWeeklyKm4w)`, guard (c)
  `!Number.isFinite((peakLongRunKm - longestRecentRunKm) / longRunStepKm)`, the final finite-result
  invariant — all `RangeError` naming argument and value; no export/signature/file-set change, no
  `Math.log1p`, no clamp; `src` **16** files, runtime surface **8** names); QA round-2 evidence: the
  **two-sided repro** (the three repro calls returned `Infinity` against the pre-rework mirror, throw
  `RangeError` against the delivered code; QA pin file 8 failed / 9 passed on the mirror → **17/17**),
  finiteness-not-magnitude boundaries (`1e-13` succeeds, `avgWeeklyKm4w` `1e-9` → `peakWeeklyKm`
  `1e9` @10 % → **435** weeks, `longRunStepKm` `1e-9` → **18e9**, `1e308` ratio ok / `1e309` throws),
  a **175**-call valid grid + a **10 000**-case seeded extreme-magnitude sweep with **0** non-finite
  fields, every round-1 value unchanged (owner scenario `toEqual` 9 / 18 weeks, share **0.682**, flag
  true; 8-week case `missingWeeks` 10 with the flag true; AC-F06-4 table; share edges; the 72-test
  invalid-input matrix; determinism + 8-combination `NODE_ENV` × `TZ`; purity/source scans 14/14; the
  10 000 seeded oracle cases), targeted mutation set **7 controls: 6 killed / 1 equivalent (M05)** —
  **no overall F06 mutation score claimed**; F06 QA **8 files / 148 tests** ×3 isolated, Phase 3 QA
  **44 files / 742 tests** ×3 isolated + `node --test` **71 suites / 207 tests** ×3 (**38** F06, zero
  `not ok`), `tests/f01` **77/77**, `tests/f02` 38/38, `tests/f03…f07` **398/398** sequential,
  `tests/phase-02` 2371 + **264/264**, `pnpm test` **56 files / 1486 tests** ×4 `NODE_ENV`
  (`packages/fitness` **8 / 347**), `pnpm typecheck` **8** `Done`, build = pinned baseline; rework
  loop **1**, not blocked; **all six Phase 03 features ACCEPT — phase completion pending (commit F06
  → QA fresh-clone re-check → QA Phase 03 regression → `phase-report.md`/`phase-gate.md` →
  `awaiting_owner`; no owner approval implied, no milestone tag)**;
  decisions **DR-37 … DR-47**; backlog **`B-03-01`** (README drift deferred to Phase 4),
  **`B-03-02`** (F01 commit landed at `59dbb3a`; fresh-clone re-check outstanding), **`B-03-03`**
  (48 h bracket reachability, non-blocking; F05 discharged its B-goal-table expectation),
  **`B-03-04`** (F02 commit + fresh-clone re-check, **AUTHORIZED**, expected numbers in
  `docs/reports/phase-03/state.md`), **`B-03-05`** (build-bearing suites run sequentially,
  non-blocking), **`B-03-06`** (the `Symbol`/`TypeError` class — `D-03-F03-1` plus the
  `baseline.ts` guard sites and the four `feasibility.ts` guard sites, minor, **backlogged not
  reworked**, non-blocking), **`B-03-07`** (F03 → **commit LANDED at `ee437ba`**; fresh-clone
  re-check outstanding), **`B-03-08`** (F04 → **commit LANDED at `7683733`**; fresh-clone re-check
  outstanding) and **`B-03-09`** (F05 commit + fresh-clone re-check, **AUTHORIZED** — one clone
  recommended to close `B-03-02`, `B-03-04`, `B-03-07`, `B-03-08` and `B-03-09`), **`B-03-10`** (F06
  uncommitted, **commit AUTHORIZED at the round-2 ACCEPT gate** — commit + fresh-clone re-check, the
  same clone closing `B-03-02`/`B-03-04`/`B-03-07`/`B-03-08`/`B-03-09`/`B-03-10`) and **`B-03-11`**
  (forward note to the
  Phase 4 `generatePlan` card: seed the starting volume, keep the four constraint inputs
  non-degenerate; non-blocking);
  acceptance = the Appendix C vectors (1 s / 0.05 / 2 s/km) + `ambitious` for the owner +
  deterministic output; the invalidated guards are `tests/f01/workspace-contract.test.mjs`
  (placeholder retirement done in F01; exact `src` set 6 → 8 → 10 → **12** → **14** → 16, **6 → 8 done
  in F02**, **8 → 10 done in F03**, **10 → 12 done in F04**, **12 → 14 done in F05**, **14 → 16 done
  by QA in F06**), the point-in-time
  exact `src`-set and
  runtime-surface pins in
  every earlier `tests/phase-03/fNN-…/**` suite (all named in the F03–F06 cards at the F02 gate,
  **DR-42 D**; F03's suite joined that set for F04, the F04 suite for F05 and the **F05 suite for
  F06 — five earlier suites**, runtime surface 4 → **6** at F04 → **7** at F05 → **8** at F06) and —
  new
  at **DR-41 A** — the **developer-owned** barrel pin `packages/fitness/src/index.test.ts:28`
  (extended **additively** per card; F02 delivered `+5 / −1`, F03 delivered `'trainingPaces'`, F04
  delivered `'selectBaselineVdot'` + `'smoothVdot'`, **F05 delivered `'feasibility'`** — seven
  names); all
  four QA-owned barrel-line regexes are now type-aware (**DR-43 C**, scoping-only — confirmed at
  F04 and again at F05); no dependency, no
  UI, no storage, no network, no secrets.
- **DR-41 (F02 pre-QA, 2026-12-17 — rework loop stays 0):** the round-0 dev report stopped on a PM
  card omission plus two card-vs-math conflicts. **(A)** AUTHORIZED: the developer-owned F01 barrel
  pin gains exactly `'equivalentTime'` (exact `toEqual` array kept → stricter; Allowed Files +
  REQ-F02-8 amended). **(B)** QA-owned pin extensions re-confirmed: exact `src` set **6 → 8**
  (`tests/f01`), `F01_SRC_FILES` **6 → 8** (**expected red at 8 files**, correcting dev Known Gap 5),
  and `f01-barrel.acceptance.test.ts:21` gains the name. **(C)** AC-F02-3 amended: binding criterion
  is **tolerance-free nearest-second optimality** over the 36-cell grid; tolerance bands per distance
  (`≥ 5 000 m` **0.05 unchanged**, `1 000 m` **0.10** — 0.05 is arithmetically unattainable at 1 km
  with whole-second output, §3.2 gradient ≈0.30 VDOT/s at VDOT 50); the vacuous "two combinations
  outside the bracket" clause is retired for the real cases `equivalentTime(30, 1)` /
  `equivalentTime(5, 200_000)`. **(D)** AC-F02-5 amended: the 48 h endpoint is reachable only from
  ≈72.7 km up → asserted at **200 000 m**; `RangeError` at 5 000 m / 42 195 m is correct behaviour.
  **(E)** Forward rule: cards name developer-owned colocated point-in-time pins too — F03…F06 cards
  pre-authorized for their own runtime names. **Discharged by the F02 gate (DR-42):** the edit landed
  exactly (`+5 / −1`), the three QA pins went red → green (56/57 → 57/57, 38/39 → 39/39, 98/99 →
  277/277), `tests/f01` **77/77**.
- **DR-42 (F02 gate, ACCEPT at rework loop 0):** QA **PASS WITH NOTES**, **0 blocker / 0 major / 0
  minor**, **8/8 ACs**, **21 mutants / 20 killed / 1 equivalent (M09)**; the DR-41 A edit and the
  three QA-owned pin adaptations confirmed in writing; DR-41 C/D confirmed as the criteria QA used
  (36-cell grid 0 nearest-second violations, worst 0.07266 at 1 km in the 0.10 band, 0.04311 at
  5 km in the unchanged **0.05** band; 48 h asserted at 200 000 m, `RangeError` at 5 km / 42 195 m
  correct). Notes ruled: **N1** grid-scoped nearest-second optimality confirmed as the contract (the
  mandated half-up time rounding's own limit; module matches the independent 200-step reference on
  all 10 000 seeded cases; no card change) · **N2** M09 an **equivalent** mutant, iteration count
  enforced structurally (single `for`, no early exit) · **N3** QA's own first-run fixture corrections
  accepted, nothing weakened · **N4** **new standing rule — build-bearing earlier-phase suites run
  sequentially** (`--test-concurrency=1`; `tests/f05` alone 15/15, sequential **398/398**, zero
  `not ok`) → **`B-03-05`** · **N5** F02 uncommitted → **`B-03-04`** (commit
  `phase-03: equivalent race times by bisection [F02]`, explicit paths only, + fresh-clone re-check;
  the **F01 commit landed at `59dbb3a`**, so `B-03-02` needs only its re-check and the same clone
  discharges both). **F03–F06 cards amended** (DR-42 D): their QA-owned lines now name every earlier
  `tests/phase-03/**` point-in-time pin (five QA-owned pins at F03: `F01_SRC_FILES` 8 → 10,
  `F02_SRC_FILES` 8 → 10, the two barrel arrays + `trainingPaces`, `tests/f01/workspace-contract`
  8 → 10) plus the pre-authorized developer-owned `index.test.ts` name — the `D-01-F06-1` class
  prevented for F03…F06.
- **DR-43 (F03 gate, ACCEPT at rework loop 0):** QA **PASS WITH NOTES**, **0 blocker / 0 major / 1
  minor `D-03-F03-1`**, **8/8 ACs**, **10/10 mutation controls killed**; `trainingPaces(29.7)` =
  526 / 443 / 415 / 387 / **356** / **337** (deviations 0/0/0/0/+1/+1 vs printed Appendix C row 3,
  all inside ±2 s/km — the mandated half-up rounding), `trainingPaces(37.9)` **exact**, the §3.3b
  composition at 29.72 ±0.05, strict ordering on the grid **and** 10 000 seeded VDOTs, monotonicity,
  the full `RangeError` matrix plus 10 non-number casts and extreme finite VDOTs, `NODE_ENV` × `TZ`
  **8**-combination byte-identity; Phase 3 QA **22 files / 365 tests** ×3 isolated + F03 node
  **31/31** ×3 (F01+F02 66/66), `tests/f01` **77/77**, `tests/f03…f07` 398/398 sequential,
  `tests/phase-02` 264/264, `pnpm test` **53 files / 1275 tests** ×4 `NODE_ENV`, `pnpm typecheck`
  **8** `Done`, build = pinned baseline, `packages/fitness/src` = exactly **10** files. **(A)**
  ACCEPT; **(B)** `D-03-F03-1` (`trainingPaces(Symbol())` → `TypeError`) **backlogged as
  `B-03-06`, not reworked** — outside REQ-F03-5 / AC-F03-6 as written, unreachable through the typed
  `(vdot: number)` signature, fail-closed, and a `paces.ts`-only fix would patch the wrong scope (the
  same hazard is latent in `vdot.ts` / `equivalent-time.ts`); owner the Phase 3 phase-regression card
  / a later hardening card; **(C)** the five QA-owned guard adaptations confirmed in writing (exact
  `src` **8 → 10** in `tests/f01/workspace-contract.test.mjs`; `F01_SRC_FILES` **8 → 10**; the F01
  barrel array gains `trainingPaces` (four names); `F02_SRC_FILES` **8 → 10** incl. `length === 10`;
  the F02 barrel array gains `trainingPaces`) and the **barrel-line regex extension**
  (`(?:type\s+)?`, three QA files) confirmed as **scoping, not weakening** (the card mandates the
  `export type` line; relative-only, `PACKAGE_NAME` and identity pins unchanged) — all four QA
  barrel-line regexes are now type-aware, so F04 needs no regex edit; **(D)** QA's own corrections
  `D-03-F03-2` … `D-03-F03-5` accepted (ICU `TZ` alias with anti-vacuity preserved, the source-scan
  template allowance scoped to `throw new RangeError(...)` with a negative control, the vectors
  negative control, 7 files Prettier-formatted) with nothing lowered; **(E)** notes N1-N6 ruled
  (tiny-VDOT plateau accepted, no minimum-VDOT guard invented; extreme finite VDOTs throw rather than
  clamp; marathon-pace bracket propagation correct; `MARATHON_DISTANCE_M` as a named constant; the
  concurrent Phase 02 property-suite timeouts covered by the isolated-runner rule; 10/10 mutants,
  scratch mirror only); **(F)** **`B-03-07` AUTHORIZED** (F03 commit `phase-03: training paces from
  VDOT [F03]` + QA fresh-clone re-check — one clone recommended, closing `B-03-02`, `B-03-04` and
  `B-03-07`); **`B-03-06`** opened non-blocking. **F03 does not reopen.**
- **DR-44 (F04 gate, ACCEPT at rework loop 0):** QA **PASS WITH NOTES**, **0 blocker / 0 major / 0
  minor**, **8/8 ACs**, **20/20 mutants**; owner result → `stale` at 29.72 ±0.05 with `result` by
  identity, inclusive 56/57-day window, 10 000/10 000 property cases vs an independent oracle, 63
  date tests with no rollover, `smoothVdot(30, 33, false)` = 30.9 / `(30, 33, true)` = 33, 8-combination
  `NODE_ENV` × `TZ` identity, purity scan over 12 files; Phase 3 QA **28 files / 494 tests** ×3
  isolated + `node --test` **131/131** ×3 (F04 **34/34**), `tests/f01` **77/77**, `tests/f03…f07`
  436/436 sequential, `pnpm test` **54 files / 1344 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8**
  `Done`, build = pinned baseline, `packages/fitness/src` = exactly **12** files. **(A)** ACCEPT;
  **(B)** the **seven** QA-owned pin adaptations confirmed in writing (`tests/f01` `src` 10 → 12;
  `F01_`/`F02_`/`F03_SRC_FILES` 10 → 12 incl. `length === 12`; the three earlier barrel arrays 4 → 6
  names; **no barrel-line regex edit needed**) plus the card arithmetic corrections ("five names at
  F04" → six, F05 "six names" → seven); **(C)** the no-`Date` integer civil-calendar arithmetic
  **confirmed** over the card's `Date.UTC` suggestion (years `0…99` remap would break REQ-F04-3's
  `1…9999`), forward rule: no later QA scan may require a `Date.UTC` literal; assumptions 2-8
  confirmed, Known Gap 3 informational; **(D)** notes N1-N3 ruled — **N1** `Symbol`/`TypeError` →
  **`B-03-06` extended** to the two `baseline.ts` guard sites (not reworked), **N2** a future-dated
  result's date is validated before its numbers are ignored **confirmed as the contract**, **N3** →
  **`B-03-08`**; red-first note accepted (implementation pre-existed QA; bite proven by 20/20 mutants
  plus the red-before pin measurement); **(E)** **`B-03-08` AUTHORIZED** (F04 commit `phase-03:
  baseline VDOT selection and smoothing [F04]`, explicit paths only, never `git add -A`; one clone
  recommended, closing `B-03-02`, `B-03-04`, `B-03-07` and `B-03-08`); `B-03-07`'s F03 commit recorded
  as landed at `ee437ba`; `tests/phase-02` guards not re-measured and not invalidated (only
  `packages/fitness/src` changed). **F04 does not reopen; F03/F02/F01 do not reopen.**
- **DR-45 (F05 gate, ACCEPT at rework loop 0):** QA **PASS WITH NOTES**, **0 blocker / 0 major / 0
  minor**, **8/8 ACs**, **20/20 mutants** (scratch mirror only); owner scenario → `ambitious`
  (`goalVdot` 37.904316 ±0.05 of 37.90, `neededGain` 8.179544 ±0.1 of 8.18, `neededRate` 0.272651
  ±0.002 of 0.2727, five rates `[0.1,0.15,0.2,0.25,0.3]`), Appendix C row 8 marathon column **16 223
  / 15 647 / 15 113 / 14 615 / 14 149** (Δ 0 s) and `vdotAfterWeeks` 32.7248 … 38.7248, half/10K/5K
  columns Δ 0 s, table independent of the goal; the four label boundaries on both sides (exactly
  0.15 → `realistic`, 0.1500000012 → `ambitious` — unrounded comparison proven, exactly 0.30 →
  `ambitious`, 0.30001 → `unlikely`, zero gain → `realistic`), negative gain → `realistic`; three
  config overrides change only the label/row count; the full AC-F05-6 `RangeError` matrix with 1 m /
  200 000 m / 604 800 s accepted; **8**-combination `NODE_ENV` × `TZ` identity, purity scan over all
  14 src files, **10 000** seeded property cases against an independent oracle; Phase 3 QA **36
  files / 594 tests** ×3 isolated (F05 **8 / 100**) + `node --test` **169/169** ×3 (**38** F05),
  `tests/f01` **77/77**, `pnpm test` **55 files / 1398 tests** ×4 `NODE_ENV` (`packages/fitness` 7
  files / 259 tests), `pnpm typecheck` **8** `Done`, build = pinned baseline, `packages/fitness/src`
  = exactly **14** files, runtime surface seven names. **(A)** ACCEPT; **(B)** the **nine** QA-owned
  pin adaptations confirmed in writing (`tests/f01/workspace-contract.test.mjs` `src` 12 → 14 —
  56/57 → 57/57; `F01_`/`F02_`/`F03_`/`F04_SRC_FILES` 12 → 14, the f04 suite's `RUNTIME_SURFACE`
  6 → 7, 68/73 → 73/73; the four earlier barrel arrays 6 → 7 names `feasibility`, 22/26 → 26/26; **no
  barrel-line regex edit needed** — DR-43 C held; DR-44 B's predicted F04 pins were exactly the
  reds) and the **F06 card amended** ("seven names at F06" → **eight**; earlier-suite set stated as
  **five**); **(C)** assumptions 1-7 confirmed (module-private `resolveConfig` without widening the
  signature, zero/negative rate short-circuited to `'realistic'`, thresholds/rates/distances only
  from the config with `200_000`/`604_800` as named DR-18 bounds, `predictionDistancesM` read **by
  position** — forward note for Phase 4, `equivalentTime` called without a config argument because
  that is F02's contract, message naming, no extra export); **(D)** notes — **N1** verbatim value
  echo in `RangeError` messages confirmed as the contract → **`B-03-06` extended** to the four
  `feasibility.ts` guard sites (not reworked), **N2** unphysical guard-valid inputs fail closed
  through `equivalentTime`'s `RangeError`, no clamp → **`B-03-03` updated**, **N3** `tests/f01`
  clean-copy timing → `B-03-05` sequential rule, red-first note accepted; **(E)** **`B-03-09`
  AUTHORIZED** (F05 commit `phase-03: feasibility label and B-goal table [F05]`, explicit paths
  only, never `git add -A`, + QA fresh-clone re-check — one clone closes `B-03-02`, `B-03-04`,
  `B-03-07`, `B-03-08` and `B-03-09`); `tests/phase-02` guards not re-measured and not invalidated.
  **F05 does not reopen; F04/F03/F02/F01 do not reopen.** No owner approval implied.

- **DR-46 (F06 gate, SEND BACK at rework loop 1):** QA **PASS WITH NOTES**, **0 blocker / 0 major /
  **1 minor open `D-03-F06-1`** (`D-03-F06-2` CLOSED in QA; mutation controls **not run** — tool
  permission denial, no mutation score claimed). Evidence: owner scenario `toEqual` (9 / 18 weeks,
  `missingWeeks` 0, `ready` true, share **0.682**, both flag fields true), the 8-week case
  (`missingWeeks` 10 **with the flag true**), the AC-F06-4 table, the share edges (30/50 with 0.6
  unflagged; round-before-compare), the 72-test invalid-input matrix (conditional guards accepted
  while flat; script payloads and casts → `RangeError`), determinism + **8**-combination `NODE_ENV` ×
  `TZ` byte-identity, purity/source scans with bite samples, **10 000** seeded oracle cases, barrel
  identity + exact **eight**-name surface, `tsc` probes; Phase 3 QA **43 files / 725 tests** ×3
  isolated (F06 **131**) + `node --test` **71 suites / 207 tests** (**38** F06, zero `not ok`),
  `tests/f01` **77/77**, `tests/phase-02` 2371 Vitest + **264/264**, `pnpm test` **56 files / 1477
  tests** ×4 `NODE_ENV` (`packages/fitness` **8 / 338**), `pnpm typecheck` **8** `Done`, build =
  pinned baseline, `packages/fitness/src` = exactly **16** files. **(A)** **SEND BACK, not
  ACCEPT-with-backlog:** three guard-valid classes return **successfully with `Infinity`** —
  `maxWeeklyIncreasePct` in `(0, ≈1.11e-14]` → `1 + pct/100 === 1` → `Math.log(1) === 0`;
  `avgWeeklyKm4w: Number.MIN_VALUE` → `peakWeeklyKm / avgWeeklyKm4w` overflows; `longRunStepKm:
  Number.MIN_VALUE` → `remainingKm / longRunStepKm` overflows — breaching REQ-F06-8 / AC-F06-6 /
  `volume.ts:110`; accepting would downgrade a stated AC to a note (rule 2), the inputs are inside
  the accepted domain and the failure is **open** (unlike the backlogged `B-03-06` class), and Phase 4
  consumes `missingWeeks` directly. **(B)** Ruling: **fail closed with `RangeError`** (three guards +
  the finite-result invariant) — no clamp/saturation (F05 `B-03-03` precedent, the card's own
  `avgWeeklyKm4w: 0` ruling), no `Math.log1p`/formula rewrite (REQ-F06-3 states the formula
  literally; stop-and-report if preferred), tolerance-free condition `1 + pct/PERCENT_SCALE === 1`
  with **no `1e-14` literal**, no new upper bounds, the two conditional guards unchanged,
  finite-but-huge still accepted (QA's `1e-9 → 1e9` → **435 / 1e9** is the bite proof that the
  boundary is finiteness, not magnitude). **(C)** Allowed Files: `volume.ts`, `volume.test.ts` and
  the dev report's "## Rework 1" section only — no export change (`src` stays **16**, runtime surface
  stays **8**), nothing in `tests/**`, no manifest/lockfile/root-config change. **(D)** Closure:
  two-sided repro pins, the finite-invariant sweep, every previously accepted F06 evidence
  re-measured unchanged, `D-03-F06-1` **CLOSED**, root gates as measured, zero `not ok`. **(E)**
  Accepted in this pass: `D-03-F06-2` CLOSED, the **seven** QA-owned pin adaptations (`src` **14 → 16**
  in `tests/f01/workspace-contract.test.mjs`; five `f0N-package-contract.test.mjs` suites at **16**
  incl. `length`; five barrel arrays **7 → 8** names), the dev-owned `index.test.ts` additive name
  (eight names, exact), note N2 comment-only fix. **(F)** Notes N1-N4/N6 ruled; **N5** →
  **`B-03-11`** (Phase 4 seeds the starting volume and keeps the constraint inputs non-degenerate).
  **(G)** **`B-03-10`** opened — F06 uncommitted and **no commit authorized while SEND BACK**.
  **F06 is not accepted; F01–F05 do not reopen.** No owner approval implied.
- **DR-47 (F06 gate, round 2 — ACCEPT at rework loop 1):** QA **PASS WITH NOTES**, **0 blocker /
  0 major / 0 minor**, **`D-03-F06-1` CLOSED**, **8/8 ACs PASS**. Rework 1 landed exactly R-01's
  scope in `packages/fitness/src/volume.ts` (249 → 283 lines: guard (a) tolerance-free
  `1 + maxWeeklyIncreasePct / PERCENT_SCALE === 1` — **no `1e-14` literal**, guard (b)
  `!Number.isFinite(peakWeeklyKm / avgWeeklyKm4w)`, guard (c)
  `!Number.isFinite((peakLongRunKm - longestRecentRunKm) / longRunStepKm)`, plus the final
  finite-result invariant on both week counts — all `RangeError` naming argument and value; **no
  export / signature / file-set change** (`src` **16**, runtime surface **8** names), no `Math.log1p`,
  no clamp, conditional guards still accept `0`/negative/`Number.MIN_VALUE`/`1e-15` while the target
  is flat, nothing in `tests/**` edited by the developer). QA round 2: the **two-sided repro** (the
  three R-01 calls returned `Infinity` against the pre-rework mirror, throw `RangeError` naming the
  argument + value against the delivered code; QA's new pin file 8 failed / 9 passed on the mirror →
  **17/17** delivered), finiteness-not-magnitude boundaries (`1e-13` succeeds, `avgWeeklyKm4w` `1e-9`
  → `peakWeeklyKm` `1e9` @10 % → **435** weeks, `longRunStepKm` `1e-9` → **18e9**, `1e308` ratio
  succeeds / `1e309` throws), a **175**-call valid grid + a **10 000**-case seeded extreme-magnitude
  sweep with **0** non-finite fields (guard counters 2 801 / 1 797 / 819, 0 unexpected throws), every
  round-1 value unchanged, root gates **as measured** (`pnpm test` **56 files / 1486 tests** ×4
  `NODE_ENV`, `packages/fitness` **8 / 347**, `pnpm typecheck` **8** `Done`, build = pinned baseline,
  `tests/f01` **77/77**, `tests/f02` 38/38, `tests/f03…f07` **398/398** sequential, `tests/phase-02`
  2371 Vitest + **264/264** `node --test`, Phase 3 QA Vitest **44 files / 742 tests** ×3 isolated,
  `node --test` **71 suites / 207 tests** ×3 with **zero `not ok`**). Targeted mutation set **7
  controls: 6 killed / 1 equivalent (M05)** — **no overall F06 mutation score claimed**. Notes
  N7-N12 ruled; QA's new `f06-nonfinite-guard.acceptance.test.ts` (17 tests) accepted and added to
  the commit paths. **`B-03-10` AUTHORIZED** (commit `phase-03: volume readiness [F06]`, explicit
  paths only, never `git add -A`, + QA fresh-clone re-check closing `B-03-02`/`B-03-04`/`B-03-07`/
  `B-03-08`/`B-03-09`/`B-03-10`), then **Phase 03 completion** (QA regression, `phase-report.md`,
  `phase-gate.md`, `awaiting_owner`). **All six Phase 03 features ACCEPT; none reopens; no owner
  approval implied; no milestone tag.**

- [x] 4 Planner
- [x] 5 Local DB + review tables — **approved by the owner 2026-12-22**
  (`docs/reports/phase-05/OWNER_APPROVED.md`, "Approved. Apply faster execution rules to Phase 6…",
  authorized phase 06). Branch `phase-05-local-database` at **`a959b4c`** (2026-12-21 → 2026-12-22; three
  commits `3f1a117` F01 · `cdef174` F02 · `a959b4c` F03; range **92 files, `+19 300/−148`**; **4 h
  active-time target EXCEEDED** — measured span **15 h 07 min**, recorded not hidden): F01 Dexie schema + `LocalAdapter` over the nine base
  collections → F02 five review tables + v1→v2 migration registry + `navigator.storage.persist()`
  helper and minimal Settings banner → F03 FileExport (export all 14 collections with
  `schemaVersion` + checksum, validated import with dry-run summary, corrupt/mismatched reject
  with no data change, export→empty→import equality). **F01 ACCEPT at rework loop 0**
  (`DR-70`; QA **PASS WITH NOTES**, 0 blocker / 0 major / 1 minor, **AC-F01-1 … AC-F01-15 PASS**;
  QA suite **9 / 169**, scan **35/35**, `tests/f01` **78/78**, `tests/f04` **122/122**, phase-02
  node **35/35** + isolated vitest **47 / 2372 ×3**, `packages/storage` **113/113**, root
  `pnpm test` **67 / 2013**, typecheck **8** `Done`, lint/format 0, build = pinned baseline,
  clean-copy guard **13/13**; `src` **14** files, barrel **11** names; commit authorized
  `phase-05: Dexie schema and local adapter over the nine base collections [F01]`, explicit paths
  only). `D-05-F01-01` → **`B-05-01`** (owner F03, not a rework); `B-05-02`/`B-05-03`/`B-05-04`
  opened non-blocking. **F02 ACCEPT at rework loop 0** (`DR-71`; QA **PASS WITH NOTES**, 0 blocker /
  0 major / 1 minor, **AC-F02-1 … AC-F02-12 PASS**; QA runner **19 / 399**, `f02-source-scan`
  **47/47**, `f02-persist-banner` **24/24**, `packages/storage` **138/138**, root `pnpm test`
  **68 / 2063** ×4 `NODE_ENV`, `tests/f01` 58/58, `tests/f03` 76/76, `tests/f06` 56/56, phase-02
  node **268/268** + isolated vitest **47 / 2372**, build **348.71 kB** │ gzip **108.40 kB** =
  re-pinned baseline; five review tables + `STORAGE_SCHEMA_VERSION` **2** with a genuine v1→v2
  upgrade proof + persist helper + one `role="status"` banner; `src` **14** files, barrel **12**
  names; commit authorized `phase-05: review tables, v1→v2 migration registry, persist helper [F02]`,
  explicit paths only). `D-05-F02-01` → **`B-05-05`** (owner Phase 09 Settings UI, not a rework);
  **`B-05-02` CLOSED** (four-`NODE_ENV` matrix measured); `B-05-03`/`B-05-04` unchanged.
  **F03 ACCEPT at rework loop 0** (`DR-72`; QA **PASS WITH NOTES**, 0 blocker / 0 major / 2 minor,
  **AC-F03-1 … AC-F03-12 PASS**; phase-05 runner **29 / 553** ×2, phase-05 `node --test`
  **148/148** ×2, `packages/storage` **8 / 169**, root `pnpm test` **69 / 2094**, `tests/f01` 78/78,
  `tests/f04` whole **122/122**, `tests/f03`/`f06`/`f07` green, phase-02 node **269/269** + isolated
  vitest **47 / 2372**, build = `DR-71` baseline unchanged; FileExport over all 14 collections with
  `sha256:` checksum, fail-closed validated import, dry-run, all-or-nothing apply, round-trip
  equality; `src` **16** files, barrel **16** names). `D-05-F03-01` → **`B-05-06`** (F06 root-commands
  aggregate flake, QA-owned watch item); `D-05-F03-02` **CLOSED QA-only**; **`B-05-01` CLOSED**;
  `B-05-07` = F03 commit **landed at `a959b4c`** + single phase-end clone (see the completion record
  below).
  **All three Phase 05 features ACCEPT (F01, F02, F03 — each at rework loop 0)**. **Phase 05
  completion (`DR-73`, 2026-12-22): QA full regression PASS WITH NOTES, 0 product defects**, fresh
  clone **outside** the repo at **`a959b4c`** — clone clean before/after every command, commit leak
  check 0, install 0 (`Done in 536ms`), lint 0, format 0, `pnpm typecheck` **8** `Done`, `pnpm test`
  **69 files / 2094 tests** ×4 `NODE_ENV`, `pnpm build` = `DR-71` baseline unchanged (348.71 kB │ gzip
  108.40 kB, precache 7 / 348.36 KiB), `test:e2e` 0, wrangler dry-run 0 (no deploy, no secret),
  `tests/f01` **78/78** (exact flat **16**-file storage `src`, **16**-name surface), f02 38, f03 76,
  f04 **whole 122/122**, f05 89, f06 56, f07 56 → **515/515** sequential zero `not ok`; phase-02 node
  **269/269** + isolated **47 / 2372** (3 of 4 runs); phase-03 node **207/207** + isolated **44 / 742**;
  phase-04 isolated **48 / 1100** (2 of 3 runs); phase-05 isolated **29 / 553** ×3 + `node --test`
  **148/148** ×2; `packages/storage` **8 / 169**; probe **15/15 ×3**. **2 minor QA-owned runner flakes
  → backlog, no product defect:** `D-05-R-01` → **`B-05-08`** (phase-02 runner 5 s default timeout,
  slowest test 3 444 ms), `D-05-R-02` → **`B-05-09`** (phase-04 runner load flake, arms green
  standalone 17/17 and 8/8) — nothing retried until green, no timeout raised, no assertion changed.
  **`B-05-07` CLOSED** (single phase-end clone); `B-05-01`/`B-05-02` closed and re-verified; open
  non-blocking: `B-05-03`, `B-05-04` (watch), `B-05-05` (**Phase 09**), `B-05-06`, `B-05-08`,
  `B-05-09`. **`OA-08` opened** for **DR-65 … DR-73** incl. escalation **`E-05-01`/`DR-68`**
  (recommended default **B**), `B-05-05` and the **time overrun**. `phase-report.md` + `phase-gate.md`
  written (**DR-73**); state **`awaiting_owner`**. **Next: STOP — owner review of Phase 05** (owner
  gate **REQUIRED**); only the owner writes `OWNER_APPROVED.md` (`Authorized next phase: 06`), after
  which the orchestrator merges into `integration` (**no milestone tag**; `m1-ready` only after
  Phase 11). **Owner review is done: approved 2026-12-22** ("Approved. Apply faster execution rules to
  Phase 6…"), which also answers `OA-08`; the orchestrator merges `phase-05-local-database` into
  `integration` with no milestone tag. Phase 05 is closed; Phase 06 is complete and `awaiting_owner`
  (see below).
- [x] 6 Activity import + backfill — **approved by the owner 2026-12-22**
  (`docs/reports/phase-06/OWNER_APPROVED.md`, "Approved. Continue to next phase. Keep the faster execution
  rules.", `Authorized next phase: 07`; merged into `integration` by the orchestrator, **no milestone tag**).
  Phase record — branch `phase-06-activity-import` at **`baecac0`** (features at `91ad39b`; commits
  `f9db360` F01 · `d34a271` F02 · `2d829d1` F03 · `91ad39b` F04 = **125 files, `+26 895/−29`**, plus the QA
  re-pin commit, 12 `tests/**` files, `+348/−48`). **4/4 feature gates ACCEPT** (F01, F03, F04 at rework
  loop 0; **F02 at rework loop 1 round 2**, the phase's single budgeted rework, spent and closed),
  **0 blocker / 0 major / 0 product defects**; **all 14 Phase 6 acceptance criteria PASS** (manual entry;
  FIT/GPX/TCX parsers with the 1 % band and the 10 MiB gate; worker + editable preview + save; SHA-256 +
  ±300 s/5 % duplicate refusal; same-local-date matching with the 70 %/30 % thresholds; `missed` on open
  derived not persisted; backfill; **no Strava / no network / no new server surface**; 375 px + offline;
  untrusted-input handling; privacy). **QA Phase 01–06 regression PASS WITH NOTES** — one guard re-pin pass
  (12 files, exact/additive) closing the `N-3`/`N-4` debt plus 10 assertions the enumeration had missed
  (`D-06-R-01`/`-02`; `D-06-R-03` = the `B-06-03` knock-on), root `pnpm test` **90 files / 2352 tests** ×4
  `NODE_ENV`, `pnpm typecheck` **8** `Done`, lint/format/build 0, **1196 `node --test` assertions with zero
  `not ok`** (Phase 01 **515**: 78/38/76/122/89/56/56 + phase-02…06 **681**: 269/207/148/57), runners
  `2372 / 742 / 1100 / 553 / 142`, one fresh clone outside the repo, build re-pinned once (worker
  **362.21 kB**, CSS **8.41 kB**, main **551.86 kB** │ gzip 174.29, precache **8 / 901.53 KiB**).
  **Closed 7:** `B-06-15` (QA re-pin committed — the only gate blocker), `B-06-03`, `B-06-04`, `B-06-08`,
  `B-06-09`, `B-06-13`, `B-06-12`. **Open non-blocking 6:** `B-06-05`, `B-06-07`, `B-06-10`,
  **`B-06-11`** (Phase 9 e2e + note-render pin), `B-06-14`, `B-06-16`. **DR-74 … DR-82** (**DR-82** = the
  phase gate); `phase-report.md` + `phase-gate.md` written; state **`awaiting_owner`**; **`OA-09`** opened
  for the owner (accept/override DR-74 … DR-82, acknowledge the six open items and the time-log result).
  **Time: 4 h target NOT CERTIFIABLE** — measured span `2026-12-22 10:53:39` → `13:47:43` = **2 h 54 min
  04 s** with the phase-end tail uninstrumented and active minutes on only 2 of 7 checkpoints (recorded,
  not hidden). **Next: STOP — owner review of Phase 06**; only the owner writes
  `docs/reports/phase-06/OWNER_APPROVED.md` (`Authorized next phase: 07`), after which the orchestrator
  merges into `integration` (**no milestone tag**; `m1-ready` only after Phase 11) and `/phase 7` becomes
  allowed. **No `OWNER_APPROVED.md`, nothing merged, no tag, no deploy or secret command; no code, test,
  config or git write by PM.** Historical phase-start record below — branch
  `phase-06-activity-import`, created from `integration` after the Phase 05 owner approval. Artifacts:
  `docs/reports/phase-06/plan.md`, `state.md` (**all four features ACCEPT**, rework loop 1 spent and closed
  on F02, phase end in progress, not blocked),
  four cards `features/F01-activity-write-path-and-duplicates.md`, `F02-fit-gpx-tcx-parsers.md`,
  `F03-worker-upload-preview-save.md`, `F04-manual-entry-matching-and-backfill.md`; records **DR-74**
  (dependencies `fit-file-parser` + `fast-xml-parser` runtime in `apps/web`, `@coach/shared` +
  `@coach/storage` `workspace:*` links, `packages/storage` one additive `exports` key, lockfile once in
  F01; pure parse modules + thin worker adapter + injected services so no Worker/IndexedDB in unit
  tests), **DR-75** (contract defaults: duplicate `±300 s` + `5 %`; `< 30 %` → missed; same-day
  summation; status derived on read; backfill no lower bound, > 5 min future rejected; timezone;
  device laps → 1 km splits → `[]`; cadence spm; rounding; UI on `/plan`), **DR-76** (test layout +
  caps ≤50 Vitest / ≤15 node guards per feature, no mutation, no per-feature clone, one guard re-pin
  pass, one regression, one clone). Execution rules `docs/reports/phase-06/execution-rules.md`.
  Feature order F01 write path/duplicates → F02 parsers → F03 worker + upload/preview/save UI → F04
  manual entry + matching/backfill. Out of scope: Strava (Phase 15), `packages/shared/**` and
  `packages/storage/src/**` changes, persisted session status, route/nav expansion, network/server data.
  **F01 ACCEPT at rework loop 0** (`features/F01-activity-write-path-and-duplicates-gate.md`,
  2026-12-22): QA **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, AC-F01-1 … AC-F01-10 PASS;
  QA suite **28/28** ×2 + `TZ=UTC`/`TZ=Pacific/Kiritimati` 28/28, F01 guards **11/11** ×2,
  `tests/f01/workspace-contract` **58/58**, `tests/f04/dependency-contract` **9/9**; lint 0,
  `pnpm typecheck` **8** `Done`, `pnpm test` **74 files / 2134 tests** ×2 `NODE_ENV`, format 0,
  build 0 (CSS **7.40 kB** new measured baseline, JS 348.71 kB │ gzip 108.40 kB = DR-71 baseline).
  Both QA-found items were **QA-owned** (`D-06-F01-1` case-less digest fixture, `D-06-F01-2` source-scan
  call-site detector), found and fixed in the verify pass → `B-06-01`/`B-06-02`; no rework consumed.
  Ratified as card clarifications/defaults: `parseActivityDraft` extra export, `deriveLocalDate`
  rejecting a bare UTC offset (`RangeError`), `elapsedTimeS: null` draft → absent record field. Rulings:
  DR-76 cap counts guard **files** (2 ≤ 6), the stale phase-02 F01 manifest pin stays stale to the
  phase-end pass (`B-06-03`). Commit AUTHORIZED (explicit paths only) → `B-06-04`; no per-feature clone
  (DR-76 item 5). **F02 ACCEPT at rework loop 1 (round 2, 2026-12-22** —
  `features/F02-fit-gpx-tcx-parsers-gate.md` §Round 2, **DR-79**; round-1 SEND BACK `DR-78` superseded):
  QA **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor `D-06-F02-4`**, **AC-F02-1 … AC-F02-11 all
  PASS**; the four round-1 red tests flipped PASS **unedited** (QA files hash-pinned, mtimes predate the
  rework edits), caps unchanged (40 Vitest / 4 guard files / 19 assertions), root gauntlet green
  (`pnpm test` **82 files / 2251 tests** ×2 `NODE_ENV`, typecheck **8** `Done`, lint/install/format 0,
  build = DR-77 baseline → **no re-pin at F02**). Rework audit (QA): Allowed Files only, no new file/
  dependency/`any`/public surface beyond the authorised `hasForbiddenDeclaration`. **`D-06-F02-1`,
  `D-06-F02-3` (major) and `D-06-F02-2` (minor) CLOSED** (malformed/truncated XML → `corrupt` with nothing
  returned, 810-cut sweep zero silent imports; DOCTYPE/ENTITY → `corrupt` before the root sniff;
  `TCX_NS3_HR` → `avgHr 152`/`maxHr 152`). New minor **`D-06-F02-4`** (1-4-byte cut / partial root name →
  `unsupported-format`) → **`B-06-07`**, backlog, fail-closed and message-only, no AC change.
  **F02 commit AUTHORIZED → `B-06-08`** (explicit paths only, never `git add -A`); `B-06-06` superseded.
  Only budgeted rework, spent and closed — not blocked. **F03 ACCEPT at rework loop 0** (2026-12-22 —
  `features/F03-worker-upload-preview-save-gate.md`, **DR-80**): QA **PASS WITH NOTES**, **0 blocker / 0
  major / 0 minor**, **AC-F03-1 … AC-F03-12 all PASS**; F03 QA suite **34/34** (×5 after the fixes),
  guards **12/12** zero `not ok` (×4), Phase 06 runner **21 files / 102 tests**, `tests/f01` 78/78,
  `tests/f02` 38/38, `tests/f07` 56/56; gauntlet install 0, lint 0, typecheck **8** `Done`, `pnpm test`
  **86 files / 2295 tests** ×2 `NODE_ENV`, format 0, build 0 (worker chunk 362.21 kB, CSS 8.01 kB, main
  540.90 kB, precache 8 / 890.45 KiB — phase-end re-pin); caps held (34/34 Vitest, 2 guard files / 12
  assertions); the three items QA found were its own assets, fixed in-pass (`QA-06-F03-1`…`3`), no rework.
  Note rulings: **N-1 AS-IS** (`B-06-10` ≤ 5 m preview round-trip), **N-2 CARRIED DEBT** (`B-06-11`,
  Phase 9 e2e owns the real route save path), **N-3** bundle re-pin at phase end, **N-4 DEFERRED AND
  BINDING** (pre-existing stale pins `tests/f03/package-contract` 2, `tests/f03/source-guards` 2,
  `tests/f04/source-guards` 2, `tests/f05` 1, `tests/f06` 1 + `B-06-03` must be green with zero `not ok`
  before the Phase 06 gate), **N-5 AS-IS** (`B-06-12`). **F03 commit AUTHORIZED → `B-06-09`** (explicit
  paths only). Current feature **F04** (manual entry + matching + backfill); `B-06-03`/`B-06-04`/`B-06-08`
  still due before the Phase 06 gate (single phase-end clone + regression, DR-76 item 5).
  **F04 ACCEPT at rework loop 0** (2026-12-22 — `features/F04-manual-entry-matching-and-backfill-gate.md`,
  **DR-81**): QA **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **AC-F04-1 … AC-F04-12 all PASS**;
  F04 QA suite **40/40** (×3), guards **15/15** zero `not ok` (×2), Phase 06 runner **27 files / 142 tests**
  (×3), `vitest --project apps/web` 33 / 456, `tests/f01` 78/78, `tests/f02` 38/38, `tests/f07` 56/56;
  gauntlet install 0, lint 0, typecheck **8** `Done`, `pnpm test` **90 files / 2352 tests** ×2 `NODE_ENV`,
  `pnpm format:check` **0** (was 7 QA-owned untracked files), build 0 (worker 362.21 kB, CSS 8.41 kB, main
  551.86 kB, precache 8 / 901.53 KiB — phase-end re-pin); caps held (40/40 Vitest exactly at the cap, 3
  guard files / 15 assertions). Three QA-owned assets fixed in-pass (`QA-06-F04-1`…`3`, each strictly
  stronger), **no rework consumed**. **`selectPlan` RATIFIED (DR-81 A)**: most recent `updatedAt`, lowest
  `id` on a tie, `null` when empty — one definition shared by the save link and the `PlanPage` derived read,
  `match.ts` unchanged, card updated post-gate, no AC changed. Notes: **N-2 AS-IS with the path carried**
  (note-render pin → `B-06-11`, Phase 9), **N-3 DEFERRED AND BINDING** (`tests/f03/package-contract` 2,
  `tests/f03/source-guards` 2, `tests/f04/source-guards` 2, `tests/f05` 1, `tests/f06` 1, `B-06-03` and the
  new `match.ts` type-only import — green with zero `not ok` before the Phase 06 gate), **N-4** bundle
  re-pin at phase end, **N-5 CAP HELD at 40/40** (no seeded sweep → `B-06-14`), **N-6** dev-owned test audit
  accepted, **N-7 AS-IS** (DR-75 item 6). **F04 commit AUTHORIZED → `B-06-13`** (explicit paths only); new
  `B-06-14`; `B-06-11` extended. **All four features accepted** — next: the one QA guard re-pin pass, the
  bundle re-pin, the four commits (`B-06-04`/`B-06-08`/`B-06-09`/`B-06-13`), **one** full Phase 01–06
  regression + **one** fresh clone, then PM closeout and `state.md` → `awaiting_owner`; **no
  `OWNER_APPROVED.md`, nothing merged, no tag.**
- [ ] 7 Run review UI + strength UI — **COMPLETE, `awaiting_owner` (2026-12-23), owner gate REQUIRED
  (`DR-94`, `OA-10`); branch `phase-07-reviews` at HEAD `aa7a82e` (`phase-07: cross-phase guard re-pins
  [gate]`); 4/4 features ACCEPT at rework loop 0** (F01 `c8beae6`, F02 `c88d96f`, F03 `2ed6803`, F04
  `d3cc381`; range `689cb74..d3cc381` = 121 files, +31 057/−23), rework budget unspent, not blocked, no
  escalation open.** Delivered in `apps/web` only — `src/reviews/**` (data seam, draft, pending, single
  chrome translation file, run review flow, strength templates A/B/C + session + effort, after-session
  review, next-morning follow-up, history + inline-SVG progress chart, shared components) plus
  `routes/{HomePage.tsx,ReviewsPage.tsx}`; **no `packages/**`, `apps/api`, `db/`, `templates/`, `scripts/`,
  `apps/web/package.json`, root manifest or lockfile change** (measured 0); **7B + 7C only** (7A was
  already delivered by DR-03; **no 7D** — Phase 8 — and **no 7E** — Phase 9). **QA full Phase 01–07
  regression PASS WITH NOTES** (`docs/reports/phase-07/phase-regression-report.md`): **0 blocker / 0 major
  / 0 production defects**, **1 minor QA-owned guard-debt defect `D-07-R-01` closed in the pass**; the
  **one** permitted guard re-pin pass (5 `tests/**` files, `+30/−6`, exact/additive/stricter — `B-07-14`
  zod allowlist 3 → 4 paths, `tests/f06/node-env-invariance` `EXPECTED_CASES` 10 → 15,
  `tests/phase-05/f01|f02|f03` source scans) is **committed at `aa7a82e`** (`B-07-15` CLOSED), so branch
  HEAD is the state measured green. Measured (working tree + **one fresh clone** outside the repo,
  `git status --porcelain` 0 lines): install/lint/format/`test:e2e` 0, `typecheck` **8** `Done`, `pnpm
  test` **112 files / 2607 tests in all four `NODE_ENV` values** (unset/development/test/production),
  `build` 0 (worker 362.21 kB, CSS 9.14 kB │ gzip 2.71, main 624.70 kB │ gzip 194.20, precache 8 /
  **973.39 KiB** → `B-07-09`), guards `tests/f01…f07` **515** (78/38/76/122/89/56/56) + `tests/phase-02…07`
  **743** (269/207/148/57/62) = **1258 `node --test` assertions, zero `not ok`**, isolated runners
  phase-02 **2372** / phase-03 **742** / phase-04 **1100** / phase-05 **553** / phase-06 **142** /
  phase-07 **184**. **All 16 Phase 7 acceptance rows PASS**: 7B run review (≤ 6 taps, details, pain block,
  skipped), drafts/restore/edit, pending derivation + Home card/badge/late label/7-day window, 7C strength
  (templates, sets, prefill, skip, effort bounds, interaction count 27 ≤ 40), after-session review,
  follow-up matrix (0 h / next local day / 72 h), history + inline-SVG chart, **375 px / 44 px / keyboard /
  no colour-only**, one translation source, **no network, no AI, no new dependency, no route/nav change**.
  **CLOSED:** `B-07-15`, `B-07-14`, `B-07-09`, clone halves of `B-07-04`/`B-07-08`/`B-07-12`/`B-07-13`;
  `B-07-10`/`B-07-11` re-verified CLOSED; `D-07-F03-1` and `D-07-R-01` closed. **Open, non-blocking:**
  `B-07-01` (noon anchor — Phase 9/10), `B-07-02` (**Phase 9** real-browser e2e), `B-07-03` (Phase 11),
  `B-07-05`, `B-07-06` (Phase 9/10), `B-07-07` (**Phase 9** — `HomePage.tsx:78` render-body services,
  `DR-93` A). Time: measured wall span `2026-12-22 17:42:45` → `2026-12-23 12:06:32` (+07:00) = **18 h
  23 min 47 s** incl. an unattended overnight gap (logged span 17 h 37 min 14 s); phase-end tail
  uninstrumented; **0 of 13 pre-closeout rows carry active minutes** → the 4 h active target is **not certifiable**, no
  smaller figure claimed. **Next: STOP — owner review of Phase 07** (`awaiting_owner`; `OA-10`); only the
  owner writes `docs/reports/phase-07/OWNER_APPROVED.md` (`Authorized next phase: 08`). **No
  `OWNER_APPROVED.md`, nothing merged, no tag, no deploy or secret command; PM made no code, test, config
  or git write.**
- *(Superseded — Phase 07 F04 gate, DR-93; kept as history.)* [ ] 7 Run review UI + strength UI — **`in_progress` (2026-12-23), **all four features ACCEPT at rework loop
  0** (F01, F02, F03, F04), no feature in progress, rework loop 0 (phase budget unspent), not blocked, no
  escalation open.** F04 gate (`docs/reports/phase-07/features/F04-strength-review-followup-gate.md`,
  **DR-93**): QA **PASS WITH NOTES**, **0 production defects**, **0 blocker / 0 major / 0 minor**,
  **AC-F04-1 … AC-F04-9 all PASS**; F04 Vitest **38/38 ×2** (7 files, cap 50), F04 guards **18/18 ×2**,
  phase-07 runner **31 files / 184 tests** (F01+F02 97, F03 49, F04 38), F03 guards 16/16 ×2,
  `tests/f03/routes` 22/22 ×2, DR-89 A guard **21/21 ×2 unedited**; root `pnpm lint` **0**, `typecheck`
  **8** `Done`, `pnpm test` **112 files / 2607 tests** ×2 `NODE_ENV`, `format:check` **0**, `build` 0
  (precache 8 / **973.39 KiB** → `B-07-09`). QA fixed one harness defect of its own (`f04-dom.tsx` missing
  `expect` import) without weakening an assertion; only the two pre-authorized pins were executed (F03
  module list 4 → 9 additive, `deepEqual` kept; the `/reviews` arm only of `tests/f03/routes.test.mjs`).
  `B-07-10` (`D-07-F03-1`, DR-92 A) and `B-07-11` **CLOSED**. **`B-07-07`** (`HomePage.tsx:78` services in the
  render body) **→ backlog, owner Phase 9** (third skip; the fault is the PM card — a bound item must name
  its file in Allowed Files; no AC fails, phase-end pass stays pins + regression + clone). Pre-existing
  **`tests/f03/source-guards.test.mjs:370`** zod-allowlist failure on F01's `draft.ts` → the single
  phase-end re-pin pass (`B-07-14`, exact additive path, `deepStrictEqual` kept, green before the Phase 07
  gate; PM-owned omission). Dev recorded defaults 1-7 accepted as recorded. **F04 commit AUTHORIZED →
  `B-07-13`** (explicit paths only, never `git add -A`); F01 `c8beae6`, F02 `c88d96f`, F03 `2ed6803`
  landed. **Next: commit F04, then the single DR-88 phase-end pass** — one guard re-pin pass (incl.
  `B-07-14`, `B-07-09`), one full Phase 01–07 regression, one fresh clone (F01–F04 clone re-checks ride on
  it), then the PM phase-end report and the owner gate; **no `OWNER_APPROVED.md`, nothing merged, no tag.**
- *(Superseded — Phase 07 F03 gate, DR-92; kept as history.)* [ ] 7 Run review UI + strength UI — **`in_progress` (2026-12-23), **F01, F02 and F03 ACCEPT at rework loop
  0**, current feature **F04**, rework loop 0 (phase budget unspent), not blocked, no escalation open.** F03
  gate (`docs/reports/phase-07/features/F03-strength-logging-gate.md`, **DR-92**): QA **PASS WITH NOTES**,
  **0 blocker / 0 major / 1 minor `D-07-F03-1`**, **AC-F03-1 … AC-F03-11 all PASS**; F03 Vitest **49/49 ×2**
  (11 files, cap 50), F03 guards **16/16 ×2** (1 file), F01 suite 49/49, F01+F02 97/97, `apps/web`
  reviews+routes **21 files / 278 tests**, DR-89 A guard **21/21 unedited** (`sessionForm.ts` adds no second
  zod importer), F02 guards **12/12 ×2** after QA's one DR-88 pre-authorized additive pin
  (`f02-source-pins.test.mjs` + `'strength'`, `assert.deepEqual` kept); root `pnpm lint` **0**, `typecheck`
  **8** `Done`, `pnpm test` **107 files / 2580 tests** ×2 `NODE_ENV`, `format:check` **0**, `build` 0
  (precache 8 / 956.11 KiB — `B-07-09`). QA edited only its own tests (one pin) and its report; dev's one
  reported stale pin closed by it. **`D-07-F03-1` (minor) — stale `/reviews` intro copy**
  (`REVIEW_UI_EN.reviewsPage.strengthPending` "Strength reviews arrive in a later phase.",
  `translation.ts:188`, rendered at `ReviewsPage.tsx:52`, pinned at `pages.test.tsx:214` + its shared
  `/later phase/` arm, indirectly keeping `tests/f03/routes.test.mjs:165-176` green): **ruled FIX AT F04,
  BOUND — not backlog-only, not phase-end-only** → **`B-07-10`** (DR-92 A): F04 removes the `<p>` and the key
  (single named exception to DR-89 C; any replacement is a new accurate additive key), re-pins
  `pages.test.tsx` (`ReviewsPage` `paragraphs` 2 → 1 + the `/later phase/` arm scoped so `/` keeps
  `HomePage.tsx:108`) and tightens its `:215` `textContent` arm to a positive `href` assertion →
  **`B-07-11`**; F04 QA re-pins only the `/reviews` arm of `tests/f03/routes.test.mjs` (DR-88
  pre-authorization, before → after diff); **AC-F04-9** added to the F04 card; no F03 REQ/AC moves and
  F03's 49/49 suite stays green unedited. QA notes N-3 (save split — F03 stages, F04 owns the new-record
  write), N-4, N-5 accepted; dev Known Gap 4 and all dev recorded defaults accepted as recorded.
  **`B-07-12` — F03 commit AUTHORIZED** (`phase-07: strength session logging [F03]`, explicit paths only,
  never `git add -A`); **F01 `c8beae6` / F02 `c88d96f` commits landed** (commit half of `B-07-04`/`B-07-08`
  discharged). **Next: commit F03, then F04 (7C after-session review, next-morning follow-up, previous
  values + progress chart) while QA authors `tests/phase-07/f04-strength-review-followup/**`.** F04 carries
  three bound items: `B-07-10` (DR-92 A / AC-F04-9), `B-07-11`, `B-07-07` (DR-91 B). DR-88 phase-end items
  still owed (one re-pin pass, one full Phase 01–07 regression, one fresh clone). No code, test, config or
  git write by PM; nothing merged, no tag.
- *(Superseded — Phase 07 F02 gate, DR-91; kept as history.)* [ ] 7 Run review UI + strength UI — **`in_progress` (2026-12-23), **F01 and F02 ACCEPT at rework loop 0**,
  current feature **F03**, rework loop 0 (phase budget unspent), not blocked, no escalation open.** F02 gate
  (`docs/reports/phase-07/features/F02-run-review-gate.md`, **DR-91**): QA **PASS**, **0 blocker / 0 major / 0
  minor**, **AC-F02-1 … AC-F02-12 all PASS**; F02 Vitest **48/48 ×2** (cap 50), F02 guards **12/12 ×2** (1
  file), F01 suite 49/49, combined guards 28/28, DR-89 A guard 21/21 unedited; root `pnpm lint` **0**,
  `typecheck` **8** `Done`, `pnpm test` **103 files / 2532 tests** ×2 `NODE_ENV`, `format:check` **0**, `build`
  0 (precache 8 / 937.39 KiB). The 2 dev-reported failures were QA-owned (AC-F02-5 stored ids vs labels;
  `createFakeReviewStore.saveDraft` upsert) and fixed by QA — no assertion weakened, no production change.
  Recorded defaults: felt-strength accessible name = the shared `REVIEW_TRANSLATION_EN` label only;
  closed-window `?review=` guard. **`B-07-07` NOT closed — re-bound to F04** (`HomePage.tsx:78` render-body
  `getBrowserReviewServices()`; F02 skipped it under DR-90 C). **`B-07-08` — F02 commit AUTHORIZED**
  (`phase-07: run review flow on /reviews [F02]`, explicit paths only, never `git add -A`); `B-07-09` bundle
  baseline move → phase-end re-pin pass. **Next: commit F02, then F03 (7C strength session logging) while QA
  authors `tests/phase-07/f03-strength-logging/**`.** DR-88 phase-end items still owed (one re-pin pass, one
  Phase 01–07 regression, one fresh clone). No code, test, config or git write by PM; nothing merged, no tag.
- *(Superseded — Phase 07 F01 gate, DR-90; kept as history.)* [ ] 7 Run review UI + strength UI — **`in_progress` (2026-12-22), **F01 ACCEPT at rework loop 0**, current
  feature **F02**, rework loop 0 (phase budget unspent), not blocked, no escalation open.** F01 gate
  (`docs/reports/phase-07/features/F01-review-data-seam-gate.md`, **DR-90**): QA **PASS**, **0 blocker / 0 major
  / 0 minor**, **AC-F01-1 … AC-F01-8 all PASS**; phase-07 runner **49/49** (cap 50), `node --test` guards
  **16/16** (2 files), `apps/web` reviews+routes **10 files / 151 tests**, `tests/f03/routes`+`tests/f04/*`+
  `tests/f06/component` **165/165**, `tests/f04/home-page` 27/27, phase-06 pins 23/23; root `pnpm lint` **0**,
  `typecheck` **8** `Done`, `pnpm test` **96 files / 2453 tests** under `NODE_ENV` unset **and** `production`,
  `format:check` **0**, `build` 0 (precache 8 / 910.01 KiB). DR-89 executed as authorized (zod importer set
  **3 → 4** exact paths with `deepStrictEqual` kept; QA-owned `no-control-regex` red fixed with the
  control-character coverage preserved; `tests/f01`/`f05`/`f07` green **unedited**). Notes ruled: **N-1**
  DR-87 label vs stored 2-dp `lateByHours` (< 18 ms window) **ACCEPT AS-IS** → `B-07-05`; **N-2**
  DST-at-local-midnight two-pass `Intl` **ACCEPT AS-IS** (no test zone affected; owner Phase 9/10 with
  `B-07-01`) → `B-07-06`; **N-3** `HomePage` render-body composition root **ACCEPT with a bound follow-up —
  F02 owns it** → `B-07-07` (F02 card amended, DR-90 C); N-4…N-7 as-is. **`B-07-04` — F01 commit AUTHORIZED**
  (`phase-07: review data seam, drafts, pending derivation, Home card [F01]`), explicit paths only, never
  `git add -A`. Branch `phase-07-reviews`, from `integration` after `docs/reports/phase-06/OWNER_APPROVED.md`
  ("Approved. Continue to next phase. Keep the faster execution rules.", `Authorized next phase: 07`). Review
  spec §7 replaces Roadmap Phase 7 and **7A is already delivered** (DR-03) → this phase is **7B + 7C only**;
  7D → Phase 8 (DR-02), 7E → Phase 9, demo reviews → Phase 11; **no AI, no Strava, no network**. Artifacts:
  `docs/reports/phase-07/plan.md`, `state.md` (**F02**), four cards
  `features/F01-review-data-seam.md` (seam over the Phase 5 adapter, draft/`targetKey` records,
  `derivePendingReviews`, Home `Review: <title>` card + badge — 7-day window, `late` after 12 h),
  `F02-run-review.md` (quick `feltStrength` 1-5 + `rpe` 1-10 both empty, "Add details": completion/reason,
  pain block, leg soreness, challenges max 4, tank, sleep, note; skipped path; draft autosave/edit; ≤ 6 taps),
  `F03-strength-logging.md` (templates A/B/C from Appendix D, prefilled sets/reps/weight, confirm/edit,
  add/remove set, skip with reason, per-exercise RIR 0-4 / extraSets 0-3 / form / difficulty / joint
  discomfort), `F04-strength-review-followup.md` (after-session `strengthFeel`/RPE/energyBefore/challenges/
  pain/note, next-morning follow-up within 72 h, previous values + inline-SVG progress chart);
  `execution-rules.md`, `time-log.md`; decisions **DR-83** (scope + 4-card split, **no `packages/**` change**,
  no new dependency, chart = inline SVG), **DR-84** (no new route/nav — `/reviews` via `?review=`/`?strength=`,
  Home hosts the cards, strength on Reviews not Plan, `PlanPage.tsx` untouched), **DR-85** (Vitest + jsdom
  instead of Playwright; interaction counts; real e2e stays Phase 9), **DR-86** (`ReviewServices`/`ReviewStore`
  seam, `drafts` shape, autosave, save deletes the draft, schema-validated records, no logging), **DR-87**
  (local-noon pending anchor, `STRENGTH_TEMPLATES` in `apps/web`, option labels only from the shared
  translation + web-local chrome), **DR-88** (tests `tests/phase-07/**`, caps ≤ 50 Vitest / ≤ 15 node guards,
  pre-authorized pins, one re-pin pass, one regression, one clone), **DR-89** (F01 flags: QA-only exact additive
  zod re-pin in `tests/f04/source-guards.test.mjs`; QA fixes its own lint/format reds; `translation.ts` stays
  F01's and F02-F04 add keys additively), **DR-90** (F01 gate: N-1/N-2 accept-as-is, N-3 accept + F02-bound
  follow-up, F02 card amendment, F01 commit authorization); backlog **`B-07-01` … `B-07-07`** (`B-06-11`
  extended with these two screens → Phase 9). **Next: commit F01, then developer builds F02 while QA authors
  `tests/phase-07/f02-run-review/**`**; DR-88 phase-end items still owed (one re-pin pass, one Phase 01–07
  regression, one fresh clone). No code, test, config or git write by PM; nothing merged, no tag.

- [ ] 8 Rule engine + pipeline + 7D rules
- [ ] 9 Onboarding + dashboard + 7E
- [ ] 10 Calendar .ics download only — **COMPLETE, `awaiting_owner`** (owner gate **REQUIRED**, **`OA-13`**; **`DR-128`**), **2/2 features ACCEPT at rework loop 0** (F01, F02 — phase rework budget unspent; **0 blocker / 0 major / 0 minor open**); **QA full Phase 01–10 regression PASS, 0 product defects** (`D-10-R-01` CLOSED by the DR-127 QA-only exact/additive three-file re-pin — phase-05 node **148/148 exit 0**, committed at `341e580`); branch `phase-10-ics` at **`341e580`** (features `c5f4702` F01, `9c0762d` F02; range `e7ad9e7..341e580` = **82 files, +11 226 / −58**; gate commit 6 files `+291 / −1`); root **172 files / 3013 tests ×4 `NODE_ENV`** (no `SettingsPage` flake), typecheck **8** `Done`, build 389 modules / JS 956.81 kB / CSS 12.01 kB / precache 8 / **1300.66 KiB** (record only), **1449 / 1449 `node --test` assertions zero `not ok`** (`tests/f01…f07` 533 + `tests/phase-02…08` 805 + `tests/phase-09` 65 + `tests/phase-10` 46), isolated runners 2372 / 742 / 1102 / 553 / 142 / 184 / 164 / 190 / **91**, one fresh clone outside the repo; all Phase 10 ACs PASS (`AC-F01-1…11`, `AC-F02-1…10`); reports `docs/reports/phase-10/phase-report.md` + `phase-gate.md`, state `awaiting_owner`, decisions **DR-120 … DR-128**, owner review `docs/reports/owner-actions.md` §"Phase 10 owner review" (**`OA-13`** — the manual Google/Apple `.ics` import check + accept or override DR-120 … DR-127); **CLOSED:** `B-10-04`, `B-10-01`, `B-10-03`, `B-10-02`; **open non-blocking, unchanged:** `B-09-09`, `B-09-13`, `B-09-05`, `B-08-14` and earlier carried items; **no `OWNER_APPROVED.md`, no merge, no tag**. Time: wall span **2 h 3 min 29 s** same day (`14:16:13` → `16:19:42`), logged rows 1 h 44 min 35 s; active time **not certifiable**; combined with Phase 08's measured 4 h 22 min 36 s = **6 h 26 min 5 s** — the 6 h combined cap is exceeded by 26 min 5 s on the clock and can be certified neither way. *(Historical detail below.)* **DR-127 (superseded):** QA phase-end regression FAIL on `D-10-R-01` only (3 Phase 05 source-scan `storageImporters` pins, 17 files vs tree 20, 145/148; 0 production defects; PM enumeration gap); the QA-only exact/additive re-pin authorized there is **applied and committed at `341e580`**
  (branch `phase-10-ics` from `integration` at `e7ad9e7`; PM plan 2026-12-24; **`DR-120 … DR-126`**;
  **two cards**, both **ACCEPT at rework loop 0** — F01 `F01-plan-ics-builder-gate.md` (QA **PASS**,
  **0 production defects**, **49/49** acceptance tests) and **F02** `F02-ics-download-ui-gate.md`
  (QA **PASS**, **0 production defects**, **42/42** acceptance tests, F02 `node --test` **23/23 ×2**
  zero `not ok`); root **172 files / 3013 tests** ×2 `NODE_ENV`, typecheck **8** `Done`, build 389
  modules / JS 956.81 kB / CSS 12.01 kB / precache 8 (record only)). F01 shipped
  `packages/planner/src/ics.ts` `buildPlanIcs`, barrel runtime surface **9 → 10**, planner `src`
  flat **19** files, root `ical.js` `^2.2.1` (test-only); F02 shipped
  `apps/web/src/calendar/{planIcsExport.ts,downloadIcs.ts,IcsDownloadButton.tsx}`, the button on
  `/plan` (ready state only) and the new Calendar `<h2>` section on `/settings`, 8 additive
  `calendar.*` translation keys. **Pins applied (3, exact/additive) — `B-10-02` CLOSED**
  (`f01-ui-primitives` exact group list + `'calendar'` 16 → 17; phase-02 `f01-workspace-manifest`
  `rootAllow` + `'ical.js'` 7 → 8; phase-04 `f07-readme-phase4` planner barrel 9 → 10).
  **DR-126:** QA fixture bug ACCEPT AS-IS; 3 unauthorized dirty-worktree guards red ACCEPT AS-IS
  (not pin breaks — clear on the F02 commit, phase-end pass confirms); phase-04 strict
  virtual-typecheck probe timeout under concurrency = `B-09-13` class; `calendar.filename` not a
  translation key; `/plan` button ready-state-only literal REQ-F02-1 + DR-118; planner barrel
  bridge = `B-09-09` unchanged. **Commit AUTHORIZED `B-10-03`** (`phase-10: ICS download on Plan
  and Settings [F02]`, explicit paths only), F01 `B-10-01` first if not landed. **Next: commit F02
  → the one DR-123 B phase-end pass (`B-10-04`: cross-phase re-pin consolidation, one fresh clone,
  one full Phase 01–10 regression, phase report + gate) → stop for owner**; Google/Apple manual
  `.ics` import stays a pending owner action opened at the Phase 10 gate. **No Google
  permission/sync**, no network, no new runtime dependency, no Playwright. Plan
  `docs/reports/phase-10/plan.md`, state `docs/reports/phase-10/state.md`, cards
  `features/F01-plan-ics-builder.md` + `features/F02-ics-download-ui.md`. Phase 09 owner-approved
  2026-12-24 (`OWNER_APPROVED.md`, "Authorized next phase: 10") and merged into `integration`, no
  milestone tag; `OA-12` discharged. Roll-forward reference: Phase 09 closed `phase-09-ui` at
  `e67f8ce` — 4/4 features ACCEPT at rework loop 0, QA full Phase 01–09 regression PASS (0 product
  defects, `D-09-R-01` closed by the DR-118 QA-only one-file re-pin), root **168 files / 2964
  tests** ×4 `NODE_ENV`, typecheck **8** `Done`, build precache 8 / **1283.41 KiB**, **1403 / 1403
  `node --test` assertions zero `not ok`**, runners 2372 / 742 / 1100 / 553 / 142 / 184 / 164 /
  190, one fresh clone at `99fb5af`.)
- [ ] 11 Demo data + hardening — **`in_progress`, **F01 + F02 + F03 + F04 ACCEPT at rework loop 0 (0 open defects) — F04 acceptance B accepted, phase-end pass pending**; `DR-129 … DR-138`**; **F04 gate ACCEPT** (`docs/reports/phase-11/features/F04-m1-export-import-perf-ai-readiness-gate.md`, **DR-138**): QA **PASS**, **0 production defects**, **AC-F04-1…4 PASS** (AC-F04-5 fresh clone and AC-F04-6 full Phase 01–11 regression are the phase-end pass, not this round); F04 Vitest **29 / 50** (4 files), F04 `node --test` **1 / 15** files (8 tests); export/import **229 records** deep-equal across 14 collections (104-week boundary 2,078 records, 1,815,134 B); perf medians Trends **228.6** isolated / **269.0–294.8** parallel, Home **120.2**, Plan **145.6**, Advice **94.6** — all **≤ 1000**; headroom ≤ 250 ms met except Trends in the two parallel runs (PASS band, recorded); AI-readiness items 1–4 PASS; DR-135 C / DR-136 B re-pin audit exact/stricter, no further pin edits; root lint / format:check / build 0, typecheck **8** `Done`, `pnpm test` **177 files / 3080 tests** under `NODE_ENV` unset and `production` (known `B-09-13` flake, standalone 3/3, rerun green). QA-only delivery: `tests/phase-11/f04-*/**` (6 files) + the QA report; no production/config/dependency/rule/threshold change. **Rulings:** D-F04-1 checklist wording `'rule'` → `'engine'` corrected in the card (schema frozen); D-F04-2 frozen DR-105 pipeline accepted as satisfying checklist item 4 (`proposeAdjustment` 0 production call sites; card wording corrected; future AI-source card routes through it → `B-11-07`); D-F04-3 frozen disabled `ai` settings placeholder accepted as "no AI configuration surface". **`OA-14` opened** (real mid-range-phone measurement); **`B-09-02` CLOSED** on the proxy evidence + `OA-14` opened. **F04 commit AUTHORIZED → `B-11-06`** (`phase-11: M1 acceptance B export/import, 2-year render, AI-readiness [F04]`, explicit paths only, never `git add -A`, incl. the DR-135 C / DR-136 B re-pinned guard files). **`B-11-08`** new — phase-end pass pending. **Next: phase-end pass** — commit F04 tests/report + re-pins, one fresh clone, full Phase 01–11 regression, `phase-regression-report.md`, `docs/reports/m1-report.md`, `phase-report.md`, `phase-gate.md`, state `awaiting_owner`, stop for owner review. **F03 gate ACCEPT** (`docs/reports/phase-11/features/F03-m1-rule-chart-pipeline-acceptance-gate.md`, **DR-137**): QA **PASS**, **0 production defects**, **AC-F03-1…8 all PASS**; F03 Vitest **4 files / 50 tests ×2** (cap 50), F03 `node --test` **3 files / 12 tests ×2** (cap 15) zero `not ok`, the 6 DR-135 files + `tests/f06/component.test.mjs` **144/144**; root lint / format:check / build 0 (precache 8 / **1325.06 KiB** — record only), `pnpm typecheck` **8** `Done`, `pnpm test` **177 files / 3080 tests** under `NODE_ENV` unset and `production`. Delivered QA-only (no production file): `tests/phase-11/f03-rule-chart-pipeline/**` (9 files) — all 22 rules **R01–R22 fire** through `loadEngineRecords → buildEvaluateContext → evaluate` (exact fired set), clean-window / trimmed / empty-history / determinism negatives, every chart + 7E display with series equal to their models, Accept / Reject / Undo + latest-only + R22 guardrail refusal, no-network proof over 124 `apps/web/src` modules, 5 demo modules and built `dist/**`; every fixture from `generateDemoData`. **Rule note ruled: R18/R19/R20 drafts-only by engine design** (36 / 36 / 7 drafts; R21 advice + drafts) — not a defect. **DR-137 C:** the DR-135 C / DR-136 B re-pins (6 guard files / 7 arms + `tests/f06/component.test.mjs` `headingCount` 3 → 4) were applied in F03 rather than the phase-end pass — timing deviation only, accepted, PM read-only diff review confirmed each exact; `'stopped'` arm in `f08`/`f09` same class, accepted as recorded; **`B-11-02` / `B-11-04` CLOSED**, F04 phase-end pass audits them in the fresh clone + full Phase 01–11 regression. **F03 commit AUTHORIZED → `B-11-05`** (`phase-11: M1 acceptance A rule, chart, pipeline and no-network proof [F03]`, explicit paths only, never `git add -A`). **Next: F04 — M1 acceptance B + phase-end pass** (`features/F04-m1-export-import-perf-ai-readiness.md`, QA-led). *(F02 detail, 2026-12-24: F02 ACCEPT at rework loop 0 — `DR-129 … DR-136`;* **F02 gate ACCEPT** (`docs/reports/phase-11/features/F02-load-demo-data-button-gate.md`, **DR-136**): QA **PASS**, **0 production defects**, **AC-F02-1…11 all PASS**; F02 Vitest **4 files / 33 tests ×2** (cap 50), F02 `node --test` **12/12 ×2** (cap 15) zero `not ok`, phase-05 source scans **114/114**, phase-10 `f02-source-pins` **11/11**, `f02-pages.acceptance` **8/8**, affected cross-phase node guards **614 / 613** (one fail = the F06 pin); root install --frozen-lockfile / lint / `format:check` / build 0 (precache 8 / **1325.06 KiB** — record only), `pnpm typecheck` **8** `Done`, `pnpm test` **177 files / 3080 tests** under `NODE_ENV` unset and `production` (one known `B-09-13` flake, standalone 3/3, rerun green). Delivered `apps/web/src/demoData/{loadDemoData.ts,LoadDemoDataButton.tsx}` + colocated tests, one import line + one JSX line in `SettingsPage.tsx`, 8 additive `settings.demoData*` keys (46 → 54, 17 groups unchanged); loader writes the ten collections through `services.adapter` only (228 writes), nothing to `advice`/`adjustments`/`drafts`/`syncQueue`, repeat load upserts; guard over the ten written collections; ships in the production build, F06 stub untouched and absent from `dist/**`; no manifest/tsconfig/lockfile/schema/config/rule/dependency change. Pins applied (DR-133 C, exact/additive): three phase-05 `storageImporters` **20 → 23**, phase-10 `TOP_LEVEL_DIRECTORIES` **16 → 17**, phase-10 `/settings` `<h2>` **7 → 8**. **DR-136 B:** `tests/f06/component.test.mjs:442` `headingCount` **3 → 4** — PM enumeration gap, no production change, no rework; **QA-only exact re-pin AUTHORIZED for the ONE phase-end pass** (`B-11-04`, plus any same-class Phase 11 pin found red at phase end; closes before the Phase 11 gate). **DR-136 C:** the F02 card bullet "a store with only `advice` → confirm path" contradicted REQ-F02-5 — REQ-F02-5 governs (loads directly) and the bullet is corrected. **F02 commit AUTHORIZED → `B-11-03`** (`phase-11: load demo data button [F02]`, explicit paths only, never `git add -A`). **Next: F03 — M1 acceptance A** (QA-led). *(F01 detail, 2026-12-24: F01 ACCEPT at rework loop 0 — `DR-129 … DR-135`**; **F01 gate ACCEPT** (`docs/reports/phase-11/features/F01-demo-data-generator-gate.md`, **DR-135**): QA **PASS**, **0 production defects**, **AC-F01-1…11 all PASS**; F01 Vitest **49/49 ×2** (cap 50), F01 `node --test` **18/18 ×2** (cap 15) zero `not ok`, `tests/f01` **66/66**, phase-02 Vitest **47 / 2376**, phase-05 source scans **114/114**, `tests/f04/dependency-contract` 9/9; root install --frozen-lockfile / lint / `format:check` / build 0 (precache 8 / **1301.46 KiB** — record only), `pnpm typecheck` **8** `Done`, `pnpm test` **175 files / 3045 tests** under `NODE_ENV` unset and `production`. Delivered `packages/shared/src/demo/{index,prng,generator}.ts` + three colocated tests (exactly six files) + one additive barrel line; runtime surface **103 → 107** (`DEMO_SEED`, `DEMO_PROFILE`, `generateDemoData`, `demoDatasetCounts`), `packages/shared/src` **51 → 57**; 12-week + 104-week datasets (104-week: 204 activities / 623 laps / 312 strength sessions / 206 run reviews / 312 strength reviews / 312 follow-ups / 104 weekly reviews / 104 plan weeks, 1,815,134 B), R01–R22 reachable, no `advice`/`adjustments`/`drafts`, no manifest/tsconfig/lockfile/schema/config/rule/dependency change. **DR-135** (PM enumeration gap): **7 red assertions in 6 older cross-phase guard files** — phase-02 `f04`/`f05`/`f07` source scans (`'A'|'B'|'C'` literal, `activityLapSchema`), `f08`/`f09` source scans (`'sharp'` pain character) and phase-08 `f01-source-pins` (shared `src` 57 vs 51) — **QA-only exact/stricter re-pin AUTHORIZED for the ONE phase-end pass** (`B-11-02`, also covering any other same-class Phase 11 pin found red at phase end; closes before the Phase 11 gate); no production data changed to satisfy a guard. **F01 commit AUTHORIZED → `B-11-01`** (`phase-11: deterministic demo-data generator [F01]`, explicit paths only, never `git add -A`). **Next: F02** — "Load demo data" button (`apps/web/src/demoData/**` + one `/settings` "Demo data" section; QA authors `tests/phase-11/f02-load-demo-data/**` in parallel). Owned backlog: `B-09-02` (F04), `B-07-03` demo-data half (F01 — done by the generator; Settings "current weights" UI stays open); `B-09-05` not owned. *(Planning detail, 2026-12-24: PM plan written, `DR-129 … DR-134`;* branch `phase-11-m1-hardening` from `integration` after Phase 10 owner approval ("Approved. Continue to Phase 11. After Phase 11, owner will rework the plan."); **4 cards** — F01 demo generator `packages/shared/src/demo/**` (12-week + 2-year datasets, all roadmap/review-spec scenarios, 4 additive barrel symbols), F02 "Load demo data" button `apps/web/src/demoData/**` + one `/settings` section (production build, one directory + one import line + one JSX line, 8 additive `settings.demoData*` keys), F03 QA-led M1 acceptance A (rules **R01–R22** fires/does-not-fire on the demo data, every dashboard chart, accept/reject/undo, no-network proof over `apps/web/src` + `dist/**`), F04 QA-led M1 acceptance B + phase-end pass (export/import keeps every review field, 2-year render budget on `generateDemoData({ weeks: 104 })` — jsdom median ×3, acceptance **≤ 1000 ms**, headroom target ≤ 250 ms, `OA-14` real-phone owner action at the gate; AI-readiness checklist roadmap §3; one guard re-pin pass, one fresh clone, one full Phase 01–11 regression). Then `docs/reports/phase-11/phase-report.md`, `phase-gate.md`, **`docs/reports/m1-report.md`**, state `awaiting_owner`, stop for owner review (`m1-ready` tag only after `OWNER_APPROVED.md`). **No new dependency** (DR-130), **no new workspace package**, **no Playwright** (DR-109 holds; `B-09-05` not owned here), no schema/rule/threshold/config change, no AI/Coach tab/network. Owned backlog: `B-09-02` (F04), `B-07-03` demo-data half (F01); `B-09-09`, `B-09-13`, `B-08-14`, `B-03-05`, `B-03-06` and earlier carried items unchanged, nothing reopens. Pre-authorized QA pins (DR-133 C): `tests/f01/workspace-contract.test.mjs` (shared `src` **51 → 57**, `+ 'demo'`, floor 57), `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (**103 → 107**), three `tests/phase-05/f0*-source-scan.test.mjs` `storageImporters` arrays (**20 → 20 + k**), `tests/phase-09/f01-app-foundation/{f01-source-pins.test.mjs,f01-ui-primitives.acceptance.test.tsx}` exact enumerations, any Phase 09/10 pin enumerating `SettingsPage` sections or `apps/web/src` modules — exact/additive only. No code/test/config/git write by PM; nothing merged, no tag, no deploy or secret command.

### M2
- [ ] 12 Google login/accounts
- [ ] 13 Drive sync
- [ ] 14 Calendar sync
- [ ] 15 Strava optional
- [ ] 16 Security/privacy hardening
- [ ] 17 Deployment docs/CI

### M3
- [ ] 18 Context builder
- [ ] 19 Model serving + benchmark
- [ ] 20 Gateway + token route
- [ ] 21 AI validation + client + Coach tab
- [ ] 22 Eval harness + CI gate
- [ ] 23 Consent/privacy/CSP/release

## Phase 03 Features (all six ACCEPT — F01…F05 at rework loop 0, F06 at rework loop 1 round 2; **phase complete, `awaiting_owner`** — QA regression PASS at `bfc0c0d`)

**Closure note (DR-48 D):** `B-03-02` (F01 `59dbb3a`), `B-03-04` (F02 `377ecd8`), `B-03-07` (F03
`ee437ba`), `B-03-08` (F04 `7683733`), `B-03-09` (F05 `20631fb`) and `B-03-10` (F06 `bfc0c0d`) are
**CLOSED** on the regression clone at `bfc0c0d` — the per-feature "Uncommitted → `B-03-…`" lines
below are the historical gate-time record. **Open non-blocking:** `B-03-01`, `B-03-03`, `B-03-05`,
`B-03-06`, `B-03-11`. Records **DR-37 … DR-48**; phase report + phase gate written; **no
`OWNER_APPROVED.md`**, nothing merged, no milestone tag; the owner reviews and answers **`OA-06`**.

- [x] F01 `packages/fitness` skeleton: `FITNESS_CONFIG` (one frozen threshold object) +
  `vdotFromResult`; `PACKAGE_NAME` retired, barrel + barrel test rewritten; the five
  `packages/fitness` placeholder assertions in `tests/f01/workspace-contract.test.mjs` retire and
  become positive pinning (QA-owned, DR-39); exact `src` set **6** files. Evidence to come:
  `vdotFromResult(21097.5, 8542)` 29.72 ±0.05, `vdotFromResult(42195, 14400)` 37.90 ±0.05,
  `RangeError` on invalid input, frozen config, purity/determinism source scan.
  **ACCEPT at rework loop 0** (gate `features/F01-package-skeleton-and-vdot-gate.md`, QA PASS WITH
  NOTES, 0/0/0, 9/9 ACs, 19/19 mutants, Phase 3 QA 99 Vitest + 39 `node --test`, `tests/f01` 77/77,
  `pnpm test` 51 files / 1190 tests ×4 `NODE_ENV`, typecheck 8 `Done`, build = pinned baseline).
  **Committed at `59dbb3a`** (`phase-03: fitness package skeleton, FITNESS_CONFIG and
  vdotFromResult [F01]`); the fresh-clone re-check is outstanding → `B-03-02` (discharged by the
  clone in `B-03-04`). Does not reopen.
- [x] F02 `equivalentTime(vdot, distance_m)`: bisection `[1 s, 172 800 s]`, exactly 200
  iterations, whole seconds, `RangeError` outside the bracket; Appendix C rows 2 and 5 (±1 s,
  composed from the measured VDOT, DR-38 item 1) + the inverse-property grid; `src` set **8**.
  **Round 1 (DR-41):** implemented to contract (57 colocated tests) and blocked only by the
  developer-owned barrel pin → **authorized** (one additive name); AC-F02-3 amended (tolerance-free
  nearest-second optimality binding + bands 0.05 from 5 000 m up / 0.10 at 1 000 m; the vacuous
  "two outside-bracket combinations" retired for `equivalentTime(30, 1)` / `(5, 200_000)`);
  AC-F02-5 amended (48 h endpoint only from ≈72.7 km up → asserted at 200 000 m).
  **ACCEPT at rework loop 0** (gate `features/F02-equivalent-time-gate.md`; QA **PASS WITH NOTES**,
  **0 blocker / 0 major / 0 minor**, **8/8 ACs PASS**, **21 mutants / 20 killed / 1 equivalent
  (M09)**). Delivered `src/equivalent-time.ts` (pure 200-step bisection over the config bracket,
  half-up whole seconds, both bracket failures `RangeError` naming `vdot` + `distance_m`, distance
  guards delegated to `vdotFromResult`), `src/equivalent-time.test.ts` (57 tests), one barrel line,
  and the DR-41 A additive name in `src/index.test.ts` (`+5 / −1`; runtime surface exactly
  `['FITNESS_CONFIG','equivalentTime','vdotFromResult']`). Evidence: Appendix C rows 2 + 5 exact
  (1855 / 3859 / 8542 / 17 516 and 1514 / 3142 / 6966 / 14 400, Δ 0 s); 36-cell grid 0
  nearest-second violations, worst 0.07266 @1 km (band 0.10) and 0.04311 @5 km (band **0.05
  unchanged**); 10 000 seeded rounding + reference cases; `NODE_ENV` × `TZ` 8-combination
  byte-identity; Phase 3 QA **15 files / 277 tests** ×3 isolated + **66/66** node ×3 (zero
  `not ok`); `tests/f01` **77/77** (red before → green after the 6 → 8 extension: 56/57 → 57/57,
  38/39 → 39/39), `tests/f02` 38/38, `tests/f03…f07` **398/398** (`--test-concurrency=1`),
  `tests/phase-02` **264/264**; `pnpm test` **52 files / 1247 tests** ×4 `NODE_ENV`, `pnpm typecheck`
  **8** `Done`, build = pinned baseline; `packages/fitness/src` = exactly **8** files. Records
  **DR-41** (pre-QA rulings, discharged) and **DR-42** (gate: A/B confirmations, DR-41 C/D used,
  N1-N5 ruled, sequential build-suite rule, F03–F06 card amendments, `B-03-04` / `B-03-05`).
  **Uncommitted → `B-03-04`** (commit authorized). Does not reopen.
- [x] F03 `trainingPaces(vdot)`: `{easySlow, easyFast, marathon, threshold, interval, repetition}`
  integer s/km (59/74/88/98/105 % + marathon equivalent time / 42.195); Appendix C rows 3 and 6
  (±2 s/km) + the §3.3b composition + the strict ordering invariant; `src` set **10**.
  **ACCEPT at rework loop 0** (gate `features/F03-training-paces-gate.md`; QA **PASS WITH NOTES**,
  **0 blocker / 0 major / 1 minor `D-03-F03-1`**, **8/8 ACs PASS**, **10/10 mutation controls
  killed**). Delivered `src/paces.ts` (fractions only from `FITNESS_CONFIG`, one `paceFromVelocity`
  for `1000 / v * 60`, one `roundHalfUp`, `marathon` reusing F02's `equivalentTime` over 42 195 m
  with no second bisection, module-private `RangeError` guards), `src/paces.test.ts` (28 tests), two
  barrel lines (value + `TrainingPaces` type) and the DR-41 A additive name in `src/index.test.ts`.
  Evidence: `trainingPaces(29.7)` = 526 / 443 / 415 / 387 / **356** / **337** (0/0/0/0/+1/+1 vs
  printed row 3, all inside ±2 s/km), `trainingPaces(37.9)` **exact**, §3.3b composition 29.72
  ±0.05, strict ordering on `{15,20,29.7,37.9,50,70}` **and** 10 000 seeded VDOTs, monotonicity,
  full `RangeError` matrix (+10 non-number casts, script payloads, `1e21` / `MAX_VALUE`),
  `NODE_ENV` × `TZ` 8-combination byte-identity; Phase 3 QA **22 files / 365 tests** ×3 isolated +
  F03 node **31/31** ×3 (F01+F02 66/66), zero `not ok`; `tests/f01` **77/77**, `tests/f03…f07`
  398/398 sequential, `tests/phase-02` 264/264; `pnpm test` **53 files / 1275 tests** ×4 `NODE_ENV`,
  `pnpm typecheck` **8** `Done`, build = pinned baseline; `packages/fitness/src` = exactly **10**
  files. Records **DR-43** (A accept; B `D-03-F03-1` → **`B-03-06`**, backlogged not reworked;
  C the five QA guard adaptations + the type-aware barrel regex confirmed as scoping; D QA's four
  test corrections accepted; E notes N1-N6; F **`B-03-07`** authorized). **Uncommitted →
  `B-03-07`** (commit authorized). Does not reopen.
- [x] F04 `selectBaselineVdot(results, now)` (8-week all-out rule, inclusive 56-day window,
  `stale` fallback, `null` on empty, future-dated results ignored, component-checked local dates)
  and `smoothVdot(old, measured, isRace)` (0.7/0.3, race replaces); owner result → `stale`;
  `src` set **12**. **ACCEPT at rework loop 0** (gate `features/F04-baseline-vdot-gate.md`; QA
  **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor, **8/8 ACs**, **20/20 mutants**; records
  **DR-44**) — **committed at `7683733`**, fresh-clone re-check outstanding → `B-03-08` (discharged
  by the clone in `B-03-09`). Does not reopen.
- [x] F05 `feasibility(currentVdot, goalDistance, goalTime, weeksAvailable, config)`:
  `{goalVdot, neededGain, neededRate, label, bGoalTable}` with `<= 0.15` / `<= 0.30` labels
  (zero/negative rate → `'realistic'`) and the five-rate table (4:30:23 … 3:55:49 ±1 s);
  owner → `ambitious`, neededRate ≈ 0.2727; `src` set **14**. **ACCEPT at rework loop 0** (gate
  `features/F05-feasibility-gate.md`; QA **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor,
  **8/8 ACs**, **20/20 mutants**; records **DR-45** — the nine confirmed QA-owned pin adaptations,
  the F06 card amendment, notes N1-N3 ruled, `B-03-06` extended, `B-03-03` updated, `B-03-09`
  authorized). Evidence: the owner scenario → `ambitious` (`goalVdot` 37.904316, `neededGain`
  8.179544, `neededRate` 0.272651), Appendix C row 8 marathon column **16 223 / 15 647 / 15 113 /
  14 615 / 14 149** (Δ 0 s), `vdotAfterWeeks` 32.7248 … 38.7248, the four label boundaries on both
  sides, negative/zero gain → `realistic`, three config overrides, the full `RangeError` matrix,
  **8**-combination `NODE_ENV` × `TZ` identity, purity scan over 14 files, 10 000 oracle cases;
  Phase 3 QA **36 files / 594 tests** ×3 isolated + `node --test` **169/169** ×3, `tests/f01`
  **77/77**; `pnpm test` **55 files / 1398 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`,
  build = pinned baseline. **Uncommitted → `B-03-09`** (commit authorized). Does not reopen.
- [x] F06 `volumeReadiness(profile, templateConstraints, weeksAvailable)`: +10 % weekly rule,
  long-run `stepKm` ramp, `missingWeeks`, `peakLongRunShare` (3 dp) and the template share flag
  (reported, never applied); owner readiness 9 / 18 weeks, share 0.682; `src` set **16**.
  **ACCEPT at rework loop 1 (round 2)** (gate `features/F06-volume-readiness-gate.md`; QA **PASS
  WITH NOTES**, **0 blocker / 0 major / 0 minor**, **`D-03-F06-1` CLOSED**, **8/8 ACs**; QA-owned
  line amended at the F05 gate (DR-45 B): `src` 14 → 16 and runtime surface 7 → 8 (**eight** names)
  across **five** earlier suites, no barrel-line regex edit needed; records **DR-46** (round-1 SEND
  BACK) and **DR-47** (this gate)). Rework 1 landed the four guards in `volume.ts` (283 lines,
  fail-closed `RangeError`, no `1e-14` literal, no `log1p`, no clamp); QA round-2 evidence: the
  two-sided repro (three calls returned `Infinity` before, throw `RangeError` after), `1e-13` ok,
  `1e-9 → 1e9` → **435** weeks, `1e-9` step → **18e9**, a 175-call grid + a 10 000-case extreme sweep
  with 0 non-finite fields, every round-1 value unchanged, F06 QA **8 files / 148 tests** ×3 isolated,
  Phase 3 QA **44 / 742** ×3 isolated + `node --test` **71 suites / 207 tests** ×3 (zero `not ok`),
  `tests/f01` **77/77**, `pnpm test` **56 files / 1486 tests** ×4 `NODE_ENV` (`packages/fitness`
  **8 / 347**), `pnpm typecheck` **8** `Done`, build = pinned baseline; targeted mutation set 6 killed
  / 1 equivalent (M05) — no overall F06 mutation score claimed. **Committed at `bfc0c0d`**
  (`phase-03: volume readiness [F06]`) — `B-03-10` **CLOSED**, and the same one clone closed
  `B-03-02`/`B-03-04`/`B-03-07`/`B-03-08`/`B-03-09` (DR-48 D); forward note `B-03-11` stays open
  non-blocking. Does not reopen.

## Phase 02 Features (complete — all eleven ACCEPT: F01–F07, F09, F10, F11 at rework loop 0, F08 at rework loop 1; regression PASS at `1984cef`; owner-approved 2026-12-17)

Cards written at phase start (one at a time; **phase complete, owner-approved 2026-12-17**;
last feature **F11**, rework loop **0**):
- [x] F01 record envelope, ULID, primitives, untrusted text (+ `zod ^4.6.7` in
  `packages/shared`, the `tests/f01` guard adaptation for `packages/shared`, the QA-owned
  workspace guard that closes `B-01-01`, and the DR-22 `.vite` ignores) — **ACCEPT at rework
  loop 0** (`docs/reports/phase-02/features/F01-record-envelope-and-ulid-gate.md`; QA verdict
  **PASS WITH NOTES**, 0 defects; 18/18 ACs PASS). Evidence: `tests/f01` **75/75**, QA suites
  **206 + 33** (×3; 206 ×4 `NODE_ENV`), `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`),
  `pnpm test` **25 files / 339 tests** ×4 `NODE_ENV`, `pnpm format:check` 0, `pnpm build` 0
  matching the Phase 01 baseline — all with `apps/web/.vite/` present. Closed: `B-01-01`
  (DR-20 guard), `B-02-01` (DR-22 three one-line ignores, cache never deleted); new
  `B-02-02` (F01 uncommitted → commit authorized + fresh-clone re-check).
- [x] F02 unit helpers (pace, duration) + date helpers (`isValidLocalDate`, `toLocalDate`,
  `mondayOfWeek`, `weeksBetween`) — **ACCEPT at rework loop 0**
  (`docs/reports/phase-02/features/F02-units-and-date-helpers-gate.md`; QA verdict **PASS
  WITH NOTES**, 0 defects; 11/11 ACs PASS; card never amended). Delivered:
  `packages/shared/src/units/{pace,duration}.ts` (`paceSecPerKm`, `formatPace`, `parsePace`,
  `formatDuration`, `parseDuration`), `date/{local-date,week}.ts` (`isValidLocalDate`,
  `toLocalDate` via `Intl.DateTimeFormat` with an explicit IANA zone, `mondayOfWeek`,
  `weeksBetween`), the barrel (8 relative re-exports) and 5 colocated test files (191 new
  tests; package 138 → 329). Evidence: `pnpm test` **30 files / 530 tests** ×4 `NODE_ENV`,
  `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`), `pnpm format:check` 0, `pnpm build` 0
  matching the pinned baseline, `tests/f01` **75/75**, QA suites **312 + 11** (`tests/phase-02`
  total 518 ×3, identical under `TZ=UTC`/`America/Adak`/`Pacific/Kiritimati`/`Asia/Jakarta`),
  5/5 mutation controls killed. Two QA guard extensions confirmed in writing (**DR-24**:
  recursive exact 19-file `src` pin + exact barrel-symbol pin; helper grammar bounds
  recorded). New **`B-02-03`** (F02 uncommitted → commit authorized + fresh-clone re-check).
- [x] F03 `Goal`, `FitnessProfile` (+ `RunResult`), `UserSettings` — **ACCEPT at rework loop 0**
  (`docs/reports/phase-02/features/F03-goal-profile-settings-schemas-gate.md`; QA verdict
  **PASS WITH NOTES**, 0 defects; 9/9 ACs PASS; card never amended). Delivered:
  `packages/shared/src/domain/{goal,profile,settings}.ts` (`goalSchema`, `runResultSchema`,
  the single `injuryHistorySchema`, `fitnessProfileSchema`, `userSettingsSchema`,
  `DEFAULT_AI_MONTHLY_CALL_BUDGET = 20`) + 3 colocated test files (77 new tests; package
  329 → 406); the barrel is 11 relative re-exports (27 runtime symbols). Evidence: `pnpm test`
  **33 files / 607 tests** ×4 `NODE_ENV`, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`),
  `pnpm format:check` 0, `pnpm build` 0 matching the pinned baseline, `tests/f01` **75/75**,
  QA suites **401 + 20** (`tests/phase-02` total **919** Vitest ×3 + 64 `node --test`),
  9/9 mutation controls killed. Two QA guard extensions confirmed in writing (**DR-25**:
  25-file `src` pin, 27-symbol barrel pin, unknown-key assertion convention); six QA notes
  ruled (1-2 → `B-02-05`, 3-6 accepted as-is); F04 card QA-owned guard line amended (PM doc).
  New **`B-02-04`** (F03 uncommitted → commit authorized + fresh-clone re-check) and
  **`B-02-05`** (deferred `UserSettings` tightening).
- [x] F04 `Activity` (+ `ActivityLap`), `StrengthSession` (+ sets/exercises, the single
  `strengthTemplateSchema` / `strengthSkipReasonSchema`) — **ACCEPT at rework loop 0**
  (`docs/reports/phase-02/features/F04-activity-and-strength-schemas-gate.md`; QA verdict
  **PASS WITH NOTES**, 0 blocker, 0 major, 1 minor `D-01-F04-1`; 10/10 ACs PASS; card never
  amended). Delivered: `packages/shared/src/domain/{activity,strength}.ts` (`activityLapSchema`
  / `ActivityLap`, `activitySchema` / `Activity`, `strengthTemplateSchema` / `StrengthTemplate`
  — the single A/B/C definition — `strengthSkipReasonSchema`, `strengthSetSchema`,
  `strengthExerciseSchema`, `strengthSessionSchema` / `StrengthSession`) + 2 colocated test
  files (83 new tests; package 406 → 489); the barrel is 13 relative re-exports (34 runtime
  symbols). Every schema is `z.strictObject` at every level, records spread `recordBaseShape`,
  imports are `zod` + relative F01 modules only, no clock/randomness/I-O/`console.`; the
  `source` enum and the shared heart-rate schema stay module-private. Evidence: `pnpm test`
  **35 files / 690 tests** ×4 `NODE_ENV`, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`),
  `pnpm format:check` 0, `pnpm build` 0 matching the pinned baseline, `tests/f01` **75/75**,
  QA suites **339 + 20** (`tests/phase-02` total **1258** Vitest + **84** `node --test`),
  **17/17 mutation controls killed**. Two QA guard extensions confirmed in writing (**DR-26 A**:
  29-file `src` pin, 34-symbol barrel); `weightKg`/`plannedWeightKg` fractional kilograms ruled
  **correct** (Review §5 + REQ-F04-2); six QA notes ruled (`exerciseId`/`name` plain strings →
  `B-02-08`); `D-01-F04-1` triaged as a pre-existing Phase-01 guard → **`B-02-06`** with a
  QA-only DR-14 adaptation **authorized** for the next QA pass (**DR-26 B**); F05 card QA-owned
  line amended (29 → 33 files, 34 → 40 barrel symbols, plus the `tests/f04` file). New
  **`B-02-07`** (F04 uncommitted → commit authorized + fresh-clone re-check) and **`B-02-08`**.
- [x] F05 `Template`, `Plan` (+ `PlanWeek`), `PlannedSession` (+ `PlannedTarget`) — **ACCEPT at
  rework loop 0** (`docs/reports/phase-02/features/F05-template-plan-session-schemas-gate.md`;
  QA verdict **PASS WITH NOTES**, 0 blocker, 0 major, 0 minor; 9/9 ACs PASS; card never
  amended). Delivered: `packages/shared/src/domain/template.ts` (`TEMPLATE_SCHEMA_VERSION = 1`,
  `templateSchema` — the §4.1 document, structure only) and `domain/plan.ts`
  (`plannedTargetSchema` / `PlannedTarget`, `plannedSessionSchema` / `PlannedSession`,
  `planWeekSchema` / `PlanWeek`, `planSchema` / `Plan`) + 2 colocated test files (82 new tests;
  package 489 → 571); the barrel is 15 relative re-exports (40 runtime symbols). Everything is
  `z.strictObject`, `planSchema` spreads `recordBaseShape`, `strengthTemplateSchema` is imported
  from `domain/strength.ts` (single A/B/C definition), no clock/randomness/I-O/`console.`/
  `eval`/`Function(`; `Template` is a document with no timestamps and **no** grammar evaluation
  (pace tokens, `distanceKm` tokens, expressions, fraction sums, `phase` cross-refs and the
  256 KB limit are Phase 4 `parseTemplate`); `PlannedSession.id` is a ULID and
  `strengthTemplate` is non-null exactly when `slot === 'strength'`; `Plan` stores no session
  status and no planner warnings. Evidence: `pnpm test` **37 files / 772 tests** ×4 `NODE_ENV`,
  `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`), `pnpm format:check` 0, `pnpm build` 0
  matching the pinned baseline, `tests/f01` **75/75**, `tests/f04` **121/121**, QA suites
  **326 + 23** (`tests/phase-02` total **1584** Vitest + **107** `node --test`), **16 mutants /
  17 kills**. Three QA guard adaptations confirmed in writing (**DR-27 A**: 33-file `src` pin,
  40-symbol barrel, the DR-26 B `tests/f04` adaptation) and **`B-02-06` CLOSED**
  (`tests/f04` 121/121, 8/8). Six QA notes ruled (`Plan.version` unbounded + `peakKm`/`stepKm`
  defaults → `B-02-10`; `PlannedTarget` type accepted as-is; F05 free-text fields → `B-02-08`
  extended; structure-only validation confirmed). New **`B-02-09`** (F05 uncommitted → commit
  authorized + fresh-clone re-check) and **`B-02-10`**; F06 card QA-owned line amended
  (33 → 39 files, 40 → 48 barrel symbols).
- [x] F06 `Advice`, `Adjustment`, `AgentSnapshot`, `AgentOutput` — **ACCEPT at rework loop 0**
  (`docs/reports/phase-02/features/F06-advice-adjustment-agent-schemas-gate.md`; QA verdict
  **PASS WITH NOTES**, 0 blocker, 0 major, 0 minor; **10/10 ACs PASS**; card never amended).
  Delivered: `packages/shared/src/domain/{advice,adjustment,agent}.ts` (`adviceSchema` /
  `Advice`, `adjustmentTypeSchema` / `AdjustmentType`, `adjustmentParamsSchema`,
  `adjustmentSchema` / `Adjustment`, `agentSnapshotSessionSchema` / `AgentSnapshotSession`,
  `agentSnapshotSchema` / `AgentSnapshot`, `proposedAdjustmentSchema` / `ProposedAdjustment`,
  `agentOutputSchema` / `AgentOutput`) + 3 colocated test files (109 new tests; package
  571 → 680); the barrel is 17 relative re-exports (48 runtime symbols, +8). Everything is
  `z.strictObject`, the two records spread `recordBaseShape` and carry the two-direction
  `ruleId` cross-field rule, `proposedAdjustmentSchema` is defined **once** and reused by the
  snapshot engine block and the AI output, `AgentOutput.schemaVersion: 1` is required,
  `adjustmentParamsSchema` is a flat ≤ 20-key record (keys 1-50 chars, values string ≤ 200 /
  number / boolean / null), neither document carries an envelope, and every AI-facing string
  goes through `safeTextSchema`; no clock/randomness/I-O/network/`console.`/`eval`/`Function(`.
  Evidence: `pnpm test` **40 files / 881 tests** ×4 `NODE_ENV`, `pnpm lint` 0, `pnpm typecheck` 0
  (**8** `Done`), `pnpm format:check` 0, `pnpm build` 0 matching the pinned baseline, `tests/f01`
  **75/75**, `tests/f04` **121/121**, QA suites **132 + 30** (`tests/phase-02` total **1716**
  Vitest + **137** `node --test`), **21 mutants / 21 kills**, red-first evidence recorded. Two QA
  guard adaptations confirmed in writing (**DR-28 A**: 39-file `src` pin, 48-symbol barrel) — the
  developer stopped and reported the two red point-in-time pins instead of touching `tests/**`.
  Eight notes ruled: the dev bounds the card does not state **confirmed as PM defaults in
  force**; the `z.record` `__proto__` skip **accepted** (no-pollution / primitives-only / ≤ 20
  keys invariant pinned); `Adjustment.params` strings → **`B-02-08`** extended; duplicate
  `allowedAdjustmentTypes`, the extra erased `AgentSnapshotSession` type, `safeTextSchema` vs
  plain structural labels and guardrails-not-schema-rules accepted as-is; **duplicated
  module-private enums accepted for Phase 2** (DR-17 deviation forced by the exact barrel pin) →
  **`B-02-12`** (Phase 8 rule-engine card owns the fix). New **`B-02-11`** (F06 uncommitted →
  commit authorized + fresh-clone re-check) and **`B-02-12`**; F07 card QA-owned line amended
  (39 → 43/44 files, 48 → 93 barrel symbols).
- [x] F07 review enums (versioned constants) + English translation file — **ACCEPT at rework
  loop 0** (`docs/reports/phase-02/features/F07-review-enums-and-translation-gate.md`; QA
  verdict **PASS WITH NOTES**, 0 blocker, 0 major, 0 minor; **9/9 ACs PASS**; card never
  amended). Delivered: `packages/shared/src/review/enums.ts` (`REVIEW_ENUMS_SCHEMA_VERSION = 1`,
  the 20 id/range arrays, the 21 zod schemas incl. the shared `oneToFiveSchema`, the erased type
  aliases, `describeRpe`, the frozen `REVIEW_ENUMS` bundle) and `review/translation.en.ts`
  (`REVIEW_TRANSLATION_EN` — `schemaVersion: 1`, `locale: 'en'`, the **17** contracted maps typed
  `Record<EnumId, …>`, §2.3 labels/tips verbatim, `other.tip === null`, no HTML/DOM sink) + 2
  colocated test files (47 new tests: enums 31, translation 16; `packages/shared/src` **43**
  files / 727 tests); the barrel is 19 relative re-exports (**93** runtime symbols, +45).
  Evidence: `pnpm test` **42 files / 928 tests** ×4 `NODE_ENV`, `pnpm lint` 0, `pnpm typecheck` 0
  (**8** `Done`), `pnpm format:check` 0, `pnpm build` 0 matching the pinned baseline, `tests/f01`
  **75/75**, `tests/f04` **121/121**, QA suites **165 + 23** (`tests/phase-02` total **1881**
  Vitest + **160** `node --test`), **18 mutants / 18 kills**, red-first evidence recorded. Two QA
  guard adaptations confirmed in writing (**DR-29 A**: 43-file `src` pin — the card's conditional
  "43/44" measured 43 — and 93-symbol barrel); six notes ruled (`feltStrength` =
  `FELT_STRENGTH_IDS` → `B-02-14`; the 17-map translation contract confirmed; `TankValue` alias,
  no numeric `z.infer` aliases and an unfrozen translation accepted as-is); F08 card QA-owned line
  amended (43 → 49 files, 93 → 97 barrel symbols). New **`B-02-13`** (F07 uncommitted → commit
  authorized + fresh-clone re-check) and **`B-02-14`**.
- [x] F08 `REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours`, `isLateReview` — **ACCEPT at
  rework loop 1, round 2**
  (`docs/reports/phase-02/features/F08-review-config-pain-late-helpers-gate.md`; QA round-2
  verdict **PASS WITH NOTES**, **0 blocker, 0 major, 0 minor**, **`D-01-F08-1` CLOSED**, 8/8 ACs
  PASS). Round 1 was **SEND BACK** on `D-01-F08-1` (1 minor: `computeLateByHours` accepted
  calendar-impossible instants — `2026-02-30T10:00:00Z` → 96, `2026-02-29` non-leap → 120,
  `2026-04-31` → 96, `2026-02-30T10:00:00+07:00` → 103, `2026-12-06T24:00:00Z` → 12 — because
  V8's `Date.parse` rolls over while the package's own `isoDateTimeSchema` rejects them; against
  REQ-F08-3 and runtime-independent determinism). **Rework instruction R-01** landed a
  **module-local** calendar/time-of-day component check in `review/late.ts` (month `1-12`, day
  within the month with the Gregorian leap rule, `hour ≤ 23`, `minute ≤ 59`, `second ≤ 59`, as
  written, `Z` and numeric offsets; **no** F01 import, no new export/file/signature) and the
  delivered `D-01-F08-1` test flipped PASS **unedited** (3/3). Delivered: `review/config.ts`
  (`REVIEW_CONFIG` = Review §6.3 verbatim, frozen at every level,
  `ReviewConfig = typeof REVIEW_CONFIG`), `review/pain.ts` (structural `PainEntryLike`,
  `PainLevel`, `derivePainLevel` reading `painSeverityMin` from the config, escalating ids
  `sharp`/`burning` and `slowed`/`stopped` typed with `satisfies`, never mutates, never throws),
  `review/late.ts` (`computeLateByHours` clamped ≥ 0 with 2-decimal rounding, `isLateReview`
  strict `>`, no clock) + 3 colocated test files (60 new at the build; late 33 → **38** in rework
  1; `packages/shared/src/review` 47 → **112** tests); barrel 19 relative re-exports (**97**
  runtime symbols, +4); `packages/shared/src` **49** files. Evidence (round 2): F08 **114/114**
  Vitest ×3 + **26/26** `node --test` ×3, QA Phase 02 **1995/1995** Vitest ×3 + **186/186**
  `node --test`, colocated review **112/112**, `tests/f01` **75/75**, `tests/f04` **121/121**,
  root `pnpm test` **45 files / 993 tests** ×4 `NODE_ENV`, `pnpm lint` 0, `pnpm typecheck` 0
  (**8** `Done`), `pnpm format:check` 0, `pnpm build` 0 matching the pinned baseline; accepted
  grammar **not narrowed** (0 of 7,704 `isoDateTimeSchema`-valid Z instants lost; 31,752-string
  corpus, 5,136 real instants exact); mutation controls ML1/ML2/ML5 killed by the delivered test
  (+ML3 by the colocated rows; ML4/ML6/ML7 equivalent). QA guard adaptations confirmed in writing
  (**DR-30 A**: 49-file `src` pin, 97-symbol barrel); dev flags ruled (**DR-30 B**); round-2
  ACCEPT rulings (**DR-31**: notes N1-N4 ruled; **F09 card QA-owned guard line amended** 49 → **51**
  files / 97 → **103** symbols). **`B-02-14` CLOSED**; **`B-02-15`** (F08 uncommitted → commit
  `phase-02: review config, pain and late helpers [F08]` authorized, explicit paths only, + QA
  fresh-clone re-check).
- [x] F09 review schemas (`PainEntry`, `RunReview`, `StrengthExerciseReview`,
  `StrengthReview`, `NextDayFollowUp`, `WeeklyReview`) — **ACCEPT at rework loop 0**
  (`docs/reports/phase-02/features/F09-review-schemas-gate.md`; QA verdict **PASS WITH NOTES**,
  **0 blocker / 0 major / 1 minor `D-01-F09-1`** — a pre-existing F02 guard, **not** F09 code;
  **14/14 ACs PASS**). Delivered: `packages/shared/src/review/schemas.ts` (351 lines, six strict §5
  records, `superRefine` cross-field rules — `feltStrength`/`rpe` nullable only for
  `completion === 'skipped'`, `completionReason` required for the four non-`as_planned` values,
  `niggle`/`pain` labels need entries, `painLevel === derivePainLevel(pain)` from F08 (never
  re-implemented), ≤ 4 challenges, ≤ 3 pain entries, ≤ 20 sets, ≤ 30 exercises, ≤ 5 areas with
  duplicate refines, `safeTextSchema(200)` notes) + `review/schemas.test.ts` (97 tests; colocated
  review **209/209**) + one barrel line (runtime surface 97 → **103**, six schema values);
  `packages/shared/src` **51** files. Evidence: F09 **296/296** Vitest ×3 + **20/20** `node --test`
  ×3, QA Phase 02 **2291/2291** (43 files; was 1995), **9/9 mutants killed** (M1-M6 schema rules +
  guard mutants G1/G2/G3), `tests/f01` **75/75** (`src` pin **51**), `tests/f04` **121/121**,
  `tests/f02`…`tests/f07` green, barrel pin **103**, root `pnpm test` **46 files / 1090 tests** ×4
  `NODE_ENV`, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`), `pnpm format:check` 0, `pnpm build` =
  pinned baseline. Three guard adaptations confirmed in writing (**DR-33 A**: exact `src` 49 → **51**,
  exact barrel 97 → **103**, and the DR-32 F04-scan form — lap patterns package-wide byte-identical,
  review patterns filtered to the two F04 modules, definition-form ownership pin inside the same
  `it`, counts unchanged). **`D-01-F09-1` fixed now, QA-only** (one-line class in
  `tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs`: `it.each(MODULES)` → a `for`
  loop of `it`; `it.each` stays legal in Vitest files) → **`B-02-17`**, must close before the F10
  gate; **not** a rework, F09 does not reopen. New standing rule (**DR-33 C**): every `node --test`
  claim reports **zero `not ok`** lines. **`B-02-16` (F09 commit + fresh-clone re-check) AUTHORIZED**
  (explicit paths only; the F02 guard fix joins that commit only if it lands first).
- [x] F10 `packages/storage`: `StorageAdapter`, `CollectionName`, `mergeRecords` — **ACCEPT at
  rework loop 0** (`docs/reports/phase-02/features/F10-storage-adapter-and-merge-gate.md`; QA
  verdict **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **10/10 ACs PASS**). Delivered:
  `packages/storage/src/types.ts` (`CollectionName`, frozen `COLLECTION_NAMES` in the contracted
  nine-name order, `SyncableRecord`, `MergeableRecord`, `ListQuery`, `StorageChange`,
  `ExportBlob`, `ImportResult`), `adapter.ts` (`StorageAdapter` — exactly the seven contracted
  operations, both `read` overloads), `merge.ts` (`isTombstone` literal `deletedAt !== null`;
  `mergeRecords` pure LWW by instant, tombstones kept, tie → tombstone then `local`, code-unit
  sort, no input mutation, component-wise instant validation throwing `RangeError` naming the id),
  `index.ts` (barrel, `PACKAGE_NAME` retired) + 4 colocated test files (51 tests;
  `packages/storage` **4 files / 51 tests**). `package.json` unchanged and dependency-free
  (DR-16). Evidence: F10 QA **80** Vitest ×3 + **33** `node --test` ×3, QA Phase 02 **2371/2371**
  (47 files), Phase 02 guard run **245/245** with **0 `not ok`**, **14 mutants / 14 killed**,
  `tests/f01` **76/76** (DR-14 `packages/storage` positive pinning: 5 placeholder `it`s → 6
  positive `it`s, exact flat 8-file `src` set), `tests/f04` **121/121**, root `pnpm test`
  **49 files / 1140 tests** ×4 `NODE_ENV`, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`),
  `pnpm format:check` 0, `pnpm build` = pinned baseline. Two QA test edits confirmed in writing
  (**DR-34 A**: the `tests/f01` adaptation and the **`B-02-17`** `it.each` → `for` fix in
  `f02-source-scan.test.mjs`, **14/14** with 0 `not ok`); notes N1-N6 ruled (**DR-34 C** —
  N1 accept **76/76**, N2/N3 → **`B-02-18`**, N4/N5/N6 accepted). **`B-02-17` CLOSED**;
  **`B-02-19`** (F10 commit + fresh-clone re-check) **AUTHORIZED**; **`B-02-18`** opened
  non-blocking.
- [x] F11 `README.md` Phase 2 refresh (layout + what-exists lists only) — **ACCEPT at rework
  loop 0** (`docs/reports/phase-02/features/F11-readme-phase2-refresh-gate.md`; QA verdict **PASS
  WITH NOTES**, 0 blocker / 0 major / **1 minor `D-01-F11-1`** — a pre-existing QA-owned F01
  guard, **not** F11 code; **6/6 ACs PASS**). Delivered: `README.md` in the **three permitted
  regions only** (`git diff --numstat` → `21 11`) — the summary paragraph (post-Phase 2
  workspace, "four placeholder packages", no training-logic/UI claim), the two
  `packages/shared/` + `packages/storage/` layout lines, and the "what exists / what does not
  exist yet" section (heading reworded, 2 added bullets, workspace bullet, training-logic bullet
  with `Phases 3–11`); every unchanged section byte-identical (Prerequisites `.env` sentence,
  Install, dev commands, Checks, manual browser checks, End-to-end tests, Worker dry-run, Deploy
  (owner only), the 11-row Root scripts table, "Root tooling files"), the `pnpm` inventory
  **exactly 11**, URLs localhost-only, owner-only deploy boundary and Phase 9 e2e notice intact,
  no Phase 2 QA runner documented (REQ-F11-3 / DR-21). Evidence: F11 QA **19/19** `node --test`
  ×3 with 0 `not ok` (7 acceptance tests + 12 negative controls; the guard fails on the committed
  Phase 01 README fixture), `tests/f07` **56/56 with `tests/**` untouched**, `tests/f01` **76/76**,
  `tests/f02`…`f07` **512/512**, QA Phase 02 Vitest **2371/2371** (47 files), Phase 02
  `node --test` **264/264** (working tree) and **243/245** in a fresh clone at `5db4d7e`, root
  `pnpm test` **49 files / 1140 tests** ×4 `NODE_ENV`, `pnpm lint` / `format:check` 0,
  `pnpm typecheck` 0 (**8** `Done`), `pnpm build` = pinned baseline, `pnpm test:e2e` 0. Notes
  N1-N4 ruled (**DR-35 C**); **`B-02-20`** (QA-only fix of
  `tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs` — cache-presence
  test working-tree-aware, `git check-ignore` probe path-existence-independent, bite proof in the
  clone, closure = fresh clone **264/264 with zero `not ok`**, **AUTHORIZED**), **`B-02-21`**
  (F11 commit `phase-02: README Phase 2 refresh [F11]` + the fix commit
  `phase-02: clone-safe f01 vite-ignore guard [gate]` + QA fresh-clone re-check, **AUTHORIZED** —
  one clone closes those and the ten outstanding fresh-clone items) and **`B-02-22`**
  (non-blocking property-suite timeout headroom; the phase regression runs the phase-02 runner
  isolated) opened; F11 card QA-owned line amended to name the authorized file. **All eleven
  features ACCEPT.**
- **Phase 02 completion record (gate written, `awaiting_owner`):** QA's full phase regression
  (`docs/reports/phase-02/phase-regression-report.md`, verdict **PASS**, **0 defects**) from a
  clean clone at `1984cef072eeff01b86b13ccc9ec934a04e5bee1` matched every expected number:
  install 0, lint 0, `pnpm typecheck` **8** `Done`, `pnpm test` **49 files / 1140 tests** ×4
  `NODE_ENV`, `pnpm format:check` 0, `pnpm build` = pinned baseline, `pnpm test:e2e` 0,
  `wrangler deploy --dry-run` 0 (no deploy), `tests/f01` **76/76**, `tests/f02` 38/38, `tests/f03`
  76/76, `tests/f04` **121/121**, `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` 56/56 =
  **512/512** (zero `not ok`), Phase 02 `node --test` **264/264** ×3 (15 files, zero `not ok`;
  `f01-vite-ignore-config` **14/14** in the clone, `f02-source-scan` **14/14**, F11 suite
  **19/19**), isolated Phase 02 Vitest **47 files / 2371 tests** ×3 (+ production),
  `packages/shared/src` **51** files, barrel **103** symbols, `packages/storage` 4 files / 51
  tests, and 213 independent spec-derived probe assertions under four host timezones. PM then
  wrote `docs/reports/phase-02/phase-report.md` + `phase-gate.md` (**DR-36**), **closed the twelve
  outstanding items** (`B-02-02`, `B-02-03`, `B-02-04`, `B-02-07`, `B-02-09`, `B-02-11`, `B-02-13`,
  `B-02-15`, `B-02-16`, `B-02-19`, `B-02-20`, `B-02-21`), kept six non-blocking items open
  (`B-02-05`, `B-02-08`, `B-02-10`, `B-02-12`, `B-02-18`, `B-02-22`), updated `status.md`,
  `backlog.md`, `owner-actions.md` (`OA-05` + the Phase 02 review section),
  `memory-bank/activeContext.md` and this file, and set `docs/reports/phase-02/state.md` to
  **`awaiting_owner`**. **The owner now reviews** (read the gate/report/regression, answer
  `OA-05`, then write `OWNER_APPROVED.md` or reject with notes). No milestone tag — `m1-ready`
  only after Phase 11 owner approval.

Phase 02 records: DR-14 (dependency amendment + `tests/f01` guard terms), DR-15 (in-house
pure ULID), DR-16 (`packages/storage` dependency-free; nine collection names), DR-17
(envelope + strict-schema conventions), DR-18 (PM field-level defaults, incl. required
`AgentOutput.schemaVersion`), DR-19 (review constants/translation split, `REVIEW_CONFIG`,
pain/late rules, skipped-review nullable fields), DR-20 (`B-01-01` → QA-owned guard, no root
script change), DR-21 (`tests/phase-02/**` + QA-owned vitest config), **DR-22** (generated
`apps/web/.vite/` cache ignored by `.gitignore` `.vite/`, `eslint.config.js` `'**/.vite/**'`,
`.prettierignore` `.vite/` — three one-line root-config edits in F01; the cache is never
deleted or edited by an agent; `B-02-01` closes when F01 is accepted with AC-F01-15..18
green), **DR-23** (`recordBaseFields` is not part of F01 — card is the contract, `plan.md`
corrected, no code change), **DR-24** (F02 QA guard extensions confirmed in writing — recursive
exact 19-file `packages/shared/src` pin + exact barrel-symbol pin; helper grammar bounds
recorded: `parsePace` `M:SS` 1-3 digit minutes, `parseDuration` `MM:SS` 1-2 digit minutes,
`toLocalDate` UTC-`Z` instants only, lowercase IANA ids accepted, barrel test lives at
`units/barrel.test.ts`), **DR-25** (F03 QA guard extensions confirmed in writing — recursive
  exact **25**-file `packages/shared/src` pin + exact **27**-symbol barrel surface; strict-object
  unknown-key assertions on the parent path plus `issue.keys` + `issue.message`; `ai.provider`/
  `ai.model`/`timezone` tightening deferred to the Phase 9 and Phase 21 cards, `B-02-05`),
  **DR-26** (F04 QA guard extensions confirmed in writing — recursive exact **29**-file
  `packages/shared/src` pin + exact **34**-symbol barrel surface; **QA-only, scoping-only
  adaptation of `tests/f04/dependency-contract.test.mjs` to DR-14 authorized** for the next QA
  pass — `packages/shared` importer must declare exactly `zod`, the other five `packages/*`
  importers stay `{}`, per-importer membership check kept, nothing lowered; `weightKg`/
  `plannedWeightKg` fractional kilograms ruled correct per Review §5 + REQ-F04-2; `exerciseId`/
  `name` plain bounded strings → `B-02-08`), **DR-27** (F05 QA guard extensions confirmed in
  writing — recursive exact **33**-file `packages/shared/src` pin + exact **40**-symbol barrel
  surface; the DR-26 B adaptation of `tests/f04/dependency-contract.test.mjs` **landed**, so
  **`B-02-06` is CLOSED** at `tests/f04` **121/121** (8/8 — the 120/120 closure condition
  satisfied and exceeded by the allowed stricter same-version test); `Plan.version` unbounded and
  the `peakKm`/`stepKm` progression bounds confirmed in force → `B-02-10`; the `PlannedTarget`
  type export accepted as-is; the F05 plain-bounded free-text fields → `B-02-08` extended;
  structure-only template validation confirmed with the Phase 4 `parseTemplate` boundary),
  **DR-28** (F06 QA guard extensions confirmed in writing — recursive exact **39**-file
  `packages/shared/src` pin + exact **48**-symbol barrel surface; the eight F06 note rulings —
  the dev bounds the card does not state confirmed as PM defaults in force, the `z.record`
  `__proto__` skip accepted with the no-pollution invariant pinned, `Adjustment.params` string
  values → `B-02-08` extended, duplicate `allowedAdjustmentTypes` / the extra erased
  `AgentSnapshotSession` type / `safeTextSchema` vs plain structural labels /
  guardrails-not-schema-rules accepted as-is, **duplicated module-private enums accepted for
  Phase 2** — a DR-17 deviation forced by the exact barrel pin → `B-02-12`, owned by the
  Phase 8 rule-engine card), **DR-29** (F07 QA guard adaptations confirmed in writing —
  recursive exact **43**-file `packages/shared/src` pin + exact **93**-symbol barrel surface; the
  six F07 note rulings — `REVIEW_ENUMS.feltStrength` = `FELT_STRENGTH_IDS` confirmed as the
  contract and the QA either-list leniency → `B-02-14`, the 17-map translation contract
  confirmed, one `TankValue` alias, no numeric `z.infer` aliases required, unfrozen
  `REVIEW_TRANSLATION_EN` accepted, and F07 uncommitted → `B-02-13`), **DR-30** (F08 round-1 QA
  guard adaptations confirmed in writing — exact **49**-file `src` pin and exact **97**-symbol
  barrel surface — plus the round-1 rulings: `D-01-F08-1` fixed in rework 1 with module-local
  calendar/time-of-day bounds in `review/late.ts`, the accepted instant grammar confirmed, the
  literal `ReviewConfig = typeof REVIEW_CONFIG` typing confirmed with a widening deferred to the
  consuming phase's card), **DR-31** (F08 gate **round 2 ACCEPT at rework loop 1** — `D-01-F08-1`
  **CLOSED** with the delivered test flipping PASS **unedited** and the accepted grammar
  un-narrowed; ML1/ML2/ML5 killed by the delivered test, ML3 by the colocated rows, ML4/ML6/ML7
  recorded as equivalent (4 non-equivalent / 4 killed); QA notes N1-N4 ruled; **`B-02-14`
  CLOSED**; **`B-02-15` authorized** with the commit message, path list and expected fresh-clone
  numbers; **F09 card QA-owned guard line amended** to exact `src` pin 49 → **51** and exact
  barrel surface 97 → **103**, closing the `D-01-F06-1` class before F09 is issued), **DR-32**
  (F09 gate-prep — the dev report's **card omission closed**: a **QA-only, scoping-only adaptation of
  `tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs` is authorized** — the
  `AC-F04-9` leaf scans all of `packages/shared/src` for `/\bstrengthReview/i` / `/\bRunReview\b/`
  and F09 legitimately creates both in `review/schemas.ts`; scope only those two patterns to the two
  F04 modules, keep `/\blapSchema\b/`/`/\bLapSchema\b/` package-wide and byte-identical, add the
  positive ownership pin `… ['review/schemas.ts']` inside the same `it` so `tests/f04` stays
  **121/121** and the Phase-02 guard run returns to **186/186**; the two card-named pins are
  confirmed in writing — exact `src` 49 → **51**, barrel 97 → **103** with the measured six-name
  diff; every later card must also check `tests/phase-02/**` package-wide source scans; **no F09
  commit** until an ACCEPT gate → `B-02-16`), **DR-33** (F09 gate **ACCEPT at rework loop 0** — the
  three guard adaptations confirmed in writing (exact `src` 49 → **51**, exact barrel 97 → **103**,
  the DR-32 F04-scan form); **`D-01-F09-1` fixed now**, QA-only one-line class in
  `tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs` → `B-02-17`; **new standing
  rule: zero `not ok` lines in every `node --test` claim**; **`B-02-16` authorized**; F10/F11
  re-checked, no card amendment; notes N1-N7 ruled), **DR-34** (F10 gate **ACCEPT at rework loop
  0** — the DR-14 `packages/storage` guard adaptation and the `B-02-17` fix confirmed in writing,
  notes N1-N6 ruled (N1 accept `tests/f01` **76/76** via 75 − 5 + 6; N2/N3 → **`B-02-18`**
  non-blocking; N4/N5/N6 accepted), **`B-02-17` CLOSED**, **`B-02-19` authorized**, F11 re-checked
  with no card amendment), **DR-35** (F11 gate **ACCEPT at rework loop 0** — F11 accepted on 6/6
  ACs, the QA 19-test guard biting on the Phase 01 README fixture, `tests/f07` **56/56 with
  `tests/**` untouched**, README diff `21 11`; **`D-01-F11-1` fixed now, QA-only, scoping-only**
  in `tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs` →
  **`B-02-20`**; notes N1-N4 ruled (N1 → **`B-02-22`**, phase regression runs the phase-02 runner
  isolated; N2 → **`B-02-21`**; N3 QA-owned test defect; N4 dev claims reproduced); **`B-02-21`
  authorized**; F11 card QA-owned line amended).
Backlog item `B-02-01` (untracked `apps/web/.vite/` + `.openidea/`) is decided by DR-22.
**F01 gate: `B-02-01` and `B-01-01` closed (DR-22 and DR-20 satisfied); `B-02-02` open (F01 uncommitted — commit authorized, QA fresh-clone re-check).**
**F02 gate: no backlog change beyond the new `B-02-03` (F02 uncommitted — commit authorized, QA fresh-clone re-check); `B-02-02` still open; nothing reopened.**
**F03 gate: new `B-02-04` (F03 uncommitted — commit authorized, QA fresh-clone re-check) and `B-02-05` (deferred `UserSettings` tightening, non-blocking); `B-02-02`/`B-02-03` still open; nothing reopened; F04 card QA-owned guard line amended (PM doc, no scope change).**
**F04 gate: new `B-02-06` (`D-01-F04-1` — stale Phase-01 `tests/f04` dependency guard, pre-existing since F01; QA-only DR-14 adaptation AUTHORIZED for the next QA pass, must close before the Phase 02 gate), `B-02-07` (F04 uncommitted — commit authorized, QA fresh-clone re-check) and `B-02-08` (`exerciseId`/`name` plain bounded strings, non-blocking); `B-02-02`/`B-02-03`/`B-02-04`/`B-02-05` unchanged; nothing reopened; F05 card QA-owned guard line amended (PM doc, no scope change).**
**F05 gate: `B-02-06` CLOSED (QA-only DR-14 adaptation landed, `tests/f04` 121/121); new `B-02-09` (F05 uncommitted — commit authorized, QA fresh-clone re-check, must close before the Phase 02 gate) and `B-02-10` (`Plan.version` ceiling / `peakKm`·`stepKm` bounds for the Phase 4 planner card, non-blocking); `B-02-08` extended to the F05 plain-bounded free-text fields; `B-02-02`/`B-02-03`/`B-02-04`/`B-02-07`/`B-02-05` unchanged; nothing reopened; F06 card QA-owned guard line amended (PM doc, no scope change).**
**F06 gate: new `B-02-11` (F06 uncommitted — commit authorized, QA fresh-clone re-check, must close before the Phase 02 gate) and `B-02-12` (duplicated module-private enum literals — DR-17 deviation forced by the exact barrel pin, owned by the Phase 8 rule-engine card, non-blocking); `B-02-08` extended to `Adjustment.params` string values; `B-02-02`/`B-02-03`/`B-02-04`/`B-02-07`/`B-02-09`/`B-02-05`/`B-02-10` unchanged; nothing reopened; F07 card QA-owned guard line amended (PM doc, no scope change).**
**F07 gate: new `B-02-13` (F07 uncommitted — commit authorized, QA fresh-clone re-check, must close before the Phase 02 gate) and `B-02-14` (the QA bundle test accepting either felt-strength list — PM ruled `REVIEW_ENUMS.feltStrength` = `FELT_STRENGTH_IDS`; F08 QA may pin it exactly, non-blocking); the 17-map translation contract, the single `TankValue` alias, the absent numeric `z.infer` aliases and the unfrozen `REVIEW_TRANSLATION_EN` accepted as-is; `B-02-02`/`B-02-03`/`B-02-04`/`B-02-07`/`B-02-09`/`B-02-11`/`B-02-05`/`B-02-08`/`B-02-10`/`B-02-12` unchanged; nothing reopened; F08 card QA-owned guard line amended (PM doc, no scope change).**
**F08 gate round 1: SEND BACK at rework loop 1 (`D-01-F08-1` — `computeLateByHours` accepts calendar-impossible instants via V8 `Date.parse` rollover while `isoDateTimeSchema` rejects them; fixed now, not backlogged, rework instruction R-01 with allowed files `review/late.ts` + `review/late.test.ts` + the F08 dev report), QA guard adaptations confirmed in writing (DR-30 A: 49-file `src` pin, 97-symbol barrel), dev flags ruled (DR-30 B: literal `ReviewConfig` typing, accepted instant grammar), `B-02-14` satisfied in the F08 suite, new `B-02-15` (F08 commit — deferred while SEND BACK); `B-02-02`…`B-02-12` unchanged; nothing reopened; F08 card clarified (REQ-F08-3 + AC-F08-6, nothing weakened).**
**F08 gate round 2: ACCEPT at rework loop 1 — `D-01-F08-1` CLOSED by QA (delivered test flips PASS unedited, 3/3; 0 open defects; 0 blocker / 0 major / 0 minor); rework stayed in R-01's scope (no F01 import, no new export/file/signature, `src` 49 and barrel 97 unchanged) and the accepted grammar was not narrowed; ML1/ML2/ML5 killed by the delivered test, ML3 by the colocated rows, ML4/ML6/ML7 equivalent; QA notes N1-N4 ruled (DR-31); `B-02-14` CLOSED; `B-02-15` (F08 commit + fresh-clone re-check) AUTHORIZED — commit `phase-02: review config, pain and late helpers [F08]`, explicit paths only, expected numbers in the gate file; F09 card QA-owned guard line amended (49 → 51 files, 97 → 103 symbols); `B-02-02`/`B-02-03`/`B-02-04`/`B-02-07`/`B-02-09`/`B-02-11`/`B-02-13` unchanged and still required before the Phase 02 gate; nothing reopened. Current feature: F09.**
**F09 gate-prep (dev report received, gate not opened): PM ruling DR-32 — the card omission (`tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs`, red because F09 legitimately creates `RunReview`/`StrengthReview` in `review/schemas.ts`) is closed by a QA-only, scoping-only adaptation plus a stricter positive ownership pin; the card's QA-owned line now names three files; the two card-named pins are confirmed in writing (exact `src` 49 → 51, barrel 97 → 103). New `B-02-16` (F09 uncommitted — commit NOT authorized until an ACCEPT gate, must close before the Phase 02 gate); `B-02-02`…`B-02-15` unchanged; nothing reopened. Next: QA verifies F09, then the PM gate.**
**F09 gate: ACCEPT at rework loop 0 (`docs/reports/phase-02/features/F09-review-schemas-gate.md`) — QA verdict PASS WITH NOTES, 0 blocker / 0 major / 1 minor `D-01-F09-1`, 14/14 ACs PASS; F09 296/296 Vitest ×3 + 20/20 `node --test` ×3, QA Phase 02 2291/2291 (43 files), 9/9 mutants killed (M1-M6 + guard G1/G2/G3), `tests/f01` 75/75 (`src` pin 51), `tests/f04` 121/121, barrel pin 103, root `pnpm test` 46 files / 1090 tests ×4 `NODE_ENV`, `pnpm typecheck` 8 `Done`, `pnpm build` = pinned baseline. The three guard adaptations confirmed in writing (DR-33 A: exact `src` 49 → 51, exact barrel 97 → 103, the DR-32 F04-scan form with its definition-form ownership pin and unchanged counts). `D-01-F09-1` (pre-existing F02 guard: `it.each` in a `node:test` file → the four `AC-F02-10` module-existence assertions never ran; `node:test` hides it in `# fail`) is FIXED NOW, QA-only one-line class in `tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs` → `B-02-17`, closed before the F10 gate; not a rework, F09 does not reopen. New standing rule (DR-33 C): every `node --test` claim reports zero `not ok` lines. F10/F11 re-checked (DR-33 E: neither invalidates a `tests/phase-02` package-wide scan, no card amendment); notes N1-N7 ruled. `B-02-16` (F09 commit + fresh-clone re-check) AUTHORIZED — commit `phase-02: review schemas [F09]`, explicit paths only; `B-02-17` opened; `B-02-02`…`B-02-15` unchanged and still required before the Phase 02 gate; nothing reopened. Current feature: F10.**
**F10 gate: ACCEPT at rework loop 0 (`docs/reports/phase-02/features/F10-storage-adapter-and-merge-gate.md`) — QA verdict PASS WITH NOTES, 0 blocker / 0 major / 0 minor, 10/10 ACs PASS; F10 80 Vitest ×3 + 33 `node --test` ×3, QA Phase 02 2371/2371 (47 files), Phase 02 guard run 245/245 with zero `not ok`, 14 mutants / 14 killed, `tests/f01` 76/76 (DR-14 `packages/storage` positive pinning, 5 → 6 assertions), `tests/f04` 121/121, barrel pin 103, root `pnpm test` 49 files / 1140 tests ×4 `NODE_ENV`, `pnpm typecheck` 8 `Done`, `pnpm build` = pinned baseline. The DR-14 `packages/storage` guard adaptation and the `B-02-17` / `D-01-F09-1` fix (`it.each` → `for`, 14/14 with zero `not ok`) confirmed in writing (DR-34 A); `B-02-17` CLOSED; notes N1-N6 ruled (DR-34 C: N1 accept 76/76, N2/N3 → `B-02-18` non-blocking, N4/N5/N6 accepted); `B-02-19` (F10 commit + fresh-clone re-check) AUTHORIZED — commit `phase-02: storage adapter and merge [F10]`, explicit paths only, `package.json`/`pnpm-lock.yaml` out; `B-02-16`'s commit landed at `45161f2` with its fresh-clone re-check still outstanding; F11 re-checked, no card amendment; `B-02-02`…`B-02-16` unchanged and still required before the Phase 02 gate; nothing reopened (no F10 defect). Current feature: F11.**
**F11 gate: ACCEPT at rework loop 0 (`docs/reports/phase-02/features/F11-readme-phase2-refresh-gate.md`) — QA verdict PASS WITH NOTES, 0 blocker / 0 major / 1 minor `D-01-F11-1` (a pre-existing QA-owned F01 guard, NOT F11 code), 6/6 ACs PASS; F11 QA 19/19 `node --test` ×3 with 0 `not ok` (7 acceptance + 12 negative controls, biting on the committed Phase 01 README fixture), `tests/f07` 56/56 with `tests/**` untouched, README diff `21 11` in the three permitted regions only, `tests/f01` 76/76, `tests/f02`…`f07` 512/512, Phase 02 Vitest 2371/2371 (47 files), Phase 02 `node --test` 264/264 (working tree) and 243/245 in a fresh clone at `5db4d7e`, root `pnpm test` 49 files / 1140 tests ×4 `NODE_ENV`, `pnpm typecheck` 8 `Done`, `pnpm build` = pinned baseline. `D-01-F11-1` (`tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs` 12/14 in a clone: `existsSync(apps/web/.vite)` cannot hold in a clone, and `git check-ignore -v apps/web/.vite` without a trailing slash exits 1 against a directory-only pattern while `apps/web/.vite/` exits 0 → `.gitignore:10:.vite/` — the config is correct, the probe form is wrong) is FIXED NOW, QA-only, scoping-only → `B-02-20` (cache-presence test working-tree-aware, ignore probe path-existence-independent, bite proof in the clone, closure = fresh clone 264/264 with zero `not ok`, per-file count as measured, default 14); not a rework, F11 does not reopen. Notes N1-N4 ruled (DR-35 C: N1 → `B-02-22` non-blocking and the phase regression runs the phase-02 runner isolated; N2 → `B-02-21`; N3 QA-owned test defect, correctly not edited mid-pass; N4 dev-report claims reproduced). `B-02-21` (F11 commit `phase-02: README Phase 2 refresh [F11]`, explicit paths only, then the fix commit `phase-02: clone-safe f01 vite-ignore guard [gate]`, then QA fresh-clone re-check at that HEAD) AUTHORIZED — that one clone also closes the ten outstanding `B-02-02`/`B-02-03`/`B-02-04`/`B-02-07`/`B-02-09`/`B-02-11`/`B-02-13`/`B-02-15`/`B-02-16`/`B-02-19` items, which are blocked only by `D-01-F11-1`. F11 card QA-owned line amended to name the authorized file; `B-02-05`/`B-02-08`/`B-02-10`/`B-02-12`/`B-02-18` unchanged; nothing reopened (no F11 defect). ALL ELEVEN FEATURES ACCEPT — next: Phase 02 completion (commits, fix, fresh-clone re-check, full phase regression, `phase-report.md`, `phase-gate.md`, `awaiting_owner`).**

**Phase 02 gate (DR-36): PASS — 11/11 feature gates ACCEPT (F08 at rework loop 1; F01–F07, F09, F10, F11 at rework loop 0), 0 blocker / 0 major / 0 minor open; QA full phase regression PASS from a clean clone at `1984cef` (`phase-regression-report.md`, 0 defects): install 0, lint 0, `pnpm typecheck` 8 `Done`, `pnpm test` 49 files / 1140 tests ×4 `NODE_ENV`, format 0, `pnpm build` = pinned baseline, `test:e2e` 0, `wrangler deploy --dry-run` 0, `tests/f01` 76/76, `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` 121/121, `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` 56/56 = 512/512 (zero `not ok`), Phase 02 `node --test` 264/264 ×3 (zero `not ok`), isolated Phase 02 Vitest 47 files / 2371 tests ×3 (+ production), `packages/shared/src` 51 files, barrel 103, `packages/storage` 4 files / 51 tests, 213 spec-derived probe assertions ×4 host `TZ`; the twelve outstanding items are CLOSED (`B-02-02`, `B-02-03`, `B-02-04`, `B-02-07`, `B-02-09`, `B-02-11`, `B-02-13`, `B-02-15`, `B-02-16`, `B-02-19`, `B-02-20`, `B-02-21`), regression notes N-R-01…N-R-08 ruled, `B-02-05`/`B-02-08`/`B-02-10`/`B-02-12`/`B-02-18`/`B-02-22` stay open non-blocking; `phase-report.md` + `phase-gate.md` written; state `awaiting_owner`; owner gate REQUIRED, milestone tag not yet; no `OWNER_APPROVED.md`, nothing merged, nothing tagged. Next: owner review (`OA-05` + approve/reject).**

## Phase 01 Features

- [x] F01 workspace + root tooling + placeholder packages — gate ACCEPT (QA PASS WITH
  NOTES; 0 blocker, 0 major, 2 minor -> backlog B-01-01, B-01-02; B-01-02 closed at F02 gate)
- [x] F02 API worker: Hono + `GET /api/health` + D1 binding config — gate ACCEPT (QA PASS
  WITH NOTES; 0 blocker, 0 major, 1 minor D-01-F02-1 accepted as-is -> B-01-04 closed;
  observation B-01-05; DR-08 recorded)
- [x] F03 web app shell (Vite + React + Tailwind + router + nav) — gate ACCEPT (QA PASS WITH
  NOTES; 0 blocker, 0 major, 2 minor -> backlog B-01-06, B-01-07); rework loop 0.
  Delivered: `apps/web` (`@coach/web`) Vite + React 19 + Tailwind v4 (`@tailwindcss/vite`)
  + react-router 7 route tree (`/`, `/plan`, `/reviews`, `/settings`, `*`) inside a shared
  `AppShell` (header, 4-item `<nav aria-label="Primary">`, `<main>`), 5 placeholder pages,
  4 colocated test files (35 tests) + a source-scan guard test; root `vitest.config.ts`
  gained `apps/web` -> jsdom + `test.env: { NODE_ENV: 'test' }`. `pnpm lint` / `typecheck`
  (8 `Done` lines) / `test` (14 files, 64 tests) / `format:check` / `build` all exit 0;
  first real build evidence (`dist/index.html` + JS + CSS). DR-09 dependency contract
  verified (3 `apps/web` dev additions, single `wrangler@4.173.1`, bundle byte-identical).
- [x] F04 web calls `/api/health` (zod client, dev proxy, Home status) — gate ACCEPT (QA PASS
  WITH NOTES; 0 blocker, 0 major, 1 minor `D-01-F04-1` accepted as a test-scope scoping
  adaptation -> backlog `B-01-08` closed, DR-10 recorded); rework loop 0. Delivered:
  `apps/web/src/api/health.ts` (zod strict `healthResponseSchema`, `HEALTH_ENDPOINT =
  '/api/health'`, `HEALTH_TIMEOUT_MS = 5000`, `HealthResult`, `fetchHealth` — never throws,
  never logs, `AbortController` + cleared timer, 4 reason codes only), `routes/HomePage.tsx`
  (`Checking API…` / `API: ok` + `service` as untrusted text / `API: unreachable (<reason>)`,
  abort on unmount), `components/AppShell.tsx` nav active state via `Link` +
  react-router `matchPath` (`REQ-F04-10`), `vite.config.ts` dev proxy `/api` →
  `http://127.0.0.1:8787`, `apps/web/package.json` + `zod ^4.6.7` (DR-06 allowlist);
  `apps/web` colocated tests 7 files / 127 tests, root 17 files / 156 tests. `pnpm lint` /
  `typecheck` (8 `Done`) / `test` / `format:check` / `build` all exit 0. **Carryovers closed:**
  `B-01-06` (nav active state; F03 assertion flipped PASS unedited, `tests/f03` 75/75) and
  `B-01-07` (`tests/f01` 71/71 with DR-06 as amended by DR-09). QA ran a negative mutation set
  (M1-M8) and every mutation failed the new tests.
- [x] F05 PWA: manifest, icons, service worker, offline shell — gate ACCEPT (QA PASS WITH
  NOTES; 0 blocker, 0 major, 0 minor, 7 notes triaged in the gate report); rework loop 0.
  Delivered: `apps/web/src/pwa/pwaConfig.ts` (`pwaManifest` — `name 'Running Coach'`,
  `short_name 'Coach'`, `start_url '/'`, `scope '/'`, `display 'standalone'`,
  `theme_color '#0f172a'`, `background_color '#f8fafc'`, two icon entries with
  `sizes`/`type`/`purpose: 'any'`; `runtimeCaching` = one `{ urlPattern: /\/api\//, handler:
  'NetworkOnly' }`; `pwaWorkboxOptions` = `globPatterns ['**/*.{js,css,html}']` +
  `navigateFallback '/index.html'` + `navigateFallbackDenylist [/^\/api\//]` + `runtimeCaching`;
  module imports nothing) + 2 colocated test files (21 tests); `vite.config.ts` registers
  `VitePWA({ registerType: 'autoUpdate', injectRegister: 'auto', devOptions: { enabled: false },
  manifest, workbox })` after `react()`/`tailwindcss()` with the F04 proxy byte-identical;
  `index.html` gains `<meta name="theme-color" content="#0f172a" />`;
  `public/icons/icon-{192,512}.png` (synthetic 8-bit RGBA PNGs); `apps/web` adds devDependency
  `vite-plugin-pwa ^2.0.0` (resolved 2.0.0, DR-06 allowlist, DR-11 A; no direct `workbox-*`
  declaration). Build emits `dist/manifest.webmanifest` (0.43 kB), `dist/registerSW.js`
  (0.13 kB), `dist/sw.js` (1312 B), `dist/workbox-*.js`, `dist/icons/*` — precache 7 entries /
  347.43 KiB, **no `/api/` URL**; `/api/` is `NetworkOnly` (no cache read/write) and denied the
  SPA fallback; no SW in dev. Root `pnpm test` 19 files / 177 tests (was 17/156); `pnpm lint` /
  `typecheck` (8 `Done`) / `format:check` / `build` all exit 0. **`B-01-11` closed** (fresh
  clone at the F04 commit `123b0b4` matched every number). Three QA `tests/f03` adaptations
  confirmed in writing per DR-10 (`tests/f03` 72/75 → 75/75) — **DR-11 B**; dependency and bump
  rules — **DR-11 A**. `apps/web/src/source-scan.test.ts` untouched (DR-10 rule 1 followed).
  `AC-F05-11` (offline load in a browser) stays owner action `OA-03`, now actionable.
- [x] F06 dev-only "Load demo profile" stub (DR-01) — gate **ACCEPT at rework loop 1**
  (`features/F06-web-demo-profile-stub-gate.md`; QA round 1 verdict **PASS**, `D-01-F06-1`
  **closed**, 0 open defects, 0 blocker, 0 major, 0 minor). Delivered:
  `apps/web/src/dev/LoadDemoProfileStub.tsx` (one `<button type="button">` labelled exactly
  `Load demo profile`; on click writes only
  `localStorage.setItem('coach.dev.demoProfileStub', '1')` inside a try/catch and renders the
  exact text `Demo profile stub loaded — placeholder only, no training data` once; idempotent
  on repeat clicks; no fetch/console/dynamic HTML; fluid layout) + colocated
  `LoadDemoProfileStub.test.tsx` (10 tests); `apps/web/src/routes/SettingsPage.tsx` mounts it
  under `{import.meta.env.DEV ? <LoadDemoProfileStub /> : null}` below the placeholder
  paragraph (`<h1>Settings</h1>` and nav unchanged) + `SettingsPage.test.tsx` (7 tests, DEV
  true/false matrix); `apps/web/src/source-scan.test.ts` DR-10 one-file `localStorage`
  exemption with stricter pins (13 tests). Evidence: `AC-F06-1..AC-F06-10b` all PASS;
  production `dist/**` free of `Load demo profile` / `coach.dev.demoProfileStub` /
  `LoadDemoProfileStub` / `Demo profile stub loaded` (`AC-F06-5`, grep exit 1 over all 9 dist
  files + `tests/f06/build.test.mjs` 5/5); root `pnpm test` **21 files / 202 tests in all four
  `NODE_ENV` environments** (unset, `development`, `test`, `production`); `tests/f06`
  **56/56** (×3); `B-01-12` **closed** (F05 fresh-clone re-check at `25db9e9` matched every
  number). Round-0 history: QA verdict **FAIL** with 1 major `D-01-F06-1` — `pnpm test` from
  the root failed 196/197 with `NODE_ENV` unset/`development` because the F03 colocated
  `apps/web/src/routes/pages.test.tsx` asserted zero buttons on `SettingsPage` while F06
  correctly renders the dev-only stub when `import.meta.env.DEV === true` (Vitest resolves
  `DEV` from the ambient shell `NODE_ENV`); the file had been omitted from the round-0 Allowed
  Files (PM card omission). Rework 1 authorized it (+ `REQ-F06-9` / `AC-F06-10`) and the fix
  made it DEV-aware and env-independent (`vi.stubEnv('DEV', …)` + `vi.unstubAllEnvs()`,
  5 pages × 2 DEV branches = 10 cases, F03 contract kept in both branches, buttons pinned
  DEV-aware — 0 on the four non-Settings pages in both branches, 0 on Settings with DEV false,
  exactly 1 named `Load demo profile` with DEV true); no product/config change in round 1 and
  no assertion weakened. Three QA carryover adaptations confirmed in writing (**DR-12 A**);
  QA added the guard `tests/f06/node-env-invariance.test.mjs` (+4 tests). **`B-01-16` closed**
  — F06 is committed at `a663a76` and its fresh-clone re-check matched every expected number.
- [x] F07 `test:e2e` placeholder + README setup commands — gate **ACCEPT (rework loop 0)**
  (`features/F07-readme-e2e-placeholder-gate.md`; QA verdict **PASS WITH NOTES**, 0 blocker,
  0 major, 0 minor — "None found"). Delivered: `scripts/test-e2e-placeholder.mjs`
  (dependency-free Node ESM, single import `node:process`, one stdout line — `test:e2e
  placeholder: the end-to-end suite is not implemented in Phase 1. Real browser e2e coverage
  (Playwright) arrives in Phase 9 (onboarding and dashboard UI). No tests were run and no
  results are reported.` — `process.exitCode = 0`, never reads `process.argv`, no
  network/I/O/child process) and root `README.md` (summary → prerequisites (Node ≥ 20, corepack
  pnpm `10.18.0`, "No secrets and no `.env` files are needed in Phase 1.") → `pnpm install` →
  `pnpm dev` (5173/8787) → `dev:web`/`dev:api` → checks (lint/typecheck/test/build/format:check
  + manual owner browser checks) → `pnpm test:e2e` with the placeholder warning → the
  sanctioned `pnpm --filter @coach/api exec wrangler deploy --dry-run` → owner-only
  `deploy:api`/`deploy:web` ("Agents never run them") → the 11-key `## Root scripts` inventory
  → workspace layout → what exists / what does not exist yet; no secrets, no external URL,
  `.env` only in the required negative line). Root `package.json` **unchanged** (`test:e2e`
  exact since F01). Evidence: `AC-F07-1..8` / `REQ-F07-1..7` all PASS; `pnpm test:e2e` exit 0
  with the one-line notice, 0 matches for `pass|passed|passing|green` and for digit+test-word
  patterns; `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 (**8**
  `Done`), `pnpm test` **21 files / 202 tests** in all four `NODE_ENV` environments,
  `pnpm format:check` 0, `pnpm build` 0 (precache 7 entries / 347.71 KiB), dry-run 0; dev
  smoke `pnpm dev:api` → 200 health, `pnpm dev:web` → 200 HTML, `pnpm dev` → both. QA
  `tests/f07` **56/56** (7 files, ×3); `tests/f01` **71/71** (DR-13 A adaptation), f02 38/38,
  f03 76/76, f04 120/120, f05 89/89, f06 56/56 — **506 tests, zero red**. **`B-01-16` closed**
  (fresh `git clone` at the F06 commit `a663a76` matched every expected number — F06 does not
  reopen). New **`B-01-17`**: F07 uncommitted — orchestrator commit **authorized**, QA
  fresh-clone re-check at the F07 commit, must close before the phase-01 gate. Records:
  **DR-13** (A: PM written confirmation of the QA `tests/f01/scope-boundary.test.mjs`
  adaptation — "no `scripts/` yet" became positive pinning, scoping-only and stricter; B: the
  `.env` rule for docs; C: real browser e2e starts in Phase 9, confirmed).
- Phase 01 completion record (closed at the phase gate): **`B-01-17` closed** — F07 committed
  at `dcc44045f2109d619d5d3d17d9bb422a748521b4` (`phase-01: test:e2e placeholder and README
  setup commands [F07]`; the commit contains neither `.openidea/` nor the `.commandcode/taste/
  taste.md` change, QA `N-06`), and QA's **full phase regression from a fresh `git clone` at
  that commit** (`docs/reports/phase-01/phase-regression-report.md`, verdict **PASS**, 0
  defects) matched every expected number: clone `git status --porcelain` empty before and after,
  `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`),
  `pnpm test` **21 files / 202 tests** in all four `NODE_ENV` environments, `pnpm format:check`
  0, `pnpm build` 0 (PWA artifacts, precache 7 entries / 347.71 KiB), `pnpm test:e2e` 0 with the
  one-line Phase 9 notice, `pnpm --filter @coach/api exec wrangler deploy --dry-run` 0,
  `tests/f01` **71/71**, `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` 120/120, `tests/f05`
  89/89, `tests/f06` 56/56, `tests/f07` **56/56** — **506/506**. PM then wrote
  `docs/reports/phase-01/phase-report.md` + `phase-gate.md` (owner gate **REQUIRED**, milestone
  tag **not yet**), set `state.md` to **`awaiting_owner`**, and updated `status.md`,
  `backlog.md` (`B-01-18` opened and closed), `owner-actions.md`, `memory-bank/activeContext.md`
  and this file. **The owner then approved Phase 01 on 2026-12-15**
  (`docs/reports/phase-01/OWNER_APPROVED.md` — "Approved. Continue to next phase.",
  authorized phase 02), which unblocked branch `phase-02-shared-schemas`; no milestone tag
  (`m1-ready` is only eligible after Phase 11 owner approval).
- Owner review checklist at the Phase 01 gate (`docs/reports/owner-actions.md` §"Phase 01
  owner review"): `OA-01` (health visible in the browser), `OA-02` (375 px manual check) and
  `OA-03` (offline app shell — `AC-F05-11`) were due before approval and the owner approved;
  `OA-04` (hosting target / real D1 id) stays open for Phase 12. **Corrected at the Phase 04 F01
  gate (DR-52 B):** no owner report of the three manual checks exists, so those rows are
  `pending — not yet reported by the owner` again; Phase 01 remains closed and approved.
- Open backlog carried into Phase 2 planning (none blocking): `B-01-01` — **closed at the
  Phase 02 F01 gate** (DR-20 satisfied: no root script change, QA-owned workspace guard in
  `tests/f01/workspace-contract.test.mjs`, `pnpm typecheck` 8 `Done`), `B-01-03`/`B-01-05`/
  `B-01-09`/`B-01-10`/`B-01-15` (observations), `B-01-13` (candidate later card). README drift
  is a later-card duty (Phase 02 F11); real browser e2e arrives in **Phase 9** (DR-13 C).
  `B-01-11`, `B-01-12`, `B-01-16`, **`B-01-17`** and **`B-01-18`** are **closed**.
- Build evidence: gate-accepted at F03, updated at F04, F05 and F06, confirmed in the phase
  regression — `pnpm build` runs
  `apps/web` `vite build` and emits `dist/index.html` (**0.57 kB**; F03 emitted 0.40 kB, F05
  added the `theme-color` meta — `B-01-18`) + CSS **7.22 kB** + JS
  **348.14 kB** (gzip 108.18 kB; was 263.85 kB / 83.73 kB before `zod`, see `B-01-10`), built
  CSS carrying `.flex`, `.flex-wrap`, `.min-h-11`, `.w-full`; since F05 also
  `dist/manifest.webmanifest` (0.43 kB), `dist/registerSW.js` (0.13 kB), `dist/sw.js`
  (1312 B), `dist/workbox-*.js` and `dist/icons/icon-{192,512}.png`; precache 7 entries /
  **347.71 KiB** with no `/api/` entry; no external origin in built HTML/CSS/manifest;
  `/api/health` appears exactly once in the bundle with no sibling endpoint; after F06 the
  built assets contain none of `Load demo profile`, `coach.dev.demoProfileStub`,
  `LoadDemoProfileStub`, `Demo profile stub loaded`. F07 changed no build output; `pnpm
  test:e2e` now runs the honest placeholder script (exit 0, one-line Phase 9 notice, no test
  results).

## Setup

- [x] Command Code multi-agent workflow setup
- [x] Git repo initialized with main + integration
