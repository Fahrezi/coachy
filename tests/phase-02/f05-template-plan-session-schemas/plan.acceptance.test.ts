/**
 * F05 — `PlannedTarget`, `PlannedSession`, `PlanWeek` and `Plan` acceptance
 * tests (REQ-F05-4 .. REQ-F05-8, AC-F05-4 .. AC-F05-8, AC-F05-9).
 *
 * Written from the feature card and DR-18 field table before reading the
 * implementation.
 */
import { describe, expect, it } from 'vitest';

import {
  planSchema,
  planWeekSchema,
  plannedSessionSchema,
  plannedTargetSchema,
} from '../../../packages/shared/src/domain/plan';
import {
  PAYLOADS,
  PHASES,
  PLAN_KEYS,
  PLAN_WEEK_KEYS,
  PLANNED_SESSION_KEYS,
  PLANNED_SLOTS,
  PLANNED_TARGET_KEYS,
  STRENGTH_TEMPLATES,
  ULID_PATTERN,
  VALID_ULID,
  envelope,
  expectAccepts,
  expectIssueAtPath,
  expectUnrecognizedKey,
  issuesOf,
  longString,
  longSession,
  plan,
  planWeek,
  plannedTarget,
  qualitySession,
  rejectPaths,
  stableStringify,
  strengthSession,
  withPath,
  withoutPath,
} from './f05-fixtures';

describe('REQ-F05-4 — plannedTargetSchema', () => {
  it('is a strict 2-key object (label, paceSecPerKm) with no envelope', () => {
    expect(Object.keys(plannedTargetSchema.shape).sort()).toEqual([...PLANNED_TARGET_KEYS]);
  });

  it('accepts an integer pace and a null pace', () => {
    expectAccepts(plannedTargetSchema, plannedTarget(), 'threshold target');
    expectAccepts(plannedTargetSchema, plannedTarget({ paceSecPerKm: 1 }), 'pace 1');
    expectAccepts(plannedTargetSchema, plannedTarget({ paceSecPerKm: 3600 }), 'pace 3600');
    expectAccepts(plannedTargetSchema, plannedTarget({ paceSecPerKm: null }), 'pace null');
    expectAccepts(plannedTargetSchema, plannedTarget({ label: longString(50) }), 'label 50 chars');
  });

  it('rejects out-of-range, non-integer and wrong-typed paces on paceSecPerKm', () => {
    for (const paceSecPerKm of [0, -1, 3601, 285.5, Number.NaN, Number.POSITIVE_INFINITY, '285']) {
      const issues = issuesOf(
        plannedTargetSchema,
        plannedTarget({ paceSecPerKm }),
        `pace ${String(paceSecPerKm)}`,
      );
      expect(
        issues.some((issue) => issue.path.join('.') === 'paceSecPerKm'),
        `pace ${String(paceSecPerKm)}`,
      ).toBe(true);
    }
    // `undefined` is not the same as the contracted `null`.
    expectIssueAtPath(
      plannedTargetSchema,
      withoutPath(plannedTarget(), 'paceSecPerKm'),
      'paceSecPerKm',
      'missing paceSecPerKm',
    );
  });

  it('rejects label bounds and missing fields', () => {
    for (const label of ['', longString(51), 42, null]) {
      expectIssueAtPath(
        plannedTargetSchema,
        plannedTarget({ label }),
        'label',
        `label ${JSON.stringify(label)}`,
      );
    }
    expectIssueAtPath(
      plannedTargetSchema,
      withoutPath(plannedTarget(), 'label'),
      'label',
      'missing label',
    );
  });

  it('rejects an unknown key on the target root', () => {
    expectUnrecognizedKey(
      plannedTargetSchema,
      { ...plannedTarget(), extra: 1 },
      'extra',
      '',
      'target + extra',
    );
  });
});

