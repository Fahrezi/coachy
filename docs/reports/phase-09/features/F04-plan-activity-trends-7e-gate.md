# F04 Gate

- Result: **ACCEPT**
- Rework loop: **0** (none used)
- Evidence checked: card `features/F04-plan-activity-trends-7e.md` (REQ-F04-1…12, AC-F04-1…12),
  `F04-plan-activity-trends-7e-dev-report.md`, `F04-plan-activity-trends-7e-test-report.md`
  (QA **PASS**, **0 production defects**, 0 open defects), `plan.md`, `state.md`, `status.md`,
  `backlog.md`, **DR-107 … DR-116**.
- Open defects: **0**; no rework consumed.
- Next: **Phase 09 phase-end pass (DR-111 B)** — one cross-phase guard re-pin pass, one fresh clone
  outside the repository, one full Phase 01–09 regression → PM phase report + gate, stop for owner
  review (`OA-12`). **All four features F01–F04 ACCEPT.**
- Commit of F04 **AUTHORIZED** → `B-09-12`. PM rulings recorded as **DR-117**.

## Evidence summary (from the QA report, not re-run by PM)

- **AC-F04-1 … AC-F04-12 all PASS**: Plan weeks with phase, planned km, recovery marker and
  `matchActivities` status word per session (+ no-plan empty state with `/onboarding`); `ImportPanel`
  still mounts on `/plan`; inline session detail with targets, strength template, linked activity and
  review links; Activity detail summary/laps/pace+HR charts, `rpe`/`painFlag`/`note` as text, note
  editor bounded through the adapter, not-found, malformed row → error + Retry; Strength log templates
  A/B/C + planned/recent sessions linking to the existing `StrengthSessionScreen` (no second form);
  Trends volume vs plan, long-run, easy pace (derived range), VDOT history, readiness card; 7E Trends
  (felt/RPE chart, pain map grouped by area+side with per-area timeline, 6-week challenge frequency,
  per-exercise progress, readiness history); 7E markers on Plan and Activity (no review → no markers);
  Sunday weekly review card (Sunday + no live review for the ISO week; valid save; Dismiss writes
  nothing); charts title + text summary + no animation + non-colour-only, empty/single-point/2-year;
  loading/error/empty states, malformed rows skipped honestly, no console/network beyond
  `/api/health`; 375 px / 44 px / keyboard / one `h1` / one `<main>` / all text translated / free text
  as text.
- Every first-run red was **QA-owned** (null `aria-label` helper dereference, adjacent-element text
  regexes, oracle checks reading visible text instead of the plotted SVG series, Dismiss selector
  matching a `Skip` scale button, pre-F04 pins) — fixed with **no assertion weakened**; **no
  production code changed**.
- Suites: F04 Vitest **44/44** (9 files, cap 50) ×2; F04 `node --test` pins **18/18** (2 files, cap
  15) ×2; full Phase 09 QA **190/190** (29 files); Phase 09 node pins **65/65**; root `tests/f0N`
  guards **533/533**; Phase 02–08 node guards **805/805**.
- Root: `install --frozen-lockfile` 0 · `lint` 0 · `typecheck` **8** `Done` · `pnpm test`
  **168 files / 2964 tests** under `NODE_ENV` unset **and** `production` (web project 80 files / 906)
  · `format:check` 0 · `build` 0 (385 modules; precache 8 entries / **1283.41 KiB**, was 1225.18 —
  record only).
- Scope held: `apps/web/src/dashboard/**`, additive `apps/web/src/reviews/{weeklyReview.ts,WeeklyReviewCard.tsx}`,
  `routes/{PlanPage,ActivityPage,StrengthPage,TrendsPage}.tsx`, `routes/HomePage.tsx` (weekly review
  card only), additive `translation.ts`, colocated dev tests, the QA F04 files, 15 QA-owned pin
  re-pins, the F04 reports. No `packages/**`, `apps/web/package.json` / lockfile, `db/**`,
  `templates/**`, no new dependency, collection, migration, AI or Playwright.
