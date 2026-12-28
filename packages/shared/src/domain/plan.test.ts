import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import * as barrel from '../index';
import { recordBaseShape } from '../records';
import { isUlid } from '../ulid';
import {
  type Plan,
  type PlannedSession,
  type PlannedTarget,
  type PlanWeek,
  planSchema,
  plannedSessionSchema,
  plannedTargetSchema,
  planWeekSchema,
} from './plan';

const ENVELOPE = {
  id: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
  schemaVersion: 1,
  createdAt: '2026-12-06T18:00:00.000Z',
  updatedAt: '2026-12-06T18:00:00.000Z',
  deletedAt: null,
} as const;

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** A distinct valid ULID per index, so array-bound tests only exercise the bound. */
function ulidFor(index: number): string {
  const high = CROCKFORD[Math.floor(index / 32) % 32];
  const low = CROCKFORD[index % 32];
  return `01ARZ3NDEKTSV4RRFFQ69G5F${high}${low}`;
}

const TEMPO_TARGET: PlannedTarget = { label: 'Tempo', paceSecPerKm: 285 };
const EASY_TARGET: PlannedTarget = { label: 'Easy', paceSecPerKm: 330 };
const OPEN_TARGET: PlannedTarget = { label: 'Race pace', paceSecPerKm: null };

const QUALITY_SESSION: PlannedSession = {
  id: '01ARZ3NDEKTSV4RRFFQ69G5FAW',
  weekNo: 1,
  day: 'sat',
  date: '2026-12-12',
  slot: 'quality',
  kind: 'quality',
  title: 'Tempo 3 x 8 min',
  plannedDistanceM: 8000,
  targets: [TEMPO_TARGET, EASY_TARGET],
  strengthTemplate: null,
  templateSessionId: 'q-base-tempo',
};

const LONG_SESSION: PlannedSession = {
  id: '01ARZ3NDEKTSV4RRFFQ69G5FAX',
  weekNo: 1,
  day: 'sun',
  date: '2026-12-13',
  slot: 'long',
  kind: 'long',
  title: 'Long run 14 km',
  plannedDistanceM: 14000,
  targets: [EASY_TARGET],
  strengthTemplate: null,
  templateSessionId: 'l-easy',
};

const STRENGTH_A_SESSION: PlannedSession = {
  id: '01ARZ3NDEKTSV4RRFFQ69G5FAY',
  weekNo: 1,
  day: 'mon',
  date: '2026-12-07',
  slot: 'strength',
  kind: 'strength',
  title: 'Strength A',
  plannedDistanceM: 0,
  targets: [],
  strengthTemplate: 'A',
  templateSessionId: null,
};

const STRENGTH_B_SESSION: PlannedSession = {
  id: '01ARZ3NDEKTSV4RRFFQ69G5FAZ',
  weekNo: 1,
  day: 'wed',
  date: '2026-12-09',
  slot: 'strength',
  kind: 'strength',
  title: 'Strength B',
  plannedDistanceM: 0,
  targets: [],
  strengthTemplate: 'B',
  templateSessionId: null,
};

const WEEK_ONE: PlanWeek = {
  weekNo: 1,
  phase: 'base',
  startDate: '2026-12-07',
  plannedKm: 22,
  isRecovery: false,
  sessions: [STRENGTH_A_SESSION, STRENGTH_B_SESSION, QUALITY_SESSION, LONG_SESSION],
};

const WEEK_TWO: PlanWeek = {
  weekNo: 2,
  phase: 'base',
  startDate: '2026-12-14',
  plannedKm: 15.4,
  isRecovery: true,
  sessions: [
    { ...STRENGTH_A_SESSION, id: '01ARZ3NDEKTSV4RRFFQ69G5FB0', weekNo: 2, date: '2026-12-14' },
    { ...STRENGTH_B_SESSION, id: '01ARZ3NDEKTSV4RRFFQ69G5FB1', weekNo: 2, date: '2026-12-16' },
    { ...QUALITY_SESSION, id: '01ARZ3NDEKTSV4RRFFQ69G5FB2', weekNo: 2, date: '2026-12-19' },
    { ...LONG_SESSION, id: '01ARZ3NDEKTSV4RRFFQ69G5FB3', weekNo: 2, date: '2026-12-20' },
  ],
};