describe('REQ-F05-4 / AC-F05-4 — plannedSessionSchema', () => {
  it('is a strict 11-key object with no envelope timestamps', () => {
    expect(Object.keys(plannedSessionSchema.shape).sort()).toEqual([...PLANNED_SESSION_KEYS]);
    for (const envelopeKey of ['createdAt', 'updatedAt', 'deletedAt', 'schemaVersion']) {
      expect(envelopeKey in plannedSessionSchema.shape, envelopeKey).toBe(false);
    }
  });

  it('accepts quality, long and strength sessions unchanged', () => {
    for (const [session, label] of [
      [qualitySession(), 'quality session'],
      [longSession(), 'long session'],
      [strengthSession(), 'strength session'],
    ] as const) {
      const result = plannedSessionSchema.safeParse(session);
      expect(result.success, label).toBe(true);
      if (result.success) {
        expect(stableStringify(result.data)).toBe(stableStringify(session));
      }
    }
  });

  it('accepts every strength template on a strength slot', () => {
    for (const templateName of STRENGTH_TEMPLATES) {
      expectAccepts(
        plannedSessionSchema,
        strengthSession({ strengthTemplate: templateName }),
        `strength template ${templateName}`,
      );
    }
  });

  it('gives each planned session a canonical ULID id (links to activities/reviews)', () => {
    const result = plannedSessionSchema.safeParse(qualitySession());
    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }
    const id = (result.data as { id: string }).id;
    expect(ULID_PATTERN.test(id)).toBe(true);
    expect(id).toBe(VALID_ULID);
  });

  it('accepts targets: [] and strengthTemplate: null on a run slot', () => {
    expectAccepts(
      plannedSessionSchema,
      qualitySession({ targets: [], strengthTemplate: null }),
      'empty targets on a quality session',
    );
  });

  it('accepts one and ten targets, and rejects eleven', () => {
    const ten = Array.from({ length: 10 }, (_value, index) =>
      plannedTarget({ label: `target-${index}` }),
    );
    expectAccepts(plannedSessionSchema, qualitySession({ targets: ten }), '10 targets');
    expectIssueAtPath(
      plannedSessionSchema,
      qualitySession({ targets: [...ten, plannedTarget()] }),
      'targets',
      '11 targets',
    );
  });

  it('accepts plannedDistanceM 0 and 200000 and rejects the neighbours', () => {
    expectAccepts(plannedSessionSchema, qualitySession({ plannedDistanceM: 0 }), 'distance 0');
    expectAccepts(
      plannedSessionSchema,
      qualitySession({ plannedDistanceM: 200000 }),
      'distance 200000',
    );
    for (const plannedDistanceM of [-1, 200000.01, Number.NaN, '8000', null]) {
      expectIssueAtPath(
        plannedSessionSchema,
        qualitySession({ plannedDistanceM }),
        'plannedDistanceM',
        `distance ${String(plannedDistanceM)}`,
      );
    }
  });

  it('accepts templateSessionId null and 1..100 chars, and rejects the neighbours', () => {
    expectAccepts(plannedSessionSchema, qualitySession({ templateSessionId: null }), 'null');
    expectAccepts(plannedSessionSchema, qualitySession({ templateSessionId: 'x' }), '1 char');
    expectAccepts(
      plannedSessionSchema,
      qualitySession({ templateSessionId: longString(100) }),
      '100 chars',
    );
    for (const templateSessionId of ['', longString(101), 42]) {
      expectIssueAtPath(
        plannedSessionSchema,
        qualitySession({ templateSessionId }),
        'templateSessionId',
        `templateSessionId ${String(templateSessionId)}`,
      );
    }
  });
});

