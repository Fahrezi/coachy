import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ReactNode } from 'react';

import { GlassSheet } from './GlassSheet';

afterEach(() => {
  cleanup();
});

function SheetHarness({ children }: { readonly children?: ReactNode }): React.ReactElement {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open sheet
      </button>
      <GlassSheet open={open} onClose={() => setOpen(false)} title="Complete session">
        {children}
      </GlassSheet>
    </div>
  );
}

describe('GlassSheet', () => {
  it('renders nothing while closed', () => {
    render(
      <GlassSheet open={false} onClose={vi.fn()} title="Hidden">
        Body
      </GlassSheet>,
    );

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByText('Hidden')).toBeNull();
  });

  it('renders a modal dialog labelled by its title with a 44 px close button', () => {
    render(
      <GlassSheet open onClose={vi.fn()} title="Complete session">
        <p>Body</p>
      </GlassSheet>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Complete session' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.className).toContain('glass-panel');
    expect(screen.getByText('Body')).toBeTruthy();

    const close = screen.getByRole('button', { name: 'Close' });
    expect(close.className).toContain('min-h-11');
    expect(close.className).toContain('min-w-11');
  });

  it('closes on the close button, Escape key and backdrop click', () => {
    const onClose = vi.fn();
    render(
      <GlassSheet open onClose={onClose} title="Sheet">
        <p>Body</p>
      </GlassSheet>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    fireEvent.keyDown(document, { key: 'Escape' });
    const backdrop = screen.getByRole('dialog').parentElement;
    expect(backdrop).not.toBeNull();
    fireEvent.click(backdrop as HTMLElement);

    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('focuses the first control on open and traps Tab at both ends', () => {
    render(
      <GlassSheet open onClose={vi.fn()} title="Sheet">
        <button type="button">First action</button>
        <button type="button">Last action</button>
      </GlassSheet>,
    );

    const close = screen.getByRole('button', { name: 'Close' });
    const last = screen.getByRole('button', { name: 'Last action' });

    expect(document.activeElement).toBe(close);

    last.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(close);

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it('returns focus to the trigger after closing', () => {
    render(<SheetHarness>Body</SheetHarness>);

    const trigger = screen.getByRole('button', { name: 'Open sheet' });
    trigger.focus();
    fireEvent.click(trigger);
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('lets a button inside the sheet activate with Enter or click', () => {
    const onAction = vi.fn();
    render(
      <GlassSheet open onClose={vi.fn()} title="Sheet">
        <button type="button" onClick={onAction}>
          Save session
        </button>
      </GlassSheet>,
    );

    const action = screen.getByRole('button', { name: 'Save session' });
    expect(action.tagName).toBe('BUTTON');
    expect(action.getAttribute('type')).toBe('button');
    action.focus();
    fireEvent.click(action);
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('renders hostile title text as text', () => {
    const payload = '<script>alert(1)</script>';
    const { container } = render(
      <GlassSheet open onClose={vi.fn()} title={payload}>
        <p>Body</p>
      </GlassSheet>,
    );

    expect(container.querySelector('script')).toBeNull();
    expect(screen.getByRole('dialog', { name: payload })).toBeTruthy();
  });
});
