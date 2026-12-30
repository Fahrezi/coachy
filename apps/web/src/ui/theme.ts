/**
 * Dusk design tokens (Hallmark theme `Dusk`, by request). `tokens.css` mirrors these values as
 * CSS variables and `tokens.test.ts` keeps the semantic names, contrast and reduced-motion rules
 * in step. No web fonts and no remote assets: the display/body faces are the system stack.
 *
 * Light mode uses Dusk's bone wells and deep day ink with the deep periwinkle primary for AA
 * contrast. Dark mode uses Dusk's slate paper, warm ink, periwinkle signal (done/on/focus) and
 * apricot second signal (open/waiting); destructive/error maps to Dusk's rose token. The explicit
 * `data-theme` block wins over the OS media fallback.
 */
export const GLASS_TOKENS = Object.freeze({
  light: Object.freeze({
    primary: '#3e4999',
    primaryStrong: '#3e4999',
    onPrimary: '#fffdfb',
    background: '#f3efea',
    surface: '#fffdfb',
    surfaceGlass: '#fffdfb',
    surfaceFallback: '#fffdfb',
    border: '#d9d5cf',
    text: '#151820',
    textMuted: '#565b64',
    success: '#3e4999',
    successSurface: '#d9e0fb',
    successBorder: '#3e4999',
    danger: '#862c81',
    dangerSurface: '#fce8f2',
    dangerBorder: '#862c81',
    warning: '#964e00',
    warningSurface: '#fbecd9',
  }),
  dark: Object.freeze({
    primary: '#a0b0f4',
    primaryStrong: '#b9c7ff',
    onPrimary: '#0f1223',
    background: '#0e1017',
    surface: '#151820',
    surfaceGlass: '#151820',
    surfaceFallback: '#151820',
    border: '#2a2e36',
    text: '#f4f1ed',
    textMuted: '#999fa9',
    success: '#a0b0f4',
    successSurface: '#101526',
    successBorder: '#a0b0f4',
    danger: '#df9ed9',
    dangerSurface: '#291927',
    dangerBorder: '#df9ed9',
    warning: '#f4ba87',
    warningSurface: '#2d1e14',
  }),
  radii: Object.freeze({ sm: '0.625rem', md: '1.125rem', lg: '1.375rem', pill: '9999px' }),
  shadow: Object.freeze({
    card: '0 1px 0 rgba(255, 255, 255, 0.06) inset, 0 40px 80px -32px rgba(2, 3, 9, 0.7)',
    panel: '0 24px 60px -28px rgba(2, 3, 9, 0.8)',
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
    displayWeight: 500,
    displayTracking: '-0.022em',
  }),
});