describe('AC-F05-5 — PlannedSession rejection table', () => {
  interface Vector {
    label: string;
    value: unknown;
    path: string;
  }

  const vectors: Vector[] = [
    // id is a ULID (REQ-F05-7)
    { label: 'id "not-a-ulid"', value: qualitySession({ id: 'not-a-ulid' }), path: 'id' },
    {
      label: 'id lowercase ULID',
      value: qualitySession({ id: '01arz3ndektsv4rrffq69g5fav' }),
      path: 'id',
    },
    {
      label: 'id 25 chars',
      value: qualitySession({ id: '01ARZ3NDEKTSV4RRFFQ69G5FA' }),
      path: 'id',
    },
    {
      label: 'id first char 8',
      value: qualitySession({ id: '81ARZ3NDEKTSV4RRFFQ69G5FAV' }),
      path: 'id',
    },
    { label: 'id ""', value: qualitySession({ id: '' }), path: 'id' },
    { label: 'id 42', value: qualitySession({ id: 42 }), path: 'id' },
    { label: 'id null', value: qualitySession({ id: null }), path: 'id' },
    // weekNo integer 1-104
    { label: 'weekNo 0', value: qualitySession({ weekNo: 0 }), path: 'weekNo' },
    { label: 'weekNo 105', value: qualitySession({ weekNo: 105 }), path: 'weekNo' },
    { label: 'weekNo -1', value: qualitySession({ weekNo: -1 }), path: 'weekNo' },
    { label: 'weekNo 1.5', value: qualitySession({ weekNo: 1.5 }), path: 'weekNo' },
    { label: 'weekNo "1"', value: qualitySession({ weekNo: '1' }), path: 'weekNo' },
    // day is the F01 weekday enum
    { label: 'day "sunday"', value: qualitySession({ day: 'sunday' }), path: 'day' },
    { label: 'day "Sat"', value: qualitySession({ day: 'Sat' }), path: 'day' },
    { label: 'day "MON"', value: qualitySession({ day: 'MON' }), path: 'day' },
    { label: 'day ""', value: qualitySession({ day: '' }), path: 'day' },
    // date is a real local date
    { label: 'date "2026-12-6"', value: qualitySession({ date: '2026-12-6' }), path: 'date' },
    { label: 'date "2026-02-30"', value: qualitySession({ date: '2026-02-30' }), path: 'date' },
    {
      label: 'date with time',
      value: qualitySession({ date: '2026-12-12T05:30:00.000Z' }),
      path: 'date',
    },
    { label: 'date "20261212"', value: qualitySession({ date: '20261212' }), path: 'date' },
    { label: 'date null', value: qualitySession({ date: null }), path: 'date' },
    // slot enum
    { label: 'slot "easy"', value: qualitySession({ slot: 'easy' }), path: 'slot' },
    { label: 'slot "recovery"', value: qualitySession({ slot: 'recovery' }), path: 'slot' },
    { label: 'slot "QUALITY"', value: qualitySession({ slot: 'QUALITY' }), path: 'slot' },
    { label: 'slot ""', value: qualitySession({ slot: '' }), path: 'slot' },
    { label: 'slot null', value: qualitySession({ slot: null }), path: 'slot' },
    { label: 'slot 1', value: qualitySession({ slot: 1 }), path: 'slot' },
    // plannedDistanceM, title, kind
    {
      label: 'plannedDistanceM -1',
      value: qualitySession({ plannedDistanceM: -1 }),
      path: 'plannedDistanceM',
    },
    {
      label: 'plannedDistanceM -0.5',
      value: qualitySession({ plannedDistanceM: -0.5 }),
      path: 'plannedDistanceM',
    },
    {
      label: 'plannedDistanceM 200001',
      value: qualitySession({ plannedDistanceM: 200001 }),
      path: 'plannedDistanceM',
    },
    { label: 'title 201 chars', value: qualitySession({ title: longString(201) }), path: 'title' },
    { label: 'title ""', value: qualitySession({ title: '' }), path: 'title' },
    { label: 'title 42', value: qualitySession({ title: 42 }), path: 'title' },
    { label: 'title null', value: qualitySession({ title: null }), path: 'title' },
    { label: 'kind ""', value: qualitySession({ kind: '' }), path: 'kind' },
    { label: 'kind 51 chars', value: qualitySession({ kind: longString(51) }), path: 'kind' },
    { label: 'kind null', value: qualitySession({ kind: null }), path: 'kind' },
    // missing required fields
    { label: 'missing targets', value: withoutPath(qualitySession(), 'targets'), path: 'targets' },
    {
      label: 'missing strengthTemplate',
      value: withoutPath(qualitySession(), 'strengthTemplate'),
      path: 'strengthTemplate',
    },
    {
      label: 'missing plannedDistanceM',
      value: withoutPath(qualitySession(), 'plannedDistanceM'),
      path: 'plannedDistanceM',
    },
    {
      label: 'missing templateSessionId',
      value: withoutPath(qualitySession(), 'templateSessionId'),
      path: 'templateSessionId',
    },
    { label: 'missing weekNo', value: withoutPath(qualitySession(), 'weekNo'), path: 'weekNo' },
    // nested field failures
    {
      label: 'targets.1.paceSecPerKm 3601',
      value: qualitySession({ targets: [plannedTarget(), plannedTarget({ paceSecPerKm: 3601 })] }),
      path: 'targets.1.paceSecPerKm',
    },
    {
      label: 'targets.0.label ""',
      value: qualitySession({ targets: [plannedTarget({ label: '' })] }),
      path: 'targets.0.label',
    },
  ];

  it.each(vectors)('rejects $label on $path', ({ value, path, label }) => {
    expectIssueAtPath(plannedSessionSchema, value, path, label);
  });

  it('covers every AC-F05-5 vector', () => {
    const labels = vectors.map((vector) => vector.label);
    for (const required of [
      'id "not-a-ulid"',
      'weekNo 0',
      'day "sunday"',
      'date "2026-12-6"',
      'slot "easy"',
      'plannedDistanceM -1',
      'title 201 chars',
    ]) {
      expect(labels, `AC-F05-5 vector ${required}`).toContain(required);
    }
  });

  it('rejects an extra key on the session root and on a target', () => {
    expectUnrecognizedKey(
      plannedSessionSchema,
      { ...qualitySession(), extra: 1 },
      'extra',
      '',
      'session + extra',
    );
    expectUnrecognizedKey(
      plannedSessionSchema,
      qualitySession({ targets: [{ ...plannedTarget(), extra: 1 }] }),
      'extra',
      'targets.0',
      'target + extra',
    );
  });

  it('rejects template timestamps on a planned session', () => {
    for (const key of ['createdAt', 'updatedAt', 'deletedAt']) {
      expectUnrecognizedKey(
        plannedSessionSchema,
        { ...qualitySession(), [key]: key === 'deletedAt' ? null : '2026-12-06T05:30:00.000Z' },
        key,
        '',
        `session + ${key}`,
      );
    }
  });
});

