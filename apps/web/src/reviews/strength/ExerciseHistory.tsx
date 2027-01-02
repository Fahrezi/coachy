import type { ReactElement } from 'react';

import {
  REVIEW_TRANSLATION_EN,
  type StrengthExerciseReview,
  type StrengthForm,
  type StrengthReview,
  type StrengthSet,
} from '@coach/shared';

import { Card } from '../../components/ui/card';
import { REVIEW_UI_EN, formatReviewUi } from '../translation';

/**
 * Previous values of one exercise (Review §3.1/§3.2, REQ-F04-5, AC-F04-5).
 *
 * The last two live attempts of the same `exerciseId` — newest `reviewedAt` first — each showing
 * its completed sets (`reps x weight kg` per set), `repsInReserve`, `extraSetsPossible` and
 * `form`, with an honest "No history yet" state when the exercise has never been logged.
 *
 * Pure render: it reads no store, clock or network; the parent hands in the reviews it already
 * read. Every label comes from the translation files and every value is rendered as text.
 */
export interface ExerciseAttempt {
  readonly reviewId: string;
  readonly date: string;
  readonly reviewedAt: string;
  readonly sets: readonly StrengthSet[];
  readonly repsInReserve?: number;
  readonly extraSetsPossible?: number;
  readonly form?: StrengthForm;
}

export interface ExerciseHistoryProps {
  readonly reviews: readonly StrengthReview[];
  readonly exerciseId: string;
}

/** The stored exercise entry of one review for `exerciseId`, when it logged any set. */
function loggedExercise(review: StrengthReview, exerciseId: string): StrengthExerciseReview | null {
  const exercise = review.exercises.find((candidate) => candidate.exerciseId === exerciseId);

  if (exercise === undefined || exercise.skipped === true) {
    return null;
  }

  return Array.isArray(exercise.sets) && exercise.sets.length > 0 ? exercise : null;
}

/**
 * The attempts of one exercise across the live reviews, newest first (total order on
 * `reviewedAt`, `updatedAt` then `id`, so equal instants never reorder unpredictably).
 */
export function exerciseAttempts(
  reviews: readonly StrengthReview[],
  exerciseId: string,
): readonly ExerciseAttempt[] {
  if (!Array.isArray(reviews)) {
    return [];
  }

  const attempts: { readonly attempt: ExerciseAttempt; readonly updatedAt: string }[] = [];

  for (const review of reviews) {
    if (review === null || review === undefined || review.deletedAt !== null) {
      continue;
    }

    if (typeof exerciseId !== 'string' || exerciseId === '') {
      continue;
    }

    const exercise = loggedExercise(review, exerciseId);

    if (exercise === null) {
      continue;
    }

    const sets = exercise.sets.slice().sort((left, right) => left.setNo - right.setNo);

    attempts.push({
      updatedAt: review.updatedAt,
      attempt: {
        reviewId: review.id,
        date: review.date,
        reviewedAt: review.reviewedAt,
        sets,
        ...(exercise.repsInReserve === undefined ? {} : { repsInReserve: exercise.repsInReserve }),
        ...(exercise.extraSetsPossible === undefined
          ? {}
          : { extraSetsPossible: exercise.extraSetsPossible }),
        ...(exercise.form === undefined ? {} : { form: exercise.form }),
      },
    });
  }

  attempts.sort((left, right) => compareAttemptsNewestFirst(left, right));

  return Object.freeze(attempts.map((entry) => entry.attempt));
}

function compareAttemptsNewestFirst(
  left: { readonly attempt: ExerciseAttempt; readonly updatedAt: string },
  right: { readonly attempt: ExerciseAttempt; readonly updatedAt: string },
): number {
  const byReviewedAt = compareInstantsDesc(left.attempt.reviewedAt, right.attempt.reviewedAt);

  if (byReviewedAt !== 0) {
    return byReviewedAt;
  }

  const byUpdatedAt = compareInstantsDesc(left.updatedAt, right.updatedAt);

  if (byUpdatedAt !== 0) {
    return byUpdatedAt;
  }

  if (left.attempt.reviewId === right.attempt.reviewId) {
    return 0;
  }

  return left.attempt.reviewId < right.attempt.reviewId ? 1 : -1;
}

