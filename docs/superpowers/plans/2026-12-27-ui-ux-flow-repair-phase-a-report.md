# UI/UX Audit and Flow Repair — Phase A Report

Date: 2026-12-27
Plan: `C:\Users\luthf\.commandcode\plans\2026-12-27-ui-ux-flow-repair-shadcn-dark-mode.md`
Branch: `phase-11-m1-hardening`
Base commit: `7aea0e4`

## Outcome

Foundation phase complete: persistent Light/Dark/System theme control with no-flash pre-paint
application, semantic status tokens for both modes, complete bottom-nav active state including
More destinations, icons in the More sheet, shadcn primitives for later screen migrations, and
DR-142 recording the theme-storage exception and migration scope.

## Completed

### A1 — Tokens / dark mode

- `apps/web/src/ui/tokens.css`: explicit `[data-theme='dark']` block + `:root:not([data-theme])`
  OS fallback; dark shadows off; semantic `--success*` / `--danger*` tokens; stamp gains
  `modes: light+dark`.
- `apps/web/src/ui/theme.ts` + `tokens.test.ts` / `theme-css.test.ts` / `theme.test.ts`:
  mirrored status values, explicit/OS dark assertions, numeric AA contrast checks in both modes.
- `apps/web/src/ui/themePreference.ts`: `system | light | dark` preference, single storage key
  `coach.theme.preference`, `data-theme` application, cross-instance subscription, storage-error
  fallback, system resolver; tests in `themePreference.test.ts` (7).
- `apps/web/index.html`: pre-paint script sets `dataset.theme` from the stored key; no network.
- `apps/web/src/components/ThemeToggle.tsx`: shadcn `Popover` + `RadioGroup` Light/Dark/System
  selector (`ThemeToggle` header button + `ThemeSelector` for Settings); tests (3).
- `AppShell` header gains ThemeToggle; `SettingsPage` gains Appearance section; additive
  `settings.appearanceHeading/theme*` translation keys.
- `source-scan.test.ts` tightened: only the demo stub and `themePreference.ts` may touch
  localStorage; the theme module may only read/write `coach.theme.preference` with no other APIs.
- `LoadDemoDataButton.test.tsx` remains green with its theme-control-free demo surface.

### A2 — Navigation

- `BottomNav.tsx`: More slot is active (`aria-current="page"` + accent surface) on
  `/strength`, `/advice`, `/fitness`, `/settings`, `/reviews`; center CTA also gets
  `aria-current` on `/plan/update`; tab links unchanged.
- `MoreSheet.tsx`: lucide icons on every destination and Help; current destination styled active;
  closes on navigation; Help still opens the glossary sheet.
- `AppLink.tsx`: SPA `Link` inside routers, plain anchor in router-less component tests; used for
  Home and Plan "Update plan" CTAs (`Button asChild`).
- `AppShell.test.tsx`: +7 tests (More active per destination, active sheet row + icons, header
  theme control).

### A3 — shadcn primitives (existing DR-140 packages only)

- Added `components/ui/{select,tabs,switch,scroll-area,skeleton,alert,table}.tsx` using the
  already-installed Radix packages / tokens only; `primitives.test.tsx` (4 tests).
- `DR-142` appended to `docs/reports/decisions.md`.

## Verification

- Focused suites: theme tokens/toggle, shell, Settings, source scan, translation, Home/Plan CTA,
  primitives, theme adoption — all pass.
- `npx vitest run`: **224 files / 3,336 tests passed**.
- `npx tsc -p apps/web/tsconfig.json --noEmit`: clean.
- `npx eslint` on all changed/added files: clean.
- `npx vite build` in `apps/web`: passed (PWA precache generated).
- Hallmark `sloplint` on `ThemeToggle`, `MoreSheet`, `BottomNav`, `AppShell`, `AppLink`
  (`--scope app`): **0 FAIL, 0 REFLEX, 0 WARN**.

## Carryover / next

- Phase B (goal-aware race outlook, one update hub, plan tracking + future-session editing) next.
- Legacy glass wrappers still present; full screen shadcn migration and `--glass-*` removal remain
  Phase C.
