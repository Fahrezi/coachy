import { describe, expect, it } from 'vitest';

import * as barrel from '../index';
import {
  BODY_AREAS,
  CHALLENGE_IDS,
  COMPLETION_REASONS,
  COMPLETION_VALUES,
  EXTRA_SETS_POSSIBLE_VALUES,
  FELT_STRENGTH_IDS,
  FELT_STRENGTH_VALUES,
  LEG_SORENESS_VALUES,
  NEXT_DAY_AREAS,
  PAIN_CHARACTERS,
  PAIN_EFFECTS,
  PAIN_LABELS,
  PAIN_SIDES,
  PAIN_WHEN,
  REPS_IN_RESERVE_VALUES,
  REVIEW_ENUMS,
  REVIEW_ENUMS_SCHEMA_VERSION,
  RPE_DESCRIPTORS,
  STRENGTH_CHALLENGE_IDS,
  STRENGTH_DIFFICULTY_VALUES,
  STRENGTH_FORM_VALUES,
  TANK_VALUES,
  bodyAreaSchema,
  challengeIdSchema,
  completionReasonSchema,
  completionValueSchema,
  describeRpe,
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
  type RpeDescriptorId,
} from './enums';

/** The minimum a zod schema exposes for the accept/reject tables below. */
interface ParseableSchema {
  safeParse(value: unknown): { success: boolean };
}

describe('review enums — id lists and ranges (REQ-F07-1, AC-F07-1)', () => {
  it('pins schemaVersion at 1', () => {
    expect(REVIEW_ENUMS_SCHEMA_VERSION).toBe(1);
  });

  it('lists the felt-strength values 1-5 and their ids', () => {
    expect(FELT_STRENGTH_VALUES).toEqual([1, 2, 3, 4, 5]);
    expect(FELT_STRENGTH_IDS).toEqual(['very_weak', 'weak', 'ok', 'strong', 'very_strong']);
  });

  it('lists the six RPE descriptors with their ranges (Review §2.1)', () => {
    expect(RPE_DESCRIPTORS).toEqual([
      { id: 'very_easy', min: 1, max: 2 },
      { id: 'easy', min: 3, max: 4 },
      { id: 'moderate', min: 5, max: 6 },
      { id: 'hard', min: 7, max: 8 },
      { id: 'very_hard', min: 9, max: 9 },
      { id: 'maximal', min: 10, max: 10 },
    ]);
  });

  it('lists the 13 body areas in §2.2 order', () => {
    expect(BODY_AREAS).toEqual([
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
    ]);
  });

  it('lists the pain side, character, when, effect and label ids in §2.2 order', () => {
    expect(PAIN_SIDES).toEqual(['left', 'right', 'both']);
    expect(PAIN_CHARACTERS).toEqual([
      'ache',
      'sharp',
      'burning',
      'tightness',
      'stiffness',
      'other',
    ]);
    expect(PAIN_WHEN).toEqual(['before', 'during', 'after', 'next_morning']);
    expect(PAIN_EFFECTS).toEqual(['none', 'changed_form', 'slowed', 'stopped']);
    expect(PAIN_LABELS).toEqual(['none', 'niggle', 'pain']);
  });

  it('lists the five completion values and the ten completion reasons in §2.1 order', () => {
    expect(COMPLETION_VALUES).toEqual([
      'as_planned',
      'shortened',
      'extended',
      'stopped_early',
      'skipped',
    ]);
    expect(COMPLETION_REASONS).toEqual([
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
    ]);
  });

  it('lists the 16 challenge ids in §2.3 table order', () => {
    expect(CHALLENGE_IDS).toEqual([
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
    ]);
  });

  it('lists the 12 strength challenge ids in §3.3 order', () => {
    expect(STRENGTH_CHALLENGE_IDS).toEqual([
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
    ]);
  });

  it('lists the tank, leg-soreness, form, difficulty and next-day areas', () => {
    expect(TANK_VALUES).toEqual(['empty', 'little', 'plenty']);
    expect(LEG_SORENESS_VALUES).toEqual([0, 1, 2, 3]);
    expect(STRENGTH_FORM_VALUES).toEqual(['clean', 'ok', 'breaking_down']);
    expect(STRENGTH_DIFFICULTY_VALUES).toEqual(['easier', 'as_expected', 'harder']);
    expect(NEXT_DAY_AREAS).toEqual(['quads', 'hamstrings', 'glutes', 'calves', 'other']);
  });

  it('lists the reps-in-reserve and extra-sets scales (§3.2)', () => {
    expect(REPS_IN_RESERVE_VALUES).toEqual([0, 1, 2, 3, 4]);
    expect(EXTRA_SETS_POSSIBLE_VALUES).toEqual([0, 1, 2, 3]);
  });

  it('has no duplicate id in any list', () => {
    const lists: readonly (readonly (string | number)[])[] = [
      FELT_STRENGTH_IDS,
      FELT_STRENGTH_VALUES,
      BODY_AREAS,
      PAIN_SIDES,
      PAIN_CHARACTERS,
      PAIN_WHEN,
      PAIN_EFFECTS,
      PAIN_LABELS,
      COMPLETION_VALUES,
      COMPLETION_REASONS,
      CHALLENGE_IDS,
      STRENGTH_CHALLENGE_IDS,
      TANK_VALUES,
      LEG_SORENESS_VALUES,
      STRENGTH_FORM_VALUES,
      STRENGTH_DIFFICULTY_VALUES,
      NEXT_DAY_AREAS,
      REPS_IN_RESERVE_VALUES,
      EXTRA_SETS_POSSIBLE_VALUES,
    ];
    for (const list of lists) {
      expect(new Set(list).size, JSON.stringify(list)).toBe(list.length);
    }
  });
});

