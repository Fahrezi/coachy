import { z } from 'zod';

/**
 * Versioned review option lists and their zod schemas (Review spec §1.7, §2.1-2.3, §3.2-3.4, §5;
 * DR-19).
 *
 * This module holds ids, numeric ranges, zod schemas and the enum version only: every
 * user-facing string lives in `./translation.en`, keyed by the ids below (REQ-F07-6). Changing a
 * range is a single edit here and the label lookup follows. Pure data: no I/O, no clock, no
 * randomness.
 */

/** Version of the option lists below; carried by exports and by the translation file. */
export const REVIEW_ENUMS_SCHEMA_VERSION = 1;

/** Felt-strength scale values, weakest first (Review §2.1, §3.3). */
export const FELT_STRENGTH_VALUES = [1, 2, 3, 4, 5] as const;

/** Felt-strength ids; index-aligned with `FELT_STRENGTH_VALUES`. */
export const FELT_STRENGTH_IDS = ['very_weak', 'weak', 'ok', 'strong', 'very_strong'] as const;

/** One felt-strength id. */
export type FeltStrengthId = (typeof FELT_STRENGTH_IDS)[number];

/** RPE descriptors with their inclusive integer ranges (Review §2.1). */
export const RPE_DESCRIPTORS = [
  { id: 'very_easy', min: 1, max: 2 },
  { id: 'easy', min: 3, max: 4 },
  { id: 'moderate', min: 5, max: 6 },
  { id: 'hard', min: 7, max: 8 },
  { id: 'very_hard', min: 9, max: 9 },
  { id: 'maximal', min: 10, max: 10 },
] as const;

/** One RPE descriptor entry: its id and inclusive integer range. */
export type RpeDescriptor = (typeof RPE_DESCRIPTORS)[number];

/** One RPE descriptor id. */
export type RpeDescriptorId = RpeDescriptor['id'];

/** The 13 body areas, in Review §2.2 order. */
export const BODY_AREAS = [
  'foot_arch',
  'heel',
  'ankle',
  'achilles',
  'calf',
  'shin',
  'knee',
  'quad',
  'hamstring',
  'hip_glute',
  'groin',
  'lower_back',
  'other',
] as const;

/** The pain sides (Review §2.2). */
export const PAIN_SIDES = ['left', 'right', 'both'] as const;

/** The pain characters (Review §2.2). */
export const PAIN_CHARACTERS = [
  'ache',
  'sharp',
  'burning',
  'tightness',
  'stiffness',
  'other',
] as const;

/** When the pain showed up (Review §2.2). */
export const PAIN_WHEN = ['before', 'during', 'after', 'next_morning'] as const;

/** What the pain did to the session (Review §2.2). */
export const PAIN_EFFECTS = ['none', 'changed_form', 'slowed', 'stopped'] as const;

/** The user's pain label choice; the stored pain level is derived, never typed (Review §2.2). */
export const PAIN_LABELS = ['none', 'niggle', 'pain'] as const;

/** Completion values, in Review §2.1 order. */
export const COMPLETION_VALUES = [
  'as_planned',
  'shortened',
  'extended',
  'stopped_early',
  'skipped',
] as const;

/** Completion reasons, in Review §2.1 order. */
export const COMPLETION_REASONS = [
  'tired',
  'sick',
  'pain',
  'time',
  'heat',
  'rain',
  'travel',
  'motivation',
  'schedule_conflict',
  'other',
] as const;

/** The 16 run challenge ids, in Review §2.3 table order (labels and tips live in the translation). */
export const CHALLENGE_IDS = [
  'legs_heavy',
  'breathing',
  'pace_too_hard',
  'pace_too_easy',
  'heat_humidity',
  'side_stitch',
  'stomach',
  'fueling_energy',
  'hydration',
  'mental',
  'sleep_stress',
  'terrain_hills',
  'traffic_crowd',
  'gear_blister',
  'time_pressure',
  'other',
] as const;

/** The 12 strength challenge ids, in Review §3.3 order. */
export const STRENGTH_CHALLENGE_IDS = [
  'low_energy',
  'tired_from_run',
  'form_breaking',
  'balance',
  'grip',
  'weight_too_heavy',
  'weight_too_light',
  'equipment_unavailable',
  'time_short',
  'joint_discomfort',
  'motivation',
  'other',
] as const;

