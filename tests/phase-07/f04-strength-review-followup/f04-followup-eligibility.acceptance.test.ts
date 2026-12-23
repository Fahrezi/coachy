/**
 * F04 — next-morning follow-up eligibility (AC-F04-3; REQ-F04-3; Review §3.4, §7C).
 *
 * Contract under test (`deriveDueFollowUps({ strengthReviews, followUps, now, timeZone })`,
 * pure): a follow-up is due from the **next local day** after a saved strength review through
 * the end of **72 hours** after `reviewedAt`; it disappears at/after 72 h, is skipped when a
 * non-deleted `NextDayFollowUp` already exists for that `strengthReviewId`, and is ordered
 * oldest first. The clock and the zone are injected and an invalid instant or zone raises a
 * `RangeError` instead of returning a quiet empty list.
 *
 * Anchor arithmetic (`Asia/Jakarta` = UTC+7 all year): a review written at local 13:00 on
 * `2026-12-06` (`REVIEWED_AT_DAY6`) is due from local midnight of `2026-12-07`
 * (`DUE_FROM_DAY7`) and stops being due at exactly 72 h (`DUE_UNTIL_AFTER_DAY6`); the injected
 * `FIXED_NOW` (local 13:00 on `2026-12-07`) sits inside that window.
 *
 * Pure unit suite: no DOM, no store, no wall clock (DR-85, DR-88).
 */
import { describe, expect, it } from 'vitest';

import {
  DUE_FROM_DAY7,
  DUE_UNTIL_AFTER_DAY6,
  FIXED_NOW,
  FIXED_TIME_ZONE,
  FOLLOW_UP_REVIEW_ID,
  OLDER_REVIEW_ID,
  REVIEWED_AT_DAY6,
  SECOND_FOLLOW_UP_REVIEW_ID,
  captureSyncThrow,
  deriveDueFollowUps,
  followUpFor,
  reviewAt,
  reviewForFollowUp,
  type DueFollowUp,
} from './f04-fixtures';

/** The derivation for one review at `now`, with no follow-up stored yet. */
function dueAt(now: string): readonly DueFollowUp[] {
  return deriveDueFollowUps({
    strengthReviews: [reviewForFollowUp()],
    followUps: [],
    now,
    timeZone: FIXED_TIME_ZONE,
  });
}

