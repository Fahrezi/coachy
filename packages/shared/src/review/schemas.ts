import { z } from 'zod';

import {
  strengthSetSchema,
  strengthSkipReasonSchema,
  strengthTemplateSchema,
} from '../domain/strength';
import { isoDateTimeSchema, localDateSchema } from '../primitives';
import { recordBaseShape } from '../records';
import { safeTextSchema } from '../text';
import { ulidSchema } from '../ulid';
import {
  bodyAreaSchema,
  challengeIdSchema,
  completionReasonSchema,
  completionValueSchema,
  extraSetsPossibleSchema,
  feltStrengthSchema,
  legSorenessSchema,
  nextDayAreaSchema,
  oneToFiveSchema,
  painCharacterSchema,
  painEffectSchema,
  painLabelSchema,
  painSideSchema,
  painWhenSchema,
  repsInReserveSchema,
  rpeSchema,
  sleepQualitySchema,
  strengthChallengeIdSchema,
  strengthDifficultySchema,
  strengthFormSchema,
  tankSchema,
} from './enums';
import type { PainLabel } from './enums';
import { derivePainLevel } from './pain';

/**
 * The six review records of Review spec §5 (F09; DR-17, DR-19).
 *
 * Every record is a strict object carrying the F01 record envelope, and every enum, range and
 * skip reason is imported from F04/F07 rather than re-declared. The cross-field rules of §2.1,
 * §2.2, §3.1 and §5 are enforced here:
 *
 * - `feltStrength`/`rpe` are required **unless** `completion === 'skipped'` (DR-19 resolves the
 *   §5-vs-§2.1 tension: a skipped review saves with both `null`);
 * - `completion` other than `as_planned` requires `completionReason` (§2.1);
 * - a `niggle` or `pain` label requires at least one pain entry (§2.2/§5);
 * - the stored `painLevel` must equal `derivePainLevel(pain)`: the derived level overrides the
 *   label the user picked, so a review whose entries changed must recompute `painLevel` before
 *   it is saved (§2.2);
 * - `repsInReserve`/`extraSetsPossible` require at least one completed set, and `skipped: true`
 *   requires a `skipReason` (§3.1, §5).
 *
 * Pure data: no I/O, no clock, no randomness. No schema here enforces the 7-day pending window
 * or computes `lateByHours` — the caller (Phase 7B UI / Phase 8 engine) supplies both (REQ-F09-8).
 */

/** Most pain entries one review may carry (Review §2.2, §5: up to 3). */
const MAX_PAIN_ENTRIES = 3;

/** Most run or strength challenges one review may carry (Review §2.1, §3.3: max 4). */
const MAX_CHALLENGES = 4;

/** Longest untrusted note accepted, in characters (Review §2.1, §3.3, §5). */
const MAX_NOTE_LENGTH = 200;

/** Most sets one reviewed exercise may log (the F04 exercise ceiling). */
const MAX_SET_REVIEWS = 20;

/** Most exercises one strength review may log (the F04 session ceiling). */
const MAX_EXERCISE_REVIEWS = 30;

/** Most next-morning area chips one follow-up may carry (the five §3.4 areas). */
const MAX_NEXT_DAY_AREAS = 5;

/** Longest exercise id accepted (an id, not free text; same bound as the F04 exercise). */
const MAX_EXERCISE_ID_LENGTH = 100;

/** Pain severity slider bounds, inclusive (Review §2.2: 0 no pain, 10 worst imaginable). */
const MIN_PAIN_SEVERITY = 0;
const MAX_PAIN_SEVERITY = 10;

/** Highest stored `lateByHours` accepted (one year of hours; DR-18 sanity bound). */
const MAX_LATE_BY_HOURS = 8_760;

/** Week number bounds for the weekly review (two years of weeks). */
const MIN_WEEK_NO = 1;
const MAX_WEEK_NO = 104;

const DUPLICATE_CHALLENGE_MESSAGE = 'Expected each challenge id at most once';
const DUPLICATE_STRENGTH_CHALLENGE_MESSAGE = 'Expected each strength challenge id at most once';
const DUPLICATE_AREA_MESSAGE = 'Expected each next-day area at most once';

/** Pain severity: integer 0-10 (also the joint-discomfort scale of Review §3.2). */
const painSeveritySchema = z.number().int().gte(MIN_PAIN_SEVERITY).lte(MAX_PAIN_SEVERITY);

/** Hours between the session end and the review, stored as the caller computed it (REQ-F09-8). */
const lateByHoursSchema = z.number().gte(0).lte(MAX_LATE_BY_HOURS);

