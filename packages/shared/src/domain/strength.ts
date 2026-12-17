import { z } from 'zod';

import { localDateSchema } from '../primitives';
import { recordBaseShape } from '../records';
import { safeTextSchema } from '../text';
import { ulidSchema } from '../ulid';

/**
 * A logged strength session, its exercises, its sets and the strength template enum
 * (build plan Phase 1 prompt, Appendix D; Review §3.1, §3.3, §5; DR-17, DR-18).
 *
 * This module owns the single definitions of the template set (`'A' | 'B' | 'C'`) and the skip
 * reasons, so `PlannedSession` (F05) and the review enums (F07) import them instead of repeating
 * the literals (REQ-F04-1, REQ-F04-2). `StrengthSet` is the Review §5 shape verbatim. Weights
 * are kilograms and reps are counts; no judgement (weight changes, progress) is derived here.
 */

/** Most sets one exercise may log. */
const MAX_SETS = 20;

/** Most exercises one session may log. */
const MAX_EXERCISES = 30;

/** Longest exercise id accepted (an id, not free text). */
const MAX_EXERCISE_ID_LENGTH = 100;

/** Longest exercise name accepted. */
const MAX_NAME_LENGTH = 200;

/** Longest untrusted note accepted, in characters (Review §3.3). */
const MAX_NOTE_LENGTH = 200;

/** Highest rep count accepted for a planned or logged set. */
const MAX_REPS = 100;

/** Highest weight accepted for a planned or logged set, in kilograms. */
const MAX_WEIGHT_KG = 500;

/**
 * The single definition of the strength template set (REQ-F04-1, Appendix D): template A, B or
 * C. F05 and F07 import this schema; nobody re-declares the literal.
 */
export const strengthTemplateSchema = z.enum(['A', 'B', 'C']);

/** One of the three built-in strength templates. */
export type StrengthTemplate = z.infer<typeof strengthTemplateSchema>;

/** The Review §3.1 skip reasons; the single definition of this set. */
export const strengthSkipReasonSchema = z.enum(['pain', 'no_equipment', 'time', 'tired', 'other']);

/** The Review §5 `StrengthSet` shape, untouched: planned values are nullable, logged ones are not. */
export const strengthSetSchema = z.strictObject({
  setNo: z.number().int().gte(1).lte(MAX_SETS),
  plannedReps: z.number().int().gte(0).lte(MAX_REPS).nullable(),
  plannedWeightKg: z.number().gte(0).lte(MAX_WEIGHT_KG).nullable(),
  reps: z.number().int().gte(0).lte(MAX_REPS),
  weightKg: z.number().gte(0).lte(MAX_WEIGHT_KG),
  done: z.boolean(),
});

export type StrengthSet = z.infer<typeof strengthSetSchema>;

/**
 * One logged exercise: the planned exercise plus its sets, or a skip with a reason.
 *
 * Cross-field rule (REQ-F04-3): `skipped: true` requires a non-null `skipReason`, and
 * `skipped: false` requires `skipReason: null`. Both failures report on the `skipReason` path.
 */
export const strengthExerciseSchema = z
  .strictObject({
    exerciseId: z.string().min(1).max(MAX_EXERCISE_ID_LENGTH),
    name: z.string().min(1).max(MAX_NAME_LENGTH),
    skipped: z.boolean(),
    skipReason: strengthSkipReasonSchema.nullable(),
    sets: z.array(strengthSetSchema).max(MAX_SETS),
  })
  .superRefine((exercise, ctx) => {
    if (exercise.skipped && exercise.skipReason === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['skipReason'],
        message: 'skipReason must be one of the skip reasons when skipped is true',
      });
    }

    if (!exercise.skipped && exercise.skipReason !== null) {
      ctx.addIssue({
        code: 'custom',
        path: ['skipReason'],
        message: 'skipReason must be null when skipped is false',
      });
    }
  });

export type StrengthExercise = z.infer<typeof strengthExerciseSchema>;

/** A logged strength session record: the envelope plus the session fields (REQ-F04-4). */
export const strengthSessionSchema = z.strictObject({
  ...recordBaseShape,
  date: localDateSchema,
  template: strengthTemplateSchema,
  plannedSessionId: ulidSchema.nullable(),
  exercises: z.array(strengthExerciseSchema).max(MAX_EXERCISES),
  note: safeTextSchema(MAX_NOTE_LENGTH).optional(),
});

export type StrengthSession = z.infer<typeof strengthSessionSchema>;