/** A two-week plan: one quality, one long and two strength sessions per week (AC-F05-4). */
const PLAN: Plan = {
  ...ENVELOPE,
  templateId: 'marathon-2day-v1',
  version: 1,
  inputHash: 'a'.repeat(64),
  weeks: [WEEK_ONE, WEEK_TWO],
};

/** One failing issue, flattened for assertions: path segments, message, unrecognized keys. */
interface Failure {
  readonly path: string[];
  readonly message: string;
  readonly keys: string[];
}

/** Parse `data`, assert the failure, and return every issue with a readable message. */
function failuresOf(schema: z.ZodType, data: unknown): Failure[] {
  const result = schema.safeParse(data);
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

function expectIssue(schema: z.ZodType, data: unknown, path: string[]): void {
  expect(failuresOf(schema, data).map((failure) => failure.path)).toContainEqual(path);
}

/** An unknown key is reported on the object that carries it, naming the key in the message. */
function expectUnknownKey(
  schema: z.ZodType,
  data: unknown,
  parentPath: string[],
  key: string,
): void {
  const matches = failuresOf(schema, data).filter(
    (failure) => JSON.stringify(failure.path) === JSON.stringify(parentPath),
  );
  expect(
    matches.some((failure) => failure.keys.includes(key) && failure.message.includes(key)),
    `expected an unrecognized-key failure for ${key} at ${parentPath.join('.') || '<root>'}`,
  ).toBe(true);
}

function withTarget(overrides: Record<string, unknown>): unknown {
  return { ...TEMPO_TARGET, ...overrides };
}

function withSession(overrides: Record<string, unknown>): unknown {
  return { ...QUALITY_SESSION, ...overrides };
}

function withStrengthSession(overrides: Record<string, unknown>): unknown {
  return { ...STRENGTH_A_SESSION, ...overrides };
}

function withTargets(targets: unknown): unknown {
  return { ...QUALITY_SESSION, targets };
}

function withWeek(overrides: Record<string, unknown>): unknown {
  return { ...WEEK_ONE, ...overrides };
}

function withWeekSessions(sessions: unknown): unknown {
  return { ...WEEK_ONE, sessions };
}

function withPlan(overrides: Record<string, unknown>): unknown {
  return { ...PLAN, ...overrides };
}

function withPlanWeeks(weeks: unknown): unknown {
  return { ...PLAN, weeks };
}

/** Build `count` valid targets so only the array bound can fail. */
function buildTargets(count: number): unknown[] {
  return Array.from({ length: count }, (_unused, position) => ({
    label: `Target ${position + 1}`,
    paceSecPerKm: 300 + position,
  }));
}

/** Build `count` valid quality sessions so only the array bound can fail. */
function buildSessions(count: number): unknown[] {
  return Array.from({ length: count }, (_unused, position) => ({
    ...QUALITY_SESSION,
    id: ulidFor(position),
  }));
}

/** Build `count` valid weeks so only the array bound can fail. */
function buildWeeks(count: number): unknown[] {
  return Array.from({ length: count }, (_unused, position) => ({
    ...WEEK_ONE,
    weekNo: (position % 104) + 1,
    sessions: [{ ...QUALITY_SESSION, id: ulidFor(position), weekNo: (position % 104) + 1 }],
  }));
}

describe('plannedTargetSchema (REQ-F05-4)', () => {
  it('exposes exactly the label and paceSecPerKm fields', () => {
    expect(Object.keys(plannedTargetSchema.shape).sort()).toEqual(['label', 'paceSecPerKm']);
  });

  it('accepts a target with a pace and a target with a null pace', () => {
    expect(plannedTargetSchema.parse(TEMPO_TARGET)).toEqual(TEMPO_TARGET);
    expect(plannedTargetSchema.parse(OPEN_TARGET)).toEqual(OPEN_TARGET);
    expect(plannedTargetSchema.safeParse({ label: 'l', paceSecPerKm: 1 }).success).toBe(true);
    expect(plannedTargetSchema.safeParse({ label: 'l', paceSecPerKm: 3600 }).success).toBe(true);
  });

  it('bounds the label string', () => {
    expect(
      plannedTargetSchema.safeParse({ label: 'l'.repeat(50), paceSecPerKm: 300 }).success,
    ).toBe(true);
    for (const label of ['', 'l'.repeat(51), 7, null]) {
      expectIssue(plannedTargetSchema, withTarget({ label }), ['label']);
    }
  });

  it('bounds paceSecPerKm and rejects fractions', () => {
    for (const paceSecPerKm of [0, -1, 3601, 285.5, Number.NaN, '285', undefined]) {
      expectIssue(plannedTargetSchema, withTarget({ paceSecPerKm }), ['paceSecPerKm']);
    }
  });

  it('rejects an unknown key, a missing field and non-object input', () => {
    expectUnknownKey(plannedTargetSchema, withTarget({ extra: 1 }), [], 'extra');
    const { label, ...withoutLabel } = TEMPO_TARGET;
    expect(label).toBe('Tempo');
    expectIssue(plannedTargetSchema, withoutLabel, ['label']);
    for (const value of [null, undefined, 42, 'target', []]) {
      expect(() => plannedTargetSchema.safeParse(value)).not.toThrow();
      expect(plannedTargetSchema.safeParse(value).success).toBe(false);
    }
  });
});

describe('plannedSessionSchema — shape and happy path (REQ-F05-4, AC-F05-4)', () => {
  it('exposes exactly the eleven session fields, with a ULID id and no timestamps', () => {
    expect(Object.keys(plannedSessionSchema.shape).sort()).toEqual([
      'date',
      'day',
      'id',
      'kind',
      'plannedDistanceM',
      'slot',
      'strengthTemplate',
      'targets',
      'templateSessionId',
      'title',
      'weekNo',
    ]);
    expect(Object.keys(plannedSessionSchema.shape)).not.toContain('createdAt');
    expect(Object.keys(plannedSessionSchema.shape)).not.toContain('updatedAt');
    expect(Object.keys(plannedSessionSchema.shape)).not.toContain('deletedAt');
  });

  it('parses quality, long and strength sessions unchanged and gives each a valid ULID', () => {
    for (const session of [QUALITY_SESSION, LONG_SESSION, STRENGTH_A_SESSION, STRENGTH_B_SESSION]) {
      const result = plannedSessionSchema.safeParse(session);
      expect(result.success, session.slot).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(session);
        expect(isUlid(result.data.id)).toBe(true);
      }
    }
  });

  it('accepts every strength template A, B and C on a strength session', () => {
    for (const strengthTemplate of ['A', 'B', 'C']) {
      expect(
        plannedSessionSchema.safeParse(withStrengthSession({ strengthTemplate })).success,
        strengthTemplate,
      ).toBe(true);
    }
  });

  it('accepts empty targets and a null strengthTemplate on a non-strength session', () => {
    expect(plannedSessionSchema.safeParse(withTargets([])).success).toBe(true);
    expect(plannedSessionSchema.safeParse(withSession({ strengthTemplate: null })).success).toBe(
      true,
    );
    expect(plannedSessionSchema.safeParse({ ...QUALITY_SESSION, targets: [] }).success).toBe(true);
  });

  it('accepts the numeric and array bounds', () => {
    expect(plannedSessionSchema.safeParse(withSession({ weekNo: 1 })).success).toBe(true);
    expect(plannedSessionSchema.safeParse(withSession({ weekNo: 104 })).success).toBe(true);
    expect(plannedSessionSchema.safeParse(withSession({ plannedDistanceM: 0 })).success).toBe(true);
    expect(plannedSessionSchema.safeParse(withSession({ plannedDistanceM: 200000 })).success).toBe(
      true,
    );
    expect(plannedSessionSchema.safeParse(withTargets([])).success).toBe(true);
    expect(plannedSessionSchema.safeParse(withTargets(buildTargets(10))).success).toBe(true);
    expect(plannedSessionSchema.safeParse(withSession({ templateSessionId: null })).success).toBe(
      true,
    );
    expect(plannedSessionSchema.safeParse(withSession({ templateSessionId: 't' })).success).toBe(
      true,
    );
    expect(
      plannedSessionSchema.safeParse(withSession({ templateSessionId: 't'.repeat(100) })).success,
    ).toBe(true);
    expect(plannedSessionSchema.safeParse(withSession({ title: 'T'.repeat(200) })).success).toBe(
      true,
    );
    expect(plannedSessionSchema.safeParse(withSession({ kind: 'k'.repeat(50) })).success).toBe(
      true,
    );
  });
});

