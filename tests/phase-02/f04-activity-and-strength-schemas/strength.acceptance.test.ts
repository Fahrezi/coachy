/**
 * F04 — `StrengthTemplate` / `StrengthSkipReason` / `StrengthSet` /
 * `StrengthExercise` / `StrengthSession` acceptance tests
 * (REQ-F04-1..REQ-F04-4, REQ-F04-8; AC-F04-5..AC-F04-8, AC-F04-10).
 *
 * Written from the feature card before reading the implementation.
 * `COACH_APP_REVIEW_SPEC.md` §5 prints
 * `StrengthSet = { setNo: number; plannedReps: number|null; plannedWeightKg: number|null;
 * reps: number; weightKg: number; done: boolean }` — no integer annotation on
 * `weightKg` — and REQ-F04-2 states "`reps` integer 0-100, `weightKg` number
 * 0-500". Fractional kilograms (2.5 / 7.5 plates) are therefore accepted by
 * this suite; only `reps`/`plannedReps` are asserted integer-only, which is the
 * parenthesised example in AC-F04-7 (`reps: 8.5`). See the QA report note.
 */
import { describe, expect, it } from 'vitest';

import { recordBaseShape } from '../../../packages/shared/src/records';
import {
  strengthExerciseSchema,
  strengthSessionSchema,
  strengthSetSchema,
  strengthSkipReasonSchema,
  strengthTemplateSchema,
} from '../../../packages/shared/src/domain/strength';
import {
  ENVELOPE_KEYS,
  SKIP_REASONS,
  STRENGTH_EXERCISE_KEYS,
  STRENGTH_SESSION_KEYS,
  STRENGTH_SET_KEYS,
  TEMPLATES,
  VALID_ULID,
  assertReadableIssues,
  envelope,
  expectIssueAtPath,
  expectUnrecognizedKey,
  issuesOf,
  skippedExercise,
  validExercise,
  validSession,
  validSet,
} from './f04-fixtures';

/**
 * AC-F04-6: the cross-field violation is reported on the `skipReason` path
 * ("error path names `skipReason`"), at the exercise level and nested inside a
 * session (`exercises.<n>.skipReason`).
 */
function expectSkipReasonIssue(
  schema: { safeParse(value: unknown): { success: boolean } },
  value: unknown,
  expectedPath: string,
  label: string,
): void {
  const issues = issuesOf(schema, value, label);
  assertReadableIssues(issues, label);
  const match = issues.find((issue) => issue.path.join('.').endsWith(expectedPath));
  if (!match) {
    throw new Error(
      `expected ${label} to report an issue naming "${expectedPath}", got paths: ${JSON.stringify(
        issues.map((issue) => issue.path.join('.')),
      )}`,
    );
  }
}

describe('AC-F04-5 — strengthTemplateSchema accepts exactly A, B, C', () => {
  it('declares the three templates as its exact options', () => {
    expect([...strengthTemplateSchema.options].sort()).toEqual([...TEMPLATES].sort());
  });

  it.each(TEMPLATES)('accepts %s', (template) => {
    const result = strengthTemplateSchema.safeParse(template);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toBe(template);
    }
  });

  it.each([
    ['D', 'D'],
    ['a', 'a'],
    ['b', 'b'],
    ['c', 'c'],
    ['AB', 'AB'],
    ['empty string', ''],
    ['leading space', ' A'],
    ['trailing space', 'A '],
    ['digit 1', 1],
    ['null', null],
    ['undefined', undefined],
    ['object', {}],
    ['array', ['A']],
    ['boolean', true],
  ])('rejects %s', (_label, value) => {
    expect(strengthTemplateSchema.safeParse(value).success).toBe(false);
  });
});

