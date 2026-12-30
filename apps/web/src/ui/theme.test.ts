import { describe, expect, it } from 'vitest';

import { GLASS_TOKENS } from './theme';

/** WCAG 2.x relative luminance of a `#rrggbb` color. */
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

function isDeepFrozen(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) {
    return true;
  }
  return Object.isFrozen(value) && Object.values(value).every(isDeepFrozen);
}

describe('GLASS_TOKENS (Dusk redesign)', () => {
  it('uses the Dusk bone-well ground and deep periwinkle primary in the light palette', () => {
    expect(GLASS_TOKENS.light.primary).toBe('#3e4999');
    expect(GLASS_TOKENS.light.background).toBe('#f3efea');
    expect(GLASS_TOKENS.light.surface).toBe('#fffdfb');
    expect(GLASS_TOKENS.light.surfaceFallback).toBe('#fffdfb');
    expect(GLASS_TOKENS.light.surfaceGlass).toBe('#fffdfb');
  });

  it('uses Dusk slate paper with periwinkle accents in the dark palette', () => {
    expect(GLASS_TOKENS.dark.primary).toBe('#a0b0f4');
    expect(GLASS_TOKENS.dark.background).toBe('#0e1017');
    expect(GLASS_TOKENS.dark.surface).toBe('#151820');
    expect(GLASS_TOKENS.dark.surfaceFallback).toBe('#151820');
    expect(GLASS_TOKENS.dark.surfaceGlass).toBe('#151820');
  });

  it('defines a 44 px touch target alongside the spacing scale', () => {
    expect(GLASS_TOKENS.spacing).toStrictEqual({
      xs: '0.25rem',
      sm: '0.5rem',
      md: '1rem',
      lg: '1.5rem',
      touch: '44px',
    });
  });

  it.each(['light', 'dark'] as const)('keeps %s text pairs at WCAG AA contrast', (mode) => {
    const palette = GLASS_TOKENS[mode];

    for (const surface of [palette.background, palette.surfaceFallback]) {
      expect(contrast(palette.text, surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(palette.textMuted, surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(palette.primaryStrong, surface)).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(palette.onPrimary, palette.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(palette.success, palette.successSurface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(palette.danger, palette.dangerSurface)).toBeGreaterThanOrEqual(4.5);
  });

  it('is frozen at every level', () => {
    expect(isDeepFrozen(GLASS_TOKENS)).toBe(true);
  });

  it('references no external font or URL', () => {
    expect(JSON.stringify(GLASS_TOKENS)).not.toMatch(/https?:|\/\/|url\(/i);
  });
});
