# Rework v3 — Phase 15 Report (5-Slot Icon Bottom Nav + Center Update CTA)

Date: 2026-12-26
Status: Phase COMPLETE — awaiting owner approval for Phase 16
Branch: `phase-11-m1-hardening`

## Delivered

### Five-slot bottom dock (`BottomNav.tsx`)

- Fixed bottom dock with a centered `max-w-md` row and safe-area padding (bottom/left/right); one `<nav aria-label="Primary">`.
- Exactly **5 slots** in order: **Home** (`House`, `/`), **Plan** (`CalendarDays`, `/plan`), **Update** (`CalendarPlus`, center orange `<button>` with `aria-label="Update plan"`, navigates to `/plan/update`), **Progress** (`ChartLine`, `/trends`), **More** (`Menu`, opens the More sheet).
- Each slot pairs an `aria-hidden` lucide icon with a visible sentence-case label from `UI_TRANSLATION_EN.nav`; all slots meet 44 px (`min-h-11 min-w-11`) with instant `focus-visible` outlines, `active` and disabled states.
- Active tab uses the accent surface + orange-strong text and `aria-current="page"`; the center CTA gets a ring + `data-current="true"` when on `/plan/update`.
- `AppShell` switched to white/orange tokens (`bg-[var(--background)]`, `text-[var(--foreground)]`, `bg-[var(--card)]`, `border-[var(--border)]`), centered `max-w-3xl` main, safe-area padding, and bottom padding clearing the fixed dock. Tokens carry dark mode (legacy `dark:` compatibility classes remain on the root).

### More sheet (`MoreSheet.tsx`)

- shadcn `Sheet` opened by the More slot; lists the secondary destinations as `SheetClose` links: Strength, Advice, Fitness, Settings, Reviews. All existing routes stay reachable; no route removed.
- Accessible dialog title/description, close button and Escape/backdrop handling from Radix.

### `/plan/update` placeholder route

- Added `/plan/update` to `App.tsx` with `PlanUpdatePage.tsx`: an honest placeholder ("The guided plan update is coming soon. Your current plan is unchanged.") plus a link back to `/plan`, so the center CTA is not a dead control before Phase 17 builds the wizard.
- Added `planUpdate` translation group and additive `nav` keys (`progress`, `updatePlan`, `updatePlanLabel`, `more`, `moreLabel`, `moreTitle`, `moreDescription`, `reviews`); existing keys untouched.

### Tests / guards updated

- Rewrote `AppShell.test.tsx` (29 tests) and `AppShell.mobile.test.tsx` (6 tests) for the 5-slot contract, aria-current/current-CTA behavior, More sheet open/close + destinations, 44 px/focus targets, safe areas, token styling, no external links.
- Updated `App.test.tsx` for the new `/plan/update` route and 5-slot dock (3 tab links + 2 buttons), keeping one h1/one main/no-console checks.
- Updated `source-scan.test.ts` nav pins (BottomNav/MoreSheet/PlanUpdatePage scanned, 5 `<li>` slots, translation-owned copy, `/plan/update` navigation).
- Updated `theme-adoption.test.tsx` to accept semantic white/orange tokens and include AppShell, BottomNav, MoreSheet and PlanUpdatePage in the primary surfaces.
- Updated `translation.test.ts` group list (`planUpdate`) and nav-label contract.

## Verification

- Focused Phase 15 tests: `AppShell.test.tsx`, `AppShell.mobile.test.tsx`, `App.test.tsx`, `source-scan.test.ts`, `theme-adoption.test.tsx` → **5 files / 109 tests pass**; `translation.test.ts` 6/6.
- Full web suite: **112 files / 1087 tests pass**.
- `eslint apps/web/src`, `pnpm --filter @coach/web typecheck`, `pnpm --filter @coach/web build`: clean.
- Hallmark `sloplint --scope app` on AppShell/BottomNav/MoreSheet/PlanUpdatePage: **clean — 0 FAIL, 0 REFLEX, 0 WARN**.

## Deviations / carryover

- **More is a sheet button**, so the dock is 3 tab links + 1 center CTA button + 1 More button (5 slots). The plan's earlier "4 links + 1 button" wording assumed More was a link; the sheet behavior from the plan is preserved.
- Header Help/Glossary trigger and the More-sheet Help/Glossary entry are deferred to **Phase 16**, where the glossary/help sheet exists (avoids a dead control in Phase 15).
- `/plan/update` is a placeholder until **Phase 17** builds the phased wizard.
- Legacy route/nav source pins from earlier phases (f03/f04/f05/f06, phase-05/06/07/09/10) still assert the old 11 routes and seven primary links, and the DR-140 dependency allowlist pins remain; these are queued for the single authorized **Phase 18 guard re-pin pass** per the plan.

## Next gate

Awaiting owner approval to start **Phase 16 — day-first Home schedule + glossary/tooltips**. No Phase 16 work started.