- **Performance (REQ-F04-10, DR-113):** QA measured in jsdom, 2-year fixture (104 weeks / 200
  activities / 200 run reviews / 100 strength reviews), three runs: **median 225.5 ms** (680.2 /
  225.5 / 119.2; second run median 197.0), **1316 DOM nodes**, budget ≤ 1000 ms → PASS. Dev's own
  fixture/timing: median 114.7 ms, 1752 nodes.

## Rulings (DR-117)

| Note | Ruling |
|---|---|
| **Perf claim** (225.5 ms / 1316 nodes in QA jsdom; dev 114.7 ms / 1752 nodes) | **ACCEPT AS MEASURED — test-environment only.** The claim is "Trends renders a 2-year fixture in ≤ 1000 ms in the jsdom test environment"; jsdom is not a phone. No real-device claim; real-device measurement stays **`B-09-02`** (Phase 11 hardening), unchanged. Fixture, budget and assertion untouched. |
| **Trends presentation choice** — per-week planned/actual km and VDOT history are plotted SVG series (`data-value`/`data-date`) with a visible title, legend, aria-label and text summary (totals, latest week, latest VDOT, counts), not a per-value text table | **ACCEPT AS-IS — recorded as an owner-overridable presentation choice for `OA-12`.** QA's oracle reads the plotted series plus the visible summary; every value is present in the accessible summary. If the owner wants a per-value text table it is a presentation-only change (owner decision at the Phase 09 review). |
| **Pre-existing `SettingsPage` flake** — `SettingsPage.test.tsx > creates a settings record when none exists` failed once in the first parallel `NODE_ENV=production` run (`expected 'metric' to be 'imperial'`) | **ACCEPT AS PRE-EXISTING, non-blocking → `B-09-13`.** The F01 write/status timing flake already noted in F03; standalone under `NODE_ENV=production` 3/3 pass; rerun of `NODE_ENV=production pnpm test` 2964/2964; `NODE_ENV` unset 2964/2964. Not introduced or changed by F04; no test edited, skipped or retried-until-green. Owner: a later QA test-stability card (deterministic await, no assertion weakened). |
| **15 QA-owned pin re-pins** (exact/stricter; nothing removed, lowered or widened) | **ACCEPT, PM enumeration gap recorded.** 7 of 15 sit outside DR-111 C's named list (`tests/phase-05/{f01-dexie-local-adapter/f01-source-scan,f03-file-export-import/f03-source-scan}.test.mjs`, `tests/phase-06/{f01-activity-write-path/f01-source-scan,f04-manual-entry-matching/f04-status-and-write-pins}.test.mjs`, `tests/phase-09/f01-app-foundation/{f01-routes-nav.acceptance.test.tsx,f01-ui-primitives.acceptance.test.tsx}`, `tests/phase-09/f03-dashboard-home-advice/f03-source-pins.test.mjs`); all the same class (source/importer/crypto inventories, route/nav stub removal + real-screen checks, translation groups), QA-owned, no `tests/f07/**`, `tests/f02/**`, `packages/**` guard or privacy/no-network/no-AI assertion touched. **DR-111 C stays read as the class of pin**; the DR-111 B phase-end pass audits them exact/stricter only. |
| Dev assumptions 1–8 (inline session detail, no `?session=`; `weekNo` = ISO week number 1–53 of the Sunday; per-entry `derivePainLevel`; run/strength challenge id spaces separate; easy range inclusive from the derived baseline VDOT; readiness history = Monday checkpoints over trailing 26 weeks; test-only `trendsFixture.ts` never imported by app code; status words via translation templates keeping the `MatchSummary` pin green) | **ACCEPT AS RECORDED.** `weeklyReviewDue(localDate, existing)` = Sunday + no live review for that ISO week; Dismiss is in-memory (writes nothing, hides the card for the session), as the card allows. |
| **`B-09-11` units** (metric-only distances) | **UNCHANGED / still open.** F04 makes no `UserSettings.units` claim; owner stays a later units card; non-blocking. |

**No REQ, AC, interface, cap or threshold moved.**

