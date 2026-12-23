import { strengthTemplateSchema, type StrengthTemplate } from '@coach/shared';

/**
 * The three built-in strength templates (REQ-F03-1, DR-87; build plan Appendix D).
 *
 * The content is PM-owned data copied from Appendix D verbatim: the exercises of templates A, B
 * and C, with their planned sets and reps. Every `exerciseId` is a stable lowercase slug, unique
 * across the whole library, so a later review can find "the last time I did this exercise" by id
 * alone (REQ-F03-3) and the shared `strengthExerciseReviewSchema` accepts it.
 *
 * `plannedWeightKg` is **always `null`**: the plan carries no weight per exercise and no owner
 * weight exists yet, so no number is invented (DR-87). Weights start as an empty input on screen.
 *
 * Everything is frozen: this is read-only plan data, never form state.
 *
 * Recorded defaults where Appendix D gives no number:
 * - a rep **range** (`12-15`, `30-45 sec`) takes its lower bound (12, 30);
 * - template C lists its five items without sets/reps, so it uses the Appendix D loading-phase
 *   base prescription (3 sets of 8-12 reps) as 3 sets of 10 reps.
 */

/** One planned exercise of a template: the id, the English name and the planned sets/reps. */
export interface StrengthTemplateExercise {
  /** Stable slug id, unique across all three templates. */
  readonly exerciseId: string;
  /** The English exercise name from Appendix D. */
  readonly name: string;
  /** Planned number of working sets (1-20). */
  readonly plannedSets: number;
  /** Planned reps per set (a lower bound where Appendix D gives a range). */
  readonly plannedReps: number;
  /** Never known at template level: `null` (DR-87). */
  readonly plannedWeightKg: null;
}

/** One template: its letter and its planned exercises, in Appendix D order. */
export interface StrengthTemplateSpec {
  readonly template: StrengthTemplate;
  readonly exercises: readonly StrengthTemplateExercise[];
}

/** One exercise of a template, frozen. */
function exercise(
  exerciseId: string,
  name: string,
  plannedSets: number,
  plannedReps: number,
): StrengthTemplateExercise {
  return Object.freeze({
    exerciseId,
    name,
    plannedSets,
    plannedReps,
    plannedWeightKg: null,
  });
}

/** The template library, by template letter (REQ-F03-1). Frozen end to end. */
export const STRENGTH_TEMPLATES: Record<StrengthTemplate, StrengthTemplateSpec> = Object.freeze({
  A: Object.freeze({
    template: 'A',
    exercises: Object.freeze([
      exercise('squat-or-leg-press', 'Squat or leg press', 3, 8),
      exercise('romanian-deadlift', 'Romanian deadlift', 3, 8),
      exercise('bulgarian-split-squat', 'Bulgarian split squat', 3, 8),
      exercise('calf-raise', 'Calf raise (straight and bent knee)', 3, 12),
      exercise('plank-or-side-plank', 'Plank or side plank', 3, 30),
    ]),
  }),
  B: Object.freeze({
    template: 'B',
    exercises: Object.freeze([
      exercise('step-up-knee-drive', 'Step-up with knee drive', 3, 10),
      exercise('hip-thrust-or-glute-bridge', 'Hip thrust or glute bridge', 3, 10),
      exercise('single-leg-deadlift', 'Single-leg deadlift', 3, 8),
      exercise('push-up-or-dumbbell-press', 'Push-up or dumbbell press', 3, 10),
      exercise('bent-over-row-or-pull-up', 'Bent-over row or pull-up', 3, 10),
      exercise('dead-bug-or-pallof-press', 'Dead bug or Pallof press', 3, 10),
    ]),
  }),
  C: Object.freeze({
    template: 'C',
    exercises: Object.freeze([
      exercise('hip-mobility', 'Hip mobility', 3, 10),
      exercise('band-walks', 'Band walks', 3, 10),
      exercise('standing-calf-raise', 'Calf raises', 3, 10),
      exercise('core-circuit', 'Core', 3, 10),
      exercise('foam-rolling', 'Foam rolling', 3, 10),
    ]),
  }),
});

/** The template letters, in Appendix D order (A, B, C). */
export const STRENGTH_TEMPLATE_IDS: readonly StrengthTemplate[] = Object.freeze(
  strengthTemplateSchema.options.slice(),
);

/** Shared empty list, so an unknown template returns the same frozen value every time. */
const NO_EXERCISES: readonly StrengthTemplateExercise[] = Object.freeze([]);

/**
 * The planned exercises of a template, in Appendix D order.
 *
 * Total on purpose: an unknown template (a restored draft, an untyped caller) yields the empty
 * list instead of throwing, so a stale value can never crash the screen (REQ-F03-2).
 */
export function templateExercises(template: StrengthTemplate): readonly StrengthTemplateExercise[] {
  const spec = templateSpec(template);

  return spec === null ? NO_EXERCISES : spec.exercises;
}

/** Whether a value is one of the three templates. */
export function isStrengthTemplate(value: unknown): value is StrengthTemplate {
  return strengthTemplateSchema.safeParse(value).success;
}

/**
 * The planned exercise of an id, from any template, or `null` when no template carries it.
 *
 * The whole library is searched, so an exercise restored from a draft or an older review keeps
 * its planned values and its readable name whichever template it came from.
 */
export function findTemplateExercise(exerciseId: string): StrengthTemplateExercise | null {
  for (const template of STRENGTH_TEMPLATE_IDS) {
    const found = templateExercises(template).find(
      (candidate) => candidate.exerciseId === exerciseId,
    );

    if (found !== undefined) {
      return found;
    }
  }

  return null;
}

/**
 * The readable name of an exercise id: the template's English name when the library knows the
 * id, the id itself otherwise. Rendered as plain text (never as markup).
 */
export function exerciseName(exerciseId: string): string {
  return findTemplateExercise(exerciseId)?.name ?? exerciseId;
}

/** The template spec of a value, or `null` when the value is not A, B or C. */
function templateSpec(template: unknown): StrengthTemplateSpec | null {
  if (!isStrengthTemplate(template)) {
    return null;
  }

  const specs: Readonly<Record<string, StrengthTemplateSpec | undefined>> = STRENGTH_TEMPLATES;

  return specs[template] ?? null;
}
