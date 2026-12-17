/**
 * F03 — RunResult / injuryHistorySchema / FitnessProfile acceptance tests
 * (REQ-F03-2, REQ-F03-3, REQ-F03-7; AC-F03-3, AC-F03-4, AC-F03-5, AC-F03-8).
 *
 * Written from the feature card only:
 *   runResultSchema = strict, NO envelope:
 *     distance_m number > 0 <= 200000, time_s integer > 0 <= 604800,
 *     date localDateSchema, allOut boolean
 *   injuryHistorySchema = z.enum(['none', 'minor', 'recurring'])
 *   fitnessProfileSchema = envelope +
 *     results 0-50 runResults, longestRecentRunKm 0-200, avgWeeklyKm4w 0-500,
 *     runsPerWeek int 0-7, runDays/strengthDays 0-7 weekdays with NO duplicate,
 *     experienceMonths 0-1200, injuryHistory, optional restingHr 25-120,
 *     maxHr 60-250, age 5-120.
 */
import { describe, expect, it } from 'vitest';

import {
  fitnessProfileSchema,
  injuryHistorySchema,
  runResultSchema,
} from '../../../packages/shared/src/domain/profile';
import {
  ENVELOPE_KEYS,
  VALID_LOCAL_DATES,
  WEEKDAYS,
  distinctWeekdays,
  envelope,
  expectUnrecognizedKey,
  issuesOf,
  mulberry32,
  randomInt,
  rejectPaths,
  validProfile,
  validRunResult,
} from './f03-fixtures';

describe('AC-F03-5 — RunResult', () => {
  it('parses the Appendix A result unchanged', () => {
    const input = validRunResult();
    const result = runResultSchema.safeParse(input);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual(input);
      expect(result.data.allOut).toBe(true);
    }
  });

  it('accepts allOut: false', () => {
    const result = runResultSchema.safeParse(validRunResult({ allOut: false }));
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.allOut).toBe(false);
    }
  });

  it.each([0, -1, -0.5, 200000.01, 200001, Number.NaN, Number.POSITIVE_INFINITY, '21097.5', null])(
    'rejects distance_m: %s',
    (distance_m) => {
      const paths = rejectPaths(
        runResultSchema,
        validRunResult({ distance_m }),
        `result distance_m ${String(distance_m)}`,
      );
      expect(paths).toContain('distance_m');
    },
  );

  it.each([1, 21097.5, 200000])('accepts distance_m: %s (bounds)', (distance_m) => {
    expect(runResultSchema.safeParse(validRunResult({ distance_m })).success).toBe(true);
  });

  it.each([0, -1, 1.5, 604801, Number.NaN, '8542', null])('rejects time_s: %s', (time_s) => {
    const paths = rejectPaths(
      runResultSchema,
      validRunResult({ time_s }),
      `result time_s ${String(time_s)}`,
    );
    expect(paths).toContain('time_s');
  });

  it.each([1, 8542, 604800])('accepts time_s: %s (bounds)', (time_s) => {
    expect(runResultSchema.safeParse(validRunResult({ time_s })).success).toBe(true);
  });

  it.each([
    '2026-08-23T00:00:00Z',
    '2026-08-23T00:00:00+07:00',
    '2026-02-30',
    '2026-8-23',
    '20260823',
    '',
    20260823,
    null,
  ])('rejects date: %s', (date) => {
    const paths = rejectPaths(
      runResultSchema,
      validRunResult({ date }),
      `result date ${String(date)}`,
    );
    expect(paths).toContain('date');
  });

  it.each([
    ['missing', undefined],
    ['string', 'true'],
    ['number', 1],
    ['null', null],
  ])('rejects allOut: %s', (_label, allOut) => {
    const input = validRunResult();
    if (allOut === undefined) {
      delete input.allOut;
    } else {
      input.allOut = allOut;
    }
    const paths = rejectPaths(runResultSchema, input, `allOut ${String(allOut)}`);
    expect(paths).toContain('allOut');
  });

  it('rejects unknown keys, including record-envelope fields (RunResult carries no envelope)', () => {
    expectUnrecognizedKey(
      runResultSchema,
      validRunResult({ note: 'felt good' }),
      'note',
      '',
      'result + note',
    );
    expectUnrecognizedKey(
      runResultSchema,
      validRunResult({ raceName: 'Half marathon' }),
      'raceName',
      '',
      'result + raceName',
    );

    for (const field of ENVELOPE_KEYS) {
      const value =
        field === 'id'
          ? '01ARZ3NDEKTSV4RRFFQ69G5FAV'
          : field === 'schemaVersion'
            ? 1
            : field === 'deletedAt'
              ? null
              : '2026-12-06T05:30:00.000Z';
      expectUnrecognizedKey(
        runResultSchema,
        validRunResult({ [field]: value }),
        field,
        '',
        `result + envelope field ${field}`,
      );
    }
  });

  it('rejects an own __proto__ key from JSON.parse', () => {
    const payload = JSON.parse(
      '{"__proto__":{"polluted":true},"distance_m":5000,"time_s":1500,"date":"2026-08-23","allOut":true}',
    ) as Record<string, unknown>;
    expect(runResultSchema.safeParse(payload).success).toBe(false);
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['number', 42],
    ['string', 'result'],
    ['array', []],
    ['boolean', true],
    ['empty object', {}],
  ])('fails without throwing for %s input', (_label, input) => {
    expect(() => runResultSchema.safeParse(input)).not.toThrow();
    expect(runResultSchema.safeParse(input).success).toBe(false);
  });
});

