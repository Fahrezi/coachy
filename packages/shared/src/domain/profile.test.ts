import { describe, expect, it } from 'vitest';

import * as barrel from '../index';
import { recordBaseShape } from '../records';
import {
  type FitnessProfile,
  type RunResult,
  fitnessProfileSchema,
  injuryHistorySchema,
  runResultSchema,
} from './profile';

const ENVELOPE = {
  id: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
  schemaVersion: 1,
  createdAt: '2026-12-06T05:30:00.000Z',
  updatedAt: '2026-12-06T05:30:00.000Z',
  deletedAt: null,
} as const;

/** Appendix A demo numbers, synthetic (build plan Appendix A). */
const APPENDIX_A_PROFILE: FitnessProfile = {
  ...ENVELOPE,
  results: [{ distance_m: 21_097.5, time_s: 8542, date: '2026-08-23', allOut: true }],
  longestRecentRunKm: 12,
  avgWeeklyKm4w: 20,
  runsPerWeek: 2,
  runDays: ['sat', 'sun'],
  strengthDays: ['mon', 'wed', 'thu'],
  experienceMonths: 7,
  injuryHistory: 'none',
};

const VALID_RESULT: RunResult = {
  distance_m: 5000,
  time_s: 1800,
  date: '2026-11-01',
  allOut: true,
};

type ResultParse = ReturnType<typeof runResultSchema.safeParse>;
type ProfileParse = ReturnType<typeof fitnessProfileSchema.safeParse>;

/** One failing issue, flattened for assertions: path segments, message, unrecognized keys. */
interface Failure {
  readonly path: string[];
  readonly message: string;
  readonly keys: string[];
}

function collect(result: ResultParse | ProfileParse): Failure[] {
  expect(result.success).toBe(false);
  if (result.success) {
    return [];
  }
  for (const issue of result.error.issues) {
    expect(issue.message.length).toBeGreaterThan(0);
  }
  return result.error.issues.map((issue) => ({
    path: issue.path.map(String),
    message: issue.message,
    keys: issue.code === 'unrecognized_keys' ? [...issue.keys] : [],
  }));
}

function runResultFailures(data: unknown): Failure[] {
  return collect(runResultSchema.safeParse(data));
}

function profileFailures(data: unknown): Failure[] {
  return collect(fitnessProfileSchema.safeParse(data));
}

function expectRunResultIssue(data: unknown, path: string[]): void {
  expect(runResultFailures(data).map((failure) => failure.path)).toContainEqual(path);
}

function expectProfileIssue(data: unknown, path: string[]): void {
  expect(profileFailures(data).map((failure) => failure.path)).toContainEqual(path);
}

/** An unknown key is reported on the object that carries it, naming the key in the message. */
function expectUnknownKey(failures: Failure[], parentPath: string[], key: string): void {
  const matches = failures.filter(
    (failure) => JSON.stringify(failure.path) === JSON.stringify(parentPath),
  );
  expect(
    matches.some((failure) => failure.keys.includes(key) && failure.message.includes(key)),
    `expected an unrecognized-key failure for ${key} at ${parentPath.join('.') || '<root>'}`,
  ).toBe(true);
}

function results(count: number): RunResult[] {
  return Array.from({ length: count }, (_unused, index) => ({
    distance_m: 5000,
    time_s: 1800,
    date: '2026-11-01',
    allOut: index % 2 === 0,
  }));
}

