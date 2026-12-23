import { strengthExerciseReviewSchema, type StrengthTemplate } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import {
  STRENGTH_TEMPLATES,
  STRENGTH_TEMPLATE_IDS,
  exerciseName,
  findTemplateExercise,
  isStrengthTemplate,
  templateExercises,
} from './templates';

/**
 * The template library (REQ-F03-1, AC-F03-1; build plan Appendix D).
 *
 * The expected content is Appendix D copied by hand: template A's five exercises, template B's
 * six and template C's five, with their planned sets and reps.
 */

const SLUG = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

describe('STRENGTH_TEMPLATES (REQ-F03-1, AC-F03-1)', () => {
  it('covers A, B and C with the Appendix D exercise counts, sets and reps', () => {
    expect(STRENGTH_TEMPLATE_IDS).toEqual(['A', 'B', 'C']);
    expect(Object.keys(STRENGTH_TEMPLATES).sort()).toEqual(['A', 'B', 'C']);

    const a = templateExercises('A');
    expect(a.map((exercise) => [exercise.plannedSets, exercise.plannedReps])).toEqual([
      [3, 8],
      [3, 8],
      [3, 8],
      [3, 12],
      [3, 30],
    ]);

    const b = templateExercises('B');
    expect(b.map((exercise) => [exercise.plannedSets, exercise.plannedReps])).toEqual([
      [3, 10],
      [3, 10],
      [3, 8],
      [3, 10],
      [3, 10],
      [3, 10],
    ]);

    const c = templateExercises('C');
    expect(c.map((exercise) => [exercise.plannedSets, exercise.plannedReps])).toEqual([
      [3, 10],
      [3, 10],
      [3, 10],
      [3, 10],
      [3, 10],
    ]);

    expect(STRENGTH_TEMPLATES.A.template).toBe('A');
    expect(STRENGTH_TEMPLATES.B.template).toBe('B');
    expect(STRENGTH_TEMPLATES.C.template).toBe('C');
  });

  it('carries English names and no invented weight', () => {
    expect(templateExercises('A')[0]?.name).toBe('Squat or leg press');
    expect(templateExercises('B')[2]?.name).toBe('Single-leg deadlift');
    expect(templateExercises('C')[4]?.name).toBe('Foam rolling');

    for (const template of STRENGTH_TEMPLATE_IDS) {
      for (const exercise of templateExercises(template)) {
        expect(exercise.name.trim()).not.toBe('');
        expect(exercise.plannedWeightKg).toBeNull();
      }
    }
  });

  it('uses unique slug-shaped ids that the shared exercise schema accepts', () => {
    const ids = STRENGTH_TEMPLATE_IDS.flatMap((template) =>
      templateExercises(template).map((exercise) => exercise.exerciseId),
    );

    expect(new Set(ids).size).toBe(ids.length);

    for (const id of ids) {
      expect(id).toMatch(SLUG);
      expect(strengthExerciseReviewSchema.safeParse({ exerciseId: id, sets: [] }).success).toBe(
        true,
      );
    }

    expect(ids).toHaveLength(16);
  });

  it('is frozen end to end, so no consumer can rewrite the plan data', () => {
    expect(Object.isFrozen(STRENGTH_TEMPLATES)).toBe(true);

    for (const template of STRENGTH_TEMPLATE_IDS) {
      const spec = STRENGTH_TEMPLATES[template];

      expect(Object.isFrozen(spec)).toBe(true);
      expect(Object.isFrozen(spec.exercises)).toBe(true);

      for (const exercise of spec.exercises) {
        expect(Object.isFrozen(exercise)).toBe(true);
      }
    }
  });
});

describe('template helpers (REQ-F03-2)', () => {
  it('templateExercises returns the frozen library list for a known letter', () => {
    expect(templateExercises('A')).toBe(STRENGTH_TEMPLATES.A.exercises);
  });

  it('templateExercises answers an unknown template with an empty list instead of throwing', () => {
    expect(templateExercises('Z' as StrengthTemplate)).toEqual([]);
    expect(templateExercises(null as unknown as StrengthTemplate)).toEqual([]);
  });

  it('isStrengthTemplate accepts only A, B and C', () => {
    expect(['A', 'B', 'C'].every((value) => isStrengthTemplate(value))).toBe(true);
    expect(isStrengthTemplate('D')).toBe(false);
    expect(isStrengthTemplate('a')).toBe(false);
    expect(isStrengthTemplate(null)).toBe(false);
  });

  it('finds an exercise across the whole library and falls back to the id for its name', () => {
    expect(findTemplateExercise('hip-mobility')?.name).toBe('Hip mobility');
    expect(findTemplateExercise('not-an-exercise')).toBeNull();
    expect(exerciseName('romanian-deadlift')).toBe('Romanian deadlift');
    expect(exerciseName('not-an-exercise')).toBe('not-an-exercise');
  });
});