describe('describeRpe (REQ-F07-3, AC-F07-3)', () => {
  it('maps every integer 1-10 to the descriptor whose range contains it', () => {
    const expected: readonly (readonly [number, RpeDescriptorId])[] = [
      [1, 'very_easy'],
      [2, 'very_easy'],
      [3, 'easy'],
      [4, 'easy'],
      [5, 'moderate'],
      [6, 'moderate'],
      [7, 'hard'],
      [8, 'hard'],
      [9, 'very_hard'],
      [10, 'maximal'],
    ];

    for (const [rpe, descriptor] of expected) {
      expect(describeRpe(rpe), String(rpe)).toBe(descriptor);
    }
  });

  it('returns null outside 1-10, for fractions, NaN and infinities', () => {
    for (const rpe of [
      0,
      11,
      -1,
      5.5,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      100,
    ]) {
      expect(describeRpe(rpe), String(rpe)).toBeNull();
    }
  });

  it('covers every integer 1-10 exactly once across the descriptor table', () => {
    for (let rpe = 1; rpe <= 10; rpe += 1) {
      const matches = RPE_DESCRIPTORS.filter(
        (descriptor) => rpe >= descriptor.min && rpe <= descriptor.max,
      );
      expect(matches, String(rpe)).toHaveLength(1);
      expect(describeRpe(rpe)).toBe(matches[0].id);
    }
  });

  it('never throws on hostile input', () => {
    for (const rpe of [Number.NaN, 0, 11, 1e308, -0]) {
      expect(() => describeRpe(rpe)).not.toThrow();
    }
  });
});

