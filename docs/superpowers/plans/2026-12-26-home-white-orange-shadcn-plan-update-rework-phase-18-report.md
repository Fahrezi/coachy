# Rework v3 — Phase 18 Report (Screen Migration, Guard Re-Pin + Hallmark Sweep)

Date: 2026-12-26
Status: Phase COMPLETE — awaiting owner approval (final rework-v3 gate)
Branch: `phase-11-m1-hardening`

## Delivered

### Task 18.1 — Screen token migration, guard re-pin, Settings flake

- **Screen migration:** 62 production `.ts`/`.tsx` modules (dashboard, fitness, onboarding, reviews, import, calendar, demo data, routes, ui states/ChartFrame, Settings, Fitness, Plan, Trends, Reviews, etc.) migrated from direct `glass-*` utility classes and `--glass-*` CSS variables to the semantic shadcn-token utilities/variables (`--background`, `--foreground`, `--muted-foreground`, `--card`, `--border`, `--input`, `--primary`, `--ring`, `--warning`, etc.). Glass wrappers remain compatibility bridges: `GlassButton`/`GlassCard`/`GlassChip`/`GlassField` over shadcn primitives, `GlassStates` now uses shadcn `Card`; `GlassSheet`/`GlassSegmented` keep token-backed legacy markup for now.
- **Warning tokens:** added `--warning`, `--warning-border`, `--warning-surface` (light + dark) to `ui/tokens.css` and replaced the Tailwind `amber-*` alert palette classes across screens with these tokens.
- **Copy cleanup for sloplint:** removed em-dash separators in activity note hint, demo-profile stub confirmation and review note field (with matching test copy updates).
- **Legacy guard re-pin (DR-141):** Phase 09 source-pin suites updated additively to the rework contract: 12 routes including `/plan/update`, 5-slot bottom dock via `BottomNav`/`MoreSheet`, DR-140 dependency sets from `package.json`/lockfile, and byte-identical built-in template fallback. No accessibility, privacy, no-network, no-fake-data or honesty assertion weakened.
- **Settings export flake:** `SettingsPage.test.tsx` now stubs `HTMLAnchorElement.prototype.click` during export so jsdom no longer emits an async "Not implemented: navigation to another Document" warning that raced under parallel load; all 31 Settings tests pass with no stderr noise.
- **Template line endings:** the built-in template working-tree copies (`templates/marathon-2day-v1.{json,csv}` and `apps/web/src/onboarding/marathon-2day-v1.json`) were normalized to LF; the three planner LF-only pins now pass on this Windows checkout.

### Task 18.2 — Final verification + Hallmark sweep

- Full workspace tests (`vitest run`, all projects): **215 files / 3280 tests pass**.
- Phase 09 legacy node suite: **65 tests / 65 pass**.
- `eslint apps/web/src packages`, `pnpm --filter @coach/web typecheck`, `pnpm --filter @coach/web build`: clean (after `prettier --write` on changed files).
- **Hallmark sloplint `--scope app` sweep across all production web files (96 files, 7 chunks): clean — 0 FAIL, 0 REFLEX, 0 WARN.**
- No new routes or dependencies added in Phase 18; all existing routes remain reachable.

## Deviations / notes

- **Migration depth:** existing screens were migrated at the token-utility level plus the shared shadcn bridge wrappers; not every raw `<button>`/`<section>` tag was rewritten into a shadcn component. New screens (Home schedule, nav, Plan Update) use shadcn primitives directly.
- **Legacy pins:** only the Phase 09 source-pin suite was re-pinned (per DR-141, matching the plan's Phase 09 F03/F04 wording) plus the workspace package barrel pins in Phase 17. Superseded historical acceptance files from earlier phases remain archived; the root workspace suite is fully green.
- **No Playwright/browser harness** by project decision (DR-109); owner manual browser check at `http://localhost:5173` remains the visual verification step.
- Phase 17 carryovers remain open backlog: no browser-back unsaved-changes prompt in Plan Update; other-training uses existing strength days; deferred old Phase 14–17 cards remain in the previous rework plan.

## Final rework-v3 gate

Awaiting owner sign-off on Phase 18 / final rework v3 review. No new phase started.
