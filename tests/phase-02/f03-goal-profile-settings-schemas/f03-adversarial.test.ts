/**
 * F03 — Adversarial / coverage-gap tests (REQ-F03-6, REQ-F03-7; AC-F03-4, AC-F03-6, AC-F03-8).
 *
 * Written after the contracted acceptance suites (rule 1) to close gaps found
 * while reviewing the implementation: nested prototype-pollution payloads,
 * non-object array entries, a seeded "no unknown key is ever accepted" sweep,
 * and parse purity (the input is never mutated).
 */
import { describe, expect, it } from 'vitest';

import { goalSchema } from '../../../packages/shared/src/domain/goal';
import { fitnessProfileSchema, runResultSchema } from '../../../packages/shared/src/domain/profile';
import { userSettingsSchema } from '../../../packages/shared/src/domain/settings';
import {
  ENVELOPE_KEYS,
  envelope,
  mulberry32,
  randomInt,
  rejectPaths,
  validGoal,
  validProfile,
  validRunResult,
  validSettings,
} from './f03-fixtures';

const SCHEMAS = [
  ['goalSchema', goalSchema, validGoal()],
  ['fitnessProfileSchema', fitnessProfileSchema, validProfile()],
  ['userSettingsSchema', userSettingsSchema, validSettings()],
] as const;

