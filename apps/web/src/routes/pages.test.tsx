import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Plan, PlannedSession } from '@coach/shared';

import type { ReviewServices } from '../reviews/services';
import type { ReviewStore } from '../reviews/store';
import { REVIEW_UI_EN, formatReviewUi } from '../reviews/translation';
import HomePage from './HomePage';
import NotFoundPage from './NotFoundPage';
import PlanPage from './PlanPage';
import ReviewsPage from './ReviewsPage';
import SettingsPage from './SettingsPage';

/**
 * Point-in-time page pins. Paragraph and button counts are measured values, re-pinned exactly
 * when a feature changes the page (REQ-F03-10, REQ-F04-9): Phase 06 F03 mounted the activity
 * import panel on `/plan` (1 -> 2 paragraphs), Phase 06 F04 added the manual entry path
 * (one reveal control) and the derived match summary on the same route (2 -> 3 paragraphs,
 * 0 -> 1 button), Phase 07 F02 added the `/reviews` pending list entry point (1 -> 2 static
 * paragraphs; the list itself needs a store and stays out of a synchronous render), and Phase 07
 * F04 removed the stale "Strength reviews arrive in a later phase." line (`D-07-F03-1`, DR-92 A)
 * so `/reviews` is back to its one accurate intro paragraph (2 -> 1).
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

      // The `/reviews` flow reads the query string, so every page is mounted in a router (the
      // real shell always provides one).
      render(
        <MemoryRouter>
          <Component />
        </MemoryRouter>,
      );

      expect(
        screen.getAllByRole('heading', { level: 1 }).map((element) => element.textContent),
      ).toStrictEqual([heading]);

      const paragraphs = screen.getAllByRole('paragraph');
      expect(paragraphs).toHaveLength(paragraphCount);
      const paragraphText = paragraphs.map((element) => element.textContent).join(' ');
      if (name === 'ReviewsPage') {
        // DR-92 A / AC-F04-9: no stale "later phase" claim; the accurate intro stays.
        expect(paragraphText).toBe(REVIEW_UI_EN.reviewsPage.intro);
        expect(paragraphText).not.toMatch(/later phase/);
      } else {
        // Every other page's placeholder copy is unchanged; Home still states its own overview
        // line (HomePage.tsx:108).
        expect(paragraphText).toMatch(/later phase/);
        if (name === 'HomePage') {
          expect(paragraphText).toContain(
            'Your training overview arrives in a later phase. Reviews you log stay on this device.',
          );
        }
      }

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

/* -------------------------------------------------------------------------------------------
 * Phase 07 F02: the `/reviews` flow (REQ-F02-10, AC-F02-10 … AC-F02-12)
 * ----------------------------------------------------------------------------------------- */

const REVIEW_NOW = '2026-12-06T05:00:00.000Z';
const RUN_SESSION_ID = '01J000000000000000000000A1';
const LATE_SESSION_ID = '01J000000000000000000000A2';
const STRENGTH_SESSION_ID = '01J000000000000000000000A3';

function plannedSession(
  id: string,
  date: string,
  title: string,
  overrides: Partial<PlannedSession> = {},
): PlannedSession {
  return {
    id,
    weekNo: 1,
    day: 'sun',
    date,
    slot: 'quality',
    kind: 'interval',
    title,
    plannedDistanceM: 8_000,
    targets: [],
    strengthTemplate: null,
    templateSessionId: null,
    ...overrides,
  };
}

const REVIEWS_PLAN: Plan = {
  id: '01J000000000000000000000P1',
  schemaVersion: 1,
  createdAt: REVIEW_NOW,
  updatedAt: REVIEW_NOW,
  deletedAt: null,
  templateId: 'template',
  version: 1,
  inputHash: 'hash',
  weeks: [
    {
      weekNo: 1,
      phase: 'build',
      startDate: '2026-11-30',
      plannedKm: 20,
      isRecovery: false,
      sessions: [
        plannedSession(RUN_SESSION_ID, '2026-12-06', 'Intervals'),
        plannedSession(LATE_SESSION_ID, '2026-12-05', 'Easy 8 km', { slot: 'long', kind: 'easy' }),
        plannedSession(STRENGTH_SESSION_ID, '2026-12-06', 'Strength A', {
          slot: 'strength',
          kind: 'strength',
          strengthTemplate: 'A',
        }),
      ],
    },
  ],
};

