import { describe, expect, it } from 'vitest';

import { buildExpectedTimes } from './expectedTimes';
import { TEST_TODAY, makeMatchedActivity, makePlan, makeProfile, sid } from './fixtures';

describe('buildExpectedTimes', () => {
  it('builds the VDOT-based estimate and actual average from valid records', () => {
    const view = buildExpectedTimes({
      profile: makeProfile(),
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
  });

  it('returns an empty estimate when no profile baseline exists', () => {
    const view = buildExpectedTimes({
      profile: makeProfile({ results: [] }),
      plan: makePlan(),
      activities: [],
      runReviews: [],
      strengthReviews: [],
      today: TEST_TODAY,
    });

    expect(view.estimate).toBeNull();
  });

  it('returns fully empty data for an unusable local date', () => {
    const view = buildExpectedTimes({
      profile: makeProfile(),
      plan: makePlan(),
      activities: [{ ...makeMatchedActivity(), id: sid(777) }],
      runReviews: [],
      strengthReviews: [],
      today: '',
    });

    expect(view).toEqual({ estimate: null, actualAvg: null });
  });

  it('handles a missing plan and profile without throwing', () => {
    const view = buildExpectedTimes({
      profile: null,
      plan: null,
      activities: [],
      runReviews: [],
      strengthReviews: [],
      today: TEST_TODAY,
    });

    expect(view).toEqual({ estimate: null, actualAvg: null });
  });

  it('is deterministic for the same records', () => {
    const source = {
      profile: makeProfile(),
      plan: makePlan(),
      activities: [makeMatchedActivity()],
      runReviews: [],
      strengthReviews: [],
      today: TEST_TODAY,
    };

    expect(buildExpectedTimes(source)).toEqual(buildExpectedTimes(source));
  });
});
