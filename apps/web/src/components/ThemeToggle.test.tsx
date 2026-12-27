import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { THEME_STORAGE_KEY, resetThemePreferenceForTests } from '../ui/themePreference';
import { ThemeSelector, ThemeToggle } from './ThemeToggle';

afterEach(() => {
  cleanup();
  resetThemePreferenceForTests();
  localStorage.clear();
  delete document.documentElement.dataset['theme'];
});

describe('ThemeToggle', () => {
  it('opens a Light / Dark / System selector and applies the chosen theme', () => {
    render(<ThemeToggle />);

    const trigger = screen.getByRole('button', { name: 'Theme: System' });
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');

    fireEvent.click(trigger);

    expect(screen.getByRole('radiogroup', { name: 'Theme' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Use System theme' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Use Light theme' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Use Dark theme' })).toBeTruthy();

    fireEvent.click(screen.getByRole('radio', { name: 'Use Dark theme' }));

    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(screen.getByRole('button', { name: 'Theme: Dark' })).toBeTruthy();
  });

  it('restores a stored preference on mount', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    render(<ThemeToggle />);

    expect(screen.getByRole('button', { name: 'Theme: Light' })).toBeTruthy();
    expect(document.documentElement.dataset['theme']).toBe('light');
  });

  it('shares the preference between the header toggle and Settings selector', () => {
    render(
      <>
        <ThemeToggle />
        <ThemeSelector />
      </>,
    );

    const radios = screen.getAllByRole('radio', { name: 'Use Light theme' });
    fireEvent.click(radios[radios.length - 1]!);

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(screen.getByRole('button', { name: 'Theme: Light' })).toBeTruthy();
  });
});