describe('AC-F03-4 — injuryHistorySchema enum', () => {
  it.each(['none', 'minor', 'recurring'])('accepts %s', (value) => {
    expect(injuryHistorySchema.safeParse(value).success).toBe(true);
  });

  it('declares exactly the three contracted enum values', () => {
    expect([...injuryHistorySchema.options].sort()).toEqual(['minor', 'none', 'recurring']);
  });

  it.each([
    'major',
    'None',
    'NONE',
    'none ',
    ' none',
    '',
    'recurring_injury',
    null,
    0,
    true,
    {},
    [],
  ])('rejects %s', (value) => {
    expect(injuryHistorySchema.safeParse(value).success).toBe(false);
  });
});

describe('AC-F03-3 — FitnessProfile happy path', () => {
  it('parses the Appendix A demo profile unchanged', () => {
    const input = validProfile();
    const result = fitnessProfileSchema.safeParse(input);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual(input);
      expect(result.data.results).toHaveLength(1);
      expect(result.data.runDays).toEqual(['sat', 'sun']);
      expect(result.data.strengthDays).toEqual(['mon', 'wed', 'thu']);
    }
  });

  it('accepts an empty results array', () => {
    expect(fitnessProfileSchema.safeParse(validProfile({ results: [] })).success).toBe(true);
  });

  it('accepts absent optional HR/age fields and keeps them absent', () => {
    const result = fitnessProfileSchema.safeParse(validProfile());
    expect(result.success).toBe(true);
    if (result.success) {
      expect('restingHr' in result.data).toBe(false);
      expect('maxHr' in result.data).toBe(false);
      expect('age' in result.data).toBe(false);
    }
  });

  it.each([
    [55, 185, 44],
    [25, 60, 5],
    [120, 250, 120],
  ])('accepts restingHr %s / maxHr %s / age %s', (restingHr, maxHr, age) => {
    const result = fitnessProfileSchema.safeParse(validProfile({ restingHr, maxHr, age }));
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.restingHr).toBe(restingHr);
      expect(result.data.maxHr).toBe(maxHr);
      expect(result.data.age).toBe(age);
    }
  });

  it.each(['none', 'minor', 'recurring'])('accepts injuryHistory %s', (injuryHistory) => {
    expect(fitnessProfileSchema.safeParse(validProfile({ injuryHistory })).success).toBe(true);
  });

  it('accepts a non-null deletedAt and an empty weekday list on both fields', () => {
    expect(
      fitnessProfileSchema.safeParse(
        validProfile({ deletedAt: '2026-12-07T00:00:00.000Z', runDays: [], strengthDays: [] }),
      ).success,
    ).toBe(true);
  });

  it('accepts all seven weekdays on both fields (no duplicates)', () => {
    expect(
      fitnessProfileSchema.safeParse(
        validProfile({ runDays: [...WEEKDAYS], strengthDays: [...WEEKDAYS] }),
      ).success,
    ).toBe(true);
  });

  it('accepts 50 results', () => {
    const results = Array.from({ length: 50 }, (_unused, index) =>
      validRunResult({ date: VALID_LOCAL_DATES[index % VALID_LOCAL_DATES.length] }),
    );
    expect(fitnessProfileSchema.safeParse(validProfile({ results })).success).toBe(true);
  });
});