describe('AC-F05-6 / REQ-F05-7 — the strength link is cross-field', () => {
  it('rejects slot "strength" with strengthTemplate null, naming strengthTemplate', () => {
    const issue = expectIssueAtPath(
      plannedSessionSchema,
      strengthSession({ strengthTemplate: null }),
      'strengthTemplate',
      'strength + null template',
    );
    expect(issue.message).toContain('strengthTemplate');
  });

  it('rejects a non-strength slot carrying a strength template, naming strengthTemplate', () => {
    for (const slot of ['quality', 'long']) {
      const issue = expectIssueAtPath(
        plannedSessionSchema,
        qualitySession({ slot, strengthTemplate: 'A' }),
        'strengthTemplate',
        `${slot} + template A`,
      );
      expect(issue.message).toContain('strengthTemplate');
    }
  });

  it('accepts a strength session with template A, B or C', () => {
    for (const templateName of STRENGTH_TEMPLATES) {
      expectAccepts(
        plannedSessionSchema,
        strengthSession({ strengthTemplate: templateName }),
        `strength + ${templateName}`,
      );
    }
  });

  it('rejects an invalid strength template literal on the strengthTemplate path', () => {
    for (const strengthTemplate of ['D', 'a', 'AB', '', 1]) {
      expectIssueAtPath(
        plannedSessionSchema,
        strengthSession({ strengthTemplate }),
        'strengthTemplate',
        `strengthTemplate ${JSON.stringify(strengthTemplate)}`,
      );
    }
  });

  it('reports the nested cross-field failure inside a plan on the full path', () => {
    const value = withPath(plan(), 'weeks.0.sessions.2.strengthTemplate', null);
    expectIssueAtPath(
      planSchema,
      value,
      'weeks.0.sessions.2.strengthTemplate',
      'plan strength session without template',
    );
  });
});

