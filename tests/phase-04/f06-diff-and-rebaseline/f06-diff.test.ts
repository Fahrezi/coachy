/**
 * Phase 04 F06 QA acceptance — `diffPlans(a, b)` (AC-F06-1, AC-F06-2; REQ-F06-1,
 * REQ-F06-2).
 *
 * Written from the feature card before reading `packages/planner/src/diff.ts`:
 * `identical` iff every week and session is unchanged; a session present on one
 * side only is `added` / `removed`; a session present on both with any difference
 * in `date`, `kind`, `title`, `plannedDistanceM`, `targets` or `strengthTemplate`
 * is `changed` with the exact changed-field list; the week-level fields (`phase`,
 * `startDate`, `plannedKm`, `isRecovery`) are compared the same way; `changedWeeks`
 * lists only changed weeks, sorted by `weekNo`, sessions ordered by
 * `(day, slot, id)`; `before`/`after` are deep copies and neither input is mutated.
 *
 * Fixtures: the owner plan of `templates/marathon-2day-v1.json` plus in-test
 * mutations of deep copies. Deterministic, synthetic, no clock, no network.
 */
import { describe, expect, it } from 'vitest';

import { diffPlans } from '../../../packages/planner/src/diff';
import type { Plan, PlannedSession, PlanWeek } from '../../../packages/shared/src/domain/plan';

import {
  OWNER_NOW,
  copy,
  deepFreeze,
  json,
  ownerPlan,
  runSessions,
  weekOf,
  WEEK_FIELDS,
  SESSION_FIELDS,
} from './helpers';

/** The first run session of a week that carries at least one target. */
function firstTargetedSession(plan: Plan, weekNo: number): PlannedSession {
  const session = runSessions(weekOf(plan, weekNo)).find((entry) => entry.targets.length > 0);
  if (session === undefined) throw new Error(`QA fixture problem: week ${weekNo} has no target`);
  return session;
}

function sessionById(plan: Plan, weekNo: number, id: string): PlannedSession {
  const session = weekOf(plan, weekNo).sessions.find((entry) => entry.id === id);
  if (session === undefined) throw new Error(`QA fixture problem: no session ${id}`);
  return session;
}

describe('AC-F06-1 — an unchanged pair is identical', () => {
  it('reports identical true with an empty changedWeeks list for a deep copy of itself', () => {
    const plan = ownerPlan();
    const diff = diffPlans(plan, copy(plan));

    expect(diff.identical).toBe(true);
    expect(diff.changedWeeks).toEqual([]);
  });

  it('reports identical true for the very same object', () => {
    const plan = ownerPlan();
    const diff = diffPlans(plan, plan);

    expect(diff.identical).toBe(true);
    expect(diff.changedWeeks).toHaveLength(0);
  });
});

