import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { ChartFrame } from './ChartFrame';

afterEach(() => {
  cleanup();
});

describe('ChartFrame contract (REQ-F01-8)', () => {
  it('exposes the title, accessible name, text summary and table fallback', () => {
    render(
      <ChartFrame
        title="Weekly volume"
        ariaLabel="Weekly running volume for the last six weeks"
        summary="Six weeks, 42 km in total."
        table={<table aria-label="Weekly volume table" />}
      >
        <polyline points="0,100 320,20" />
      </ChartFrame>,
    );

    expect(screen.getByText('Weekly volume')).toBeTruthy();
    const chart = screen.getByRole('img', { name: 'Weekly running volume for the last six weeks' });
    expect(chart.tagName.toLowerCase()).toBe('svg');
    expect(chart.getAttribute('viewBox')).toBe('0 0 320 180');
    expect(screen.getByText('Six weeks, 42 km in total.')).toBeTruthy();
    expect(screen.getByRole('table', { name: 'Weekly volume table' })).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('renders no table group when no table fallback is supplied', () => {
    render(<ChartFrame title="Pace" ariaLabel="Pace chart" summary="Pace is stable." />);

    expect(screen.queryByRole('group')).toBeNull();
  });

  it('uses token classes, no animation and no fixed width above 320 px', () => {
    const { container } = render(
      <ChartFrame title="Pace" ariaLabel="Pace chart" summary="Pace is stable.">
        <circle cx="10" cy="10" r="4" />
      </ChartFrame>,
    );

    const figure = container.querySelector('figure');
    expect(figure?.className).toContain('bg-[var(--card)]');
    expect(figure?.className).not.toMatch(/animate-/);
    expect(container.innerHTML).not.toMatch(/\b(?:min-|max-)?w-\[(\d+)px\]/);
    expect(container.innerHTML).not.toMatch(/style=/);
  });

  it('renders hostile title, labels and summary text without injecting HTML', () => {
    const payload = '<script>alert(1)</script>';
    const { container } = render(
      <ChartFrame title={payload} ariaLabel={payload} summary={payload} />,
    );

    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelectorAll('svg')).toHaveLength(1);
    expect(screen.getAllByText(payload)).toHaveLength(2);
    expect(screen.getByRole('img', { name: payload })).toBeTruthy();
  });
});