describe('REQ-F05-5 / AC-F05-7 / AC-F05-8 — planWeekSchema', () => {
  it('is a strict 6-key object', () => {
    expect(Object.keys(planWeekSchema.shape).sort()).toEqual([...PLAN_WEEK_KEYS]);
  });

  it('accepts the four phases and rejects anything else on phase', () => {
    for (const phase of PHASES) {
      expectAccepts(planWeekSchema, planWeek({ phase }), `phase ${phase}`);
    }
    for (const phase of ['recovery', 'BASE', 'tapering', '', null, 1, 'base ']) {
      expectIssueAtPath(
        planWeekSchema,
        planWeek({ phase }),
        'phase',
        `phase ${JSON.stringify(phase)}`,
      );
    }
  });

  it('accepts exactly the four documented phase names (set equality)', () => {
    const accepted = PHASES.filter(
      (phase) => planWeekSchema.safeParse(planWeek({ phase })).success,
    );
    expect(accepted.sort()).toEqual(['base', 'build', 'peak', 'taper']);
  });

  it('rejects a missing isRecovery and a non-boolean value', () => {
    expectIssueAtPath(
      planWeekSchema,
      withoutPath(planWeek(), 'isRecovery'),
      'isRecovery',
      'missing isRecovery',
    );
    for (const isRecovery of ['false', 0, null]) {
      expectIssueAtPath(
        planWeekSchema,
        planWeek({ isRecovery }),
        'isRecovery',
        `isRecovery ${JSON.stringify(isRecovery)}`,
      );
    }
  });

  it('accepts plannedKm 0 and 500 and rejects the neighbours', () => {
    expectAccepts(planWeekSchema, planWeek({ plannedKm: 0 }), 'plannedKm 0');
    expectAccepts(planWeekSchema, planWeek({ plannedKm: 500 }), 'plannedKm 500');
    for (const plannedKm of [-1, -0.5, 500.01, Number.NaN, '22', null]) {
      expectIssueAtPath(
        planWeekSchema,
        planWeek({ plannedKm }),
        'plannedKm',
        `plannedKm ${String(plannedKm)}`,
      );
    }
  });

  it('accepts 1 and 14 sessions and rejects 0 and 15', () => {
    expectAccepts(planWeekSchema, planWeek({ sessions: [qualitySession()] }), '1 session');
    const fourteen = Array.from({ length: 14 }, () => qualitySession());
    expectAccepts(planWeekSchema, planWeek({ sessions: fourteen }), '14 sessions');
    expectIssueAtPath(planWeekSchema, planWeek({ sessions: [] }), 'sessions', '0 sessions');
    expectIssueAtPath(
      planWeekSchema,
      planWeek({ sessions: [...fourteen, qualitySession()] }),
      'sessions',
      '15 sessions',
    );
  });

  it('accepts weekNo 1 and 104 and rejects 0 and 105', () => {
    expectAccepts(planWeekSchema, planWeek({ weekNo: 1 }), 'weekNo 1');
    expectAccepts(planWeekSchema, planWeek({ weekNo: 104 }), 'weekNo 104');
    for (const weekNo of [0, 105, 1.5]) {
      expectIssueAtPath(planWeekSchema, planWeek({ weekNo }), 'weekNo', `weekNo ${weekNo}`);
    }
  });

  it('rejects a malformed startDate and reports nested session failures', () => {
    for (const startDate of ['2026-12-7', '2026-02-30', '2026-12-07T00:00:00.000Z', '']) {
      expectIssueAtPath(
        planWeekSchema,
        planWeek({ startDate }),
        'startDate',
        `startDate ${startDate}`,
      );
    }
    expectIssueAtPath(
      planWeekSchema,
      planWeek({ sessions: [qualitySession({ weekNo: 0 })] }),
      'sessions.0.weekNo',
      'nested weekNo',
    );
    expectIssueAtPath(
      planWeekSchema,
      planWeek({ sessions: [qualitySession({ slot: 'easy' })] }),
      'sessions.0.slot',
      'nested slot',
    );
  });

  it('rejects unknown keys on the week root and on a nested session', () => {
    expectUnrecognizedKey(planWeekSchema, { ...planWeek(), extra: 1 }, 'extra', '', 'week + extra');
    expectUnrecognizedKey(
      planWeekSchema,
      planWeek({ sessions: [{ ...qualitySession(), extra: 1 }] }),
      'extra',
      'sessions.0',
      'week session + extra',
    );
  });

  it('rejects non-object input without throwing', () => {
    for (const value of [null, undefined, {}, [], 42, 'week']) {
      const result = planWeekSchema.safeParse(value);
      expect(result.success, `planWeek ${String(value)}`).toBe(false);
    }
  });
});