describe('AC-F04-5 — strengthSkipReasonSchema accepts exactly the five reasons', () => {
  it('declares the five reasons as its exact options', () => {
    expect([...strengthSkipReasonSchema.options].sort()).toEqual([...SKIP_REASONS].sort());
  });

  it.each(SKIP_REASONS)('accepts %s', (reason) => {
    expect(strengthSkipReasonSchema.safeParse(reason).success).toBe(true);
  });

  it.each([
    ['PAIN', 'PAIN'],
    ['no equipment (spaced)', 'no equipment'],
    ['trailing space', 'pain '],
    ['illness (not contracted)', 'illness'],
    ['empty string', ''],
    ['number 0', 0],
    ['null', null],
    ['object', {}],
  ])('rejects %s', (_label, value) => {
    expect(strengthSkipReasonSchema.safeParse(value).success).toBe(false);
  });
});

describe('AC-F04-5 — strengthSessionSchema shape, envelope and rejections', () => {
  it('exposes exactly the contracted 10-key shape (envelope + 5 session fields)', () => {
    expect(Object.keys(strengthSessionSchema.shape).sort()).toEqual([...STRENGTH_SESSION_KEYS]);
  });

  it('embeds the F01 record envelope schema objects (REQ-F04-8, no re-declaration)', () => {
    const shape = strengthSessionSchema.shape as Record<string, unknown>;
    const base = recordBaseShape as Record<string, unknown>;
    for (const field of ENVELOPE_KEYS) {
      expect(shape[field], `strengthSessionSchema.shape.${field}`).toBe(base[field]);
    }
  });

  it('reuses the single strengthTemplateSchema object for its template field', () => {
    expect((strengthSessionSchema.shape as Record<string, unknown>).template).toBe(
      strengthTemplateSchema,
    );
  });

  it('parses a template A session with three exercises and one skipped exercise unchanged', () => {
    const input = validSession();
    const result = strengthSessionSchema.safeParse(input);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual(input);
    }
  });

  it.each(TEMPLATES)('accepts template %s', (template) => {
    expect(strengthSessionSchema.safeParse(validSession({ template })).success).toBe(true);
  });

  it('accepts a null plannedSessionId, a tombstoned session and an absent note', () => {
    const input = validSession({
      plannedSessionId: null,
      deletedAt: '2026-12-08T00:00:00.000Z',
    });
    const result = strengthSessionSchema.safeParse(input);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual(input);
      expect('note' in result.data).toBe(false);
    }
  });

  it('accepts an empty exercises array', () => {
    expect(strengthSessionSchema.safeParse(validSession({ exercises: [] })).success).toBe(true);
  });

  it('accepts 30 exercises and rejects 31 on path exercises', () => {
    const thirty = Array.from({ length: 30 }, (_value, index) =>
      validExercise({ exerciseId: `exercise-${index + 1}`, sets: [validSet()] }),
    );
    const ok = strengthSessionSchema.safeParse(validSession({ exercises: thirty }));
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.exercises.length).toBe(30);
    }

    const thirtyOne = [...thirty, validExercise({ exerciseId: 'exercise-31', sets: [validSet()] })];
    expectIssueAtPath(
      strengthSessionSchema,
      validSession({ exercises: thirtyOne }),
      'exercises',
      '31 exercises',
    );
  });

  const SESSION_REJECTIONS: Array<[string, Record<string, unknown>, string]> = [
    ["template 'D'", { template: 'D' }, 'template'],
    ["template 'a'", { template: 'a' }, 'template'],
    ["template ''", { template: '' }, 'template'],
    ['template null', { template: null }, 'template'],
    ['template number', { template: 1 }, 'template'],
    ['plannedSessionId not-a-ulid', { plannedSessionId: 'not-a-ulid' }, 'plannedSessionId'],
    [
      'plannedSessionId lowercase ULID',
      { plannedSessionId: VALID_ULID.toLowerCase() },
      'plannedSessionId',
    ],
    ['plannedSessionId number', { plannedSessionId: 42 }, 'plannedSessionId'],
    ['plannedSessionId undefined', { plannedSessionId: undefined }, 'plannedSessionId'],
    ['date timestamp', { date: '2026-12-07T00:00:00Z' }, 'date'],
    ['date 2026-02-30', { date: '2026-02-30' }, 'date'],
    ['date unpadded', { date: '2026-12-7' }, 'date'],
    ["date ''", { date: '' }, 'date'],
    ['date null', { date: null }, 'date'],
    ['exercises not an array', { exercises: 'none' }, 'exercises'],
    ['exercises with a non-object entry', { exercises: ['exercise'] }, 'exercises.0'],
    ['schemaVersion 2', { schemaVersion: 2 }, 'schemaVersion'],
    ['deletedAt undefined', { deletedAt: undefined }, 'deletedAt'],
    ["deletedAt 'yesterday'", { deletedAt: 'yesterday' }, 'deletedAt'],
  ];

  it.each(SESSION_REJECTIONS)(
    'rejects %s with a readable issue on its path',
    (label, override, path) => {
      expectIssueAtPath(strengthSessionSchema, validSession(override), path, label);
    },
  );

  it('rejects a session missing each envelope field', () => {
    for (const field of ENVELOPE_KEYS) {
      const input = validSession();
      delete input[field];
      expectIssueAtPath(strengthSessionSchema, input, field, `session missing ${field}`);
    }
  });

  it.each([
    ['rpe', 7],
    ['templateId', 'A'],
    ['extra', 'x'],
    ['planned_session_id', VALID_ULID],
  ])('rejects the unknown root key %s (strict object, DR-17)', (key, value) => {
    expectUnrecognizedKey(
      strengthSessionSchema,
      { ...validSession(), [key]: value },
      key,
      '',
      `session + ${key}`,
    );
  });

  it('rejects an unknown key inside an exercise on the parent exercise path', () => {
    expectUnrecognizedKey(
      strengthSessionSchema,
      validSession({ exercises: [{ ...validExercise(), form: 'clean' }] }),
      'form',
      'exercises.0',
      'session exercise + form',
    );
  });

  it('rejects an unknown key inside a set on the parent set path', () => {
    expectUnrecognizedKey(
      strengthSessionSchema,
      validSession({
        exercises: [{ ...validExercise(), sets: [{ ...validSet(), tempo: '3-1-1' }] }],
      }),
      'tempo',
      'exercises.0.sets.0',
      'session exercise set + tempo',
    );
  });

  it('reports a nested cross-field violation on exercises.0.skipReason', () => {
    expectSkipReasonIssue(
      strengthSessionSchema,
      validSession({ exercises: [skippedExercise({ skipReason: null })] }),
      'exercises.0.skipReason',
      'session skipped exercise without reason',
    );
  });

  it('rejects an own __proto__ key created by JSON.parse', () => {
    const payload = JSON.parse(
      '{"__proto__":{"polluted":true},"date":"2026-12-07","template":"A",' +
        `"plannedSessionId":null,"exercises":[],"id":"${VALID_ULID}","schemaVersion":1,` +
        '"createdAt":"2026-12-06T05:30:00.000Z","updatedAt":"2026-12-06T05:30:00.000Z",' +
        '"deletedAt":null}',
    ) as Record<string, unknown>;
    expect(Object.keys(payload)).toContain('__proto__');
    expect(strengthSessionSchema.safeParse(payload).success).toBe(false);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});

