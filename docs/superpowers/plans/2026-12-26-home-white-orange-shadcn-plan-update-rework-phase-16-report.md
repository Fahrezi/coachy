# Rework v3 — Phase 16 Report (Day-First Home + Glossary Tooltips)

Date: 2026-12-26
Status: Phase COMPLETE — awaiting owner approval for Phase 17
Branch: `phase-11-m1-hardening`

## Delivered

### Task 16.1 — Glossary, InfoTip and Help sheet

- Added an additive `glossary` translation group with 17 beginner terms: VDOT, RPE, felt strength, easy/marathon/threshold/interval/repetition pace, long run, quality run, recovery week, taper, weekly volume, readiness, goal feasibility, heart rate, cadence. Each has a label, short tooltip explanation, detail and plain-language example.
- `apps/web/src/ui/glossary.ts`: typed `GLOSSARY_TERM_IDS` / `GlossaryTermId`, `GLOSSARY_TERMS`, `glossaryTerm(id)`, `isGlossaryTermId(value)`.
- `apps/web/src/components/ui/InfoTip.tsx`: 44 px help button; keyboard focus opens immediately, mouse hover opens after 800 ms, click/tap toggles for touch, Escape/outside click closes; content is plain text; uses `nav`/`common.infoTipLabel` copy.
- `apps/web/src/components/HelpSheet.tsx` + header Running-terms button in `AppShell` + Help entry in the More sheet: full glossary sheet listing every term with detail and example, so meanings are never tooltip-only.
- Tests: `glossary.test.ts`, `InfoTip.test.tsx` (focus, click toggle, 800 ms hover with fake timers, Escape), `HelpSheet.test.tsx`, AppShell header/More-sheet help tests.

### Task 16.2 — Day-first Home schedule

- `apps/web/src/dashboard/WeekStrip.tsx`: Monday-to-Sunday strip for the week containing today; today is selected on open (`aria-current="date"`), selected day is `aria-pressed`, session-day markers are paired with accessible labels (`Sun 06, planned sessions: 1` / `Tue 01, rest day`), 7 columns at 375 px with 44 px targets.
- `apps/web/src/dashboard/DaySchedule.tsx`: shows the selected day's sessions (today by default), status chip, beginner "what this means" line, kind, distance, target paces with glossary InfoTips, strength template + strength link, Complete/Update action, rest-day state with next-session preview, and honest no-plan state with onboarding link.
- `apps/web/src/dashboard/HomeDashboard.tsx`: day-first order — week strip → day schedule → Update plan CTA (`/plan/update`) → actual summary → upcoming → last activity → advice → adjustments; selecting a day updates the schedule; completion/update sheet still reloads the snapshot.
- `apps/web/src/dashboard/LastActivitySection.tsx`: heart-rate and RPE lines now carry glossary InfoTips.
- `apps/web/src/routes/HomePage.tsx`: health probe line moved below the dashboard so the daily schedule comes first (still present for the existing health contract).
- Additive `dashboard` copy keys for week strip, selected/rest day, plan update CTA, strength template, and session meanings; updated source-scan, theme-adoption and translation pins.

## Verification

- Full web suite: **117 files / 1111 tests pass**.
- Final focused Phase 16 run: **11 files / 146 tests pass**.
- `eslint apps/web/src`, `pnpm --filter @coach/web typecheck`, `pnpm --filter @coach/web build`: clean.
- Hallmark `sloplint --scope app` on AppShell/MoreSheet/HelpSheet/InfoTip/WeekStrip/DaySchedule/HomeDashboard/HomePage: **clean — 0 FAIL, 0 REFLEX, 0 WARN across 8 files**.

## Deviations / carryover

- **Health probe placement:** moved to the bottom of Home rather than removed to Settings/dev footer, so the existing health-probe contract/tests stay green until the Phase 18 migration. The daily schedule is now first.
- **TodaySessionCard / TodaySection:** kept as compatibility exports (existing tests and legacy pins still reference them); HomeDashboard now uses `WeekStrip` + `DaySchedule`. Phase 18 can remove/replace the legacy wrapper.
- **VDOT tooltip:** VDOT is covered in the Help sheet/glossary (Home snapshot has no VDOT field); visible Home terms (paces, RPE, heart rate) have inline InfoTips. VDOT/readiness/volume tooltips on Fitness/Trends can ride the Phase 18 screen migration.
- **Legacy pins:** earlier-phase route/nav pins and DR-140 dependency pins remain queued for the single authorized Phase 18 guard re-pin pass.

## Next gate

Awaiting owner approval to start **Phase 17 — phased Plan Update flow** (goal → condition → calculated requirements → review/apply). No Phase 17 work started.