describe('REQ-F05-6 / AC-F05-7 — planSchema', () => {
  it('is a strict 9-key object (5 envelope fields + templateId, version, inputHash, weeks)', () => {
    expect(Object.keys(planSchema.shape).sort()).toEqual([...PLAN_KEYS]);
    for (const envelopeKey of ['id', 'schemaVersion', 'createdAt', 'updatedAt', 'deletedAt']) {
      expect(envelopeKey in planSchema.shape, envelopeKey).toBe(true);
    }
  });

  it('accepts a two-week plan with quality, long and strength sessions unchanged', () => {
    const value = plan();
    const result = planSchema.safeParse(value);
    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }
    expect(stableStringify(result.data)).toBe(stableStringify(value));
    const weeks = (
      result.data as { weeks: Array<{ sessions: Array<{ slot: string; id: string }> }> }
    ).weeks;
    expect(weeks).toHaveLength(2);
    const slots = weeks[0].sessions.map((session) => session.slot);
    expect(slots).toEqual(['quality', 'long', 'strength']);
    for (const week of weeks) {
      expect(week.sessions).toHaveLength(3);
      for (const session of week.sessions) {
        expect(ULID_PATTERN.test(session.id), session.id).toBe(true);
      }
    }
  });

  it('accepts version 1 and larger integers, and rejects 0, negatives and fractions', () => {
    expectAccepts(planSchema, plan({ version: 1 }), 'version 1');
    expectAccepts(planSchema, plan({ version: 12 }), 'version 12');
    for (const version of [0, -1, 1.5, Number.NaN, '1', null]) {
      expectIssueAtPath(planSchema, plan({ version }), 'version', `version ${String(version)}`);
    }
  });

  it('accepts templateId 1..100 and inputHash 1..128, and rejects the neighbours', () => {
    expectAccepts(planSchema, plan({ templateId: 'x', inputHash: 'y' }), 'minimal ids');
    expectAccepts(
      planSchema,
      plan({ templateId: longString(100), inputHash: longString(128) }),
      'max ids',
    );
    for (const templateId of ['', longString(101)]) {
      expectIssueAtPath(
        planSchema,
        plan({ templateId }),
        'templateId',
        `templateId ${templateId.length} chars`,
      );
    }
    for (const inputHash of ['', longString(129)]) {
      expectIssueAtPath(
        planSchema,
        plan({ inputHash }),
        'inputHash',
        `inputHash ${inputHash.length} chars`,
      );
    }
  });

  it('accepts 1 and 104 weeks and rejects 0 and 105', () => {
    expectAccepts(planSchema, plan({ weeks: [planWeek()] }), '1 week');
    const hundredFour = Array.from({ length: 104 }, (_value, index) =>
      planWeek({ weekNo: index + 1 }),
    );
    expectAccepts(planSchema, plan({ weeks: hundredFour }), '104 weeks');
    expectIssueAtPath(planSchema, plan({ weeks: [] }), 'weeks', '0 weeks');
    expectIssueAtPath(
      planSchema,
      plan({ weeks: [...hundredFour, planWeek({ weekNo: 104 })] }),
      'weeks',
      '105 weeks',
    );
  });

  it('rejects every missing envelope field on its own path', () => {
    for (const field of ['id', 'schemaVersion', 'createdAt', 'updatedAt', 'deletedAt']) {
      expectIssueAtPath(planSchema, withoutPath(plan(), field), field, `missing ${field}`);
    }
  });

  it('rejects a schemaVersion mismatch and an undefined deletedAt', () => {
    expectIssueAtPath(planSchema, plan({ schemaVersion: 2 }), 'schemaVersion', 'schemaVersion 2');
    const issues = issuesOf(planSchema, { ...plan(), deletedAt: undefined }, 'deletedAt undefined');
    expect(issues.some((issue) => issue.path.join('.') === 'deletedAt')).toBe(true);
  });

  it('accepts a tombstoned plan (deletedAt set)', () => {
    expectAccepts(planSchema, plan({ deletedAt: '2026-12-20T00:00:00.000Z' }), 'tombstoned plan');
  });

  it('rejects unknown keys at every plan level', () => {
    const levels: Array<{ label: string; parentPath: string; value: (key: string) => unknown }> = [
      { label: 'plan root', parentPath: '', value: (key) => ({ ...plan(), [key]: 1 }) },
      {
        label: 'weeks.0',
        parentPath: 'weeks.0',
        value: (key) => withPath(plan(), `weeks.0.${key}`, 1),
      },
      {
        label: 'weeks.0.sessions.0',
        parentPath: 'weeks.0.sessions.0',
        value: (key) => withPath(plan(), `weeks.0.sessions.0.${key}`, 1),
      },
      {
        label: 'weeks.0.sessions.0.targets.0',
        parentPath: 'weeks.0.sessions.0.targets.0',
        value: (key) => withPath(plan(), `weeks.0.sessions.0.targets.0.${key}`, 1),
      },
    ];

    for (const { parentPath, value, label } of levels) {
      expectUnrecognizedKey(planSchema, value('unexpectedKey'), 'unexpectedKey', parentPath, label);
    }
  });

  it('stores no session status and no planner warnings (REQ-F05-6)', () => {
    for (const key of ['status', 'warnings', 'done', 'missed', 'diff']) {
      expectUnrecognizedKey(
        planSchema,
        { ...plan(), [key]: key === 'warnings' ? [] : null },
        key,
        '',
        `plan + ${key}`,
      );
    }
    expectUnrecognizedKey(
      planSchema,
      plan({ weeks: [planWeek({ sessions: [{ ...qualitySession(), done: true }] })] }),
      'done',
      'weeks.0.sessions.0',
      'session status on a planned session',
    );
  });

  it('reports nested week failures on the full path', () => {
    expectIssueAtPath(
      planSchema,
      withPath(plan(), 'weeks.0.phase', 'recovery'),
      'weeks.0.phase',
      'nested phase',
    );
    expectIssueAtPath(
      planSchema,
      withPath(plan(), 'weeks.0.plannedKm', -1),
      'weeks.0.plannedKm',
      'nested plannedKm',
    );
  });

  it('rejects non-object input without throwing on every F05 schema', () => {
    for (const schema of [planSchema, planWeekSchema, plannedSessionSchema, plannedTargetSchema]) {
      for (const value of [null, undefined, {}, [], 42, 'x', true]) {
        const result = schema.safeParse(value);
        expect(result.success, `${String(value)}`).toBe(false);
      }
    }
  });

  it('reports every failing field of a multi-error plan in one pass', () => {
    const broken = withPath(
      withPath(plan({ version: 0, templateId: '', inputHash: '' }), 'weeks', [planWeek()]),
      'weeks.0.phase',
      'nope',
    );
    const paths = rejectPaths(planSchema, broken, 'multi-error plan');
    expect(paths).toEqual(
      expect.arrayContaining(['version', 'templateId', 'inputHash', 'weeks.0.phase']),
    );
    for (const issue of issuesOf(planSchema, broken, 'multi-error plan')) {
      expect(issue.message.trim().length).toBeGreaterThan(0);
    }
  });
});

