/**
 * White/orange design tokens (rework v3). `tokens.css` mirrors these values as CSS variables and
 * `tokens.test.ts` keeps the semantic names, contrast and reduced-motion rules in step. No web
 * fonts and no remote assets.
 *
 * `primary` is the orange fill and takes `onPrimary` dark ink for AA contrast; orange text on a
 * white surface uses `primaryStrong`. Legacy `--glass-*` names are aliases in `tokens.css` until
 * the Phase 18 screen migration finishes.
 */
export const GLASS_TOKENS = Object.freeze({
  light: Object.freeze({
    primary: '#f97316',
    primaryStrong: '#c2410c',
    onPrimary: '#1c1917',
    background: '#ffffff',
    surface: '#ffffff',
    surfaceGlass: '#ffffff',
    surfaceFallback: '#ffffff',
    border: '#e7e5e4',
    text: '#1c1917',
    textMuted: '#57534e',
  }),
  dark: Object.freeze({
    primary: '#fb923c',
    primaryStrong: '#fdba74',
    onPrimary: '#1c1917',
    background: '#1c1917',
    surface: '#292524',
    surfaceGlass: '#292524',
    surfaceFallback: '#292524',
    border: '#44403c',
    text: '#fafaf9',
    textMuted: '#d6d3d1',
  }),
  radii: Object.freeze({ sm: '0.5rem', md: '0.75rem', lg: '1rem', pill: '9999px' }),
  shadow: Object.freeze({
    card: '0 1px 2px rgba(28, 25, 23, 0.06)',
    panel: '0 8px 24px rgba(28, 25, 23, 0.12)',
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