describe('AC-F04-6 — strengthExerciseSchema cross-field skip rule', () => {
  it('exposes exactly the contracted 5-key shape and no envelope', () => {
    expect(Object.keys(strengthExerciseSchema.shape).sort()).toEqual([...STRENGTH_EXERCISE_KEYS]);
    for (const field of ENVELOPE_KEYS) {
      expect(field in strengthExerciseSchema.shape, `exercise must not carry ${field}`).toBe(false);
    }
  });

  it('parses a completed exercise and a skipped exercise unchanged', () => {
    for (const input of [validExercise(), skippedExercise()]) {
      const result = strengthExerciseSchema.safeParse(input);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(input);
      }
    }
  });

  it.each(SKIP_REASONS)('accepts skipped: true with skipReason %s', (skipReason) => {
    expect(
      strengthExerciseSchema.safeParse(skippedExercise({ skipReason })).success,
      `skipped + ${skipReason}`,
    ).toBe(true);
  });

  it('accepts skipped: false with skipReason: null and with an empty sets array', () => {
    expect(
      strengthExerciseSchema.safeParse(validExercise({ skipped: false, skipReason: null })).success,
    ).toBe(true);
    expect(strengthExerciseSchema.safeParse(validExercise({ sets: [] })).success).toBe(true);
    expect(strengthExerciseSchema.safeParse(skippedExercise()).success).toBe(true);
  });

  it('rejects skipped: true with skipReason: null and names skipReason in the path', () => {
    expectSkipReasonIssue(
      strengthExerciseSchema,
      skippedExercise({ skipReason: null }),
      'skipReason',
      'skipped without reason',
    );
  });

  it('rejects skipped: true with skipReason: undefined and names skipReason', () => {
    expectSkipReasonIssue(
      strengthExerciseSchema,
      skippedExercise({ skipReason: undefined }),
      'skipReason',
      'skipped with undefined reason',
    );
  });

  it.each(SKIP_REASONS)(
    'rejects skipped: false with skipReason %s and names skipReason',
    (skipReason) => {
      expectSkipReasonIssue(
        strengthExerciseSchema,
        validExercise({ skipped: false, skipReason }),
        'skipReason',
        `completed with ${skipReason}`,
      );
    },
  );

  it('rejects an unknown skip reason on a skipped exercise', () => {
    const issues = issuesOf(
      strengthExerciseSchema,
      skippedExercise({ skipReason: 'illness' }),
      'unknown skip reason',
    );
    assertReadableIssues(issues, 'unknown skip reason');
    expect(issues.some((issue) => issue.path.join('.') === 'skipReason')).toBe(true);
  });

  it('rejects a missing skipped or skipReason key', () => {
    for (const field of ['skipped', 'skipReason'] as const) {
      const input = skippedExercise();
      delete input[field];
      expect(strengthExerciseSchema.safeParse(input).success, `missing ${field}`).toBe(false);
    }
  });

  it('accepts the exerciseId and name boundaries 1 and 100 / 1 and 200', () => {
    const accepted: Array<Record<string, unknown>> = [
      { exerciseId: 'a' },
      { exerciseId: 'x'.repeat(100) },
      { name: 'n' },
      { name: 'n'.repeat(200) },
    ];
    accepted.forEach((override, index) => {
      expect(
        strengthExerciseSchema.safeParse(validExercise(override)).success,
        `accepted exercise vector ${index}: ${JSON.stringify(override)}`,
      ).toBe(true);
    });
  });

  const EXERCISE_REJECTIONS: Array<[string, Record<string, unknown>, string]> = [
    ["exerciseId ''", { exerciseId: '' }, 'exerciseId'],
    ['exerciseId 101 chars', { exerciseId: 'x'.repeat(101) }, 'exerciseId'],
    ['exerciseId number', { exerciseId: 42 }, 'exerciseId'],
    ['exerciseId null', { exerciseId: null }, 'exerciseId'],
    ["name ''", { name: '' }, 'name'],
    ['name 201 chars', { name: 'n'.repeat(201) }, 'name'],
    ['name number', { name: 42 }, 'name'],
    ['name null', { name: null }, 'name'],
    ['skipped string', { skipped: 'false' }, 'skipped'],
    ['skipped number', { skipped: 0 }, 'skipped'],
    ['sets not an array', { sets: 'none' }, 'sets'],
    ['sets with a non-object entry', { sets: ['set'] }, 'sets.0'],
  ];

  it.each(EXERCISE_REJECTIONS)(
    'rejects exercise %s with a readable issue on its path',
    (label, override, path) => {
      if (label === 'skipped string' || label === 'skipped number') {
        expect(
          strengthExerciseSchema.safeParse(validExercise(override)).success,
          `exercise ${label}`,
        ).toBe(false);
        return;
      }
      expectIssueAtPath(strengthExerciseSchema, validExercise(override), path, `exercise ${label}`);
    },
  );

  it('accepts 20 sets and rejects 21 on path sets', () => {
    const twenty = Array.from({ length: 20 }, (_value, index) =>
      validSet({ setNo: index + 1, plannedReps: null, plannedWeightKg: null }),
    );
    const ok = strengthExerciseSchema.safeParse(validExercise({ sets: twenty }));
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.sets.length).toBe(20);
    }

    const twentyOne = [...twenty, validSet({ setNo: 20 })];
    expectIssueAtPath(
      strengthExerciseSchema,
      validExercise({ sets: twentyOne }),
      'sets',
      '21 sets',
    );
  });

  it('reports a nested set failure on sets.<n>.<field>', () => {
    const input = validExercise({ sets: [validSet(), validSet({ setNo: 2, reps: 8.5 })] });
    expectIssueAtPath(strengthExerciseSchema, input, 'sets.1.reps', 'nested set reps 8.5');
  });

  it('rejects an unknown key on the exercise root (strict object)', () => {
    expectUnrecognizedKey(
      strengthExerciseSchema,
      { ...validExercise(), note: 'text' },
      'note',
      '',
      'exercise + note',
    );
  });

  it('rejects an unknown key inside a set on the parent set path', () => {
    expectUnrecognizedKey(
      strengthExerciseSchema,
      validExercise({ sets: [{ ...validSet(), tempo: '3-1-1' }] }),
      'tempo',
      'sets.0',
      'exercise set + tempo',
    );
  });
});

