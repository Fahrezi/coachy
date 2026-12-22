import type { Activity, Plan, PlannedSession, PlanWeek } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import {
  DONE_RATIO,
  matchActivities,
  PARTIAL_RATIO,
  resolvePlannedSessionId,
  type SessionMatch,
} from './match';

const NOW = '2026-01-05T00:00:00.000Z';
const TODAY = '2026-01-05';

function activity(overrides: Partial<Activity> = {}): Activity {
  return {
    id: 'A1',
    schemaVersion: 1,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    source: 'manual',
    startTime: '2026-01-05T00:00:00.000Z',
    localDate: TODAY,
    distanceM: 5_000,
    movingTimeS: 1_800,
    avgHr: null,
    maxHr: null,
    cadence: null,
    elevationGainM: null,
    rpe: null,
    painFlag: false,
    note: null,
    plannedSessionId: null,
    fileSha256: null,
    laps: [],
    ...overrides,
  };
}

function session(overrides: Partial<PlannedSession> = {}): PlannedSession {
  return {
    id: 'S1',
    weekNo: 1,
    day: 'mon',
    date: TODAY,
    slot: 'quality',
    kind: 'interval',
    title: 'Intervals',
    plannedDistanceM: 10_000,
    targets: [],
    strengthTemplate: null,
    templateSessionId: null,
    ...overrides,
  };
}

function strengthSession(overrides: Partial<PlannedSession> = {}): PlannedSession {
  return session({
    slot: 'strength',
    kind: 'strength',
    title: 'Strength A',
    plannedDistanceM: 0,
    strengthTemplate: 'A',
    ...overrides,
  });
}

function week(weekNo: number, sessions: readonly PlannedSession[]): PlanWeek {
  return {
    weekNo,
    phase: 'build',
    startDate: '2026-01-05',
    plannedKm: 40,
    isRecovery: false,
    sessions: [...sessions],
  };
}

function plan(weeks: readonly PlanWeek[]): Plan {
  return {
    id: 'P1',
    schemaVersion: 1,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    templateId: 'T1',
    version: 1,
    inputHash: 'hash',
    weeks: [...weeks],
  };
}

function single(sessions: readonly PlannedSession[], activities: readonly Activity[] = []) {
  return matchActivities({ plan: plan([week(1, sessions)]), activities, today: TODAY });
}

function only(matches: readonly SessionMatch[]): SessionMatch {
  expect(matches).toHaveLength(1);

  return matches[0] as SessionMatch;
}

describe('matchActivities — the recorded ratio bands (DR-75 item 3)', () => {
  it.each([
    { matched: 7_000, expected: 'done' },
    { matched: 6_999, expected: 'partial' },
    { matched: 3_000, expected: 'partial' },
    { matched: 2_999, expected: 'missed' },
  ] as const)(
    '$matched m of a 10 000 m plan on a past date is $expected',
    ({ matched, expected }) => {
      const result = only(
        single(
          [session({ date: '2026-01-01' })],
          [activity({ localDate: '2026-01-01', distanceM: matched })],
        ),
      );

      expect(result.status).toBe(expected);
      expect(result.ratio).toBe(matched / 10_000);
      expect(result.activityIds).toEqual(['A1']);
    },
  );

  it('keeps the exported band constants as the recorded contract', () => {
    expect(DONE_RATIO).toBe(0.7);
    expect(PARTIAL_RATIO).toBe(0.3);
  });
});

describe('matchActivities — missed on open, pending today and later', () => {
  it('marks a past run with no activity as missed, today and future as pending', () => {
    const matches = matchActivities({
      plan: plan([
        week(1, [
          session({ id: 'S_PAST', date: '2025-12-29' }),
          session({ id: 'S_TODAY', date: TODAY }),
          session({ id: 'S_FUTURE', date: '2026-01-06' }),
        ]),
      ]),
      activities: [],
      today: TODAY,
    });

    expect(matches.map((match) => [match.plannedSessionId, match.status, match.ratio])).toEqual([
      ['S_PAST', 'missed', null],
      ['S_TODAY', 'pending', null],
      ['S_FUTURE', 'pending', null],
    ]);
  });

  it('keeps a past under-30 % activity listed and still calls the session missed', () => {
    const result = only(
      single(
        [session({ date: '2026-01-04' })],
        [activity({ localDate: '2026-01-04', distanceM: 2_999 })],
      ),
    );

    expect(result.status).toBe('missed');
    expect(result.activityIds).toEqual(['A1']);
    expect(result.ratio).toBe(0.2999);
  });

  it('sums multiple same-day activities, including three of them', () => {
    const result = only(
      single(
        [session({ plannedDistanceM: 10_000 })],
        [
          activity({ id: 'A1', distanceM: 2_500 }),
          activity({ id: 'A2', distanceM: 2_500, startTime: '2026-01-05T01:00:00.000Z' }),
          activity({ id: 'A3', distanceM: 2_000, startTime: '2026-01-05T02:00:00.000Z' }),
        ],
      ),
    );

    expect(result.status).toBe('done');
    expect(result.ratio).toBe(0.7);
    expect(result.activityIds).toEqual(['A1', 'A2', 'A3']);
  });
});

