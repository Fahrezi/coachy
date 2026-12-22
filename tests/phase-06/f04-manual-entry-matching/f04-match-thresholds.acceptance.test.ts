/**
 * F04 — planned-session matching: the derived status of every session (REQ-F04-4..6,
 * REQ-F04-10; AC-F04-5, AC-F04-7, AC-F04-9, AC-F04-10).
 *
 * Written from the card before the implementation exists, so this suite is expected to fail
 * first (`import/match.ts` is built in parallel). Everything here is pure: a fixed `today`, a
 * fixed plan and fixed activities — no clock, no store, no network (DR-74 §C).
 *
 * The rules being pinned, verbatim from REQ-F04-6 / DR-75 item 3:
 * - `ratio = sum(matched distanceM) / plannedDistanceM`; `>= 0.7` done, `0.3 <= ratio < 0.7`
 *   partial, below that the *date* decides (missed in the past, pending today/future);
 * - strength sessions are always pending (Phase 7 owns strength matching);
 * - same-day matched activities sum; an explicit `plannedSessionId` wins and an activity linked
 *   to another session is not reused as a same-day fallback;
 * - a `plannedDistanceM === 0` run session is pending unless an activity is linked, then done;
 * - the result is pure, deterministic and ordered by `weekNo`, then `date`, then `id`;
 * - `resolvePlannedSessionId` (REQ-F04-4) returns the run session on the activity's `localDate`,
 *   closest planned distance first, lowest `id` on a tie, `null` when there is none.
 */
import type { Activity, Plan } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import {
  DONE_RATIO,
  PARTIAL_RATIO,
  matchActivities,
  resolvePlannedSessionId,
} from '../../../apps/web/src/import/match';

import {
  FUTURE_DATE,
  PAST_DATE,
  TODAY,
  makeActivityOn,
  makePlanFromSessions,
  matchFor,
  sessionId,
  statusesOf,
  type MatchLike,
  ulid,
} from './f04-fixtures';

/* -------------------------------------------------------------------------- */
/* Harness                                                                    */
/* -------------------------------------------------------------------------- */

function singleSessionPlan(plannedDistanceM: number, date = PAST_DATE): Plan {
  return makePlanFromSessions([{ id: 'A1', date, plannedDistanceM }]);
}

function matchesOf(
  plan: Plan | null,
  activities: readonly Activity[],
  today = TODAY,
): readonly MatchLike[] {
  return matchActivities({ plan, activities, today }) as readonly MatchLike[];
}

/* -------------------------------------------------------------------------- */
/* AC-F04-5 — the threshold bands, on both sides of 0.7 and 0.3               */
/* -------------------------------------------------------------------------- */

describe('AC-F04-5 — the 70 % / 30 % bands', () => {
  it('exports the card’s DONE_RATIO 0.7 and PARTIAL_RATIO 0.3', () => {
    expect(DONE_RATIO).toBe(0.7);
    expect(PARTIAL_RATIO).toBe(0.3);
  });

  it('marks exactly 70 % of the planned distance done', () => {
    const plan = singleSessionPlan(10_000);
    const activity = makeActivityOn(PAST_DATE, 7_000, { id: ulid('B1') });

    const match = matchFor(matchesOf(plan, [activity]), sessionIdOf('A1'));

    expect(match.status).toBe('done');
    expect(match.ratio).toBeCloseTo(0.7, 10);
    expect(match.activityIds).toEqual([activity.id]);
  });

  it('marks 6 999 m of a 10 000 m plan (69.9 %) partial', () => {
    const plan = singleSessionPlan(10_000);
    const activity = makeActivityOn(PAST_DATE, 6_999, { id: ulid('B1') });

    const match = matchFor(matchesOf(plan, [activity]), sessionIdOf('A1'));

    expect(match.status).toBe('partial');
    expect(match.ratio).toBeCloseTo(0.6999, 10);
    // Bite control: the boundary really is where the card puts it.
    expect(match.ratio as number).toBeLessThan(DONE_RATIO);
  });

  it('marks exactly 30 % of the planned distance partial', () => {
    const plan = singleSessionPlan(10_000);
    const activity = makeActivityOn(PAST_DATE, 3_000, { id: ulid('B1') });

    const match = matchFor(matchesOf(plan, [activity]), sessionIdOf('A1'));

    expect(match.status).toBe('partial');
    expect(match.ratio).toBeCloseTo(0.3, 10);
  });

  it('marks 2 999 m of a 10 000 m plan (below 30 %) missed on a past date, activity still listed', () => {
    const plan = singleSessionPlan(10_000);
    const activity = makeActivityOn(PAST_DATE, 2_999, { id: ulid('B1') });

    const match = matchFor(matchesOf(plan, [activity]), sessionIdOf('A1'));

    expect(match.status).toBe('missed');
    expect(match.ratio).toBeCloseTo(0.2999, 10);
    // The activity is still part of the record: only the status verdict is "missed".
    expect(match.activityIds).toEqual([activity.id]);
  });
});