describe('review enum schemas — accept only the listed ids (REQ-F07-2, AC-F07-4)', () => {
  const ID_SCHEMAS: readonly (readonly [string, ParseableSchema, readonly string[]])[] = [
    ['bodyAreaSchema', bodyAreaSchema, BODY_AREAS],
    ['painSideSchema', painSideSchema, PAIN_SIDES],
    ['painCharacterSchema', painCharacterSchema, PAIN_CHARACTERS],
    ['painWhenSchema', painWhenSchema, PAIN_WHEN],
    ['painEffectSchema', painEffectSchema, PAIN_EFFECTS],
    ['painLabelSchema', painLabelSchema, PAIN_LABELS],
    ['completionValueSchema', completionValueSchema, COMPLETION_VALUES],
    ['completionReasonSchema', completionReasonSchema, COMPLETION_REASONS],
    ['challengeIdSchema', challengeIdSchema, CHALLENGE_IDS],
    ['strengthChallengeIdSchema', strengthChallengeIdSchema, STRENGTH_CHALLENGE_IDS],
    ['tankSchema', tankSchema, TANK_VALUES],
    ['strengthFormSchema', strengthFormSchema, STRENGTH_FORM_VALUES],
    ['strengthDifficultySchema', strengthDifficultySchema, STRENGTH_DIFFICULTY_VALUES],
    ['nextDayAreaSchema', nextDayAreaSchema, NEXT_DAY_AREAS],
  ];

  it('accepts every listed id', () => {
    for (const [name, schema, ids] of ID_SCHEMAS) {
      for (const id of ids) {
        expect(schema.safeParse(id).success, `${name}(${id})`).toBe(true);
      }
    }
  });

  it('rejects unknown, wrongly typed, cased and padded values', () => {
    for (const [name, schema, ids] of ID_SCHEMAS) {
      for (const value of [
        'unknown',
        '',
        ' other',
        'other ',
        'OTHER',
        'Other',
        null,
        undefined,
        0,
        true,
        {},
        [],
      ]) {
        expect(schema.safeParse(value).success, `${name}(${JSON.stringify(value)})`).toBe(false);
      }
      expect(schema.safeParse(`${ids[0]} `).success, `${name} padded`).toBe(false);
    }
  });

  it('rejects an id that belongs to a different enum', () => {
    expect(bodyAreaSchema.safeParse('knee').success).toBe(true);
    expect(bodyAreaSchema.safeParse('left').success).toBe(false);
    expect(challengeIdSchema.safeParse('legs_heavy').success).toBe(true);
    expect(challengeIdSchema.safeParse('low_energy').success).toBe(false);
    expect(strengthChallengeIdSchema.safeParse('low_energy').success).toBe(true);
    expect(strengthChallengeIdSchema.safeParse('legs_heavy').success).toBe(false);
    expect(painLabelSchema.safeParse('pain').success).toBe(true);
    expect(completionReasonSchema.safeParse('pain').success).toBe(true);
    expect(completionValueSchema.safeParse('pain').success).toBe(false);
  });

  it('rejects a numeric string for the numeric scales (no coercion)', () => {
    for (const [name, schema] of [
      ['feltStrengthSchema', feltStrengthSchema],
      ['sleepQualitySchema', sleepQualitySchema],
      ['oneToFiveSchema', oneToFiveSchema],
      ['rpeSchema', rpeSchema],
      ['legSorenessSchema', legSorenessSchema],
      ['repsInReserveSchema', repsInReserveSchema],
      ['extraSetsPossibleSchema', extraSetsPossibleSchema],
    ] as const) {
      for (const value of ['3', '0', '', '10', null, undefined, true, [3], { value: 3 }]) {
        expect(schema.safeParse(value).success, `${name}(${JSON.stringify(value)})`).toBe(false);
      }
    }
  });

  it('accepts exactly the felt-strength, sleep and one-to-five integers 1-5', () => {
    for (const schema of [feltStrengthSchema, sleepQualitySchema, oneToFiveSchema]) {
      for (const value of [1, 2, 3, 4, 5]) {
        expect(schema.safeParse(value).success, String(value)).toBe(true);
      }
      for (const value of [0, 6, -1, 1.5, 4.5, Number.NaN, Number.POSITIVE_INFINITY]) {
        expect(schema.safeParse(value).success, String(value)).toBe(false);
      }
    }
  });

  it('defines feltStrengthSchema and sleepQualitySchema from the oneToFiveSchema base', () => {
    expect(feltStrengthSchema).toBe(oneToFiveSchema);
    expect(sleepQualitySchema).toBe(oneToFiveSchema);
  });

  it('accepts exactly the rpe integers 1-10', () => {
    for (let rpe = 1; rpe <= 10; rpe += 1) {
      expect(rpeSchema.safeParse(rpe).success, String(rpe)).toBe(true);
    }
    for (const value of [0, 11, -1, 5.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(rpeSchema.safeParse(value).success, String(value)).toBe(false);
    }
  });

  it('accepts exactly the leg-soreness integers 0-3', () => {
    for (const value of [0, 1, 2, 3]) {
      expect(legSorenessSchema.safeParse(value).success, String(value)).toBe(true);
    }
    for (const value of [4, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(legSorenessSchema.safeParse(value).success, String(value)).toBe(false);
    }
  });

  it('accepts exactly the reps-in-reserve integers 0-4 and extra-sets 0-3 (§3.2)', () => {
    for (const value of [0, 1, 2, 3, 4]) {
      expect(repsInReserveSchema.safeParse(value).success, String(value)).toBe(true);
    }
    for (const value of [5, -1, 2.5, Number.NaN]) {
      expect(repsInReserveSchema.safeParse(value).success, String(value)).toBe(false);
    }

    for (const value of [0, 1, 2, 3]) {
      expect(extraSetsPossibleSchema.safeParse(value).success, String(value)).toBe(true);
    }
    for (const value of [4, -1, 2.5, Number.NaN]) {
      expect(extraSetsPossibleSchema.safeParse(value).success, String(value)).toBe(false);
    }
  });

  it('returns a failure instead of throwing for undefined input', () => {
    const result = challengeIdSchema.safeParse(undefined);
    expect(result.success).toBe(false);
    expect(() => challengeIdSchema.safeParse(undefined)).not.toThrow();
    expect(() => oneToFiveSchema.safeParse(undefined)).not.toThrow();
  });
});

describe('REVIEW_ENUMS bundle (REQ-F07-4, AC-F07-6)', () => {
  it('carries the enum version', () => {
    expect(REVIEW_ENUMS.schemaVersion).toBe(REVIEW_ENUMS_SCHEMA_VERSION);
    expect(REVIEW_ENUMS.schemaVersion).toBe(1);
  });

  it('is frozen', () => {
    expect(Object.isFrozen(REVIEW_ENUMS)).toBe(true);
  });

  it('exposes exactly the contracted keys with the exported lists', () => {
    expect(Object.keys(REVIEW_ENUMS).sort()).toEqual([
      'bodyAreas',
      'challengeIds',
      'completionReasons',
      'completionValues',
      'extraSetsPossibleValues',
      'feltStrength',
      'legSorenessValues',
      'nextDayAreas',
      'painCharacters',
      'painEffects',
      'painLabels',
      'painSides',
      'painWhen',
      'repsInReserveValues',
      'rpeDescriptors',
      'schemaVersion',
      'strengthChallengeIds',
      'strengthDifficultyValues',
      'strengthFormValues',
      'tankValues',
    ]);

    expect(REVIEW_ENUMS.feltStrength).toBe(FELT_STRENGTH_IDS);
    expect(REVIEW_ENUMS.rpeDescriptors).toBe(RPE_DESCRIPTORS);
    expect(REVIEW_ENUMS.bodyAreas).toBe(BODY_AREAS);
    expect(REVIEW_ENUMS.painSides).toBe(PAIN_SIDES);
    expect(REVIEW_ENUMS.painCharacters).toBe(PAIN_CHARACTERS);
    expect(REVIEW_ENUMS.painWhen).toBe(PAIN_WHEN);
    expect(REVIEW_ENUMS.painEffects).toBe(PAIN_EFFECTS);
    expect(REVIEW_ENUMS.painLabels).toBe(PAIN_LABELS);
    expect(REVIEW_ENUMS.completionValues).toBe(COMPLETION_VALUES);
    expect(REVIEW_ENUMS.completionReasons).toBe(COMPLETION_REASONS);
    expect(REVIEW_ENUMS.challengeIds).toBe(CHALLENGE_IDS);
    expect(REVIEW_ENUMS.strengthChallengeIds).toBe(STRENGTH_CHALLENGE_IDS);
    expect(REVIEW_ENUMS.tankValues).toBe(TANK_VALUES);
    expect(REVIEW_ENUMS.legSorenessValues).toBe(LEG_SORENESS_VALUES);
    expect(REVIEW_ENUMS.strengthFormValues).toBe(STRENGTH_FORM_VALUES);
    expect(REVIEW_ENUMS.strengthDifficultyValues).toBe(STRENGTH_DIFFICULTY_VALUES);
    expect(REVIEW_ENUMS.nextDayAreas).toBe(NEXT_DAY_AREAS);
    expect(REVIEW_ENUMS.repsInReserveValues).toBe(REPS_IN_RESERVE_VALUES);
    expect(REVIEW_ENUMS.extraSetsPossibleValues).toBe(EXTRA_SETS_POSSIBLE_VALUES);
  });
});

describe('@coach/shared barrel — review enum exports (REQ-F07-8)', () => {
  it('re-exports every constant, schema and describeRpe as the module bindings', () => {
    expect(barrel.REVIEW_ENUMS_SCHEMA_VERSION).toBe(REVIEW_ENUMS_SCHEMA_VERSION);
    expect(barrel.FELT_STRENGTH_VALUES).toBe(FELT_STRENGTH_VALUES);
    expect(barrel.FELT_STRENGTH_IDS).toBe(FELT_STRENGTH_IDS);
    expect(barrel.RPE_DESCRIPTORS).toBe(RPE_DESCRIPTORS);
    expect(barrel.BODY_AREAS).toBe(BODY_AREAS);
    expect(barrel.PAIN_SIDES).toBe(PAIN_SIDES);
    expect(barrel.PAIN_CHARACTERS).toBe(PAIN_CHARACTERS);
    expect(barrel.PAIN_WHEN).toBe(PAIN_WHEN);
    expect(barrel.PAIN_EFFECTS).toBe(PAIN_EFFECTS);
    expect(barrel.PAIN_LABELS).toBe(PAIN_LABELS);
    expect(barrel.COMPLETION_VALUES).toBe(COMPLETION_VALUES);
    expect(barrel.COMPLETION_REASONS).toBe(COMPLETION_REASONS);
    expect(barrel.CHALLENGE_IDS).toBe(CHALLENGE_IDS);
    expect(barrel.STRENGTH_CHALLENGE_IDS).toBe(STRENGTH_CHALLENGE_IDS);
    expect(barrel.TANK_VALUES).toBe(TANK_VALUES);
    expect(barrel.LEG_SORENESS_VALUES).toBe(LEG_SORENESS_VALUES);
    expect(barrel.STRENGTH_FORM_VALUES).toBe(STRENGTH_FORM_VALUES);
    expect(barrel.STRENGTH_DIFFICULTY_VALUES).toBe(STRENGTH_DIFFICULTY_VALUES);
    expect(barrel.NEXT_DAY_AREAS).toBe(NEXT_DAY_AREAS);
    expect(barrel.REPS_IN_RESERVE_VALUES).toBe(REPS_IN_RESERVE_VALUES);
    expect(barrel.EXTRA_SETS_POSSIBLE_VALUES).toBe(EXTRA_SETS_POSSIBLE_VALUES);

    expect(barrel.oneToFiveSchema).toBe(oneToFiveSchema);
    expect(barrel.feltStrengthSchema).toBe(feltStrengthSchema);
    expect(barrel.sleepQualitySchema).toBe(sleepQualitySchema);
    expect(barrel.rpeSchema).toBe(rpeSchema);
    expect(barrel.bodyAreaSchema).toBe(bodyAreaSchema);
    expect(barrel.painSideSchema).toBe(painSideSchema);
    expect(barrel.painCharacterSchema).toBe(painCharacterSchema);
    expect(barrel.painWhenSchema).toBe(painWhenSchema);
    expect(barrel.painEffectSchema).toBe(painEffectSchema);
    expect(barrel.painLabelSchema).toBe(painLabelSchema);
    expect(barrel.completionValueSchema).toBe(completionValueSchema);
    expect(barrel.completionReasonSchema).toBe(completionReasonSchema);
    expect(barrel.challengeIdSchema).toBe(challengeIdSchema);
    expect(barrel.strengthChallengeIdSchema).toBe(strengthChallengeIdSchema);
    expect(barrel.tankSchema).toBe(tankSchema);
    expect(barrel.legSorenessSchema).toBe(legSorenessSchema);
    expect(barrel.strengthFormSchema).toBe(strengthFormSchema);
    expect(barrel.strengthDifficultySchema).toBe(strengthDifficultySchema);
    expect(barrel.nextDayAreaSchema).toBe(nextDayAreaSchema);
    expect(barrel.repsInReserveSchema).toBe(repsInReserveSchema);
    expect(barrel.extraSetsPossibleSchema).toBe(extraSetsPossibleSchema);

    expect(barrel.describeRpe).toBe(describeRpe);
    expect(barrel.REVIEW_ENUMS).toBe(REVIEW_ENUMS);
  });

  it('validates through the barrel', () => {
    expect(barrel.challengeIdSchema.safeParse('legs_heavy').success).toBe(true);
    expect(barrel.bodyAreaSchema.safeParse('elbow').success).toBe(false);
    expect(barrel.describeRpe(7)).toBe('hard');
  });

  it('does not repeat the F04 strength template or skip-reason literals (REQ-F07-7)', () => {
    // The template letters and the skip reasons belong to domain/strength.ts; no review enum
    // list or schema may re-declare them.
    const allReviewIds: readonly string[] = [
      ...FELT_STRENGTH_IDS,
      ...BODY_AREAS,
      ...PAIN_SIDES,
      ...PAIN_CHARACTERS,
      ...PAIN_WHEN,
      ...PAIN_EFFECTS,
      ...PAIN_LABELS,
      ...COMPLETION_VALUES,
      ...COMPLETION_REASONS,
      ...CHALLENGE_IDS,
      ...STRENGTH_CHALLENGE_IDS,
      ...TANK_VALUES,
      ...STRENGTH_FORM_VALUES,
      ...STRENGTH_DIFFICULTY_VALUES,
      ...NEXT_DAY_AREAS,
    ];

    for (const literal of ['A', 'B', 'C', 'no_equipment']) {
      expect(allReviewIds, literal).not.toContain(literal);
    }
  });
});
