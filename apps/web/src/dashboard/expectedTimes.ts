import {
  estimateRaceTimes,
  selectBaselineVdot,
  summarizeActuals,
  type PlanActual,
  type RaceTimeEstimate,
} from '@coach/fitness';
import type {
  Activity,
  FitnessProfile,
  Plan,
  RunReview,
  StrengthReview,
} from '@coach/shared';

/**
 * Build the display-only expected-times data for Home and Trends from validated records.
 *
 * Uses the pure `@coach/fitness` insights engine; a missing baseline or an unusable date returns
 * an honest empty estimate instead of inventing a number. Nothing here writes or mutates a plan.
 */
export interface ExpectedTimesSource {
  readonly profile: FitnessProfile | null;
  readonly plan: Plan | null;
  readonly activities: readonly Activity[];
  readonly runReviews: readonly RunReview[];
  readonly strengthReviews: readonly StrengthReview[];
  readonly today: string;
}

export interface ExpectedTimesView {
  readonly estimate: RaceTimeEstimate | null;
  readonly actualAvg: PlanActual | null;
}

const EMPTY: ExpectedTimesView = { estimate: null, actualAvg: null };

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
    return { estimate: null, actualAvg: actualSummary.planAvg };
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

  return { estimate, actualAvg: actualSummary.planAvg };
}
