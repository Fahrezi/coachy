/**
 * F04 — backfill and the same-local-date rule across zones (REQ-F04-3, REQ-F04-8;
 * AC-F04-6, AC-F04-8).
 *
 * Written from the card before the implementation exists. Two card statements are pinned here
 * that a pure-function suite cannot show on its own:
 * - "missed on app open" is **derived on read** (DR-75 item 4): the matches are recomputed from
 *   whatever the store returns, so an activity saved later flips the verdict, and reading never
 *   writes. The real F01 store runs against a recording `StorageAdapter`, so a `plans` write
 *   would be visible as a defect instead of invisible.
 * - a local date is a local date: the same `17:30Z` activity belongs to `2026-12-23` in
 *   `Asia/Jakarta` and `2026-12-22` in `UTC`, and matches the corresponding session.
 */
import type { Activity } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import { deriveLocalDate } from '../../../apps/web/src/import/activity';
import { createActivityStore } from '../../../apps/web/src/import/activityStore';
import { matchActivities, resolvePlannedSessionId } from '../../../apps/web/src/import/match';

import { createFakeAdapter } from './f04-fakes';
import {
  BACKFILL_DATE,
  FIXED_TIME_ZONE,
  PAST_DATE,
  TODAY,
  ZONE_PAIR_INSTANT,
  ZONE_PAIR_JAKARTA_DATE,
  ZONE_PAIR_UTC_DATE,
  makeActivity,
  makePlanFromSessions,
  matchFor,
  sessionId,
  type MatchLike,
  ulid,
} from './f04-fixtures';

/* -------------------------------------------------------------------------- */
/* AC-F04-8 — backfill matches on the next read, and reading writes nothing    */
/* -------------------------------------------------------------------------- */

describe('AC-F04-8 — a backfilled activity matches on the next read', () => {
  const BACKFILL_RUN: Activity = makeActivity({
    id: ulid('B1'),
    source: 'manual',
    localDate: BACKFILL_DATE,
    startTime: `${BACKFILL_DATE}T00:30:00.000Z`,
    distanceM: 10_000,
    movingTimeS: 3_300,
    plannedSessionId: null,
  });

  it('goes from missed to done once the activity is stored, with no migration step', async () => {
    const plan = makePlanFromSessions([
      { id: 'A1', date: BACKFILL_DATE, plannedDistanceM: 10_000 },
    ]);
    const adapter = createFakeAdapter();
    const store = createActivityStore(adapter);

    const before = matchActivities({
      plan,
      activities: await store.listActivities(),
      today: TODAY,
    }) as readonly MatchLike[];

    expect(matchFor(before, sessionId('A1')).status).toBe('missed');

    await store.saveActivity(BACKFILL_RUN);

    const after = matchActivities({
      plan,
      activities: await store.listActivities(),
      today: TODAY,
    }) as readonly MatchLike[];

    const match = matchFor(after, sessionId('A1'));
    expect(match.status).toBe('done');
    expect(match.activityIds).toEqual([BACKFILL_RUN.id]);
    expect(match.ratio).toBeCloseTo(1, 10);
  });

  it('writes only to the activities collection: the status is never persisted', async () => {
    const plan = makePlanFromSessions([
      { id: 'A1', date: BACKFILL_DATE, plannedDistanceM: 10_000 },
    ]);
    const adapter = createFakeAdapter();
    const store = createActivityStore(adapter);

    await store.listPlans();
    await store.saveActivity(BACKFILL_RUN);
    await store.listActivities();
    matchActivities({ plan, activities: await store.listActivities(), today: TODAY });

    // An app open also reads the plan back and recomputes with no activity at all.
    const storedPlans = await store.listPlans();
    matchActivities({ plan: storedPlans[0] ?? null, activities: [], today: TODAY });

    expect(adapter.writtenCollections()).toEqual(['activities']);
    expect(adapter.calls.filter((call) => call.method === 'write')).toHaveLength(1);
    // REQ-F04-8: a `plans` write would be a defect, not a design choice.
    expect(
      adapter.calls.filter((call) => call.method === 'write' && call.collection === 'plans'),
    ).toEqual([]);
    expect(adapter.rows('plans')).toEqual([]);
  });

  it('leaves a session missed while the plan does not cover the activity date', () => {
    // The uncovered session has to sit in the **past**: REQ-F04-6 gives `pending` to a session
    // dated today or later whatever the activities say, so only a past session can pin "an
    // activity outside the plan window does not rescue this session".
    const uncovered = makePlanFromSessions([{ id: 'A1', date: PAST_DATE }]);
    const covering = makePlanFromSessions([
      { id: 'A1', date: BACKFILL_DATE, plannedDistanceM: 10_000 },
    ]);

    const unmatched = matchActivities({
      plan: uncovered,
      activities: [BACKFILL_RUN],
      today: TODAY,
    }) as readonly MatchLike[];
    const unmatchedMatch = matchFor(unmatched, sessionId('A1'));
    expect(unmatchedMatch.status).toBe('missed');
    // The backfilled activity belongs to 2020-03-14, so it is not counted against another date.
    expect(unmatchedMatch.activityIds).toEqual([]);
    expect(unmatchedMatch.ratio).toBeNull();

    const matched = matchActivities({
      plan: covering,
      activities: [BACKFILL_RUN],
      today: TODAY,
    }) as readonly MatchLike[];
    expect(matchFor(matched, sessionId('A1')).status).toBe('done');
  });
});

