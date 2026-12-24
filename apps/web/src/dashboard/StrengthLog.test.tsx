import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { planSchema, strengthReviewSchema } from '@coach/shared';

import type { AppServices } from '../app/services';
import { createFakeAdapter } from './fixtures';
import { StrengthLog } from './StrengthLog';

const NOW = '2026-12-06T05:00:00.000Z';
const SESSION_ID = '01J00000000000000000000021';

const PLAN = planSchema.parse({
  id: '01J00000000000000000000022',
  schemaVersion: 1,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  templateId: 'marathon-2day-v1',
  version: 1,
  inputHash: 'hash',
  weeks: [
    {
      weekNo: 1,
      phase: 'base',
      startDate: '2026-12-01',
      plannedKm: 10,
      isRecovery: false,
      sessions: [
        {
          id: SESSION_ID,
          weekNo: 1,
          day: 'wed',
          date: '2026-12-02',
          slot: 'strength',
          kind: 'strength',
          title: 'Strength A',
          plannedDistanceM: 0,
          targets: [],
          strengthTemplate: 'A',
          templateSessionId: null,
        },
      ],
    },
  ],
});

const REVIEW = strengthReviewSchema.parse({
  id: '01J00000000000000000000023',
  schemaVersion: 1,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  plannedSessionId: SESSION_ID,
  date: '2026-12-02',
  template: 'B',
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
    },
  ],
  strengthFeel: 4,
  rpe: 7,
  challenges: [],
  painLabel: 'none',
  pain: [],
  painLevel: 'none',
  reviewedAt: NOW,
  lateByHours: 0,
});

function services(fake: ReturnType<typeof createFakeAdapter>): AppServices {
  return { adapter: fake.adapter, now: () => NOW, timeZone: 'Asia/Jakarta' };
}

afterEach(() => {
  cleanup();
});

describe('StrengthLog (REQ-F04-4)', () => {
  it('lists templates A/B/C with sets, reps and weight, planned sessions and recent reviews', async () => {
    const fake = createFakeAdapter();
    fake.seed('plans', PLAN);
    fake.seed('strengthReviews', REVIEW);

    render(<StrengthLog services={services(fake)} />);

    expect(await screen.findByText('Strength templates')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Template A' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Template B' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Template C' })).toBeTruthy();
    expect(screen.getByText('Squat or leg press')).toBeTruthy();
    expect(screen.getAllByText(/3 sets x 8 reps/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Weight: not set/).length).toBeGreaterThan(0);

    const link = screen.getByRole('link', { name: 'Open strength session' });
    expect(link.getAttribute('href')).toBe(`/reviews?strength=${SESSION_ID}`);
    expect(screen.getByText('2026-12-02 · Strength A')).toBeTruthy();

    expect(screen.getByText('Felt strength: Strong (4)')).toBeTruthy();
    expect(screen.getByText('RPE: 7')).toBeTruthy();
    expect(screen.getByText('2026-12-02 · Template B')).toBeTruthy();

    // No second strength form: the screen has no editable controls.
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
    expect(screen.queryAllByRole('spinbutton')).toHaveLength(0);
  });

  it('shows the empty states honestly when nothing is planned or logged', async () => {
    const fake = createFakeAdapter();

    render(<StrengthLog services={services(fake)} />);

    expect(
      await screen.findByText('No plan yet. Finish onboarding to see planned strength sessions.'),
    ).toBeTruthy();
    expect(
      screen.getByText(
        'No strength sessions logged yet. Recent sessions with felt strength and RPE appear here.',
      ),
    ).toBeTruthy();
  });
});
