# Checkpoint — 2026-12-30

## Repo state

- Branch: `phase-11-m1-hardening` (local ahead of `origin` after Dusk commit; not pushed).
- Base before this pass: `a018961` (`fix: resolve UI/UX review findings across accessibility,
  layout, and polish`).
- Local-only files left untouched: `.commandcode/taste/taste.md`, `.openidea/`.
- `.hallmark/log.json` holds the Dusk redesign entry (tool artifact; not committed).

## Done in this pass

- Hallmark Dusk theme (by request) tokens in `ui/tokens.css` + `ui/theme.ts` (light bone wells /
  dark slate + periwinkle + apricot + rose danger), pills radius, display type treatment,
  smoked-glass tokens, stamps updated in `index.css` / `tokens.css`, PWA colors updated.
- Home redesigned: WeekStrip, DaySchedule, WeekPlanSummary, ExpectedTimesCard,
  SessionActualSummary, UpcomingSessions (stack card + See more bottom sheet), LastActivity,
  AdviceCards, AdjustmentsSection, HomeReviewCards, WeeklyReviewCard; icons on titles; badges and
  gaps split context; review cards moved below dashboard.
- Tests re-pinned only for Dusk token values and new Home structure; all behavior/AA/44px/role
  guards preserved.
- Report: `docs/superpowers/plans/2026-12-30-dusk-home-redesign-report.md`; decision DR-146.

## Verification

- Root Vitest: 223 files / 3344 tests passed.
- `pnpm typecheck`: 8 Done; `pnpm lint`: 0; web build passed.
- Legacy: phase-09 190/190, phase-10 91/91, phase-11 161/161; phase-09 node pins 19/19.
- Sloplint (`--scope app --render --url http://localhost:5173/`): 0 FAIL / 0 REFLEX / 0 WARN on
  26 files (render tier unavailable: no puppeteer-core).

## Next steps on resume

1. Owner review of the Dusk Home redesign (dev server running on `:5173`).
2. After approval: apply Dusk composition to the remaining screens (Plan, Trends, Settings,
   Reviews, Fitness, Onboarding, Import) and push on request.
