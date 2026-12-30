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

describe('tokens.css (Dusk foundation)', () => {
  it('supports both light and dark color schemes through tokens, including explicit data-theme', () => {
    expect(lightCss).toContain('color-scheme: light;');
    expect(darkCss).toContain('color-scheme: dark;');
    expect(lightCss).toContain('--background: #f3efea;');
    expect(lightCss).toContain('--primary: #3e4999;');
    expect(tokensCss).toContain("[data-theme='dark']");
    expect(tokensCss).toContain(':root:not([data-theme])');
    expect(darkCss).toContain('--background: #0e1017;');
    expect(darkCss).toContain('--primary: #a0b0f4;');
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
    expect(contrast('#3e4999', '#fffdfb')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#3e4999', '#d9e0fb')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#862c81', '#fffdfb')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#862c81', '#fce8f2')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#a0b0f4', '#0e1017')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#a0b0f4', '#101526')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#df9ed9', '#0e1017')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#df9ed9', '#291927')).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps light text/primary pairs at AA contrast and field borders at 3:1', () => {
    expect(contrast('#151820', '#f3efea')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#565b64', '#f3efea')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#3e4999', '#f3efea')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#fffdfb', '#3e4999')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#70757d', '#f3efea')).toBeGreaterThanOrEqual(3);
    expect(contrast('#3e4999', '#f3efea')).toBeGreaterThanOrEqual(3);
  });

  it('keeps dark text/primary pairs at AA contrast and field borders at 3:1', () => {
    expect(contrast('#f4f1ed', '#0e1017')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#999fa9', '#0e1017')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#b9c7ff', '#0e1017')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#0f1223', '#a0b0f4')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#6b707c', '#0e1017')).toBeGreaterThanOrEqual(3);
    expect(contrast('#a9b9ff', '#0e1017')).toBeGreaterThanOrEqual(3);
  });

  it('declares the app-level accessibility and layout floor', () => {
    expect(tokensCss).toContain('overflow-x: clip;');
    expect(tokensCss).toContain(':focus-visible');
    expect(tokensCss).toContain('@media (prefers-reduced-motion: reduce)');
    expect(tokensCss).toContain('--space-touch: 44px;');
    expect(indexCss).toContain('Hallmark');
    expect(tokenValue(lightCss, '--background')).toBe('#f3efea');
    expect(tokenValue(lightCss, '--foreground')).toBe('#151820');
    expect(tokenValue(lightCss, '--radius-sm')).toBe('0.625rem');
  });

  it('uses the self-hosted Knewave display face and Lato body face, keeping tokens URL-free', () => {
    expect(tokenValue(lightCss, '--font-display')).toContain("'Knewave'");
    expect(tokenValue(lightCss, '--font-body')).toContain("'Lato'");
    expect(tokensCss).not.toMatch(/https?:|\/\/|url\(|@font-face/i);
  });
});