function compareInstantsDesc(left: string, right: string): number {
  const leftMs = Date.parse(left);
  const rightMs = Date.parse(right);
  const leftValue = Number.isFinite(leftMs) ? leftMs : 0;
  const rightValue = Number.isFinite(rightMs) ? rightMs : 0;

  if (leftValue === rightValue) {
    return 0;
  }

  return leftValue < rightValue ? 1 : -1;
}

/** The chart sessions of one exercise, ascending by local date (ties keep review order). */
export function exerciseSessions(
  reviews: readonly StrengthReview[],
  exerciseId: string,
): readonly { readonly date: string; readonly sets: readonly StrengthSet[] }[] {
  const attempts = exerciseAttempts(reviews, exerciseId);

  return attempts
    .slice()
    .sort((left, right) => {
      if (left.date !== right.date) {
        return left.date < right.date ? -1 : 1;
      }

      const leftMs = Date.parse(left.reviewedAt);
      const rightMs = Date.parse(right.reviewedAt);
      const leftValue = Number.isFinite(leftMs) ? leftMs : 0;
      const rightValue = Number.isFinite(rightMs) ? rightMs : 0;

      if (leftValue === rightValue) {
        return 0;
      }

      return leftValue < rightValue ? -1 : 1;
    })
    .map((attempt) => ({ date: attempt.date, sets: attempt.sets }));
}

/** The two most recent attempts with their set lines and effort answers. */
export function ExerciseHistory({ reviews, exerciseId }: ExerciseHistoryProps): ReactElement {
  const attempts = exerciseAttempts(reviews, exerciseId).slice(0, 2);

  return (
    <Card asChild>
      <section className="flex flex-col gap-2 p-4 text-[var(--foreground)]">
        <p className="text-sm font-semibold text-[var(--foreground)]">
          {REVIEW_UI_EN.strengthHistory.heading}
        </p>

        {attempts.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">
            {REVIEW_UI_EN.strengthHistory.empty}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {attempts.map((attempt) => (
              <li key={attempt.reviewId} className="flex flex-col gap-1">
                <p className="text-sm font-medium text-[var(--foreground)]">{attempt.date}</p>
                <ul className="flex flex-col gap-1">
                  {attempt.sets.map((set) => (
                    <li key={set.setNo} className="text-sm text-[var(--muted-foreground)]">
                      {formatReviewUi(REVIEW_UI_EN.strengthHistory.setLine, {
                        set: String(set.setNo),
                        reps: String(set.reps),
                        weight: String(set.weightKg),
                      })}
                    </li>
                  ))}
                </ul>

                {attempt.repsInReserve === undefined ? null : (
                  <p className="text-sm text-[var(--muted-foreground)]">
                    {formatReviewUi(REVIEW_UI_EN.strengthHistory.repsInReserveLine, {
                      value: repsInReserveLabel(attempt.repsInReserve),
                    })}
                  </p>
                )}

                {attempt.extraSetsPossible === undefined ? null : (
                  <p className="text-sm text-[var(--muted-foreground)]">
                    {formatReviewUi(REVIEW_UI_EN.strengthHistory.extraSetsLine, {
                      value: extraSetsLabel(attempt.extraSetsPossible),
                    })}
                  </p>
                )}

                {attempt.form === undefined ? null : (
                  <p className="text-sm text-[var(--muted-foreground)]">
                    {formatReviewUi(REVIEW_UI_EN.strengthHistory.formLine, {
                      form: REVIEW_TRANSLATION_EN.strengthForm[attempt.form],
                    })}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </Card>
  );
}

/** The visible value of reps in reserve: the top value means "4 or more". */
function repsInReserveLabel(value: number): string {
  return value >= 4 ? REVIEW_UI_EN.strengthSession.repsInReserveOrMore : String(value);
}

/** The visible value of extra sets possible: the top value means "3 or more". */
function extraSetsLabel(value: number): string {
  return value >= 3 ? REVIEW_UI_EN.strengthSession.extraSetsOrMore : String(value);
}
