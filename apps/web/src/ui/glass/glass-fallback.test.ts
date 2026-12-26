// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const readCss = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), 'utf8');

const glassCss = readCss('../glass.css');
const tokensCss = readCss('../tokens.css');

describe('glass surface fallback (rework v3 solid surfaces)', () => {
  it('paints solid white token surfaces and never backdrop blur', () => {
    expect(glassCss).toContain('.glass-card');
    expect(glassCss).toContain('background-color: var(--glass-surface-fallback);');
    expect(glassCss).not.toContain('backdrop-filter');
    expect(glassCss).not.toContain('@supports');
  });

  it('resolves the legacy glass surface alias to the white card token', () => {
    expect(tokensCss).toContain('--glass-surface-fallback: var(--card);');
    expect(tokensCss).toContain('--card: #ffffff;');
  });
});