/** The optional joint-discomfort detail of one reviewed exercise (Review §3.2). */
const jointDiscomfortSchema = z.strictObject({
  area: bodyAreaSchema,
  severity: painSeveritySchema,
});

/** One entry of the pain block (Review §2.2, §5). */
export const painEntrySchema = z.strictObject({
  area: bodyAreaSchema,
  side: painSideSchema,
  severity: painSeveritySchema,
  character: painCharacterSchema.optional(),
  when: painWhenSchema.optional(),
  effect: painEffectSchema,
});

/** A validated pain entry; assignable to the F08 `PainEntryLike` without a cast. */
export type PainEntry = z.infer<typeof painEntrySchema>;

/** One pending cross-field issue: the offending path and a readable message. */
interface ReviewIssue {
  readonly path: string[];
  readonly message: string;
}

/** True when an id list repeats a value (challenge and area lists reject duplicates). */
function hasDuplicate(values: readonly string[]): boolean {
  return new Set(values).size !== values.length;
}

/**
 * The Review §2.2 pain rules shared by both reviews: a `niggle`/`pain` label needs at least one
 * entry, and the stored `painLevel` must be the level `derivePainLevel` computes over the stored
 * entries (the derived level overrides the label, so the table can never drift).
 */
function painIssues(review: {
  painLabel: PainLabel;
  pain: readonly PainEntry[];
  painLevel: PainLabel;
}): ReviewIssue[] {
  const issues: ReviewIssue[] = [];
  const derived = derivePainLevel(review.pain);

  if (review.painLabel !== 'none' && review.pain.length === 0) {
    issues.push({
      path: ['pain'],
      message: 'pain must have at least one entry when painLabel is niggle or pain',
    });
  }

  if (review.painLevel !== derived) {
    issues.push({
      path: ['painLevel'],
      message: `painLevel must be the derived level for these pain entries (${derived})`,
    });
  }

  return issues;
}

/**
 * A run review (Review §2.1, §2.2, §5): the envelope plus the quick layer (`feltStrength`,
 * `rpe`), the standard layer (completion, pain, leg soreness, challenges, tank) and the extra
 * layer (sleep quality, note).
 *
 * Cross-field rules: `feltStrength` and `rpe` are non-null unless `completion === 'skipped'`;
 * a `completion` other than `as_planned` needs a `completionReason`; the pain label and the
 * derived `painLevel` rules above. A skipped review therefore saves with `feltStrength: null`
 * and `rpe: null` (DR-19).
 */
export const runReviewSchema = z
  .strictObject({
    ...recordBaseShape,
    plannedSessionId: ulidSchema.nullable(),
    activityId: ulidSchema.nullable(),
    sessionDate: localDateSchema,
    reviewedAt: isoDateTimeSchema,
    lateByHours: lateByHoursSchema,
    feltStrength: feltStrengthSchema.nullable(),
    rpe: rpeSchema.nullable(),
    completion: completionValueSchema.optional(),
    completionReason: completionReasonSchema.optional(),
    painLabel: painLabelSchema,
    pain: z.array(painEntrySchema).max(MAX_PAIN_ENTRIES),
    painLevel: painLabelSchema,
    legSoreness: legSorenessSchema.optional(),
    challenges: z
      .array(challengeIdSchema)
      .max(MAX_CHALLENGES)
      .refine((values) => !hasDuplicate(values), { message: DUPLICATE_CHALLENGE_MESSAGE }),
    tank: tankSchema.optional(),
    sleepQuality: sleepQualitySchema.optional(),
    note: safeTextSchema(MAX_NOTE_LENGTH).optional(),
  })
  .superRefine((review, ctx) => {
    const skipped = review.completion === 'skipped';

    if (!skipped && review.feltStrength === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['feltStrength'],
        message: 'feltStrength is required (1-5) unless completion is skipped',
      });
    }

    if (!skipped && review.rpe === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['rpe'],
        message: 'rpe is required (1-10) unless completion is skipped',
      });
    }

    if (
      review.completion !== undefined &&
      review.completion !== 'as_planned' &&
      review.completionReason === undefined
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['completionReason'],
        message: 'completionReason is required when completion is not as_planned',
      });
    }

    for (const issue of painIssues(review)) {
      ctx.addIssue({ code: 'custom', path: issue.path, message: issue.message });
    }
  });

/** A validated run review record. */
export type RunReview = z.infer<typeof runReviewSchema>;

/**
 * One reviewed exercise of a strength session (Review §3.1, §3.2, §5): the logged sets, the
 * two quick effort answers, form, difficulty and optional joint discomfort.
 *
 * Cross-field rules: recording `repsInReserve` or `extraSetsPossible` requires at least one
 * completed set (`done: true`), and `skipped: true` requires a `skipReason`.
 */