describe('AC-F04-7 — strengthSetSchema matches the Review §5 StrengthSet shape', () => {
  it('exposes exactly the six contracted keys and no envelope', () => {
    expect(Object.keys(strengthSetSchema.shape).sort()).toEqual([...STRENGTH_SET_KEYS]);
    for (const field of ENVELOPE_KEYS) {
      expect(field in strengthSetSchema.shape, `set must not carry ${field}`).toBe(false);
    }
  });

  it('parses a completed set and a set with null planned values unchanged', () => {
    const inputs = [
      validSet(),
      validSet({ plannedReps: null, plannedWeightKg: null }),
      validSet({ done: false }),
    ];
    for (const input of inputs) {
      const result = strengthSetSchema.safeParse(input);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(input);
      }
    }
  });

  it('accepts the contracted boundaries', () => {
    const accepted: Array<Record<string, unknown>> = [
      { setNo: 1 },
      { setNo: 20 },
      { plannedReps: null },
      { plannedReps: 0 },
      { plannedReps: 100 },
      { plannedWeightKg: null },
      { plannedWeightKg: 0 },
      { plannedWeightKg: 500 },
      { reps: 0 },
      { reps: 100 },
      { weightKg: 0 },
      { weightKg: 500 },
      { done: false },
    ];
    accepted.forEach((override, index) => {
      expect(
        strengthSetSchema.safeParse(validSet(override)).success,
        `accepted set vector ${index}: ${JSON.stringify(override)}`,
      ).toBe(true);
    });
  });

  it('accepts fractional kilograms (REQ-F04-2 "number 0-500"; Review §5 prints weightKg: number)', () => {
    for (const kg of [2.5, 7.5, 42.5, 500]) {
      expect(
        strengthSetSchema.safeParse(validSet({ weightKg: kg })).success,
        `weightKg ${kg}`,
      ).toBe(true);
      expect(
        strengthSetSchema.safeParse(validSet({ plannedWeightKg: kg })).success,
        `plannedWeightKg ${kg}`,
      ).toBe(true);
    }
  });

  const SET_REJECTIONS: Array<[string, Record<string, unknown>, string]> = [
    ['setNo 0', { setNo: 0 }, 'setNo'],
    ['setNo 21', { setNo: 21 }, 'setNo'],
    ['setNo -1', { setNo: -1 }, 'setNo'],
    ['setNo 1.5', { setNo: 1.5 }, 'setNo'],
    ['setNo NaN', { setNo: Number.NaN }, 'setNo'],
    ["setNo '1'", { setNo: '1' }, 'setNo'],
    ['setNo null', { setNo: null }, 'setNo'],
    ['reps 8.5 (non-integer)', { reps: 8.5 }, 'reps'],
    ['reps -1', { reps: -1 }, 'reps'],
    ['reps 101', { reps: 101 }, 'reps'],
    ['reps NaN', { reps: Number.NaN }, 'reps'],
    ['reps Infinity', { reps: Number.POSITIVE_INFINITY }, 'reps'],
    ["reps '8'", { reps: '8' }, 'reps'],
    ['reps null', { reps: null }, 'reps'],
    ['reps undefined', { reps: undefined }, 'reps'],
    ['plannedReps -1', { plannedReps: -1 }, 'plannedReps'],
    ['plannedReps 8.5', { plannedReps: 8.5 }, 'plannedReps'],
    ['plannedReps 101', { plannedReps: 101 }, 'plannedReps'],
    ['weightKg -1', { weightKg: -1 }, 'weightKg'],
    ['weightKg -0.5', { weightKg: -0.5 }, 'weightKg'],
    ['weightKg 500.01', { weightKg: 500.01 }, 'weightKg'],
    ['weightKg NaN', { weightKg: Number.NaN }, 'weightKg'],
    ['weightKg Infinity', { weightKg: Number.POSITIVE_INFINITY }, 'weightKg'],
    ["weightKg '40'", { weightKg: '40' }, 'weightKg'],
    ['weightKg null', { weightKg: null }, 'weightKg'],
    ['plannedWeightKg -1', { plannedWeightKg: -1 }, 'plannedWeightKg'],
    ['plannedWeightKg 500.01', { plannedWeightKg: 500.01 }, 'plannedWeightKg'],
    ['plannedWeightKg NaN', { plannedWeightKg: Number.NaN }, 'plannedWeightKg'],
    ['plannedWeightKg undefined', { plannedWeightKg: undefined }, 'plannedWeightKg'],
    ["done 'true'", { done: 'true' }, 'done'],
    ['done number', { done: 1 }, 'done'],
    ['done undefined', { done: undefined }, 'done'],
  ];

  it.each(SET_REJECTIONS)(
    'rejects set %s with a readable issue on its path',
    (label, override, path) => {
      expectIssueAtPath(strengthSetSchema, validSet(override), path, `set ${label}`);
    },
  );

  it('rejects a set with a missing key', () => {
    for (const field of STRENGTH_SET_KEYS) {
      const input = validSet();
      delete input[field];
      expectIssueAtPath(strengthSetSchema, input, field, `set missing ${field}`);
    }
  });

  it.each([
    ['rpe', 7],
    ['tempo', '3-1-1'],
    ['extra', 1],
  ])('rejects the unknown key %s (strict object)', (key, value) => {
    expectUnrecognizedKey(
      strengthSetSchema,
      { ...validSet(), [key]: value },
      key,
      '',
      `set + ${key}`,
    );
  });
});