/* -------------------------------------------------------------------------- */
/* AC-F04-7 — missed on app open; strength always pending                     */
/* -------------------------------------------------------------------------- */

describe('AC-F04-7 — dates decide missed vs pending, strength is always pending', () => {
  it('marks a past run with no activity missed and today/future runs pending', () => {
    const plan = makePlanFromSessions([
      { id: 'A1', date: PAST_DATE },
      { id: 'A2', date: TODAY },
      { id: 'A3', date: FUTURE_DATE },
    ]);

    const matches = matchesOf(plan, []);

    expect(statusesOf(matches, idsBySuffix(['A1', 'A2', 'A3']))).toEqual([
      ['A1', 'missed'],
      ['A2', 'pending'],
      ['A3', 'pending'],
    ]);
    expect(matches.map((match) => match.activityIds)).toEqual([[], [], []]);
    expect(matches.map((match) => match.ratio)).toEqual([null, null, null]);
  });

  it('keeps every strength session pending, whatever the date, even with a same-day activity', () => {
    const plan = makePlanFromSessions([
      { id: 'A1', date: PAST_DATE, slot: 'strength' },
      { id: 'A2', date: TODAY, slot: 'strength' },
      { id: 'A3', date: FUTURE_DATE, slot: 'strength' },
    ]);
    // A long run on the past strength day: strength matching is Phase 7's job, not this card's.
    const run = makeActivityOn(PAST_DATE, 20_000, { id: ulid('B1') });

    const matches = matchesOf(plan, [run]);

    expect(statusesOf(matches, idsBySuffix(['A1', 'A2', 'A3']))).toEqual([
      ['A1', 'pending'],
      ['A2', 'pending'],
      ['A3', 'pending'],
    ]);
  });
});

/* -------------------------------------------------------------------------- */
/* AC-F04-9 — summation and explicit links                                    */
/* -------------------------------------------------------------------------- */

describe('AC-F04-9 — same-day activities sum, explicit links win', () => {
  it('sums several unlinked activities on one local date into one ratio', () => {
    const plan = singleSessionPlan(10_000);
    const morning = makeActivityOn(PAST_DATE, 4_000, { id: ulid('B1') });
    const evening = makeActivityOn(PAST_DATE, 4_000, { id: ulid('B2') });

    const match = matchFor(matchesOf(plan, [morning, evening]), sessionIdOf('A1'));

    expect(match.status).toBe('done');
    expect(match.ratio).toBeCloseTo(0.8, 10);
    expect([...match.activityIds].sort()).toEqual([morning.id, evening.id].sort());
  });

  it('uses the explicitly linked activity and does not reuse a linked one for another session', () => {
    const plan = makePlanFromSessions([
      { id: 'A1', date: PAST_DATE, plannedDistanceM: 10_000 },
      { id: 'A2', date: PAST_DATE, plannedDistanceM: 10_000 },
    ]);
    const linked = makeActivityOn(PAST_DATE, 3_000, {
      id: ulid('B1'),
      plannedSessionId: sessionIdOf('A2'),
    });
    const unlinked = makeActivityOn(PAST_DATE, 5_000, { id: ulid('B2') });

    const matches = matchesOf(plan, [linked, unlinked]);
    const first = matchFor(matches, sessionIdOf('A1'));
    const second = matchFor(matches, sessionIdOf('A2'));

    // The linked session sees exactly its own activity, even though a bigger unlinked one exists.
    expect(second.plannedSessionId).toBe(linked.plannedSessionId);
    expect(second.activityIds).toEqual([linked.id]);
    expect(second.ratio).toBeCloseTo(0.3, 10);

    // The unlinked session falls back to the same-day activity that is not linked elsewhere.
    expect(first.activityIds).toEqual([unlinked.id]);
    expect(first.ratio).toBeCloseTo(0.5, 10);
  });
});

/* -------------------------------------------------------------------------- */
/* AC-F04-10 — purity, determinism and ordering                               */
/* -------------------------------------------------------------------------- */

