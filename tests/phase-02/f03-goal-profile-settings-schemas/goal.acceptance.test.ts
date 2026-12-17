/**
 * F03 — Goal schema acceptance tests (REQ-F03-1, REQ-F03-7; AC-F03-1, AC-F03-2, AC-F03-8).
 *
 * Written from the feature card only:
 *   goalSchema = F01 record envelope +
 *   distance_m: number > 0, <= 200000
 *   time_s:     integer > 0, <= 604800
 *   raceDate:   localDateSchema (YYYY-MM-DD, real calendar date)
 *   bGoalTimeS: integer > 0, <= 604800, optional
 *   strict object at the root: unknown keys rejected, no envelope field optional.
 */
import { describe, expect, it } from 'vitest';

import { goalSchema } from '../../../packages/shared/src/domain/goal';
import {
  ENVELOPE,
  ENVELOPE_KEYS,
  VALID_LOCAL_DATES,
  expectUnrecognizedKey,
  issuesOf,
  mulberry32,
  randomInt,
  rejectPaths,
  validGoal,
} from './f03-fixtures';

describe('AC-F03-1 — a minimal valid Goal parses', () => {
  it('parses the card vector and returns the same values', () => {
    const input = validGoal();
    const result = goalSchema.safeParse(input);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual(input);
      expect(result.data.distance_m).toBe(42195);
      expect(result.data.time_s).toBe(14400);
      expect(result.data.raceDate).toBe('2027-06-20');
      expect(result.data.deletedAt).toBeNull();
    }
  });

  it('accepts a fractional distance (meters are not integers) and a non-null deletedAt', () => {
    expect(goalSchema.safeParse(validGoal({ distance_m: 21097.5 })).success).toBe(true);
    expect(goalSchema.safeParse(validGoal({ deletedAt: '2026-12-07T00:00:00.000Z' })).success).toBe(
      true,
    );
  });

  it('accepts a goal without bGoalTimeS and keeps the key absent', () => {
    const result = goalSchema.safeParse(validGoal());
    expect(result.success).toBe(true);
    if (result.success) {
      expect('bGoalTimeS' in result.data).toBe(false);
    }
  });

  it.each([1, 14400, 15000, 604800])('accepts bGoalTimeS: %s', (bGoalTimeS) => {
    const result = goalSchema.safeParse(validGoal({ bGoalTimeS }));
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.bGoalTimeS).toBe(bGoalTimeS);
    }
  });

  it.each([null, 0, -1, 1.5, 604801, '15000', true])('rejects bGoalTimeS: %s', (bGoalTimeS) => {
    const paths = rejectPaths(
      goalSchema,
      validGoal({ bGoalTimeS }),
      `bGoalTimeS ${String(bGoalTimeS)}`,
    );
    expect(paths).toContain('bGoalTimeS');
  });

  it('accepts a leap-day race date', () => {
    expect(goalSchema.safeParse(validGoal({ raceDate: '2024-02-29' })).success).toBe(true);
  });
});

