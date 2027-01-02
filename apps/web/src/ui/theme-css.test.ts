// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { GLASS_TOKENS } from './theme';

const readCss = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), 'utf8');

const indexCss = readCss('../index.css');
const tokensCss = readCss('./tokens.css');

const DARK_QUERY = '@media (prefers-color-scheme: dark)';
const [lightCss = '', darkCss = ''] = tokensCss.split(DARK_QUERY);

describe('web stylesheets (form redesign)', () => {
  it('opens index.css with the Hallmark stamp and imports Tailwind then tokens', () => {
    const lines = indexCss.split('\n');

    expect(lines[0]).toContain('Hallmark');
    expect(lines[0]).toContain('scope: app');
    expect(lines[1]).toContain('pre-emit critique');
    expect(indexCss).toMatch(
      /@import 'tailwindcss';\s*@import '\.\/ui\/tokens\.css';\s*@import '\.\/ui\/fonts\.css';/,
    );
    expect(indexCss).not.toContain('glass.css');
  });

  it('declares the canonical semantic tokens and aliases without legacy glass aliases', () => {
    expect(lightCss).toContain('--color-bg: #f8f6fc;');
    expect(lightCss).toContain(`--color-text: ${GLASS_TOKENS.light.text};`);
    expect(lightCss).toContain('--color-surface: #ffffff;');
    expect(lightCss).toContain(`--color-primary: ${GLASS_TOKENS.light.primary};`);
    expect(lightCss).toContain(`--color-on-primary: ${GLASS_TOKENS.light.onPrimary};`);
    expect(lightCss).toContain('--primary-strong: var(--color-primary);');
    expect(lightCss).toContain('--muted-foreground: var(--color-text-muted);');
    expect(lightCss).toContain(`--color-border: ${GLASS_TOKENS.light.border};`);
    expect(lightCss).toContain('--space-touch: 44px;');
    expect(lightCss).toContain('--color-accent: #ff9442;');
    expect(lightCss).toContain('--color-track: #ddd6ee;');
    expect(lightCss).toContain('--color-error: #b3261e;');
    expect(tokensCss).not.toMatch(/--glass-(?:card|panel|button|input|text|muted)\b/);
  });

  it('overrides every semantic token in dark mode for explicit and OS preferences', () => {
    expect(tokensCss).toContain("[data-theme='dark'] {");
    expect(tokensCss).toContain(':root:not([data-theme])');
    expect(darkCss).toContain('--color-bg: #15121f;');
    expect(darkCss).toContain(`--color-text: ${GLASS_TOKENS.dark.text};`);
    expect(darkCss).toContain('--color-surface: #211c30;');
    expect(darkCss).toContain(`--color-primary: ${GLASS_TOKENS.dark.primary};`);
    expect(darkCss).toContain(`--color-on-primary: ${GLASS_TOKENS.dark.onPrimary};`);
    expect(darkCss).toContain(`--muted-foreground: var(--color-text-muted);`);
    expect(darkCss).toContain(`--color-border: ${GLASS_TOKENS.dark.border};`);
    expect(tokensCss).toContain('--shadow-card: 0 1px 0 rgba(255, 255, 255, 0.06) inset');
    expect(tokensCss).toContain('--shadow-panel: 0 24px 60px -28px rgba(2, 3, 9, 0.8);');
    expect(GLASS_TOKENS.dark.success).toBe('#b9a5f5');
    expect(GLASS_TOKENS.dark.danger).toBe('#ffb4ab');
  });

  it('maps the remaining semantic tokens into Tailwind theme utilities', () => {
    expect(indexCss).toContain('@theme inline');
    expect(indexCss).toContain('--color-background: var(--background);');
    expect(indexCss).toContain('--color-primary-foreground: var(--primary-foreground);');
    expect(indexCss).toContain('--color-ring: var(--ring);');
  });

  it('exposes safe-area inset variables and keeps focused content clear of the phone nav', () => {
    for (const side of ['top', 'right', 'bottom', 'left']) {
      expect(tokensCss).toContain(`--safe-area-${side}: env(safe-area-inset-${side}, 0px);`);
    }
    expect(tokensCss).toMatch(
      /html \{\s*-webkit-text-size-adjust: 100%;\s*scroll-padding-bottom: calc\(7rem \+ var\(--safe-area-bottom\)\);/,
    );
  });

  it('references no external font or URL', () => {
    for (const source of [indexCss, tokensCss]) {
      expect(source).not.toMatch(/https?:|\/\/|url\(|@font-face/i);
    }
  });
});
