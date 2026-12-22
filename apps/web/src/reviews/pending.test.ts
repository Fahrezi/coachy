import type { PlannedSession, RunReview, StrengthReview } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import {
  countPendingReviews,
  derivePendingReviews,
  zonedInstantFromLocalDate,
  type PendingReviewInput,
  type ReviewAnchorTime,
} from './pending';

const SESSION_TODAY = '01J000000000000000000000A1';
const SESSION_YESTERDAY = '01J000000000000000000000A2';
const SESSION_WEEK = '01J000000000000000000000A3';
const SESSION_FUTURE = '01J000000000000000000000A4';
const SESSION_STRENGTH = '01J000000000000000000000A5';
const RUN_REVIEW_ID = '01J000000000000000000000B1';
const STRENGTH_REVIEW_ID = '01J000000000000000000000B2';

const NOW = '2026-12-06T05:00:00.000Z';
const TIME_ZONE = 'Asia/Jakarta';

function session(
  id: string,
  date: string,
  overrides: Partial<PlannedSession> = {},
): PlannedSession {
  return {
    id,
    weekNo: 1,
    day: 'sun',
    date,
    slot: 'quality',
    kind: 'interval',
    title: 'Intervals',
    plannedDistanceM: 8_000,
    targets: [],
    strengthTemplate: null,
    templateSessionId: null,
    ...overrides,
  };
}

function runReview(id: string, plannedSessionId: string | null, deletedAt: string | null = null) {
  return {
    id,
    schemaVersion: 1,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt,
    plannedSessionId,
    activityId: null,
    sessionDate: '2026-12-05',
    reviewedAt: NOW,
    lateByHours: 1,
    feltStrength: 3,
    rpe: 6,
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    challenges: [],
  } as RunReview;
}

function strengthReview(id: string, plannedSessionId: string | null) {
  return {
    id,
    schemaVersion: 1,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    plannedSessionId,
    date: '2026-12-05',
    template: 'A',
    exercises: [],
    strengthFeel: 3,
    rpe: 6,
    challenges: [],
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    reviewedAt: NOW,
    lateByHours: 1,
  } as StrengthReview;
}

function derive(overrides: Partial<PendingReviewInput> = {}) {
  return derivePendingReviews({
    sessions: [session(SESSION_TODAY, '2026-12-06')],
    runReviews: [],
    strengthReviews: [],
    now: NOW,
    timeZone: TIME_ZONE,
    ...overrides,
  });
}

describe('zonedInstantFromLocalDate', () => {
  it.each([
    ['Asia/Jakarta', '2026-12-06', '12:00', '2026-12-06T05:00:00.000Z'],
    ['Asia/Jakarta', '2026-12-06', '00:00', '2026-12-05T17:00:00.000Z'],
    ['UTC', '2026-12-06', '12:00', '2026-12-06T12:00:00.000Z'],
    ['Asia/Kathmandu', '2026-12-06', '12:00', '2026-12-06T06:15:00.000Z'],
    // DST boundaries in America/Los_Angeles: PST (-08:00) until 2026-03-08, PDT (-07:00) after.
    ['America/Los_Angeles', '2026-03-07', '12:00', '2026-03-07T20:00:00.000Z'],
    ['America/Los_Angeles', '2026-03-08', '12:00', '2026-03-08T19:00:00.000Z'],
    ['America/Los_Angeles', '2026-10-31', '12:00', '2026-10-31T19:00:00.000Z'],
    ['America/Los_Angeles', '2026-11-01', '12:00', '2026-11-01T20:00:00.000Z'],
    // Leap day.
    ['Asia/Jakarta', '2028-02-29', '12:00', '2028-02-29T05:00:00.000Z'],
  ] as const)('AC-F01-4: %s %s %s is the instant %s', (timeZone, date, time, expected) => {
    expect(zonedInstantFromLocalDate(date, time, timeZone)).toBe(expected);
  });

  it('AC-F01-4: is pure — the same arguments always give the same instant', () => {
    const first = zonedInstantFromLocalDate('2026-12-06', '12:00', 'Asia/Jakarta');
    const second = zonedInstantFromLocalDate('2026-12-06', '12:00', 'Asia/Jakarta');

    expect(first).toBe(second);
  });

  it.each(['2026-02-30', '2026-13-01', '2026-12-6', 'yesterday', ''])(
    'AC-F01-4: the invalid date %s throws a RangeError',
    (date) => {
      expect(() => zonedInstantFromLocalDate(date, '12:00', 'UTC')).toThrow(RangeError);
    },
  );

  it.each(['Mars/Olympus', '', '  '])(
    'AC-F01-4: the unknown zone %s throws a RangeError',
    (timeZone) => {
      expect(() => zonedInstantFromLocalDate('2026-12-06', '12:00', timeZone)).toThrow(RangeError);
    },
  );

  it('AC-F01-4: only the two review anchors are accepted', () => {
    expect(() =>
      zonedInstantFromLocalDate('2026-12-06', '13:00' as ReviewAnchorTime, 'UTC'),
    ).toThrow(RangeError);
  });
});

