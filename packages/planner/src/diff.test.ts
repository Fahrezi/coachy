import { describe, expect, it } from 'vitest';

import type { Plan, PlannedSession, PlannedTarget, PlanWeek } from '@coach/shared';

import { diffPlans } from './diff';
import type { PlanDiff, SessionDiff, WeekDiff } from './diff';

/**
 * The F06 diff suite (REQ-F06-1, REQ-F06-2, AC-F06-1, AC-F06-2, AC-F06-10).
 *
 * Fixtures are hand-built `Plan` objects so every difference under test is exactly one field: the
 * comparison is the unit under test, not the generator.
 */

/** A canonical 26-character ULID (`[0-7]` + Crockford base32) from one index. */
function ulid(index: number): string {
  return `01JGZ0R6T9${String(index).padStart(16, '0')}`;
}

function target(label: string, paceSecPerKm: number | null): PlannedTarget {
  return { label, paceSecPerKm };
}

/** One run session, overridable field by field. */
function makeSession(overrides: Partial<PlannedSession> = {}): PlannedSession {
  return {
    id: ulid(1),
    weekNo: 1,
    day: 'sat',
    date: '2026-11-28',
    slot: 'quality',
    kind: 'quality',
    title: 'quality 6 km',
    plannedDistanceM: 6_000,
    targets: [target('threshold+5s', 387)],
    strengthTemplate: null,
    templateSessionId: 'q-base-tempo',
    ...overrides,
  };
}

/** A strength session: slot strength, template A, 0 m, no targets. */
function makeStrength(overrides: Partial<PlannedSession> = {}): PlannedSession {
  return makeSession({
    id: ulid(9),
    day: 'mon',
    date: '2026-11-23',
    slot: 'strength',
    kind: 'strength',
    title: 'Strength A',
    plannedDistanceM: 0,
    targets: [],
    strengthTemplate: 'A',
    templateSessionId: null,
    ...overrides,
  });
}

function makeWeek(overrides: Partial<PlanWeek> = {}): PlanWeek {
  return {
    weekNo: 1,
    phase: 'base',
    startDate: '2026-11-23',
    plannedKm: 19,
    isRecovery: false,
    sessions: [
      makeSession(),
      makeSession({
        id: ulid(2),
        day: 'sun',
        date: '2026-11-29',
        slot: 'long',
        kind: 'long',
        title: 'long 13 km',
        plannedDistanceM: 13_000,
        targets: [target('easy_slow', 526)],
        templateSessionId: 'l-easy',
      }),
      makeStrength(),
    ],
    ...overrides,
  };
}

function makePlan(overrides: Partial<Plan> = {}): Plan {
  return {
    id: ulid(99),
    schemaVersion: 1,
    createdAt: '2026-11-23T00:00:00.000Z',
    updatedAt: '2026-11-23T00:00:00.000Z',
    deletedAt: null,
    templateId: 'fixture-v1',
    version: 1,
    inputHash: 'fnv1a32:00000000',
    weeks: [
      makeWeek(),
      makeWeek({
        weekNo: 2,
        phase: 'build',
        startDate: '2026-11-30',
        plannedKm: 20,
        sessions: [
          makeSession({
            id: ulid(3),
            weekNo: 2,
            date: '2026-12-05',
            targets: [target('marathon', 378)],
          }),
          makeSession({
            id: ulid(4),
            weekNo: 2,
            day: 'sun',
            date: '2026-12-06',
            slot: 'long',
            kind: 'long',
            title: 'long 14 km',
            plannedDistanceM: 14_000,
            targets: [target('easy_slow', 526)],
            templateSessionId: 'l-build-easy',
          }),
        ],
      }),
    ],
    ...overrides,
  };
}

/** The exact JSON of a plan, for the non-mutation assertions. */
function byteSnapshot(plan: Plan): string {
  return JSON.stringify(plan);
}

function sessionDiffOf(diff: PlanDiff, sessionId: string): SessionDiff {
  for (const week of diff.changedWeeks) {
    for (const session of week.sessions) {
      if (session.sessionId === sessionId) {
        return session;
      }
    }
  }
  throw new Error(`no session diff for ${sessionId}`);
}

function weekDiffOf(diff: PlanDiff, weekNo: number): WeekDiff {
  const week = diff.changedWeeks.find((candidate) => candidate.weekNo === weekNo);
  if (week === undefined) {
    throw new Error(`no week diff for week ${weekNo}`);
  }
  return week;
}

