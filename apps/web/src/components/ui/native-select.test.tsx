import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { NativeSelect } from './native-select';

afterEach(() => {
  cleanup();
});

describe('NativeSelect', () => {
  it('keeps native select behavior with an inset decorative chevron', () => {
    const onChange = vi.fn();

    const { container } = render(
      <div>
        <label htmlFor="distance">Distance</label>
        <NativeSelect id="distance" value="5000" onChange={onChange}>
          <option value="5000">5K</option>
          <option value="10000">10K</option>
        </NativeSelect>
      </div>,
    );

    const select = screen.getByLabelText('Distance');
    expect(select.tagName).toBe('SELECT');
    expect(select.className).toContain('appearance-none');
    expect(select.className).toContain('pr-11');
    const chevron = container.querySelector('svg');
    expect(chevron?.getAttribute('aria-hidden')).toBe('true');
    expect(chevron?.getAttribute('class')).toContain('right-4');
    expect(chevron?.getAttribute('class')).toContain('pointer-events-none');

    fireEvent.change(select, { target: { value: '10000' } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
