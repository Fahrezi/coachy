import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { GlassField } from './GlassField';

afterEach(() => {
  cleanup();
});

describe('GlassField', () => {
  it('associates the label and control through htmlFor and id', () => {
    render(
      <GlassField id="distance" label="Distance (km)">
        <input type="number" />
      </GlassField>,
    );

    const input = screen.getByLabelText('Distance (km)');
    expect(input.tagName).toBe('INPUT');
    expect(input.id).toBe('distance');
  });

  it('wires hint and error text to the control with aria-describedby and aria-invalid', () => {
    render(
      <GlassField id="rpe" label="RPE" hint="1 to 10" error="Enter a value from 1 to 10">
        <input type="number" />
      </GlassField>,
    );

    const input = screen.getByLabelText('RPE');
    expect(input.getAttribute('aria-describedby')).toBe('rpe-hint rpe-error');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('1 to 10')).toBeTruthy();

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe('Enter a value from 1 to 10');
  });

  it('leaves aria-invalid unset when there is no error and prefers caller props', () => {
    render(
      <GlassField id="note" label="Note">
        <input type="text" placeholder="Optional" />
      </GlassField>,
    );

    const input = screen.getByLabelText('Note');
    expect(input.getAttribute('aria-invalid')).toBeNull();
    expect(input.getAttribute('aria-describedby')).toBeNull();
    expect(input.getAttribute('placeholder')).toBe('Optional');
  });

  it('renders hostile hint and error text as text', () => {
    const payload = '<script>alert(1)</script>';
    const { container } = render(
      <GlassField id="x" label={payload} hint={payload} error={payload}>
        <input type="text" />
      </GlassField>,
    );

    expect(container.querySelector('script')).toBeNull();
    expect(screen.getByLabelText(payload)).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toBe(payload);
  });
});
