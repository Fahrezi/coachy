/**
 * Orange/white glass design tokens. `glass.css` mirrors these values as `--glass-*` CSS variables
 * (`theme-css.test.ts` keeps the two in step). No web fonts and no remote assets.
 *
 * `primary` is a fill color and takes `onPrimary` text; orange text on a surface uses
 * `primaryStrong`, because `primary` itself is too light for small text on white.
 */
export const GLASS_TOKENS = Object.freeze({
  light: Object.freeze({
    primary: '#f97316',
    primaryStrong: '#c2410c',
    onPrimary: '#1c1917',
    background: '#fff7ed',
    surface: '#ffffff',
    surfaceGlass: 'rgba(255, 255, 255, 0.72)',
    surfaceFallback: '#ffffff',
    border: 'rgba(249, 115, 22, 0.2)',
    text: '#1c1917',
    textMuted: '#57534e',
  }),
  dark: Object.freeze({
    primary: '#fb923c',
    primaryStrong: '#fdba74',
    onPrimary: '#1c1917',
    background: '#1c1917',
    surface: '#292524',
    surfaceGlass: 'rgba(41, 37, 36, 0.72)',
    surfaceFallback: '#292524',
    border: 'rgba(251, 146, 60, 0.24)',
    text: '#fafaf9',
    textMuted: '#d6d3d1',
  }),
  radii: Object.freeze({ sm: '0.5rem', md: '0.75rem', lg: '1.25rem', pill: '9999px' }),
  blur: Object.freeze({ card: '12px', panel: '20px' }),
  shadow: Object.freeze({
    card: '0 4px 16px rgba(124, 45, 18, 0.08)',
    panel: '0 8px 32px rgba(124, 45, 18, 0.12)',
  }),
  spacing: Object.freeze({
    xs: '0.25rem',
    sm: '0.5rem',
    md: '1rem',
    lg: '1.5rem',
    touch: '44px',
  }),
  typography: Object.freeze({
    family: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  }),
});
