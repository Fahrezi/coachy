import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Link, MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';

import { UI_TRANSLATION_EN } from '../ui/translation';
import { AppShell } from './AppShell';

const NAV = UI_TRANSLATION_EN.nav;

const TAB_LINKS = [
  { label: NAV.home, href: '/' },
  { label: NAV.plan, href: '/plan' },
  { label: NAV.progress, href: '/trends' },
] as const;

const MORE_LINKS = [
  { label: NAV.strength, href: '/strength' },
  { label: NAV.advice, href: '/advice' },
  { label: NAV.fitness, href: '/fitness' },
  { label: NAV.settings, href: '/settings' },
  { label: NAV.reviews, href: '/reviews' },
] as const;

function LocationEcho(): React.ReactElement {
  const location = useLocation();

  return <output data-testid="location">{location.pathname}</output>;
}

function RouteHeading(): React.ReactElement {
  const location = useLocation();

  return <h1>{location.pathname === '/plan' ? 'Plan' : 'Home'}</h1>;
}

function renderShell(path = '/'): void {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppShell>
        <p>placeholder page content</p>
        <LocationEcho />
      </AppShell>
    </MemoryRouter>,
  );
}

function navElement(): HTMLElement {
  return screen.getByRole('navigation', { name: NAV.primaryLabel });
}

afterEach(() => {
  cleanup();
});