/* -------------------------------------------------------------------------- */
/* AC-F04-6 — the same instant is a different local date in a different zone   */
/* -------------------------------------------------------------------------- */

describe('AC-F04-6 — same-local-date matching honours the injected zone', () => {
  it('puts a 17:30Z run on 2026-12-23 in Asia/Jakarta and 2026-12-22 in UTC, matching that session', () => {
    // The zone conversion itself (DR-75 item 6: an explicit IANA zone, never the process TZ).
    expect(deriveLocalDate(ZONE_PAIR_INSTANT, FIXED_TIME_ZONE)).toBe(ZONE_PAIR_JAKARTA_DATE);
    expect(deriveLocalDate(ZONE_PAIR_INSTANT, 'UTC')).toBe(ZONE_PAIR_UTC_DATE);

    const plan = makePlanFromSessions([
      { id: 'A1', date: ZONE_PAIR_UTC_DATE, plannedDistanceM: 10_000 },
      { id: 'A2', date: ZONE_PAIR_JAKARTA_DATE, plannedDistanceM: 10_000 },
    ]);

    const jakartaActivity = makeActivity({
      id: ulid('B1'),
      localDate: deriveLocalDate(ZONE_PAIR_INSTANT, FIXED_TIME_ZONE),
      startTime: ZONE_PAIR_INSTANT,
      distanceM: 10_000,
    });
    const utcActivity = makeActivity({
      id: ulid('B2'),
      localDate: deriveLocalDate(ZONE_PAIR_INSTANT, 'UTC'),
      startTime: ZONE_PAIR_INSTANT,
      distanceM: 10_000,
    });

    // `today` is the Jakarta local date, i.e. the day the app is opened.
    const jakartaMatches = matchActivities({
      plan,
      activities: [jakartaActivity],
      today: ZONE_PAIR_JAKARTA_DATE,
    }) as readonly MatchLike[];

    expect(matchFor(jakartaMatches, sessionId('A2')).status).toBe('done');
    expect(matchFor(jakartaMatches, sessionId('A1')).activityIds).toEqual([]);
    expect(matchFor(jakartaMatches, sessionId('A1')).status).toBe('missed');

    const utcMatches = matchActivities({
      plan,
      activities: [utcActivity],
      today: ZONE_PAIR_JAKARTA_DATE,
    }) as readonly MatchLike[];

    expect(matchFor(utcMatches, sessionId('A1')).status).toBe('done');
    expect(matchFor(utcMatches, sessionId('A2')).status).toBe('pending');

    // The same pair through the REQ-F04-4 link resolver: the activity's own localDate decides.
    expect(resolvePlannedSessionId(plan, jakartaActivity)).toBe(sessionId('A2'));
    expect(resolvePlannedSessionId(plan, utcActivity)).toBe(sessionId('A1'));
  });
});
