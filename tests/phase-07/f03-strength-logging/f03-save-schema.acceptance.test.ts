/**
 * F03 — what the strength session form maps to (AC-F03-3/5/6/8 save side;
 * REQ-F03-3, REQ-F03-5, REQ-F03-7; card §Interface Contract `sessionFormToReview`).
 *
 * Contract under test (`sessionFormToReview({ form, session, previous?, now,
 * timeZone, dueInstant })`, pure):
 * - it returns the contracted `{ review, errors }` shape and never throws on a
 *   well-typed input; it **never returns a review the shared `strengthReviewSchema`
 *   refuses** — a record that fails validation is staged as errors, never saved;
 * - **editing**: with `previous` (a saved `StrengthReview`, which already carries
 *   the F04 after-session fields) the record keeps its `id` and `createdAt`,
 *   advances `updatedAt` to the injected `now`, and recomputes `reviewedAt` and
 *   `lateByHours` from the DR-87 noon anchor (AC-F03-8);
 * - **skip clears on save**: a skipped exercise is written `skipped: true` with its
 *   `skipReason` and **no sets and no effort answers** (REQ-F03-5);
 * - boundaries round-trip (repsInReserve 0/4, extraSetsPossible 0/3, weight 0/500,
 *   reps 0/100, 20 sets) and out-of-range input is refused rather than repaired.
 *
 * The `dueInstant` handed in is the session's DR-87 anchor (`TODAY_ANCHOR` for the
 * 2026-12-07 session), so a review written at `FIXED_NOW` (1 h later) stores
 * `lateByHours: 1`.
 */
import { describe, expect, it } from 'vitest';

import { strengthReviewSchema, type PlannedSession, type StrengthReview } from '@coach/shared';

import {
  FIXED_NOW,
  FIXED_TIME_ZONE,
  TODAY_DUE_INSTANT,
  YESTERDAY_ANCHOR,
  completedExercises,
  completedForm,
  doneExercise,
  errorsOf,
  lastReview,
  prefillExercises,
  reviewOf,
  sessionFormToReview,
  skipExercise,
  strengthForm,
  strengthTemplates,
  strengthToday,
  strengthYesterdaySession,
  type SessionFormResult,
} from './f03-fixtures';

const TEMPLATE_A = strengthTemplates().A.exercises;

/** One valid set of template A, `done` and weighted. */
function set(reps: number, weightKg: number, done = true): Record<string, unknown> {
  return { setNo: 1, plannedReps: 8, plannedWeightKg: null, reps, weightKg, done };
}

/** Build a review for `session`, capturing a throw instead of letting it escape. */
function build(input: {
  readonly form: Record<string, unknown>;
  readonly session: PlannedSession;
  readonly previous?: StrengthReview;
  readonly now?: string;
  readonly dueInstant?: string;
}): { readonly result?: SessionFormResult; readonly threw?: unknown } {
  try {
    return {
      result: sessionFormToReview({
        form: input.form,
        session: input.session,
        ...(input.previous === undefined ? {} : { previous: input.previous }),
        now: input.now ?? FIXED_NOW,
        timeZone: FIXED_TIME_ZONE,
        dueInstant: input.dueInstant ?? TODAY_DUE_INSTANT,
      }),
    };
  } catch (error) {
    return { threw: error };
  }
}

/** A saved review of the "today" session, so an edit has a `previous` to keep. */
function previousForToday(): StrengthReview {
  const session = strengthToday('A');

  return lastReview([doneExercise(TEMPLATE_A[0]?.exerciseId ?? '')], {
    plannedSessionId: session.id,
    date: session.date,
    template: 'A',
    createdAt: '2026-12-06T05:00:00.000Z',
    updatedAt: '2026-12-06T05:00:00.000Z',
    reviewedAt: '2026-12-06T05:00:00.000Z',
    lateByHours: 0,
  });
}

