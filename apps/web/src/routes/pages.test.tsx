import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import HomePage from './HomePage';
import NotFoundPage from './NotFoundPage';
import PlanPage from './PlanPage';
import ReviewsPage from './ReviewsPage';
import SettingsPage from './SettingsPage';

const PAGES = [
  { name: 'HomePage', Component: HomePage, heading: 'Home' },
  { name: 'PlanPage', Component: PlanPage, heading: 'Plan' },
  { name: 'ReviewsPage', Component: ReviewsPage, heading: 'Reviews' },
  { name: 'SettingsPage', Component: SettingsPage, heading: 'Settings' },
  { name: 'NotFoundPage', Component: NotFoundPage, heading: 'Not found' },
] as const;

const DEV_BRANCHES = [true, false] as const;

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe('route pages', () => {
  it.each(PAGES.flatMap((page) => DEV_BRANCHES.map((dev) => ({ ...page, dev }))))(
    '$name renders exactly one <h1> and honest placeholder content (DEV=$dev)',
    ({ Component, heading, name, dev }) => {
      vi.stubEnv('DEV', dev);

      render(<Component />);

      expect(
        screen.getAllByRole('heading', { level: 1 }).map((element) => element.textContent),
      ).toStrictEqual([heading]);

      const paragraphs = screen.getAllByRole('paragraph');
      expect(paragraphs).toHaveLength(1);
      expect(paragraphs[0]?.textContent).toMatch(/later phase/);

      // No fake data, no charts, no images, no links, no API-driven content.
      expect(screen.queryAllByRole('link')).toHaveLength(0);
      expect(screen.queryAllByRole('img')).toHaveLength(0);
      expect(screen.queryAllByRole('table')).toHaveLength(0);

      // Buttons are pinned per page and DEV branch: the dev-only demo profile
      // stub is the only allowed button, and only on SettingsPage with DEV true.
      if (name === 'SettingsPage' && dev) {
        const buttons = screen.getAllByRole('button');
        expect(buttons).toHaveLength(1);
        expect(buttons[0]?.textContent).toBe('Load demo profile');
        expect(screen.getByRole('button', { name: 'Load demo profile' })).toBe(buttons[0]);
      } else {
        expect(screen.queryAllByRole('button')).toHaveLength(0);
      }
    },
  );
});