function reviewServices(plans: readonly Plan[] = [REVIEWS_PLAN]): ReviewServices {
  const store: ReviewStore = {
    listRunReviews: async () => [],
    saveRunReview: async () => undefined,
    listStrengthReviews: async () => [],
    saveStrengthReview: async () => undefined,
    listFollowUps: async () => [],
    saveFollowUp: async () => undefined,
    listDrafts: async () => [],
    saveDraft: async () => undefined,
    deleteDraft: async () => undefined,
    listPlans: async () => [...plans],
    listActivities: async () => [],
  };

  return { store, now: () => REVIEW_NOW, timeZone: 'Asia/Jakarta' };
}

function renderReviews(path: string, services?: ReviewServices) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ReviewsPage services={services ?? reviewServices()} />
    </MemoryRouter>,
  );
}

describe('ReviewsPage — pending list and run flow (Phase 07 F02, REQ-F02-10)', () => {
  it('AC-F02-10: lists pending reviews with title, date, the late word and run + strength links', async () => {
    const { container } = renderReviews('/reviews');

    const links = await screen.findAllByRole('link');
    const hrefs = links.map((link) => link.getAttribute('href'));

    expect(hrefs).toContain(`/reviews?review=${RUN_SESSION_ID}`);
    expect(hrefs).toContain(`/reviews?strength=${STRENGTH_SESSION_ID}`);
    expect(container.textContent).toContain('Intervals');
    expect(container.textContent).toContain('2026-12-06');
    expect(container.textContent).toContain(REVIEW_UI_EN.homeCard.late);
    // AC-F04-9 / DR-92 A: the stale "later phase" strength line is gone; the intro and the
    // page's one h1 stay.
    expect(container.textContent).toContain(REVIEW_UI_EN.reviewsPage.intro);
    expect(container.textContent).not.toMatch(/later phase/);
    expect(screen.getAllByRole('heading', { level: 1 }).map((node) => node.textContent)).toEqual([
      'Reviews',
    ]);
  });

  it('AC-F02-10: renders the honest empty line when nothing is pending', async () => {
    renderReviews('/reviews', reviewServices([]));

    expect(await screen.findByText(REVIEW_UI_EN.homeCard.empty)).toBeTruthy();
  });

  it('AC-F02-10: ?review=<id> opens that session review inside /reviews', async () => {
    renderReviews(`/reviews?review=${RUN_SESSION_ID}`);

    expect(await screen.findByRole('button', { name: REVIEW_UI_EN.runReview.save })).toBeTruthy();
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: formatReviewUi(REVIEW_UI_EN.homeCard.title, { title: 'Intervals' }),
      }),
    ).toBeTruthy();
    // The page keeps its one heading and the run flow lives under it (no new route).
    expect(screen.getAllByRole('heading', { level: 1 }).map((node) => node.textContent)).toEqual([
      'Reviews',
    ]);
  });

  it('AC-F02-12: an unknown ?review= id renders an error and no form', async () => {
    renderReviews('/reviews?review=01J000000000000000000000ZZ');

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toBe(REVIEW_UI_EN.reviewsPage.unknownReview);
    expect(screen.queryByRole('button', { name: REVIEW_UI_EN.runReview.save })).toBeNull();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('AC-F02-12: a strength session id in ?review= is not a run review', async () => {
    renderReviews(`/reviews?review=${STRENGTH_SESSION_ID}`);

    expect((await screen.findByRole('alert')).textContent).toBe(
      REVIEW_UI_EN.reviewsPage.unknownReview,
    );
    expect(screen.queryByRole('button', { name: REVIEW_UI_EN.runReview.save })).toBeNull();
  });
});
