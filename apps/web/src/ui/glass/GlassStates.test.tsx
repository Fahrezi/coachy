import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { UI_TRANSLATION_EN } from '../translation';
import { GlassStates } from './GlassStates';

afterEach(() => {
  cleanup();
});

describe('GlassStates', () => {
  it('shows a status line for loading inside a glass card', () => {
    const { container } = render(<GlassStates state="loading" />);

    expect(container.querySelector('.glass-card')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe(UI_TRANSLATION_EN.states.loading);
  });

  it('shows an alert for error without retry and a 44 px retry button when onRetry is given', () => {
    const { rerender } = render(<GlassStates state="error" />);

    expect(screen.getByRole('alert').textContent).toBe(UI_TRANSLATION_EN.states.error);

    const onRetry = vi.fn();
    rerender(<GlassStates state="error" onRetry={onRetry} />);
    const retry = screen.getByRole('button', { name: UI_TRANSLATION_EN.states.retry });
    expect(retry.className).toContain('min-h-11');
    fireEvent.click(retry);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows empty text and honours custom text for every state', () => {
    const { rerender } = render(<GlassStates state="empty" text="No sessions yet" />);
    expect(screen.getByText('No sessions yet')).toBeTruthy();

    rerender(<GlassStates state="loading" text="Loading sessions…" />);
    expect(screen.getByRole('status').textContent).toBe('Loading sessions…');

    rerender(<GlassStates state="error" text="Could not load" />);
    expect(screen.getByRole('alert').textContent).toBe('Could not load');
  });

  it('renders hostile state text as text', () => {
    const payload = '<script>alert(1)</script>';
    const { container } = render(<GlassStates state="empty" text={payload} />);

    expect(container.querySelector('script')).toBeNull();
    expect(screen.getByText(payload)).toBeTruthy();
  });
});
