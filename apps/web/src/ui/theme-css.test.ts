// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { GLASS_TOKENS } from './theme';

const readCss = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), 'utf8');

const indexCss = readCss('../index.css');
const tokensCss = readCss('./tokens.css');
const glassCss = readCss('./glass.css');

const DARK_QUERY = '@media (prefers-color-scheme: dark)';
const [lightCss = '', darkCss = ''] = tokensCss.split(DARK_QUERY);

describe('web stylesheets (rework v3)', () => {
  it('opens index.css with the Hallmark stamp and imports Tailwind, tokens then glass', () => {
    const lines = indexCss.split('\n');

    expect(lines[0]).toContain('Hallmark');
    expect(lines[0]).toContain('scope: app');
    expect(lines[1]).toContain('pre-emit critique');
    expect(indexCss).toMatch(
      /@import 'tailwindcss';\s*@import '\.\/ui\/tokens\.css';\s*@import '\.\/ui\/glass\.css';/,
    );
  });

  it('declares the white/orange semantic tokens and legacy glass aliases once', () => {
    expect(lightCss).toContain('--background: #ffffff;');
    expect(lightCss).toContain(`--foreground: ${GLASS_TOKENS.light.text};`);
    expect(lightCss).toContain('--card: #ffffff;');
    expect(lightCss).toContain(`--primary: ${GLASS_TOKENS.light.primary};`);
    expect(lightCss).toContain(`--primary-foreground: ${GLASS_TOKENS.light.onPrimary};`);
    expect(lightCss).toContain(`--primary-strong: ${GLASS_TOKENS.light.primaryStrong};`);
    expect(lightCss).toContain(`--muted-foreground: ${GLASS_TOKENS.light.textMuted};`);
    expect(lightCss).toContain(`--border: ${GLASS_TOKENS.light.border};`);
    expect(lightCss).toContain('--space-touch: 44px;');
    expect(lightCss).toContain('--glass-primary: var(--primary);');
    expect(lightCss).toContain('--glass-primary-strong: var(--primary-strong);');
    expect(lightCss).toContain('--glass-surface: var(--card);');
    expect(lightCss).toContain('--glass-text: var(--foreground);');
  });

  it('overrides every semantic token in dark mode for explicit and OS preferences', () => {
    expect(tokensCss).toContain("[data-theme='dark'] {");
    expect(tokensCss).toContain(':root:not([data-theme])');
    expect(darkCss).toContain('--background: #1c1917;');
    expect(darkCss).toContain(`--foreground: ${GLASS_TOKENS.dark.text};`);
    expect(darkCss).toContain('--card: #292524;');
    expect(darkCss).toContain(`--primary: ${GLASS_TOKENS.dark.primary};`);
    expect(darkCss).toContain(`--primary-foreground: ${GLASS_TOKENS.dark.onPrimary};`);
    expect(darkCss).toContain(`--muted-foreground: ${GLASS_TOKENS.dark.textMuted};`);
    expect(darkCss).toContain('--border: #44403c;');
    expect(tokensCss).toContain('--shadow-card: none;');
    expect(tokensCss).toContain('--shadow-panel: none;');
    expect(GLASS_TOKENS.dark.success).toBe('#86efac');
    expect(GLASS_TOKENS.dark.danger).toBe('#fca5a5');
  });

  it('maps the semantic tokens into Tailwind theme utilities', () => {
    expect(indexCss).toContain('@theme inline');
    expect(indexCss).toContain('--color-background: var(--background);');
    expect(indexCss).toContain('--color-primary: var(--primary);');
    expect(indexCss).toContain('--color-primary-foreground: var(--primary-foreground);');
    expect(indexCss).toContain('--color-ring: var(--ring);');
  });

  it('uses solid token surfaces in the legacy glass aliases and no backdrop blur', () => {
    expect(glassCss).toContain('.glass-card');
    expect(glassCss).toContain('.glass-panel');
    expect(glassCss).toContain('background-color: var(--glass-surface-fallback);');
    expect(glassCss).not.toContain('backdrop-filter');
    expect(glassCss).not.toMatch(/blur\(/);
    expect(glassCss).toContain('min-height: var(--glass-space-touch);');
  });

  it('exposes safe-area inset variables and keeps focused content clear of the phone nav', () => {
    for (const side of ['top', 'right', 'bottom', 'left']) {
      expect(tokensCss).toContain(`--safe-area-${side}: env(safe-area-inset-${side}, 0px);`);
    }
    expect(tokensCss).toMatch(
      /@media \(width < 40rem\) \{\s*html \{\s*scroll-padding-bottom: calc\(7rem \+ var\(--safe-area-bottom\)\);/,
    );
  });

  it('references no external font or URL', () => {
    for (const source of [indexCss, tokensCss, glassCss]) {
      expect(source).not.toMatch(/https?:|\/\/|url\(|@font-face/i);
    }
  });
});
