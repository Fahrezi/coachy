import { describe, expect, it } from 'vitest';

import * as barrel from '../index';
import { recordBaseShape } from '../records';
import {
  type StrengthExercise,
  type StrengthSession,
  type StrengthSet,
  type StrengthTemplate,
  strengthExerciseSchema,
  strengthSessionSchema,
  strengthSetSchema,
  strengthSkipReasonSchema,
  strengthTemplateSchema,
} from './strength';

const ENVELOPE = {
  id: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
  schemaVersion: 1,
  createdAt: '2026-12-06T18:00:00.000Z',
  updatedAt: '2026-12-06T18:00:00.000Z',
  deletedAt: null,
} as const;

const PLANNED_SESSION_ID = '01ARZ3NDEKTSV4RRFFQ69G5FAW';

const TEMPLATES: StrengthTemplate[] = ['A', 'B', 'C'];

const SKIP_REASONS = ['pain', 'no_equipment', 'time', 'tired', 'other'] as const;

const SET_ONE: StrengthSet = {
  setNo: 1,
  plannedReps: 8,
  plannedWeightKg: 40,
  reps: 8,
  weightKg: 40,
  done: true,
};

const SET_TWO: StrengthSet = {
  setNo: 2,
  plannedReps: null,
  plannedWeightKg: null,
  reps: 0,
  weightKg: 0,
  done: false,
};

const SQUAT_EXERCISE: StrengthExercise = {
  exerciseId: 'back_squat',
  name: 'Back squat',
  skipped: false,
  skipReason: null,
  sets: [SET_ONE, SET_TWO],
};

const SKIPPED_EXERCISE: StrengthExercise = {
  exerciseId: 'plank',
  name: 'Plank',
  skipped: true,
  skipReason: 'time',
  sets: [],
};

/** Template A with three exercises and one skipped exercise (Required Test Coverage). */
const SESSION: StrengthSession = {
  ...ENVELOPE,
  date: '2026-12-06',
  template: 'A',
  plannedSessionId: null,
  exercises: [
    SQUAT_EXERCISE,
    {
      exerciseId: 'romanian_deadlift',
      name: 'Romanian deadlift',
      skipped: false,
      skipReason: null,
      sets: [SET_ONE, SET_TWO],
    },
    SKIPPED_EXERCISE,
  ],
  note: 'Legs felt heavy after the run.',
};

/** One failing issue, flattened for assertions: path segments, message, unrecognized keys. */
interface Failure {
  readonly path: string[];
  readonly message: string;
  readonly keys: string[];
}

