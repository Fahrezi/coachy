import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GLOSSARY_TERMS } from '../ui/glossary';
import { UI_TRANSLATION_EN } from '../ui/translation';
import { HelpSheet } from './HelpSheet';

afterEach(() => {
  cleanup();
});

describe('HelpSheet', () => {
  it('lists every glossary term with its explanation and closes on request', () => {
    const onOpenChange = vi.fn();
    render(<HelpSheet open onOpenChange={onOpenChange} />);

    const dialog = screen.getByRole('dialog', { name: UI_TRANSLATION_EN.nav.helpTitle });
    expect(within(dialog).getByText(UI_TRANSLATION_EN.nav.helpDescription)).toBeTruthy();
    for (const term of GLOSSARY_TERMS) {
      expect(within(dialog).getByText(term.label)).toBeTruthy();
      expect(within(dialog).getByText(term.short)).toBeTruthy();
    }
    expect(dialog.className).toContain('var(--safe-area-bottom)');
    expect(dialog.innerHTML).not.toMatch(/\b(?:min-|max-)?w-\[\d{3,}px\]/);

    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
