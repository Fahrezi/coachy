import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { ReviewMarkers, feltStrengthWord } from './ReviewMarkers';
import { makeRunReview } from './fixtures';
import { strengthReviewSchema } from '@coach/shared';

afterEach(() => {
  cleanup();
});

describe('ReviewMarkers (REQ-F04-7)', () => {
  it('renders felt strength with its word, RPE and challenge chip labels (max 4)', () => {
    render(
      <ReviewMarkers
        fields={{
          feltStrength: 4,
          rpe: 7,
          painLevel: 'none',
          pain: [],
          challengeLabels: ['Legs felt heavy', 'Heat or humidity', 'Side stitch', 'Other', 'Fifth'],
        }}
      />,
    );

    expect(screen.getByText('Felt strength: Strong (4)')).toBeTruthy();
    expect(screen.getByText('RPE: 7')).toBeTruthy();
    expect(screen.getByText('Legs felt heavy')).toBeTruthy();
    expect(screen.getByText('Side stitch')).toBeTruthy();
    expect(screen.queryByText('Fifth')).toBeNull();
    expect(screen.queryByText(/Pain marker/)).toBeNull();
  });

  it('renders a pain marker only for niggle or pain with the worst entry', () => {
    const review = makeRunReview({
      feltStrength: 2,
      rpe: 8,
      painLabel: 'pain',
      painLevel: 'pain',
      pain: [
        { area: 'knee', side: 'left', severity: 5, effect: 'none' },
        { area: 'calf', side: 'right', severity: 7, effect: 'slowed' },
      ],
    });

    render(
      <ReviewMarkers
        fields={{
          feltStrength: review.feltStrength,
          rpe: review.rpe,
          painLevel: review.painLevel,
          pain: review.pain.map((entry) => ({
            area: entry.area,
            side: entry.side,
            severity: entry.severity,
          })),
          challengeLabels: [],
        }}
      />,
    );

    expect(screen.getByText('Pain marker: Pain — Calf (Right), severity 7')).toBeTruthy();
    expect(screen.getByText('Pain entries in this review: 2')).toBeTruthy();
  });

  it('renders nothing for a missing review and never a zero', () => {
    const { container } = render(<ReviewMarkers fields={null} />);

    expect(container.textContent).toBe('');
  });

  it('maps felt-strength values to their translated words', () => {
    expect(feltStrengthWord(1)).toBe('Very weak');
    expect(feltStrengthWord(3)).toBe('OK');
    expect(feltStrengthWord(5)).toBe('Very strong');
    expect(feltStrengthWord(9)).toBeNull();
  });

  it('reads a strength review through strengthFeel and strength challenges', () => {
    const review = strengthReviewSchema.parse({
      id: '01J00000000000000000000091',
      schemaVersion: 1,
      createdAt: '2026-12-06T05:00:00.000Z',
      updatedAt: '2026-12-06T05:00:00.000Z',
      deletedAt: null,
      plannedSessionId: '01J00000000000000000000092',
      date: '2026-12-05',
      template: 'A',
      exercises: [],
      strengthFeel: 5,
      rpe: 6,
      challenges: ['low_energy'],
      painLabel: 'none',
      pain: [],
      painLevel: 'none',
      reviewedAt: '2026-12-05T12:00:00.000Z',
      lateByHours: 0,
    });

    render(
      <ReviewMarkers
        fields={{
          feltStrength: review.strengthFeel,
          rpe: review.rpe,
          painLevel: review.painLevel,
          pain: [],
          challengeLabels: ['Low energy'],
        }}
      />,
    );

    expect(screen.getByText('Felt strength: Very strong (5)')).toBeTruthy();
    expect(screen.getByText('Low energy')).toBeTruthy();
  });
});
