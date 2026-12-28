import { describe, expect, it } from 'vitest';

import { planSchema, type Plan } from '@coach/shared';

import {
  addPlannedSession,
  canEditSession,
  deletePlannedSession,
  movePlannedSession,
  updatePlannedSession,
} from './edit-plan';

function id(n: number): string {
  return `01J${'0'.repeat(17)}${String(n).padStart(6, '0')}`;
}

function makePlan(): Plan {
  return planSchema.parse({
    id: id(1),
    schemaVersion: 1,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    deletedAt: null,
    templateId: 'marathon-2day-v1',
    version: 1,
    inputHash: 'hash',
    weeks: [
      {
        weekNo: 1,
        phase: 'build',
        startDate: '2026-12-28',
        plannedKm: 20,
        isRecovery: false,
        sessions: [
          {
            id: id(10),
            weekNo: 1,
            day: 'wed',
            date: '2026-12-30',
            slot: 'quality',
            kind: 'interval',
            title: 'Intervals',
            plannedDistanceM: 8000,
            targets: [{ label: 'interval', paceSecPerKm: 300 }],
            strengthTemplate: null,
            templateSessionId: null,
          },
          {
            id: id(11),
            weekNo: 1,
            day: 'sun',
            date: '2027-01-03',
            slot: 'long',
            kind: 'long',
            title: 'Long run',
            plannedDistanceM: 12000,
            targets: [{ label: 'easy', paceSecPerKm: 360 }],
            strengthTemplate: null,
            templateSessionId: null,
          },
        ],
      },
      {
        weekNo: 2,
        phase: 'build',
        startDate: '2027-01-04',
        plannedKm: 22,
        isRecovery: false,
        sessions: [
          {
            id: id(12),
            weekNo: 2,
            day: 'wed',
            date: '2027-01-06',
            slot: 'quality',
            kind: 'interval',
            title: 'Intervals',
            plannedDistanceM: 8000,
            targets: [{ label: 'interval', paceSecPerKm: 300 }],
            strengthTemplate: null,
            templateSessionId: null,
          },
        ],
      },
    ],
  });
}

const TODAY = '2026-12-27';

describe('plan editing pure operations', () => {
  it('checks editability by date', () => {
    expect(canEditSession({ date: '2026-12-27' }, TODAY)).toBe(true);
    expect(canEditSession({ date: '2026-12-26' }, TODAY)).toBe(false);
  });

  it('updates a future session, marks manual edit and bumps version', () => {
    const plan = makePlan();
    const result = updatePlannedSession({
      plan,
      weekNo: 1,
      sessionId: id(10),
      patch: { date: '2026-12-31', title: 'Tempo', plannedDistanceM: 6000, targets: [{ label: 'threshold', paceSecPerKm: 310 }] },
      todayLocalDate: TODAY,
    });

    expect(result.plan.version).toBe(2);
    expect(result.plan.updatedAt).toBe(`${TODAY}T00:00:00.000Z`);
    expect(result.plan.editedSessionIds).toContain(id(10));
    const session = result.plan.weeks[0]?.sessions.find((item) => item.id === id(10));
    expect(session?.date).toBe('2026-12-31');
    expect(session?.day).toBe('thu');
    expect(session?.title).toBe('Tempo');
    expect(session?.plannedDistanceM).toBe(6000);
    expect(result.diff.changedWeeks.length).toBeGreaterThan(0);
  });

  it('rejects editing a past session', () => {
    expect(() =>
      updatePlannedSession({
        plan: makePlan(),
        weekNo: 1,
        sessionId: id(10),
        patch: { title: 'Too late' },
        todayLocalDate: '2027-01-01',
      }),
    ).toThrow(/Past sessions/);
  });

  it('moves a future session to another week and date', () => {
    const result = movePlannedSession({
      plan: makePlan(),
      weekNo: 1,
      sessionId: id(11),
      toWeekNo: 2,
      toDate: '2027-01-10',
      todayLocalDate: TODAY,
    });

    expect(result.plan.weeks[0]?.sessions.map((item) => item.id)).toStrictEqual([id(10)]);
    const moved = result.plan.weeks[1]?.sessions.find((item) => item.id === id(11));
    expect(moved?.weekNo).toBe(2);
    expect(moved?.date).toBe('2027-01-10');
    expect(moved?.day).toBe('sun');
    expect(result.plan.editedSessionIds).toContain(id(11));
  });

  it('adds and deletes future sessions with guardrails', () => {
    const added = addPlannedSession({
      plan: makePlan(),
      weekNo: 2,
      session: {
        id: id(20),
        date: '2027-01-08',
        slot: 'quality',
        kind: 'tempo',
        title: 'Added tempo',
        plannedDistanceM: 5000,
        targets: [{ label: 'threshold', paceSecPerKm: 315 }],
        strengthTemplate: null,
        templateSessionId: null,
      },
      todayLocalDate: TODAY,
    });

    expect(added.plan.weeks[1]?.sessions.map((item) => item.id)).toContain(id(20));
    expect(added.plan.editedSessionIds).toContain(id(20));
    expect(() =>
      addPlannedSession({
        plan: makePlan(),
        weekNo: 2,
        session: {
          id: id(12),
          date: '2027-01-08',
          slot: 'quality',
          kind: 'tempo',
          title: 'Duplicate',
          plannedDistanceM: 5000,
          targets: [],
          strengthTemplate: null,
          templateSessionId: null,
        },
        todayLocalDate: TODAY,
      }),
    ).toThrow(/already exists/);

    const deleted = deletePlannedSession({
      plan: makePlan(),
      weekNo: 1,
      sessionId: id(11),
      todayLocalDate: TODAY,
    });
    expect(deleted.plan.weeks[0]?.sessions.map((item) => item.id)).toStrictEqual([id(10)]);
    expect(deleted.plan.editedSessionIds).not.toContain(id(11));
    expect(() =>
      deletePlannedSession({
        plan: deleted.plan,
        weekNo: 2,
        sessionId: id(12),
        todayLocalDate: TODAY,
      }),
    ).toThrow(/last session/);
  });

  it('does not mutate the input plan', () => {
    const plan = makePlan();
    const before = JSON.stringify(plan);
    updatePlannedSession({
      plan,
      weekNo: 1,
      sessionId: id(10),
      patch: { title: 'Changed' },
      todayLocalDate: TODAY,
    });
    expect(JSON.stringify(plan)).toBe(before);
  });
});
