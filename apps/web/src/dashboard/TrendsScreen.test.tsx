import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { strengthReviewSchema, type StrengthReview } from '@coach/shared';

import { TrendsScreen } from './TrendsScreen';
import {
  createFakeAdapter,
  createSeededServices,
  makeRunReview,
  sid,
  TEST_NOW,
  TEST_TIME_ZONE,
} from './fixtures';

const STRENGTH_REVIEW: StrengthReview = strengthReviewSchema.parse({
  id: sid(901),
  schemaVersion: 1,
  createdAt: '2026-12-04T12:00:00.000Z',
  updatedAt: '2026-12-04T12:00:00.000Z',
  deletedAt: null,
  plannedSessionId: null,
  date: '2026-12-04',
  template: 'A',
  exercises: [
    {
      exerciseId: 'squat-or-leg-press',
      sets: [
        {
          setNo: 1,
          plannedReps: null,
          plannedWeightKg: null,
          reps: 8,
          weightKg: 40,
          done: true,
        },
      ],
      repsInReserve: 2,
    },
  ],
  strengthFeel: 4,
  rpe: 7,
  challenges: ['low_energy'],
  painLabel: 'pain',
  pain: [{ area: 'quad', side: 'left', severity: 5, effect: 'none' }],
  painLevel: 'pain',
  reviewedAt: '2026-12-04T12:00:00.000Z',
  lateByHours: 0,
});

function selectTab(name: string): void {
  const tab = screen.getByRole('tab', { name });
  fireEvent.mouseDown(tab, { button: 0 });
  fireEvent.click(tab);
}

function seededTrends() {
  const seeded = createSeededServices({
    runReviews: [
      makeRunReview({
        id: sid(902),
        sessionDate: '2026-12-01',
        feltStrength: 4,
        rpe: 7,
        painLabel: 'pain',
        painLevel: 'pain',
        pain: [
          { area: 'knee', side: 'left', severity: 5, effect: 'none' },
          { area: 'knee', side: 'right', severity: 2, effect: 'none' },
        ],
        challenges: ['legs_heavy', 'mental'],
      }),
    ],
  });
  seeded.fake.seed('strengthReviews', STRENGTH_REVIEW);
  return seeded;
}

afterEach(() => {
  cleanup();
});

describe('TrendsScreen — base displays (REQ-F04-5)', () => {
  it('renders volume vs plan, long-run progress, easy pace, VDOT history and readiness', async () => {
    const { services } = seededTrends();
    render(<TrendsScreen services={services} />);

    expect(await screen.findByRole('heading', { name: 'Weekly volume vs plan' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Long-run progress' })).toBeTruthy();
    expect(document.body.textContent).toContain('7 weeks compared');
    selectTab('Fitness');
    expect(screen.getByRole('heading', { name: 'Easy-pace trend' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'VDOT history' })).toBeTruthy();
    expect(document.body.textContent).toContain('Derived easy pace range:');
    expect(document.body.textContent).toContain('VDOT from');
    selectTab('Recovery');
    expect(screen.getByRole('heading', { name: 'Readiness' })).toBeTruthy();
    expect(screen.getByText(/^Readiness: /)).toBeTruthy();
  });

  it('honours the initial tab and reports tab changes for URL state', async () => {
    const { services } = seededTrends();
    const onTabChange = vi.fn();
    render(<TrendsScreen services={services} initialTab="fitness" onTabChange={onTabChange} />);

    expect(await screen.findByRole('heading', { name: 'Easy-pace trend' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Weekly volume vs plan' })).toBeNull();
    selectTab('Recovery');
    expect(onTabChange).toHaveBeenCalledWith('recovery');
    expect(screen.getByRole('heading', { name: 'Readiness' })).toBeTruthy();
  });

  it('shows every section empty state and no error with an empty database', async () => {
    const { services } = createSeededServices({
      profile: null,
      goal: null,
      plan: null,
      activities: [],
    });
    render(<TrendsScreen services={services} />);

    expect(
      await screen.findByText(
        'Weekly volume against the plan will appear here once a plan exists.',
        { exact: false },
      ),
    ).toBeTruthy();
    selectTab('Fitness');
    expect(
      screen.getByText(
        'Easy-run pace appears here once runs inside your derived easy range are recorded.',
        { exact: false },
      ),
    ).toBeTruthy();
    expect(
      screen.getByText(
        'VDOT history appears here once race results are saved in Fitness or onboarding.',
        { exact: false },
      ),
    ).toBeTruthy();
    selectTab('Recovery');
    expect(
      screen.getAllByText('Readiness appears here once your profile, goal and plan are saved.', {
        exact: false,
      }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(
        'Readiness history appears here once your profile, goal and plan are saved.',
        { exact: false },
      ).length,
    ).toBeGreaterThan(0);
  });
});

describe('TrendsScreen — 7E displays (REQ-F04-6)', () => {
  it('renders the felt/RPE chart, pain map groups and timelines, challenge counts, per-exercise progress and readiness history', async () => {
    const { services } = seededTrends();
    render(<TrendsScreen services={services} />);

    await screen.findByRole('heading', { name: 'Weekly volume vs plan' });
    selectTab('Recovery');
    expect(
      await screen.findByRole('heading', { name: 'Felt strength and RPE over time' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('img', { name: 'Felt strength and RPE per review chart' }),
    ).toBeTruthy();

    expect(screen.getByRole('heading', { name: 'Pain map' })).toBeTruthy();
    const kneeLeft = document.querySelector('[data-area="knee"][data-side="left"]');
    const kneeRight = document.querySelector('[data-area="knee"][data-side="right"]');
    const quadLeft = document.querySelector('[data-area="quad"][data-side="left"]');
    expect(kneeLeft?.textContent).toContain('Knee, Left');
    expect(kneeRight?.textContent).toContain('Knee, Right');
    expect(quadLeft?.textContent).toContain('Quad, Left');
    expect(screen.getByRole('heading', { name: 'Timeline: Knee' })).toBeTruthy();

    expect(screen.getByText('Legs felt heavy: 1')).toBeTruthy();
    expect(screen.getByText('Mentally hard or unmotivated: 1')).toBeTruthy();
    expect(screen.getByText('Low energy: 1')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Per-exercise strength progress' })).toBeTruthy();
    expect(screen.getByText('Reps in reserve: 2')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Readiness history' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Readiness status over time chart' })).toBeTruthy();
  });

  it('shows an error line with Retry when the adapter read fails', async () => {
    const fake = createFakeAdapter({ failReads: new Error('storage down') });
    const services = {
      adapter: fake.adapter,
      now: () => TEST_NOW,
      timeZone: TEST_TIME_ZONE,
    };

    render(<TrendsScreen services={services} />);

    expect(await screen.findByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeTruthy();
    });
  });
});
