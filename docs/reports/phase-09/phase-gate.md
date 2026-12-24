# Phase 09 Gate

- Feature gates: **all ACCEPT** — **4/4** (F01, F02, F03, F04, each at rework loop 0 — the phase's
  rework budget is **unspent**); **0 blocker / 0 major / 0 minor open**
- Regression: **PASS** — QA full Phase 01–09 regression, **0 product defects**; one deterministic
  stale Phase 06 pin `D-09-R-01` ruled a PM enumeration gap and **CLOSED** by the DR-118 QA-only
  exact/stricter one-file re-pin; one fresh clone outside the repository
  (`docs/reports/phase-09/phase-regression-report.md`)
- Owner gate: **REQUIRED** — state **`awaiting_owner`**
- Milestone tag: **not yet** (`m1-ready` is only eligible after the Phase 11 owner approval)
- Next: **stop for owner review** (WORKFLOW §3-4); **no `OWNER_APPROVED.md`, no merge, no tag**

## Gate summary

| Item | State |
|---|---|
| Phase / title | 09 — onboarding, dashboard UI, 7E review displays (no AI) |
| Branch / HEAD | `phase-09-ui` / **`e67f8ce`** (`phase-09: phase 6 plan-page acceptance re-pin and phase regression [gate]` = the DR-118 one-file re-pin + the regression report); features at `b45c93f` F01 · `dc6cd4e` F02 · `c4aa16e` F03 · `99fb5af` F04 |
| Phase 09 commits | range `d3e02e3..e67f8ce` = **207 files, +37 688 / −796**; gate commit 4 files, `+503 / −27` (`tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx`, the regression report, `memory-bank/{activeContext,progress}.md`) |
| Feature order | F01 → F02 → F03 → F04 (one at a time, QA test authoring in parallel) |
| Rework loops | **0** (unspent — F01, F02, F03, F04 all at loop 0) |
| Blocked | **no**; escalations open: **none** (DR-107 … DR-118 are recorded, owner-overridable defaults) |
| Records | DR-107 … **DR-119** (`DR-119` = this phase gate) |
| Deliverable | `apps/web/src`: `app/**` (`AppServices` seam, `useResource`), `config/flags.ts` (`ai_coach: false`), `ui/**` (states, `ChartFrame`, formatters, one `translation.ts`), `components/AppShell.tsx`, 11 routes + 7-link nav, `onboarding/**` + `fitness/**` (wizard 1-6, built-in template copy, labelled Appendix A demo profile), `advice/**` + `dashboard/**` (context builder, `runEngine` + dedup, Accept/Reject/Undo + diff, Home, Advice, Plan weeks + session detail, Activity detail, Strength log, Trends + 7E displays), `reviews/**` (Sunday weekly review card). **No** `packages/**`, `apps/api/**`, `db/**`, `templates/**`, `scripts/**`, root manifest/config change (measured 0) |
| Scope | Onboarding + dashboard UI + Review 7E. **No AI / Coach tab / AI call / gateway URL, no new external dependency** (three internal `workspace:*` links only), **no Playwright** (DR-109), no Strava |
| State file | `docs/reports/phase-09/state.md` → **`awaiting_owner`** |
| Report | `docs/reports/phase-09/phase-report.md` |
| Owner action | **`OA-12`** — accept or override the recorded Phase 09 defaults (`docs/reports/owner-actions.md` §"Phase 09 owner review") |
| Time | **Step 7 cap 10 h — not certifiable**: measured wall span `2026-12-23T18:36:57` → closeout `2026-12-24T14:05:27` (+07:00) = **19 h 28 min 30 s**, containing an unattended overnight gap of **15 h 51 min 59 s**; logged rows `18:36:57` → `13:23:32` = 18 h 46 min 35 s; **active time not certifiable** (durations on 2 of 7 rows: PM plan 10 min 13 s, F02 gate ~30 min; dev/QA rows wall spans only; 3 rows carry `~`; QA phase-end tail unlogged) — phase-report §Time |

## Regression evidence (QA, verdict PASS, 0 product defects)

- **The committed state and the measured state are the same.** The DR-118 QA-only re-pin of one test
  file (`tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx`, still 2 `it` tests) and the
  regression report are **committed at `e67f8ce`**, so the branch HEAD is the state the regression
  measured green.
- Fresh clone **outside** the repository (`git clone --no-hardlinks … $SCRATCHPAD/clone-p09`) at
  `99fb5af`, `git status --porcelain` **0 lines** before the first command and after all runs; no
  `git` write, no deploy, no secret command.
- Root: install 0 · lint 0 · format 0 · **typecheck 8 `Done`** · `pnpm test` **168 files / 2964 tests**
  under `NODE_ENV` unset, `development`, `test` and `production` (the first production run hit the
  known `SettingsPage` flake only — isolated **3 × 26/26**, rerun **168 / 2964**; `B-09-13`, no test
  tuned) · build 0 (385 modules; precache **8 entries / 1283.41 KiB**) · `pnpm test:e2e` 0 (Phase 1
  placeholder) · `wrangler deploy --dry-run` 0.
