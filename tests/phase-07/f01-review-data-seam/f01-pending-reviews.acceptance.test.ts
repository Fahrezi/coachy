/**
 * F01 — `derivePendingReviews` and `countPendingReviews` (AC-F01-5; REQ-F01-5; DR-87).
 *
 * Contract under test (card §Interface Contract, DR-87, `REVIEW_CONFIG`):
 * - the window opens at the session date's **local midnight** and lasts
 *   `REVIEW_CONFIG.lateReviewMaxDays` (7) days, so `[start, start + 7 d)` is
 *   pending and `start + 7 d` is gone; a future session is never pending;
 * - the session is excluded once a run **or** a strength review exists for that
 *   `plannedSessionId`; a tombstoned review (`deletedAt` set) counts as no review;
 * - `isLate` is measured from the session's **local noon** anchor: strictly more
 *   than `REVIEW_CONFIG.lateAfterHours` (12) hours is late, exactly 12 h is not;
 * - `lateByHours` is the same difference, clamped at 0 (shared
 *   `computeLateByHours`), so the label and the stored number agree;
 * - `kind` is `strength` exactly when `slot === 'strength'`, ordering is
 *   `dueInstant` desc then id, invalid `now`/zone raise `RangeError`, input is
 *   never mutated.
 *
 * Every instant is absolute and every zone is injected: no wall clock, no network,
 * no IndexedDB (DR-85). The thresholds are read from `REVIEW_CONFIG`, never
 * duplicated as literals, so a config change is followed rather than re-pinned.
 *
 * Node environment: this suite is pure data and runs without a DOM.
 */
import { describe, expect, it } from 'vitest';
import { REVIEW_CONFIG } from '@coach/shared';
import type { PlannedSession, RunReview, StrengthReview } from '@coach/shared';

import {
  countPendingReviews,
  derivePendingReviews,
  zonedInstantFromLocalDate,
} from '../../../apps/web/src/reviews/pending';
import {
  DAY_MS,
  FIXED_NOW,
  FIXED_TIME_ZONE,
  HOUR_MS,
  RUN_TODAY_ID,
  SECOND_TODAY_ID,
  STRENGTH_YESTERDAY_ID,
  TODAY_ANCHOR,
  TODAY_WINDOW_START,
  captureSyncThrow,
  futureSession,
  makeRunReview,
  makeStrengthReview,
  reviewedSession,
  run7d,
  run8d,
  runToday,
  secondToday,
  strengthYesterday,
  tombstonedSession,
} from './f01-fixtures';

interface DeriveInput {
  sessions: readonly PlannedSession[];
  runReviews: readonly RunReview[];
  strengthReviews: readonly StrengthReview[];
  now: string;
  timeZone: string;
}

/** Call the derivation with the contract's defaults, overriding only what a case needs. */
function derive(overrides: Partial<DeriveInput> = {}): ReturnType<typeof derivePendingReviews> {
  return derivePendingReviews({
    sessions: [],
    runReviews: [],
    strengthReviews: [],
    now: FIXED_NOW,
    timeZone: FIXED_TIME_ZONE,
    ...overrides,
  });
}

/** `windowStart + offset` as a UTC instant (Jakarta has no DST, so this is exact). */
function windowOffset(milliseconds: number): string {
  return new Date(Date.parse(TODAY_WINDOW_START) + milliseconds).toISOString();
}

/** The one pending entry for a single-session input, or a readable failure. */
function only(
  pending: ReturnType<typeof derivePendingReviews>,
): ReturnType<typeof derivePendingReviews>[number] {
  expect(pending, `expected exactly one pending review, got ${pending.length}`).toHaveLength(1);
  return pending[0] as ReturnType<typeof derivePendingReviews>[number];
}

