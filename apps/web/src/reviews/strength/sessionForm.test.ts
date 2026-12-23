import {
  strengthReviewSchema,
  type PlannedSession,
  type StrengthExerciseReview,
  type StrengthReview,
} from '@coach/shared';
import { describe, expect, it } from 'vitest';

import {
  MAX_SETS_PER_EXERCISE,
  addSet,
  buildStrengthDraft,
  canRecordEffort,
  emptyStrengthForm,
  exerciseFormFromReview,
  exerciseReviewFromForm,
  isAfterSessionOnly,
  isSetConfirmable,
  prefillExercises,
  removeSet,
  sessionFormToReview,
  skipExercise,
  strengthDueInstant,
  strengthFormFromDraft,
  strengthFormFromReview,
  toggleSetDone,
  type StrengthExerciseForm,
  type StrengthSessionFormState,
  type StrengthSetForm,
} from './sessionForm';

/**
 * The 7C strength session form rules (REQ-F03-3 … REQ-F03-8, AC-F03-3 … AC-F03-8).
 *
 * Everything here is pure: no React tree, no store, no clock. The expected shapes are the shared
 * `strengthReviewSchema` / `strengthExerciseReviewSchema` / `strengthSetSchema` records.
 */

const NOW = '2026-12-06T05:00:00.000Z';
const LATER = '2026-12-07T09:30:00.000Z';
const TIME_ZONE = 'Asia/Jakarta';
const SESSION_ID = '01J000000000000000000000S1';

const SESSION: PlannedSession = {
  id: SESSION_ID,
  weekNo: 1,
  day: 'sun',
  date: '2026-12-06',
  slot: 'strength',
  kind: 'strength',
  title: 'Strength A',
  plannedDistanceM: 0,
  targets: [],
  strengthTemplate: 'A',
  templateSessionId: 'strength-a',
};

function set(overrides: Partial<StrengthSetForm> = {}): StrengthSetForm {
  return {
    setNo: 1,
    plannedReps: 8,
    plannedWeightKg: null,
    reps: 8,
    weightKg: 40,
    done: false,
    ...overrides,
  };
}

function exercise(overrides: Partial<StrengthExerciseForm> = {}): StrengthExerciseForm {
  return {
    exerciseId: 'squat-or-leg-press',
    name: 'Squat or leg press',
    sets: [set()],
    skipped: false,
    skipReason: null,
    repsInReserve: null,
    extraSetsPossible: null,
    form: null,
    difficulty: null,
    jointDiscomfort: { area: null, severity: null },
    ...overrides,
  };
}

function review(overrides: Partial<StrengthReview> = {}): StrengthReview {
  return {
    id: '01J000000000000000000000R1',
    schemaVersion: 1,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    plannedSessionId: '01J000000000000000000000S0',
    date: '2026-12-01',
    template: 'A',
    exercises: [],
    strengthFeel: 3,
    rpe: 6,
    challenges: [],
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    reviewedAt: NOW,
    lateByHours: 0,
    ...overrides,
  };
}