describe('diffPlans — identical plans (AC-F06-1)', () => {
  it('reports an identical plan against itself with no changed week', () => {
    const plan = makePlan();

    const diff = diffPlans(plan, plan);

    expect(diff.identical).toBe(true);
    expect(diff.changedWeeks).toEqual([]);
  });

  it('reports two deep-equal plans as identical', () => {
    const diff = diffPlans(makePlan(), makePlan());

    expect(diff.identical).toBe(true);
    expect(diff.changedWeeks).toHaveLength(0);
  });

  it('never lists an unchanged week beside a changed one', () => {
    const before = makePlan();
    const after = makePlan();
    after.weeks[1] = makeWeek({
      weekNo: 2,
      phase: 'build',
      startDate: '2026-11-30',
      plannedKm: 20,
      sessions: [makeSession({ id: ulid(3), weekNo: 2, date: '2026-12-05' })],
    });

    const diff = diffPlans(before, after);

    expect(diff.identical).toBe(false);
    expect(diff.changedWeeks.map((week) => week.weekNo)).toEqual([2]);
  });
});

describe('diffPlans — session-level changes (REQ-F06-1, AC-F06-1)', () => {
  it('reports a changed pace as one changed session with the targets field', () => {
    const before = makePlan();
    const after = makePlan();
    after.weeks[0].sessions[0] = makeSession({ targets: [target('threshold+5s', 380)] });

    const diff = diffPlans(before, after);

    expect(diff.identical).toBe(false);
    expect(diff.changedWeeks).toHaveLength(1);

    const week = weekDiffOf(diff, 1);
    expect(week.change).toBe('changed');
    expect(week.changedFields).toEqual([]);
    expect(week.startDate).toBe('2026-11-23');
    expect(week.sessions).toHaveLength(1);

    const session = sessionDiffOf(diff, ulid(1));
    expect(session.change).toBe('changed');
    expect(session.changedFields).toEqual(['targets']);
    expect(session.day).toBe('sat');
    expect(session.before?.targets).toEqual([target('threshold+5s', 387)]);
    expect(session.after?.targets).toEqual([target('threshold+5s', 380)]);
    expect(session.before?.targets).not.toBe(after.weeks[0].sessions[0].targets);
  });

  it('reports a changed distance and a changed title in canonical field order', () => {
    const before = makePlan();
    const after = makePlan();
    after.weeks[0].sessions[0] = makeSession({ plannedDistanceM: 7_000, title: 'quality 7 km' });

    const session = sessionDiffOf(diffPlans(before, after), ulid(1));

    expect(session.changedFields).toEqual(['title', 'plannedDistanceM']);
  });

  it('reports a changed date, kind and strength template', () => {
    const before = makePlan();
    const after = makePlan();
    after.weeks[0].sessions[0] = makeSession({ date: '2026-11-29' });
    after.weeks[0].sessions[2] = makeStrength({ strengthTemplate: 'B', kind: 'strengthB' });

    const diff = diffPlans(before, after);

    expect(sessionDiffOf(diff, ulid(1)).changedFields).toEqual(['date']);
    expect(sessionDiffOf(diff, ulid(9)).changedFields).toEqual(['kind', 'strengthTemplate']);
  });

  it('reports a targets length change as the targets field', () => {
    const before = makePlan();
    const after = makePlan();
    after.weeks[0].sessions[0] = makeSession({
      targets: [target('threshold+5s', 387), target('easy_fast', 500)],
    });

    expect(sessionDiffOf(diffPlans(before, after), ulid(1)).changedFields).toEqual(['targets']);
  });

  it('reports a session present on one side only as added or removed', () => {
    const before = makePlan();
    const after = makePlan();
    const added = makeSession({ id: ulid(7), day: 'thu', date: '2026-11-26', slot: 'quality' });
    after.weeks[0].sessions.push(added);

    const addedDiff = sessionDiffOf(diffPlans(before, after), ulid(7));
    expect(addedDiff.change).toBe('added');
    expect(addedDiff.changedFields).toEqual([]);
    expect(addedDiff.before).toBeNull();
    expect(addedDiff.after?.id).toBe(ulid(7));

    const removedDiff = sessionDiffOf(diffPlans(after, before), ulid(7));
    expect(removedDiff.change).toBe('removed');
    expect(removedDiff.changedFields).toEqual([]);
    expect(removedDiff.after).toBeNull();
    expect(removedDiff.before?.id).toBe(ulid(7));
  });

  it('treats a session that moved to another day as one removal plus one addition', () => {
    const before = makePlan();
    const after = makePlan();
    after.weeks[0].sessions[0] = makeSession({ day: 'thu', date: '2026-11-26' });

    const week = weekDiffOf(diffPlans(before, after), 1);

    expect(week.change).toBe('changed');
    expect(week.changedFields).toEqual([]);
    expect(week.sessions.map((session) => session.change)).toEqual(['removed', 'added']);
  });

  it('leaves a session with no targets untouched when its week changes elsewhere', () => {
    const before = makePlan();
    const after = makePlan();
    after.weeks[0].sessions[0] = makeSession({ plannedDistanceM: 6_100 });

    const week = weekDiffOf(diffPlans(before, after), 1);

    expect(week.sessions).toHaveLength(1);
    expect(week.sessions[0].sessionId).toBe(ulid(1));
  });
});