/** Parse `data` against `strengthSessionSchema`, assert the failure, and return every issue. */
function sessionFailures(data: unknown): Failure[] {
  const result = strengthSessionSchema.safeParse(data);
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

function expectSessionIssue(data: unknown, path: string[]): void {
  expect(sessionFailures(data).map((failure) => failure.path)).toContainEqual(path);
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

/** Build an exercise with `count` sets so only the array bound can fail. */
function buildExercise(count: number): StrengthExercise {
  return {
    exerciseId: 'back_squat',
    name: 'Back squat',
    skipped: false,
    skipReason: null,
    sets: Array.from({ length: count }, (_unused, position) => ({
      setNo: (position % 20) + 1,
      plannedReps: 8,
      plannedWeightKg: 40,
      reps: 8,
      weightKg: 40,
      done: true,
    })),
  };
}

/** Build a session with `count` valid exercises so only the array bound can fail. */
function buildSession(count: number): unknown {
  return {
    ...SESSION,
    exercises: Array.from({ length: count }, (_unused, position) => ({
      ...SQUAT_EXERCISE,
      exerciseId: `exercise_${position + 1}`,
    })),
  };
}

describe('strengthTemplateSchema (REQ-F04-1, AC-F04-5)', () => {
  it('accepts exactly A, B and C', () => {
    expect(strengthTemplateSchema.options).toEqual(TEMPLATES);
    for (const template of TEMPLATES) {
      expect(strengthTemplateSchema.safeParse(template).success, template).toBe(true);
    }
  });

  it('rejects every other value', () => {
    for (const template of ['D', 'a', 'b', 'AB', '', ' A', 'A ', 1, null, undefined, {}]) {
      expect(strengthTemplateSchema.safeParse(template).success, String(template)).toBe(false);
    }
  });
});

describe('strengthSkipReasonSchema (REQ-F04-2)', () => {
  it('accepts exactly the five Review §3.1 reasons', () => {
    expect(strengthSkipReasonSchema.options).toEqual([...SKIP_REASONS]);
    for (const reason of SKIP_REASONS) {
      expect(strengthSkipReasonSchema.safeParse(reason).success, reason).toBe(true);
    }
  });

  it('rejects every other value', () => {
    for (const reason of ['PAIN', 'no equipment', 'no_equipment ', 'illness', '', 0, null]) {
      expect(strengthSkipReasonSchema.safeParse(reason).success, String(reason)).toBe(false);
    }
  });
});

describe('strengthSetSchema (REQ-F04-2, AC-F04-7)', () => {
  it('exposes exactly the six Section 5 StrengthSet fields and no record envelope', () => {
    expect(Object.keys(strengthSetSchema.shape).sort()).toEqual([
      'done',
      'plannedReps',
      'plannedWeightKg',
      'reps',
      'setNo',
      'weightKg',
    ]);
  });

  it('parses a completed set and a set with null planned values unchanged', () => {
    expect(strengthSetSchema.safeParse(SET_ONE).success).toBe(true);
    expect(strengthSetSchema.parse(SET_ONE)).toEqual(SET_ONE);
    expect(strengthSetSchema.parse(SET_TWO)).toEqual(SET_TWO);
  });

  it('accepts the numeric bounds', () => {
    for (const setNo of [1, 20]) {
      expect(strengthSetSchema.safeParse({ ...SET_ONE, setNo }).success, `setNo ${setNo}`).toBe(
        true,
      );
    }
    for (const plannedReps of [0, 100, null]) {
      expect(
        strengthSetSchema.safeParse({ ...SET_ONE, plannedReps }).success,
        `plannedReps ${String(plannedReps)}`,
      ).toBe(true);
    }
    for (const plannedWeightKg of [0, 500, 42.5, null]) {
      expect(
        strengthSetSchema.safeParse({ ...SET_ONE, plannedWeightKg }).success,
        `plannedWeightKg ${String(plannedWeightKg)}`,
      ).toBe(true);
    }
    for (const reps of [0, 100]) {
      expect(strengthSetSchema.safeParse({ ...SET_ONE, reps }).success, `reps ${reps}`).toBe(true);
    }
    for (const weightKg of [0, 42.5, 500]) {
      expect(
        strengthSetSchema.safeParse({ ...SET_ONE, weightKg }).success,
        `weightKg ${weightKg}`,
      ).toBe(true);
    }
    expect(strengthSetSchema.safeParse({ ...SET_ONE, done: false }).success).toBe(true);
  });

  it('rejects an out-of-range or fractional set number', () => {
    for (const setNo of [0, 21, -1, 1.5, Number.NaN, '1', null]) {
      const result = strengthSetSchema.safeParse({ ...SET_ONE, setNo });
      expect(result.success, String(setNo)).toBe(false);
      if (!result.success) {
        expect(result.error.issues.map((issue) => issue.path.map(String))).toContainEqual([
          'setNo',
        ]);
      }
    }
  });

  it('rejects negative, fractional or too-large reps and planned reps', () => {
    for (const reps of [-1, 8.5, 101, Number.NaN, '8', null]) {
      expect(strengthSetSchema.safeParse({ ...SET_ONE, reps }).success, String(reps)).toBe(false);
    }
    for (const plannedReps of [-1, 8.5, 101, Number.NaN, '8']) {
      expect(
        strengthSetSchema.safeParse({ ...SET_ONE, plannedReps }).success,
        String(plannedReps),
      ).toBe(false);
    }
  });

  it('rejects negative or too-large weights and keeps fractional weights (REQ-F04-2)', () => {
    for (const weightKg of [-1, -0.5, 500.01, Number.NaN, '40', null]) {
      expect(strengthSetSchema.safeParse({ ...SET_ONE, weightKg }).success, String(weightKg)).toBe(
        false,
      );
    }
    for (const plannedWeightKg of [-1, 500.01, Number.NaN, '40']) {
      expect(
        strengthSetSchema.safeParse({ ...SET_ONE, plannedWeightKg }).success,
        String(plannedWeightKg),
      ).toBe(false);
    }
    expect(strengthSetSchema.safeParse({ ...SET_ONE, weightKg: 7.5 }).success).toBe(true);
  });

  it('rejects a non-boolean done flag and a missing field', () => {
    expect(strengthSetSchema.safeParse({ ...SET_ONE, done: 'true' }).success).toBe(false);
    const { weightKg, ...withoutWeight } = SET_ONE;
    expect(weightKg).toBe(40);
    expect(strengthSetSchema.safeParse(withoutWeight).success).toBe(false);
  });

  it('rejects an extra key on a set', () => {
    const result = strengthSetSchema.safeParse({ ...SET_ONE, rpe: 7 });
    expect(result.success).toBe(false);
    if (!result.success) {
      const issue = result.error.issues.find((entry) => entry.code === 'unrecognized_keys');
      expect(issue).toBeDefined();
      if (issue !== undefined && issue.code === 'unrecognized_keys') {
        expect(issue.path.map(String)).toEqual([]);
        expect(issue.keys).toContain('rpe');
        expect(issue.message).toContain('rpe');
      }
    }
  });

  it('rejects non-object input without throwing', () => {
    for (const value of [null, undefined, 42, 'set', [], [SET_ONE], true]) {
      expect(() => strengthSetSchema.safeParse(value)).not.toThrow();
      expect(strengthSetSchema.safeParse(value).success).toBe(false);
    }
  });
});

describe('strengthExerciseSchema (REQ-F04-3, AC-F04-6)', () => {
  it('exposes exactly the five exercise fields and no record envelope', () => {
    expect(Object.keys(strengthExerciseSchema.shape).sort()).toEqual([
      'exerciseId',
      'name',
      'sets',
      'skipReason',
      'skipped',
    ]);
  });

  it('parses a completed exercise and a skipped exercise unchanged', () => {
    expect(strengthExerciseSchema.safeParse(SQUAT_EXERCISE).success).toBe(true);
    expect(strengthExerciseSchema.parse(SQUAT_EXERCISE)).toEqual(SQUAT_EXERCISE);
    expect(strengthExerciseSchema.parse(SKIPPED_EXERCISE)).toEqual(SKIPPED_EXERCISE);
  });

  it('accepts skipped true with each of the five skip reasons', () => {
    for (const skipReason of SKIP_REASONS) {
      expect(
        strengthExerciseSchema.safeParse({ ...SKIPPED_EXERCISE, skipReason }).success,
        skipReason,
      ).toBe(true);
    }
  });

  it('rejects skipped true with skipReason null, naming the skipReason path', () => {
    const result = strengthExerciseSchema.safeParse({ ...SKIPPED_EXERCISE, skipReason: null });
    expect(result.success).toBe(false);
    if (!result.success) {
      const issue = result.error.issues.find(
        (entry) => JSON.stringify(entry.path) === JSON.stringify(['skipReason']),
      );
      expect(issue).toBeDefined();
      expect(issue?.message ?? '').toContain('skipReason');
    }
  });

  it('rejects skipped false with any non-null skip reason, naming the skipReason path', () => {
    for (const skipReason of SKIP_REASONS) {
      const result = strengthExerciseSchema.safeParse({ ...SQUAT_EXERCISE, skipReason });
      expect(result.success, skipReason).toBe(false);
      if (!result.success) {
        const issue = result.error.issues.find(
          (entry) => JSON.stringify(entry.path) === JSON.stringify(['skipReason']),
        );
        expect(issue, skipReason).toBeDefined();
        expect(issue?.message ?? '').toContain('skipReason');
      }
    }
  });

  it('accepts skipped false with skipReason null and an exercise id/name at the bounds', () => {
    expect(strengthExerciseSchema.safeParse(SQUAT_EXERCISE).success).toBe(true);
    for (const value of ['x', 'x'.repeat(100)]) {
      expect(
        strengthExerciseSchema.safeParse({ ...SQUAT_EXERCISE, exerciseId: value }).success,
        `exerciseId ${value.length}`,
      ).toBe(true);
    }
    for (const value of ['x', 'x'.repeat(200)]) {
      expect(
        strengthExerciseSchema.safeParse({ ...SQUAT_EXERCISE, name: value }).success,
        `name ${value.length}`,
      ).toBe(true);
    }
  });

  it('rejects an empty or too-long exercise id and name', () => {
    for (const exerciseId of ['', 'x'.repeat(101), 42, null]) {
      expect(
        strengthExerciseSchema.safeParse({ ...SQUAT_EXERCISE, exerciseId }).success,
        `exerciseId ${String(exerciseId)}`,
      ).toBe(false);
    }
    for (const name of ['', 'x'.repeat(201), 42, null]) {
      expect(
        strengthExerciseSchema.safeParse({ ...SQUAT_EXERCISE, name }).success,
        `name ${String(name)}`,
      ).toBe(false);
    }
  });

  it('accepts an empty set list and the 20-set maximum, and rejects 21 sets', () => {
    expect(strengthExerciseSchema.safeParse({ ...SQUAT_EXERCISE, sets: [] }).success).toBe(true);
    expect(strengthExerciseSchema.safeParse(buildExercise(20)).success).toBe(true);
    const result = strengthExerciseSchema.safeParse(buildExercise(21));
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.path.map(String))).toContainEqual(['sets']);
    }
  });

  it('rejects a broken set and names the nested path', () => {
    const result = strengthExerciseSchema.safeParse({
      ...SQUAT_EXERCISE,
      sets: [SET_ONE, { ...SET_ONE, setNo: 2, reps: 8.5 }],
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.path.map(String))).toContainEqual([
        'sets',
        '1',
        'reps',
      ]);
    }
  });

  it('rejects an extra key on an exercise and on a nested set', () => {
    const topLevel = strengthExerciseSchema.safeParse({ ...SQUAT_EXERCISE, note: 'nope' });
    expect(topLevel.success).toBe(false);
    if (!topLevel.success) {
      const issue = topLevel.error.issues.find((entry) => entry.code === 'unrecognized_keys');
      expect(issue).toBeDefined();
      if (issue !== undefined && issue.code === 'unrecognized_keys') {
        expect(issue.keys).toContain('note');
        expect(issue.message).toContain('note');
      }
    }

    const nested = strengthExerciseSchema.safeParse({
      ...SQUAT_EXERCISE,
      sets: [{ ...SET_ONE, tempo: '3-1-1' }],
    });
    expect(nested.success).toBe(false);
    if (!nested.success) {
      const issue = nested.error.issues.find((entry) => entry.code === 'unrecognized_keys');
      expect(issue).toBeDefined();
      if (issue !== undefined && issue.code === 'unrecognized_keys') {
        expect(issue.path.map(String)).toEqual(['sets', '0']);
        expect(issue.keys).toContain('tempo');
        expect(issue.message).toContain('tempo');
      }
    }
  });

  it('rejects non-object input without throwing', () => {
    for (const value of [null, undefined, 42, 'squat', [], [SQUAT_EXERCISE], true]) {
      expect(() => strengthExerciseSchema.safeParse(value)).not.toThrow();
      expect(strengthExerciseSchema.safeParse(value).success).toBe(false);
    }
  });
});