describe('AC-F03-4 — FitnessProfile numeric and list boundaries', () => {
  it.each([
    ['longestRecentRunKm', 0],
    ['longestRecentRunKm', 200],
    ['avgWeeklyKm4w', 0],
    ['avgWeeklyKm4w', 500],
    ['runsPerWeek', 0],
    ['runsPerWeek', 7],
    ['experienceMonths', 0],
    ['experienceMonths', 1200],
    ['restingHr', 25],
    ['restingHr', 120],
    ['maxHr', 60],
    ['maxHr', 250],
    ['age', 5],
    ['age', 120],
  ])('accepts %s = %s (lower/upper bound)', (field, value) => {
    expect(fitnessProfileSchema.safeParse(validProfile({ [field]: value })).success).toBe(true);
  });

  it.each([
    ['longestRecentRunKm', -0.1],
    ['longestRecentRunKm', 200.1],
    ['avgWeeklyKm4w', -1],
    ['avgWeeklyKm4w', 500.1],
    ['runsPerWeek', 8],
    ['runsPerWeek', -1],
    ['runsPerWeek', 2.5],
    ['runsPerWeek', Number.NaN],
    ['runsPerWeek', '2'],
    ['runsPerWeek', null],
    ['experienceMonths', -1],
    ['experienceMonths', 1200.1],
    ['experienceMonths', '7'],
    ['restingHr', 24],
    ['restingHr', 121],
    ['restingHr', 300],
    ['restingHr', 60.5],
    ['restingHr', null],
    ['maxHr', 59],
    ['maxHr', 251],
    ['maxHr', 300],
    ['maxHr', 180.5],
    ['maxHr', '185'],
    ['age', 4],
    ['age', 2],
    ['age', 121],
    ['age', 30.5],
    ['age', null],
  ])('rejects %s = %s', (field, value) => {
    const paths = rejectPaths(
      fitnessProfileSchema,
      validProfile({ [field]: value }),
      `${field}=${String(value)}`,
    );
    expect(paths).toContain(field);
  });

  it('rejects 51 results on the results path', () => {
    const results = Array.from({ length: 51 }, () => validRunResult());
    const paths = rejectPaths(fitnessProfileSchema, validProfile({ results }), '51 results');
    expect(paths).toContain('results');
  });

  it.each(['not-an-array', null, {}, 7])('rejects a non-array results value: %s', (results) => {
    const paths = rejectPaths(
      fitnessProfileSchema,
      validProfile({ results }),
      `results ${String(results)}`,
    );
    expect(paths).toContain('results');
  });
});

describe('AC-F03-4 — duplicate weekday rejection', () => {
  it.each([
    ['runDays', ['sat', 'sat']],
    ['runDays', ['sat', 'sun', 'sat']],
    ['runDays', ['mon', 'tue', 'wed', 'mon']],
    ['strengthDays', ['mon', 'mon']],
    ['strengthDays', ['mon', 'wed', 'thu', 'wed']],
  ])('rejects duplicate weekdays in %s: %s', (field, value) => {
    const paths = rejectPaths(
      fitnessProfileSchema,
      validProfile({ [field]: value }),
      `${field} duplicate ${JSON.stringify(value)}`,
    );
    expect(paths).toContain(field);
  });

  it('rejects an 8-entry weekday list on both fields', () => {
    const eight = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun', 'mon'];
    for (const field of ['runDays', 'strengthDays']) {
      const paths = rejectPaths(
        fitnessProfileSchema,
        validProfile({ [field]: eight }),
        `${field} 8 entries`,
      );
      expect(paths).toContain(field);
    }
  });

  it.each(['monday', 'MON', 'Mon', '1', '', null, 3])(
    'rejects the non-weekday entry %s at runDays.0',
    (entry) => {
      const paths = rejectPaths(
        fitnessProfileSchema,
        validProfile({ runDays: [entry] }),
        `runDays [${String(entry)}]`,
      );
      expect(paths).toContain('runDays.0');
    },
  );

  it.each(['not-an-array', null, {}, 'sat'])('rejects a non-array runDays value: %s', (runDays) => {
    const paths = rejectPaths(
      fitnessProfileSchema,
      validProfile({ runDays }),
      `runDays ${String(runDays)}`,
    );
    expect(paths).toContain('runDays');
  });

  it('rejects a duplicate weekday in strengthDays even when runDays is valid', () => {
    const paths = rejectPaths(
      fitnessProfileSchema,
      validProfile({ runDays: ['sat', 'sun'], strengthDays: ['tue', 'tue'] }),
      'strengthDays duplicate',
    );
    expect(paths).toContain('strengthDays');
  });
});

