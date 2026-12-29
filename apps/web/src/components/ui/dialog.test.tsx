import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './dialog';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from './sheet';

afterEach(() => {
  cleanup();
});

describe('shadcn Dialog and Sheet', () => {
  it('renders an accessible modal dialog with a title, description and 44 px close', () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update plan</DialogTitle>
            <DialogDescription>Change your goal and current condition.</DialogDescription>
          </DialogHeader>
          <p>Body</p>
        </DialogContent>
      </Dialog>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Update plan' });
    expect(dialog.className).toContain('bg-[var(--card)]');
    expect(screen.getByText('Change your goal and current condition.')).toBeTruthy();

    const close = screen.getByRole('button', { name: 'Close' });
    expect(close.className).toContain('min-h-11');
    expect(close.className).toContain('min-w-11');
    fireEvent.click(close);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('renders a bottom sheet with safe-area padding and token surfaces', () => {
    const onOpenChange = vi.fn();
    render(
      <Sheet open onOpenChange={onOpenChange}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>More</SheetTitle>
            <SheetDescription>Other screens.</SheetDescription>
          </SheetHeader>
          <a href="/settings">Settings</a>
        </SheetContent>
      </Sheet>,
    );

    const dialog = screen.getByRole('dialog', { name: 'More' });
    expect(dialog.className).toContain('bottom-0');
    expect(dialog.className).toContain('var(--safe-area-bottom)');
    expect(dialog.className).toContain('bg-[var(--card)]');
    expect(dialog.className).toContain('overscroll-contain');
    expect(screen.getByRole('link', { name: 'Settings' })).toBeTruthy();
  });
});
