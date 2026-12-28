import { describe, expect, it } from 'vitest';

import { buildExpectedTimes } from './expectedTimes';
import {
  TEST_TODAY,
  makeGoal,
  makeMatchedActivity,
  makePlan,
  makeProfile,
  sid,
} from './fixtures';

const GOAL = makeGoal({ raceDate: '2027-06-28', time_s: 14_400 });

describe('buildExpectedTimes', () => {
  it('builds the VDOT-based estimate, goal outlook and actual average from valid records', () => {
    const view = buildExpectedTimes({
      profile: makeProfile(),
      goal: GOAL,
      plan: makePlan(),
      activities: [makeMatchedActivity()],
      runReviews: [],
      strengthReviews: [],
      today: TEST_TODAY,
    });

    expect(view.estimate).not.toBeNull();
    expect(view.estimate?.confidence).toBe('high');
    expect(view.estimate?.reasons).toContain('recent_race_anchor');
    expect(view.estimate?.times).toHaveLength(4);
    expect(view.actualAvg).not.toBeNull();
    expect(view.outlook).not.toBeNull();
    expect(view.outlook?.goalDistanceM).toBe(GOAL.distance_m);
    expect(view.outlook?.weeksAvailable).toBeGreaterThan(0);
  });

  it('returns an empty estimate when no profile baseline exists', () => {
    const view = buildExpectedTimes({
      profile: makeProfile({ results: [] }),
      goal: GOAL,
      plan: makePlan(),
      activities: [],
      runReviews: [],
      strengthReviews: [],
      today: TEST_TODAY,
    });

    expect(view).toEqual({ estimate: null, actualAvg: null, outlook: null });
  });

  it('returns fully empty data for an unusable local date', () => {
    const view = buildExpectedTimes({
      profile: makeProfile(),
      goal: GOAL,
      plan: makePlan(),
      activities: [{ ...makeMatchedActivity(), id: sid(777) }],
      runReviews: [],
      strengthReviews: [],
      today: '',
    });

    expect(view).toEqual({ estimate: null, actualAvg: null, outlook: null });
  });

  it('handles a missing plan, goal and profile without throwing', () => {
    const view = buildExpectedTimes({
      profile: null,
      goal: null,
      plan: null,
      activities: [],
      runReviews: [],
      strengthReviews: [],
      today: TEST_TODAY,
    });

    expect(view).toEqual({ estimate: null, actualAvg: null, outlook: null });
  });

  it('keeps the estimate but omits the outlook when the goal date has passed', () => {
    const view = buildExpectedTimes({
      profile: makeProfile(),
      goal: makeGoal({ raceDate: '2026-01-01' }),
      plan: makePlan(),
      activities: [makeMatchedActivity()],
      runReviews: [],
      strengthReviews: [],
      today: TEST_TODAY,
    });

    expect(view.estimate).not.toBeNull();
    expect(view.outlook).toBeNull();
  });

  it('is deterministic for the same records', () => {
    const source = {
      profile: makeProfile(),
      goal: GOAL,
      plan: makePlan(),
      activities: [makeMatchedActivity()],
      runReviews: [],
      strengthReviews: [],
      today: TEST_TODAY,
    };

    expect(buildExpectedTimes(source)).toEqual(buildExpectedTimes(source));
  });
});