describe('AppShell', () => {
  it('renders the app name and the running-terms help button in the header', () => {
    renderShell('/');

    const header = screen.getByRole('banner');
    expect(within(header).getByText('Coachy')).toBeTruthy();
    expect(within(header).queryAllByRole('link')).toHaveLength(0);
    const help = within(header).getByRole('button', { name: NAV.helpLabel });
    expect(help.getAttribute('aria-haspopup')).toBe('dialog');
    expect(help.getAttribute('aria-expanded')).toBe('false');
    expect(help.className).toContain('min-h-11');
    expect(help.className).toContain('min-w-11');
    expect(help.className).toContain('focus-visible:outline-2');
  });

  it('opens the running-terms guide from the header and closes it again', async () => {
    renderShell('/');

    fireEvent.click(
      within(screen.getByRole('banner')).getByRole('button', { name: NAV.helpLabel }),
    );

    const guide = await screen.findByRole('dialog', { name: NAV.helpTitle });
    expect(within(guide).getByText(NAV.helpDescription)).toBeTruthy();
    expect(within(guide).getByText('VDOT')).toBeTruthy();
    expect(within(guide).getByText('RPE')).toBeTruthy();
    expect(within(guide).getByText('Easy pace')).toBeTruthy();

    fireEvent.click(within(guide).getByRole('button', { name: 'Close' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  it('renders exactly five bottom-nav slots: three tab links, the center CTA and More', () => {
    renderShell('/');

    const nav = navElement();
    const items = within(nav).getAllByRole('listitem');
    expect(items).toHaveLength(5);
    expect(within(nav).getAllByRole('link')).toHaveLength(3);
    expect(within(nav).getAllByRole('button')).toHaveLength(2);
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => ({ label: link.textContent, href: link.getAttribute('href') })),
    ).toStrictEqual(TAB_LINKS.map((item) => ({ label: item.label, href: item.href })));
    expect(items[2]?.querySelector('button')?.getAttribute('aria-label')).toBe(NAV.updatePlanLabel);
    expect(items[4]?.querySelector('button')?.getAttribute('aria-label')).toBe(NAV.moreLabel);
  });

  it('renders every nav icon as decorative beside a visible text label', () => {
    renderShell('/');

    const nav = navElement();
    for (const slot of within(nav).getAllByRole('listitem')) {
      const icon = slot.querySelector('svg');
      expect(icon).toBeTruthy();
      expect(icon?.getAttribute('aria-hidden')).toBe('true');
      expect(slot.textContent?.trim().length).toBeGreaterThan(0);
    }
  });

  it('renders children inside <main>', () => {
    renderShell('/');

    const main = screen.getByRole('main');
    expect(within(main).getByText('placeholder page content')).toBeTruthy();
    expect(main.tagName).toBe('MAIN');
  });

  it.each(TAB_LINKS)(
    'marks only the $label tab as aria-current="page" on $href',
    ({ href, label }) => {
      renderShell(href);

      for (const expected of TAB_LINKS) {
        const link = within(navElement()).getByRole('link', { name: expected.label });
        expect(link.getAttribute('aria-current')).toBe(expected.label === label ? 'page' : null);
      }
    },
  );

  it.each([
    { path: '/plan/', label: NAV.plan },
    { path: '/trends/', label: NAV.progress },
    { path: '/PLAN', label: NAV.plan },
    { path: '/Trends', label: NAV.progress },
  ])('keeps the $label tab current on the $path variant', ({ path, label }) => {
    renderShell(path);

    for (const expected of TAB_LINKS) {
      const link = within(navElement()).getByRole('link', { name: expected.label });
      expect(link.getAttribute('aria-current')).toBe(expected.label === label ? 'page' : null);
    }
  });

  it.each([
    '/nope',
    '/nope/deeper',
    '/plan/extra',
    '/plan/deep/nested',
    '/trends/extra',
    '/settings/',
    '/settings/deeper',
    '/advice',
    '/strength',
    '/fitness',
    '/reviews',
    '/activity/01J000000000000000000000A1',
  ])('leaves every bottom-nav tab inactive on non-tab path %s', (path) => {
    renderShell(path);

    for (const expected of TAB_LINKS) {
      const link = within(navElement()).getByRole('link', { name: expected.label });
      expect(link.getAttribute('aria-current')).toBeNull();
      expect(link.className).toContain('text-[var(--muted-foreground)]');
      expect(link.className).not.toContain('bg-[var(--color-primary-soft)]');
    }
  });

  it('styles only the current tab with the primary-soft surface and keeps inactive tabs muted', () => {
    renderShell('/plan');

    for (const expected of TAB_LINKS) {
      const link = within(navElement()).getByRole('link', { name: expected.label });
      const active = expected.label === NAV.plan;

      expect(link.className.includes('bg-[var(--color-primary-soft)]')).toBe(active);
      expect(link.className.includes('text-[var(--primary)]')).toBe(active);
      expect(link.className.includes('text-[var(--muted-foreground)]')).toBe(!active);
    }
  });

  it('navigates to /plan/update from the center CTA and marks it on the update page', async () => {
    renderShell('/');

    const nav = navElement();
    const updateButton = within(nav).getByRole('button', { name: NAV.updatePlanLabel });
    expect(updateButton.getAttribute('type')).toBe('button');
    expect(updateButton.getAttribute('data-current')).toBeNull();
    expect(updateButton.textContent).toContain(NAV.updatePlan);

    fireEvent.click(updateButton);

    await waitFor(() => {
      expect(screen.getByTestId('location').textContent).toBe('/plan/update');
    });
    expect(updateButton.getAttribute('data-current')).toBe('true');
    expect(updateButton.className).toContain('bg-[var(--color-primary-soft)]');
    expect(updateButton.className).toContain('text-[var(--primary)]');
  });

  it('opens the More sheet with the secondary destinations and closes it again', async () => {
    renderShell('/');

    const moreButton = within(navElement()).getByRole('button', { name: NAV.moreLabel });
    expect(moreButton.getAttribute('aria-haspopup')).toBe('dialog');
    expect(moreButton.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(moreButton);

    const dialog = await screen.findByRole('dialog', { name: NAV.moreTitle });
    expect(within(dialog).getByText(NAV.moreDescription)).toBeTruthy();
    expect(
      within(dialog)
        .getAllByRole('link')
        .map((link) => ({ label: link.textContent, href: link.getAttribute('href') })),
    ).toStrictEqual(MORE_LINKS.map((item) => ({ label: item.label, href: item.href })));
    expect(within(dialog).getByRole('button', { name: NAV.help })).toBeTruthy();
    expect(moreButton.getAttribute('aria-expanded')).toBe('true');

    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(moreButton.getAttribute('aria-expanded')).toBe('false');
  });

  it('opens the running-terms guide from the More sheet', async () => {
    renderShell('/');

    fireEvent.click(within(navElement()).getByRole('button', { name: NAV.moreLabel }));
    const more = await screen.findByRole('dialog', { name: NAV.moreTitle });
    fireEvent.click(within(more).getByRole('button', { name: NAV.help }));

    const guide = await screen.findByRole('dialog', { name: NAV.helpTitle });
    expect(within(guide).getByText('VDOT')).toBeTruthy();
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: NAV.moreTitle })).toBeNull();
    });
  });

  it.each(['/strength', '/advice', '/fitness', '/settings', '/reviews'])(
    'marks the More slot current on its destination %s without activating a tab link',
    (path) => {
      renderShell(path);

      const more = within(navElement()).getByRole('button', { name: NAV.moreLabel });
      expect(more.getAttribute('aria-current')).toBe('page');
      expect(more.className).toContain('bg-[var(--color-primary-soft)]');
      for (const link of within(navElement()).getAllByRole('link')) {
        expect(link.getAttribute('aria-current')).toBeNull();
      }
    },
  );

  it('shows the active More destination inside the sheet with an icon', async () => {
    renderShell('/fitness');

    fireEvent.click(within(navElement()).getByRole('button', { name: NAV.moreLabel }));
    const dialog = await screen.findByRole('dialog', { name: NAV.moreTitle });
    const active = within(dialog).getByRole('link', { name: NAV.fitness });
    expect(active.getAttribute('aria-current')).toBe('page');
    expect(active.className).toContain('bg-[var(--accent)]');
    for (const link of within(dialog).getAllByRole('link')) {
      const icon = link.querySelector('svg');
      expect(icon?.getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('offers the theme control in the header beside Help', () => {
    renderShell('/');

    const header = screen.getByRole('banner');
    const theme = within(header).getByRole('button', { name: /^Theme: / });
    expect(theme.getAttribute('aria-haspopup')).toBe('dialog');
    expect(theme.className).toContain('min-h-11');
    expect(theme.className).toContain('min-w-11');
  });

  it('gives every bottom-nav link and button a 44 px target and a visible focus outline', () => {
    renderShell('/');

    const nav = navElement();
    for (const control of [
      ...within(nav).getAllByRole('link'),
      ...within(nav).getAllByRole('button'),
    ]) {
      expect(control.className).toContain('min-h-11');
      expect(control.className).toContain('min-w-11');
      expect(control.className).toContain('focus-visible:outline-2');
    }
  });

  it('adds a skip link, updates the page title and moves focus to main on route changes', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell>
          <RouteHeading />
          <Link to="/plan">Go to plan</Link>
          <LocationEcho />
        </AppShell>
      </MemoryRouter>,
    );

    const skip = screen.getByRole('link', { name: UI_TRANSLATION_EN.common.skipToContent });
    expect(skip.getAttribute('href')).toBe('#main-content');
    const main = screen.getByRole('main');
    expect(main.getAttribute('id')).toBe('main-content');
    expect(main.tabIndex).toBe(-1);
    await waitFor(() => {
      expect(document.title).toBe('Home — Coachy');
    });

    fireEvent.click(screen.getByRole('link', { name: 'Go to plan' }));

    await waitFor(() => {
      expect(screen.getByTestId('location').textContent).toBe('/plan');
      expect(document.title).toBe('Plan — Coachy');
    });
    expect(document.activeElement).toBe(screen.getByRole('main'));
  });

  it('uses Dusk tokens, keeps the container centered and has no fixed wide layout', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell>
          <p>content</p>
        </AppShell>
      </MemoryRouter>,
    );

    const root = container.querySelector('div');
    expect(root?.className).toContain('bg-[var(--background)]');
    expect(root?.className).toContain('text-[var(--foreground)]');
    expect(screen.getByRole('main').className).toContain('max-w-3xl');
    expect(container.innerHTML).not.toMatch(/\b(?:min-|max-)?w-\[\d{3,}px\]/);
    expect(container.innerHTML).not.toMatch(/bg-orange-50|bg-slate-900|text-slate-700/);
  });
});