describe('AC-F05-8 — enums are exact and share one definition', () => {
  it('PlannedSession.slot accepts exactly quality, long, strength', () => {
    const accepted = PLANNED_SLOTS.filter(
      (slot) =>
        plannedSessionSchema.safeParse(
          slot === 'strength'
            ? strengthSession({ slot })
            : qualitySession({ slot, strengthTemplate: null }),
        ).success,
    );
    expect(accepted.sort()).toEqual(['long', 'quality', 'strength']);
    for (const slot of ['easy', 'recovery', 'quality ', 'Strength']) {
      expect(plannedSessionSchema.safeParse(qualitySession({ slot })).success, slot).toBe(false);
    }
  });

  it('PlanWeek.phase accepts exactly base, build, peak, taper', () => {
    const accepted = PHASES.filter(
      (phase) => planWeekSchema.safeParse(planWeek({ phase })).success,
    );
    expect(accepted.sort()).toEqual(['base', 'build', 'peak', 'taper']);
  });

  it('reuses the F04 strength template schema (D/a/AB rejected, A/B/C accepted)', () => {
    for (const strengthTemplate of ['A', 'B', 'C']) {
      expectAccepts(
        plannedSessionSchema,
        strengthSession({ strengthTemplate }),
        `template ${strengthTemplate}`,
      );
    }
    for (const strengthTemplate of ['D', 'a', 'AB']) {
      expect(
        plannedSessionSchema.safeParse(strengthSession({ strengthTemplate })).success,
        strengthTemplate,
      ).toBe(false);
    }
  });
});