describe('plannedSessionSchema — rejected input (AC-F05-5)', () => {
  it('rejects a non-ULID id', () => {
    for (const id of [
      'not-a-ulid',
      '01arz3ndektsv4rrffq69g5fav',
      '01ARZ3NDEKTSV4RRFFQ69G5FA',
      '81ARZ3NDEKTSV4RRFFQ69G5FAV',
      '',
      42,
      null,
    ]) {
      expectIssue(plannedSessionSchema, withSession({ id }), ['id']);
    }
  });

  it('rejects an out-of-range weekNo and an unknown weekday', () => {
    for (const weekNo of [0, 105, -1, 1.5, '1', null]) {
      expectIssue(plannedSessionSchema, withSession({ weekNo }), ['weekNo']);
    }
    for (const day of ['sunday', 'Sat', 'MON', '', null]) {
      expectIssue(plannedSessionSchema, withSession({ day }), ['day']);
    }
  });

  it('rejects a malformed local date', () => {
    for (const date of ['2026-12-6', '2026-02-30', '2026-12-06T00:00:00Z', '20261206', '', null]) {
      expectIssue(plannedSessionSchema, withSession({ date }), ['date']);
    }
  });

  it('accepts exactly the quality, long and strength slots', () => {
    for (const slot of ['quality', 'long']) {
      expect(plannedSessionSchema.safeParse(withSession({ slot })).success, slot).toBe(true);
    }
    expect(
      plannedSessionSchema.safeParse(withStrengthSession({ strengthTemplate: 'A' })).success,
    ).toBe(true);
    for (const slot of ['easy', 'recovery', 'QUALITY', '', null, 1]) {
      expectIssue(plannedSessionSchema, withSession({ slot }), ['slot']);
    }
  });

  it('rejects an out-of-range plannedDistanceM', () => {
    for (const plannedDistanceM of [-1, -0.5, 200000.01, Number.NaN, '8000', null]) {
      expectIssue(plannedSessionSchema, withSession({ plannedDistanceM }), ['plannedDistanceM']);
    }
  });

  it('rejects eleven targets and a 201-character title', () => {
    expectIssue(plannedSessionSchema, withTargets(buildTargets(11)), ['targets']);
    expectIssue(plannedSessionSchema, withSession({ title: 'T'.repeat(201) }), ['title']);
    for (const title of ['', 42, null]) {
      expectIssue(plannedSessionSchema, withSession({ title }), ['title']);
    }
  });

  it('rejects bad targets inside the array on their own path', () => {
    expectIssue(
      plannedSessionSchema,
      withTargets([TEMPO_TARGET, { label: 'Easy', paceSecPerKm: 0 }]),
      ['targets', '1', 'paceSecPerKm'],
    );
    expectUnknownKey(
      plannedSessionSchema,
      withTargets([{ label: 'Tempo', paceSecPerKm: 285, extra: 1 }]),
      ['targets', '0'],
      'extra',
    );
  });

  it('rejects a bad kind, a bad templateSessionId and missing fields', () => {
    for (const kind of ['', 'k'.repeat(51), 42, null]) {
      expectIssue(plannedSessionSchema, withSession({ kind }), ['kind']);
    }
    for (const templateSessionId of ['', 't'.repeat(101), 42]) {
      expectIssue(plannedSessionSchema, withSession({ templateSessionId }), ['templateSessionId']);
    }
    const { targets, ...withoutTargets } = QUALITY_SESSION;
    expect(targets).toHaveLength(2);
    expectIssue(plannedSessionSchema, withoutTargets, ['targets']);

    const { strengthTemplate, ...withoutStrengthTemplate } = QUALITY_SESSION;
    expect(strengthTemplate).toBeNull();
    expectIssue(plannedSessionSchema, withoutStrengthTemplate, ['strengthTemplate']);

    const { plannedDistanceM, ...withoutDistance } = QUALITY_SESSION;
    expect(plannedDistanceM).toBe(8000);
    expectIssue(plannedSessionSchema, withoutDistance, ['plannedDistanceM']);
  });

  it('rejects an unknown key on the session and on a nested target', () => {
    expectUnknownKey(plannedSessionSchema, withSession({ extra: 1 }), [], 'extra');
    expectUnknownKey(plannedSessionSchema, withSession({ pace: 'threshold' }), [], 'pace');
  });
});

