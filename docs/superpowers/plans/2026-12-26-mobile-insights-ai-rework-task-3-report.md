# Task 3 report: Core glass components

**Status:** DONE
**Commit:** `feat: add glass ui primitives` (branch `phase-11-m1-hardening`)

## Files changed
- `apps/web/src/ui/glass/GlassCard.tsx` + `GlassCard.test.tsx`
- `apps/web/src/ui/glass/GlassButton.tsx` + `GlassButton.test.tsx`
- `apps/web/src/ui/glass/GlassField.tsx` + `GlassField.test.tsx`
- `apps/web/src/ui/glass/GlassSheet.tsx` + `GlassSheet.test.tsx`
- `apps/web/src/ui/glass/GlassSegmented.tsx` + `GlassSegmented.test.tsx`
- `apps/web/src/ui/glass/GlassChip.tsx` + `GlassChip.test.tsx`
- `apps/web/src/ui/glass/GlassStates.tsx` + `GlassStates.test.tsx`
- `apps/web/src/ui/glass/glass-fallback.test.ts`
- `apps/web/src/ui/glass/index.ts`

## TDD evidence
**RED:** `pnpm vitest run apps/web/src/ui/glass` before implementation: `Test Files 7 failed (7)`, `no tests` — every suite failed to resolve its component import (and the fallback CSS assertions were added as a node-environment suite).

**GREEN:** `Test Files 8 passed (8)`, `Tests 32 passed (32)`.

## Verification
- `pnpm exec eslint apps/web/src/ui/glass`: clean.
- `pnpm --filter @coach/web typecheck`: passes.
- `pnpm exec prettier --write apps/web/src/ui/glass`: formatted.

## Interfaces
- `GlassCard({ children, title?, ariaLabel?, className? })` — `section` with `glass-card`, optional h2 title.
- `GlassButton({ variant?: 'primary'|'secondary'|'ghost', ...buttonProps })` — native `<button>`, default `type="button"`, `min-h-11 min-w-11`, focus-visible outline.
- `GlassField({ id, label, hint?, error?, children })` — label `htmlFor` + `id`; clones a single control child to wire `aria-describedby`/`aria-invalid`; error `role="alert"`.
- `GlassSheet({ open, onClose, title, children?, closeLabel?, className? })` — `role="dialog" aria-modal="true"`, labeled by title; closes on close button/Escape/backdrop; focuses first focusable; traps Tab/Shift+Tab; restores focus on close.
- `GlassSegmented({ label, options, value, onChange, className? })` — `radiogroup`/`radio`, roving tabindex, Arrow keys wrap.
- `GlassChip({ children, tone?, className? })` — pill with `data-tone` and aria-hidden glyph so tone is never color-only.
- `GlassStates({ state: 'loading'|'error'|'empty', text?, onRetry?, retryLabel?, className? })` — wraps existing `LoadingLine`/`ErrorLine`/`EmptyLine` in `glass-card`.

## Notes / concerns
- Components use the `--glass-*` tokens from `glass.css`; dark mode follows `prefers-color-scheme` through those variables.
- `GlassSheet` only depends on `open` for its effect (onClose held in a ref) so inline callbacks do not re-run focus setup.
- No visual browser check at 375 px yet; Task 4 adopts the primitives in screens and the phase-end pass covers visuals.