describe('matchActivities — strength sessions are Phase 7 territory', () => {
  it('keeps every strength session pending with no ratio even when activities exist that day', () => {
    const result = only(
      single([strengthSession({ plannedDistanceM: 0 })], [activity({ distanceM: 12_000 })]),
    );

    expect(result.status).toBe('pending');
    expect(result.ratio).toBeNull();
    expect(result.activityIds).toEqual([]);
  });
});

describe('matchActivities — plannedDistanceM === 0', () => {
  it('is pending with no activity', () => {
    const result = only(single([session({ plannedDistanceM: 0, date: '2026-01-01' })]));

    expect(result.status).toBe('pending');
    expect(result.ratio).toBeNull();
  });

  it('is done when an activity is explicitly linked to it', () => {
    const result = only(
      single(
        [session({ plannedDistanceM: 0 })],
        [activity({ distanceM: 1_200, plannedSessionId: 'S1' })],
      ),
    );

    expect(result.status).toBe('done');
    expect(result.ratio).toBeNull();
    expect(result.activityIds).toEqual(['A1']);
  });
});

describe('matchActivities — linked vs unlinked activities', () => {
  it('an explicitly linked plannedSessionId wins over a same-day unlinked activity', () => {
    const matches = matchActivities({
      plan: plan([
        week(1, [
          session({ id: 'S1', date: TODAY, plannedDistanceM: 10_000 }),
          session({ id: 'S2', date: TODAY, plannedDistanceM: 20_000 }),
        ]),
      ]),
      activities: [
        activity({ id: 'A_LINKED', distanceM: 10_000, plannedSessionId: 'S1' }),
        activity({ id: 'A_FREE', distanceM: 4_000, startTime: '2026-01-05T03:00:00.000Z' }),
      ],
      today: TODAY,
    });

    const byId = new Map(matches.map((match) => [match.plannedSessionId, match]));

    expect(byId.get('S1')?.activityIds).toEqual(['A_LINKED']);
    expect(byId.get('S1')?.status).toBe('done');
    expect(byId.get('S2')?.activityIds).toEqual(['A_FREE']);
    expect(byId.get('S2')?.ratio).toBe(0.2);
  });

  it('does not double-count an activity linked to another session', () => {
    const matches = matchActivities({
      plan: plan([week(1, [session({ id: 'S1' })])]),
      activities: [activity({ plannedSessionId: 'S_OTHER', distanceM: 10_000 })],
      today: TODAY,
    });

    expect(only(matches).activityIds).toEqual([]);
    expect(only(matches).status).toBe('pending');
  });

  it('does not match an activity from another local date', () => {
    const result = only(
      single([session({ date: TODAY })], [activity({ localDate: '2026-01-04' })]),
    );

    expect(result.activityIds).toEqual([]);
    expect(result.status).toBe('pending');
  });
});

