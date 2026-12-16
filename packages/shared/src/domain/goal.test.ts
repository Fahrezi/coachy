import { describe, expect, it } from 'vitest';

import * as barrel from '../index';
import { recordBaseShape } from '../records';
import { type Goal, goalSchema } from './goal';

const ENVELOPE = {
  id: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
  schemaVersion: 1,
  createdAt: '2026-12-06T05:30:00.000Z',
  updatedAt: '2026-12-06T05:30:00.000Z',
  deletedAt: null,
} as const;

const VALID_GOAL: Goal = {
  ...ENVELOPE,
  distance_m: 42195,
  time_s: 14400,
  raceDate: '2027-06-20',
};

/** One failing issue, flattened for assertions: path segments, message, unrecognized keys. */
interface Failure {
  readonly path: string[];
  readonly message: string;
  readonly keys: string[];
}

/** Parse `data`, assert the failure, and return every issue of the failed parse. */
function failures(data: unknown): Failure[] {
  const result = goalSchema.safeParse(data);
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

function expectIssue(data: unknown, path: string[]): void {
  expect(failures(data).map((failure) => failure.path)).toContainEqual(path);
}

/** An unknown key is reported on the object that carries it, naming the key in the message. */
function expectUnknownKey(data: unknown, parentPath: string[], key: string): void {
  const matches = failures(data).filter(
    (failure) => JSON.stringify(failure.path) === JSON.stringify(parentPath),
  );
  expect(
    matches.some((failure) => failure.keys.includes(key) && failure.message.includes(key)),
    `expected an unrecognized-key failure for ${key} at ${parentPath.join('.') || '<root>'}`,
  ).toBe(true);
}

describe('goalSchema — shape and happy path (AC-F03-1)', () => {
  it('exposes exactly the envelope plus the four goal fields', () => {
    expect(Object.keys(goalSchema.shape).sort()).toEqual([
      'bGoalTimeS',
      'createdAt',
      'deletedAt',
      'distance_m',
      'id',
      'raceDate',
      'schemaVersion',
      'time_s',
      'updatedAt',
    ]);
  });

  it('embeds the record envelope schemas unchanged', () => {
    expect(goalSchema.shape.id).toBe(recordBaseShape.id);
    expect(goalSchema.shape.schemaVersion).toBe(recordBaseShape.schemaVersion);
    expect(goalSchema.shape.createdAt).toBe(recordBaseShape.createdAt);
    expect(goalSchema.shape.updatedAt).toBe(recordBaseShape.updatedAt);
    expect(goalSchema.shape.deletedAt).toBe(recordBaseShape.deletedAt);
  });

  it('parses the minimal goal from the card and returns it unchanged', () => {
    expect(goalSchema.safeParse(VALID_GOAL).success).toBe(true);
    expect(goalSchema.parse(VALID_GOAL)).toEqual(VALID_GOAL);
  });

  it('accepts an optional B goal time as a positive integer', () => {
    const goal = { ...VALID_GOAL, bGoalTimeS: 16200 };
    expect(goalSchema.safeParse(goal).success).toBe(true);
    expect(goalSchema.parse(goal).bGoalTimeS).toBe(16200);
    expect(goalSchema.parse(VALID_GOAL).bGoalTimeS).toBeUndefined();
  });

  it('accepts a non-null deletedAt instant and a fractional race distance', () => {
    expect(
      goalSchema.safeParse({
        ...VALID_GOAL,
        distance_m: 21_097.5,
        deletedAt: '2027-01-01T00:00:00Z',
      }).success,
    ).toBe(true);
  });

  it('accepts the numeric bounds plus a leap-day race date', () => {
    for (const distance of [1, 5000, 21_097.5, 42_195, 200_000]) {
      for (const time of [1, 3600, 14_400, 604_800]) {
        expect(
          goalSchema.safeParse({ ...VALID_GOAL, distance_m: distance, time_s: time }).success,
          `${distance} m / ${time} s`,
        ).toBe(true);
      }
    }
    expect(goalSchema.safeParse({ ...VALID_GOAL, raceDate: '2028-02-29' }).success).toBe(true);
  });
});

describe('goalSchema — invalid input (AC-F03-2)', () => {
  it('rejects a non-positive or non-finite distance', () => {
    for (const distance of [0, -1, -0.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expectIssue({ ...VALID_GOAL, distance_m: distance }, ['distance_m']);
    }
  });

  it('rejects a distance above 200 km', () => {
    expectIssue({ ...VALID_GOAL, distance_m: 200_000.01 }, ['distance_m']);
    expectIssue({ ...VALID_GOAL, distance_m: 200_001 }, ['distance_m']);
  });

  it('rejects a missing or wrongly typed distance', () => {
    const { distance_m, ...withoutDistance } = VALID_GOAL;
    expect(distance_m).toBe(42195);
    expectIssue(withoutDistance, ['distance_m']);
    expectIssue({ ...VALID_GOAL, distance_m: '42195' }, ['distance_m']);
    expectIssue({ ...VALID_GOAL, distance_m: null }, ['distance_m']);
  });

  it('rejects a non-positive, non-integer, too-large or wrongly typed time', () => {
    for (const time of [0, -1, 1.5, 14_400.25, Number.NaN, 604_801]) {
      expectIssue({ ...VALID_GOAL, time_s: time }, ['time_s']);
    }
    expectIssue({ ...VALID_GOAL, time_s: '14400' }, ['time_s']);
    expectIssue({ ...VALID_GOAL, time_s: null }, ['time_s']);
    const { time_s, ...withoutTime } = VALID_GOAL;
    expect(time_s).toBe(14400);
    expectIssue(withoutTime, ['time_s']);
  });

  it('rejects an impossible, offset or malformed race date', () => {
    for (const raceDate of [
      '2027-06-31',
      '2027-02-30',
      '2027-02-29',
      '2027-13-20',
      '2027-6-20',
      '2027-06-20T00:00:00Z',
      '2027-06-20T00:00:00+07:00',
      '2027-06-20 ',
      '',
      20270620,
    ]) {
      expectIssue({ ...VALID_GOAL, raceDate }, ['raceDate']);
    }
    const { raceDate, ...withoutRaceDate } = VALID_GOAL;
    expect(raceDate).toBe('2027-06-20');
    expectIssue(withoutRaceDate, ['raceDate']);
  });

  it('rejects an invalid B goal time', () => {
    for (const bGoalTimeS of [0, -1, 1.5, 604_801, Number.NaN, '16200', null, true]) {
      expectIssue({ ...VALID_GOAL, bGoalTimeS }, ['bGoalTimeS']);
    }
  });

  it('rejects a broken or missing envelope', () => {
    expectIssue({ ...VALID_GOAL, id: 'not-a-ulid' }, ['id']);
    expectIssue({ ...VALID_GOAL, id: '01arz3ndektsv4rrffq69g5fav' }, ['id']);
    expectIssue({ ...VALID_GOAL, id: 42 }, ['id']);
    expectIssue({ ...VALID_GOAL, schemaVersion: 2 }, ['schemaVersion']);
    expectIssue({ ...VALID_GOAL, schemaVersion: '1' }, ['schemaVersion']);
    expectIssue({ ...VALID_GOAL, createdAt: '2026-12-06T05:30:00+07:00' }, ['createdAt']);
    expectIssue({ ...VALID_GOAL, updatedAt: '2026-12-06' }, ['updatedAt']);
    expectIssue({ ...VALID_GOAL, deletedAt: undefined }, ['deletedAt']);
    expectIssue({ ...VALID_GOAL, deletedAt: 'yesterday' }, ['deletedAt']);

    const { deletedAt, ...withoutDeletedAt } = VALID_GOAL;
    expect(deletedAt).toBeNull();
    expectIssue(withoutDeletedAt, ['deletedAt']);

    const { id, ...withoutId } = VALID_GOAL;
    expect(id).toBe('01ARZ3NDEKTSV4RRFFQ69G5FAV');
    expectIssue(withoutId, ['id']);
  });

  it('rejects an extra key because every level is strict', () => {
    expectUnknownKey({ ...VALID_GOAL, vdot: 29.7 }, [], 'vdot');
    expectUnknownKey({ ...VALID_GOAL, extra: 'nope' }, [], 'extra');
    expectUnknownKey({ ...VALID_GOAL, b_goal_time_s: 16200 }, [], 'b_goal_time_s');
  });

  it('rejects an own __proto__ key from parsed JSON', () => {
    const json = `${JSON.stringify(VALID_GOAL).slice(0, -1)},"__proto__":{"polluted":true}}`;
    const parsed: unknown = JSON.parse(json);
    expectUnknownKey(parsed, [], '__proto__');
  });

  it('reports every failing field with a readable path', () => {
    const report = failures({
      ...VALID_GOAL,
      distance_m: 0,
      time_s: -1,
      raceDate: '2027-06-31',
      extra: true,
    });
    const paths = report.map((failure) => failure.path);
    expect(paths).toContainEqual(['distance_m']);
    expect(paths).toContainEqual(['time_s']);
    expect(paths).toContainEqual(['raceDate']);
    expect(report.some((failure) => failure.keys.includes('extra'))).toBe(true);
  });
});

describe('goalSchema — failure modes', () => {
  it('returns a failure instead of throwing for non-object input', () => {
    for (const value of [null, undefined, 42, 'goal', [], true, () => VALID_GOAL]) {
      const result = goalSchema.safeParse(value);
      expect(result.success).toBe(false);
    }
  });

  it('never throws from parse on malformed input', () => {
    expect(() => goalSchema.safeParse({})).not.toThrow();
    expect(() => goalSchema.safeParse('{')).not.toThrow();
  });
});

describe('@coach/shared barrel — F03 goal exports (REQ-F03-8)', () => {
  it('re-exports goalSchema as the exact module binding', () => {
    expect(barrel.goalSchema).toBe(goalSchema);
  });

  it('validates a goal through the barrel', () => {
    expect(barrel.goalSchema.safeParse(VALID_GOAL).success).toBe(true);
    expect(barrel.goalSchema.safeParse({ ...VALID_GOAL, distance_m: 0 }).success).toBe(false);
  });
});