describe('AC-F03-4 — FitnessProfile enum, envelope and unknown keys', () => {
  it.each(['major', 'None', '', 'NONE', 'recurring '])(
    'rejects injuryHistory: %s',
    (injuryHistory) => {
      const paths = rejectPaths(
        fitnessProfileSchema,
        validProfile({ injuryHistory }),
        `injuryHistory ${injuryHistory}`,
      );
      expect(paths).toContain('injuryHistory');
    },
  );

  it.each([...ENVELOPE_KEYS])('rejects a missing envelope field: %s', (field) => {
    const input = validProfile();
    delete input[field];
    const paths = rejectPaths(fitnessProfileSchema, input, `missing ${field}`);
    expect(paths).toContain(field);
  });

  it('rejects broken envelope values', () => {
    for (const [field, value] of [
      ['id', 'not-a-ulid'],
      ['schemaVersion', 2],
      ['createdAt', '2026-12-06T05:30:00+07:00'],
      ['updatedAt', 'not-a-timestamp'],
      ['deletedAt', 'not-a-timestamp'],
    ] as const) {
      const paths = rejectPaths(
        fitnessProfileSchema,
        validProfile({ [field]: value }),
        `${field}=${value}`,
      );
      expect(paths).toContain(field);
    }
  });

  it('rejects unknown keys on the profile and on a nested result', () => {
    expectUnrecognizedKey(
      fitnessProfileSchema,
      validProfile({ vdot: 29.7 }),
      'vdot',
      '',
      'profile + vdot',
    );
    expectUnrecognizedKey(
      fitnessProfileSchema,
      validProfile({ targetTime_s: 14400 }),
      'targetTime_s',
      '',
      'profile + targetTime_s',
    );
    expectUnrecognizedKey(
      fitnessProfileSchema,
      validProfile({ results: [validRunResult({ raceName: 'Half' })] }),
      'raceName',
      'results.0',
      'profile result + raceName',
    );
    expectUnrecognizedKey(
      fitnessProfileSchema,
      validProfile({ results: [validRunResult({ id: '01ARZ3NDEKTSV4RRFFQ69G5FAV' })] }),
      'id',
      'results.0',
      'profile result + id',
    );
  });

  it('rejects an own __proto__ key from JSON.parse', () => {
    const payload = JSON.parse(
      `{"__proto__":{"polluted":true},"results":[],"longestRecentRunKm":12,"avgWeeklyKm4w":20,"runsPerWeek":2,"runDays":[],"strengthDays":[],"experienceMonths":7,"injuryHistory":"none"}`,
    ) as Record<string, unknown>;
    expect(fitnessProfileSchema.safeParse({ ...envelope(), ...payload }).success).toBe(false);
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['number', 42],
    ['string', 'profile'],
    ['array', []],
    ['boolean', true],
    ['empty object', {}],
  ])('fails without throwing for %s input', (_label, input) => {
    expect(() => fitnessProfileSchema.safeParse(input)).not.toThrow();
    expect(fitnessProfileSchema.safeParse(input).success).toBe(false);
  });

  it('rejects a missing results/longestRecentRunKm/avgWeeklyKm4w/runsPerWeek/runDays/strengthDays/experienceMonths/injuryHistory', () => {
    for (const field of [
      'results',
      'longestRecentRunKm',
      'avgWeeklyKm4w',
      'runsPerWeek',
      'runDays',
      'strengthDays',
      'experienceMonths',
      'injuryHistory',
    ]) {
      const input = validProfile();
      delete input[field];
      const paths = rejectPaths(fitnessProfileSchema, input, `missing ${field}`);
      expect(paths).toContain(field);
    }
  });
});

