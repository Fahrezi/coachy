# Dusk Theme Redesign — Home Report

Date: 2026-12-30
Branch: `phase-11-m1-hardening` (local only)
Hallmark verb: redesign · depth: full · scope: app screen · target: `/` (Home)
Theme: **Dusk (by request)** · genre: modern-minimal

## Outcome

The app token layer now uses the Hallmark Dusk theme (slate paper, warm ink, periwinkle primary,
apricot second signal, bone wells, smoked glass, pill controls) and the Home screen is recomposed
for it. Content, wiring, routes, test hooks and all guard assertions are preserved. Other screens
inherit the Dusk palette through the shared semantic tokens; their layouts are unchanged in this
pass.

## Completed

### Dusk token system

- `apps/web/src/ui/tokens.css`: Dusk light (bone wells + day ink + deep periwinkle primary) and
  dark (`[data-theme='dark']` + OS fallback: slate paper + warm ink + periwinkle + apricot) token
  layers, radii (`1.125rem` card / `0.625rem` inner / pill), display tracking `-0.022em`,
  17px/1.55 body, smoked-glass tokens (`--glass`, `--glass-blur`, `--glass-hi`), headings weight
  500 + `text-wrap: balance`.
- `apps/web/src/ui/theme.ts`: `GLASS_TOKENS` mirrored to the Dusk palette with the same keys;
  `theme.test.ts`, `tokens.test.ts`, `theme-css.test.ts` re-pinned to Dusk values with AA
  contrast, 3:1 field borders, frozen tokens, tokens-only and no-URL assertions preserved.
- `index.html` / `pwaConfig.ts`: PWA theme color `#3e4999`, background `#f3efea`.
- Hallmark stamps updated in `index.css` and `tokens.css` (`theme: Dusk (by request) · redesign:
  full`), with waivers recorded: system fonts (no external origins), Dusk rose for functional
  dangerous/error token, no hero photograph (app scope).
- `Button` primitive now renders pill controls (`rounded-full`) with the lit inset edge on the
  primary action.

### Home composition

- Order: WeekStrip (strip of nights) → DaySchedule (smoked-glass today ledger) → WeekPlanSummary
  (ruled tally) → Update-plan row → UpcomingSessions (stacked card) → ExpectedTimesCard (goal
  block) → SessionActualSummary (ruled list) → LastActivitySection → AdviceCardsSection →
  AdjustmentsSection → HomeReviewCards → WeeklyReviewCard.
- Every section title carries a lucide icon (`aria-hidden`); context is split with Badges,
  hairline dividers and gaps instead of plain text runs: kind/distance/strength template/target
  rows in DaySchedule, status/date/rule badges, delta badges, session distance badges, fact rows
  with icons in LastActivity, severity/date badges in Advice.
- **UpcomingSessions**: the next session shows as a stacked card (decorative under-cards) with
  its Edit action; a **See more** pill opens a bottom `Sheet` (backdrop like modal, slides from
  bottom) listing every upcoming session with Edit per row and closing on edit.
- HomePage keeps the single `Home` `h1` (House icon) and moves the pending review card and
  weekly review card below the dashboard; Home sheets (`CompleteSessionSheet`, `PlanEditorSheet`)
  keep their titles with small icons and inherit the Dusk surfaces.
- Dusk voice / existing copy stays (no new claims or figures).

### Verification

- Root Vitest: **223 files / 3344 tests passed**.
- `pnpm typecheck`: 8 `Done`; `pnpm lint`: 0; `pnpm --filter @coach/web build`: passed.
- Legacy guards: phase-09 Vitest **190/190**, phase-10 **91/91**, phase-11 **161/161**;
  phase-09 Node source pins **19/19**.
- Hallmark sloplint (`--genre modern-minimal --scope app --render --url
  http://localhost:5173/`) on 26 changed production files: **0 FAIL, 0 REFLEX, 0 WARN** (render
  tier unavailable: no puppeteer-core).
- `.hallmark/log.json` entry recorded (`mode: redesign`, `depth: full`, `scope: app`,
  `theme: dusk`).

## Remaining

- Other screens inherit the Dusk palette only; their compositions can be redesigned in follow-up
  passes (Plan, Trends, Settings, etc.).
- Manual browser check at 375 px / desktop with the dev server for visual confirmation.
