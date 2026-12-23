import { nextDayFollowUpSchema, type NextDayFollowUp, type StrengthReview } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import { buildNextDayFollowUp, deriveDueFollowUps, localDateInTimeZone } from './followUp';

const TIME_ZONE = 'Asia/Jakarta';

/** A live strength review reviewed at local noon 2026-12-06 (05:00Z in UTC+7). */
function review(overrides: Partial<StrengthReview> = {}): StrengthReview {
  return {
    id: '01J000000000000000000000R1',
    schemaVersion: 1,
    createdAt: '2026-12-06T05:00:00.000Z',
    updatedAt: '2026-12-06T05:00:00.000Z',
    deletedAt: null,
    plannedSessionId: '01J000000000000000000000S1',
    date: '2026-12-06',
    template: 'A',
    exercises: [],
    strengthFeel: 3,
    rpe: 6,
    challenges: [],
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    reviewedAt: '2026-12-06T05:00:00.000Z',
    lateByHours: 0,
    ...overrides,
  };
}

function followUp(overrides: Partial<NextDayFollowUp> = {}): NextDayFollowUp {
  return {
    id: '01J000000000000000000000F1',
    schemaVersion: 1,
    createdAt: '2026-12-07T05:00:00.000Z',
    updatedAt: '2026-12-07T05:00:00.000Z',
    deletedAt: null,
    strengthReviewId: '01J000000000000000000000R1',
    date: '2026-12-07',
    legSoreness: 1,
    ...overrides,
  };
}

function dueAt(now: string): readonly string[] {
  return deriveDueFollowUps({
    strengthReviews: [review()],
    followUps: [],
    now,
    timeZone: TIME_ZONE,
  }).map((entry) => entry.strengthReviewId);
}

describe('deriveDueFollowUps — the follow-up window (REQ-F04-3, AC-F04-3)', () => {
  it('is not due at 0 h, due from the next local day, due at 71 h 59 m, not due at 72 h', () => {
    // reviewedAt = 2026-12-06T05:00:00Z = local 12:00; next local day starts 2026-12-06T17:00:00Z.
    expect(dueAt('2026-12-06T05:00:00.000Z')).toEqual([]);
    expect(dueAt('2026-12-06T16:59:59.999Z')).toEqual([]);
    expect(dueAt('2026-12-06T17:00:00.000Z')).toEqual(['01J000000000000000000000R1']);
    expect(dueAt('2026-12-09T04:59:00.000Z')).toEqual(['01J000000000000000000000R1']);
    expect(dueAt('2026-12-09T05:00:00.000Z')).toEqual([]);
    expect(dueAt('2026-12-09T05:00:00.001Z')).toEqual([]);
  });

  it('returns dueFrom, dueUntil and sessionDate', () => {
    const [due] = deriveDueFollowUps({
      strengthReviews: [review()],
      followUps: [],
      now: '2026-12-07T05:00:00.000Z',
      timeZone: TIME_ZONE,
    });

    expect(due).toEqual({
      strengthReviewId: '01J000000000000000000000R1',
      dueFrom: '2026-12-06T17:00:00.000Z',
      dueUntil: '2026-12-09T05:00:00.000Z',
      sessionDate: '2026-12-06',
    });
  });

  it('skips a review with a live follow-up and ignores a tombstoned one', () => {
    const withLive = deriveDueFollowUps({
      strengthReviews: [review()],
      followUps: [followUp()],
      now: '2026-12-07T05:00:00.000Z',
      timeZone: TIME_ZONE,
    });

    expect(withLive).toEqual([]);

    const withTombstone = deriveDueFollowUps({
      strengthReviews: [review()],
      followUps: [followUp({ deletedAt: '2026-12-07T06:00:00.000Z' })],
      now: '2026-12-07T05:00:00.000Z',
      timeZone: TIME_ZONE,
    });

    expect(withTombstone).toHaveLength(1);
  });

  it('skips tombstoned reviews and orders the due ones oldest first', () => {
    const older = review({
      id: '01J000000000000000000000R0',
      reviewedAt: '2026-12-05T05:00:00.000Z',
      date: '2026-12-05',
    });
    const newer = review({
      id: '01J000000000000000000000R2',
      reviewedAt: '2026-12-06T05:00:00.000Z',
    });
    const deleted = review({
      id: '01J000000000000000000000R3',
      deletedAt: '2026-12-06T06:00:00.000Z',
    });
    const due = deriveDueFollowUps({
      strengthReviews: [newer, deleted, older],
      followUps: [],
      now: '2026-12-07T05:00:00.000Z',
      timeZone: TIME_ZONE,
    });

    expect(due.map((entry) => entry.strengthReviewId)).toEqual([
      '01J000000000000000000000R0',
      '01J000000000000000000000R2',
    ]);
  });

  it('handles a month and a leap-day boundary for the next local day', () => {
    const monthEnd = review({
      reviewedAt: '2026-12-31T05:00:00.000Z',
      date: '2026-12-31',
    });
    const [monthDue] = deriveDueFollowUps({
      strengthReviews: [monthEnd],
      followUps: [],
      now: '2026-12-31T16:59:59.999Z',
      timeZone: TIME_ZONE,
    });

    expect(monthDue).toBeUndefined();

    const monthDueAtMidnight = deriveDueFollowUps({
      strengthReviews: [monthEnd],
      followUps: [],
      now: '2026-12-31T17:00:00.000Z',
      timeZone: TIME_ZONE,
    });

    expect(monthDueAtMidnight[0]?.dueFrom).toBe('2026-12-31T17:00:00.000Z');

    const leap = review({
      reviewedAt: '2028-02-28T05:00:00.000Z',
      date: '2028-02-28',
    });
    const leapDue = deriveDueFollowUps({
      strengthReviews: [leap],
      followUps: [],
      now: '2028-02-28T17:00:00.000Z',
      timeZone: TIME_ZONE,
    });

    expect(leapDue[0]?.dueFrom).toBe('2028-02-28T17:00:00.000Z');
  });

  it('throws RangeError on an invalid instant or timezone', () => {
    expect(() =>
      deriveDueFollowUps({
        strengthReviews: [],
        followUps: [],
        now: 'not-an-instant',
        timeZone: TIME_ZONE,
      }),
    ).toThrow(RangeError);

    expect(() =>
      deriveDueFollowUps({
        strengthReviews: [],
        followUps: [],
        now: '2026-12-07T05:00:00.000Z',
        timeZone: 'Not/AZone',
      }),
    ).toThrow(RangeError);

    expect(() =>
      deriveDueFollowUps({
        strengthReviews: [review({ reviewedAt: 'bad' })],
        followUps: [],
        now: '2026-12-07T05:00:00.000Z',
        timeZone: TIME_ZONE,
      }),
    ).toThrow(RangeError);
  });
});

