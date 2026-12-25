// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { GLASS_TOKENS } from './theme';

// Read from disk: Vitest stubs CSS imports (including `?raw`) with an empty string.
const readCss = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), 'utf8');

const indexCss = readCss('../index.css');
const glassCss = readCss('./glass.css');

const DARK_QUERY = '@media (prefers-color-scheme: dark)';

const kebab = (name: string): string => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

function declarations(prefix: string, group: Readonly<Record<string, string>>): string[] {
  return Object.entries(group).map(([name, value]) => `--glass-${prefix}${kebab(name)}: ${value};`);
}

const [lightCss = '', darkCss = ''] = glassCss.split(DARK_QUERY);

describe('glass.css', () => {
  it('is imported by index.css after Tailwind', () => {
    expect(indexCss).toMatch(/@import 'tailwindcss';\s*@import '\.\/ui\/glass\.css';/);
  });

  it('mirrors every light token as a CSS variable', () => {
    for (const declaration of [
      ...declarations('', GLASS_TOKENS.light),
      ...declarations('radius-', GLASS_TOKENS.radii),
      ...declarations('blur-', GLASS_TOKENS.blur),
      ...declarations('shadow-', GLASS_TOKENS.shadow),
      ...declarations('space-', GLASS_TOKENS.spacing),
      ...declarations('font-', GLASS_TOKENS.typography),
    ]) {
      expect(lightCss).toContain(declaration);
    }
  });

  it('overrides every palette token in dark mode', () => {
    for (const declaration of declarations('', GLASS_TOKENS.dark)) {
      expect(darkCss).toContain(declaration);
    }
  });

  it('paints solid surfaces unless backdrop blur is supported', () => {
    const [fallback = '', enhanced = ''] = glassCss.split('@supports');

    expect(fallback).toContain('.glass-card');
    expect(fallback).toContain('.glass-panel');
    expect(fallback).toContain('background-color: var(--glass-surface-fallback);');
    expect(fallback).not.toContain('backdrop-filter');
    expect(enhanced).toContain('(-webkit-backdrop-filter: blur(1px))');
    expect(enhanced).toContain('background-color: var(--glass-surface-glass);');
    expect(enhanced).toContain('backdrop-filter: blur(var(--glass-blur-card));');
    expect(enhanced).toContain('backdrop-filter: blur(var(--glass-blur-panel));');
  });

  it('exposes safe-area inset variables', () => {
    for (const side of ['top', 'right', 'bottom', 'left']) {
      expect(glassCss).toContain(`--safe-area-${side}: env(safe-area-inset-${side}, 0px);`);
    }
  });

  it('keeps focused content clear of the phone bottom nav', () => {
    expect(glassCss).toMatch(
      /@media \(width < 40rem\) \{\s*html \{\s*scroll-padding-bottom: calc\(7rem \+ var\(--safe-area-bottom\)\);/,
    );
  });

  it('references no external font or URL', () => {
    expect(glassCss).not.toMatch(/https?:|\/\/|url\(|@font-face/i);
  });
});
