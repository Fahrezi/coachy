/**
 * F07 — Review enum zod schemas acceptance tests (REQ-F07-2; AC-F07-4).
 *
 * Every enum schema must accept only its listed ids with no coercion, and every
 * numeric scale must accept only its inclusive integer range. Written from the
 * feature card and `COACH_APP_REVIEW_SPEC.md` §2.1-§2.3, §3.2-§3.4, §5 before
 * reading `packages/shared/src/review/enums.ts`.
 */
import { describe, expect, it } from 'vitest';

import * as enums from '../../../packages/shared/src/review/enums';
import {
  BODY_AREAS,
  CHALLENGE_IDS,
  COMPLETION_REASONS,
  COMPLETION_VALUES,
  ENUM_SCHEMA_VECTORS,
  NEXT_DAY_AREAS,
  NUMERIC_SCHEMA_VECTORS,
  PAIN_CHARACTERS,
  PAIN_EFFECTS,
  PAIN_LABELS,
  PAIN_SIDES,
  PAIN_WHEN,
  STRENGTH_CHALLENGE_IDS,
  STRENGTH_DIFFICULTY_VALUES,
  STRENGTH_FORM_VALUES,
  TANK_VALUES,
  expectAccepts,
  expectRejects,
} from './f07-fixtures';
import type { Parseable } from './f07-fixtures';