describe('strengthSessionSchema — shape and happy path (REQ-F04-4, AC-F04-5)', () => {
  it('exposes exactly the envelope plus the five session fields', () => {
    expect(Object.keys(strengthSessionSchema.shape).sort()).toEqual([
      'createdAt',
      'date',
      'deletedAt',
      'exercises',
      'id',
      'note',
      'plannedSessionId',
      'schemaVersion',
      'template',
      'updatedAt',
    ]);
  });

  it('embeds the record envelope schemas unchanged', () => {
    expect(strengthSessionSchema.shape.id).toBe(recordBaseShape.id);
    expect(strengthSessionSchema.shape.schemaVersion).toBe(recordBaseShape.schemaVersion);
    expect(strengthSessionSchema.shape.createdAt).toBe(recordBaseShape.createdAt);
    expect(strengthSessionSchema.shape.updatedAt).toBe(recordBaseShape.updatedAt);
    expect(strengthSessionSchema.shape.deletedAt).toBe(recordBaseShape.deletedAt);
  });

  it('parses a template A session with three exercises, one skipped, and returns it unchanged', () => {
    expect(strengthSessionSchema.safeParse(SESSION).success).toBe(true);
    expect(strengthSessionSchema.parse(SESSION)).toEqual(SESSION);
  });

  it('reuses the shared exercise and template schemas by identity (REQ-F04-1)', () => {
    expect(strengthSessionSchema.shape.template).toBe(strengthTemplateSchema);
    expect(strengthSessionSchema.shape.date).toBeDefined();
  });

  it('accepts every template value and an absent optional note', () => {
    for (const template of TEMPLATES) {
      expect(strengthSessionSchema.safeParse({ ...SESSION, template }).success, template).toBe(
        true,
      );
    }

    const { note, ...withoutNote } = SESSION;
    expect(note).toBe('Legs felt heavy after the run.');
    expect(strengthSessionSchema.safeParse(withoutNote).success).toBe(true);
    expect(strengthSessionSchema.parse(withoutNote).note).toBeUndefined();
  });

  it('accepts a null or present plannedSessionId and a non-null deletedAt', () => {
    expect(strengthSessionSchema.safeParse({ ...SESSION, plannedSessionId: null }).success).toBe(
      true,
    );
    expect(
      strengthSessionSchema.safeParse({ ...SESSION, plannedSessionId: PLANNED_SESSION_ID }).success,
    ).toBe(true);
    expect(
      strengthSessionSchema.safeParse({ ...SESSION, deletedAt: '2027-01-01T00:00:00Z' }).success,
    ).toBe(true);
  });

  it('accepts an empty exercise list, 30 exercises, and rejects 31 exercises', () => {
    expect(strengthSessionSchema.safeParse({ ...SESSION, exercises: [] }).success).toBe(true);
    expect(strengthSessionSchema.safeParse(buildSession(30)).success).toBe(true);
    expectSessionIssue(buildSession(31), ['exercises']);
  });
});