describe('AC-F01-5 — the pending window and the noon anchor', () => {
  it('reports today’s session 1 h past its noon anchor, not late, with the contracted fields', () => {
    const entry = only(derive({ sessions: [runToday()] }));

    expect(Object.keys(entry).sort()).toEqual(
      [
        'dueInstant',
        'isLate',
        'kind',
        'lateByHours',
        'plannedSessionId',
        'sessionDate',
        'title',
      ].sort(),
    );
    expect(entry.plannedSessionId).toBe(RUN_TODAY_ID);
    expect(entry.title).toBe('Synthetic easy run');
    expect(entry.sessionDate).toBe('2026-12-07');
    expect(entry.kind).toBe('run');
    expect(Date.parse(entry.dueInstant)).toBe(Date.parse(TODAY_ANCHOR));
    expect(entry.isLate).toBe(false);
    expect(entry.lateByHours).toBe(1);
  });

  it('reports yesterday’s strength session as late with the stored hour count', () => {
    const entry = only(derive({ sessions: [strengthYesterday()] }));

    expect(entry.kind).toBe('strength');
    // Local noon of 2026-12-06 in Jakarta is 2026-12-06T05:00:00Z: 25 h before FIXED_NOW.
    expect(Date.parse(entry.dueInstant)).toBe(Date.parse('2026-12-06T05:00:00.000Z'));
    expect(entry.isLate).toBe(true);
    expect(entry.lateByHours).toBe(25);
  });

  it('opens the window exactly at local midnight (0 ms is pending, 1 ms early is not)', () => {
    const atStart = only(derive({ sessions: [runToday()], now: TODAY_WINDOW_START }));

    expect(atStart.isLate).toBe(false);
    expect(atStart.lateByHours).toBe(0);

    expect(derive({ sessions: [runToday()], now: windowOffset(-1) })).toEqual([]);
  });

  it('closes the window exactly at 7 days and keeps it open 1 ms earlier', () => {
    // DR-87 fixes the window as the half-open interval
    // `[local 00:00, local 00:00 + lateReviewMaxDays)` — the recorded decision this
    // feature is built to, and the one AC-F01-5's "exactly 7 days / 7 days + 1 s"
    // pair is read against.
    const windowMs = REVIEW_CONFIG.lateReviewMaxDays * DAY_MS;

    expect(derive({ sessions: [runToday()], now: windowOffset(windowMs) })).toEqual([]);
    expect(only(derive({ sessions: [runToday()], now: windowOffset(windowMs - 1) }))).toBeDefined();
  });

  it('is not late at exactly 12 h past the anchor and is late 1 ms later', () => {
    const anchorMs = Date.parse(TODAY_ANCHOR);
    const atTwelve = only(
      derive({ sessions: [runToday()], now: new Date(anchorMs + 12 * HOUR_MS).toISOString() }),
    );

    expect(atTwelve.isLate).toBe(false);
    expect(atTwelve.lateByHours).toBe(12);

    const justAfter = only(
      derive({ sessions: [runToday()], now: new Date(anchorMs + 12 * HOUR_MS + 1).toISOString() }),
    );
    expect(justAfter.isLate).toBe(true);
    // Rounded to 2 dp by the shared helper, so the boundary reads as 12 h.
    expect(justAfter.lateByHours).toBeGreaterThanOrEqual(12);

    // The anchor the window uses is the same function the card exports, so the label
    // and the stored `lateByHours` can never be computed from two different clocks (DR-87).
    const anchor = zonedInstantFromLocalDate(atTwelve.sessionDate, '12:00', FIXED_TIME_ZONE);
    expect(Date.parse(atTwelve.dueInstant)).toBe(Date.parse(anchor));
  });

  it('clamps `lateByHours` at 0 before the anchor instead of going negative', () => {
    const morning = only(derive({ sessions: [runToday()], now: windowOffset(11 * HOUR_MS) }));

    // 11 h after local midnight is 1 h before local noon.
    expect(morning.isLate).toBe(false);
    expect(morning.lateByHours).toBe(0);
  });
});

