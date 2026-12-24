# Phase 09 Report — onboarding, dashboard UI, 7E review displays (no AI)

## Summary

Phase 09 turns the M1 monitoring app into a usable mobile-first PWA in `apps/web`: a six-step
onboarding wizard that turns plain race results into VDOT, paces and a feasibility check and then
generates a saved plan; the read screens (Home, Plan, Activity detail, Trends, Strength log, Fitness,
Settings); a rule-based **Advice** tab with accept / reject / undo and a diff; and the Review 7E
displays (felt strength, RPE, pain, challenges, readiness history, Sunday weekly review). Everything
is local, offline, 375 px, 44 px targets, accessible, dark/light. **No Coach/AI tab, no AI call, no
gateway URL, no AI setting** (`FLAGS.ai_coach = false`; the only fetch site is
`apps/web/src/api/health.ts` → `/api/health`). **No new external dependency** — `apps/web` adds
exactly the three internal `workspace:*` links (`@coach/fitness`, `@coach/planner`,
`@coach/coach-engine`); the lockfile delta is the `apps/web` importer only. **No Playwright**
(DR-109): `pnpm test:e2e` stays the honest Phase 1 placeholder; verification is Vitest + jsdom.

Delivered in `apps/web/src`: `app/**` (`AppServices` seam, `useResource`, `services.tsx`),
`config/flags.ts`, `ui/**` (states, `ChartFrame`, formatters, one `translation.ts`),
`components/AppShell.tsx`, `routes/**` (11 routes, 7-link nav in order, one `h1` in one `<main>`),
`onboarding/**` + `fitness/**` (wizard 1-6, built-in template copy, labelled Appendix A demo
profile), `advice/**` + `dashboard/**` (context builder, `runEngine` with dedup, Accept/Reject/Undo,
Home + Advice cards, Plan weeks + session detail, Activity detail, Strength log, Trends + 7E
displays), `reviews/**` (Sunday weekly review card). **No change** to `packages/**`, `apps/api/**`,
`db/**`, `templates/**`, `scripts/**`, root `package.json` or `vitest.config.ts` (measured in the
range diff).

Phase record: branch `phase-09-ui`, HEAD **`e67f8ce`** (`phase-09: phase 6 plan-page acceptance re-pin
and phase regression [gate]` — the DR-118 one-file re-pin + the regression report). Feature commits
`b45c93f` F01 · `dc6cd4e` F02 · `c4aa16e` F03 · `99fb5af` F04; range `d3e02e3..e67f8ce` = **207
files, +37 688 / −796**; gate commit 4 files, `+503 / −27`. **4/4 feature gates ACCEPT at rework
loop 0** (no rework consumed in the phase); **QA full Phase 01–09 regression PASS — 0 product
defects** (`D-09-R-01` closed by DR-118). Decisions **DR-107 … DR-118** (+ **DR-119** = this phase
gate); plan `plan.md`; state `state.md` (**`awaiting_owner`**); regression
`phase-regression-report.md`; time log `time-log.md`.

## Features Accepted