describe('AC-F03-8 — sessionFormToReview returns { review, errors } and never a schema-invalid record', () => {
  it('answers the contracted shape for an F03-only form, validating anything it returns', () => {
    const session = strengthToday('A');
    const outcome = build({ form: completedForm('A'), session });
    const result = outcome.result;

    expect(result, 'sessionFormToReview returns a result (or refuses outright)').toBeDefined();
    expect(typeof result, 'the result is an object').toBe('object');

    const review = reviewOf(result ?? {});

    if (review === null) {
      // F03 stages while the F04 after-session fields are absent (card §Risks): it must say why.
      expect(
        errorsOf(result ?? {}).length,
        'a staged result carries the reasons it could not be saved',
      ).toBeGreaterThan(0);
      return;
    }

    const parsed = strengthReviewSchema.safeParse(review);
    expect(
      parsed.success,
      `a returned review must satisfy strengthReviewSchema: ${JSON.stringify(review)}`,
    ).toBe(true);
    expect(review.template, 'the chosen template is stored').toBe('A');
    expect(review.date, 'the session date').toBe(session.date);
    expect(review.plannedSessionId, 'the planned session it belongs to').toBe(session.id);
    expect(review.exercises.length, 'every template exercise').toBe(TEMPLATE_A.length);
  });

  it('keeps id and createdAt, advances updatedAt and recomputes reviewedAt + lateByHours from the anchor when editing', () => {
    const session = strengthToday('A');
    const previous = previousForToday();
    const outcome = build({ form: completedForm('A'), session, previous });
    const review = reviewOf(outcome.result ?? {});

    expect(
      review,
      'AC-F03-8: reopening a saved review must save an edit — the record already carries the ' +
        'F04 after-session fields. ' +
        `errors: ${JSON.stringify(errorsOf(outcome.result ?? {}))}` +
        (outcome.threw === undefined ? '' : ` threw: ${String(outcome.threw)}`),
    ).not.toBeNull();

    if (review === null) {
      return;
    }

    expect(review.id, 'an edit, not a second record').toBe(previous.id);
    expect(review.createdAt, 'createdAt is kept').toBe(previous.createdAt);
    expect(review.updatedAt, 'updatedAt comes from the injected clock').toBe(FIXED_NOW);
    expect(
      Date.parse(review.updatedAt),
      'updatedAt advances past the stored value',
    ).toBeGreaterThan(Date.parse(previous.updatedAt));
    expect(review.reviewedAt, 'reviewedAt comes from the injected clock').toBe(FIXED_NOW);
    expect(review.lateByHours, 'recomputed from the DR-87 noon anchor: 06:00Z - 05:00Z = 1 h').toBe(
      1,
    );
    expect(review.template).toBe('A');
    expect(review.exercises.length, 'every template exercise is in the record').toBe(
      TEMPLATE_A.length,
    );
    expect(strengthReviewSchema.safeParse(review).success, JSON.stringify(review)).toBe(true);
  });

  it('a late session stores lateByHours from its own noon anchor (2026-12-06 -> 25 h at FIXED_NOW)', () => {
    const session = strengthYesterdaySession('A');
    const previous = lastReview([doneExercise(TEMPLATE_A[0]?.exerciseId ?? '')], {
      plannedSessionId: session.id,
      date: session.date,
      template: 'A',
      createdAt: '2026-12-06T06:00:00.000Z',
      updatedAt: '2026-12-06T06:00:00.000Z',
      reviewedAt: '2026-12-06T06:00:00.000Z',
      lateByHours: 25,
    });

    const outcome = build({
      form: completedForm('A'),
      session,
      previous,
      dueInstant: YESTERDAY_ANCHOR,
    });
    const review = reviewOf(outcome.result ?? {});

    expect(
      review,
      `a saved review of the late session must save: ${JSON.stringify(errorsOf(outcome.result ?? {}))}`,
    ).not.toBeNull();

    if (review === null) {
      return;
    }

    expect(review.date).toBe('2026-12-06');
    expect(review.lateByHours, '2026-12-07T06:00Z is 25 h past the 2026-12-06 noon anchor').toBe(
      25,
    );
    expect(review.reviewedAt).toBe(FIXED_NOW);
    expect(strengthReviewSchema.safeParse(review).success, JSON.stringify(review)).toBe(true);
  });
});

