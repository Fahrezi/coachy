# Task 1 report: Design tokens + glass theme

**Status:** DONE_WITH_CONCERNS
**Commit:** `9046c06 feat: add orange glass design tokens` (branch `phase-11-m1-hardening`)

## Files changed
- `apps/web/src/ui/theme.ts` (new): deep-frozen `GLASS_TOKENS` (light, dark, radii, blur, shadow, spacing with `touch: '44px'`, system font stack).
- `apps/web/src/ui/glass.css` (new): `--glass-*` and `--safe-area-*` variables, dark override through `prefers-color-scheme`, `.glass-card` and `.glass-panel` (solid by default, translucent and blurred inside `@supports`), in `@layer components` so Tailwind utilities can override.
- `apps/web/src/index.css`: imports `./ui/glass.css`.
- `apps/web/src/ui/theme.test.ts` (new, 7 tests): exact palette values, touch spacing, WCAG AA contrast, deep freeze, no URL.
- `apps/web/src/ui/theme-css.test.ts` (new, 6 tests): import, CSS/TS token parity, dark override, blur fallback, safe-area variables, no URL or `@font-face`.

## TDD evidence
**RED:** `pnpm vitest run apps/web/src/ui/theme`, before implementation:
`Error: Failed to resolve import "./theme" from "apps/web/src/ui/theme.test.ts"`; `Test Files 2 failed (2)`, no tests run.

**Test correction:** the first CSS test loaded files with `?raw`. After implementation it gave `5 failed | 8 passed`, because Vitest returns an empty string for CSS imports. It now reads from disk with `readFileSync` (Node environment). The corrected test was rerun with `glass.css` removed and the original `index.css` restored: `Test Files 1 failed (1)`, no tests run (the file read throws). This shows it depends on the file, not that each assertion fails on its own.

**GREEN:** `Test Files 2 passed (2)`, `Tests 13 passed (13)`.

## Verification
- `pnpm lint`: clean.
- `pnpm typecheck`: all projects pass.
- `pnpm test`: 179 files, 3093 tests passed.
- `pnpm --filter @coach/web build`: succeeds; built CSS keeps the solid fallback and the `@supports` block. It prints a chunk-size warning (JS above 500 kB); this task adds no JS to the app bundle imports.
- Prettier run on the changed files.

## Assumptions and concerns
1. The brief gives no hex values beyond the `#f97316` family and white. The other colors are my choice (warm stone/orange scale; dark primary `#fb923c`).
2. `onPrimary` is dark (`#1c1917`), not white: white on `#f97316` is about 2.8:1 and fails AA. Orange text on surfaces should use `primaryStrong`. Owner may want to confirm the look.
3. Tokens are duplicated in `theme.ts` and `glass.css` (static CSS was chosen over `glassThemeCss()`); the parity test guards drift.
4. No component uses the classes yet, and the page background, font and 44 px token are not applied globally. `theme-color` and manifest colors are unchanged (Task 2).
5. Contrast is tested against solid surfaces and background, not the composited translucent surface. No visual check in a browser at 375 px.

Left untouched: `.commandcode/taste/taste.md`, `.openidea/`.