describe('prefillExercises (REQ-F03-3, AC-F03-3)', () => {
  it('falls back to the template planned reps with an empty weight (0, never done)', () => {
    const exercises = prefillExercises({ template: 'A', lastReviews: [] });

    expect(exercises).toHaveLength(5);

    const first = exercises[0];

    expect(first?.exerciseId).toBe('squat-or-leg-press');
    expect(first?.sets).toHaveLength(3);
    expect(first?.sets.map((row) => row.setNo)).toEqual([1, 2, 3]);

    for (const row of first?.sets ?? []) {
      expect(row).toEqual({
        setNo: row.setNo,
        plannedReps: 8,
        plannedWeightKg: null,
        reps: 8,
        weightKg: 0,
        done: false,
      });
    }
  });

  it('prefills from the last review that logged the exercise: its last completed set', () => {
    const older = review({
      id: '01J000000000000000000000R2',
      reviewedAt: '2026-11-20T05:00:00.000Z',
      exercises: [
        {
          exerciseId: 'squat-or-leg-press',
          sets: [
            { setNo: 1, plannedReps: 8, plannedWeightKg: null, reps: 8, weightKg: 30, done: true },
          ],
        },
      ],
    });
    const newer = review({
      id: '01J000000000000000000000R3',
      reviewedAt: '2026-12-01T05:00:00.000Z',
      exercises: [
        {
          exerciseId: 'squat-or-leg-press',
          sets: [
            { setNo: 1, plannedReps: 8, plannedWeightKg: null, reps: 8, weightKg: 50, done: true },
            { setNo: 2, plannedReps: 8, plannedWeightKg: null, reps: 6, weightKg: 50, done: true },
            { setNo: 3, plannedReps: 8, plannedWeightKg: null, reps: 0, weightKg: 0, done: false },
          ],
        },
      ],
    });

    const exercises = prefillExercises({ template: 'A', lastReviews: [older, newer] });
    const first = exercises[0];

    expect(first?.sets).toHaveLength(3);

    for (const row of first?.sets ?? []) {
      expect(row.reps).toBe(6);
      expect(row.weightKg).toBe(50);
      expect(row.done).toBe(false);
      expect(row.plannedReps).toBe(8);
    }

    // The other exercises of the template have no history: they stay on the template.
    expect(exercises[1]?.sets[0]?.weightKg).toBe(0);
  });

  it('ignores tombstoned reviews and reviews that completed no set of the exercise', () => {
    const tombstoned = review({
      deletedAt: LATER,
      reviewedAt: '2026-12-05T05:00:00.000Z',
      exercises: [
        {
          exerciseId: 'squat-or-leg-press',
          sets: [
            { setNo: 1, plannedReps: 8, plannedWeightKg: null, reps: 8, weightKg: 99, done: true },
          ],
        },
      ],
    });
    const unfinished = review({
      reviewedAt: '2026-12-04T05:00:00.000Z',
      exercises: [
        {
          exerciseId: 'squat-or-leg-press',
          sets: [
            { setNo: 1, plannedReps: 8, plannedWeightKg: null, reps: 8, weightKg: 77, done: false },
          ],
        },
      ],
    });
    const usable = review({
      reviewedAt: '2026-12-02T05:00:00.000Z',
      exercises: [
        {
          exerciseId: 'squat-or-leg-press',
          sets: [
            { setNo: 1, plannedReps: 8, plannedWeightKg: null, reps: 8, weightKg: 45, done: true },
          ],
        },
      ],
    });

    const first = prefillExercises({
      template: 'A',
      lastReviews: [tombstoned, unfinished, usable],
    })[0];

    expect(first?.sets[0]?.weightKg).toBe(45);
  });
});

describe('set rules (REQ-F03-4, AC-F03-4)', () => {
  it('toggles done when the set has a numeric reps and weight', () => {
    const pending = set();
    const done = toggleSetDone(pending);

    expect(done.done).toBe(true);
    expect(done).not.toBe(pending);
    expect(toggleSetDone(done).done).toBe(false);
  });

  it('refuses to confirm while the weight is empty or non-numeric, and at the bounds', () => {
    const empty = set({ weightKg: null });

    expect(isSetConfirmable(empty)).toBe(false);
    expect(toggleSetDone(empty)).toBe(empty);

    const nonNumeric = set({ weightKg: Number.NaN });

    expect(toggleSetDone(nonNumeric)).toBe(nonNumeric);

    expect(toggleSetDone(set({ reps: null })).done).toBe(false);
    expect(toggleSetDone(set({ reps: 101 })).done).toBe(false);
    expect(toggleSetDone(set({ weightKg: 500 })).done).toBe(true);
    expect(toggleSetDone(set({ weightKg: 0 })).done).toBe(true);
    expect(toggleSetDone(set({ weightKg: 500.5 })).done).toBe(false);
    expect(toggleSetDone(set({ weightKg: -1 })).done).toBe(false);
  });

  it('adds a set up to the 20-set ceiling, copying the previous values unconfirmed', () => {
    const sets = [set(), set({ setNo: 2, reps: 6, weightKg: 55, done: true })];
    const added = addSet(sets);

    expect(added).toHaveLength(3);
    expect(added[2]).toEqual({
      setNo: 3,
      plannedReps: 8,
      plannedWeightKg: null,
      reps: 6,
      weightKg: 55,
      done: false,
    });

    // With a confirmed set earlier in the list, the new row copies that one ("same weight again").
    const copied = addSet([
      set({ reps: 10, weightKg: 65, done: true }),
      set({ setNo: 2, weightKg: null }),
    ]);

    expect(copied[2]).toMatchObject({ setNo: 3, reps: 10, weightKg: 65, done: false });

    let full: readonly StrengthSetForm[] = [];

    for (let index = 0; index < MAX_SETS_PER_EXERCISE; index += 1) {
      full = addSet(full);
    }

    expect(full).toHaveLength(MAX_SETS_PER_EXERCISE);
    expect(addSet(full)).toBe(full);
  });

  it('removes a set and renumbers the rest 1..n, keeping the last one', () => {
    const sets = [set(), set({ setNo: 2 }), set({ setNo: 3 })];
    const removed = removeSet(sets, 2);

    expect(removed.map((row) => row.setNo)).toEqual([1, 2]);
    expect(removed).toHaveLength(2);
    expect(sets[1]?.setNo).toBe(2);

    const single = [set()];

    expect(removeSet(single, 1)).toBe(single);
    expect(removeSet(sets, 9)).toBe(sets);
  });
});