describe('AC-F03-5 — a skipped exercise is saved skipped with its reason and no sets or effort answers', () => {
  it('clears the sets and the effort answers of the skipped exercise on save', () => {
    const session = strengthToday('A');
    const target = TEMPLATE_A[0] as (typeof TEMPLATE_A)[number];
    const previous = previousForToday();

    const formExercises = completedExercises('A').map((exercise) => {
      if (exercise.exerciseId !== target.exerciseId) {
        return exercise;
      }

      return skipExercise(
        { ...exercise, repsInReserve: 2, extraSetsPossible: 1, form: 'clean' },
        'pain',
      );
    });

    const outcome = build({
      form: strengthForm('A', formExercises),
      session,
      previous,
    });
    const review = reviewOf(outcome.result ?? {});

    expect(
      review,
      `the edit must save: ${JSON.stringify(errorsOf(outcome.result ?? {}))}`,
    ).not.toBeNull();

    if (review === null) {
      return;
    }

    const saved = review.exercises.find((exercise) => exercise.exerciseId === target.exerciseId);

    expect(saved?.skipped, 'the exercise is stored skipped').toBe(true);
    expect(saved?.skipReason).toBe('pain');
    expect(saved?.sets ?? [], 'REQ-F03-5: a skipped exercise clears its sets on save').toEqual([]);
    expect(saved?.repsInReserve, 'no effort answers survive a skip').toBeUndefined();
    expect(saved?.extraSetsPossible).toBeUndefined();
    expect(strengthReviewSchema.safeParse(review).success, JSON.stringify(review)).toBe(true);
  });
});

