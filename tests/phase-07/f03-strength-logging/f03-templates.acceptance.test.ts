/**
 * F03 — the strength template library (AC-F03-1; REQ-F03-1, DR-87, build plan
 * Appendix D).
 *
 * Contract under test:
 * - `STRENGTH_TEMPLATES` covers **A, B and C** with build plan Appendix D's
 *   exercises: A = heavy lower body + core (5 exercises), B = full body (6),
 *   C = light (5);
 * - the exercise ids are stable, slug-shaped and unique inside a template, the
 *   names are English and readable, and **no planned weight is invented**
 *   (`plannedWeightKg: null`, DR-87);
 * - every id is usable by the shared `strengthExerciseReviewSchema` (REQ-F03-1);
 * - the library is frozen, and `templateExercises(template)` returns the spec list.
 *
 * Appendix D gives a single rep count for most exercises and a range for two of
 * template A's (`calf raise 3x12-15`, `plank 3x30-45 sec`) and none at all for
 * template C: those are asserted inside the Appendix D range / as whole positive
 * numbers of sets, never pinned to a number the plan does not fix.
 */
import { describe, expect, it } from 'vitest';

import { strengthExerciseReviewSchema } from '@coach/shared';

import {
  TEMPLATE_EXERCISE_COUNTS,
  TEMPLATE_LETTERS,
  captureSyncThrow,
  exercisesOf,
  strengthTemplates,
  templateExercises,
} from './f03-fixtures';

