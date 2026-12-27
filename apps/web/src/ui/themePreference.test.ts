import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  THEME_STORAGE_KEY,
  applyThemePreference,
  getThemePreference,
  initializeThemePreference,
  readThemePreference,
  resetThemePreferenceForTests,
  resolveEffectiveTheme,
  setThemePreference,
  subscribeThemePreference,
} from './themePreference';

afterEach(() => {
  resetThemePreferenceForTests();
  localStorage.clear();
  delete document.documentElement.dataset['theme'];
});

describe('themePreference', () => {
  it('defaults to system and ignores invalid stored values', () => {
    expect(readThemePreference()).toBe('system');
    localStorage.setItem(THEME_STORAGE_KEY, 'neon');
    expect(readThemePreference()).toBe('system');
  });

  it('persists an explicit theme and applies it to the document root', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeThemePreference(listener);

    setThemePreference('dark');

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(listener).toHaveBeenCalledTimes(1);

    setThemePreference('light');

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(document.documentElement.dataset['theme']).toBe('light');
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
  });

  it('removes the explicit attribute for system so the media query applies', () => {
    setThemePreference('dark');
    setThemePreference('system');

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('system');
    expect(document.documentElement.dataset['theme']).toBeUndefined();
  });

  it('initializes from storage and keeps getThemePreference in sync', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    expect(initializeThemePreference()).toBe('dark');
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(getThemePreference()).toBe('dark');
  });

  it('treats storage errors as system without throwing', () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    try {
      expect(readThemePreference()).toBe('system');
      expect(() => {
        setThemePreference('light');
      }).not.toThrow();
      expect(document.documentElement.dataset['theme']).toBe('light');
    } finally {
      getItem.mockRestore();
      setItem.mockRestore();
    }
  });

  it('resolves the effective theme for system and explicit preferences', () => {
    expect(resolveEffectiveTheme('system', true)).toBe('dark');
    expect(resolveEffectiveTheme('system', false)).toBe('light');
    expect(resolveEffectiveTheme('dark', false)).toBe('dark');
    expect(resolveEffectiveTheme('light', true)).toBe('light');
  });

  it('applies to a supplied root element without a document', () => {
    const root = document.createElement('div');
    applyThemePreference('dark', root);
    expect(root.dataset['theme']).toBe('dark');
    applyThemePreference('system', root);
    expect(root.dataset['theme']).toBeUndefined();
  });
});