describe('canRecordEffort and skipExercise (REQ-F03-5, REQ-F03-6)', () => {
  it('allows the two effort answers only once a set is done', () => {
    expect(canRecordEffort(exercise())).toBe(false);
    expect(canRecordEffort(exercise({ sets: [set({ done: true })] }))).toBe(true);
    expect(canRecordEffort({ sets: [{ done: false }, { done: true }] })).toBe(true);
    expect(canRecordEffort(null)).toBe(false);
    expect(canRecordEffort({})).toBe(false);
  });

  it('skips with a reason, keeps the values, and restores them on un-skip', () => {
    const started = exercise({
      sets: [set({ done: true })],
      repsInReserve: 2,
      extraSetsPossible: 1,
      form: 'clean',
      difficulty: 'as_expected',
      jointDiscomfort: { area: 'knee', severity: 3 },
    });
    const skipped = skipExercise(started, 'no_equipment');

    expect(skipped.skipped).toBe(true);
    expect(skipped.skipReason).toBe('no_equipment');
    expect(skipped.sets).toEqual(started.sets);
    expect(skipped.repsInReserve).toBe(2);

    const restored = skipExercise(skipped, null);

    expect(restored.skipped).toBe(false);
    expect(restored.skipReason).toBeNull();
    expect(restored.sets).toEqual(started.sets);
    expect(restored.form).toBe('clean');
    expect(restored.jointDiscomfort).toEqual({ area: 'knee', severity: 3 });
  });

  it('clears the sets and effort answers of a skipped exercise on save', () => {
    const skipped = skipExercise(
      exercise({ sets: [set({ done: true })], repsInReserve: 3, form: 'ok' }),
      'pain',
    );

    expect(exerciseReviewFromForm(skipped)).toEqual({
      exerciseId: 'squat-or-leg-press',
      skipped: true,
      skipReason: 'pain',
      sets: [],
      jointDiscomfort: null,
    });
  });
});

