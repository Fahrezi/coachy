import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import HomePage from './HomePage';
import NotFoundPage from './NotFoundPage';
import PlanPage from './PlanPage';
import ReviewsPage from './ReviewsPage';
import SettingsPage from './SettingsPage';

/**
 * Point-in-time page pins. Paragraph and button counts are measured values, re-pinned exactly
 * when a feature changes the page (REQ-F03-10, REQ-F04-9): Phase 06 F03 mounted the activity
 * import panel on `/plan` (1 -> 2 paragraphs), and Phase 06 F04 added the manual entry path
 * (one reveal control) and the derived match summary on the same route (2 -> 3 paragraphs,
 * 0 -> 1 button).
 */
const PAGES = [
  {
    name: 'HomePage',
    Component: HomePage,
    heading: 'Home',
    paragraphs: 1,
    buttonLabels: [] as readonly string[],
  },
  {
    name: 'PlanPage',
    Component: PlanPage,
    heading: 'Plan',
    paragraphs: 3,
    buttonLabels: ['Enter a run manually'] as readonly string[],
  },
  {
    name: 'ReviewsPage',
    Component: ReviewsPage,
    heading: 'Reviews',
    paragraphs: 1,
    buttonLabels: [] as readonly string[],
  },
  {
    name: 'SettingsPage',
    Component: SettingsPage,
    heading: 'Settings',
    paragraphs: 1,
    buttonLabels: [] as readonly string[],
  },
  {
    name: 'NotFoundPage',
    Component: NotFoundPage,
    heading: 'Not found',
    paragraphs: 1,
    buttonLabels: [] as readonly string[],
  },
] as const;

const DEV_BRANCHES = [true, false] as const;

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe('route pages', () => {
  it.each(PAGES.flatMap((page) => DEV_BRANCHES.map((dev) => ({ ...page, dev }))))(
    '$name renders exactly one <h1> and honest placeholder content (DEV=$dev)',
    ({ Component, heading, name, dev, paragraphs: paragraphCount, buttonLabels }) => {
      vi.stubEnv('DEV', dev);

      render(<Component />);

      expect(
        screen.getAllByRole('heading', { level: 1 }).map((element) => element.textContent),
      ).toStrictEqual([heading]);

      const paragraphs = screen.getAllByRole('paragraph');
      expect(paragraphs).toHaveLength(paragraphCount);
      expect(paragraphs[0]?.textContent).toMatch(/later phase/);

      // No fake data, no charts, no images, no links, no API-driven content.
      expect(screen.queryAllByRole('link')).toHaveLength(0);
      expect(screen.queryAllByRole('img')).toHaveLength(0);
      expect(screen.queryAllByRole('table')).toHaveLength(0);

      // Buttons are pinned per page and DEV branch: the dev-only demo profile
      // stub is the only allowed button, and only on SettingsPage with DEV true.
      // The Plan page carries the manual entry path's single reveal control.
      if (name === 'SettingsPage' && dev) {
        const buttons = screen.getAllByRole('button');
        expect(buttons).toHaveLength(1);
        expect(buttons[0]?.textContent).toBe('Load demo profile');
        expect(screen.getByRole('button', { name: 'Load demo profile' })).toBe(buttons[0]);
      } else {
        const buttons = screen.queryAllByRole('button');
        expect(buttons.map((button) => button.textContent)).toStrictEqual([...buttonLabels]);
      }
    },
  );
});