/** Answers to the "could you have kept going?" question (Review §2.1). */
export const TANK_VALUES = ['empty', 'little', 'plenty'] as const;

/** Leg soreness scale 0-3 (Review §2.1, §3.4). */
export const LEG_SORENESS_VALUES = [0, 1, 2, 3] as const;

/** Strength form answers (Review §3.2). */
export const STRENGTH_FORM_VALUES = ['clean', 'ok', 'breaking_down'] as const;

/** Strength difficulty answers compared with expectation (Review §3.2). */
export const STRENGTH_DIFFICULTY_VALUES = ['easier', 'as_expected', 'harder'] as const;

/** Next-morning follow-up area chips (Review §3.4). */
export const NEXT_DAY_AREAS = ['quads', 'hamstrings', 'glutes', 'calves', 'other'] as const;

/** Reps in reserve: 4 means "4 or more" (Review §3.2, §5). */
export const REPS_IN_RESERVE_VALUES = [0, 1, 2, 3, 4] as const;

/** Extra sets possible: 3 means "3 or more" (Review §3.2, §5). */
export const EXTRA_SETS_POSSIBLE_VALUES = [0, 1, 2, 3] as const;

/** Inclusive integer schema for a contiguous, ascending value list (the lists are the contract). */
function integerRangeSchema(values: readonly number[]): z.ZodNumber {
  return z
    .number()
    .int()
    .gte(values[0])
    .lte(values[values.length - 1]);
}

/**
 * The shared 1-5 integer schema (DR-17: one definition per enum). `feltStrengthSchema` and
 * `sleepQualitySchema` are this same schema; F09 reuses it for the other 1-5 review fields.
 */
export const oneToFiveSchema: z.ZodNumber = integerRangeSchema(FELT_STRENGTH_VALUES);

/** Felt-strength value 1-5; the same definition as `oneToFiveSchema`. */
export const feltStrengthSchema: z.ZodNumber = oneToFiveSchema;

/** Sleep-quality value 1-5; the same definition as `oneToFiveSchema`. */
export const sleepQualitySchema: z.ZodNumber = oneToFiveSchema;

/** Session RPE: integer 1-10, bounded by the descriptor table (Review §2.1). */
export const rpeSchema: z.ZodNumber = z
  .number()
  .int()
  .gte(RPE_DESCRIPTORS[0].min)
  .lte(RPE_DESCRIPTORS[RPE_DESCRIPTORS.length - 1].max);

/** Body area id (Review §2.2). */
export const bodyAreaSchema = z.enum(BODY_AREAS);

/** One of the 13 body areas. */
export type BodyArea = z.infer<typeof bodyAreaSchema>;

/** Pain side id (Review §2.2). */
export const painSideSchema = z.enum(PAIN_SIDES);

/** Pain side. */
export type PainSide = z.infer<typeof painSideSchema>;

/** Pain character id (Review §2.2). */
export const painCharacterSchema = z.enum(PAIN_CHARACTERS);

/** Pain character. */
export type PainCharacter = z.infer<typeof painCharacterSchema>;

/** Pain timing id (Review §2.2). */
export const painWhenSchema = z.enum(PAIN_WHEN);

/** When the pain showed up. */
export type PainWhen = z.infer<typeof painWhenSchema>;

/** Pain effect id (Review §2.2). */
export const painEffectSchema = z.enum(PAIN_EFFECTS);

/** What the pain did to the session. */
export type PainEffect = z.infer<typeof painEffectSchema>;

/** Pain label id (Review §2.2). */
export const painLabelSchema = z.enum(PAIN_LABELS);

/** The user's pain label choice. */
export type PainLabel = z.infer<typeof painLabelSchema>;

/** Completion value id (Review §2.1). */
export const completionValueSchema = z.enum(COMPLETION_VALUES);

/** Completion value. */
export type CompletionValue = z.infer<typeof completionValueSchema>;

/** Completion reason id (Review §2.1). */
export const completionReasonSchema = z.enum(COMPLETION_REASONS);

