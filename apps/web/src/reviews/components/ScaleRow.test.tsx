import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ScaleRow } from './ScaleRow';

/**
 * Unit tests for the shared scale row (REQ-F02-1/11): an unanswered row, the pressed state, the
 * heading and the tap target. The component is generic, so a string scale (completion) and a
 * numeric scale (felt strength, RPE) are both covered.
 */

const OPTIONS = [
  { value: 1, label: '1', description: 'Very weak' },
  { value: 3, label: '3', description: 'OK' },
  { value: 5, label: '5', description: 'Very strong' },
];

afterEach(() => {
  cleanup();
});

describe('ScaleRow (AC-F02-2, AC-F02-11)', () => {
  it('starts with nothing pressed when the value is empty', () => {
    render(
      <ScaleRow
        legend="How strong did you feel?"
        options={OPTIONS}
        value={null}
        onChange={() => undefined}
      />,
    );

    expect(screen.getByText('How strong did you feel?')).toBeTruthy();

    for (const button of screen.getAllByRole('button')) {
      expect(button.getAttribute('aria-pressed')).toBe('false');
    }
  });

  it('marks exactly the selected value and reports a pick', () => {
    const onChange = vi.fn();

    render(<ScaleRow legend="Leg soreness" options={OPTIONS} value={3} onChange={onChange} />);

    const pressed = screen
      .getAllByRole('button')
      .filter((button) => button.getAttribute('aria-pressed') === 'true');

    expect(pressed.map((button) => button.textContent)).toStrictEqual(['3 OK']);

    fireEvent.click(screen.getByRole('button', { name: /5/ }));
    expect(onChange).toHaveBeenCalledWith(5);
  });

  it('renders the descriptor as text and keeps a 44 px native button', () => {
    render(
      <ScaleRow
        legend="How hard was it? (RPE)"
        hint="Tap the number that matches the effort"
        hintId="rpe-hint"
        options={OPTIONS}
        value={null}
        onChange={() => undefined}
      />,
    );

    expect(screen.getByText('Tap the number that matches the effort')).toBeTruthy();

    for (const button of screen.getAllByRole('button')) {
      expect(button.tagName).toBe('BUTTON');
      expect(button.className).toMatch(/min-h-11/);
      expect(button.getAttribute('aria-describedby')).toBe('rpe-hint');
    }
  });

  it('supports string scales as well', () => {
    const onChange = vi.fn();

    render(
      <ScaleRow
        legend="Did you do it as planned?"
        options={[
          { value: 'as_planned', label: 'As planned' },
          { value: 'skipped', label: 'Skipped' },
        ]}
        value="skipped"
        onChange={onChange}
      />,
    );

    expect(screen.getByRole('button', { name: 'Skipped' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    fireEvent.click(screen.getByRole('button', { name: 'As planned' }));
    expect(onChange).toHaveBeenCalledWith('as_planned');
  });
});