describe('diffPlans — week-level changes (REQ-F06-2, AC-F06-1)', () => {
  it('reports a changed phase as a week change with no session change', () => {
    const before = makePlan();
    const after = makePlan();
    after.weeks[0] = makeWeek({ phase: 'build' });

    const week = weekDiffOf(diffPlans(before, after), 1);

    expect(week.change).toBe('changed');
    expect(week.changedFields).toEqual(['phase']);
    expect(week.sessions).toEqual([]);
    expect(week.before?.phase).toBe('base');
    expect(week.after?.phase).toBe('build');
  });

  it('reports every changed week field in canonical order', () => {
    const before = makePlan();
    const after = makePlan();
    after.weeks[0] = makeWeek({
      phase: 'peak',
      startDate: '2026-11-22',
      plannedKm: 21.5,
      isRecovery: true,
    });

    const week = weekDiffOf(diffPlans(before, after), 1);

    expect(week.changedFields).toEqual(['phase', 'startDate', 'plannedKm', 'isRecovery']);
    expect(week.startDate).toBe('2026-11-22');
  });

  it('reports an added and a removed week with the correct null side', () => {
    const before = makePlan();
    const after = makePlan({
      weeks: [before.weeks[0], before.weeks[1], makeWeek({ weekNo: 3, startDate: '2026-12-07' })],
    });

    const added = weekDiffOf(diffPlans(before, after), 3);
    expect(added.change).toBe('added');
    expect(added.changedFields).toEqual([]);
    expect(added.before).toBeNull();
    expect(added.after?.weekNo).toBe(3);
    expect(added.sessions.map((session) => session.change)).toEqual(['added', 'added', 'added']);

    const removed = weekDiffOf(diffPlans(after, before), 3);
    expect(removed.change).toBe('removed');
    expect(removed.changedFields).toEqual([]);
    expect(removed.after).toBeNull();
    expect(removed.before?.weekNo).toBe(3);
  });
});

describe('diffPlans — order and determinism (REQ-F06-1, AC-F06-2)', () => {
  it('sorts weeks by weekNo and sessions by (day, slot, id)', () => {
    const before = makePlan();
    const after = makePlan({
      weeks: [
        makeWeek({ weekNo: 11, startDate: '2026-12-07' }),
        makeWeek({ weekNo: 3, startDate: '2026-12-14' }),
        before.weeks[0],
      ],
    });

    const diff = diffPlans(before, after);

    expect(diff.changedWeeks.map((week) => week.weekNo)).toEqual([2, 3, 11]);

    const addedWeek = weekDiffOf(diff, 3);
    // `mon` strength before `sat` quality before `sun` long (string order of the day ids).
    expect(addedWeek.sessions.map((session) => session.day)).toEqual(['mon', 'sat', 'sun']);
    expect(addedWeek.sessions.map((session) => session.sessionId)).toEqual([
      ulid(9),
      ulid(1),
      ulid(2),
    ]);
  });

  it('is deterministic across calls and across an equal copy of the right side', () => {
    const before = makePlan();
    const after = makePlan();
    after.weeks[0].sessions[0] = makeSession({ targets: [target('threshold+5s', 380)] });

    const first = diffPlans(before, after);
    const second = diffPlans(before, after);
    const third = diffPlans(
      before,
      makePlan({
        weeks: [after.weeks[0], after.weeks[1]],
      }),
    );

    expect(first).toEqual(second);
    expect(JSON.stringify(first)).toBe(JSON.stringify(second));
    expect(JSON.stringify(first)).toBe(JSON.stringify(third));
  });
});

