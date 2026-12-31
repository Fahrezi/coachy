import { cleanup, render, screen } from '@testing-library/react';
import type { Plan } from '@coach/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppServicesProvider } from '../app/services';
import { clearAppliedInSession } from '../advice/engine';
import { createSeededServices } from '../dashboard/fixtures';
import { UI_TRANSLATION_EN } from '../ui/translation';
import type { ReviewServices } from '../reviews/services';
import type { ReviewStore } from '../reviews/store';
import { REVIEW_UI_EN, formatReviewUi } from '../reviews/translation';
import HomePage from './HomePage';

afterEach(() => {
  cleanup();
});

/** The pending-session plan used by the Phase 07 F01 mount tests (DR-86 seam). */
const REVIEW_NOW = '2026-12-06T05:00:00.000Z';
const PENDING_SESSION_ID = '01J000000000000000000000A1';

const PENDING_PLAN: Plan = {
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
        {
          id: PENDING_SESSION_ID,
          weekNo: 1,
          day: 'sun',
          date: '2026-12-06',
          slot: 'quality',
          kind: 'interval',
          title: 'Intervals',
          plannedDistanceM: 8_000,
          targets: [],
          strengthTemplate: null,
          templateSessionId: null,
        },
      ],
    },
  ],
};

function reviewServices(plans: readonly Plan[]): ReviewServices {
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

describe('HomePage — pending review card mount (Phase 07 F01, DR-84)', () => {
  it('AC-F01-1/AC-F01-6: mounts the pending card and keeps one h1', async () => {
    render(<HomePage services={reviewServices([PENDING_PLAN])} />);

    expect(await screen.findByText('Review: Intervals')).toBeTruthy();
    expect(
      screen.getByText(formatReviewUi(REVIEW_UI_EN.homeCard.pendingBadge, { count: '1' })),
    ).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 1 }).map((node) => node.textContent)).toEqual([
      'Welcome back',
    ]);
  });

  it('AC-F01-6: shows the honest empty line when the plan has no pending session', async () => {
    render(<HomePage services={reviewServices([])} />);

    expect(await screen.findByText(REVIEW_UI_EN.homeCard.empty)).toBeTruthy();
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });

  it('AC-F01-8: the mounted card logs nothing while it loads', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );

    render(<HomePage services={reviewServices([PENDING_PLAN])} />);
    await screen.findByText('Review: Intervals');
    cleanup();

    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});

describe('HomePage — dashboard mount (F03, REQ-F03-6, AC-F03-11)', () => {
  it('mounts the dashboard beside the pending card, keeping one h1', async () => {
    const { services } = createSeededServices();

    render(<HomePage services={reviewServices([PENDING_PLAN])} appServices={services} />);

    expect(await screen.findByText('Easy shakeout')).toBeTruthy();
    expect(screen.getByText(UI_TRANSLATION_EN.dashboard.todayHeading)).toBeTruthy();
    expect(await screen.findByText('Review: Intervals')).toBeTruthy();
    expect(screen.getByText(UI_TRANSLATION_EN.dashboard.lastActivityHeading)).toBeTruthy();
    expect(
      screen.getByRole('link', { name: UI_TRANSLATION_EN.dashboard.activityLink }),
    ).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 1 }).map((node) => node.textContent)).toEqual([
      'Welcome back',
    ]);
    clearAppliedInSession();
  });

  it('resolves the app services from the provider when no prop is passed (route tree path)', async () => {
    const { services } = createSeededServices();

    render(
      <AppServicesProvider services={services}>
        <HomePage services={reviewServices([])} />
      </AppServicesProvider>,
    );

    expect(await screen.findByText('Easy shakeout')).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    clearAppliedInSession();
  });

  it('renders no dashboard and no placeholder copy when no app services are available', async () => {
    render(<HomePage services={reviewServices([])} />);

    expect(screen.queryByText(UI_TRANSLATION_EN.dashboard.todayHeading)).toBeNull();
    expect(document.body.textContent ?? '').not.toContain(
      'Your training overview arrives in a later phase',
    );
  });
});
