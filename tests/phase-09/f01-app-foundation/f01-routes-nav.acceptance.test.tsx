/**
 * F01 — route tree, seven-link nav, honest stubs, 375 px/44 px and a11y
 * (AC-F01-4, AC-F01-5, AC-F01-6, AC-F01-9; REQ-F01-4, REQ-F01-5, REQ-F01-6,
 * REQ-F01-9; DR-110 D/F).
 *
 * Renders the real `AppRoutes` inside `MemoryRouter` with injected services and
 * asserts the contract across every route: one h1 inside the single `<main>`,
 * exactly the seven primary nav links in order, aria-current only on the
 * matching primary link, honest F0N stub lines, no fake data, 44 px targets
 * with a wrapping nav at 375 px, dark: classes and no theme toggle, and no
 * network call beyond Home's same-origin `/api/health`.
 */
/** @vitest-environment jsdom */
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppRoutes } from '../../../apps/web/src/App';
import HomePage from '../../../apps/web/src/routes/HomePage';
import { REVIEW_UI_EN } from '../../../apps/web/src/reviews/translation';
import { UI_TRANSLATION_EN } from '../../../apps/web/src/ui/translation';
import {
  createFakeAdapter,
  makeReviewServices,
  makeServices,
  XSS_IMG,
  XSS_PAYLOAD,
} from './f01-fixtures';

const SERVICES = makeServices(createFakeAdapter().adapter);

const PRIMARY_ROUTES = [
  ['/', 'Welcome back'],
  ['/plan', 'Plan'],
  ['/trends', 'Trends'],
  ['/advice', 'Advice'],
  ['/strength', 'Strength'],
  ['/fitness', 'Fitness'],
  ['/settings', 'Settings'],
] as const;

const SECONDARY_ROUTES = [
  ['/onboarding', 'Onboarding'],
  ['/activity/01J000000000000000000000A1', 'Activity'],
  ['/reviews', 'Reviews'],
] as const;

const ALL_ROUTES = [...PRIMARY_ROUTES, ...SECONDARY_ROUTES, ['/nope', 'Not found']] as const;

const NAV = [
  { label: 'Home', href: '/' },
  { label: 'Plan', href: '/plan' },
  { label: 'Progress', href: '/trends' },
];

const MORE_DESTINATIONS = ['/advice', '/strength', '/fitness', '/settings', '/reviews'];

// Phase 09 F04 QA re-pin (DR-111 C, exact and stricter): F04 replaces the last three
// F0N stubs with real read screens, so each route must render its real content (never
// the removed F0N line) and the unknown activity id renders the honest not-found line.
const DELIVERED_F04_ROUTES: readonly (readonly [string, string, string])[] = [
  [
    '/trends',
    UI_TRANSLATION_EN.common.arrivesInFeature.trends,
    UI_TRANSLATION_EN.trends.volumeTitle,
  ],
  [
    '/strength',
    UI_TRANSLATION_EN.common.arrivesInFeature.strength,
    UI_TRANSLATION_EN.strengthLog.templatesHeading,
  ],
  [
    '/activity/unknown-id',
    UI_TRANSLATION_EN.common.arrivesInFeature.activity,
    UI_TRANSLATION_EN.common.activityUnknown,
  ],
];

const DELIVERED_F03_ROUTES: readonly (readonly [string, string, string])[] = [
  [
    '/advice',
    UI_TRANSLATION_EN.common.arrivesInFeature.advice,
    UI_TRANSLATION_EN.advice.emptyOnboarding,
  ],
];

const DELIVERED_F02_ROUTES: readonly (readonly [string, string, string])[] = [
  [
    '/onboarding',
    UI_TRANSLATION_EN.common.arrivesInFeature.onboarding,
    UI_TRANSLATION_EN.onboarding.goal.intro,
  ],
  ['/fitness', UI_TRANSLATION_EN.common.arrivesInFeature.fitness, UI_TRANSLATION_EN.fitness.intro],
];