describe('runResultSchema (AC-F03-5)', () => {
  it('exposes exactly the four result fields', () => {
    expect(Object.keys(runResultSchema.shape).sort()).toEqual([
      'allOut',
      'date',
      'distance_m',
      'time_s',
    ]);
  });

  it('parses a valid result and accepts allOut: false', () => {
    expect(runResultSchema.safeParse(VALID_RESULT).success).toBe(true);
    expect(runResultSchema.parse({ ...VALID_RESULT, allOut: false })).toEqual({
      ...VALID_RESULT,
      allOut: false,
    });
  });

  it('has no record envelope', () => {
    const result = runResultSchema.safeParse({ ...VALID_RESULT, ...ENVELOPE });
    expect(result.success).toBe(false);
  });

  it('rejects a non-positive distance and a non-positive or fractional time', () => {
    for (const distance of [0, -1, Number.NaN, 200_000.01]) {
      expectRunResultIssue({ ...VALID_RESULT, distance_m: distance }, ['distance_m']);
    }
    for (const time of [0, -1, 1.5, 604_801]) {
      expectRunResultIssue({ ...VALID_RESULT, time_s: time }, ['time_s']);
    }
  });

  it('rejects a missing allOut or a non-boolean allOut', () => {
    const { allOut, ...withoutAllOut } = VALID_RESULT;
    expect(allOut).toBe(true);
    expectRunResultIssue(withoutAllOut, ['allOut']);
    expectRunResultIssue({ ...VALID_RESULT, allOut: 'yes' }, ['allOut']);
    expectRunResultIssue({ ...VALID_RESULT, allOut: 1 }, ['allOut']);
  });

  it('rejects a local-offset, impossible or missing date', () => {
    for (const date of [
      '2026-11-01T00:00:00Z',
      '2026-11-01T00:00:00+07:00',
      '2026-02-30',
      '2026-11-1',
      '',
      20261101,
    ]) {
      expectRunResultIssue({ ...VALID_RESULT, date }, ['date']);
    }
    const { date, ...withoutDate } = VALID_RESULT;
    expect(date).toBe('2026-11-01');
    expectRunResultIssue(withoutDate, ['date']);
  });

  it('rejects unknown keys and non-object input', () => {
    expectUnknownKey(runResultFailures({ ...VALID_RESULT, note: 'felt good' }), [], 'note');
    expectUnknownKey(runResultFailures({ ...VALID_RESULT, id: ENVELOPE.id }), [], 'id');
    for (const value of [null, undefined, 42, 'result', [], true]) {
      expect(runResultSchema.safeParse(value).success).toBe(false);
    }
  });
});

describe('injuryHistorySchema (REQ-F03-3)', () => {
  it('accepts exactly the three spec values', () => {
    for (const value of ['none', 'minor', 'recurring']) {
      expect(injuryHistorySchema.safeParse(value).success).toBe(true);
    }
    expect(injuryHistorySchema.options).toEqual(['none', 'minor', 'recurring']);
  });

  it('rejects anything else', () => {
    for (const value of ['NONE', 'None', 'major', '', 'none ', 'recurring ', null, 0, true]) {
      expect(injuryHistorySchema.safeParse(value).success).toBe(false);
    }
  });
});

describe('fitnessProfileSchema — shape and happy path (AC-F03-3)', () => {
  it('exposes exactly the envelope plus the profile fields', () => {
    expect(Object.keys(fitnessProfileSchema.shape).sort()).toEqual([
      'age',
      'avgWeeklyKm4w',
      'createdAt',
      'deletedAt',
      'experienceMonths',
      'id',
      'injuryHistory',
      'longestRecentRunKm',
      'maxHr',
      'restingHr',
      'results',
      'runDays',
      'runsPerWeek',
      'schemaVersion',
      'strengthDays',
      'updatedAt',
    ]);
  });

  it('embeds the record envelope schemas unchanged', () => {
    expect(fitnessProfileSchema.shape.id).toBe(recordBaseShape.id);
    expect(fitnessProfileSchema.shape.schemaVersion).toBe(recordBaseShape.schemaVersion);
    expect(fitnessProfileSchema.shape.createdAt).toBe(recordBaseShape.createdAt);
    expect(fitnessProfileSchema.shape.updatedAt).toBe(recordBaseShape.updatedAt);
    expect(fitnessProfileSchema.shape.deletedAt).toBe(recordBaseShape.deletedAt);
  });

  it('parses the Appendix A profile and returns it unchanged', () => {
    expect(fitnessProfileSchema.safeParse(APPENDIX_A_PROFILE).success).toBe(true);
    expect(fitnessProfileSchema.parse(APPENDIX_A_PROFILE)).toEqual(APPENDIX_A_PROFILE);
  });

  it('reuses injuryHistorySchema for the profile injury field', () => {
    expect(fitnessProfileSchema.shape.injuryHistory).toBe(injuryHistorySchema);
  });

  it('accepts an empty results list and every injury history value', () => {
    for (const injuryHistory of ['none', 'minor', 'recurring'] as const) {
      expect(
        fitnessProfileSchema.safeParse({ ...APPENDIX_A_PROFILE, results: [], injuryHistory })
          .success,
      ).toBe(true);
    }
  });

  it('accepts optional heart rate and age values at their bounds', () => {
    expect(
      fitnessProfileSchema.safeParse({ ...APPENDIX_A_PROFILE, restingHr: 25, maxHr: 60, age: 5 })
        .success,
    ).toBe(true);
    expect(
      fitnessProfileSchema.safeParse({
        ...APPENDIX_A_PROFILE,
        restingHr: 120,
        maxHr: 250,
        age: 120,
      }).success,
    ).toBe(true);
    const parsed = fitnessProfileSchema.parse(APPENDIX_A_PROFILE);
    expect(parsed.restingHr).toBeUndefined();
    expect(parsed.maxHr).toBeUndefined();
    expect(parsed.age).toBeUndefined();
  });

  it('accepts the numeric bounds and empty weekday lists', () => {
    expect(
      fitnessProfileSchema.safeParse({
        ...APPENDIX_A_PROFILE,
        longestRecentRunKm: 0,
        avgWeeklyKm4w: 0,
        runsPerWeek: 0,
        runDays: [],
        strengthDays: [],
        experienceMonths: 0,
      }).success,
    ).toBe(true);
    expect(
      fitnessProfileSchema.safeParse({
        ...APPENDIX_A_PROFILE,
        longestRecentRunKm: 200,
        avgWeeklyKm4w: 500,
        runsPerWeek: 7,
        runDays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
        strengthDays: ['sun', 'sat', 'fri', 'thu', 'wed', 'tue', 'mon'],
        experienceMonths: 1200,
      }).success,
    ).toBe(true);
  });

  it('accepts 0 and 50 results and rejects 51', () => {
    const empty = fitnessProfileSchema.safeParse({ ...APPENDIX_A_PROFILE, results: [] });
    expect(empty.success).toBe(true);
    if (empty.success) {
      expect(empty.data.results).toEqual([]);
    }

    const fifty = fitnessProfileSchema.safeParse({ ...APPENDIX_A_PROFILE, results: results(50) });
    expect(fifty.success).toBe(true);
    if (fifty.success) {
      expect(fifty.data.results).toHaveLength(50);
    }

    expectProfileIssue({ ...APPENDIX_A_PROFILE, results: results(51) }, ['results']);
  });
});

