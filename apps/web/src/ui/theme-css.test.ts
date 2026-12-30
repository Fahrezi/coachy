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

describe('web stylesheets (Dusk redesign)', () => {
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

  it('declares the Dusk semantic tokens without legacy glass aliases', () => {
    expect(lightCss).toContain('--background: #f3efea;');
    expect(lightCss).toContain(`--foreground: ${GLASS_TOKENS.light.text};`);
    expect(lightCss).toContain('--card: #fffdfb;');
    expect(lightCss).toContain(`--primary: ${GLASS_TOKENS.light.primary};`);
    expect(lightCss).toContain(`--primary-foreground: ${GLASS_TOKENS.light.onPrimary};`);
    expect(lightCss).toContain(`--primary-strong: ${GLASS_TOKENS.light.primaryStrong};`);
    expect(lightCss).toContain(`--muted-foreground: ${GLASS_TOKENS.light.textMuted};`);
    expect(lightCss).toContain(`--border: ${GLASS_TOKENS.light.border};`);
    expect(lightCss).toContain('--space-touch: 44px;');
    expect(tokensCss).not.toMatch(/--glass-(?:card|panel|button|input|text|muted)\b/);
  });

  it('overrides every semantic token in dark mode for explicit and OS preferences', () => {
    expect(tokensCss).toContain("[data-theme='dark'] {");
    expect(tokensCss).toContain(':root:not([data-theme])');
    expect(darkCss).toContain('--background: #0e1017;');
    expect(darkCss).toContain(`--foreground: ${GLASS_TOKENS.dark.text};`);
    expect(darkCss).toContain('--card: #151820;');
    expect(darkCss).toContain(`--primary: ${GLASS_TOKENS.dark.primary};`);
    expect(darkCss).toContain(`--primary-foreground: ${GLASS_TOKENS.dark.onPrimary};`);
    expect(darkCss).toContain(`--muted-foreground: ${GLASS_TOKENS.dark.textMuted};`);
    expect(darkCss).toContain('--border: #2a2e36;');
    expect(tokensCss).toContain('--shadow-card: 0 1px 0 rgba(255, 255, 255, 0.06) inset');
    expect(tokensCss).toContain('--shadow-panel: 0 24px 60px -28px rgba(2, 3, 9, 0.8);');
    expect(GLASS_TOKENS.dark.success).toBe('#a0b0f4');
    expect(GLASS_TOKENS.dark.danger).toBe('#df9ed9');
  });

  it('maps the semantic tokens into Tailwind theme utilities', () => {
    expect(indexCss).toContain('@theme inline');
    expect(indexCss).toContain('--color-background: var(--background);');
    expect(indexCss).toContain('--color-primary: var(--primary);');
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