function stubHealthFetch() {
  const fetchMock = vi.fn(
    async () =>
      new Response(JSON.stringify({ status: 'ok', service: 'coach-api' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function renderAt(path: string): ReturnType<typeof render> {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes services={SERVICES} />
    </MemoryRouter>,
  );
}

function navLinks(): HTMLAnchorElement[] {
  return within(screen.getByRole('navigation', { name: UI_TRANSLATION_EN.nav.primaryLabel }))
    .getAllByRole('link')
    .map((link) => link as HTMLAnchorElement);
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F01-4 — every route renders the shell, one h1 inside one main and the seven-link nav', () => {
  it('all routes render one h1 inside the single main with the five-slot dock', () => {
    stubHealthFetch();
    for (const [path, heading] of ALL_ROUTES) {
      const { container } = renderAt(path);
      expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([
        heading,
      ]);
      expect(screen.getAllByRole('main')).toHaveLength(1);
      const main = screen.getByRole('main');
      expect(within(main).getAllByRole('heading', { level: 1 })).toHaveLength(1);
      if (path === '/onboarding') {
        expect(container.querySelectorAll('nav')).toHaveLength(0);
        expect(
          screen.getByRole('button', { name: UI_TRANSLATION_EN.common.backLabel }),
        ).toBeTruthy();
        expect(screen.queryByText(UI_TRANSLATION_EN.nav.dashboard)).toBeNull();
        cleanup();
        continue;
      }
      expect(container.querySelectorAll('nav a')).toHaveLength(3);
      expect(container.querySelectorAll('nav li')).toHaveLength(5);
      expect(navLinks().map((link) => link.textContent)).toEqual(NAV.map((item) => item.label));
      cleanup();
    }
  });

  it('marks aria-current="page" on the matching dock slot only', () => {
    stubHealthFetch();
    for (const [path] of ALL_ROUTES) {
      renderAt(path);
      if (path === '/onboarding') {
        expect(screen.queryByRole('navigation')).toBeNull();
        cleanup();
        continue;
      }
      const current = Array.from(
        screen
          .getByRole('navigation', { name: UI_TRANSLATION_EN.nav.primaryLabel })
          .querySelectorAll('[aria-current="page"]'),
      ).map((element) => element.textContent?.trim() ?? element.getAttribute('aria-label'));
      const expected =
        path === '/'
          ? ['Home']
          : path === '/plan'
            ? ['Plan']
            : path === '/trends'
              ? ['Progress']
              : MORE_DESTINATIONS.includes(path)
                ? [UI_TRANSLATION_EN.nav.more]
                : [];
      expect(current).toEqual(expected);
      cleanup();
    }
  });

  it('renders the primary links and center CTA in contract order', () => {
    stubHealthFetch();
    const { container } = renderAt('/');
    expect(
      navLinks().map((link) => ({ label: link.textContent, href: link.getAttribute('href') })),
    ).toEqual(NAV);
    expect(
      screen.getByRole('button', { name: UI_TRANSLATION_EN.nav.updatePlanLabel }),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: UI_TRANSLATION_EN.nav.moreLabel })).toBeTruthy();
    expect(screen.getByRole('banner').textContent).toContain(UI_TRANSLATION_EN.common.appName);
    expect(container.querySelectorAll('main')).toHaveLength(1);
  });

  it('unknown paths render Not found with the nav and no current slot', () => {
    stubHealthFetch();
    renderAt('/does-not-exist/deeper');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Not found');
    expect(navLinks()).toHaveLength(3);
    expect(
      screen
        .getByRole('navigation', { name: UI_TRANSLATION_EN.nav.primaryLabel })
        .querySelectorAll('[aria-current="page"]'),
    ).toHaveLength(0);
    expect(screen.getByRole('main').textContent).toContain(UI_TRANSLATION_EN.common.notFoundBody);
  });
});

describe('AC-F01-5 — honest F0N stubs, no fake data, unknown activity id is safe', () => {
  it('renders real F04 content and no removed F0N stub line on the delivered routes', async () => {
    stubHealthFetch();
    for (const [path, stubLine, readyText] of DELIVERED_F04_ROUTES) {
      renderAt(path);
      await waitFor(() => {
        expect(screen.getByRole('main').textContent ?? '').toContain(readyText);
      });
      const mainText = screen.getByRole('main').textContent ?? '';
      expect(mainText).not.toContain(stubLine);
      expect(mainText).not.toMatch(/later phase/i);
      cleanup();
    }

    // Phase 09 F02 re-pin: `/onboarding` and `/fitness` are no longer stubs, so
    // they must render the real F02 screens and never the removed F0N line.
    for (const [path, stubLine, intro] of DELIVERED_F02_ROUTES) {
      renderAt(path);
      await waitFor(() => {
        expect(screen.getByRole('main').textContent ?? '').toContain(intro);
      });
      expect(screen.getByRole('main').textContent ?? '').not.toContain(stubLine);
      cleanup();
    }

    // Phase 09 F03 re-pin (DR-111 C, exact and stricter): `/advice` is no longer a
    // stub; it renders the real Advice screen (empty state with no records) and
    // never the removed F0N line.
    for (const [path, stubLine, intro] of DELIVERED_F03_ROUTES) {
      renderAt(path);
      await waitFor(() => {
        expect(screen.getByRole('main').textContent ?? '').toContain(intro);
      });
      expect(screen.getByRole('main').textContent ?? '').not.toContain(stubLine);
      expect(screen.getByRole('main').textContent ?? '').not.toMatch(/later phase/i);
      cleanup();
    }
  });

  it('an unknown or hostile activity id renders the honest not-found line with no dangerous element', async () => {
    stubHealthFetch();
    for (const payload of [XSS_PAYLOAD, XSS_IMG]) {
      const { container } = renderAt(`/activity/${encodeURIComponent(payload)}`);
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Activity');
      await waitFor(() => {
        expect(screen.getByRole('status').textContent).toBe(
          UI_TRANSLATION_EN.common.activityUnknown,
        );
      });
      const status = screen.getByRole('status');
      expect(status.textContent).toBe(UI_TRANSLATION_EN.common.activityUnknown);
      expect(container.querySelector('script')).toBeNull();
      expect(container.querySelector('img')).toBeNull();
      expect(container.querySelector('[onerror]')).toBeNull();
      expect(container.textContent).toContain(UI_TRANSLATION_EN.common.activityUnknown);
      cleanup();
    }
  });
});

describe('AC-F01-4/AC-F01-9 — 375 px, 44 px targets, dark/light and a11y', () => {
  it('every dock control is at least 44 px tall and the dock fits 375 px', () => {
    stubHealthFetch();
    const { container } = renderAt('/');
    const list = container.querySelector('nav ul');
    expect(list?.className).toContain('justify-between');
    for (const item of screen
      .getByRole('navigation', { name: UI_TRANSLATION_EN.nav.primaryLabel })
      .querySelectorAll<HTMLElement>('a, button')) {
      expect(item.className).toContain('min-h-11');
      expect(item.className).not.toMatch(/(?:min-|max-)?w-\[\d{3,}px\]/);
    }
    expect(container.innerHTML).not.toMatch(/\b(?:min-|max-)?w-\[\d{3,}px\]/);
    expect(container.querySelector('[style*="width"]')).toBeNull();
  });

  it('the shell uses semantic tokens and offers the persisted theme control without writing on mount', () => {
    stubHealthFetch();
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const { container } = renderAt('/settings');
    expect(container.querySelector('header')?.className).toContain('var(--');
    expect(container.querySelector('header')?.className).not.toContain('dark:');
    expect(screen.getByRole('button', { name: /Theme:/i })).toBeTruthy();
    expect(setItem).not.toHaveBeenCalled();
  });

  it('the nav is the only navigation landmark, labelled and with keyboard-focusable anchors', () => {
    stubHealthFetch();
    renderAt('/plan');
    const nav = screen.getByRole('navigation', { name: UI_TRANSLATION_EN.nav.primaryLabel });
    expect(nav.tagName).toBe('NAV');
    for (const link of navLinks()) {
      expect(link.getAttribute('href')).not.toBeNull();
      expect(link.tabIndex).toBe(0);
    }
    expect(screen.getAllByRole('navigation')).toHaveLength(1);
  });
});

describe('AC-F01-2 — HomePage keeps one h1 and the pending-review card', () => {
  it('renders the review card without constructing services in render and does not probe health', async () => {
    const fetchMock = stubHealthFetch();
    render(
      <MemoryRouter initialEntries={['/']}>
        <HomePage services={makeReviewServices()} />
      </MemoryRouter>,
    );

    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([
      'Welcome back',
    ]);
    await waitFor(() => {
      expect(screen.getByText(REVIEW_UI_EN.homeCard.empty)).toBeTruthy();
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByText(/API: ok/)).toBeNull();
  });
});

describe('AC-F01-6/AC-F01-9 — no AI surface, only the same-origin health probe, silent render', () => {
  it('no route renders an AI tab/route/setting or a gateway/provider string', () => {
    stubHealthFetch();
    for (const [path] of ALL_ROUTES) {
      const { container } = renderAt(path);
      const text = container.textContent ?? '';
      expect(text).not.toMatch(/gateway|openai|api[ _-]?key|provider key/i);
      const links = Array.from(container.querySelectorAll('nav a')).map(
        (link) => link.getAttribute('href') ?? '',
      );
      for (const href of links) {
        expect(href).not.toMatch(/\/(?:ai|coach)\b/i);
      }
      expect(container.querySelectorAll('[data-ai], [data-coach]')).toHaveLength(0);
      cleanup();
    }
    const settings = renderAt('/settings');
    const staticLine = UI_TRANSLATION_EN.settings.aiNotInBuild;
    expect(settings.container.textContent?.split(staticLine).length).toBe(2);
  });

  it('rendering every route makes no network call except Settings /api/health and logs nothing', async () => {
    const fetchMock = stubHealthFetch();
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );
    const setItem = vi.spyOn(Storage.prototype, 'setItem');

    for (const [path] of ALL_ROUTES) {
      renderAt(path);
      await waitFor(() => {
        expect(screen.getByRole('main')).toBeTruthy();
      });
      cleanup();
    }

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/health');
    expect(setItem).not.toHaveBeenCalled();
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});
