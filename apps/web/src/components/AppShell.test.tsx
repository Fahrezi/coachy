import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';

import { AppShell } from './AppShell';

const EXPECTED_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Plan', href: '/plan' },
  { label: 'Reviews', href: '/reviews' },
  { label: 'Settings', href: '/settings' },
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

  it('renders exactly four nav links with the contract labels and hrefs', () => {
    renderShell('/');

    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.textContent)).toStrictEqual(
      EXPECTED_LINKS.map((link) => link.label),
    );
    expect(links.map((link) => link.getAttribute('href'))).toStrictEqual(
      EXPECTED_LINKS.map((link) => link.href),
    );

    const nav = screen.getByRole('navigation');
    expect(within(nav).getAllByRole('link')).toHaveLength(4);
  });

  it('renders children inside <main>', () => {
    renderShell('/');

    const main = screen.getByRole('main');
    expect(within(main).getByText('placeholder page content')).toBeTruthy();
    expect(main.tagName).toBe('MAIN');
  });

  it.each([
    { path: '/', label: 'Home' },
    { path: '/plan', label: 'Plan' },
    { path: '/reviews', label: 'Reviews' },
    { path: '/settings', label: 'Settings' },
  ])('marks only the $path link as aria-current="page"', ({ path, label }) => {
    renderShell(path);

    for (const expected of EXPECTED_LINKS) {
      const link = screen.getByRole('link', { name: expected.label });
      expect(link.getAttribute('aria-current')).toBe(expected.label === label ? 'page' : null);
    }
  });

  it('keeps Home inactive on a nested route', () => {
    renderShell('/plan');

    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('aria-current')).toBeNull();
    expect(screen.getByRole('link', { name: 'Plan' }).getAttribute('aria-current')).toBe('page');
  });

  it.each([
    { path: '/', label: 'Home' },
    { path: '/plan', label: 'Plan' },
    { path: '/reviews', label: 'Reviews' },
    { path: '/settings', label: 'Settings' },
  ])('REQ-F04-10: styles only the $label link as active on $path', ({ path, label }) => {
    renderShell(path);

    for (const expected of EXPECTED_LINKS) {
      const link = screen.getByRole('link', { name: expected.label });
      expect(link.className.includes('bg-slate-900 text-white')).toBe(expected.label === label);
      expect(link.className.includes('text-slate-700')).toBe(expected.label !== label);
    }
  });

  it.each([
    { path: '/plan/', label: 'Plan' },
    { path: '/reviews/', label: 'Reviews' },
    { path: '/settings/', label: 'Settings' },
    { path: '/PLAN', label: 'Plan' },
    { path: '/Reviews', label: 'Reviews' },
    { path: '/SETTINGS', label: 'Settings' },
  ])('REQ-F04-10: keeps the $label link current on the $path variant', ({ path, label }) => {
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
    '/reviews/extra',
    '/settings/deeper',
  ])('REQ-F04-10: leaves every link inactive on not-found path %s', (path) => {
    renderShell(path);

    for (const expected of EXPECTED_LINKS) {
      const link = screen.getByRole('link', { name: expected.label });
      expect(link.getAttribute('aria-current')).toBeNull();
      expect(link.className).not.toContain('bg-slate-900');
      expect(link.className).toContain('text-slate-700');
    }
  });
});