describe('F03 adversarial — nested prototype-pollution payloads are rejected', () => {
  it('rejects an own __proto__ key inside the ai block', () => {
    const ai = JSON.parse(
      '{"__proto__":{"polluted":true},"enabled":false,"monthlyCallBudget":20}',
    ) as Record<string, unknown>;
    expect(userSettingsSchema.safeParse(validSettings({ ai })).success).toBe(false);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('rejects an own __proto__ key inside defaultSessionTimes', () => {
    const times = JSON.parse(
      '{"__proto__":{"polluted":true},"quality":"05:30","long":"05:00","strength":"18:00"}',
    ) as Record<string, unknown>;
    expect(
      userSettingsSchema.safeParse(validSettings({ defaultSessionTimes: times })).success,
    ).toBe(false);
  });

  it('rejects an own __proto__ key inside a run result', () => {
    const result = JSON.parse(
      '{"__proto__":{"polluted":true},"distance_m":5000,"time_s":1500,"date":"2026-08-23","allOut":true}',
    ) as Record<string, unknown>;
    expect(fitnessProfileSchema.safeParse(validProfile({ results: [result] })).success).toBe(false);
    expect(runResultSchema.safeParse(result).success).toBe(false);
  });
});

describe('F03 adversarial — non-object and non-array entries', () => {
  it.each([null, [], 'result', 42, true, {}])(
    'rejects a non-object run result entry: %s',
    (entry) => {
      const paths = rejectPaths(
        fitnessProfileSchema,
        validProfile({ results: [entry] }),
        `results[0] = ${String(entry)}`,
      );
      expect(paths.some((path) => path.startsWith('results.0'))).toBe(true);
    },
  );

  it('rejects a sparse weekday array (holes are not weekdays)', () => {
    // eslint-disable-next-line no-sparse-arrays
    const sparse = ['sat', , 'sun'] as unknown[];
    expect(fitnessProfileSchema.safeParse(validProfile({ runDays: sparse })).success).toBe(false);
  });

  it('rejects numeric and boolean weekday entries', () => {
    expect(fitnessProfileSchema.safeParse(validProfile({ runDays: [1, 2] })).success).toBe(false);
    expect(fitnessProfileSchema.safeParse(validProfile({ runDays: [true] })).success).toBe(false);
    expect(fitnessProfileSchema.safeParse(validProfile({ strengthDays: [{}] })).success).toBe(
      false,
    );
  });

  it.each([null, undefined, 42, 'text', true, []])(
    'fails without throwing for %s input on every F03 schema',
    (input) => {
      for (const [name, schema] of SCHEMAS) {
        expect(() => schema.safeParse(input), name).not.toThrow();
        expect(schema.safeParse(input).success, `${name} ${String(input)}`).toBe(false);
      }
      expect(runResultSchema.safeParse(input).success).toBe(false);
    },
  );
});

describe('F03 adversarial — oversized / out-of-range numbers', () => {
  it.each([
    Number.MAX_SAFE_INTEGER,
    Number.MAX_VALUE,
    Number.NEGATIVE_INFINITY,
    -Number.MAX_SAFE_INTEGER,
    1e21,
  ])('rejects %s on every bounded numeric field', (value) => {
    for (const field of ['distance_m', 'time_s']) {
      expect(goalSchema.safeParse(validGoal({ [field]: value })).success, `goal.${field}`).toBe(
        false,
      );
      expect(
        runResultSchema.safeParse(validRunResult({ [field]: value })).success,
        `result.${field}`,
      ).toBe(false);
    }
    for (const field of [
      'longestRecentRunKm',
      'avgWeeklyKm4w',
      'runsPerWeek',
      'experienceMonths',
      'restingHr',
      'maxHr',
      'age',
    ]) {
      expect(
        fitnessProfileSchema.safeParse(validProfile({ [field]: value })).success,
        `profile.${field}`,
      ).toBe(false);
    }
    expect(
      userSettingsSchema.safeParse(
        validSettings({ ai: { enabled: false, monthlyCallBudget: value } }),
      ).success,
      'ai.monthlyCallBudget',
    ).toBe(false);
  });

  it('rejects -0 for distance_m and time_s (0 is out of range)', () => {
    expect(goalSchema.safeParse(validGoal({ distance_m: -0 })).success).toBe(false);
    expect(goalSchema.safeParse(validGoal({ time_s: -0 })).success).toBe(false);
    expect(runResultSchema.safeParse(validRunResult({ distance_m: -0 })).success).toBe(false);
  });
});

describe('F03 adversarial — a seeded unknown key is never accepted', () => {
  it('rejects 1000 generated unknown keys at the root of every record schema', () => {
    const next = mulberry32(20260206);
    const known = new Set([
      ...ENVELOPE_KEYS,
      'distance_m',
      'time_s',
      'raceDate',
      'bGoalTimeS',
      'results',
      'longestRecentRunKm',
      'avgWeeklyKm4w',
      'runsPerWeek',
      'runDays',
      'strengthDays',
      'experienceMonths',
      'injuryHistory',
      'restingHr',
      'maxHr',
      'age',
      'timezone',
      'units',
      'defaultSessionTimes',
      'ai',
    ]);

    for (let index = 0; index < 1000; index += 1) {
      let key = `extra${randomInt(next, 0, 9999)}`;
      while (known.has(key)) {
        key = `${key}x`;
      }
      for (const [name, schema, record] of SCHEMAS) {
        expect(
          schema.safeParse({ ...record, [key]: randomInt(next, 0, 100) }).success,
          `${name} + ${key}`,
        ).toBe(false);
      }
      for (const nested of ['defaultSessionTimes', 'ai']) {
        const block = validSettings()[nested] as Record<string, unknown>;
        expect(
          userSettingsSchema.safeParse(validSettings({ [nested]: { ...block, [key]: 'value' } }))
            .success,
          `settings.${nested} + ${key}`,
        ).toBe(false);
      }
      expect(
        fitnessProfileSchema.safeParse(
          validProfile({ results: [{ ...validRunResult(), [key]: 1 }] }),
        ).success,
        `result + ${key}`,
      ).toBe(false);
    }
  });
});

describe('F03 purity — parsing never mutates the input', () => {
  it('leaves the parsed records byte-identical to their pre-parse snapshot', () => {
    const records = [validGoal(), validRunResult(), validProfile(), validSettings()];
    const snapshot = JSON.stringify(records);

    goalSchema.safeParse(records[0]);
    runResultSchema.safeParse(records[1]);
    fitnessProfileSchema.safeParse(records[2]);
    userSettingsSchema.safeParse(records[3]);

    expect(JSON.stringify(records)).toBe(snapshot);
  });

  it('returns a copy for nested blocks (mutating the result cannot change the source)', () => {
    const input = validSettings();
    const result = userSettingsSchema.safeParse(input);
    expect(result.success).toBe(true);
    if (result.success) {
      result.data.ai.enabled = true;
      result.data.defaultSessionTimes.quality = '09:00';
      expect((input.ai as Record<string, unknown>).enabled).toBe(false);
      expect((input.defaultSessionTimes as Record<string, unknown>).quality).toBe('05:30');
    }
  });

  it('repeated parses of the same object are deterministic', () => {
    const input = validProfile();
    const first = fitnessProfileSchema.safeParse(input);
    const second = fitnessProfileSchema.safeParse(input);
    expect(first.success).toBe(true);
    expect(second.success).toBe(true);
    if (first.success && second.success) {
      expect(second.data).toEqual(first.data);
    }
  });
});

describe('F03 — envelope identity across records', () => {
  it('every record schema requires all five envelope fields and accepts a tombstoned record', () => {
    for (const [name, schema, record] of SCHEMAS) {
      for (const field of ENVELOPE_KEYS) {
        const input: Record<string, unknown> = { ...envelope(), ...record };
        delete input[field];
        expect(schema.safeParse(input).success, `${name} missing ${field}`).toBe(false);
      }
      expect(
        schema.safeParse({ ...record, deletedAt: '2026-12-07T00:00:00.000Z' }).success,
        `${name} tombstone`,
      ).toBe(true);
      expect(
        schema.safeParse({ ...record, deletedAt: undefined }).success,
        `${name} undefined`,
      ).toBe(false);
    }
  });
});