describe('AC-F01-5 — who is excluded', () => {
  it('excludes a session a run review covers and one a strength review covers', () => {
    expect(
      derive({
        sessions: [reviewedSession()],
        runReviews: [makeRunReview({ plannedSessionId: reviewedSession().id })],
      }),
    ).toEqual([]);

    expect(
      derive({
        sessions: [strengthYesterday()],
        strengthReviews: [makeStrengthReview({ plannedSessionId: STRENGTH_YESTERDAY_ID })],
      }),
    ).toEqual([]);

    // …while an ad-hoc review, which names no planned session, covers nothing.
    expect(
      only(
        derive({
          sessions: [runToday()],
          runReviews: [makeRunReview({ plannedSessionId: null })],
        }),
      ).plannedSessionId,
    ).toBe(RUN_TODAY_ID);
  });

  it('does not treat a tombstoned review as a review', () => {
    const entry = only(
      derive({
        sessions: [tombstonedSession()],
        runReviews: [
          makeRunReview({
            plannedSessionId: tombstonedSession().id,
            deletedAt: '2026-12-07T05:30:00.000Z',
          }),
        ],
      }),
    );

    expect(entry.plannedSessionId).toBe(tombstonedSession().id);
  });

  it('never reports a future session and drops one older than the window', () => {
    const sessions = [futureSession(), run8d(), run7d(), runToday()];
    const reported = derive({ sessions }).map((entry) => entry.plannedSessionId);

    expect(reported).toEqual([RUN_TODAY_ID, run7d().id]);
    expect(reported).not.toContain(futureSession().id);
    expect(reported).not.toContain(run8d().id);
  });
});

describe('AC-F01-5 — ordering and determinism', () => {
  it('orders by `dueInstant` descending, then by id ascending for a tie', () => {
    const ordered = derive({ sessions: [run7d(), strengthYesterday(), runToday()] }).map(
      (entry) => entry.plannedSessionId,
    );

    expect(ordered).toEqual([RUN_TODAY_ID, STRENGTH_YESTERDAY_ID, run7d().id]);

    const tie = derive({ sessions: [secondToday(), runToday()] }).map(
      (entry) => entry.plannedSessionId,
    );
    expect(tie).toEqual([RUN_TODAY_ID, SECOND_TODAY_ID]);
  });

  it('never mutates its input and is deterministic across repeated calls', () => {
    const sessions = [runToday(), strengthYesterday(), reviewedSession()];
    const runReviews = [makeRunReview({ plannedSessionId: reviewedSession().id })];
    const input: DeriveInput = {
      sessions,
      runReviews,
      strengthReviews: [],
      now: FIXED_NOW,
      timeZone: FIXED_TIME_ZONE,
    };

    const before = JSON.stringify(input);
    Object.freeze(input);
    Object.freeze(sessions);
    Object.freeze(runReviews);
    for (const session of sessions) {
      Object.freeze(session);
    }

    const first = derive(input);
    const second = derive(input);

    expect(JSON.stringify(input)).toBe(before);
    expect(second).toEqual(first);
  });

  it('raises RangeError for an unusable `now` and for an unknown zone', () => {
    for (const now of ['not-an-instant', '2026-02-30T00:00:00Z', '']) {
      expect(
        captureSyncThrow(() => derive({ sessions: [runToday()], now })),
        `expected a RangeError for now=${JSON.stringify(now)}`,
      ).toBeInstanceOf(RangeError);
    }

    expect(
      captureSyncThrow(() => derive({ sessions: [runToday()], timeZone: 'Mars/Olympus' })),
    ).toBeInstanceOf(RangeError);
  });

  it('counts what it derived, and an empty input yields an empty list', () => {
    expect(derive()).toEqual([]);
    expect(countPendingReviews([])).toBe(0);

    const pending = derive({ sessions: [runToday(), strengthYesterday(), futureSession()] });
    expect(countPendingReviews(pending)).toBe(pending.length);
    expect(countPendingReviews(pending)).toBe(2);
  });
});