/** The exercise count of Appendix D: A 5 (lower body + core), B 6 (full body), C 5 (light). */
describe('AC-F03-1 — STRENGTH_TEMPLATES covers templates A, B and C (Appendix D)', () => {
  it('carries exactly the three templates with the Appendix D exercise counts (A 5, B 6, C 5)', () => {
    const templates = strengthTemplates();

    expect(Object.keys(templates).sort(), 'exactly the three templates').toEqual(['A', 'B', 'C']);

    for (const letter of TEMPLATE_LETTERS) {
      const spec = templates[letter];

      expect(spec, `template ${letter} must exist`).toBeDefined();
      expect(spec?.template, `template ${letter} names itself`).toBe(letter);
      expect(
        spec?.exercises.length,
        `template ${letter} exercise count (Appendix D: ${String(TEMPLATE_EXERCISE_COUNTS[letter])})`,
      ).toBe(TEMPLATE_EXERCISE_COUNTS[letter]);
      expect(exercisesOf(letter).length, `templateExercises('${letter}')`).toBe(
        TEMPLATE_EXERCISE_COUNTS[letter],
      );
    }
  });

  it('matches Appendix D: template B is 3 sets of 10/10/8/10/10/10 and template A plans 3 sets with 8/8/8 on the first three', () => {
    const templates = strengthTemplates();

    const b = templates.B?.exercises ?? [];
    expect(
      b.map((exercise) => exercise.plannedSets),
      'template B sets (Appendix D)',
    ).toEqual([3, 3, 3, 3, 3, 3]);
    expect(
      b.map((exercise) => exercise.plannedReps),
      'template B reps (Appendix D)',
    ).toEqual([10, 10, 8, 10, 10, 10]);

    const a = templates.A?.exercises ?? [];
    expect(
      a.map((exercise) => exercise.plannedSets),
      'template A sets (Appendix D)',
    ).toEqual([3, 3, 3, 3, 3]);
    expect(
      a.slice(0, 3).map((exercise) => exercise.plannedReps),
      'template A: squat / Romanian deadlift / Bulgarian split squat are 3x8',
    ).toEqual([8, 8, 8]);
    // Appendix D: calf raise 3x12-15 and plank 3x30-45 sec — one number is stored, inside the range.
    expect(a[3]?.plannedReps, 'calf raise reps inside 12-15').toBeGreaterThanOrEqual(12);
    expect(a[3]?.plannedReps, 'calf raise reps inside 12-15').toBeLessThanOrEqual(15);
    expect(a[4]?.plannedReps, 'plank reps inside 30-45').toBeGreaterThanOrEqual(30);
    expect(a[4]?.plannedReps, 'plank reps inside 30-45').toBeLessThanOrEqual(45);

    // Appendix D gives no numbers for the light template C: sets and reps are whole numbers.
    const c = templates.C?.exercises ?? [];
    for (const exercise of c) {
      expect(Number.isInteger(exercise.plannedSets), `C sets of ${exercise.exerciseId}`).toBe(true);
      expect(exercise.plannedSets, `C sets of ${exercise.exerciseId}`).toBeGreaterThanOrEqual(1);
      expect(Number.isInteger(exercise.plannedReps), `C reps of ${exercise.exerciseId}`).toBe(true);
      expect(exercise.plannedReps, `C reps of ${exercise.exerciseId}`).toBeGreaterThanOrEqual(0);
      expect(exercise.plannedWeightKg, 'DR-87: no weight is invented').toBeNull();
    }
  });

  it('gives every exercise a slug-shaped unique id, an English name and no planned weight, each accepted by the shared schema', () => {
    const slug = /^[a-z][a-z0-9]*(?:[_-][a-z0-9]+)*$/;
    const printableAscii = /^[\x20-\x7E]+$/;
    const templates = strengthTemplates();
    const seen: string[] = [];

    for (const letter of TEMPLATE_LETTERS) {
      const exercises = templates[letter]?.exercises ?? [];
      const ids = exercises.map((exercise) => exercise.exerciseId);

      expect(new Set(ids).size, `template ${letter} must not repeat an exercise id`).toBe(
        ids.length,
      );

      for (const exercise of exercises) {
        expect(exercise.exerciseId, `slug-shaped id in template ${letter}`).toMatch(slug);
        expect(
          exercise.name.trim().length,
          `${exercise.exerciseId} needs an English name`,
        ).toBeGreaterThan(0);
        expect(
          printableAscii.test(exercise.name),
          `${exercise.exerciseId}: a plain readable name, never markup`,
        ).toBe(true);
        expect(exercise.plannedWeightKg, 'DR-87: plannedWeightKg is always null').toBeNull();

        const parsed = strengthExerciseReviewSchema.safeParse({
          exerciseId: exercise.exerciseId,
          sets: [],
        });
        expect(
          parsed.success,
          `the shared strengthExerciseReviewSchema must accept id "${exercise.exerciseId}"`,
        ).toBe(true);

        seen.push(exercise.exerciseId);
      }
    }

    expect(seen.length, 'A 5 + B 6 + C 5 exercises in the library').toBe(16);
  });

  it('freezes the library at every level and refuses an unknown template', () => {
    const templates = strengthTemplates();

    expect(Object.isFrozen(templates), 'STRENGTH_TEMPLATES is frozen (REQ-F03-1)').toBe(true);

    for (const letter of TEMPLATE_LETTERS) {
      const spec = templates[letter];

      expect(Object.isFrozen(spec), `template ${letter} is frozen`).toBe(true);
      expect(Object.isFrozen(spec?.exercises), `template ${letter} exercise list is frozen`).toBe(
        true,
      );

      for (const exercise of spec?.exercises ?? []) {
        expect(Object.isFrozen(exercise), `exercise ${exercise.exerciseId} is frozen`).toBe(true);
      }
    }

    // A frozen library cannot be edited through its own handle.
    const before = JSON.stringify(templates.A);

    try {
      (templates as Record<string, unknown>).D = { template: 'D', exercises: [] };
      const first = (
        templates.A?.exercises as unknown as Record<string, unknown>[] | undefined
      )?.[0];

      if (first !== undefined) {
        first.name = 'mutated';
      }
    } catch {
      // A frozen object throws in strict mode: fine, nothing changed either way.
    }

    expect(JSON.stringify(templates.A), 'a frozen template cannot be mutated').toBe(before);
    expect((templates as Record<string, unknown>).D, 'no template D appears').toBeUndefined();

    // An unknown template yields nothing (or is refused): never a silently defaulted A.
    const refusal = captureSyncThrow(() => templateExercises('D' as never));

    if (refusal === undefined) {
      const result = templateExercises('D' as never);
      expect(
        result === undefined || (Array.isArray(result) && result.length === 0),
        `an unknown template must not return exercises, got ${JSON.stringify(result)}`,
      ).toBe(true);
    }
  });
});