const ALL_ENUM_IDS: readonly string[] = [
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

function schemaFor(name: string): Parseable {
  const schema = (enums as unknown as Record<string, Parseable>)[name];
  if (!schema) {
    throw new Error(`enums module does not export schema ${name}`);
  }
  return schema;
}

describe('AC-F07-4 — enum schemas accept exactly their contracted ids', () => {
  for (const vector of ENUM_SCHEMA_VECTORS) {
    it(`${vector.name} accepts every listed id and returns it unchanged`, () => {
      const schema = schemaFor(vector.name);
      for (const id of vector.ids) {
        expectAccepts(schema, id, `${vector.name}(${id})`);
        const result = schema.safeParse(id) as { success: boolean; data?: unknown };
        expect(result.success).toBe(true);
        expect(result.data).toBe(id);
      }
    });

    it(`${vector.name} rejects ids from another enum`, () => {
      const schema = schemaFor(vector.name);
      const foreign = ALL_ENUM_IDS.filter((id) => !(vector.ids as readonly string[]).includes(id));
      expect(foreign.length).toBeGreaterThan(0);
      for (const id of new Set(foreign)) {
        expectRejects(schema, id, `${vector.name}(foreign ${id})`);
      }
    });

    it(`${vector.name} rejects unknown, cased, padded, empty and non-string values`, () => {
      const schema = schemaFor(vector.name);
      const [firstId] = vector.ids as readonly string[];
      const wrongType: unknown[] = [
        undefined,
        null,
        true,
        false,
        0,
        1,
        {},
        [],
        [firstId],
        Number.NaN,
      ];
      const badStrings = [
        '',
        ' ',
        'unknown',
        'UNKNOWN',
        `${firstId} `,
        ` ${firstId}`,
        firstId.toUpperCase(),
        `${firstId}_`,
        `not_${firstId}`,
        `${firstId}${firstId}`,
      ];
      for (const value of [...wrongType, ...badStrings]) {
        expectRejects(schema, value, `${vector.name}(${JSON.stringify(value)})`);
      }
    });
  }

  it('challengeIdSchema.parse("unknown") throws and bodyAreaSchema.parse("knee") passes', () => {
    expect(() => enums.challengeIdSchema.parse('unknown')).toThrow();
    expect(enums.bodyAreaSchema.parse('knee')).toBe('knee');
  });

  it('challengeIdSchema.safeParse(undefined) returns failure without throwing', () => {
    let result: { success: boolean } | undefined;
    expect(() => {
      result = enums.challengeIdSchema.safeParse(undefined);
    }).not.toThrow();
    expect(result?.success).toBe(false);
  });
});

describe('AC-F07-4 — numeric scales accept only their inclusive integer range', () => {
  for (const vector of NUMERIC_SCHEMA_VECTORS) {
    it(`${vector.name} accepts every integer in [${vector.min}, ${vector.max}] unchanged`, () => {
      const schema = schemaFor(vector.name);
      for (let value = vector.min; value <= vector.max; value += 1) {
        expectAccepts(schema, value, `${vector.name}(${value})`);
        const result = schema.safeParse(value) as { success: boolean; data?: unknown };
        expect(result.success).toBe(true);
        expect(result.data).toBe(value);
      }
    });

    it(`${vector.name} rejects out-of-range integers, fractions, non-finite and non-numbers`, () => {
      const schema = schemaFor(vector.name);
      const rejected: unknown[] = [
        vector.min - 1,
        vector.min - 100,
        vector.max + 1,
        vector.max + 100,
        1e6,
        -1,
        vector.min + 0.5,
        vector.max - 0.5,
        Number.NaN,
        Number.POSITIVE_INFINITY,
        Number.NEGATIVE_INFINITY,
        String(vector.min),
        String(vector.max),
        ` ${vector.min} `,
        `${vector.min}.0`,
        '',
        null,
        undefined,
        true,
        false,
        {},
        [],
        [vector.min],
      ];
      for (const value of rejected) {
        expectRejects(schema, value, `${vector.name}(${String(value)})`);
      }
    });

    it(`${vector.name}.safeParse never throws on hostile input`, () => {
      const schema = schemaFor(vector.name);
      const hostile: unknown[] = [
        undefined,
        null,
        Symbol('rpe'),
        () => 3,
        { valueOf: () => 3, toString: () => '3' },
        new Map([[1, 2]]),
      ];
      for (const value of hostile) {
        expect(() => schema.safeParse(value)).not.toThrow();
        expect(schema.safeParse(value).success).toBe(false);
      }
    });
  }

  it('accepts the card AC-F07-4 numeric boundaries exactly (legSoreness 0, rpe 1/10, oneToFive 1/5)', () => {
    expect(enums.legSorenessSchema.safeParse(0).success).toBe(true);
    expect(enums.legSorenessSchema.safeParse(3).success).toBe(true);
    expect(() => enums.legSorenessSchema.parse(4)).toThrow();
    expect(enums.rpeSchema.safeParse(1).success).toBe(true);
    expect(enums.rpeSchema.safeParse(10).success).toBe(true);
    expect(() => enums.rpeSchema.parse(0)).toThrow();
    expect(() => enums.rpeSchema.parse(11)).toThrow();
    expect(enums.oneToFiveSchema.safeParse(1).success).toBe(true);
    expect(enums.oneToFiveSchema.safeParse(5).success).toBe(true);
    expect(enums.oneToFiveSchema.safeParse(0).success).toBe(false);
    expect(enums.oneToFiveSchema.safeParse(6).success).toBe(false);
  });

  it('feltStrengthSchema.parse("3") throws (no coercion from strings)', () => {
    expect(() => enums.feltStrengthSchema.parse('3')).toThrow();
    expect(() => enums.rpeSchema.parse('5')).toThrow();
    expect(() => enums.legSorenessSchema.parse('2')).toThrow();
    expect(() => enums.repsInReserveSchema.parse('4')).toThrow();
    expect(() => enums.extraSetsPossibleSchema.parse('3')).toThrow();
    expect(() => enums.sleepQualitySchema.parse('5')).toThrow();
  });

  it('repsInReserve 0-4 / extraSetsPossible 0-3 boundaries match §3.2', () => {
    expect(enums.repsInReserveSchema.safeParse(0).success).toBe(true);
    expect(enums.repsInReserveSchema.safeParse(4).success).toBe(true);
    expect(enums.repsInReserveSchema.safeParse(5).success).toBe(false);
    expect(enums.extraSetsPossibleSchema.safeParse(0).success).toBe(true);
    expect(enums.extraSetsPossibleSchema.safeParse(3).success).toBe(true);
    expect(enums.extraSetsPossibleSchema.safeParse(4).success).toBe(false);
  });
});

describe('REQ-F07-2 — oneToFiveSchema is the shared 1-5 base', () => {
  it('feltStrengthSchema and sleepQualitySchema are defined from oneToFiveSchema (one definition)', () => {
    expect(enums.feltStrengthSchema).toBe(enums.oneToFiveSchema);
    expect(enums.sleepQualitySchema).toBe(enums.oneToFiveSchema);
  });

  it('the three 1-5 schemas accept and reject the same vectors', () => {
    const vectors: unknown[] = [0, 1, 2, 3, 4, 5, 6, 1.5, '3', null, undefined, Number.NaN];
    for (const value of vectors) {
      const expected = enums.oneToFiveSchema.safeParse(value).success;
      expect(
        enums.feltStrengthSchema.safeParse(value).success,
        `feltStrength ${String(value)}`,
      ).toBe(expected);
      expect(
        enums.sleepQualitySchema.safeParse(value).success,
        `sleepQuality ${String(value)}`,
      ).toBe(expected);
    }
  });

  it('every schema in the enums module is a zod schema with safeParse', () => {
    const schemas = Object.entries(enums).filter(([name]) => name.endsWith('Schema'));
    expect(schemas.map(([name]) => name).sort()).toEqual(
      NUMERIC_SCHEMA_VECTORS.map((vector) => vector.name)
        .concat(ENUM_SCHEMA_VECTORS.map((vector) => vector.name))
        .sort(),
    );
    for (const [name, schema] of schemas) {
      expect(typeof (schema as Parseable).safeParse, name).toBe('function');
    }
  });
});