describe('derivePendingReviews — window and late label (DR-87)', () => {
  it('AC-F01-5: a session dated today is pending and not late before its noon anchor', () => {
    const pending = derive({ now: '2026-12-06T02:00:00.000Z' });

    expect(pending).toHaveLength(1);
    expect(pending[0]).toMatchObject({
      plannedSessionId: SESSION_TODAY,
      sessionDate: '2026-12-06',
      dueInstant: '2026-12-06T05:00:00.000Z',
      lateByHours: 0,
      isLate: false,
      kind: 'run',
      title: 'Intervals',
    });
  });

  it('AC-F01-5: yesterday is pending and late (24 h past the noon anchor)', () => {
    const pending = derive({ sessions: [session(SESSION_YESTERDAY, '2026-12-05')] });

    expect(pending).toHaveLength(1);
    expect(pending[0]).toMatchObject({ lateByHours: 24, isLate: true });
  });

  it('AC-F01-5 boundary: exactly 12 h past the anchor is not late', () => {
    const pending = derive({ now: '2026-12-06T17:00:00.000Z' });

    expect(pending[0]).toMatchObject({ lateByHours: 12, isLate: false });
  });

  it('AC-F01-5 boundary: past 12 h is late', () => {
    const pending = derive({ now: '2026-12-06T17:00:36.000Z' });

    expect(pending[0]).toMatchObject({ lateByHours: 12.01, isLate: true });
  });

  it('AC-F01-5 boundary: one second before the 7-day window closes stays pending', () => {
    const pending = derive({
      sessions: [session(SESSION_WEEK, '2026-11-29')],
      now: '2026-12-05T16:59:59.000Z',
    });

    expect(pending.map((review) => review.plannedSessionId)).toStrictEqual([SESSION_WEEK]);
  });

  it('AC-F01-5 boundary: exactly at the 7-day window close is gone', () => {
    const pending = derive({
      sessions: [session(SESSION_WEEK, '2026-11-29')],
      now: '2026-12-05T17:00:00.000Z',
    });

    expect(pending).toStrictEqual([]);
  });

  it('AC-F01-5: a future session is not pending yet', () => {
    const pending = derive({ sessions: [session(SESSION_FUTURE, '2026-12-07')] });

    expect(pending).toStrictEqual([]);
  });

  it('AC-F01-5: a run review excludes the session', () => {
    const pending = derive({ runReviews: [runReview(RUN_REVIEW_ID, SESSION_TODAY)] });

    expect(pending).toStrictEqual([]);
  });

  it('AC-F01-5: a strength review excludes the session', () => {
    const pending = derive({
      strengthReviews: [strengthReview(STRENGTH_REVIEW_ID, SESSION_TODAY)],
    });

    expect(pending).toStrictEqual([]);
  });

  it('AC-F01-5: a tombstoned review is ignored, so the session is still pending', () => {
    const pending = derive({
      runReviews: [runReview(RUN_REVIEW_ID, SESSION_TODAY, '2026-12-06T04:00:00.000Z')],
    });

    expect(pending.map((review) => review.plannedSessionId)).toStrictEqual([SESSION_TODAY]);
  });

  it('AC-F01-5: an adhoc review never excludes a planned session', () => {
    const pending = derive({ runReviews: [runReview(RUN_REVIEW_ID, null)] });

    expect(pending).toHaveLength(1);
  });
});

describe('derivePendingReviews — kind and order', () => {
  it('AC-F01-5: a strength slot yields a strength review, everything else a run review', () => {
    const pending = derive({
      sessions: [
        session(SESSION_STRENGTH, '2026-12-06', { slot: 'strength', strengthTemplate: 'A' }),
        session(SESSION_TODAY, '2026-12-06', { slot: 'long' }),
      ],
    });

    expect(pending.map((review) => [review.plannedSessionId, review.kind])).toStrictEqual([
      [SESSION_TODAY, 'run'],
      [SESSION_STRENGTH, 'strength'],
    ]);
  });

  it('AC-F01-5: orders by dueInstant descending, then by id ascending', () => {
    const pending = derive({
      sessions: [
        session(SESSION_WEEK, '2026-12-04'),
        session(SESSION_YESTERDAY, '2026-12-05'),
        session('01J000000000000000000000A9', '2026-12-05'),
      ],
    });

    expect(pending.map((review) => review.plannedSessionId)).toStrictEqual([
      SESSION_YESTERDAY,
      '01J000000000000000000000A9',
      SESSION_WEEK,
    ]);
  });

  it('AC-F01-5: never mutates its input and returns a frozen list', () => {
    const sessions = [session(SESSION_WEEK, '2026-12-04'), session(SESSION_TODAY, '2026-12-06')];
    const snapshot = JSON.stringify(sessions);

    const pending = derive({ sessions });

    expect(JSON.stringify(sessions)).toBe(snapshot);
    expect(Object.isFrozen(pending)).toBe(true);
    expect(Object.isFrozen(pending[0])).toBe(true);
  });

  it('AC-F01-5: an invalid now throws a RangeError', () => {
    expect(() => derive({ now: '2026-12-06T05:00:00' })).toThrow(RangeError);
    expect(() => derive({ now: '2026-02-30T05:00:00.000Z' })).toThrow(RangeError);
    expect(() => derive({ now: '' })).toThrow(RangeError);
  });

  it('AC-F01-5: an unknown zone throws a RangeError even with no sessions', () => {
    expect(() => derive({ sessions: [], timeZone: 'Mars/Olympus' })).toThrow(RangeError);
  });

  it('AC-F01-5: an invalid session date throws a RangeError', () => {
    expect(() => derive({ sessions: [session(SESSION_TODAY, '2026-02-30')] })).toThrow(RangeError);
  });
});

describe('countPendingReviews', () => {
  it('counts one review per pending session', () => {
    expect(countPendingReviews([])).toBe(0);
    expect(
      countPendingReviews(
        derive({
          sessions: [
            session(SESSION_TODAY, '2026-12-06'),
            session(SESSION_YESTERDAY, '2026-12-05'),
          ],
        }),
      ),
    ).toBe(2);
  });
});
