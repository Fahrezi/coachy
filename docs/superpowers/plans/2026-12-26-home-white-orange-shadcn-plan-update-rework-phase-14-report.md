# Rework v3 — Phase 14 Report (White/Orange Design Foundation + shadcn/ui)

Date: 2026-12-26
Status: Phase COMPLETE — awaiting owner approval for Phase 15
Branch: `phase-11-m1-hardening`

## Delivered

### Task 14.1 — Dependency record + shadcn wiring

- Appended **DR-140** to `docs/reports/decisions.md`: allowlists `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react` and the Radix primitives for `apps/web`; records no tw-animate-css/framer-motion and no other package changes.
- Installed the packages with corepack pnpm; `apps/web/package.json` and `pnpm-lock.yaml` updated.
- Added `apps/web/components.json` (new-york, Tailwind v4 CSS-first, aliases), `@/*` path alias in `tsconfig.json` + `vite.config.ts`, and `src/lib/utils.ts` (`cn`).

### Task 14.2 — White/orange token system + Hallmark stamp

- `apps/web/src/ui/tokens.css`: semantic shadcn tokens (`--background`, `--foreground`, `--card`, `--primary`, `--primary-foreground`, `--muted`, `--border`, `--input`, `--ring`, etc.) in light and `prefers-color-scheme: dark`; white ground, orange primary, dark ink on orange (AA contrast), field borders 3:1; legacy `--glass-*` aliases mapped to semantic tokens; safe-area vars; base `overflow-x: clip`, instant `:focus-visible`, reduced-motion fallback.
- `apps/web/src/index.css`: Hallmark stamp + pre-emit critique first; imports Tailwind → tokens → glass; `@theme inline` token-to-utility mapping; themed selection/caret/scrollbar.
- `apps/web/src/ui/glass.css`: legacy utility classes retained as token-backed aliases, solid surfaces only (backdrop blur removed), disabled/focus/active states updated; spacing aligned to `--space-sm`.
- `apps/web/src/ui/theme.ts`: values updated to white/orange; PWA `PWA_BACKGROUND_COLOR` updated to `#ffffff`; theme/PWA tests updated; new `tokens.test.ts` (contrast, dark overrides, floor rules, no external URL); `theme-css.test.ts` + `glass-fallback.test.ts` updated for the new design.

### Task 14.3 — shadcn primitives + bridge

- New `apps/web/src/components/ui/`: `button`, `card`, `badge`, `input`, `label`, `textarea`, `tooltip`, `popover`, `dialog`, `sheet`, `separator` — token-only classes, 44 px hit targets, instant focus-visible outlines, Radix focus trap/Esc for dialog/sheet, TooltipProvider default 800 ms hover delay, reduced-motion inherited.
- Tests: `button`, `card`, `badge`, `input` (Input + Label + Textarea), `dialog` (Dialog + Sheet), `tooltip` (Tooltip + Popover) — 18 tests.
- Bridge: `GlassButton` → shadcn Button; `GlassCard` → Card (`asChild` section); `GlassChip` → Badge; `GlassField` → Label; updated their token assertions. Remaining wrappers (`GlassSheet`, `GlassSegmented`, `GlassStates`) stay on token-backed legacy CSS until their screen migration phases.

## Verification

- Hallmark `sloplint --scope app` on `index.css`, `tokens.css`, `glass.css`, `components/ui`: **clean — 0 FAIL, 0 REFLEX, 0 WARN across 20 files**.
- Focused Phase 14 tests: **22 files / 146 tests pass**.
- Full web suite: **112 files / 1091 tests pass** (run before the final CSS-only sloplint tweaks; focused suite + build re-run after).
- `eslint apps/web/src`, `pnpm --filter @coach/web typecheck`, `pnpm --filter @coach/web build`: clean.
- Legacy Phase 09 F03/F04 source pins: **20/22 pass**. The two failures are the exact dependency-allowlist pins that predate DR-140; their additive re-pin is owned by the Phase 18 authorized re-pin pass per the plan.

## Deviations / carryover

- shadcn primitives `select`, `tabs`, `progress`, `radio-group`, `switch`, `scroll-area` are not copied yet; their Radix dependencies are installed and they will be added when Phases 15–17 need them.
- `GlassSheet`, `GlassSegmented`, `GlassStates` remain legacy token-backed wrappers; new screens use the shadcn primitives directly and Phase 18 migrates/replaces the old wrapper suite.
- Existing screen copy/class strings are untouched until their respective phases (15–18); the current screens already pick up the white/orange tokens through the aliases.

## Next gate

Awaiting owner approval to start **Phase 15 — 5-slot icon bottom nav with center Update-plan CTA**. No Phase 15 work started. Dev server remains at http://localhost:5173.