describe('AC-F03-8 — FitnessProfile error shape is readable', () => {
  it('names results.0.distance_m for a bad nested result', () => {
    const issues = issuesOf(
      fitnessProfileSchema,
      validProfile({ results: [validRunResult({ distance_m: 0 })] }),
      'results[0].distance_m = 0',
    );
    expect(issues.map((issue) => issue.path.join('.'))).toContain('results.0.distance_m');
    for (const issue of issues) {
      expect(issue.message.trim().length).toBeGreaterThan(0);
    }
  });

  it('names the nested field of the second result', () => {
    const results = [validRunResult(), validRunResult({ date: '2026-02-30' })];
    const issues = issuesOf(
      fitnessProfileSchema,
      validProfile({ results }),
      'results[1].date invalid',
    );
    expect(issues.map((issue) => issue.path.join('.'))).toContain('results.1.date');
  });

  it('names injuryHistory, runDays and strengthDays for their failures', () => {
    const enumIssues = issuesOf(
      fitnessProfileSchema,
      validProfile({ injuryHistory: 'major' }),
      'injuryHistory enum',
    );
    expect(enumIssues.map((issue) => issue.path.join('.'))).toContain('injuryHistory');

    const dupIssues = issuesOf(
      fitnessProfileSchema,
      validProfile({ runDays: ['sat', 'sat'] }),
      'duplicate runDays',
    );
    expect(dupIssues.map((issue) => issue.path.join('.'))).toContain('runDays');
    for (const issue of dupIssues) {
      expect(issue.message.trim().length).toBeGreaterThan(0);
    }
  });

  it('reports every failing field at once', () => {
    const paths = rejectPaths(
      fitnessProfileSchema,
      validProfile({ runsPerWeek: 8, avgWeeklyKm4w: -1, restingHr: 300, age: 2, maxHr: 5 }),
      'five bad fields',
    );
    for (const expected of ['runsPerWeek', 'avgWeeklyKm4w', 'restingHr', 'age', 'maxHr']) {
      expect(paths).toContain(expected);
    }
  });
});

describe('FitnessProfile boundary property sweep (seeded, deterministic)', () => {
  it('accepts 2000 generated in-range profiles and rejects a single-field perturbation', () => {
    const next = mulberry32(20260204);
    for (let index = 0; index < 2000; index += 1) {
      const results = Array.from({ length: randomInt(next, 0, 10) }, () =>
        validRunResult({
          distance_m: randomInt(next, 1, 200000) / 2,
          time_s: randomInt(next, 1, 604800),
          date: VALID_LOCAL_DATES[randomInt(next, 0, VALID_LOCAL_DATES.length - 1)],
          allOut: index % 2 === 0,
        }),
      );
      const runDayCount = randomInt(next, 0, 7);
      const strengthDayCount = randomInt(next, 0, 7);
      const profile = validProfile({
        results,
        longestRecentRunKm: randomInt(next, 0, 200),
        avgWeeklyKm4w: randomInt(next, 0, 500),
        runsPerWeek: randomInt(next, 0, 7),
        runDays: distinctWeekdays(next, runDayCount),
        strengthDays: distinctWeekdays(next, strengthDayCount),
        experienceMonths: randomInt(next, 0, 1200),
        injuryHistory: (['none', 'minor', 'recurring'] as const)[randomInt(next, 0, 2)],
      });

      expect(fitnessProfileSchema.safeParse(profile).success, `index ${index}`).toBe(true);

      const broken =
        index % 2 === 0
          ? validProfile({ ...profile, results: [...results, validRunResult({ distance_m: 0 })] })
          : validProfile({ ...profile, runDays: ['sat', 'sat'] });
      expect(fitnessProfileSchema.safeParse(broken).success, `broken index ${index}`).toBe(false);
    }
  });

  it('accepts a generated result only when every field is inside its contracted range', () => {
    const next = mulberry32(20260205);
    for (let index = 0; index < 10000; index += 1) {
      const distance_m = randomInt(next, 1, 200000);
      const time_s = randomInt(next, 1, 604800);
      const date = VALID_LOCAL_DATES[randomInt(next, 0, VALID_LOCAL_DATES.length - 1)];
      expect(
        runResultSchema.safeParse(
          validRunResult({ distance_m, time_s, date, allOut: index % 2 === 1 }),
        ).success,
        `valid result index ${index}`,
      ).toBe(true);
      expect(
        runResultSchema.safeParse(validRunResult({ distance_m, time_s: time_s + 1.5, date }))
          .success,
        `fractional time index ${index}`,
      ).toBe(false);
    }
  });
});

describe('AC-F03-4 — injuryHistorySchema is the single enum definition', () => {
  it('is the exact schema used by the profile field', () => {
    const field = fitnessProfileSchema.shape.injuryHistory;
    expect(field).toBe(injuryHistorySchema);
    // The field rejects exactly what the enum rejects and accepts what it accepts.
    for (const value of ['none', 'minor', 'recurring', 'major', '', null]) {
      expect(field.safeParse(value).success, `field ${String(value)}`).toBe(
        injuryHistorySchema.safeParse(value).success,
      );
    }
  });

  it('declares the three contracted options in the card order', () => {
    expect(injuryHistorySchema.options).toEqual(['none', 'minor', 'recurring']);
  });
});
