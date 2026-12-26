// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const readCss = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), 'utf8');

const glassCss = readCss('../glass.css');

describe('glass surface fallback', () => {
  it('paints solid fallback surfaces before backdrop blur is supported', () => {
    const [fallback = '', enhanced = ''] = glassCss.split('@supports');

    expect(fallback).toContain('.glass-card');
    expect(fallback).toContain('background-color: var(--glass-surface-fallback);');
    expect(enhanced).toContain('background-color: var(--glass-surface-glass);');
  });
});