describe('plannedSessionSchema — strength template link (REQ-F05-7, AC-F05-6)', () => {
  it('rejects slot strength with a null strengthTemplate, naming the field', () => {
    const failures = failuresOf(
      plannedSessionSchema,
      withStrengthSession({ strengthTemplate: null }),
    );
    const matching = failures.filter(
      (failure) => JSON.stringify(failure.path) === JSON.stringify(['strengthTemplate']),
    );
    expect(matching.length).toBeGreaterThan(0);
    expect(matching.some((failure) => failure.message.includes('strengthTemplate'))).toBe(true);
  });

  it('rejects a non-strength slot carrying a strengthTemplate', () => {
    for (const slot of ['quality', 'long']) {
      const failures = failuresOf(
        plannedSessionSchema,
        withSession({ slot, strengthTemplate: 'A' }),
      );
      expect(
        failures.map((failure) => failure.path),
        slot,
      ).toContainEqual(['strengthTemplate']);
      expect(
        failures.some(
          (failure) =>
            JSON.stringify(failure.path) === JSON.stringify(['strengthTemplate']) &&
            failure.message.includes('strengthTemplate'),
        ),
        slot,
      ).toBe(true);
    }
  });

  it('rejects an unknown strength template value', () => {
    for (const strengthTemplate of ['D', 'a', 'AB', '', 1]) {
      expectIssue(plannedSessionSchema, withStrengthSession({ strengthTemplate }), [
        'strengthTemplate',
      ]);
    }
  });

  it('reports the cross-field rule through the plan path as well', () => {
    const brokenWeek = {
      ...WEEK_ONE,
      sessions: [{ ...STRENGTH_A_SESSION, strengthTemplate: null }],
    };
    const failures = failuresOf(planSchema, withPlanWeeks([brokenWeek]));
    expect(failures.map((failure) => failure.path)).toContainEqual([
      'weeks',
      '0',
      'sessions',
      '0',
      'strengthTemplate',
    ]);
  });
});

