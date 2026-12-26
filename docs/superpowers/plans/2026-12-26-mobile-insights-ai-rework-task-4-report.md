# Task 4 report: Apply theme to existing screens + responsive/a11y pass

**Status:** DONE_WITH_CONCERNS
**Commit:** `feat: apply glass theme to screens` (branch `phase-11-m1-hardening`)

## Files changed
- `apps/web/src/ui/glass.css`: added `.glass-text`, `.glass-muted`, `.glass-button` (+ `-primary`/`-secondary`/`-ghost`, focus-visible outline, disabled state), `.glass-input`, and a `@layer base` body background/text/font rule.
- `apps/web/src/ui/theme-adoption.test.tsx` (new): source-scan guard over 61 primary surface files.
- Primary surfaces updated to the glass tokens (routes, dashboard, fitness, onboarding, reviews, import, calendar, demo data, dev stub, `ui/states.tsx`, `ui/ChartFrame.tsx`):
  - Cards/sections use `glass-card` / `glass-panel`.
  - Text uses `glass-text` / `glass-muted` (dark kept where existing tests pin `dark:`).
  - Buttons/links use `glass-button` variants (44 px, focus-visible); inputs/selects/textareas use `glass-input`.
  - Semantic warning/alert colours (amber/red) kept for contrast and error recognition.
  - `ExerciseCard` joint area/severity controls gained explicit `aria-label`s.

## TDD evidence
**RED:** `pnpm vitest run apps/web/src/ui/theme-adoption.test.tsx`: `Tests 6 failed | 1 passed (7)` — 58 files without glass usage, 88 legacy slate/opaque-surface hits, 77 missing target/focus issues, 54 surfaces without text tokens, 2 unlabelled controls.

**GREEN:** `pnpm vitest run apps/web/src/ui/theme-adoption.test.tsx`: `Test Files 1 passed (1)`, `Tests 7 passed (7)`.

## Verification
- `pnpm exec eslint apps/web/src`: clean.
- `pnpm --filter @coach/web typecheck`: passes.
- `pnpm vitest run --project apps/web --reporter=dot`: `Test Files 96 passed | 1 failed (97)`, `Tests 1015 passed | 1 failed (1016)`.
  - The single failure is a pre-existing `SettingsPage.test.tsx` timing flake (state not yet applied before the save click under parallel load; baseline already had two `SettingsPage` failures). `pnpm vitest run apps/web/src/routes/SettingsPage.test.tsx` passes **31/31** in isolation.
- `pnpm --filter @coach/web build`: succeeds (PWA precache 8 entries; existing >500 kB chunk warning unchanged).

## Concerns
- Visual check at 375 px in a real browser was not run here; the layout classes were kept fluid and the adoption scan enforces no fixed width >320 px.
- The `SettingsPage` flake is pre-existing and unrelated to theming; worth a separate stabilization fix (likely awaiting state flush / flushing React transitions in the test) before final release.

## Phase 12 gate
Tasks 1-4 are complete. Phase 12 is **awaiting owner approval**; Phase 13 work has not started.
