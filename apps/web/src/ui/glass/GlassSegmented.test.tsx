import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GlassSegmented } from './GlassSegmented';

afterEach(() => {
  cleanup();
});

const OPTIONS = [
  { value: 'km', label: 'Kilometers' },
  { value: 'mi', label: 'Miles' },
  { value: 'm', label: 'Meters' },
] as const;

describe('GlassSegmented', () => {
  it('exposes a labelled radiogroup with checked state and 44 px targets', () => {
    render(
      <GlassSegmented label="Distance units" options={OPTIONS} value="mi" onChange={vi.fn()} />,
    );

    const group = screen.getByRole('radiogroup', { name: 'Distance units' });
    expect(group.className).toContain('glass-card');

    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(3);
    expect(radios.map((radio) => radio.getAttribute('aria-checked'))).toStrictEqual([
      'false',
      'true',
      'false',
    ]);
    for (const radio of radios) {
      expect(radio.className).toContain('min-h-11');
      expect(radio.getAttribute('type')).toBe('button');
    }
  });

  it('calls onChange with the clicked option value', () => {
    const onChange = vi.fn();
    render(
      <GlassSegmented label="Distance units" options={OPTIONS} value="km" onChange={onChange} />,
    );

    fireEvent.click(screen.getByRole('radio', { name: 'Miles' }));
    expect(onChange).toHaveBeenCalledWith('mi');
  });

  it('moves selection with arrow keys and wraps around', () => {
    const onChange = vi.fn();
    render(
      <GlassSegmented label="Distance units" options={OPTIONS} value="km" onChange={onChange} />,
    );

    fireEvent.keyDown(screen.getByRole('radio', { name: 'Kilometers' }), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('mi');

    fireEvent.keyDown(screen.getByRole('radio', { name: 'Kilometers' }), { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith('m');

    fireEvent.keyDown(screen.getByRole('radio', { name: 'Kilometers' }), { key: 'Enter' });
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('uses a roving tabindex with the checked option first', () => {
    render(
      <GlassSegmented label="Distance units" options={OPTIONS} value="m" onChange={vi.fn()} />,
    );

    expect(screen.getByRole('radio', { name: 'Meters' }).getAttribute('tabindex')).toBe('0');
    expect(screen.getByRole('radio', { name: 'Kilometers' }).getAttribute('tabindex')).toBe('-1');
  });
});
