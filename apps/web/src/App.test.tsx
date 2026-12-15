import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import App, { AppRoutes } from './App';

const ROUTES = [
  { path: '/', heading: 'Home', label: 'Home' },
  { path: '/plan', heading: 'Plan', label: 'Plan' },
  { path: '/reviews', heading: 'Reviews', label: 'Reviews' },
  { path: '/settings', heading: 'Settings', label: 'Settings' },
] as const;

const NAV_LABELS = ROUTES.map((route) => route.label);

function renderAt(path: string): void {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

function headingTexts(): (string | null)[] {
  return screen.getAllByRole('heading', { level: 1 }).map((heading) => heading.textContent);
}

afterEach(() => {
  cleanup();
});

describe('AppRoutes', () => {
  it.each(ROUTES)(
    'renders the $heading page at $path with only its nav link active',
    ({ path, heading, label }) => {
      renderAt(path);

      expect(headingTexts()).toStrictEqual([heading]);
      expect(screen.getByRole('main')).toBeTruthy();

      for (const route of ROUTES) {
        const link = screen.getByRole('link', { name: route.label });
        expect(link.getAttribute('aria-current')).toBe(route.label === label ? 'page' : null);
      }
    },
  );

  it('renders Not found for an unknown path and keeps the four-item navigation', () => {
    renderAt('/nope');

    expect(headingTexts()).toStrictEqual(['Not found']);
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toStrictEqual(NAV_LABELS);
    for (const link of screen.getAllByRole('link')) {
      expect(link.getAttribute('aria-current')).toBeNull();
    }
    expect(screen.getByRole('main')).toBeTruthy();
  });

  it.each([
    '/plan/',
    '/reviews/',
    '/settings/',
    '/plan/extra',
    '/plan/deep/nested',
    '/nope/deeper',
  ])('renders a single shell page for boundary path %s', (path) => {
    renderAt(path);

    const headings = headingTexts();
    expect(headings).toHaveLength(1);
    expect(['Home', 'Plan', 'Reviews', 'Settings', 'Not found']).toContain(headings[0]);
    expect(screen.getAllByRole('link')).toHaveLength(4);
    expect(screen.getByRole('main')).toBeTruthy();
  });

  it('renders every route without console output', () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );
    try {
      for (const path of ['/', '/plan', '/reviews', '/settings', '/nope']) {
        renderAt(path);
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
    expect(screen.getAllByRole('link')).toHaveLength(4);
  });
});
