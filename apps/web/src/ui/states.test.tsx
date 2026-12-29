import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { EmptyLine, ErrorLine, LoadingLine } from './states';
import { UI_TRANSLATION_EN } from './translation';

afterEach(() => {
  cleanup();
});

describe('state primitives (REQ-F01-8)', () => {
  it('LoadingLine renders the default translation string as a status with token styling', () => {
    render(<LoadingLine />);

    const line = screen.getByRole('status');
    expect(line.textContent).toBe(UI_TRANSLATION_EN.states.loading);
    expect(line.className).toContain('text-[var(--muted-foreground)]');
  });

  it('LoadingLine and EmptyLine accept their own text, rendered as text', () => {
    const { container } = render(
      <div>
        <LoadingLine text="<script>alert(1)</script>" />
        <EmptyLine text="Nothing here" />
      </div>,
    );

    expect(container.querySelector('script')).toBeNull();
    expect(screen.getByText('<script>alert(1)</script>')).toBeTruthy();
    expect(screen.getByText('Nothing here')).toBeTruthy();
  });

  it('ErrorLine renders the error text and a 44 px Retry button that calls onRetry', () => {
    const onRetry = vi.fn();
    render(<ErrorLine onRetry={onRetry} />);

    expect(screen.getByText(UI_TRANSLATION_EN.states.error)).toBeTruthy();
    const retry = screen.getByRole('button', { name: UI_TRANSLATION_EN.states.retry });
    expect(retry.className).toContain('min-h-11');
    expect(retry.className).toContain('border-[var(--input)]');

    fireEvent.click(retry);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('EmptyLine defaults to the translation empty string', () => {
    render(<EmptyLine />);

    expect(screen.getByText(UI_TRANSLATION_EN.states.empty)).toBeTruthy();
  });
});