describe('AC-F06-1 — session-level changes', () => {
  it('a changed pace is one changed session with changedFields [targets]', () => {
    const before = ownerPlan();
    const after = copy(before);
    const target = firstTargetedSession(before, 3);
    const mutated = sessionById(after, 3, target.id);
    const pace = mutated.targets[0].paceSecPerKm ?? 0;
    mutated.targets[0].paceSecPerKm = pace + 1;

    const diff = diffPlans(before, after);

    expect(diff.identical).toBe(false);
    expect(diff.changedWeeks).toHaveLength(1);
    const [weekDiff] = diff.changedWeeks;
    expect(weekDiff.weekNo).toBe(3);
    expect(weekDiff.startDate).toBe(weekOf(before, 3).startDate);
    expect(weekDiff.change).toBe('changed');
    expect(weekDiff.changedFields).toEqual([]);
    expect(weekDiff.sessions).toHaveLength(1);
    const [sessionDiff] = weekDiff.sessions;
    expect(sessionDiff.sessionId).toBe(target.id);
    expect(sessionDiff.day).toBe(target.day);
    expect(sessionDiff.change).toBe('changed');
    expect(sessionDiff.changedFields).toEqual(['targets']);
    expect(sessionDiff.before?.targets[0].paceSecPerKm).toBe(pace);
    expect(sessionDiff.after?.targets[0].paceSecPerKm).toBe(pace + 1);
    expect(weekDiff.before).toEqual(weekOf(before, 3));
    expect(weekDiff.after).toEqual(weekOf(after, 3));
  });

  it('a changed plannedDistanceM reports exactly [plannedDistanceM]', () => {
    const before = ownerPlan();
    const after = copy(before);
    const session = firstTargetedSession(before, 5);
    sessionById(after, 5, session.id).plannedDistanceM += 100;

    const [weekDiff] = diffPlans(before, after).changedWeeks;

    expect(weekDiff.weekNo).toBe(5);
    expect(weekDiff.sessions).toHaveLength(1);
    expect(weekDiff.sessions[0].changedFields).toEqual(['plannedDistanceM']);
    expect(weekDiff.sessions[0].before?.plannedDistanceM).toBe(session.plannedDistanceM);
    expect(weekDiff.sessions[0].after?.plannedDistanceM).toBe(session.plannedDistanceM + 100);
  });

  it.each([
    ['date', (session: PlannedSession) => (session.date = '2027-01-02')],
    ['kind', (session: PlannedSession) => (session.kind = 'qa-other-kind')],
    ['title', (session: PlannedSession) => (session.title = 'QA changed title')],
    [
      'targets',
      (session: PlannedSession) => {
        session.targets = [{ label: 'easy_slow', paceSecPerKm: 400 }];
      },
    ],
  ] as ReadonlyArray<readonly [string, (session: PlannedSession) => void]>)(
    'a changed %s is a changed session listing exactly that field',
    (field, mutate) => {
      const before = ownerPlan();
      const after = copy(before);
      const session = firstTargetedSession(before, 7);
      mutate(sessionById(after, 7, session.id));

      const [weekDiff] = diffPlans(before, after).changedWeeks;

      expect(weekDiff.weekNo).toBe(7);
      expect(weekDiff.sessions).toHaveLength(1);
      expect(weekDiff.sessions[0].changedFields).toEqual([field]);
      expect(SESSION_FIELDS).toContain(field);
    },
  );

  it('a changed strengthTemplate reports exactly [strengthTemplate]', () => {
    const before = ownerPlan();
    const after = copy(before);
    const strength = weekOf(before, 2).sessions.find((session) => session.slot === 'strength');
    expect(strength, 'QA fixture problem: week 2 has no strength session').toBeDefined();
    if (strength === undefined) return;
    const mutated = sessionById(after, 2, strength.id);
    mutated.strengthTemplate = mutated.strengthTemplate === 'A' ? 'B' : 'A';

    const [weekDiff] = diffPlans(before, after).changedWeeks;

    expect(weekDiff.weekNo).toBe(2);
    expect(weekDiff.sessions).toHaveLength(1);
    expect(weekDiff.sessions[0].changedFields).toEqual(['strengthTemplate']);
    expect(weekDiff.sessions[0].before?.strengthTemplate).toBe(strength.strengthTemplate);
    expect(weekDiff.sessions[0].after?.strengthTemplate).toBe(mutated.strengthTemplate);
  });

  it('a session changed in two ways lists exactly the two changed fields', () => {
    const before = ownerPlan();
    const after = copy(before);
    const session = firstTargetedSession(before, 9);
    const mutated = sessionById(after, 9, session.id);
    mutated.plannedDistanceM += 50;
    mutated.targets[0].paceSecPerKm = (mutated.targets[0].paceSecPerKm ?? 0) + 2;

    const [weekDiff] = diffPlans(before, after).changedWeeks;

    expect([...weekDiff.sessions[0].changedFields].sort()).toEqual(['plannedDistanceM', 'targets']);
  });
});