describe('AC-F04-8 — StrengthSession.note is optional untrusted free text', () => {
  it('accepts an absent note and keeps it absent after parsing', () => {
    const result = strengthSessionSchema.safeParse(validSession());
    expect(result.success).toBe(true);
    if (result.success) {
      expect('note' in result.data).toBe(false);
    }
  });

  it('rejects note: null (optional, not nullable per REQ-F04-4)', () => {
    expect(strengthSessionSchema.safeParse(validSession({ note: null })).success).toBe(false);
  });

  it('accepts an empty note and a 200-character note', () => {
    for (const note of ['', 'x'.repeat(200)]) {
      expect(
        strengthSessionSchema.safeParse(validSession({ note })).success,
        `note len ${note.length}`,
      ).toBe(true);
    }
  });

  it('rejects a 201-character note on path note', () => {
    expectIssueAtPath(
      strengthSessionSchema,
      validSession({ note: 'x'.repeat(201) }),
      'note',
      'session note 201 chars',
    );
  });

  it.each([
    ['number', 42],
    ['boolean', true],
    ['array', ['a']],
    ['object', { a: 1 }],
  ])('rejects a %s note', (_label, note) => {
    expect(strengthSessionSchema.safeParse(validSession({ note })).success).toBe(false);
  });

  it.each(['\u0000', '\u0007', '\u007f', '\u009b'])(
    'strips the control character %j from the session note',
    (char) => {
      const result = strengthSessionSchema.safeParse(validSession({ note: `a${char}b` }));
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.note).toBe('ab');
      }
    },
  );

  it('keeps newline and tab while stripping other control characters', () => {
    const result = strengthSessionSchema.safeParse(
      validSession({ note: 'set one\nset two\tok\u0000\u0007' }),
    );
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.note).toBe('set one\nset two\tok');
    }
  });

  it('stores HTML payloads verbatim as plain text', () => {
    const payloads = [
      '<script>alert(1)</script>',
      '<img src=x onerror=alert(1)>',
      '<b>bold</b> &amp; <i>italic</i>',
    ];
    for (const note of payloads) {
      const result = strengthSessionSchema.safeParse(validSession({ note }));
      expect(result.success, note).toBe(true);
      if (result.success) {
        expect(result.data.note, note).toBe(note);
      }
    }
  });

  it('rejects a 201-character note even when stripping would shrink it below 200', () => {
    const note = `${'y'.repeat(200)}\u0000`;
    expect(strengthSessionSchema.safeParse(validSession({ note })).success).toBe(false);
  });
});