describe('AC-F03-6 / AC-F03-7 — boundaries round-trip and out-of-range input is refused', () => {
  it('round-trips repsInReserve 0/4, extraSetsPossible 0/3, weight 0/500, reps 0/100 and a 20-set exercise', () => {
    const session = strengthToday('A');
    const previous = previousForToday();
    const [first, second, third] = TEMPLATE_A as [
      (typeof TEMPLATE_A)[number],
      (typeof TEMPLATE_A)[number],
      (typeof TEMPLATE_A)[number],
    ];
    const manySets = Array.from({ length: 20 }, (_unused, index) => ({
      setNo: index + 1,
      plannedReps: 8,
      plannedWeightKg: null,
      reps: 8,
      weightKg: 40,
      done: index === 0,
    }));

    const exercises = completedExercises('A').map((exercise) => {
      if (exercise.exerciseId === first.exerciseId) {
        return {
          exerciseId: first.exerciseId,
          sets: [set(0, 0)],
          repsInReserve: 0,
          extraSetsPossible: 0,
        };
      }

      if (exercise.exerciseId === second.exerciseId) {
        return {
          exerciseId: second.exerciseId,
          sets: [set(100, 500)],
          repsInReserve: 4,
          extraSetsPossible: 3,
        };
      }

      if (exercise.exerciseId === third.exerciseId) {
        return { exerciseId: third.exerciseId, sets: manySets };
      }

      return exercise;
    });

    const outcome = build({ form: strengthForm('A', exercises), session, previous });
    const review = reviewOf(outcome.result ?? {});

    expect(
      review,
      `boundary values must save: ${JSON.stringify(errorsOf(outcome.result ?? {}))}`,
    ).not.toBeNull();

    if (review === null) {
      return;
    }

    const savedFirst = review.exercises.find(
      (exercise) => exercise.exerciseId === first.exerciseId,
    );
    const savedSecond = review.exercises.find(
      (exercise) => exercise.exerciseId === second.exerciseId,
    );
    const savedThird = review.exercises.find(
      (exercise) => exercise.exerciseId === third.exerciseId,
    );

    expect(savedFirst?.sets[0]?.weightKg, 'weight 0 kg is a real value').toBe(0);
    expect(savedFirst?.sets[0]?.reps, '0 reps is a real value').toBe(0);
    expect(savedFirst?.repsInReserve, 'repsInReserve 0').toBe(0);
    expect(savedFirst?.extraSetsPossible, 'extraSetsPossible 0').toBe(0);

    expect(savedSecond?.sets[0]?.weightKg, 'weight 500 kg is the ceiling').toBe(500);
    expect(savedSecond?.sets[0]?.reps, '100 reps is the ceiling').toBe(100);
    expect(savedSecond?.repsInReserve, 'repsInReserve 4 = "4 or more"').toBe(4);
    expect(savedSecond?.extraSetsPossible, 'extraSetsPossible 3 = "3 or more"').toBe(3);

    expect(savedThird?.sets.length, 'the 20-set ceiling survives the round trip').toBe(20);
    expect(savedThird?.sets.map((candidate) => candidate.setNo)).toEqual(
      Array.from({ length: 20 }, (_unused, index) => index + 1),
    );

    expect(strengthReviewSchema.safeParse(review).success, JSON.stringify(review)).toBe(true);
  });

  it('refuses an unknown template and out-of-range values instead of saving a broken record', () => {
    const session = strengthToday('A');
    const previous = previousForToday();

    // 1. An unknown template: strengthReviewSchema has no "D" (REQ-F03-2).
    const unknownTemplate = build({
      form: { template: 'D', exercises: prefillExercises({ template: 'A', lastReviews: [] }) },
      session,
      previous,
    });
    const unknownReview = reviewOf(unknownTemplate.result ?? {});

    expect(
      unknownReview === null || ['A', 'B', 'C'].includes(unknownReview.template),
      `an unknown template "D" is never stored as the review's template; got ${JSON.stringify(
        unknownReview?.template,
      )}`,
    ).toBe(true);

    if (unknownReview !== null) {
      expect(
        strengthReviewSchema.safeParse(unknownReview).success,
        'anything returned for an unknown template must still satisfy the shared schema',
      ).toBe(true);
    }

    // 2. Out-of-range answers, one per exercise of the form.
    const cases: readonly (readonly [string, Record<string, unknown>])[] = [
      ['repsInReserve 5', { sets: [set(8, 40)], repsInReserve: 5 }],
      ['extraSetsPossible 4', { sets: [set(8, 40)], extraSetsPossible: 4 }],
      ['weight 501 kg', { sets: [set(8, 501)] }],
      ['weight -1 kg', { sets: [set(8, -1)] }],
      ['reps 101', { sets: [set(101, 40)] }],
      [
        '21 sets',
        { sets: Array.from({ length: 21 }, (_u, index) => ({ ...set(8, 40), setNo: index + 1 })) },
      ],
    ];

    for (const [label, exercise] of cases) {
      // The rest of the session stays valid, so a refusal can only come from this value.
      const exercises = completedExercises('A').map((candidate, index) =>
        index === 0 ? { exerciseId: TEMPLATE_A[0]?.exerciseId ?? '', ...exercise } : candidate,
      );
      const outcome = build({ form: strengthForm('A', exercises), session, previous });
      const review = reviewOf(outcome.result ?? {});

      expect(
        outcome.threw !== undefined || review === null,
        `${label}: out-of-range input must be refused, not silently saved`,
      ).toBe(true);

      if (review !== null) {
        // If a dev clips instead of refusing, the record must still be schema-valid and in range.
        expect(
          strengthReviewSchema.safeParse(review).success,
          `${label}: any returned review must still satisfy strengthReviewSchema`,
        ).toBe(true);
      }
    }
  });
});