describe('AC-F03-2 — Goal rejections', () => {
  it.each([0, -1, -0.5, 200000.01, 200001, Number.NaN, Number.POSITIVE_INFINITY, '42195', null])(
    'rejects distance_m: %s',
    (distance_m) => {
      const paths = rejectPaths(
        goalSchema,
        validGoal({ distance_m }),
        `distance_m ${String(distance_m)}`,
      );
      expect(paths).toContain('distance_m');
    },
  );

  it.each([1, 200000])('accepts distance_m: %s (bounds)', (distance_m) => {
    expect(goalSchema.safeParse(validGoal({ distance_m })).success).toBe(true);
  });

  it.each([
    0,
    -1,
    -3600,
    1.5,
    14400.5,
    604801,
    604800.1,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    '14400',
    null,
  ])('rejects time_s: %s', (time_s) => {
    const paths = rejectPaths(goalSchema, validGoal({ time_s }), `time_s ${String(time_s)}`);
    expect(paths).toContain('time_s');
  });

  it.each([1, 14400, 604800])('accepts time_s: %s (bounds)', (time_s) => {
    expect(goalSchema.safeParse(validGoal({ time_s })).success).toBe(true);
  });

  it.each([
    '2027-06-31',
    '2027-02-30',
    '2027-02-29',
    '2027-13-20',
    '2027-00-10',
    '2027-6-20',
    '2027-06-20T00:00:00Z',
    '2027-06-20T00:00:00.000Z',
    '2027-06-20T00:00:00+07:00',
    '20270620',
    '2027-06-20 ',
    '',
    'undefined',
    20270620,
    null,
  ])('rejects raceDate: %s', (raceDate) => {
    const paths = rejectPaths(goalSchema, validGoal({ raceDate }), `raceDate ${String(raceDate)}`);
    expect(paths).toContain('raceDate');
  });

  it.each([
    ['not-ulid', 'short nonsense'],
    ['01arz3ndektsv4rrffq69g5fav', 'lowercase ULID'],
    ['01ARZ3NDEKTSV4RRFFQ69G5FA', '25 characters'],
    ['01ARZ3NDEKTSV4RRFFQ69G5FAVV', '27 characters'],
    ['81ARZ3NDEKTSV4RRFFQ69G5FAV', 'first character > 7'],
    ['01ARZ3NDEKTSV4RRFFQ69G5FAI', 'contains I (not Crockford)'],
    ['', 'empty string'],
  ])('rejects id: %s (%s)', (id) => {
    const paths = rejectPaths(goalSchema, validGoal({ id }), `id ${id}`);
    expect(paths).toContain('id');
  });

  it.each([
    ['schemaVersion', 2],
    ['schemaVersion', 0],
    ['schemaVersion', '1'],
    ['schemaVersion', null],
    ['createdAt', '2026-12-06T05:30:00+07:00'],
    ['createdAt', '2026-12-06'],
    ['createdAt', 1765000000],
    ['updatedAt', 'yesterday'],
    ['updatedAt', '2026-12-06T05:30:00.000+00:00'],
    ['deletedAt', 'yesterday'],
    ['deletedAt', 0],
    ['deletedAt', false],
  ])('rejects a broken envelope field %s = %s', (field, value) => {
    const paths = rejectPaths(
      goalSchema,
      validGoal({ [field]: value }),
      `${field}=${String(value)}`,
    );
    expect(paths).toContain(field);
  });

  it.each([...ENVELOPE_KEYS])('rejects a missing envelope field: %s', (field) => {
    const input = validGoal();
    delete input[field];
    const paths = rejectPaths(goalSchema, input, `missing ${field}`);
    expect(paths).toContain(field);
  });

  it('rejects deletedAt present as undefined (the key is required, nullable only)', () => {
    const input = { ...validGoal(), deletedAt: undefined };
    expect(goalSchema.safeParse(input).success).toBe(false);
  });

  it('rejects every unknown key and no additional key is silently accepted', () => {
    expectUnrecognizedKey(goalSchema, validGoal({ vdot: 29.7 }), 'vdot', '', 'goal + vdot');
    expectUnrecognizedKey(goalSchema, validGoal({ extra: 1 }), 'extra', '', 'goal + extra');
    expectUnrecognizedKey(
      goalSchema,
      validGoal({ b_goal_time_s: 15000 }),
      'b_goal_time_s',
      '',
      'goal + b_goal_time_s',
    );
    expectUnrecognizedKey(
      goalSchema,
      validGoal({ race_date: '2027-06-20' }),
      'race_date',
      '',
      'snake',
    );
  });

  it('rejects an own __proto__ key coming from JSON.parse (no prototype pollution surface)', () => {
    const payload = JSON.parse(
      '{"__proto__":{"polluted":true},"distance_m":42195,"time_s":14400,"raceDate":"2027-06-20"}',
    ) as Record<string, unknown>;
    const withEnvelope = { ...ENVELOPE, ...payload };
    expect(goalSchema.safeParse(withEnvelope).success).toBe(false);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['number', 42],
    ['string', 'goal'],
    ['array', []],
    ['boolean', true],
    ['empty object', {}],
  ])('fails without throwing for %s input', (_label, input) => {
    expect(() => goalSchema.safeParse(input)).not.toThrow();
    expect(goalSchema.safeParse(input).success).toBe(false);
  });

  it('rejects a missing distance_m, time_s or raceDate', () => {
    for (const field of ['distance_m', 'time_s', 'raceDate']) {
      const input = validGoal();
      delete input[field];
      const paths = rejectPaths(goalSchema, input, `missing ${field}`);
      expect(paths).toContain(field);
    }
  });
});

describe('AC-F03-8 — Goal error shape is readable', () => {
  it('reports the offending path and a non-empty message for a single bad field', () => {
    const issues = issuesOf(goalSchema, validGoal({ distance_m: 0 }), 'distance_m 0');
    expect(issues).toHaveLength(1);
    expect(issues[0].path.join('.')).toBe('distance_m');
    expect(typeof issues[0].message).toBe('string');
    expect(issues[0].message.trim().length).toBeGreaterThan(0);
  });

  it('reports every failing field of a multi-field invalid goal', () => {
    const paths = rejectPaths(
      goalSchema,
      validGoal({ distance_m: 0, time_s: -1, raceDate: '2027-06-31', id: 'nope' }),
      'multi-field invalid goal',
    );

    for (const expected of ['distance_m', 'time_s', 'raceDate', 'id']) {
      expect(paths).toContain(expected);
    }
  });

  it('every issue carries a non-empty message', () => {
    const issues = issuesOf(
      goalSchema,
      validGoal({ distance_m: -5, time_s: 1.5, raceDate: 'nope' }),
      'three bad fields',
    );
    expect(issues.length).toBeGreaterThanOrEqual(3);
    for (const issue of issues) {
      expect(typeof issue.message).toBe('string');
      expect(issue.message.trim().length).toBeGreaterThan(0);
    }
  });
});

describe('Goal boundary property sweep (seeded, deterministic)', () => {
  it('accepts 10000 generated in-range goals and rejects the same goal pushed out of range', () => {
    const next = mulberry32(20260203);
    for (let index = 0; index < 10000; index += 1) {
      const distance_m = randomInt(next, 1, 200000) / (index % 2 === 0 ? 1 : 2);
      const time_s = randomInt(next, 1, 604800);
      const raceDate = VALID_LOCAL_DATES[randomInt(next, 0, VALID_LOCAL_DATES.length - 1)];
      const goal = validGoal({ distance_m, time_s, raceDate });

      expect(goalSchema.safeParse(goal).success, `index ${index}`).toBe(true);

      // Perturb one field out of the contracted range and require rejection.
      const target = index % 3;
      const broken =
        target === 0
          ? validGoal({ ...goal, distance_m: distance_m > 0 ? -distance_m : 0 })
          : target === 1
            ? validGoal({ ...goal, time_s: time_s + 604800 })
            : validGoal({ ...goal, raceDate: '2027-06-31' });
      expect(goalSchema.safeParse(broken).success, `broken index ${index}`).toBe(false);
    }
  });
});