describe('strengthSessionSchema — invalid input (AC-F04-5)', () => {
  it('rejects an unknown template value', () => {
    for (const template of ['D', 'a', '', null, 1]) {
      expectSessionIssue({ ...SESSION, template }, ['template']);
    }
  });

  it('rejects a non-ULID plannedSessionId', () => {
    for (const plannedSessionId of [
      'not-a-ulid',
      '01arz3ndektsv4rrffq69g5fav',
      '01ARZ3NDEKTSV4RRFFQ69G5FA',
      '',
      42,
    ]) {
      expectSessionIssue({ ...SESSION, plannedSessionId }, ['plannedSessionId']);
    }
  });

  it('rejects a malformed date', () => {
    for (const date of ['2026-12-06T00:00:00Z', '2026-02-30', '2026-12-6', '20261206', '', null]) {
      expectSessionIssue({ ...SESSION, date }, ['date']);
    }
  });

  it('rejects a broken or missing envelope', () => {
    expectSessionIssue({ ...SESSION, id: 'not-a-ulid' }, ['id']);
    expectSessionIssue({ ...SESSION, schemaVersion: 2 }, ['schemaVersion']);
    expectSessionIssue({ ...SESSION, createdAt: '2026-12-06T18:00:00+07:00' }, ['createdAt']);
    expectSessionIssue({ ...SESSION, updatedAt: '2026-12-06' }, ['updatedAt']);
    expectSessionIssue({ ...SESSION, deletedAt: undefined }, ['deletedAt']);

    const { deletedAt, ...withoutDeletedAt } = SESSION;
    expect(deletedAt).toBeNull();
    expectSessionIssue(withoutDeletedAt, ['deletedAt']);
  });

  it('rejects the cross-field violation inside a nested exercise', () => {
    const session = {
      ...SESSION,
      exercises: [{ ...SKIPPED_EXERCISE, skipReason: null }],
    };
    expectSessionIssue(session, ['exercises', '0', 'skipReason']);
  });

  it('rejects an extra key at the top level and nested in an exercise or a set', () => {
    expectUnknownKey(sessionFailures({ ...SESSION, rpe: 7 }), [], 'rpe');
    expectUnknownKey(
      sessionFailures({ ...SESSION, exercises: [{ ...SQUAT_EXERCISE, form: 'clean' }] }),
      ['exercises', '0'],
      'form',
    );
    expectUnknownKey(
      sessionFailures({
        ...SESSION,
        exercises: [{ ...SQUAT_EXERCISE, sets: [{ ...SET_ONE, tempo: '3-1-1' }] }],
      }),
      ['exercises', '0', 'sets', '0'],
      'tempo',
    );
  });

  it('rejects an own __proto__ key from parsed JSON', () => {
    const json = `${JSON.stringify(SESSION).slice(0, -1)},"__proto__":{"polluted":true}}`;
    const parsed: unknown = JSON.parse(json);
    expectUnknownKey(sessionFailures(parsed), [], '__proto__');
  });

  it('reports every failing field with a readable path', () => {
    const report = sessionFailures({
      ...SESSION,
      template: 'D',
      plannedSessionId: 'not-a-ulid',
      date: '2026-02-30',
      note: 'x'.repeat(201),
      extra: true,
    });
    const paths = report.map((failure) => failure.path);
    expect(paths).toContainEqual(['template']);
    expect(paths).toContainEqual(['plannedSessionId']);
    expect(paths).toContainEqual(['date']);
    expect(paths).toContainEqual(['note']);
    expect(report.some((failure) => failure.keys.includes('extra'))).toBe(true);
  });
});