describe('AC-F04-10 — matchActivities is pure, deterministic and ordered', () => {
  it('returns the same result three times and mutates neither the plan nor the activities', () => {
    const plan = makePlanFromSessions([
      { id: 'A1', date: PAST_DATE, plannedDistanceM: 10_000 },
      { id: 'A2', date: TODAY, plannedDistanceM: 8_000 },
    ]);
    const activities = [
      makeActivityOn(PAST_DATE, 7_000, { id: ulid('B1'), plannedSessionId: sessionIdOf('A1') }),
      makeActivityOn(TODAY, 2_000, { id: ulid('B2') }),
    ];
    const before = JSON.stringify({ plan, activities });

    const first = matchActivities({ plan, activities, today: TODAY });
    const second = matchActivities({ plan, activities, today: TODAY });
    const third = matchActivities({ plan, activities, today: TODAY });

    expect(second).toEqual(first);
    expect(third).toEqual(first);
    expect(JSON.stringify({ plan, activities })).toBe(before);
    // REQ-F04-6: statuses are derived, never written onto the plan's sessions.
    for (const week of plan.weeks) {
      for (const session of week.sessions) {
        expect(Object.keys(session)).not.toContain('status');
      }
    }
  });

  it('orders matches by weekNo, then date, then session id', () => {
    const plan = makePlanFromSessions([
      { id: 'A4', weekNo: 2, date: '2026-12-14' },
      { id: 'A3', weekNo: 1, date: '2026-12-08' },
      { id: 'A2', weekNo: 1, date: '2026-12-08' },
      { id: 'A1', weekNo: 1, date: '2026-12-07' },
    ]);

    const matches = matchesOf(plan, []);

    expect(matches.map((match) => match.plannedSessionId)).toEqual([
      sessionIdOf('A1'),
      sessionIdOf('A2'),
      sessionIdOf('A3'),
      sessionIdOf('A4'),
    ]);
    expect(matches.map((match) => match.weekNo)).toEqual([1, 1, 1, 2]);
    expect(matches.map((match) => match.date)).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-08',
      '2026-12-14',
    ]);
  });
});

/* -------------------------------------------------------------------------- */
/* REQ-F04-4 — resolvePlannedSessionId                                        */
/* -------------------------------------------------------------------------- */

describe('REQ-F04-4 — resolvePlannedSessionId', () => {
  it('returns the run session on the activity local date, and null when there is none', () => {
    const plan = makePlanFromSessions([
      { id: 'A1', date: PAST_DATE, plannedDistanceM: 10_000 },
      { id: 'C1', date: TODAY, slot: 'strength' },
    ]);

    // No plan at all.
    expect(resolvePlannedSessionId(null, makeActivityOn(PAST_DATE, 7_000))).toBeNull();
    // The run session on that local date.
    expect(resolvePlannedSessionId(plan, makeActivityOn(PAST_DATE, 7_000))).toBe(sessionIdOf('A1'));
    // A day covered only by a strength session is not a run match.
    expect(resolvePlannedSessionId(plan, makeActivityOn(TODAY, 7_000))).toBeNull();
    // A day the plan does not cover.
    expect(resolvePlannedSessionId(plan, makeActivityOn('2026-11-01', 7_000))).toBeNull();
  });

  it('picks the closest planned distance on a shared date and the lowest id on a tie', () => {
    const spread = makePlanFromSessions([
      { id: 'A1', date: PAST_DATE, plannedDistanceM: 8_000 },
      { id: 'A2', date: PAST_DATE, plannedDistanceM: 12_000 },
    ]);

    expect(resolvePlannedSessionId(spread, makeActivityOn(PAST_DATE, 11_500))).toBe(
      sessionIdOf('A2'),
    );
    expect(resolvePlannedSessionId(spread, makeActivityOn(PAST_DATE, 8_400))).toBe(
      sessionIdOf('A1'),
    );

    const tie = makePlanFromSessions([
      { id: 'A1', date: PAST_DATE, plannedDistanceM: 10_000 },
      { id: 'A2', date: PAST_DATE, plannedDistanceM: 10_000 },
    ]);

    expect(resolvePlannedSessionId(tie, makeActivityOn(PAST_DATE, 10_000))).toBe(sessionIdOf('A1'));
  });
});

/* -------------------------------------------------------------------------- */
/* DR-75 item 3 — a zero-distance run session                                 */
/* -------------------------------------------------------------------------- */

describe('DR-75 item 3 — a zero-distance run session', () => {
  it('is pending without a linked activity and done with one, and its ratio is null', () => {
    const plan = singleSessionPlan(0);
    const session = sessionIdOf('A1');

    const idle = matchFor(matchesOf(plan, []), session);
    expect(idle.status).toBe('pending');
    expect(idle.ratio).toBeNull();

    const linked = makeActivityOn(PAST_DATE, 5_000, {
      id: ulid('B1'),
      plannedSessionId: session,
    });
    const done = matchFor(matchesOf(plan, [linked]), session);
    expect(done.status).toBe('done');
    expect(done.ratio).toBeNull();
    expect(done.activityIds).toEqual([linked.id]);
  });
});

/* -------------------------------------------------------------------------- */
/* Local helpers                                                              */
/* -------------------------------------------------------------------------- */

/** The fixtures' `sessionId`, under the name the assertions read better with. */
const sessionIdOf = sessionId;

/** `{ A1: <ulid> }` for the compact status assertions. */
function idsBySuffix(suffixes: readonly string[]): Record<string, string> {
  return Object.fromEntries(suffixes.map((suffix) => [suffix, sessionId(suffix)]));
}
