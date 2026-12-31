import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { StorageAdapter } from '@coach/storage';

import App, { AppRoutes } from './App';
import type { AppServices } from './app/services';
import { UI_TRANSLATION_EN } from './ui/translation';

const ROUTES = [
  { path: '/', heading: 'Welcome back', current: 'Home' },
  { path: '/plan', heading: 'Plan', current: 'Plan' },
  { path: '/plan/update', heading: 'Update plan', current: null },
  { path: '/activity/01J000000000000000000000A1', heading: 'Activity', current: null },
  { path: '/trends', heading: 'Trends', current: 'Progress' },
  { path: '/advice', heading: 'Advice', current: null },
  { path: '/strength', heading: 'Strength', current: null },
  { path: '/fitness', heading: 'Fitness', current: null },
  { path: '/settings', heading: 'Settings', current: null },
  { path: '/onboarding', heading: 'Onboarding', current: null },
  { path: '/reviews', heading: 'Reviews', current: null },
  { path: '/nope', heading: 'Not found', current: null },
] as const;

const NAV_LINK_LABELS = [
  UI_TRANSLATION_EN.nav.home,
  UI_TRANSLATION_EN.nav.plan,
  UI_TRANSLATION_EN.nav.progress,
];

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

function nav(): HTMLElement {
  return screen.getByRole('navigation', { name: UI_TRANSLATION_EN.nav.primaryLabel });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('AppRoutes', () => {
  it.each(ROUTES)(
    'renders the $heading page at $path with one h1, one main and the five-slot dock',
    ({ path, heading }) => {
      renderAt(path);

      expect(headingTexts()).toStrictEqual([heading]);
      expect(screen.getAllByRole('main')).toHaveLength(1);
      if (path === '/onboarding') {
        expect(
          screen.queryByRole('navigation', { name: UI_TRANSLATION_EN.nav.primaryLabel }),
        ).toBeNull();
        expect(
          screen.getByRole('button', { name: UI_TRANSLATION_EN.common.backLabel }),
        ).toBeTruthy();
        expect(screen.getByText(UI_TRANSLATION_EN.nav.dashboard)).toBeTruthy();
        return;
      }
      const dock = nav();
      expect(within(dock).getAllByRole('listitem')).toHaveLength(5);
      expect(
        within(dock)
          .getAllByRole('link')
          .map((link) => link.textContent),
      ).toStrictEqual(NAV_LINK_LABELS);
      expect(
        within(dock)
          .getAllByRole('button')
          .map((button) => button.getAttribute('aria-label')),
      ).toStrictEqual([UI_TRANSLATION_EN.nav.updatePlanLabel, UI_TRANSLATION_EN.nav.moreLabel]);
    },
  );

  it.each(ROUTES)(
    'marks only the $current dock tab as aria-current="page" on $path',
    ({ path, current }) => {
      renderAt(path);
      if (path === '/onboarding') {
        expect(
          screen.queryByRole('navigation', { name: UI_TRANSLATION_EN.nav.primaryLabel }),
        ).toBeNull();
        return;
      }

      const marked = within(nav())
        .getAllByRole('link')
        .filter((link) => link.getAttribute('aria-current') === 'page');
      expect(marked.map((link) => link.textContent)).toStrictEqual(
        current === null ? [] : [current],
      );
    },
  );

  it('renders Not found with the five-slot dock for an unknown path', () => {
    renderAt('/nope');

    expect(headingTexts()).toStrictEqual(['Not found']);
    const dock = nav();
    expect(within(dock).getAllByRole('listitem')).toHaveLength(5);
    expect(
      within(dock)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toStrictEqual(NAV_LINK_LABELS);
    for (const link of within(dock).getAllByRole('link')) {
      expect(link.getAttribute('aria-current')).toBeNull();
    }
    expect(screen.getByRole('main')).toBeTruthy();
  });

  it('renders the plan-update route with an honest no-plan state', async () => {
    renderAt('/plan/update');

    expect(headingTexts()).toStrictEqual([UI_TRANSLATION_EN.planUpdate.heading]);
    expect(await screen.findByText(UI_TRANSLATION_EN.planUpdate.noPlan)).toBeTruthy();
    const onboardingLink = screen.getByRole('link', {
      name: UI_TRANSLATION_EN.planUpdate.openOnboarding,
    });
    expect(onboardingLink.getAttribute('href')).toBe('/onboarding');
  });

  it('adds the Update plan link and the updated banner on the Plan page', () => {
    render(
      <MemoryRouter initialEntries={[{ pathname: '/plan', state: { planUpdated: true } }]}>
        <AppRoutes services={services} />
      </MemoryRouter>,
    );

    const updateLink = screen.getByRole('link', {
      name: UI_TRANSLATION_EN.nav.updatePlanLabel,
    });
    expect(updateLink.getAttribute('href')).toBe('/plan/update');
    expect(screen.getByText(UI_TRANSLATION_EN.planUpdate.review.updatedBanner)).toBeTruthy();
    expect(headingTexts()).toStrictEqual(['Plan']);
  });

  it.each(['/plan/', '/settings/', '/trends/', '/plan/extra', '/plan/deep/nested', '/nope/deeper'])(
    'renders a single shell page for boundary path %s',
    (path) => {
      renderAt(path);

      const headings = headingTexts();
      expect(headings).toHaveLength(1);
      expect(headings[0]).not.toBeNull();
      expect(within(nav()).getAllByRole('listitem')).toHaveLength(5);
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

    expect(headingTexts()).toStrictEqual(['Welcome back']);
    expect(within(nav()).getAllByRole('listitem')).toHaveLength(5);
    expect(
      within(nav())
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toStrictEqual(NAV_LINK_LABELS);
  });
});
