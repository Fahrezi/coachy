import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppRoutes } from '../App';
import type { PersistResult } from '../storage/persist';
import SettingsPage from './SettingsPage';

// The real helper is exercised in `../storage/persist.test.ts`; here it is a
// controllable double so every outcome of the matrix can be rendered.
const { persistMock } = vi.hoisted(() => ({
  persistMock: vi.fn<() => Promise<PersistResult>>(),
}));

vi.mock('../storage/persist', () => ({ requestPersistentStorage: persistMock }));

const MARKER_KEY = 'coach.dev.demoProfileStub';
const BUTTON_LABEL = 'Load demo profile';
const CONFIRMATION = 'Demo profile stub loaded — placeholder only, no training data';
const DENIED_MESSAGE =
  'Storage permission was denied. Your data stays on this device, but the browser may clear it.';

function renderSettingsRoute(): void {
  render(
    <MemoryRouter initialEntries={['/settings']}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  persistMock.mockReset();
  // jsdom has no `navigator.storage`, so this is also the real-helper outcome.
  persistMock.mockResolvedValue('unavailable');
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

describe('SettingsPage persistent-storage banner (F02)', () => {
  it('AC-F02-9: renders exactly one role=status region with the fixed text when denied', async () => {
    persistMock.mockResolvedValue('denied');

    renderSettingsRoute();

    const status = await screen.findByRole('status');
    expect(status.tagName).toBe('P');
    expect(status.textContent).toBe(DENIED_MESSAGE);
    expect(screen.getAllByRole('status')).toHaveLength(1);
    // The pre-existing contract is intact next to the banner.
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toStrictEqual([
      'Settings',
    ]);
    expect(screen.getByText(/Settings arrive in a later phase/)).toBeTruthy();
  });

  it.each<PersistResult>(['granted', 'unavailable'])(
    'AC-F02-9: renders nothing at all when the result is %s',
    async (result) => {
      persistMock.mockResolvedValue(result);

      renderSettingsRoute();

      await persistMock.mock.results[0]?.value;
      expect(screen.queryByRole('status')).toBeNull();
      expect(document.body.textContent ?? '').not.toContain(DENIED_MESSAGE);
      expect(document.body.textContent ?? '').not.toContain('Storage permission');
    },
  );

  it('AC-F02-9: an unexpected result value (never produced by the helper) renders nothing', async () => {
    persistMock.mockResolvedValue('bogus' as PersistResult);

    renderSettingsRoute();

    await persistMock.mock.results[0]?.value;
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('AC-F02-10: with no navigator.storage (jsdom real helper) the page renders nothing extra', async () => {
    persistMock.mockReset();
    const { requestPersistentStorage } =
      await vi.importActual<typeof import('../storage/persist')>('../storage/persist');
    persistMock.mockImplementation(requestPersistentStorage);

    renderSettingsRoute();

    await persistMock.mock.results[0]?.value;
    expect(await requestPersistentStorage()).toBe('unavailable');
    expect(screen.queryByRole('status')).toBeNull();
    expect(document.body.textContent ?? '').not.toContain('Storage permission');
  });

  it('AC-F02-9: requests persistence exactly once per mount, including across re-renders', async () => {
    vi.stubEnv('DEV', true);
    persistMock.mockResolvedValue('denied');

    const { rerender } = render(<SettingsPage />);
    await screen.findByRole('status');
    // A stub click re-renders the page; a second local state change must not
    // trigger another request.
    fireEvent.click(screen.getByRole('button', { name: BUTTON_LABEL }));
    rerender(<SettingsPage />);
    rerender(<SettingsPage />);

    expect(persistMock).toHaveBeenCalledTimes(1);
    expect(persistMock.mock.calls).toStrictEqual([[]]);
  });

  it('AC-F02-9: the denied path makes no network call and logs nothing', async () => {
    persistMock.mockResolvedValue('denied');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );

    renderSettingsRoute();
    await screen.findByRole('status');

    expect(fetchMock).not.toHaveBeenCalled();
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});