describe('AC-F04-3 — the window runs from the next local day through 72 h after reviewedAt', () => {
  it('is not due on the same local day, is due from the next local day, and stops at exactly 72 h', () => {
    const table: readonly (readonly [string, string, boolean])[] = [
      ['0 h: the same instant as the review (local 13:00)', REVIEWED_AT_DAY6, false],
      ['local 23:59 the same day', '2026-12-06T16:59:00.000Z', false],
      ['local 00:00 the next day (next local day begins)', DUE_FROM_DAY7, true],
      ['local 12:59 the next day', '2026-12-07T05:59:00.000Z', true],
      ['the injected FIXED_NOW (local 13:00 the next day)', FIXED_NOW, true],
      ['71 h 59 m after reviewedAt', '2026-12-09T05:59:00.000Z', true],
      ['72 h exactly', DUE_UNTIL_AFTER_DAY6, false],
      ['72 h 1 m after reviewedAt', '2026-12-09T06:01:00.000Z', false],
    ];

    for (const [label, now, expected] of table) {
      const result = dueAt(now);

      expect(
        result.length === 1,
        `${label}: expected ${expected ? 'due' : 'not due'}, got ${JSON.stringify(result)}`,
      ).toBe(expected);
    }
  });

  it('reports the contract fields of a due follow-up: review id, session date, dueFrom and dueUntil', () => {
    const review = reviewForFollowUp();
    const due = dueAt('2026-12-09T05:59:00.000Z');

    expect(due, '71 h 59 m is still inside the window').toHaveLength(1);

    const fact = due[0] as DueFollowUp;

    expect(fact.strengthReviewId, 'the review the follow-up belongs to').toBe(FOLLOW_UP_REVIEW_ID);
    expect(fact.sessionDate, 'the session date of the review').toBe(review.date);
    expect(typeof fact.dueFrom, 'dueFrom is a string').toBe('string');
    expect(typeof fact.dueUntil, 'dueUntil is a string').toBe('string');
    expect(
      Date.parse(fact.dueFrom),
      'dueFrom is the next local day (2026-12-07 00:00 in Asia/Jakarta = 2026-12-06T17:00Z)',
    ).toBe(Date.parse(DUE_FROM_DAY7));
    expect(Date.parse(fact.dueUntil), 'dueUntil is reviewedAt + 72 h').toBe(
      Date.parse(REVIEWED_AT_DAY6) + 72 * 3_600_000,
    );
  });

  it('crosses a month boundary and a leap day at local midnight', () => {
    // 2026-01-31T20:00Z is 2026-02-01 03:00 local: the next local day is 2026-02-02 00:00 local
    // = 2026-02-01T17:00Z (midnight across the month boundary).
    const monthReview = reviewAt('2026-01-31T20:00:00.000Z', {
      id: FOLLOW_UP_REVIEW_ID,
      date: '2026-02-01',
    });
    const isDue = (review: typeof monthReview, now: string): boolean =>
      deriveDueFollowUps({
        strengthReviews: [review],
        followUps: [],
        now,
        timeZone: FIXED_TIME_ZONE,
      }).length === 1;

    expect(isDue(monthReview, '2026-02-01T16:59:59.000Z'), 'local 2026-02-01 23:59:59').toBe(false);
    expect(isDue(monthReview, '2026-02-01T17:00:00.000Z'), 'local 2026-02-02 00:00:00').toBe(true);

    // 2028 is a leap year: 2028-02-28T18:00Z is 2028-02-29 01:00 local, so the next local day is
    // 2028-03-01 00:00 local = 2028-02-29T17:00Z (midnight after the leap day).
    const leapReview = reviewAt('2028-02-28T18:00:00.000Z', {
      id: FOLLOW_UP_REVIEW_ID,
      date: '2028-02-29',
    });

    expect(isDue(leapReview, '2028-02-29T16:59:59.000Z'), 'local 2028-02-29 23:59:59').toBe(false);
    expect(isDue(leapReview, '2028-02-29T17:00:00.000Z'), 'local 2028-03-01 00:00:00').toBe(true);
  });

  it('is skipped by a non-deleted follow-up of that review and returns when the only follow-up is a tombstone', () => {
    const review = reviewForFollowUp();

    const live = deriveDueFollowUps({
      strengthReviews: [review],
      followUps: [followUpFor(review.id)],
      now: FIXED_NOW,
      timeZone: FIXED_TIME_ZONE,
    });

    expect(live, 'an existing live NextDayFollowUp skips the review').toEqual([]);

    const tombstoned = deriveDueFollowUps({
      strengthReviews: [review],
      followUps: [followUpFor(review.id, { deletedAt: '2026-12-07T01:00:00.000Z' })],
      now: FIXED_NOW,
      timeZone: FIXED_TIME_ZONE,
    });

    expect(tombstoned, 'a tombstoned follow-up does not skip the review').toHaveLength(1);
    expect(tombstoned[0]?.strengthReviewId).toBe(review.id);

    const otherReview = deriveDueFollowUps({
      strengthReviews: [review],
      followUps: [followUpFor(SECOND_FOLLOW_UP_REVIEW_ID)],
      now: FIXED_NOW,
      timeZone: FIXED_TIME_ZONE,
    });

    expect(otherReview, 'a follow-up of another review skips nothing').toHaveLength(1);
  });

  it('orders due follow-ups oldest first and lists nothing when no review is due', () => {
    const older = reviewAt('2026-12-05T06:00:00.000Z', {
      id: OLDER_REVIEW_ID,
      date: '2026-12-05',
    });
    const newer = reviewForFollowUp();

    const result = deriveDueFollowUps({
      strengthReviews: [newer, older],
      followUps: [],
      now: FIXED_NOW,
      timeZone: FIXED_TIME_ZONE,
    });

    expect(result.length, 'both reviews are inside their windows at FIXED_NOW').toBe(2);
    expect(
      result.map((due) => due.strengthReviewId),
      'oldest first',
    ).toEqual([OLDER_REVIEW_ID, FOLLOW_UP_REVIEW_ID]);
    expect(result.map((due) => due.sessionDate)).toEqual(['2026-12-05', '2026-12-06']);

    expect(
      deriveDueFollowUps({
        strengthReviews: [],
        followUps: [],
        now: FIXED_NOW,
        timeZone: FIXED_TIME_ZONE,
      }),
      'no saved strength review means nothing is due',
    ).toEqual([]);
  });
});

describe('AC-F04-3 — pure: the clock and the zone are injected, an invalid instant raises RangeError', () => {
  it('throws RangeError for an invalid now or an unknown zone and mutates nothing', () => {
    const review = reviewForFollowUp();
    const before = JSON.stringify(review);

    for (const now of ['', 'not-a-date', '2026-13-40T00:00:00.000Z']) {
      const error = captureSyncThrow(() =>
        deriveDueFollowUps({
          strengthReviews: [review],
          followUps: [],
          now,
          timeZone: FIXED_TIME_ZONE,
        }),
      );

      expect(
        error instanceof RangeError,
        `now=${JSON.stringify(now)} must raise a RangeError, got ${String(error)}`,
      ).toBe(true);
    }

    const zoneError = captureSyncThrow(() =>
      deriveDueFollowUps({
        strengthReviews: [review],
        followUps: [],
        now: FIXED_NOW,
        timeZone: 'Not/AZone',
      }),
    );

    expect(
      zoneError instanceof RangeError,
      `an unknown zone must raise a RangeError, got ${String(zoneError)}`,
    ).toBe(true);
    expect(JSON.stringify(review), 'the derivation never mutates its input').toBe(before);
  });
});