describe('planWeekSchema (REQ-F05-5, AC-F05-7, AC-F05-8)', () => {
  it('exposes exactly the six week fields, with no record envelope', () => {
    expect(Object.keys(planWeekSchema.shape).sort()).toEqual([
      'isRecovery',
      'phase',
      'plannedKm',
      'sessions',
      'startDate',
      'weekNo',
    ]);
  });

  it('parses a week unchanged', () => {
    expect(planWeekSchema.parse(WEEK_ONE)).toEqual(WEEK_ONE);
    expect(planWeekSchema.parse(WEEK_TWO)).toEqual(WEEK_TWO);
  });

  it('accepts exactly the four phase names base, build, peak and taper', () => {
    for (const phase of ['base', 'build', 'peak', 'taper']) {
      expect(planWeekSchema.safeParse(withWeek({ phase })).success, phase).toBe(true);
    }
    for (const phase of ['recovery', 'BASE', 'tapering', '', null, 1]) {
      expectIssue(planWeekSchema, withWeek({ phase }), ['phase']);
    }
  });

  it('rejects a missing isRecovery flag', () => {
    const { isRecovery, ...withoutIsRecovery } = WEEK_ONE;
    expect(isRecovery).toBe(false);
    expectIssue(planWeekSchema, withoutIsRecovery, ['isRecovery']);
    expectIssue(planWeekSchema, withWeek({ isRecovery: 'no' }), ['isRecovery']);
  });

  it('bounds plannedKm, weekNo and startDate', () => {
    expect(planWeekSchema.safeParse(withWeek({ plannedKm: 0 })).success).toBe(true);
    expect(planWeekSchema.safeParse(withWeek({ plannedKm: 500 })).success).toBe(true);
    for (const plannedKm of [-1, -0.5, 500.01, Number.NaN, '22', null]) {
      expectIssue(planWeekSchema, withWeek({ plannedKm }), ['plannedKm']);
    }
    expect(planWeekSchema.safeParse(withWeek({ weekNo: 1 })).success).toBe(true);
    expect(planWeekSchema.safeParse(withWeek({ weekNo: 104 })).success).toBe(true);
    for (const weekNo of [0, 105, 1.5, '1', null]) {
      expectIssue(planWeekSchema, withWeek({ weekNo }), ['weekNo']);
    }
    for (const startDate of ['2026-12-6', '2026-02-30', '', null]) {
      expectIssue(planWeekSchema, withWeek({ startDate }), ['startDate']);
    }
  });

  it('accepts 1 and 14 sessions and rejects 0 and 15', () => {
    expect(planWeekSchema.safeParse(withWeekSessions(buildSessions(1))).success).toBe(true);
    expect(planWeekSchema.safeParse(withWeekSessions(buildSessions(14))).success).toBe(true);
    expectIssue(planWeekSchema, withWeekSessions([]), ['sessions']);
    expectIssue(planWeekSchema, withWeekSessions(buildSessions(15)), ['sessions']);
  });

  it('reports a nested session failure on its own path', () => {
    expectIssue(planWeekSchema, withWeekSessions([{ ...QUALITY_SESSION, weekNo: 0 }]), [
      'sessions',
      '0',
      'weekNo',
    ]);
    expectIssue(planWeekSchema, withWeekSessions([{ ...QUALITY_SESSION, slot: 'easy' }]), [
      'sessions',
      '0',
      'slot',
    ]);
  });

  it('rejects an unknown key and non-object input', () => {
    expectUnknownKey(planWeekSchema, withWeek({ extra: 1 }), [], 'extra');
    expectUnknownKey(
      planWeekSchema,
      withWeekSessions([{ ...QUALITY_SESSION, extra: 1 }]),
      ['sessions', '0'],
      'extra',
    );
    for (const value of [null, undefined, 42, 'week', []]) {
      expect(() => planWeekSchema.safeParse(value)).not.toThrow();
      expect(planWeekSchema.safeParse(value).success).toBe(false);
    }
  });
});

