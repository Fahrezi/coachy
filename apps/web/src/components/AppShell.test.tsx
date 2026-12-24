import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';

import { UI_TRANSLATION_EN } from '../ui/translation';
import { AppShell } from './AppShell';

const EXPECTED_LINKS = [
  { label: UI_TRANSLATION_EN.nav.home, href: '/' },
  { label: UI_TRANSLATION_EN.nav.plan, href: '/plan' },
  { label: UI_TRANSLATION_EN.nav.trends, href: '/trends' },
  { label: UI_TRANSLATION_EN.nav.advice, href: '/advice' },
  { label: UI_TRANSLATION_EN.nav.strength, href: '/strength' },
  { label: UI_TRANSLATION_EN.nav.fitness, href: '/fitness' },
  { label: UI_TRANSLATION_EN.nav.settings, href: '/settings' },
] as const;

function renderShell(path: string): void {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppShell>
        <p>placeholder page content</p>
      </AppShell>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
});

describe('AppShell', () => {
  it('renders the app name in a header without extra links', () => {
    renderShell('/');

    const header = screen.getByRole('banner');
    expect(within(header).getByText('Running Coach')).toBeTruthy();
    expect(within(header).queryAllByRole('link')).toHaveLength(0);
  });

  it('renders exactly the seven primary nav links in the contract order', () => {
    renderShell('/');

    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.textContent)).toStrictEqual(
      EXPECTED_LINKS.map((link) => link.label),
    );
    expect(links.map((link) => link.getAttribute('href'))).toStrictEqual(
      EXPECTED_LINKS.map((link) => link.href),
    );

    const nav = screen.getByRole('navigation', { name: UI_TRANSLATION_EN.nav.primaryLabel });
    expect(within(nav).getAllByRole('link')).toHaveLength(7);
  });

  it('renders children inside <main>', () => {
    renderShell('/');

    const main = screen.getByRole('main');
    expect(within(main).getByText('placeholder page content')).toBeTruthy();
    expect(main.tagName).toBe('MAIN');
  });

  it.each(EXPECTED_LINKS)(
    'marks only the $label link as aria-current="page" on $href',
    ({ href, label }) => {
      renderShell(href);

      for (const expected of EXPECTED_LINKS) {
        const link = screen.getByRole('link', { name: expected.label });
        expect(link.getAttribute('aria-current')).toBe(expected.label === label ? 'page' : null);
      }
    },
  );

  it('keeps Home inactive on a nested route', () => {
    renderShell('/plan');

    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('aria-current')).toBeNull();
    expect(screen.getByRole('link', { name: 'Plan' }).getAttribute('aria-current')).toBe('page');
  });

  it.each(EXPECTED_LINKS)('styles only the $label link as active on $href', ({ href, label }) => {
    renderShell(href);

    for (const expected of EXPECTED_LINKS) {
      const link = screen.getByRole('link', { name: expected.label });
      expect(link.className.includes('bg-slate-900 text-white')).toBe(expected.label === label);
      expect(link.className.includes('text-slate-700')).toBe(expected.label !== label);
    }
  });

  it.each([
    { path: '/plan/', label: 'Plan' },
    { path: '/trends/', label: 'Trends' },
    { path: '/settings/', label: 'Settings' },
    { path: '/PLAN', label: 'Plan' },
    { path: '/Trends', label: 'Trends' },
    { path: '/SETTINGS', label: 'Settings' },
  ])('keeps the $label link current on the $path variant', ({ path, label }) => {
    renderShell(path);

    for (const expected of EXPECTED_LINKS) {
      const link = screen.getByRole('link', { name: expected.label });
      expect(link.getAttribute('aria-current')).toBe(expected.label === label ? 'page' : null);
      expect(link.className.includes('bg-slate-900 text-white')).toBe(expected.label === label);
    }
  });

  it.each([
    '/nope',
    '/nope/deeper',
    '/plan/extra',
    '/plan/deep/nested',
    '/trends/extra',
    '/settings/deeper',
    '/onboarding',
    '/activity/01J000000000000000000000A1',
    '/reviews',
  ])('leaves every primary link inactive on non-primary path %s', (path) => {
    renderShell(path);

    for (const expected of EXPECTED_LINKS) {
      const link = screen.getByRole('link', { name: expected.label });
      expect(link.getAttribute('aria-current')).toBeNull();
      expect(link.className).not.toContain('bg-slate-900');
      expect(link.className).toContain('text-slate-700');
    }
  });

  it('gives every nav link a minimum 44 px tap target and wraps at 375 px', () => {
    renderShell('/');

    const nav = screen.getByRole('navigation');
    expect(nav.querySelector('ul')?.className).toContain('flex-wrap');
    for (const link of screen.getAllByRole('link')) {
      expect(link.className).toContain('min-h-11');
    }
  });

  it('uses dark: classes and no fixed widths above 320 px', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell>
          <p>content</p>
        </AppShell>
      </MemoryRouter>,
    );

    expect(container.querySelector('div')?.className).toContain('dark:');
    expect(container.innerHTML).not.toMatch(/\b(?:min-|max-)?w-\[\d{3,}px\]/);
  });
});