describe('exerciseReviewFromForm (REQ-F03-4 … REQ-F03-7)', () => {
  it('stores the logged sets, renumbering them and clamping unanswered values', () => {
    const stored = exerciseReviewFromForm(
      exercise({
        sets: [
          set({ done: true }),
          set({ setNo: 5, weightKg: null, reps: null, plannedReps: 8 }),
          set({ setNo: 6, reps: 12, weightKg: 0 }),
        ],
      }),
    );

    expect(stored.sets).toEqual([
      {
        setNo: 1,
        plannedReps: 8,
        plannedWeightKg: null,
        reps: 8,
        weightKg: 40,
        done: true,
      },
      {
        setNo: 2,
        plannedReps: 8,
        plannedWeightKg: null,
        reps: 8,
        weightKg: 0,
        done: false,
      },
      { setNo: 3, plannedReps: 8, plannedWeightKg: null, reps: 12, weightKg: 0, done: false },
    ]);
  });

  it('records the effort answers only with a done set, so the shared schema accepts them', () => {
    const withoutDone = exerciseReviewFromForm(
      exercise({ repsInReserve: 4, extraSetsPossible: 3, form: 'breaking_down' }),
    );

    expect(withoutDone.repsInReserve).toBeUndefined();
    expect(withoutDone.extraSetsPossible).toBeUndefined();
    expect(withoutDone.form).toBe('breaking_down');

    const withDone = exerciseReviewFromForm(
      exercise({
        sets: [set({ done: true })],
        repsInReserve: 4,
        extraSetsPossible: 3,
        form: 'ok',
        difficulty: 'harder',
        jointDiscomfort: { area: 'lower_back', severity: 10 },
      }),
    );

    expect(withDone.repsInReserve).toBe(4);
    expect(withDone.extraSetsPossible).toBe(3);
    expect(withDone.difficulty).toBe('harder');
    expect(withDone.jointDiscomfort).toEqual({ area: 'lower_back', severity: 10 });
  });

  it('keeps jointDiscomfort null while untouched or half answered', () => {
    expect(exerciseReviewFromForm(exercise()).jointDiscomfort).toBeNull();
    expect(
      exerciseReviewFromForm(exercise({ jointDiscomfort: { area: 'knee', severity: null } }))
        .jointDiscomfort,
    ).toBeNull();
    expect(
      exerciseReviewFromForm(exercise({ jointDiscomfort: { area: null, severity: 4 } }))
        .jointDiscomfort,
    ).toBeNull();
    expect(
      exerciseReviewFromForm(exercise({ jointDiscomfort: { area: 'knee', severity: 11 } }))
        .jointDiscomfort,
    ).toBeNull();
    expect(
      exerciseReviewFromForm(exercise({ jointDiscomfort: { area: 'knee', severity: 0 } }))
        .jointDiscomfort,
    ).toEqual({ area: 'knee', severity: 0 });
  });

  it('round-trips a stored exercise through the form, keeping a typed weight and an empty one', () => {
    const stored: StrengthExerciseReview = {
      exerciseId: 'squat-or-leg-press',
      sets: [
        { setNo: 1, plannedReps: 8, plannedWeightKg: null, reps: 8, weightKg: 40, done: true },
        { setNo: 2, plannedReps: 8, plannedWeightKg: null, reps: 8, weightKg: 0, done: false },
      ],
      repsInReserve: 2,
      extraSetsPossible: 1,
      form: 'clean',
      difficulty: 'easier',
      jointDiscomfort: { area: 'knee', severity: 2 },
    };
    const form = exerciseFormFromReview(stored);

    expect(form.name).toBe('Squat or leg press');
    expect(form.sets[0]?.weightKg).toBe(40);
    expect(form.sets[1]?.weightKg).toBeNull();
    expect(form.jointDiscomfort).toEqual({ area: 'knee', severity: 2 });

    const back = exerciseReviewFromForm(form);

    expect(back.sets).toEqual(stored.sets);
    expect(back.sets[1]).toEqual({
      setNo: 2,
      plannedReps: 8,
      plannedWeightKg: null,
      reps: 8,
      weightKg: 0,
      done: false,
    });
  });
});

describe('sessionFormToReview (card §Interface Contract)', () => {
  it('stages a new session: no after-session block means no record, only those issues', () => {
    const form: StrengthSessionFormState = {
      template: 'A',
      exercises: prefillExercises({ template: 'A', lastReviews: [] }).map(exerciseFormFromReview),
    };
    const result = sessionFormToReview({
      form,
      session: SESSION,
      now: NOW,
      timeZone: TIME_ZONE,
      dueInstant: strengthDueInstant(SESSION.date, TIME_ZONE),
    });

    expect(result.review).toBeNull();
    expect(isAfterSessionOnly(result.errors)).toBe(true);
    expect(result.errors.map((issue) => issue.path).sort()).toEqual([
      'challenges',
      'pain',
      'painLabel',
      'painLevel',
      'rpe',
      'strengthFeel',
    ]);
  });

  it('refuses a form with no template', () => {
    const result = sessionFormToReview({
      form: emptyStrengthForm(),
      session: SESSION,
      now: NOW,
      timeZone: TIME_ZONE,
      dueInstant: '',
    });

    expect(result.review).toBeNull();
    expect(result.errors).toEqual([
      { path: 'template', message: 'A strength template (A, B or C) is required' },
    ]);
    expect(isAfterSessionOnly(result.errors)).toBe(false);
  });

  it('refuses an exercise id the shared schema cannot carry', () => {
    const result = sessionFormToReview({
      form: {
        template: 'A',
        exercises: [exercise({ exerciseId: 'x'.repeat(120) })],
      },
      session: SESSION,
      previous: review(),
      now: NOW,
      timeZone: TIME_ZONE,
      dueInstant: '',
    });

    expect(result.review).toBeNull();
    expect(result.errors.some((issue) => issue.path === 'exercises.0.exerciseId')).toBe(true);
  });

  it('edits an existing review: keeps id/createdAt, advances updatedAt and its after-session block', () => {
    const previous = review({
      id: '01J000000000000000000000R9',
      createdAt: '2026-12-01T05:00:00.000Z',
      updatedAt: '2026-12-01T05:00:00.000Z',
      plannedSessionId: SESSION_ID,
      date: SESSION.date,
      strengthFeel: 4,
      rpe: 7,
      energyBefore: 3,
      challenges: ['low_energy'],
      note: 'felt good',
    });
    const form = strengthFormFromReview({
      ...previous,
      exercises: [{ exerciseId: 'squat-or-leg-press', sets: [] }],
    });

    expect(form.template).toBe('A');

    const edited: StrengthSessionFormState = {
      ...form,
      exercises: form.exercises.map((row) =>
        row.exerciseId === 'squat-or-leg-press'
          ? {
              ...row,
              sets: [set({ done: true })],
              repsInReserve: 1,
              extraSetsPossible: 0,
              form: 'clean',
              difficulty: 'as_expected',
            }
          : row,
      ),
    };
    const result = sessionFormToReview({
      form: edited,
      session: SESSION,
      previous,
      now: LATER,
      timeZone: TIME_ZONE,
      dueInstant: strengthDueInstant(SESSION.date, TIME_ZONE),
    });

    expect(result.errors).toEqual([]);

    const stored = result.review;

    expect(stored).not.toBeNull();
    expect(stored?.id).toBe(previous.id);
    expect(stored?.createdAt).toBe(previous.createdAt);
    expect(stored?.updatedAt).toBe(LATER);
    expect(stored?.reviewedAt).toBe(LATER);
    expect(stored?.plannedSessionId).toBe(SESSION_ID);
    expect(stored?.template).toBe('A');
    expect(stored?.strengthFeel).toBe(4);
    expect(stored?.rpe).toBe(7);
    expect(stored?.energyBefore).toBe(3);
    expect(stored?.challenges).toEqual(['low_energy']);
    expect(stored?.note).toBe('felt good');
    // 2026-12-06 local noon in Asia/Jakarta is 05:00Z; the edit is 28.5 h later.
    expect(stored?.lateByHours).toBe(28.5);
    expect(stored?.exercises[0]?.repsInReserve).toBe(1);
    expect(stored?.exercises[0]?.sets[0]?.done).toBe(true);
    expect(strengthReviewSchema.safeParse(stored).success).toBe(true);
  });

  it('reports an unusable anchor or clock as an issue instead of throwing', () => {
    const result = sessionFormToReview({
      form: { template: 'A', exercises: [] },
      session: SESSION,
      previous: review(),
      now: 'not-an-instant',
      timeZone: TIME_ZONE,
      dueInstant: '',
    });

    expect(result.review).toBeNull();
    expect(result.errors).toHaveLength(1);
    expect(isAfterSessionOnly(result.errors)).toBe(false);
  });
});