describe('planSchema (REQ-F05-6, AC-F05-4, AC-F05-7)', () => {
  it('exposes the record envelope plus templateId, version, inputHash and weeks', () => {
    expect(Object.keys(planSchema.shape).sort()).toEqual([
      'createdAt',
      'deletedAt',
      'editedSessionIds',
      'id',
      'inputHash',
      'schemaVersion',
      'templateId',
      'updatedAt',
      'version',
      'weeks',
    ]);
  });

  it('reuses the exact F01 envelope schemas', () => {
    expect(planSchema.shape.id).toBe(recordBaseShape.id);
    expect(planSchema.shape.schemaVersion).toBe(recordBaseShape.schemaVersion);
    expect(planSchema.shape.createdAt).toBe(recordBaseShape.createdAt);
    expect(planSchema.shape.updatedAt).toBe(recordBaseShape.updatedAt);
    expect(planSchema.shape.deletedAt).toBe(recordBaseShape.deletedAt);
  });

  it('parses a two-week plan unchanged, with ULID sessions', () => {
    const result = planSchema.safeParse(PLAN);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual(PLAN);
      expect(result.data.weeks).toHaveLength(2);
      const sessions = result.data.weeks.flatMap((week) => week.sessions);
      expect(sessions).toHaveLength(8);
      expect(sessions.filter((session) => session.slot === 'quality')).toHaveLength(2);
      expect(sessions.filter((session) => session.slot === 'long')).toHaveLength(2);
      expect(sessions.filter((session) => session.slot === 'strength')).toHaveLength(4);
      for (const session of sessions) {
        expect(isUlid(session.id)).toBe(true);
      }
    }
  });

  it('accepts a tombstoned plan and a non-null deletedAt', () => {
    expect(planSchema.safeParse(withPlan({ deletedAt: '2026-12-07T09:00:00.000Z' })).success).toBe(
      true,
    );
  });

  it('accepts 1 and 104 weeks and rejects 0 and 105', () => {
    expect(planSchema.safeParse(withPlanWeeks(buildWeeks(1))).success).toBe(true);
    expect(planSchema.safeParse(withPlanWeeks(buildWeeks(104))).success).toBe(true);
    expectIssue(planSchema, withPlanWeeks([]), ['weeks']);
    expectIssue(planSchema, withPlanWeeks(buildWeeks(105)), ['weeks']);
  });

  it('bounds version, templateId and inputHash', () => {
    expect(planSchema.safeParse(withPlan({ version: 1 })).success).toBe(true);
    expect(planSchema.safeParse(withPlan({ version: 12 })).success).toBe(true);
    for (const version of [0, -1, 1.5, Number.NaN, '1', null]) {
      expectIssue(planSchema, withPlan({ version }), ['version']);
    }
    for (const templateId of ['', 't'.repeat(101), 42, null]) {
      expectIssue(planSchema, withPlan({ templateId }), ['templateId']);
    }
    for (const inputHash of ['', 'h'.repeat(129), 42, null]) {
      expectIssue(planSchema, withPlan({ inputHash }), ['inputHash']);
    }
  });

  it('rejects a missing envelope field and a wrong schemaVersion', () => {
    const { id, ...withoutId } = PLAN;
    expect(id).toBe('01ARZ3NDEKTSV4RRFFQ69G5FAV');
    expectIssue(planSchema, withoutId, ['id']);

    const { createdAt, ...withoutCreatedAt } = PLAN;
    expect(createdAt).toBe('2026-12-06T18:00:00.000Z');
    expectIssue(planSchema, withoutCreatedAt, ['createdAt']);

    const { updatedAt, ...withoutUpdatedAt } = PLAN;
    expect(updatedAt).toBe('2026-12-06T18:00:00.000Z');
    expectIssue(planSchema, withoutUpdatedAt, ['updatedAt']);

    const { deletedAt, ...withoutDeletedAt } = PLAN;
    expect(deletedAt).toBeNull();
    expectIssue(planSchema, withoutDeletedAt, ['deletedAt']);

    const { schemaVersion, ...withoutSchemaVersion } = PLAN;
    expect(schemaVersion).toBe(1);
    expectIssue(planSchema, withoutSchemaVersion, ['schemaVersion']);
    expectIssue(planSchema, withPlan({ schemaVersion: 2 }), ['schemaVersion']);
    expectIssue(planSchema, withPlan({ deletedAt: undefined }), ['deletedAt']);
  });

  it('rejects an unknown key at every level', () => {
    expectUnknownKey(planSchema, withPlan({ extra: 1 }), [], 'extra');
    expectUnknownKey(planSchema, withPlan({ diff: [] }), [], 'diff');

    const weekWithExtra = { ...WEEK_ONE, extra: 1 };
    expectUnknownKey(planSchema, withPlanWeeks([weekWithExtra]), ['weeks', '0'], 'extra');

    const sessionWithExtra = { ...QUALITY_SESSION, extra: 1 };
    expectUnknownKey(
      planSchema,
      withPlanWeeks([{ ...WEEK_ONE, sessions: [sessionWithExtra] }]),
      ['weeks', '0', 'sessions', '0'],
      'extra',
    );

    const targetWithExtra = { ...TEMPO_TARGET, extra: 1 };
    expectUnknownKey(
      planSchema,
      withPlanWeeks([
        { ...WEEK_ONE, sessions: [{ ...QUALITY_SESSION, targets: [targetWithExtra] }] },
      ]),
      ['weeks', '0', 'sessions', '0', 'targets', '0'],
      'extra',
    );
  });

  it('reports a nested week failure on its own path', () => {
    expectIssue(planSchema, withPlanWeeks([{ ...WEEK_ONE, phase: 'recovery' }]), [
      'weeks',
      '0',
      'phase',
    ]);
    expectIssue(planSchema, withPlanWeeks([{ ...WEEK_ONE, plannedKm: -1 }]), [
      'weeks',
      '0',
      'plannedKm',
    ]);
  });

  it('does not store session status or planner warnings (REQ-F05-6)', () => {
    for (const key of ['status', 'warnings', 'done', 'missed']) {
      expectUnknownKey(planSchema, withPlan({ [key]: [] }), [], key);
    }
  });

  it('fails safeParse without throwing for non-object input', () => {
    for (const value of [null, undefined, 42, 'plan', true, []]) {
      expect(() => planSchema.safeParse(value)).not.toThrow();
      expect(planSchema.safeParse(value).success, String(value)).toBe(false);
    }
    expect(() => planSchema.safeParse({})).not.toThrow();
    expect(planSchema.safeParse({}).success).toBe(false);
  });
});