describe('fitnessProfileSchema — invalid input (AC-F03-4)', () => {
  it('rejects duplicate weekdays in runDays and strengthDays', () => {
    expectProfileIssue({ ...APPENDIX_A_PROFILE, runDays: ['sat', 'sat'] }, ['runDays']);
    expectProfileIssue({ ...APPENDIX_A_PROFILE, runDays: ['sat', 'sun', 'sat'] }, ['runDays']);
    expectProfileIssue({ ...APPENDIX_A_PROFILE, strengthDays: ['mon', 'mon'] }, ['strengthDays']);
    expectProfileIssue({ ...APPENDIX_A_PROFILE, strengthDays: ['mon', 'wed', 'thu', 'mon'] }, [
      'strengthDays',
    ]);
  });

  it('rejects a weekday list longer than seven entries', () => {
    const eight = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun', 'mon'];
    expectProfileIssue({ ...APPENDIX_A_PROFILE, runDays: eight }, ['runDays']);
    expectProfileIssue({ ...APPENDIX_A_PROFILE, strengthDays: eight }, ['strengthDays']);
  });

  it('rejects a non-weekday entry and a non-array weekday field', () => {
    expectProfileIssue({ ...APPENDIX_A_PROFILE, runDays: ['monday'] }, ['runDays', '0']);
    expectProfileIssue({ ...APPENDIX_A_PROFILE, runDays: ['MON'] }, ['runDays', '0']);
    expectProfileIssue({ ...APPENDIX_A_PROFILE, runDays: [1] }, ['runDays', '0']);
    expectProfileIssue({ ...APPENDIX_A_PROFILE, strengthDays: 'mon' }, ['strengthDays']);
    expectProfileIssue({ ...APPENDIX_A_PROFILE, strengthDays: null }, ['strengthDays']);
  });

  it('rejects an unknown injury history value', () => {
    for (const injuryHistory of ['NONE', 'major', '', null, 0]) {
      expectProfileIssue({ ...APPENDIX_A_PROFILE, injuryHistory }, ['injuryHistory']);
    }
    const { injuryHistory, ...withoutInjuryHistory } = APPENDIX_A_PROFILE;
    expect(injuryHistory).toBe('none');
    expectProfileIssue(withoutInjuryHistory, ['injuryHistory']);
  });

  it('rejects out-of-range runs per week', () => {
    for (const runsPerWeek of [8, -1, 2.5, Number.NaN, '2']) {
      expectProfileIssue({ ...APPENDIX_A_PROFILE, runsPerWeek }, ['runsPerWeek']);
    }
  });

  it('rejects out-of-range volume and experience values', () => {
    for (const avgWeeklyKm4w of [-1, 500.1, Number.NaN]) {
      expectProfileIssue({ ...APPENDIX_A_PROFILE, avgWeeklyKm4w }, ['avgWeeklyKm4w']);
    }
    for (const longestRecentRunKm of [-0.1, 200.1, Number.NaN]) {
      expectProfileIssue({ ...APPENDIX_A_PROFILE, longestRecentRunKm }, ['longestRecentRunKm']);
    }
    for (const experienceMonths of [-1, 1200.1, Number.NaN]) {
      expectProfileIssue({ ...APPENDIX_A_PROFILE, experienceMonths }, ['experienceMonths']);
    }
  });

  it('rejects out-of-range or fractional heart rate and age values', () => {
    for (const restingHr of [24, 121, 60.5, Number.NaN, '60']) {
      expectProfileIssue({ ...APPENDIX_A_PROFILE, restingHr }, ['restingHr']);
    }
    for (const maxHr of [59, 251, 180.5, Number.NaN, '180']) {
      expectProfileIssue({ ...APPENDIX_A_PROFILE, maxHr }, ['maxHr']);
    }
    for (const age of [4, 121, 30.5, Number.NaN, '30']) {
      expectProfileIssue({ ...APPENDIX_A_PROFILE, age }, ['age']);
    }
  });

  it('rejects an extra key on the profile or on a result', () => {
    expectUnknownKey(profileFailures({ ...APPENDIX_A_PROFILE, vdot: 29.7 }), [], 'vdot');
    expectUnknownKey(
      profileFailures({
        ...APPENDIX_A_PROFILE,
        results: [{ ...VALID_RESULT, raceName: 'Half' }],
      }),
      ['results', '0'],
      'raceName',
    );
  });

  it('names the failing result field in the issue path', () => {
    expectProfileIssue({ ...APPENDIX_A_PROFILE, results: [{ ...VALID_RESULT, distance_m: 0 }] }, [
      'results',
      '0',
      'distance_m',
    ]);
    expectProfileIssue(
      {
        ...APPENDIX_A_PROFILE,
        results: [VALID_RESULT, { ...VALID_RESULT, date: '2026-02-30' }],
      },
      ['results', '1', 'date'],
    );
  });

  it('rejects a missing or broken envelope', () => {
    expectProfileIssue({ ...APPENDIX_A_PROFILE, id: 'nope' }, ['id']);
    expectProfileIssue({ ...APPENDIX_A_PROFILE, schemaVersion: 2 }, ['schemaVersion']);
    expectProfileIssue({ ...APPENDIX_A_PROFILE, updatedAt: '2026-12-06T05:30:00+07:00' }, [
      'updatedAt',
    ]);

    const { deletedAt, ...withoutDeletedAt } = APPENDIX_A_PROFILE;
    expect(deletedAt).toBeNull();
    expectProfileIssue(withoutDeletedAt, ['deletedAt']);
  });

  it('returns a failure instead of throwing for non-object input', () => {
    for (const value of [null, undefined, 42, 'profile', [], true]) {
      expect(fitnessProfileSchema.safeParse(value).success).toBe(false);
    }
    expect(() => fitnessProfileSchema.safeParse({})).not.toThrow();
  });
});

describe('@coach/shared barrel — F03 profile exports (REQ-F03-8)', () => {
  it('re-exports the profile schemas as the exact module bindings', () => {
    expect(barrel.runResultSchema).toBe(runResultSchema);
    expect(barrel.injuryHistorySchema).toBe(injuryHistorySchema);
    expect(barrel.fitnessProfileSchema).toBe(fitnessProfileSchema);
  });

  it('validates a profile through the barrel', () => {
    expect(barrel.fitnessProfileSchema.safeParse(APPENDIX_A_PROFILE).success).toBe(true);
    expect(
      barrel.fitnessProfileSchema.safeParse({ ...APPENDIX_A_PROFILE, runDays: ['sat', 'sat'] })
        .success,
    ).toBe(false);
  });
});