describe('AC-F04-10 — strength parsing is total and failure never throws', () => {
  it.each([null, undefined, 42, 'text', true, [], [{}]])(
    'fails without throwing for %s input',
    (input) => {
      for (const schema of [
        strengthTemplateSchema,
        strengthSkipReasonSchema,
        strengthSetSchema,
        strengthExerciseSchema,
        strengthSessionSchema,
      ]) {
        expect(() => schema.safeParse(input)).not.toThrow();
        expect(schema.safeParse(input).success, String(input)).toBe(false);
      }
    },
  );

  it('reports every failing field path in one session parse (multi-field payload)', () => {
    const input = validSession({
      template: 'D',
      date: '2026-02-30',
      plannedSessionId: 'not-a-ulid',
      exercises: [skippedExercise({ skipReason: null })],
    });
    const paths = issuesOf(strengthSessionSchema, input, 'multi-field session').map((issue) =>
      issue.path.join('.'),
    );
    for (const expected of ['template', 'date', 'plannedSessionId']) {
      expect(paths, expected).toContain(expected);
    }
    expect(
      paths.some((path) => path.endsWith('skipReason')),
      'skipReason',
    ).toBe(true);
  });

  it('reports envelope-only payload as rejected without throwing', () => {
    const issues = issuesOf(strengthSessionSchema, envelope(), 'envelope only');
    assertReadableIssues(issues, 'envelope only');
    for (const field of ['date', 'template', 'plannedSessionId', 'exercises']) {
      expect(
        issues.some((issue) => issue.path.join('.') === field),
        field,
      ).toBe(true);
    }
  });
});