describe('failure modes — safeParse never throws (AC-F05-9)', () => {
  const schemas = [plannedTargetSchema, plannedSessionSchema, planWeekSchema, planSchema];

  it('returns failure for null, {} and [] on every schema', () => {
    for (const schema of schemas) {
      for (const value of [null, {}, []]) {
        expect(() => schema.safeParse(value)).not.toThrow();
        expect(schema.safeParse(value).success, String(value)).toBe(false);
      }
    }
  });

  it('reports every failing field in one pass on a plan', () => {
    const failures = failuresOf(
      planSchema,
      withPlan({ version: 0, templateId: '', inputHash: '' }),
    );
    const paths = failures.map((failure) => failure.path);
    expect(paths).toContainEqual(['version']);
    expect(paths).toContainEqual(['templateId']);
    expect(paths).toContainEqual(['inputHash']);
  });
});

describe('untrusted session text stays plain data', () => {
  it('accepts eval-like and HTML strings verbatim in kind, title and templateSessionId', () => {
    const payloads = [
      "eval('1+1')",
      '${process.exit()}',
      '<script>alert(1)</script>',
      'Function("return 1")()',
      '"><img src=x onerror=alert(1)>',
    ];

    for (const payload of payloads) {
      const data = {
        ...QUALITY_SESSION,
        kind: payload,
        title: payload,
        templateSessionId: payload,
      };
      const result = plannedSessionSchema.safeParse(data);
      expect(result.success, payload).toBe(true);
      if (result.success) {
        expect(result.data.kind).toBe(payload);
        expect(result.data.title).toBe(payload);
        expect(result.data.templateSessionId).toBe(payload);
      }
    }
  });
});

describe('@coach/shared barrel — F05 plan exports (REQ-F05-8)', () => {
  it('re-exports the four plan schemas as the exact module bindings', () => {
    expect(barrel.plannedTargetSchema).toBe(plannedTargetSchema);
    expect(barrel.plannedSessionSchema).toBe(plannedSessionSchema);
    expect(barrel.planWeekSchema).toBe(planWeekSchema);
    expect(barrel.planSchema).toBe(planSchema);
  });

  it('validates a plan through the barrel', () => {
    const result = barrel.planSchema.safeParse(PLAN);
    expect(result.success).toBe(true);
  });
});
