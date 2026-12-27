// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const readCss = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), 'utf8');

const indexCss = readCss('../index.css');
const tokensCss = readCss('./tokens.css');

const [lightCss = '', darkCss = ''] = tokensCss.split('@media (prefers-color-scheme: dark)');

function luminance(hex: string): number {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(first: string, second: string): number {
  const [low = 0, high = 0] = [luminance(first), luminance(second)].sort((a, b) => a - b);
  return (high + 0.05) / (low + 0.05);
}

function tokenValue(css: string, name: string): string {
  const match = new RegExp(`${name}:\\s*([^;]+);`).exec(css);

  return match?.[1]?.trim() ?? '';
}

describe('tokens.css (white/orange foundation)', () => {
  it('supports both light and dark color schemes through tokens, including explicit data-theme', () => {
    expect(lightCss).toContain('color-scheme: light;');
    expect(darkCss).toContain('color-scheme: dark;');
    expect(lightCss).toContain('--background: #ffffff;');
    expect(lightCss).toContain('--primary: #f97316;');
    expect(tokensCss).toContain("[data-theme='dark']");
    expect(tokensCss).toContain(':root:not([data-theme])');
    expect(darkCss).toContain('--background: #1c1917;');
    expect(darkCss).toContain('--primary: #fb923c;');
    expect(tokensCss).toContain('modes: light+dark');
  });

  it('declares semantic success and danger tokens with AA contrast in both modes', () => {
    for (const token of [
      '--success:',
      '--success-surface:',
      '--success-border:',
      '--danger:',
      '--danger-surface:',
      '--danger-border:',
    ]) {
      expect(tokensCss.split(token).length - 1).toBe(3);
    }
    expect(contrast('#166534', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#166534', '#f0fdf4')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#b91c1c', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#b91c1c', '#fef2f2')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#86efac', '#1c1917')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#86efac', '#1c2a22')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#fca5a5', '#1c1917')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#fca5a5', '#2a1c1c')).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps light text/primary pairs at AA contrast and field borders at 3:1', () => {
    expect(contrast('#1c1917', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#57534e', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#c2410c', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#1c1917', '#f97316')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#78716c', '#ffffff')).toBeGreaterThanOrEqual(3);
    expect(contrast('#c2410c', '#ffffff')).toBeGreaterThanOrEqual(3);
  });

  it('keeps dark text/primary pairs at AA contrast and field borders at 3:1', () => {
    expect(contrast('#fafaf9', '#1c1917')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#d6d3d1', '#1c1917')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#fdba74', '#1c1917')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#1c1917', '#fb923c')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#a8a29e', '#1c1917')).toBeGreaterThanOrEqual(3);
    expect(contrast('#fdba74', '#1c1917')).toBeGreaterThanOrEqual(3);
  });

  it('declares the app-level accessibility and layout floor', () => {
    expect(tokensCss).toContain('overflow-x: clip;');
    expect(tokensCss).toContain(':focus-visible');
    expect(tokensCss).toContain('@media (prefers-reduced-motion: reduce)');
    expect(tokensCss).toContain('--space-touch: 44px;');
    expect(indexCss).toContain('Hallmark');
    expect(tokenValue(lightCss, '--background')).toBe('#ffffff');
    expect(tokenValue(lightCss, '--foreground')).toBe('#1c1917');
    expect(tokenValue(lightCss, '--radius-sm')).toBe('0.5rem');
  });

  it('contains no external font or URL', () => {
    expect(tokensCss).not.toMatch(/https?:|\/\/|url\(|@font-face/i);
  });
});