export const strengthExerciseReviewSchema = z
  .strictObject({
    exerciseId: z.string().min(1).max(MAX_EXERCISE_ID_LENGTH),
    skipped: z.boolean().optional(),
    skipReason: strengthSkipReasonSchema.optional(),
    sets: z.array(strengthSetSchema).max(MAX_SET_REVIEWS),
    repsInReserve: repsInReserveSchema.optional(),
    extraSetsPossible: extraSetsPossibleSchema.optional(),
    form: strengthFormSchema.optional(),
    difficulty: strengthDifficultySchema.optional(),
    jointDiscomfort: jointDiscomfortSchema.nullable().optional(),
  })
  .superRefine((exercise, ctx) => {
    const recordsEffort =
      exercise.repsInReserve !== undefined || exercise.extraSetsPossible !== undefined;

    if (recordsEffort && !exercise.sets.some((set) => set.done)) {
      ctx.addIssue({
        code: 'custom',
        path: ['sets'],
        message:
          'sets must include at least one completed set (done: true) when repsInReserve or extraSetsPossible is recorded',
      });
    }

    if (exercise.skipped === true && exercise.skipReason === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['skipReason'],
        message: 'skipReason is required when skipped is true',
      });
    }
  });

/** A validated strength exercise review. */
export type StrengthExerciseReview = z.infer<typeof strengthExerciseReviewSchema>;

/**
 * A strength review (Review §3.1-§3.3, §5): the envelope, the session template, the reviewed
 * exercises, the session feel and effort, the strength challenges, the shared pain block and
 * the late-review clock. The pain label and derived `painLevel` rules match the run review.
 */
export const strengthReviewSchema = z
  .strictObject({
    ...recordBaseShape,
    plannedSessionId: ulidSchema.nullable(),
    date: localDateSchema,
    template: strengthTemplateSchema,
    exercises: z.array(strengthExerciseReviewSchema).max(MAX_EXERCISE_REVIEWS),
    strengthFeel: feltStrengthSchema,
    rpe: rpeSchema,
    energyBefore: oneToFiveSchema.optional(),
    challenges: z
      .array(strengthChallengeIdSchema)
      .max(MAX_CHALLENGES)
      .refine((values) => !hasDuplicate(values), {
        message: DUPLICATE_STRENGTH_CHALLENGE_MESSAGE,
      }),
    painLabel: painLabelSchema,
    pain: z.array(painEntrySchema).max(MAX_PAIN_ENTRIES),
    painLevel: painLabelSchema,
    note: safeTextSchema(MAX_NOTE_LENGTH).optional(),
    reviewedAt: isoDateTimeSchema,
    lateByHours: lateByHoursSchema,
  })
  .superRefine((review, ctx) => {
    for (const issue of painIssues(review)) {
      ctx.addIssue({ code: 'custom', path: issue.path, message: issue.message });
    }
  });

/** A validated strength review record. */
export type StrengthReview = z.infer<typeof strengthReviewSchema>;

/**
 * The next-morning follow-up of a strength review (Review §3.4, §5): leg soreness 0-3 and the
 * optional area chips. This is the number rule R20 links strength to running.
 */
export const nextDayFollowUpSchema = z.strictObject({
  ...recordBaseShape,
  strengthReviewId: ulidSchema,
  date: localDateSchema,
  legSoreness: legSorenessSchema,
  areas: z
    .array(nextDayAreaSchema)
    .max(MAX_NEXT_DAY_AREAS)
    .refine((values) => !hasDuplicate(values), { message: DUPLICATE_AREA_MESSAGE })
    .optional(),
});

/** A validated next-day follow-up record. */
export type NextDayFollowUp = z.infer<typeof nextDayFollowUpSchema>;

/**
 * The optional weekly review card (Review §5): `weekNo`, energy and motivation 1-5, optional
 * sleep average, stress, one top challenge and a note. `topChallenge` is restricted to the
 * known run challenge ids (DR-18: structured over free text).
 */
export const weeklyReviewSchema = z.strictObject({
  ...recordBaseShape,
  weekNo: z.number().int().gte(MIN_WEEK_NO).lte(MAX_WEEK_NO),
  energy: oneToFiveSchema,
  motivation: oneToFiveSchema,
  sleepAvg: oneToFiveSchema.optional(),
  stress: oneToFiveSchema.optional(),
  topChallenge: challengeIdSchema.optional(),
  note: safeTextSchema(MAX_NOTE_LENGTH).optional(),
});

/** A validated weekly review record. */
export type WeeklyReview = z.infer<typeof weeklyReviewSchema>;