describe('buildNextDayFollowUp (REQ-F04-4)', () => {
  it('builds a schema-valid follow-up with the local date and optional areas', () => {
    const result = buildNextDayFollowUp({
      review: review(),
      legSoreness: 3,
      areas: ['quads', 'calves'],
      now: '2026-12-07T05:00:00.000Z',
      timeZone: TIME_ZONE,
    });

    expect(result.errors).toEqual([]);
    expect(result.followUp).not.toBeNull();
    expect(nextDayFollowUpSchema.safeParse(result.followUp).success).toBe(true);
    expect(result.followUp?.strengthReviewId).toBe('01J000000000000000000000R1');
    expect(result.followUp?.date).toBe('2026-12-07');
    expect(result.followUp?.legSoreness).toBe(3);
    expect(result.followUp?.areas).toEqual(['quads', 'calves']);
    expect(localDateInTimeZone('2026-12-06T17:00:00.000Z', TIME_ZONE)).toBe('2026-12-07');
  });

  it('accepts soreness 0 and omits empty areas', () => {
    const result = buildNextDayFollowUp({
      review: review(),
      legSoreness: 0,
      areas: [],
      now: '2026-12-07T05:00:00.000Z',
      timeZone: TIME_ZONE,
    });

    expect(result.followUp?.legSoreness).toBe(0);
    expect(result.followUp?.areas).toBeUndefined();
  });

  it('refuses an unanswered or out-of-range soreness instead of repairing it', () => {
    for (const legSoreness of [null, 4, -1, 1.5]) {
      const result = buildNextDayFollowUp({
        review: review(),
        legSoreness,
        now: '2026-12-07T05:00:00.000Z',
        timeZone: TIME_ZONE,
      });

      expect(result.followUp).toBeNull();
      expect(result.errors.length).toBeGreaterThan(0);
    }
  });
});
