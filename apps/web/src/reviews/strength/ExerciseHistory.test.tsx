import {
  REVIEW_TRANSLATION_EN,
  type StrengthExerciseReview,
  type StrengthReview,
  type StrengthSet,
} from '@coach/shared';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { REVIEW_UI_EN, formatReviewUi } from '../translation';
import { ExerciseHistory, exerciseAttempts, exerciseSessions } from './ExerciseHistory';

const EXERCISE = 'squat-or-leg-press';

function set(overrides: Partial<StrengthSet> = {}): StrengthSet {
  return {
    setNo: 1,
    plannedReps: 8,
    plannedWeightKg: null,
    reps: 8,
    weightKg: 40,
    done: true,
    ...overrides,
  };
}

function review(
  id: string,
  date: string,
  reviewedAt: string,
  exercise: Partial<StrengthExerciseReview> | null = {},
  overrides: Partial<StrengthReview> = {},
): StrengthReview {
  return {
    id,
    schemaVersion: 1,
    createdAt: reviewedAt,
    updatedAt: reviewedAt,
    deletedAt: null,
    plannedSessionId: '01J000000000000000000000S1',
    date,
    template: 'A',
    exercises:
      exercise === null
        ? []
        : [
            {
              exerciseId: EXERCISE,
              sets: [set()],
              ...exercise,
            },
          ],
    strengthFeel: 3,
    rpe: 6,
    challenges: [],
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    reviewedAt,
    lateByHours: 0,
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
});

describe('ExerciseHistory — previous values (REQ-F04-5, AC-F04-5)', () => {
  it('shows "No history yet" when the exercise has never been logged', () => {
    render(
      <ExerciseHistory
        reviews={[review('R1', '2026-12-01', '2026-12-01T05:00:00Z', null)]}
        exerciseId={EXERCISE}
      />,
    );

    expect(screen.getByText(REVIEW_UI_EN.strengthHistory.empty)).toBeTruthy();
  });

  it('shows the last two attempts with reps x weight, reps in reserve, extra sets and form', () => {
    const reviews = [
      review('R1', '2026-11-20', '2026-11-20T05:00:00.000Z', {
        sets: [set({ reps: 8, weightKg: 30 })],
      }),
      review('R2', '2026-12-01', '2026-12-01T05:00:00.000Z', {
        sets: [set({ setNo: 1, reps: 8, weightKg: 45 }), set({ setNo: 2, reps: 6, weightKg: 45 })],
        repsInReserve: 2,
        extraSetsPossible: 1,
        form: 'clean',
      }),
      review('R3', '2026-12-05', '2026-12-05T05:00:00.000Z', {
        sets: [set({ setNo: 1, reps: 8, weightKg: 50 })],
        repsInReserve: 4,
        extraSetsPossible: 3,
        form: 'ok',
      }),
    ];
    const { container } = render(<ExerciseHistory reviews={reviews} exerciseId={EXERCISE} />);

    expect(screen.getByText(REVIEW_UI_EN.strengthHistory.heading)).toBeTruthy();
    expect(screen.getByText('2026-12-05')).toBeTruthy();
    expect(screen.getByText('2026-12-01')).toBeTruthy();
    // The oldest attempt is dropped: only the last two are shown.
    expect(screen.queryByText('2026-11-20')).toBeNull();
    expect(container.textContent).not.toContain('30 kg');

    const firstLine = formatReviewUi(REVIEW_UI_EN.strengthHistory.setLine, {
      set: '1',
      reps: '8',
      weight: '50',
    });
    const secondAttemptSet = formatReviewUi(REVIEW_UI_EN.strengthHistory.setLine, {
      set: '2',
      reps: '6',
      weight: '45',
    });

    expect(screen.getByText(firstLine)).toBeTruthy();
    expect(screen.getByText(secondAttemptSet)).toBeTruthy();
    expect(
      screen.getByText(
        formatReviewUi(REVIEW_UI_EN.strengthHistory.repsInReserveLine, { value: '4 or more' }),
      ),
    ).toBeTruthy();
    expect(
      screen.getByText(
        formatReviewUi(REVIEW_UI_EN.strengthHistory.extraSetsLine, { value: '3 or more' }),
      ),
    ).toBeTruthy();
    expect(
      screen.getByText(
        formatReviewUi(REVIEW_UI_EN.strengthHistory.formLine, {
          form: REVIEW_TRANSLATION_EN.strengthForm.clean,
        }),
      ),
    ).toBeTruthy();
  });

  it('ignores tombstoned and skipped exercises and exposes sorted sessions for the chart', () => {
    const reviews = [
      review('R1', '2026-12-01', '2026-12-01T05:00:00.000Z', { sets: [set({ weightKg: 40 })] }),
      review(
        'R2',
        '2026-11-01',
        '2026-11-01T05:00:00.000Z',
        { sets: [set({ weightKg: 99 })] },
        { deletedAt: '2026-11-02T05:00:00.000Z' },
      ),
      review('R3', '2026-10-01', '2026-10-01T05:00:00.000Z', {
        skipped: true,
        skipReason: 'pain',
        sets: [],
      }),
      review('R4', '2026-12-08', '2026-12-08T05:00:00.000Z', { sets: [set({ weightKg: 45 })] }),
    ];

    const attempts = exerciseAttempts(reviews, EXERCISE);

    expect(attempts.map((attempt) => attempt.date)).toEqual(['2026-12-08', '2026-12-01']);

    const sessions = exerciseSessions(reviews, EXERCISE);

    expect(sessions.map((entry) => entry.date)).toEqual(['2026-12-01', '2026-12-08']);
    expect(sessions.every((entry) => entry.sets.length === 1)).toBe(true);
  });
});
