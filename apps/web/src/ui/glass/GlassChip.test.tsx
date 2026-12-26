import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { GlassChip } from './GlassChip';

afterEach(() => {
  cleanup();
});

describe('GlassChip', () => {
  it('renders its label with a neutral glass pill by default', () => {
    const { container } = render(<GlassChip>On track</GlassChip>);

    const chip = container.querySelector('[data-tone="neutral"]');
    expect(chip).toBeTruthy();
    expect(chip?.className).toContain('rounded-full');
    expect(chip?.className).toContain('bg-[var(--glass-surface)]');
    expect(screen.getByText('On track')).toBeTruthy();
  });

  it('never encodes tone by color alone: every tone has an aria-hidden glyph', () => {
    render(
      <>
        <GlassChip tone="info">Info</GlassChip>
        <GlassChip tone="warn">Warning</GlassChip>
        <GlassChip tone="danger">Alert</GlassChip>
        <GlassChip tone="success">Done</GlassChip>
      </>,
    );

    for (const [tone, label] of [
      ['info', 'Info'],
      ['warn', 'Warning'],
      ['danger', 'Alert'],
      ['success', 'Done'],
    ] as const) {
      const text = screen.getByText(label);
      const glyph = text.previousElementSibling;
      expect(glyph?.getAttribute('aria-hidden')).toBe('true');
      expect(glyph?.textContent?.trim().length).toBeGreaterThan(0);
      expect(text.parentElement?.getAttribute('data-tone')).toBe(tone);
    }
  });

  it('renders hostile chip text as text', () => {
    const payload = '<svg onload=alert(1)>';
    const { container } = render(<GlassChip>{payload}</GlassChip>);

    expect(container.querySelector('svg')).toBeNull();
    expect(screen.getByText(payload)).toBeTruthy();
  });
});
