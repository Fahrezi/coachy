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

describe('tokens.css (form redesign foundation)', () => {
  it('supports both light and dark color schemes through tokens, including explicit data-theme', () => {
    expect(lightCss).toContain('color-scheme: light;');
    expect(darkCss).toContain('color-scheme: dark;');
    expect(lightCss).toContain('--color-bg: #f8f6fc;');
    expect(lightCss).toContain('--color-primary: #6b4fbb;');
    expect(lightCss).toContain('--color-accent: #ff9442;');
    expect(lightCss).toContain('--color-field-border: #dcd9e6;');
    expect(lightCss).toContain('--color-track: #ddd6ee;');
    expect(tokensCss).toContain("[data-theme='dark']");
    expect(tokensCss).toContain(':root:not([data-theme])');
    expect(darkCss).toContain('--color-bg: #15121f;');
    expect(darkCss).toContain('--color-primary: #b9a5f5;');
    expect(darkCss).toContain('--color-accent: #ffa45c;');
    expect(darkCss).toContain('--color-field-border: #4a4560;');
    expect(darkCss).toContain('--color-track: #3a3350;');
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
    expect(contrast('#6b4fbb', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#6b4fbb', '#ede7fb')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#b3261e', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#b3261e', '#fce9e7')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#b9a5f5', '#15121f')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#b9a5f5', '#322a4d')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffb4ab', '#15121f')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffb4ab', '#4a2422')).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps light text/primary pairs at AA contrast and field borders at 3:1', () => {
    expect(contrast('#1d1830', '#f8f6fc')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#625d75', '#f8f6fc')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#6b4fbb', '#f8f6fc')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffffff', '#6b4fbb')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#857d9f', '#f8f6fc')).toBeGreaterThanOrEqual(3);
    expect(contrast('#6b4fbb', '#f8f6fc')).toBeGreaterThanOrEqual(3);
  });

  it('keeps dark text/primary pairs at AA contrast and field borders at 3:1', () => {
    expect(contrast('#f2effa', '#15121f')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#b4adc9', '#15121f')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#b9a5f5', '#15121f')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#1d1240', '#b9a5f5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#7d7599', '#15121f')).toBeGreaterThanOrEqual(3);
    expect(contrast('#b9a5f5', '#15121f')).toBeGreaterThanOrEqual(3);
  });

  it('declares the app-level accessibility and layout floor', () => {
    expect(tokensCss).toContain('overflow-x: clip;');
    expect(tokensCss).toContain(':focus-visible');
    expect(tokensCss).toContain('@media (prefers-reduced-motion: reduce)');
    expect(tokensCss).toContain('--space-touch: 44px;');
    expect(indexCss).toContain('Hallmark');
    expect(tokenValue(lightCss, '--background')).toBe('var(--color-bg)');
    expect(tokenValue(lightCss, '--foreground')).toBe('var(--color-text)');
    expect(tokenValue(lightCss, '--radius-sm')).toBe('0.625rem');
  });

  it('uses the self-hosted Plus Jakarta Sans display and body face, keeping tokens URL-free', () => {
    expect(tokenValue(lightCss, '--font-display')).toContain("'Plus Jakarta Sans'");
    expect(tokenValue(lightCss, '--font-body')).toContain("'Plus Jakarta Sans'");
    expect(tokensCss).not.toMatch(/https?:|\/\/|url\(|@font-face/i);
  });
});