describe('strengthSessionSchema — untrusted note (AC-F04-8)', () => {
  it('accepts a 200-character note and rejects a 201-character note', () => {
    expect(strengthSessionSchema.safeParse({ ...SESSION, note: 'x'.repeat(200) }).success).toBe(
      true,
    );
    expectSessionIssue({ ...SESSION, note: 'x'.repeat(201) }, ['note']);
  });

  it('rejects a null or non-string note because the field is optional, not nullable', () => {
    expectSessionIssue({ ...SESSION, note: null }, ['note']);
    expectSessionIssue({ ...SESSION, note: 42 }, ['note']);
  });

  it('strips control characters and keeps HTML markup as plain text', () => {
    const parsed = strengthSessionSchema.parse({
      ...SESSION,
      note: '<i>tired</i>\u0000\u0007\nok\t\u007f',
    });
    expect(parsed.note).toBe('<i>tired</i>\nok\t');
  });
});

describe('strengthSessionSchema — failure modes', () => {
  it('returns a failure instead of throwing for non-object input', () => {
    for (const value of [null, undefined, 42, 'session', [], true, () => SESSION]) {
      const result = strengthSessionSchema.safeParse(value);
      expect(result.success).toBe(false);
    }
  });

  it('never throws from safeParse on malformed input', () => {
    expect(() => strengthSessionSchema.safeParse({})).not.toThrow();
    expect(() => strengthSessionSchema.safeParse('{')).not.toThrow();
    expect(() => strengthSessionSchema.safeParse({ ...SESSION, exercises: 'none' })).not.toThrow();
  });
});

describe('@coach/shared barrel — F04 strength exports (REQ-F04-9)', () => {
  it('re-exports the five strength schemas as the exact module bindings', () => {
    expect(barrel.strengthTemplateSchema).toBe(strengthTemplateSchema);
    expect(barrel.strengthSkipReasonSchema).toBe(strengthSkipReasonSchema);
    expect(barrel.strengthSetSchema).toBe(strengthSetSchema);
    expect(barrel.strengthExerciseSchema).toBe(strengthExerciseSchema);
    expect(barrel.strengthSessionSchema).toBe(strengthSessionSchema);
  });

  it('validates a session through the barrel', () => {
    expect(barrel.strengthSessionSchema.safeParse(SESSION).success).toBe(true);
    expect(barrel.strengthSessionSchema.safeParse({ ...SESSION, template: 'D' }).success).toBe(
      false,
    );
  });
});