describe('buildStrengthDraft and restore (REQ-F03-7, AC-F03-8)', () => {
  it('writes one draft row for the strength target and restores the form from it', () => {
    const form: StrengthSessionFormState = {
      template: 'A',
      exercises: [
        exercise({ sets: [set({ done: true }), set({ setNo: 2, weightKg: null })] }),
        exercise({ exerciseId: 'romanian-deadlift', name: 'Romanian deadlift', sets: [set()] }),
      ],
    };
    const draft = buildStrengthDraft(form, { sessionId: SESSION_ID, now: NOW });

    expect(draft).not.toBeNull();
    expect(draft?.targetKey).toBe(`strength:${SESSION_ID}`);
    expect(draft?.kind).toBe('strength');
    expect(draft?.form.template).toBe('A');
    expect(draft?.form.exercises).toHaveLength(2);
    expect(draft?.form.exercises?.[0]?.sets[1]).toEqual({
      setNo: 2,
      plannedReps: 8,
      plannedWeightKg: null,
      reps: 8,
      weightKg: 0,
      done: false,
    });
    expect(draft?.form.exercises?.[0]?.jointDiscomfort).toBeNull();

    const again = buildStrengthDraft(form, {
      sessionId: SESSION_ID,
      now: LATER,
      previous: draft,
    });

    expect(again?.id).toBe(draft?.id);
    expect(again?.createdAt).toBe(draft?.createdAt);
    expect(again?.updatedAt).toBe(LATER);

    const restored = strengthFormFromDraft(draft?.form ?? {});

    expect(restored.template).toBe('A');
    expect(restored.exercises).toHaveLength(2);
    expect(restored.exercises[0]?.sets[0]?.done).toBe(true);
    expect(restored.exercises[0]?.sets[1]?.weightKg).toBeNull();
    expect(restored.exercises[1]?.name).toBe('Romanian deadlift');
  });

  it('writes a draft even before a template is chosen (the picker state is not lost)', () => {
    const draft = buildStrengthDraft(emptyStrengthForm(), { sessionId: SESSION_ID, now: NOW });

    expect(draft?.targetKey).toBe(`strength:${SESSION_ID}`);
    expect(draft?.form).toEqual({});
  });
});