- Durable guard layer: **1403 / 1403 `node --test` assertions, zero `not ok`** — `tests/f01…f07`
  **533** (79 / 38 / 83 / 129 / 92 / 56 / 56) + `tests/phase-02…08` **805** (271 / 207 / 148 / 57 /
  62 / 60) + `tests/phase-09` **65** (7 files).
- Isolated runners: phase-02 **47 / 2372** · phase-03 **44 / 742** · phase-04 **48 / 1100** ·
  phase-05 **29 / 553** · phase-06 **27 / 142** (after the DR-118 re-pin; was 26 / 141) · phase-07
  **31 / 184** · phase-08 **35 / 164** · phase-09 **29 / 190**.
- **All Phase 9 acceptance criteria PASS**: `AC-F01-1…12`, `AC-F02-1…13`, `AC-F03-1…11`,
  `AC-F04-1…12`; onboarding wizard 1-6 + Fitness + demo profile; Home / Advice + engine integration;
  Plan / Activity / Strength / Trends + 7E displays; 375 px / 44 px / a11y / keyboard / dark-light /
  offline; **no AI / Coach tab / AI call / gateway URL**; no external dependency beyond the three
  workspace links; the Phase 06 `/plan` page contract (REQ-F03-8 / AC-F03-11) re-verified with the
  re-pin.
- **2-year render ≤ 1000 ms — PASS (test environment only):** median **165.0 ms** full run (runs
  541.9 / 165 / 134), **1316 DOM nodes**; isolated **85.3 ms**, 1316 nodes; budget 1000 ms. jsdom
  only — no real-device claim (`B-09-02`).
- **The one red (`D-09-R-01`) — CLOSED (DR-118).** The fresh-clone pass was FAIL on one deterministic
  stale Phase 06 `/plan` acceptance pin (expected 3 `<p>`; the delivered F04 `PlanPage` renders 2;
  phase-06 runner 26/27 files, 141/142). Ruled a **PM enumeration gap** (not in F04's 15 re-pinned
  files; DR-111 C read as the class of pin), **no production defect, no rework**. QA's exact/stricter
  re-pin (2-`<p>` idle shape + `Import an activity` `<h2>` + placeholder strings absent + positively
  pinned real `PlanView` content, empty state and error state; no regex broadened, no
  `skip`/`todo`/`only`, no tolerance or timeout change) closed it: **27 files / 142 tests**, exit 0.
  **Production defects: 0 confirmed.**
- Out of scope by decision, not omission: AI (`packages/agent`, gateway), Playwright / real-browser
  e2e (`B-09-05`), Strava (Phase 15), mutation testing, timezone matrix, per-feature clones.

## Backlog at this gate

**Closed (7):** **`B-09-14`** (the DR-111 B phase-end pass — QA regression PASS, `D-09-R-01` closed
by DR-118, PM phase report + gate + `OA-12`), **`B-09-06` / `B-09-08` / `B-09-10` / `B-09-12`**
(F01–F04 commits landed at `b45c93f` / `dc6cd4e` / `c4aa16e` / `99fb5af` and in the clone ancestry;
status drift corrected at DR-118), **`B-09-07`** (F01 documentation defects, closed DR-114),
**`B-07-07`** (`HomePage` render-body services, closed at the F01 gate).

**Open, non-blocking (8, each owned by the owner or a later card):** **`B-09-01`** (TanStack Query
absent — `useResource` shipped; owner decision at `OA-12`), **`B-09-02`** (2-year perf measured in
jsdom only — Phase 11 hardening), **`B-09-03`** (onboarding reload / real layout engine — bound to
`B-09-05`), **`B-09-04`** (dark/light has no manual toggle — owner decision at `OA-12`), **`B-09-05`**
(the real-browser Playwright milestone — owner decision; single owner of `B-06-11` and `B-07-02`),
**`B-09-09`** (`@coach/planner` has no `exports` map — relative bridge + `@ts-expect-error`, no test
fails; owner a later `packages/planner` manifest card), **`B-09-11`** (metric-only distances; owner a
later units card), **`B-09-13`** (pre-existing `SettingsPage` timing flake; owner a later QA
test-stability card). Carried Phase 01–08 items stay open (`B-02-05` AI half, `B-08-06`, `B-08-09`,
`B-08-14`, …); **no earlier item reopens**.

## Owner review (`OA-12`)

`docs/reports/owner-actions.md` §"Phase 09 owner review" — accept or override **DR-107 … DR-118**,
with particular attention to: **no Playwright** (`B-09-05`), the **`@coach/planner` `exports` gap**
(`B-09-09`), the **Trends presentation** (SVG series + text summary, not a per-value table), the
**perf claim being test-environment only** (`B-09-02`), and the **time-log result**. Only the owner
writes `docs/reports/phase-09/OWNER_APPROVED.md` (`Authorized next phase: 10`); the orchestrator then
merges `phase-09-ui` into `integration` (**no milestone tag**).