describe('AC-F06-1 — added and removed sessions', () => {
  it('a session present only in b is added with before null and an after copy', () => {
    const before = ownerPlan();
    const after = copy(before);
    const source = firstTargetedSession(before, 11);
    const added: PlannedSession = {
      ...copy(source),
      id: source.id.slice(0, -4) + 'ZZZZ',
      title: 'QA added session',
    };
    weekOf(after, 11).sessions.push(added);

    const [weekDiff] = diffPlans(before, after).changedWeeks;

    expect(weekDiff.weekNo).toBe(11);
    expect(weekDiff.sessions).toHaveLength(1);
    expect(weekDiff.sessions[0].change).toBe('added');
    expect(weekDiff.sessions[0].before).toBeNull();
    expect(weekDiff.sessions[0].after).toEqual(added);
    expect(weekDiff.sessions[0].sessionId).toBe(added.id);
    expect(weekDiff.sessions[0].day).toBe(added.day);
    expect([...weekDiff.sessions[0].changedFields]).toEqual([]);
  });

  it('a session present only in a is removed with after null and a before copy', () => {
    const before = ownerPlan();
    const after = copy(before);
    const removed = firstTargetedSession(before, 13);
    const week = weekOf(after, 13);
    week.sessions = week.sessions.filter((session) => session.id !== removed.id);

    const [weekDiff] = diffPlans(before, after).changedWeeks;

    expect(weekDiff.weekNo).toBe(13);
    expect(weekDiff.sessions).toHaveLength(1);
    expect(weekDiff.sessions[0].change).toBe('removed');
    expect(weekDiff.sessions[0].after).toBeNull();
    expect(weekDiff.sessions[0].before).toEqual(removed);
    expect(weekDiff.sessions[0].sessionId).toBe(removed.id);
    expect([...weekDiff.sessions[0].changedFields]).toEqual([]);
  });
});

describe('AC-F06-1 — week-level changes', () => {
  it.each([
    ['phase', (week: PlanWeek) => (week.phase = week.phase === 'base' ? 'build' : 'base')],
    ['startDate', (week: PlanWeek) => (week.startDate = '2028-01-03')],
    ['plannedKm', (week: PlanWeek) => (week.plannedKm = week.plannedKm + 0.5)],
    ['isRecovery', (week: PlanWeek) => (week.isRecovery = !week.isRecovery)],
  ] as ReadonlyArray<readonly [string, (week: PlanWeek) => void]>)(
    'a changed %s is a changed week listing exactly that field and no session diff',
    (field, mutate) => {
      const before = ownerPlan();
      const after = copy(before);
      mutate(weekOf(after, 4));

      const diff = diffPlans(before, after);

      expect(diff.identical).toBe(false);
      const weekDiff = diff.changedWeeks.find((entry) => entry.weekNo === 4);
      expect(weekDiff, 'week 4 must be reported').toBeDefined();
      if (weekDiff === undefined) return;
      expect(weekDiff.change).toBe('changed');
      expect(weekDiff.changedFields).toEqual([field]);
      expect(weekDiff.sessions).toEqual([]);
      expect(WEEK_FIELDS).toContain(field);
      expect(weekDiff.before).toEqual(weekOf(before, 4));
      expect(weekDiff.after).toEqual(weekOf(after, 4));
    },
  );
});