| Feature | Gate | Evidence |
|---|---|---|
| F01 — app foundation: 3 workspace links, `AppServices` seam + `useResource`, route tree / 7-link nav, UI primitives, `ai_coach` flag, real Settings screen, `HomePage` render-body fix (`B-07-07`) | **ACCEPT** (rework loop 0) — `features/F01-app-foundation-gate.md`, **DR-114** | QA **PASS**, 0 defects, 0 adaptations, **AC-F01-1 … AC-F01-12 PASS**; F01 Vitest **50/50** (5 files, cap 50) + F01 `node --test` pins **19/19 ×2**; root `pnpm test` 150 files / 2839 tests ×2 `NODE_ENV`, typecheck **8** `Done`, lint/format/build 0 (precache 8 / 994.20 KiB — record only); 26 QA-owned pin re-pins (exact/stricter; 12 outside DR-111 C's named list — PM enumeration gap recorded, class-of-pin reading). `B-07-07` **CLOSED**. |
| F02 — onboarding wizard 1-6 + Fitness screen + labelled Appendix A demo profile | **ACCEPT** (rework loop 0) — `features/F02-onboarding-and-fitness-gate.md`, **DR-115** | QA **PASS**, **0 production defects**, **AC-F02-1 … AC-F02-13 PASS**; F02 Vitest **49/49** (9 files, cap 50) ×2 + F02 pins **11/11 ×2**; affected phase/root guards **510/510**; root 150 files / 2839 tests ×2 `NODE_ENV`; precache 8 / 1113.55 KiB (record only); ≤ 60 interactions pinned; 9 QA-owned pin re-pins. **`B-09-09`** opened (`@coach/planner` has no `exports` map — relative bridge + `@ts-expect-error`, no test fails). |
| F03 — Home dashboard + Advice tab + engine integration | **ACCEPT** (rework loop 0) — `features/F03-dashboard-home-advice-gate.md`, **DR-116** | QA **PASS**, **0 production defects**, 2 QA-owned test-code defects fixed (no assertion weakened), **AC-F03-1 … AC-F03-11 PASS**; F03 Vitest **47/47** (6 files, cap 50) ×2 + F03 pins **17/17 ×2**; full Phase 09 QA 146/146; affected guards **762/762** + remaining **587/587**; root 158 files / 2916 tests ×2 `NODE_ENV`; precache 8 / 1225.18 KiB (record only); 10 QA-owned pin re-pins. **`B-09-11`** opened (metric-only distances, non-blocking). |
| F04 — Plan (weeks + session detail), Activity detail, Strength log, Trends + 7E displays | **ACCEPT** (rework loop 0) — `features/F04-plan-activity-trends-7e-gate.md`, **DR-117** | QA **PASS**, **0 production defects**, 0 open, **AC-F04-1 … AC-F04-12 PASS**; every first-run red QA-owned (no assertion weakened, **no production code changed**); F04 Vitest **44/44** (9 files, cap 50) ×2 + F04 pins **18/18 ×2**; full Phase 09 QA **190/190** (29 files); Phase 09 node pins **65/65**; root guards 533/533 + Phase 02–08 guards 805/805; root 168 files / 2964 tests ×2 `NODE_ENV`; precache 8 / **1283.41 KiB** (record only); 15 QA-owned pin re-pins. Rule notes: perf claim **test-environment only**; **Trends presentation** (SVG series + text summary, not a per-value table) recorded for `OA-12`; pre-existing `SettingsPage` flake → **`B-09-13`**. |

Feature gate totals: **4/4 ACCEPT**, **0 blocker / 0 major / 0 minor open**, **0 rework loops
consumed** (the phase budget is unspent). No acceptance criterion, threshold, tolerance, guardrail or
test was weakened, skipped or deleted anywhere in the phase. QA caps held: F01 50 / F02 49 / F03 47 /
F04 44 Vitest tests (cap 50 each) and 2 / 1 / 2 / 2 guard files (cap 15 each). No mutation testing,
no timezone matrix, no per-feature clone (DR-111 A).

## Regression (QA, verdict PASS — `phase-regression-report.md`)

The single DR-111 B phase-end pass (`B-09-14`): **one** fresh `git clone --no-hardlinks` outside the
repository (`$SCRATCHPAD/clone-p09`, at `99fb5af`, `git status --porcelain` **0 lines** before the
first command and after all runs), **one** full Phase 01–09 regression, and the DR-118 closure rerun.
All regression logs live in the session scratchpad, outside the repository.

- **The committed state and the measured state are the same.** The DR-118 QA-only one-file re-pin
  (`tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx`, still 2 `it` tests) and the
  regression report are **committed at `e67f8ce`**, so the branch HEAD is the state the regression
  measured green.
- **The one red and its closure (`D-09-R-01`, DR-118).** The fresh-clone pass was **FAIL** on one
  deterministic stale Phase 06 `/plan` acceptance pin (expected 3 `<p>`; the delivered F04 `PlanPage`
  renders 2; phase-06 runner 26/27 files, 141/142). Ruled a **PM enumeration gap** (the file was not
  in F04's 15 re-pinned files; DR-111 C read as the class of pin), **no production defect, no
  rework**. QA's exact/stricter re-pin (2-`<p>` idle shape + `Import an activity` `<h2>` + placeholder
  strings absent + positively pinned real `PlanView` content, empty state and error state; no regex
  broadened, no `skip`/`todo`/`only`, no tolerance or timeout change) closed it: isolated phase-06
  runner **27 files / 142 tests**, exit 0. **Production defects: 0 confirmed.**
- Root (fresh clone): `pnpm install --frozen-lockfile` 0 · `pnpm lint` 0 · `pnpm format:check` 0 ·
  **`pnpm typecheck` 8 `Done`** · `pnpm test` **168 files / 2964 tests** under `NODE_ENV` unset,
  `development`, `test` and `production` (the first production run hit the known `SettingsPage` flake
  only — isolated **3 × 26/26**, rerun **168 / 2964**; `B-09-13`, no test tuned) · `pnpm build` 0
  (385 modules; precache **8 entries / 1283.41 KiB**) · `pnpm test:e2e` 0 (Phase 1 placeholder) ·
  `wrangler deploy --dry-run` 0 (no deploy, no secret command).
- Durable guard layer: **1403 / 1403 `node --test` assertions, zero `not ok`** — `tests/f01…f07`
  **533** (79 / 38 / 83 / 129 / 92 / 56 / 56) + `tests/phase-02…08` **805** (271 / 207 / 148 / 57 /
  62 / 60) + `tests/phase-09` **65** (7 files).
- Isolated runners: phase-02 **47 / 2372** (the `f10-merge-property` property test did not time out
  in this run) · phase-03 **44 / 742** · phase-04 **48 / 1100** · phase-05 **29 / 553** · phase-06
  **27 / 142** (after the DR-118 re-pin) · phase-07 **31 / 184** · phase-08 **35 / 164** · phase-09
  **29 / 190**.
- **All Phase 9 acceptance criteria PASS** (`phase-regression-report.md` §3): `AC-F01-1…12`,
  `AC-F02-1…13`, `AC-F03-1…11`, `AC-F04-1…12`; the Phase 06 `/plan` page contract (REQ-F03-8 /
  AC-F03-11) re-verified with the re-pin; 375 px / 44 px / a11y / keyboard / dark-light / offline;
  no AI / Coach tab / AI call / gateway URL; no external dependency beyond the three workspace links.
- **2-year render ≤ 1000 ms — PASS (test environment only):** full phase-09 run median **165.0 ms**
  (runs 541.9 / 165 / 134), **1316 DOM nodes**; isolated **85.3 ms**, 1316 nodes; budget 1000 ms.
  jsdom only — a real-device claim is **not** made (`B-09-02`, Phase 11 hardening).
- Out of scope by decision, not omission: AI (`packages/agent`, gateway), Playwright / real-browser
  e2e (`B-09-05`), Strava (Phase 15), mutation testing, timezone matrix, per-feature clones.

## Phase 9 acceptance criteria (all PASS — `phase-regression-report.md` §3)

| Area | Result |
|---|---|
| Onboarding wizard 1-6, resume, feasibility, template pick/upload, plan preview, ≤ 60 interactions, demo profile | **PASS** (F02 Vitest 49/49, F02 node pins 11/11) |
| Home (today session + target paces, last activity, advice cards, adjustments Accept/Reject + diff) and Advice tab (rule advice with `why`, Accept / Reject / Undo, byte-equal restore) | **PASS** (F03 Vitest 47/47, F03 node pins 17/17) |
| Plan (weeks + status words + session detail), Activity detail (summary, laps, pace/HR charts, review + note), Strength log (templates A/B/C, reuse of the Phase 7 UI), Trends (5 charts) + 7E displays (felt/RPE, pain map + per-area timeline, 6-week challenges, per-exercise progress, readiness history, Plan/Activity markers, Sunday weekly review) | **PASS** (F04 Vitest 44/44, F04 node pins 18/18) |
| 375 px / 44 px targets / keyboard / no colour-only meaning / dark-light / offline (no network beyond `/api/health`) | **PASS** (F01–F04 UX, a11y and offline acceptance suites + source pins) |
| No AI / Coach tab / AI call / gateway URL; `ai_coach` false | **PASS** (`FLAGS.ai_coach = false`; no Coach route or nav; single fetch site `/api/health`) |
| No new external dependency | **PASS** (`apps/web` adds exactly the three `workspace:*` links; `tests/f01` 79/79) |
| 2-year dataset renders within 1 s | **PASS (test environment)** — 165.0 ms median, 1316 DOM nodes, jsdom; real device stays `B-09-02` |
| Fresh clone at HEAD | **PASS** — clean clone, status 0 lines before and after |

## Backlog at this gate

**Closed (7):** **`B-09-14`** (the DR-111 B phase-end pass — QA regression PASS, `D-09-R-01` closed
by DR-118, PM phase report + gate + `OA-12`), **`B-09-06` / `B-09-08` / `B-09-10` / `B-09-12`**
(F01–F04 commits landed at `b45c93f` / `dc6cd4e` / `c4aa16e` / `99fb5af` and in the clone ancestry;
status drift corrected at DR-118), **`B-09-07`** (documentation defects at the F01 gate, closed
DR-114), **`B-07-07`** (`HomePage` render-body services, closed at the F01 gate).

**Open, non-blocking (8, each owned by the owner or a later card):** **`B-09-01`** (TanStack Query
absent — `useResource` shipped; owner decision at `OA-12`), **`B-09-02`** (2-year perf measured in
jsdom only — Phase 11 hardening), **`B-09-03`** (onboarding reload / real layout engine — bound to
`B-09-05`), **`B-09-04`** (dark/light has no manual toggle — owner decision at `OA-12`), **`B-09-05`**
(the real-browser Playwright milestone — owner decision; now the single owner of `B-06-11` and
`B-07-02`), **`B-09-09`** (`@coach/planner` has no `exports` map — relative bridge +
`@ts-expect-error`, no test fails; owner a later `packages/planner` manifest card), **`B-09-11`**
(metric-only distances; owner a later units card), **`B-09-13`** (pre-existing `SettingsPage` timing
flake; owner a later QA test-stability card). Carried Phase 01–08 items stay open (`B-02-05` AI half,
`B-08-06`, `B-08-09`, `B-08-14`, …); **no earlier item reopens**.

## Owner Review Checklist

1. Read `phase-gate.md` (the gate: 4/4 ACCEPT, regression PASS, 0 product defects, owner gate
   **REQUIRED**, time record) and `phase-regression-report.md` (QA's independent full regression).
2. Answer **`OA-12`** in `docs/reports/owner-actions.md` §"Phase 09 owner review" — accept or
   override **DR-107 … DR-118**, paying particular attention to: **no Playwright** (`B-09-05`), the
   **`@coach/planner` `exports` gap** (`B-09-09`), the **Trends presentation** (SVG series + text
   summary, not a per-value table), the **perf claim being test-environment only** (`B-09-02`), and
   the **time-log result**.
3. Acknowledge the eight open non-blocking items (`B-09-01/02/03/04/05/09/11/13`).
4. Optional local look (all local; never `deploy:api` / `deploy:web`): `pnpm install && pnpm dev`,
   walk the onboarding wizard at 375 px, then Home / Plan / Advice / Trends; `pnpm test` expects
   **168 files / 2964 tests**; `pnpm vitest run --config tests/phase-09/vitest.config.ts` expects
   **29 files / 190 tests**.
5. Record the decision in `docs/reports/owner-feedback.md`; **only the owner** writes
   `docs/reports/phase-09/OWNER_APPROVED.md` (`Authorized next phase: 10`).

## Time

- Target: **Step 7 cap 10 h** (`docs/workflow/TIMELINE.md` row 9).
- **Measured wall span: `2026-12-23T18:36:57+07:00` → closeout `2026-12-24T14:05:27+07:00` (+07:00)**
  = **19 h 28 min 30 s**, and it **contains an unattended overnight gap** of **15 h 51 min 59 s**
  (`2026-12-23T18:47:10` → `2026-12-24T10:39:09`). The **logged** rows cover `18:36:57` →
  `13:23:32` = **18 h 46 min 35 s**; the phase-end tail (QA regression + DR-118 closure rerun + gate
  commit `e67f8ce` + this PM closeout) had no row until closeout.
- **The wall span is not certifiable active time, and the 10 h cap cannot be certified either way.**
  `time-log.md` carries durations for only **2 of 7 rows** — the PM plan row **10 min 13 s** (ISO
  stamps) and the F02 gate row **30 min (approx, stamp-made)** — while the F01/F02/F03/F04
  dev+QA+gate rows are **wall spans only** and three rows still carry `~` estimate starts (an
  `execution-rules.md` deviation, same class as `B-07-16`, recorded not hidden). **No smaller active
  figure is claimed** (standing rule: report what is measured, never infer). No check, test or
  command was skipped because of time, and no overrun is hidden.

**No `docs/reports/phase-09/OWNER_APPROVED.md` exists** (PM never creates it), nothing is merged into
`integration` or `main`, no tag exists (`m1-ready` is only eligible after the Phase 11 owner
approval), no deploy or secret command was run, and PM made no code, test, config or git write in
this phase.