## Backlog

- **`B-09-12`** opened — F04 commit authorization (last feature commit of Phase 09; below).
- **`B-09-13`** opened — pre-existing `SettingsPage.test.tsx` write/status timing flake (above);
  non-blocking, owner a later QA test-stability card.
- **`B-09-14`** opened — **Phase 09 phase-end pass (DR-111 B)**: one cross-phase guard re-pin pass
  (audit every Phase 09 re-pin exact/stricter), one fresh `git clone` outside the repo, one full
  Phase 01–09 regression (root install/lint/format/typecheck/build, `pnpm test` under `NODE_ENV`
  unset and `production`, isolated phase runners, every `node --test` claim with zero `not ok`),
  then the PM phase report + gate and **stop for owner review (`OA-12`)**.
- F01 (`B-09-06`), F02 (`B-09-08`) and F03 (`B-09-10`) commits have landed (`b45c93f`, `dc6cd4e`,
  `c4aa16e`).
- Open and unchanged: `B-09-01` … `B-09-05` (`B-09-03` stays with `B-09-05`), `B-09-09`, `B-09-11`,
  `B-02-05` (AI-provider half), `B-08-06`, `B-08-09`, `B-08-14`. Nothing reopens.

## Commit authorization (`B-09-12`)

F04 is uncommitted at gate time. On this ACCEPT the orchestrator commits
`phase-09: plan, activity detail, strength log, trends and 7E review displays [F04]` with
**explicit paths only — never `git add -A`**, keeping `.commandcode/taste/taste.md`, `.openidea/`,
`docs/reports/phase-09/time-log.md` (PM-owned) and `apps/web/dist` (gitignored) out:
`apps/web/src/dashboard/**`, `apps/web/src/reviews/{weeklyReview.ts,weeklyReview.test.ts,WeeklyReviewCard.tsx,WeeklyReviewCard.test.tsx}`,
`apps/web/src/routes/{PlanPage,ActivityPage,StrengthPage,TrendsPage}.tsx`,
`apps/web/src/routes/{HomePage.tsx,PlanPage.test.tsx,pages.test.tsx}`,
`apps/web/src/ui/{translation.ts,translation.test.ts}`, `tests/phase-09/f04-plan-activity-trends-7e/**`,
the **15 re-pinned `tests/**` pin files** (`tests/f03/routes.test.mjs`,
`tests/phase-05/{f01-dexie-local-adapter/f01-source-scan,f02-review-tables-migrations-persist/f02-source-scan,f03-file-export-import/f03-source-scan}.test.mjs`,
`tests/phase-06/{f01-activity-write-path/f01-source-scan,f03-import-ui/f03-source-pins,f04-manual-entry-matching/f04-source-pins,f04-manual-entry-matching/f04-status-and-write-pins}.test.mjs`,
`tests/phase-07/{f01-review-data-seam/f01-route-nav-pins,f02-run-review/f02-source-pins,f03-strength-logging/f03-source-pins,f04-strength-review-followup/f04-source-pins}.test.mjs`,
`tests/phase-09/f01-app-foundation/{f01-routes-nav.acceptance.test.tsx,f01-ui-primitives.acceptance.test.tsx}`,
`tests/phase-09/f03-dashboard-home-advice/f03-source-pins.test.mjs`), the F04 reports
(`F04-plan-activity-trends-7e{-dev-report,-test-report,-gate}.md`), `docs/reports/phase-09/state.md`
and the PM doc updates (`docs/reports/{decisions.md,status.md,backlog.md,owner-actions.md}`,
`memory-bank/{activeContext,progress}.md`). No `packages/**`, `apps/web/package.json` or
`pnpm-lock.yaml` (unchanged by F04 and must stay out).

## Scope of this gate

Documentation only: PM made no code, test, config or git write. Nothing merged, no tag, no deploy or
secret command, no `OWNER_APPROVED.md`. Phase 09 stays **`in_progress`**, **4/4 features ACCEPT
(F01–F04)**, rework loop 0, not blocked, no escalation open (`OA-12` still open for the owner).