describe('security — plan strings stay inert data', () => {
  it.each(PAYLOADS)('accepts %s verbatim in kind, title and templateSessionId', (payload) => {
    for (const path of ['kind', 'title', 'templateSessionId'] as const) {
      const base = path === 'templateSessionId' ? qualitySession() : longSession();
      const value = { ...base, [path]: payload };
      const result = plannedSessionSchema.safeParse(value);
      expect(result.success, `${path} accepts the payload`).toBe(true);
      if (result.success) {
        expect(stableStringify(result.data)).toBe(stableStringify(value));
      }
    }
  });

  it('accepts eval-like payloads in plan templateId and inputHash too', () => {
    for (const payload of PAYLOADS) {
      const value = plan({ templateId: payload, inputHash: payload });
      const result = planSchema.safeParse(value);
      expect(result.success, payload).toBe(true);
      if (result.success) {
        expect(stableStringify(result.data)).toBe(stableStringify(value));
      }
    }
  });

  it('never mutates its input when validating a plan', () => {
    const value = plan();
    const snapshot = JSON.stringify(value);
    const result = planSchema.safeParse(value);
    expect(result.success).toBe(true);
    expect(JSON.stringify(value)).toBe(snapshot);
  });

  it('keeps the envelope identical to the F01 record envelope', () => {
    const parsed = planSchema.safeParse(plan());
    expect(parsed.success).toBe(true);
    if (!parsed.success) {
      return;
    }
    const data = parsed.data as Record<string, unknown>;
    for (const [key, value] of Object.entries(envelope())) {
      expect(data[key], key).toEqual(value);
    }
  });
});