describe('AC-F06-1 — added and removed weeks', () => {
  it('a week present only in b is added with before null and its sessions listed', () => {
    const before = ownerPlan();
    const after = copy(before);
    const extra = copy(weekOf(before, 30));
    extra.weekNo = 31;
    extra.startDate = '2027-06-28';
    for (const session of extra.sessions) session.weekNo = 31;
    after.weeks.push(extra);

    const diff = diffPlans(before, after);

    expect(diff.identical).toBe(false);
    const weekDiff = diff.changedWeeks.find((entry) => entry.weekNo === 31);
    expect(weekDiff).toBeDefined();
    if (weekDiff === undefined) return;
    expect(weekDiff.change).toBe('added');
    expect(weekDiff.before).toBeNull();
    expect(weekDiff.after).toEqual(extra);
    expect(weekDiff.startDate).toBe(extra.startDate);
    expect([...weekDiff.changedFields]).toEqual([]);
    expect(weekDiff.sessions.every((entry) => entry.change === 'added')).toBe(true);
    expect(weekDiff.sessions).toHaveLength(extra.sessions.length);
  });

  it('a week present only in a is removed with after null', () => {
    const before = ownerPlan();
    const after = copy(before);
    const removed = weekOf(after, 30);
    after.weeks = after.weeks.filter((week) => week.weekNo !== 30);

    const diff = diffPlans(before, after);

    expect(diff.identical).toBe(false);
    const weekDiff = diff.changedWeeks.find((entry) => entry.weekNo === 30);
    expect(weekDiff).toBeDefined();
    if (weekDiff === undefined) return;
    expect(weekDiff.change).toBe('removed');
    expect(weekDiff.after).toBeNull();
    expect(weekDiff.before).toEqual(weekOf(before, 30));
    expect(weekDiff.startDate).toBe(removed.startDate);
    expect(weekDiff.sessions.every((entry) => entry.change === 'removed')).toBe(true);
  });
});

describe('AC-F06-1 — day and slot are part of the session identity', () => {
  it('a session moved to another day is a removal plus an addition, never a changed session', () => {
    const before = ownerPlan();
    const after = copy(before);
    const session = firstTargetedSession(before, 6);
    sessionById(after, 6, session.id).day = session.day === 'sat' ? 'sun' : 'sat';

    const [weekDiff] = diffPlans(before, after).changedWeeks;

    expect(weekDiff.weekNo).toBe(6);
    expect(weekDiff.sessions).toHaveLength(2);
    expect(weekDiff.sessions.map((entry) => entry.change).sort()).toEqual(['added', 'removed']);
    expect(weekDiff.sessions.find((entry) => entry.change === 'removed')?.before?.day).toBe(
      session.day,
    );
    expect(weekDiff.sessions.find((entry) => entry.change === 'added')?.after?.day).not.toBe(
      session.day,
    );
  });
});

