import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ChipGroup } from './ChipGroup';

/**
 * Unit tests for the shared chip group (REQ-F02-3/5, AC-F02-5).
 *
 * The cap, the refusal announcement and the pressed state are asserted structurally: the same
 * component serves the run and the strength challenge lists, so nothing here is run-specific.
 */

const OPTIONS: readonly { readonly id: string; readonly label: string }[] = [
  { id: 'legs_heavy', label: 'Legs felt heavy' },
  { id: 'breathing', label: 'Breathing' },
  { id: 'stomach', label: 'Stomach' },
  { id: 'mental', label: 'Mental' },
  { id: 'hydration', label: 'Hydration' },
];

const LIMIT_MESSAGE = 'You can pick up to 4';

afterEach(() => {
  cleanup();
});

describe('ChipGroup (AC-F02-5)', () => {
  it('shows the legend, the labels and the pressed state of every chip', () => {
    render(
      <ChipGroup
        legend="What felt difficult?"
        options={OPTIONS}
        selected={['breathing']}
        limitMessage={LIMIT_MESSAGE}
        onChange={() => undefined}
      />,
    );

    expect(screen.getByText('What felt difficult?')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Breathing' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getByRole('button', { name: 'Stomach' }).getAttribute('aria-pressed')).toBe(
      'false',
    );
  });

  it('adds and removes a chip through onChange', () => {
    const onChange = vi.fn();

    render(
      <ChipGroup
        legend="Challenges"
        options={OPTIONS}
        selected={['breathing']}
        limitMessage={LIMIT_MESSAGE}
        onChange={onChange}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Stomach' }));
    expect(onChange).toHaveBeenLastCalledWith(['breathing', 'stomach']);

    fireEvent.click(screen.getByRole('button', { name: 'Breathing' }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it('AC-F02-5: refuses a fifth chip, changes nothing and says so out loud', () => {
    const onChange = vi.fn();
    const four = ['legs_heavy', 'breathing', 'stomach', 'mental'] as const;

    render(
      <ChipGroup
        legend="Challenges"
        options={OPTIONS}
        selected={four}
        max={4}
        limitMessage={LIMIT_MESSAGE}
        onChange={onChange}
      />,
    );

    const fifth = screen.getByRole('button', { name: 'Hydration' });

    // Announced as unavailable before the tap, and the tap itself is refused.
    expect(fifth.getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByRole('status').textContent).toBe('');
    fireEvent.click(fifth);

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('status').textContent).toBe(LIMIT_MESSAGE);
    expect(fifth.getAttribute('aria-pressed')).toBe('false');

    // A selected chip still toggles off at the cap.
    fireEvent.click(screen.getByRole('button', { name: 'Mental' }));
    expect(onChange).toHaveBeenLastCalledWith(['legs_heavy', 'breathing', 'stomach']);
  });

  it('AC-F02-11: every chip is a 44 px native button with no fixed width or colour-only state', () => {
    const { container } = render(
      <ChipGroup
        legend="Challenges"
        options={OPTIONS}
        selected={['mental']}
        limitMessage={LIMIT_MESSAGE}
        onChange={() => undefined}
      />,
    );

    for (const button of screen.getAllByRole('button')) {
      expect(button.tagName).toBe('BUTTON');
      expect(button.className).toMatch(/min-h-11/);
      expect(button.getAttribute('aria-pressed')).not.toBeNull();
      expect(button.getAttribute('style')).toBeNull();
    }

    for (const element of container.querySelectorAll('*')) {
      expect(element.className).not.toMatch(/(?:min-|max-)?w-\[\d+px\]/);
    }
  });
});
