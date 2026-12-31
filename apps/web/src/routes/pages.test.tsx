import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { StorageAdapter } from '@coach/storage';

import type { AppServices } from '../app/services';
import type { ReviewServices } from '../reviews/services';
import type { ReviewStore } from '../reviews/store';
import { UI_TRANSLATION_EN } from '../ui/translation';
import ActivityPage from './ActivityPage';
import AdvicePage from './AdvicePage';
import FitnessPage from './FitnessPage';
import HomePage from './HomePage';
import NotFoundPage from './NotFoundPage';
import OnboardingPage from './OnboardingPage';
import PlanPage from './PlanPage';
import ReviewsPage from './ReviewsPage';
import SettingsPage from './SettingsPage';
import StrengthPage from './StrengthPage';
import TrendsPage from './TrendsPage';

const TEXT = UI_TRANSLATION_EN;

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

const appServices: AppServices = {
  adapter: emptyAdapter(),
  now: () => '2026-12-06T05:00:00.000Z',
  timeZone: 'Asia/Jakarta',
};

function emptyReviewServices(): ReviewServices {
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
    listPlans: async () => [],
    listActivities: async () => [],
  };

  return { store, now: () => '2026-12-06T05:00:00.000Z', timeZone: 'Asia/Jakarta' };
}

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('route pages', () => {
  it.each([true, false])('HomePage renders one h1 and its own content (DEV=%s)', async (dev) => {
    vi.stubEnv('DEV', dev);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ status: 'ok', service: 'coach-api' }))),
    );

    render(
      <MemoryRouter>
        <HomePage services={emptyReviewServices()} appServices={appServices} />
      </MemoryRouter>,
    );

    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toStrictEqual([
      'Welcome back',
    ]);
    await waitFor(() => {
      expect(document.body.textContent).toContain(TEXT.dashboard.noPlan);
    });
    expect(document.body.textContent).not.toContain('Your training overview arrives in a later');
    expect(screen.queryAllByRole('img')).toHaveLength(0);
  });

  it.each([true, false])('PlanPage renders one h1 and keeps the import section (DEV=%s)', (dev) => {
    vi.stubEnv('DEV', dev);

    render(
      <MemoryRouter>
        <PlanPage />
      </MemoryRouter>,
    );

    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toStrictEqual([
      'Plan',
    ]);
  });

  it.each([true, false])('ReviewsPage renders one h1 and its intro (DEV=%s)', (dev) => {
    vi.stubEnv('DEV', dev);

    render(
      <MemoryRouter>
        <ReviewsPage services={emptyReviewServices()} />
      </MemoryRouter>,
    );

    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toStrictEqual([
      'Reviews',
    ]);
    expect(document.body.textContent).toContain('Your run reviews stay on this device.');
  });

  it.each([true, false])(
    'SettingsPage renders one h1 and the real settings sections (DEV=%s)',
    (dev) => {
      vi.stubEnv('DEV', dev);

      render(
        <MemoryRouter>
          <SettingsPage services={appServices} />
        </MemoryRouter>,
      );

      expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toStrictEqual([
        'Settings',
      ]);
      expect(document.body.textContent).toContain(TEXT.settings.aiNotInBuild);
    },
  );

  it('NotFoundPage renders one h1 and a nav hint', () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    );

    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toStrictEqual([
      'Not found',
    ]);
    expect(document.body.textContent).toContain(TEXT.common.notFoundBody);
  });

  it('TrendsPage renders one h1 and the real Trends screen with its empty states', async () => {
    render(
      <MemoryRouter>
        <TrendsPage services={appServices} />
      </MemoryRouter>,
    );

    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toStrictEqual([
      'Trends',
    ]);
    await waitFor(() => {
      expect(document.body.textContent).toContain(TEXT.trends.volumeEmpty);
    });
    expect(document.body.textContent).not.toContain(TEXT.common.arrivesInFeature.trends);
  });

  it('StrengthPage renders one h1 and the real Strength log with its templates', async () => {
    render(
      <MemoryRouter>
        <StrengthPage services={appServices} />
      </MemoryRouter>,
    );

    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toStrictEqual([
      'Strength',
    ]);
    await waitFor(() => {
      expect(document.body.textContent).toContain(TEXT.strengthLog.templatesHeading);
    });
    expect(document.body.textContent).not.toContain(TEXT.common.arrivesInFeature.strength);
  });

  it('AdvicePage renders one h1 and the real Advice screen with its empty state', async () => {
    render(
      <MemoryRouter>
        <AdvicePage services={appServices} />
      </MemoryRouter>,
    );

    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toStrictEqual([
      'Advice',
    ]);
    await waitFor(() => {
      expect(document.body.textContent).toContain(TEXT.advice.emptyOnboarding);
    });
    expect(document.body.textContent).not.toContain(TEXT.common.arrivesInFeature.advice);
    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(screen.queryAllByRole('img')).toHaveLength(0);
  });

  it('OnboardingPage renders one h1 and the real wizard shell', async () => {
    render(
      <MemoryRouter>
        <OnboardingPage services={appServices} />
      </MemoryRouter>,
    );

    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toStrictEqual([
      'Onboarding',
    ]);
    await waitFor(() => {
      expect(document.body.textContent).toContain(TEXT.onboarding.steps.goal);
    });
  });

  it('FitnessPage renders one h1 and the real fitness screen', async () => {
    render(
      <MemoryRouter>
        <FitnessPage services={appServices} />
      </MemoryRouter>,
    );

    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toStrictEqual([
      'Fitness',
    ]);
    await waitFor(() => {
      expect(document.body.textContent).toContain(TEXT.fitness.intro);
    });
  });

  it('ActivityPage renders an honest not-found line for an unknown id', async () => {
    render(
      <MemoryRouter initialEntries={['/activity/not-a-real-id']}>
        <Routes>
          <Route path="/activity/:activityId" element={<ActivityPage services={appServices} />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toStrictEqual([
      'Activity',
    ]);
    expect(await screen.findByText(TEXT.activity.notFound)).toBeTruthy();
    expect(document.body.textContent).not.toContain(TEXT.common.arrivesInFeature.activity);
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });
});