/** Completion reason. */
export type CompletionReason = z.infer<typeof completionReasonSchema>;

/** Run challenge id (Review §2.3). */
export const challengeIdSchema = z.enum(CHALLENGE_IDS);

/** One of the 16 run challenge ids. */
export type ChallengeId = z.infer<typeof challengeIdSchema>;

/** Strength challenge id (Review §3.3). */
export const strengthChallengeIdSchema = z.enum(STRENGTH_CHALLENGE_IDS);

/** One of the 12 strength challenge ids. */
export type StrengthChallengeId = z.infer<typeof strengthChallengeIdSchema>;

/** Tank answer id (Review §2.1). */
export const tankSchema = z.enum(TANK_VALUES);

/** Tank answer. */
export type TankValue = z.infer<typeof tankSchema>;

/** Leg soreness: integer 0-3 (Review §2.1, §3.4). */
export const legSorenessSchema: z.ZodNumber = integerRangeSchema(LEG_SORENESS_VALUES);

/** Strength form id (Review §3.2). */
export const strengthFormSchema = z.enum(STRENGTH_FORM_VALUES);

/** Strength form answer. */
export type StrengthForm = z.infer<typeof strengthFormSchema>;

/** Strength difficulty id (Review §3.2). */
export const strengthDifficultySchema = z.enum(STRENGTH_DIFFICULTY_VALUES);

/** Strength difficulty answer. */
export type StrengthDifficulty = z.infer<typeof strengthDifficultySchema>;

/** Next-morning follow-up area id (Review §3.4). */
export const nextDayAreaSchema = z.enum(NEXT_DAY_AREAS);

/** One of the five next-morning areas. */
export type NextDayArea = z.infer<typeof nextDayAreaSchema>;

/** Reps in reserve: integer 0-4 (Review §3.2, §5). */
export const repsInReserveSchema: z.ZodNumber = integerRangeSchema(REPS_IN_RESERVE_VALUES);

/** Extra sets possible: integer 0-3 (Review §3.2, §5). */
export const extraSetsPossibleSchema: z.ZodNumber = integerRangeSchema(EXTRA_SETS_POSSIBLE_VALUES);

/**
 * The descriptor id for an integer RPE 1-10, or `null` for anything else (0, 11, fractions,
 * `NaN`, infinities). Reads the `RPE_DESCRIPTORS` table, so a range change is one edit.
 */
export function describeRpe(rpe: number): RpeDescriptorId | null {
  if (!Number.isInteger(rpe)) {
    return null;
  }

  const match = RPE_DESCRIPTORS.find(
    (descriptor) => rpe >= descriptor.min && rpe <= descriptor.max,
  );

  return match === undefined ? null : match.id;
}

/**
 * The versioned bundle an export can carry: the enum version plus every id list and range
 * (REQ-F07-4). Frozen, so a consumer cannot mutate the shared constants.
 */
export const REVIEW_ENUMS = Object.freeze({
  schemaVersion: REVIEW_ENUMS_SCHEMA_VERSION,
  feltStrength: FELT_STRENGTH_IDS,
  rpeDescriptors: RPE_DESCRIPTORS,
  bodyAreas: BODY_AREAS,
  painSides: PAIN_SIDES,
  painCharacters: PAIN_CHARACTERS,
  painWhen: PAIN_WHEN,
  painEffects: PAIN_EFFECTS,
  painLabels: PAIN_LABELS,
  completionValues: COMPLETION_VALUES,
  completionReasons: COMPLETION_REASONS,
  challengeIds: CHALLENGE_IDS,
  strengthChallengeIds: STRENGTH_CHALLENGE_IDS,
  tankValues: TANK_VALUES,
  legSorenessValues: LEG_SORENESS_VALUES,
  strengthFormValues: STRENGTH_FORM_VALUES,
  strengthDifficultyValues: STRENGTH_DIFFICULTY_VALUES,
  nextDayAreas: NEXT_DAY_AREAS,
  repsInReserveValues: REPS_IN_RESERVE_VALUES,
  extraSetsPossibleValues: EXTRA_SETS_POSSIBLE_VALUES,
});