describe('matchActivities — purity, determinism and ordering', () => {
  it('returns the same result three times without mutating its inputs', () => {
    const thePlan = plan([
      week(2, [session({ id: 'S_LATE', weekNo: 2, date: '2026-01-12' })]),
      week(1, [
        session({ id: 'S_B', date: '2026-01-05' }),
        session({ id: 'S_A', date: '2026-01-05' }),
      ]),
    ]);
    const theActivities = [
      activity({ id: 'A2', startTime: '2026-01-05T02:00:00.000Z' }),
      activity({ id: 'A1' }),
    ];
    const planBefore = structuredClone(thePlan);
    const activitiesBefore = structuredClone(theActivities);

    const first = matchActivities({ plan: thePlan, activities: theActivities, today: TODAY });
    const second = matchActivities({ plan: thePlan, activities: theActivities, today: TODAY });
    const third = matchActivities({ plan: thePlan, activities: theActivities, today: TODAY });

    expect(second).toStrictEqual(first);
    expect(third).toStrictEqual(first);
    expect(thePlan).toStrictEqual(planBefore);
    expect(theActivities).toStrictEqual(activitiesBefore);
  });

  it('orders by weekNo, then date, then id', () => {
    const matches = matchActivities({
      plan: plan([
        week(3, [session({ id: 'S_W3', weekNo: 3, date: '2026-01-19' })]),
        week(2, [
          session({ id: 'S_LATE', weekNo: 2, date: '2026-01-13' }),
          session({ id: 'S_EARLY', weekNo: 2, date: '2026-01-12' }),
        ]),
        week(2, [
          session({ id: 'S_ZZZ', weekNo: 2, date: '2026-01-12' }),
          session({ id: 'S_AAA', weekNo: 2, date: '2026-01-12' }),
        ]),
      ]),
      activities: [],
      today: TODAY,
    });

    expect(matches.map((match) => match.plannedSessionId)).toEqual([
      'S_AAA',
      'S_EARLY',
      'S_ZZZ',
      'S_LATE',
      'S_W3',
    ]);
  });

  it('returns no rows without a plan', () => {
    expect(matchActivities({ plan: null, activities: [activity()], today: TODAY })).toEqual([]);
  });
});

describe('resolvePlannedSessionId', () => {
  const withStrength = plan([
    week(1, [
      session({ id: 'S_RUN', date: '2026-01-05', plannedDistanceM: 10_000 }),
      strengthSession({ id: 'S_STRENGTH', date: '2026-01-06' }),
    ]),
    week(2, [strengthSession({ id: 'S_ONLY_STRENGTH', date: '2026-01-07' })]),
  ]);

  it('returns null without a plan, on an uncovered date and on a strength-only day', () => {
    expect(resolvePlannedSessionId(null, activity())).toBeNull();
    expect(resolvePlannedSessionId(withStrength, activity({ localDate: '2026-02-01' }))).toBeNull();
    expect(
      resolvePlannedSessionId(
        withStrength,
        activity({ localDate: '2026-01-07', distanceM: 5_000 }),
      ),
    ).toBeNull();
  });

  it('returns the run session on the activity local date', () => {
    expect(
      resolvePlannedSessionId(
        withStrength,
        activity({ localDate: '2026-01-05', distanceM: 9_000 }),
      ),
    ).toBe('S_RUN');
  });

  it('returns the closest planned distance when several runs share the date', () => {
    const shared = plan([
      week(1, [
        session({ id: 'S_SHORT', date: '2026-01-05', plannedDistanceM: 5_000 }),
        session({ id: 'S_LONG', date: '2026-01-05', plannedDistanceM: 20_000 }),
      ]),
    ]);

    expect(
      resolvePlannedSessionId(shared, activity({ localDate: '2026-01-05', distanceM: 18_000 })),
    ).toBe('S_LONG');
    expect(
      resolvePlannedSessionId(shared, activity({ localDate: '2026-01-05', distanceM: 6_000 })),
    ).toBe('S_SHORT');
  });

  it('breaks an exact distance tie on the lowest id and never depends on plan order', () => {
    const forward = plan([
      week(1, [
        session({ id: 'S_B', date: '2026-01-05', plannedDistanceM: 10_000 }),
        session({ id: 'S_A', date: '2026-01-05', plannedDistanceM: 10_000 }),
      ]),
    ]);
    const reversed = plan([
      week(1, [
        session({ id: 'S_A', date: '2026-01-05', plannedDistanceM: 10_000 }),
        session({ id: 'S_B', date: '2026-01-05', plannedDistanceM: 10_000 }),
      ]),
    ]);
    const theActivity = activity({ localDate: '2026-01-05', distanceM: 10_000 });

    expect(resolvePlannedSessionId(forward, theActivity)).toBe('S_A');
    expect(resolvePlannedSessionId(reversed, theActivity)).toBe('S_A');
  });

  it('is pure: the plan and the activity are unchanged', () => {
    const planBefore = structuredClone(withStrength);
    const theActivity = activity();
    const activityBefore = structuredClone(theActivity);

    resolvePlannedSessionId(withStrength, theActivity);

    expect(withStrength).toStrictEqual(planBefore);
    expect(theActivity).toStrictEqual(activityBefore);
  });
});