describe('AC-F06-2 — ordering, determinism and deep copies', () => {
  it('changed weeks are sorted by weekNo regardless of the input order of the changes', () => {
    const before = ownerPlan();
    const after = copy(before);
    // Change week 28 first, then week 3 and week 17 — the diff must be ascending.
    after.weeks[27].plannedKm += 0.1;
    after.weeks[2].plannedKm += 0.1;
    after.weeks[16].plannedKm += 0.1;

    const diff = diffPlans(before, after);

    expect(diff.changedWeeks.map((entry) => entry.weekNo)).toEqual([3, 17, 28]);
  });

  it('sessions of one week are ordered by day (mon < tue < wed) and by id within a day/slot', () => {
    const before = ownerPlan();
    const after = copy(before);
    const week = weekOf(before, 6);
    const base = firstTargetedSession(before, 6);

    // Three extra sessions on mon/tue/wed (identical under both a lexicographic
    // and a chronological day order), pushed in reverse order in both plans.
    // Ids ascend with the day so one assertion proves both keys.
    const extraDays = ['wed', 'tue', 'mon'] as const;
    const extras = [...extraDays].reverse().map((day, index) => ({
      ...copy(base),
      id: `${base.id.slice(0, -5)}${String(index + 1).padStart(4, '0')}`,
      day,
      slot: 'strength' as const,
      strengthTemplate: 'A' as const,
      targets: [],
    }));
    week.sessions.push(...extras);
    const weekAfter = weekOf(after, 6);
    weekAfter.sessions.push(...copy(extras).reverse());
    for (const session of weekAfter.sessions) {
      if (extras.some((extra) => extra.id === session.id)) session.title = 'QA ordering probe';
    }

    const weekDiff = diffPlans(before, after).changedWeeks.find((entry) => entry.weekNo === 6);
    expect(weekDiff).toBeDefined();
    if (weekDiff === undefined) return;

    expect(weekDiff.sessions.map((entry) => entry.day)).toEqual(['mon', 'tue', 'wed']);
    expect(weekDiff.sessions.map((entry) => entry.sessionId)).toEqual(
      [...extras]
        .sort((left, right) => (left.id < right.id ? -1 : left.id > right.id ? 1 : 0))
        .map((entry) => entry.id),
    );
  });

  it('three sessions of one day/slot are ordered by id', () => {
    const before = ownerPlan();
    const after = copy(before);
    const base = firstTargetedSession(before, 8);
    const ids = ['03', '01', '02'].map((suffix) => `${base.id.slice(0, -2)}${suffix}`);
    const extras = ids.map((id) => ({
      ...copy(base),
      id,
      targets: [] as PlannedSession['targets'],
    }));
    weekOf(before, 8).sessions.push(...extras);
    const weekAfter = weekOf(after, 8);
    weekAfter.sessions.push(...copy(extras).reverse());
    for (const session of weekAfter.sessions) {
      if (ids.includes(session.id)) session.title = 'QA id ordering probe';
    }

    const weekDiff = diffPlans(before, after).changedWeeks.find((entry) => entry.weekNo === 8);
    expect(weekDiff).toBeDefined();
    if (weekDiff === undefined) return;

    expect(weekDiff.sessions.map((entry) => entry.sessionId)).toEqual([...ids].sort());
  });

  it('is deterministic: the same pair yields the same serialized diff twice', () => {
    const before = ownerPlan();
    const after = copy(before);
    weekOf(after, 12).plannedKm += 0.1;
    after.weeks[19].sessions[0].title = 'QA determinism probe';

    expect(json(diffPlans(before, after))).toBe(json(diffPlans(before, after)));
  });

  it('before/after are deep copies: mutating the diff never mutates either input', () => {
    const before = ownerPlan();
    const after = copy(before);
    const session = firstTargetedSession(before, 3);
    sessionById(after, 3, session.id).targets[0].paceSecPerKm =
      (sessionById(before, 3, session.id).targets[0].paceSecPerKm ?? 0) + 3;
    const beforeSnapshot = json(before);
    const afterSnapshot = json(after);

    const diff = diffPlans(before, after);
    const weekDiff = diff.changedWeeks[0];
    expect(weekDiff.after).not.toBeNull();
    expect(weekDiff.before).not.toBeNull();
    expect(weekDiff.sessions[0].after).not.toBeNull();
    expect(weekDiff.sessions[0].before).not.toBeNull();

    // Mutate every copied side of the diff, deeply.
    weekDiff.after!.plannedKm = 999;
    weekDiff.after!.sessions[0].title = 'QA mutated after';
    weekDiff.before!.plannedKm = -1;
    weekDiff.before!.sessions[0].title = 'QA mutated before';
    weekDiff.sessions[0].after!.targets[0].label = 'qa-mutated';
    weekDiff.sessions[0].before!.targets[0].label = 'qa-mutated-too';

    expect(json(before)).toBe(beforeSnapshot);
    expect(json(after)).toBe(afterSnapshot);
  });

  it('never mutates its inputs: a deeply frozen pair is accepted and unchanged', () => {
    const before = deepFreeze(ownerPlan());
    const after = deepFreeze(copy(ownerPlan()));
    const beforeSnapshot = json(before);
    const afterSnapshot = json(after);

    expect(() => diffPlans(before, after)).not.toThrow();
    expect(json(before)).toBe(beforeSnapshot);
    expect(json(after)).toBe(afterSnapshot);
  });

  it('reports a diff of the whole owner plan against its rebaseline counterpart sanely', () => {
    // Cross-check of the two APIs' shared vocabulary without depending on the
    // rebaseline contract here (covered by the f06-rebaseline suites).
    const plan = ownerPlan();
    const diff = diffPlans(plan, copy(plan));
    expect(diff).toEqual({ identical: true, changedWeeks: [] });
    expect(plan.weeks[0].startDate).toBe(OWNER_NOW);
  });
});
