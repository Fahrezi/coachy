import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppRoutes } from '../App';
import SettingsPage from './SettingsPage';

const MARKER_KEY = 'coach.dev.demoProfileStub';
const BUTTON_LABEL = 'Load demo profile';
const CONFIRMATION = 'Demo profile stub loaded — placeholder only, no training data';

function renderSettingsRoute(): void {
  render(
    <MemoryRouter initialEntries={['/settings']}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('SettingsPage dev-only demo stub mount', () => {
  it('AC-F06-1: with DEV true renders the stub button and no confirmation before click', () => {
    vi.stubEnv('DEV', true);

    renderSettingsRoute();

    expect(screen.queryByText(CONFIRMATION)).toBeNull();
    expect(screen.getByRole('button', { name: BUTTON_LABEL })).toBeTruthy();
    expect(localStorage.length).toBe(0);
  });

  it('AC-F06-2 / AC-F06-3: repeated clicks in Settings stay idempotent', () => {
    vi.stubEnv('DEV', true);

    renderSettingsRoute();
    const button = screen.getByRole('button', { name: BUTTON_LABEL });

    fireEvent.click(button);
    fireEvent.click(button);

    expect(localStorage.getItem(MARKER_KEY)).toBe('1');
    expect(localStorage.length).toBe(1);
    expect(screen.getAllByText(CONFIRMATION)).toHaveLength(1);
  });

  it('AC-F06-4: with DEV false renders no stub, no marker and no confirmation text', () => {
    vi.stubEnv('DEV', false);

    renderSettingsRoute();

    expect(screen.queryByRole('button', { name: BUTTON_LABEL })).toBeNull();
    expect(screen.queryByText(CONFIRMATION)).toBeNull();
    expect(screen.queryByText(/Demo profile stub/i)).toBeNull();
    expect(localStorage.length).toBe(0);
    expect(document.body.textContent ?? '').not.toContain('Load demo profile');
    expect(document.body.textContent ?? '').not.toContain('coach.dev.demoProfileStub');
  });

  it.each([true, false])(
    'AC-F06-7: DEV=%s keeps one h1 Settings and the unchanged active nav link',
    (dev) => {
      vi.stubEnv('DEV', dev);

      renderSettingsRoute();

      expect(
        screen.getAllByRole('heading', { level: 1 }).map((heading) => heading.textContent),
      ).toStrictEqual(['Settings']);

      const links = screen.getAllByRole('link');
      expect(links.map((link) => link.textContent)).toStrictEqual([
        'Home',
        'Plan',
        'Reviews',
        'Settings',
      ]);
      expect(
        links
          .filter((link) => link.getAttribute('aria-current') === 'page')
          .map((link) => link.textContent),
      ).toStrictEqual(['Settings']);
      expect(screen.getByRole('main')).toBeTruthy();
    },
  );

  it('REQ-F06-6: renders the stub below the Settings placeholder text', () => {
    vi.stubEnv('DEV', true);

    render(<SettingsPage />);

    const placeholder = screen.getByText(/Settings arrive in a later phase/);
    const button = screen.getByRole('button', { name: BUTTON_LABEL });

    expect(
      placeholder.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeGreaterThan(0);
  });

  it('AC-F06-6: rendering Settings in dev and clicking produces no console.* or fetch calls', () => {
    vi.stubEnv('DEV', true);
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );

    renderSettingsRoute();
    fireEvent.click(screen.getByRole('button', { name: BUTTON_LABEL }));

    expect(fetchMock).not.toHaveBeenCalled();
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});