describe('diffPlans — purity and deep copies (AC-F06-2)', () => {
  it('never mutates either input', () => {
    const before = makePlan();
    const after = makePlan();
    after.weeks[0] = makeWeek({ phase: 'peak', plannedKm: 22 });
    after.weeks[0].sessions[0] = makeSession({ targets: [target('threshold+5s', 380)] });
    const beforeSnapshot = byteSnapshot(before);
    const afterSnapshot = byteSnapshot(after);

    const diff = diffPlans(before, after);
    expect(weekDiffOf(diff, 1).change).toBe('changed');
    expect(byteSnapshot(before)).toBe(beforeSnapshot);
    expect(byteSnapshot(after)).toBe(afterSnapshot);
  });

  it('hands out deep copies, so mutating the diff never reaches a plan', () => {
    const before = makePlan();
    const after = makePlan();
    after.weeks[0].sessions[0] = makeSession({ targets: [target('threshold+5s', 380)] });
    const beforeSnapshot = byteSnapshot(before);
    const afterSnapshot = byteSnapshot(after);

    const week = weekDiffOf(diffPlans(before, after), 1);
    const afterWeek = week.after;
    const beforeWeek = week.before;
    if (afterWeek === null || beforeWeek === null) {
      throw new Error('a changed week must carry both sides');
    }

    afterWeek.sessions[0].targets[0].label = 'mutated';
    afterWeek.sessions[0].title = 'mutated';
    beforeWeek.sessions[0].targets[0].label = 'mutated';
    afterWeek.sessions.pop();
    beforeWeek.plannedKm = 999;

    expect(week.after?.sessions[0].targets[0].label).toBe('mutated');
    expect(byteSnapshot(before)).toBe(beforeSnapshot);
    expect(byteSnapshot(after)).toBe(afterSnapshot);
    expect(after.weeks[0].sessions[0].title).toBe('quality 6 km');
  });

  it('never returns an input object by reference', () => {
    const before = makePlan();
    const after = makePlan({ weeks: [makeWeek({ phase: 'peak' })] });

    const week = weekDiffOf(diffPlans(before, after), 1);

    expect(week.after).not.toBe(after.weeks[0]);
    expect(week.before).not.toBe(before.weeks[0]);
    expect(week.after?.sessions[0]).not.toBe(after.weeks[0].sessions[0]);
    expect(week.before?.sessions[0].targets[0]).not.toBe(before.weeks[0].sessions[0].targets[0]);
  });
});

describe('diffPlans — fail-closed arguments (B-03-06)', () => {
  const cases: ReadonlyArray<readonly [string, unknown]> = [
    ['null', null],
    ['undefined', undefined],
    ['an array', []],
    ['a string', 'plan'],
    ['a number', 7],
    ['a symbol', Symbol('plan')],
    ['a missing weeks array', { id: 'x' }],
    ['a week without sessions', { weeks: [{ weekNo: 1 }] }],
  ];

  it.each(cases)('rejects a plan argument that is %s with a RangeError', (_label, value) => {
    const plan = makePlan();

    expect(() => diffPlans(value as Plan, plan)).toThrow(RangeError);
    expect(() => diffPlans(plan, value as Plan)).toThrow(RangeError);
  });

  it('names the argument and never surfaces a TypeError', () => {
    let caught: unknown;
    try {
      // A deliberate double assertion: the point of the test is a hostile cast the types forbid
      // (REQ-F06-9 / B-03-06), so the bad value must reach the function unchanged.
      diffPlans(null as unknown as Plan, makePlan());
    } catch (error: unknown) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(RangeError);
    expect((caught as Error).name).toBe('RangeError');
    expect((caught as Error).message).toContain('Expected a to be a Plan object');
    expect((caught as Error).message).toContain('null');

    let second: unknown;
    try {
      diffPlans(makePlan(), { weeks: 'nope' } as unknown as Plan);
    } catch (error: unknown) {
      second = error;
    }
    expect(second).toBeInstanceOf(RangeError);
    expect((second as Error).message).toContain('Expected b.weeks to be an array of plan weeks');
    expect((second as Error).message).toContain('a string "nope"');
  });
});
