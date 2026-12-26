import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { GlassCard } from './GlassCard';

afterEach(() => {
  cleanup();
});

describe('GlassCard', () => {
  it('renders children inside a glass-card surface', () => {
    const { container } = render(
      <GlassCard>
        <p>Card body</p>
      </GlassCard>,
    );

    expect(screen.getByText('Card body')).toBeTruthy();
    expect(container.querySelector('.glass-card')).toBeTruthy();
  });

  it('renders an optional heading and accessible region label', () => {
    render(
      <GlassCard title="Weekly summary" ariaLabel="Week 4 summary">
        <p>Body</p>
      </GlassCard>,
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Weekly summary' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Week 4 summary' })).toBeTruthy();
  });

  it('renders hostile text as text and never injects HTML', () => {
    const payload = '<script>alert(1)</script>';
    const { container } = render(
      <GlassCard title={payload} ariaLabel={payload}>
        <p>{payload}</p>
      </GlassCard>,
    );

    expect(container.querySelector('script')).toBeNull();
    expect(screen.getAllByText(payload)).toHaveLength(2);
  });

  it('merges a caller className without dropping the glass surface', () => {
    const { container } = render(
      <GlassCard className="extra-class">
        <p>Body</p>
      </GlassCard>,
    );

    const card = container.querySelector('.glass-card');
    expect(card?.className).toContain('extra-class');
  });
});
