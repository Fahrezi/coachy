import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { StorageAdapter } from '@coach/storage';

import App, { AppRoutes } from './App';
import type { AppServices } from './app/services';

const ROUTES = [
  { path: '/', heading: 'Home', current: 'Home' },
  { path: '/plan', heading: 'Plan', current: 'Plan' },
  { path: '/activity/01J000000000000000000000A1', heading: 'Activity', current: null },
  { path: '/trends', heading: 'Trends', current: 'Trends' },
  { path: '/advice', heading: 'Advice', current: 'Advice' },
  { path: '/strength', heading: 'Strength', current: 'Strength' },
  { path: '/fitness', heading: 'Fitness', current: 'Fitness' },
  { path: '/settings', heading: 'Settings', current: 'Settings' },
  { path: '/onboarding', heading: 'Onboarding', current: null },
  { path: '/reviews', heading: 'Reviews', current: null },
  { path: '/nope', heading: 'Not found', current: null },
] as const;

const NAV_LABELS = ['Home', 'Plan', 'Trends', 'Advice', 'Strength', 'Fitness', 'Settings'];

function emptyAdapter(): StorageAdapter {
  return {
    read: async () => null,
    write: async () => undefined,
    list: async () => [],
    delete: async () => undefined,
    export: async () => ({
      schemaVersion: 2,
      exportedAt: '2026-12-06T05:00:00.000Z',
      checksum: `sha256:${'0'.repeat(64)}`,
      collections: {},
    }),
    import: async () => ({ added: 0, updated: 0, deleted: 0, skipped: 0 }),
    onChange: () => () => undefined,
  } as unknown as StorageAdapter;
}

const services: AppServices = {
  adapter: emptyAdapter(),
  now: () => '2026-12-06T05:00:00.000Z',
  timeZone: 'Asia/Jakarta',
};

function renderAt(path: string): void {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes services={services} />
    </MemoryRouter>,
  );
}

function headingTexts(): (string | null)[] {
  return screen.getAllByRole('heading', { level: 1 }).map((heading) => heading.textContent);
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('AppRoutes', () => {
  it.each(ROUTES)(
    'renders the $heading page at $path with exactly one h1 and one main',
    ({ path, heading }) => {
      renderAt(path);

      expect(headingTexts()).toStrictEqual([heading]);
      expect(screen.getAllByRole('main')).toHaveLength(1);
      expect(screen.getAllByRole('link').map((link) => link.textContent)).toStrictEqual(NAV_LABELS);
    },
  );

  it.each(ROUTES)(
    'marks only the $current nav link as aria-current="page" on $path',
    ({ path, current }) => {
      renderAt(path);

      const marked = screen
        .getAllByRole('link')
        .filter((link) => link.getAttribute('aria-current') === 'page');
      expect(marked.map((link) => link.textContent)).toStrictEqual(
        current === null ? [] : [current],
      );
    },
  );

  it('renders Not found with the seven-item navigation for an unknown path', () => {
    renderAt('/nope');

    expect(headingTexts()).toStrictEqual(['Not found']);
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toStrictEqual(NAV_LABELS);
    for (const link of screen.getAllByRole('link')) {
      expect(link.getAttribute('aria-current')).toBeNull();
    }
    expect(screen.getByRole('main')).toBeTruthy();
  });

  it.each(['/plan/', '/settings/', '/trends/', '/plan/extra', '/plan/deep/nested', '/nope/deeper'])(
    'renders a single shell page for boundary path %s',
    (path) => {
      renderAt(path);

      const headings = headingTexts();
      expect(headings).toHaveLength(1);
      expect(headings[0]).not.toBeNull();
      expect(screen.getAllByRole('link')).toHaveLength(7);
      expect(screen.getAllByRole('main')).toHaveLength(1);
    },
  );

  it('renders every route without console output', () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );
    try {
      for (const route of ROUTES) {
        renderAt(route.path);
        cleanup();
      }
      for (const spy of spies) {
        expect(spy).not.toHaveBeenCalled();
      }
    } finally {
      for (const spy of spies) {
        spy.mockRestore();
      }
    }
  });

  it('default-exports App with the router in place', () => {
    render(<App />);

    expect(headingTexts()).toStrictEqual(['Home']);
    expect(screen.getAllByRole('link')).toHaveLength(7);
  });
});
