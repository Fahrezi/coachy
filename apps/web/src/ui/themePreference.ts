/**
 * Theme preference: Light / Dark / System, persisted locally and applied as `data-theme` on the
 * document root. `system` removes the explicit attribute so the token media query applies.
 * This is the only direct non-DEMO localStorage call site (DR-142); failures are ignored.
 */
export const THEME_STORAGE_KEY = 'coach.theme.preference';
export const THEME_PREFERENCES = ['system', 'light', 'dark'] as const;

export type ThemePreference = (typeof THEME_PREFERENCES)[number];
export type EffectiveTheme = 'light' | 'dark';

const listeners = new Set<() => void>();
let cachedPreference: ThemePreference | null = null;
let storageListenerAttached = false;

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

export function readThemePreference(): ThemePreference {
  try {
    const raw = localStorage.getItem('coach.theme.preference');

    return isThemePreference(raw) ? raw : 'system';
  } catch {
    return 'system';
  }
}

function persistThemePreference(value: ThemePreference): void {
  try {
    localStorage.setItem('coach.theme.preference', value);
  } catch {
    // Storage can be unavailable (private mode / blocked); the in-memory preference still applies.
  }
}

export function applyThemePreference(
  value: ThemePreference,
  root: HTMLElement | null = typeof document === 'undefined' ? null : document.documentElement,
): void {
  if (root === null) {
    return;
  }

  const apply = (): void => {
    if (value === 'system') {
      delete root.dataset['theme'];
      return;
    }

    root.dataset['theme'] = value;
  };

  root.classList.add('theme-switching');
  apply();
  void root.offsetHeight;
  root.classList.remove('theme-switching');
}

export function getThemePreference(): ThemePreference {
  if (cachedPreference === null) {
    cachedPreference = readThemePreference();
  }

  return cachedPreference;
}

export function setThemePreference(value: ThemePreference): void {
  cachedPreference = value;
  persistThemePreference(value);
  applyThemePreference(value);
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeThemePreference(listener: () => void): () => void {
  listeners.add(listener);

  if (!storageListenerAttached && typeof window !== 'undefined') {
    storageListenerAttached = true;
    window.addEventListener('storage', (event) => {
      if (event.key !== 'coach.theme.preference') {
        return;
      }
      const next = isThemePreference(event.newValue) ? event.newValue : 'system';
      cachedPreference = next;
      applyThemePreference(next);
      for (const current of listeners) {
        current();
      }
    });
  }

  return () => {
    listeners.delete(listener);
  };
}

export function initializeThemePreference(): ThemePreference {
  const value = readThemePreference();
  cachedPreference = value;
  applyThemePreference(value);
  return value;
}

export function resolveEffectiveTheme(
  preference: ThemePreference,
  prefersDark: boolean,
): EffectiveTheme {
  if (preference === 'system') {
    return prefersDark ? 'dark' : 'light';
  }

  return preference;
}

/** Reset the module cache/listeners for tests only. */
export function resetThemePreferenceForTests(): void {
  cachedPreference = null;
  listeners.clear();
}
