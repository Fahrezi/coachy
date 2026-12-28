import {
  buildRaceOutlook,
  estimateRaceTimes,
  selectBaselineVdot,
  summarizeActuals,
  type PlanActual,
  type RaceOutlook,
  type RaceTimeEstimate,
} from '@coach/fitness';
import type {
  Activity,
  FitnessProfile,
  Goal,
  Plan,
  RunReview,
  StrengthReview,
} from '@coach/shared';

import { weeksAvailableFor } from '../onboarding/dates';

/**
 * Build the display-only expected-times data for Home and Trends from validated records.
 *
 * Uses the pure `@coach/fitness` insights engine; a missing baseline or an unusable date returns
 * an honest empty estimate instead of inventing a number. Nothing here writes or mutates a plan.
 */
export interface ExpectedTimesSource {
  readonly profile: FitnessProfile | null;
  readonly goal: Goal | null;
  readonly plan: Plan | null;
  readonly activities: readonly Activity[];
  readonly runReviews: readonly RunReview[];
  readonly strengthReviews: readonly StrengthReview[];
  readonly today: string;
}

export interface ExpectedTimesView {
  readonly estimate: RaceTimeEstimate | null;
  readonly actualAvg: PlanActual | null;
  readonly outlook: RaceOutlook | null;
}

const EMPTY: ExpectedTimesView = { estimate: null, actualAvg: null, outlook: null };

export function buildExpectedTimes(source: ExpectedTimesSource): ExpectedTimesView {
  let actualSummary;

  try {
    actualSummary = summarizeActuals({
      plan: source.plan,
      activities: source.activities,
      runReviews: source.runReviews,
      nowLocalDate: source.today,
    });
  } catch {
    return EMPTY;
  }

  let baseline = null;

  if (source.profile !== null && source.today !== '') {
    try {
      baseline = selectBaselineVdot(source.profile.results, source.today);
    } catch {
      baseline = null;
    }
  }

  if (baseline === null) {
    return { estimate: null, actualAvg: actualSummary.planAvg, outlook: null };
  }

  let estimate: RaceTimeEstimate | null = null;

  try {
    estimate = estimateRaceTimes({
      currentVdot: baseline.vdot,
      baselineVdot: baseline.vdot,
      results: source.profile?.results ?? [],
      actualSummaries: actualSummary,
      runReviews: source.runReviews,
      strengthReviews: source.strengthReviews,
      nowLocalDate: source.today,
    });
  } catch {
    estimate = null;
  }

  let outlook: RaceOutlook | null = null;

  if (source.profile !== null && source.goal !== null && source.today !== '') {
    try {
      const weeksAvailable = weeksAvailableFor(source.today, source.goal.raceDate);

      if (weeksAvailable > 0) {
        outlook = buildRaceOutlook({
          profile: source.profile,
          goal: source.goal,
          weeksAvailable,
          today: source.today,
          actualSummaries: actualSummary,
          runReviews: source.runReviews,
          strengthReviews: source.strengthReviews,
        });
      }
    } catch {
      outlook = null;
    }
  }

  return { estimate, actualAvg: actualSummary.planAvg, outlook };
}
