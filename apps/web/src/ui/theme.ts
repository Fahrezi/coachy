/**
 * Form redesign tokens. `tokens.css` mirrors these values as CSS variables and
 * `tokens.test.ts` keeps semantic names, contrast and reduced-motion rules in step.
 * Light and dark palettes use the supplied `--color-*` set; display and body faces are the
 * self-hosted Plus Jakarta Sans font. The explicit `data-theme` block wins over the OS media
 * fallback.
 */
export const GLASS_TOKENS = Object.freeze({
  light: Object.freeze({
    primary: '#6b4fbb',
    primaryStrong: '#6b4fbb',
    onPrimary: '#ffffff',
    background: '#f8f6fc',
    surface: '#ffffff',
    surfaceGlass: '#ffffff',
    surfaceFallback: '#ffffff',
    border: '#857d9f',
    text: '#1d1830',
    textMuted: '#625d75',
    success: '#6b4fbb',
    successSurface: '#ede7fb',
    successBorder: '#6b4fbb',
    danger: '#b3261e',
    dangerSurface: '#fce9e7',
    dangerBorder: '#b3261e',
    warning: '#a34700',
    warningSurface: '#fff0e2',
  }),
  dark: Object.freeze({
    primary: '#b9a5f5',
    primaryStrong: '#b9a5f5',
    onPrimary: '#1d1240',
    background: '#15121f',
    surface: '#211c30',
    surfaceGlass: '#211c30',
    surfaceFallback: '#211c30',
    border: '#7d7599',
    text: '#f2effa',
    textMuted: '#b4adc9',
    success: '#b9a5f5',
    successSurface: '#322a4d',
    successBorder: '#b9a5f5',
    danger: '#ffb4ab',
    dangerSurface: '#4a2422',
    dangerBorder: '#ffb4ab',
    warning: '#ffb77d',
    warningSurface: '#3b2414',
  }),
  radii: Object.freeze({ sm: '0.625rem', md: '1rem', lg: '1.375rem', pill: '9999px' }),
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
    family: "'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    displayWeight: 800,
    displayTracking: '-0.022em',
  }),
});
