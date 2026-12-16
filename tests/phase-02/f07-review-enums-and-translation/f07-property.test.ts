/**
 * F07 — Seeded property tests (REQ-F07-1 .. REQ-F07-6).
 *
 * Deterministic: fixed seeds (`mulberry32`), no clock, no network, synthetic
 * data only. Coverage per the phase plan's seeded property-test convention:
 *
 *   - 10,000 seeded `describeRpe` inputs agree with the independent §2.1
 *     descriptor table oracle;
 *   - 10,000 seeded arbitrary values across every enum schema agree with the
 *     independent accept/reject oracle and never make `safeParse` throw;
 *   - 10,000 seeded integers across every numeric scale agree with the
 *     independent inclusive-range oracle.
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
  expectedDescribeRpe,
  mulberry32,
  pick,
  randomInt,
} from './f07-fixtures';
import type { Parseable } from './f07-fixtures';

const ALL_IDS: readonly string[] = [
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

describe('F07 seeded property tests', () => {
  it('10,000 seeded describeRpe inputs agree with the §2.1 descriptor oracle', () => {
    const next = mulberry32(0x00f07001);
    for (let index = 0; index < 10_000; index += 1) {
      const mode = randomInt(next, 0, 5);
      let value: unknown;
      if (mode === 0) {
        value = randomInt(next, -5, 20);
      } else if (mode === 1) {
        value = randomInt(next, -1000, 1000) / 100;
      } else if (mode === 2) {
        value = randomInt(next, 1, 10);
      } else if (mode === 3) {
        value = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY][
          randomInt(next, 0, 2)
        ];
      } else if (mode === 4) {
        value = String(randomInt(next, 1, 10));
      } else {
        value = pick(next, [null, undefined, true, false, {}, [], 'easy']);
      }

      let actual: string | null = null;
      expect(
        () => {
          actual = enums.describeRpe(value as number);
        },
        `describeRpe(${String(value)}) threw`,
      ).not.toThrow();
      expect(actual, `describeRpe(${String(value)})`).toBe(expectedDescribeRpe(value));
    }
  });

  it('10,000 seeded arbitrary values agree with the enum-schema oracle and never throw', () => {
    const next = mulberry32(0x00f07002);
    for (let index = 0; index < 10_000; index += 1) {
      const vector = pick(next, ENUM_SCHEMA_VECTORS);
      const schema = schemaFor(vector.name);
      const mode = randomInt(next, 0, 6);
      let value: unknown;
      if (mode <= 2) {
        value = pick(next, vector.ids);
      } else if (mode === 3) {
        value = pick(next, ALL_IDS);
      } else if (mode === 4) {
        value = pick(next, ['', ' ', 'unknown', 'UNKNOWN', 'other ', 'left', 'knee', 'A']);
      } else if (mode === 5) {
        value = pick(next, [null, undefined, true, false, 0, 1, {}, [], [vector.ids[0]]]);
      } else {
        value = pick(next, [
          Number.NaN,
          Number.POSITIVE_INFINITY,
          ` ${vector.ids[0]}`,
          vector.ids[0].toUpperCase(),
        ]);
      }

      const expected =
        typeof value === 'string' && (vector.ids as readonly string[]).includes(value);
      let result: { success: boolean } | undefined;
      expect(
        () => {
          result = schema.safeParse(value);
        },
        `${vector.name}.safeParse(${String(value)}) threw`,
      ).not.toThrow();
      expect(result?.success, `${vector.name}(${JSON.stringify(value)})`).toBe(expected);
    }
  });

  it('10,000 seeded integers agree with the numeric-scale inclusive-range oracle', () => {
    const next = mulberry32(0x00f07003);
    for (let index = 0; index < 10_000; index += 1) {
      const vector = pick(next, NUMERIC_SCHEMA_VECTORS);
      const schema = schemaFor(vector.name);
      const value =
        randomInt(next, 0, 2) === 0
          ? randomInt(next, vector.min - 3, vector.max + 3)
          : randomInt(next, -50, 50);
      const expected =
        typeof value === 'number' &&
        Number.isInteger(value) &&
        value >= vector.min &&
        value <= vector.max;

      let result: { success: boolean } | undefined;
      expect(() => {
        result = schema.safeParse(value);
      }, `${vector.name}.safeParse(${value}) threw`).not.toThrow();
      expect(result?.success, `${vector.name}(${value})`).toBe(expected);
    }
  });
});
