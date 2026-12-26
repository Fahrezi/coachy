import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { glossaryTerm } from '../../ui/glossary';
import { formatUiText, UI_TRANSLATION_EN } from '../../ui/translation';
import { INFO_TIP_HOVER_DELAY_MS, InfoTip } from './InfoTip';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('InfoTip', () => {
  it('renders a 44 px help button with an accessible term name', () => {
    render(<InfoTip term="vdot" />);

    const button = screen.getByRole('button', { name: 'What is VDOT?' });
    expect(button.getAttribute('type')).toBe('button');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.className).toContain('min-h-11');
    expect(button.className).toContain('min-w-11');
    expect(button.className).toContain('focus-visible:outline-2');
  });

  it('supports a custom accessible label and uses the shared label template', () => {
    render(<InfoTip term="easyPace" label="Easy pace targets" />);

    expect(
      screen.getByRole('button', {
        name: formatUiText(UI_TRANSLATION_EN.common.infoTipLabel, {
          term: 'Easy pace targets',
        }),
      }),
    ).toBeTruthy();
  });

  it('opens immediately on keyboard focus and closes with Escape', async () => {
    render(<InfoTip term="vdot" />);

    const button = screen.getByRole('button', { name: 'What is VDOT?' });
    fireEvent.focus(button);

    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip.textContent).toContain(glossaryTerm('vdot').short);
    expect(button.getAttribute('aria-expanded')).toBe('true');

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).toBeNull();
    });
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('toggles the explanation on click or tap and renders it as text', async () => {
    render(<InfoTip term="rpe" />);

    const button = screen.getByRole('button', { name: 'What is RPE?' });
    fireEvent.click(button);

    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip.textContent).toContain(glossaryTerm('rpe').short);
    expect(tooltip.querySelector('img')).toBeNull();

    fireEvent.click(button);
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).toBeNull();
    });
  });

  it('waits 800 ms before opening on a mouse hover', async () => {
    vi.useFakeTimers();
    render(<InfoTip term="cadence" />);

    const button = screen.getByRole('button', { name: 'What is Cadence?' });
    fireEvent.pointerEnter(button, { pointerType: 'mouse' });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(INFO_TIP_HOVER_DELAY_MS - 1);
    });
    expect(screen.queryByRole('tooltip')).toBeNull();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(screen.getByRole('tooltip').textContent).toContain(glossaryTerm('cadence').short);

    fireEvent.pointerLeave(button, { pointerType: 'mouse' });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});
