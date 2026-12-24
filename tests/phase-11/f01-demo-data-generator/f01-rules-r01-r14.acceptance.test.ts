/**
 * Phase 11 F01 — R01–R14 trigger coverage at the dataset level (AC-F01-6,
 * AC-F01-7; REQ-F01-6 item 10; DR-131 F).
 *
 * Every threshold is read from the rule modules and `REVIEW_CONFIG`/`ENGINE_CONFIG`
 * (`RULE_THRESHOLDS`, `easyHrCeiling`, the rule helpers) — never guessed. The
 * assertions mirror the dataset facts the rules read; the actual `evaluate`
 * firing matrix is F03's job. A trigger that cannot be reached honestly is a
 * generator defect reported by QA, not worked around here.
 */
import { describe, expect, it } from 'vitest';

import { selectBaselineVdot, trainingPaces } from '@coach/fitness';
import { derivePainLevel } from '@coach/shared';
import type { Activity } from '@coach/shared';

import {
  RULE_THRESHOLDS,
  activityPaceSecPerKm,
  classifyActivity,
  easyHrCeiling,
  fastestTargetPace,
  followUpsForStrengthSession,
  hasMatchingActivity,
  hasRaceOrTestMarker,
  isHeavyLegStrength,
  isLongSession,
  isQualitySession,
  isRaceOrTestSession,
  isReviewedAsSkipped,
  isWithinTrailingDays,
  matchSessionForActivity,
  plannedSessionEntries,
  previousNonRecoveryPlanWeeks,
  sortedActivities,
  sortedRunReviews,
  sortedStrengthSessions,
} from '../../../packages/coach-engine/src/rules/rule-helpers';
import {
  addDays,
  daysBetween,
  endOfDayIso,
  fullContext,
  lastPlanDate,
  makeContext,
  planDates,
  reviewDataset,
  runReviewsInOrder,
  weekdayOf,
} from './f01-fixtures';

describe('R01 — volume jump', () => {
  it('has a trailing 7-day distance above 110 % of the previous four non-recovery planned weeks', () => {
    const data = reviewDataset();
    let reachable = false;

    for (const date of planDates(data)) {
      const context = makeContext(data, endOfDayIso(date));
      const weeks = previousNonRecoveryPlanWeeks(context, date, 4);
      if (weeks.length < 4) {
        continue;
      }
      const averageKm = weeks.reduce((sum, week) => sum + week.plannedKm, 0) / weeks.length;
      if (averageKm <= 0) {
        continue;
      }
      const distanceKm =
        sortedActivities(context, date)
          .filter(({ date: activityDate }) =>
            isWithinTrailingDays(activityDate, date, RULE_THRESHOLDS.recentWindowDays),
          )
          .reduce((sum, { activity }) => sum + activity.distanceM, 0) / 1000;
      if (distanceKm > averageKm * RULE_THRESHOLDS.volumeJumpRatio + 1e-9) {
        reachable = true;
        break;
      }
    }

    expect(
      reachable,
      'expected a 7-day volume jump over the previous four non-recovery weeks',
    ).toBe(true);
  });
});

describe('R02 / R03 — missed quality and missed long', () => {
  it('has a planned quality session and a planned long session with no matching activity and no skipped review', () => {
    const data = reviewDataset();
    const context = fullContext(data);
    const lastDate = lastPlanDate(data);
    const entries = plannedSessionEntries(context);
    const activities = sortedActivities(context, lastDate);
    const reviews = sortedRunReviews(context, lastDate);

    const missedQuality = entries.filter(
      ({ session }) =>
        isQualitySession(session) &&
        !hasMatchingActivity(session, activities) &&
        !isReviewedAsSkipped(session, reviews),
    );
    const missedLong = entries.filter(
      ({ session }) =>
        isLongSession(session) &&
        !hasMatchingActivity(session, activities) &&
        !isReviewedAsSkipped(session, reviews),
    );

    expect(missedQuality.length, 'R02 missed quality session').toBeGreaterThanOrEqual(1);
    expect(missedLong.length, 'R03 missed long session').toBeGreaterThanOrEqual(1);
  });
});

describe('R04 — easy run with high heart rate', () => {
  it('has two consecutive easy runs above the calibrated easy-HR ceiling', () => {
    const data = reviewDataset();
    const ceiling = easyHrCeiling(data.profile);
    expect(ceiling, 'profile.maxHr is required for R04 easy_hr_high').not.toBeNull();

    const context = fullContext(data);
    const entries = plannedSessionEntries(context);
    const easyRuns = sortedActivities(context, lastPlanDate(data)).filter(
      ({ activity }) => classifyActivity(activity, entries) === 'easy',
    );
    const hasHr = (activity: Activity): boolean =>
      typeof activity.avgHr === 'number' && Number.isFinite(activity.avgHr);

    let reachable = false;
    for (let index = 1; index < easyRuns.length; index += 1) {
      const previous = easyRuns[index - 1].activity;
      const current = easyRuns[index].activity;
      if (
        hasHr(previous) &&
        hasHr(current) &&
        (previous.avgHr as number) > (ceiling as number) &&
        (current.avgHr as number) > (ceiling as number)
      ) {
        reachable = true;
        break;
      }
    }

    expect(reachable, 'expected two consecutive easy runs above the easy-HR ceiling').toBe(true);
  });
});

describe('R05 — slow quality session', () => {
  it('has two consecutive quality runs more than 15 s/km slower than their target', () => {
    const data = reviewDataset();
    const context = fullContext(data);
    const entries = plannedSessionEntries(context);
    const threshold = RULE_THRESHOLDS.qualitySlowSecondsPerKm;

    const qualityRuns = sortedActivities(context, lastPlanDate(data))
      .map(({ activity }) => {
        const session = matchSessionForActivity(activity, entries);
        if (session === null || !isQualitySession(session)) {
          return null;
        }
        const pace = activityPaceSecPerKm(activity);
        const target = fastestTargetPace(session);
        if (pace === null || target === null) {
          return null;
        }
        return { slowerBy: pace - target };
      })
      .filter((item): item is { slowerBy: number } => item !== null);

    let reachable = false;
    for (let index = 1; index < qualityRuns.length; index += 1) {
      if (
        qualityRuns[index - 1].slowerBy > threshold + 1e-9 &&
        qualityRuns[index].slowerBy > threshold + 1e-9
      ) {
        reachable = true;
        break;
      }
    }

    expect(reachable, 'expected two consecutive quality runs slower than target by > 15 s/km').toBe(
      true,
    );
  });
});

describe('R06 — easy run too fast', () => {
  it('has an easy or long run faster than the easy-range limit (easyFast - 15 s/km)', () => {
    const data = reviewDataset();
    const lastDate = lastPlanDate(data);
    const baseline = selectBaselineVdot(data.profile.results, lastDate);
    expect(baseline, 'a baseline result is required to derive training paces').not.toBeNull();
    const paces = trainingPaces(baseline!.vdot);
    const limit = paces.easyFast - RULE_THRESHOLDS.easyTooFastMarginSecondsPerKm;

    const context = fullContext(data);
    const entries = plannedSessionEntries(context);
    const fastRuns = sortedActivities(context, lastDate).filter(({ activity }) => {
      const kind = classifyActivity(activity, entries);
      if (kind !== 'easy' && kind !== 'long') {
        return false;
      }
      const pace = activityPaceSecPerKm(activity);
      return pace !== null && pace < limit;
    });

    expect(
      fastRuns.length,
      'expected an easy/long run faster than the easy-range limit',
    ).toBeGreaterThanOrEqual(1);
  });
});

describe('R07 — high-RPE run', () => {
  it('has an RPE 9 run review or two RPE 8+ reviews within 5 days', () => {
    const data = reviewDataset();
    const reviews = runReviewsInOrder(data);
    const veryHard = reviews.some(
      (review) => review.rpe !== null && review.rpe >= RULE_THRESHOLDS.highRpeOnce,
    );
    let pair = false;
    for (let index = 1; index < reviews.length; index += 1) {
      const previous = reviews[index - 1];
      const current = reviews[index];
      if (
        previous.rpe !== null &&
        current.rpe !== null &&
        previous.rpe >= RULE_THRESHOLDS.highRpePair &&
        current.rpe >= RULE_THRESHOLDS.highRpePair &&
        daysBetween(previous.sessionDate, current.sessionDate) <=
          RULE_THRESHOLDS.highRpePairWindowDays
      ) {
        pair = true;
        break;
      }
    }

    expect(veryHard || pair, 'expected an RPE 9 or an RPE 8 pair within 5 days').toBe(true);
  });
});

describe('R08 — pain', () => {
  it('has a run review whose derived pain level is pain', () => {
    const data = reviewDataset();
    const painReviews = data.runReviews.filter(
      (review) => derivePainLevel(review.pain) === 'pain' || review.painLevel === 'pain',
    );
    expect(painReviews.length).toBeGreaterThanOrEqual(1);
  });
});

describe('R09 — fueling reminder at the long-run threshold', () => {
  it('has a long run of at least 18 km matched to a long planned session', () => {
    const data = reviewDataset();
    const context = fullContext(data);
    const entries = plannedSessionEntries(context);
    const thresholdM = RULE_THRESHOLDS.fuelingLongRunKm * 1000;
    const longRuns = sortedActivities(context, lastPlanDate(data)).filter(
      ({ activity }) => activity.distanceM >= thresholdM,
    );

    expect(longRuns.length, 'expected a run of at least 18 km').toBeGreaterThanOrEqual(1);
    const longest = longRuns[longRuns.length - 1];
    const matched = matchSessionForActivity(longest.activity, entries);
    expect(matched, 'the >= 18 km run must match a planned session').not.toBeNull();
    expect(isLongSession(matched!)).toBe(true);
  });
});

describe('R10 — strength conflict', () => {
  it('has heavy leg strength within 48 hours before a quality session without a low-soreness override', () => {
    const data = reviewDataset();
    const context = fullContext(data);
    const qualitySessions = plannedSessionEntries(context).filter(({ session }) =>
      isQualitySession(session),
    );
    const strengthSessions = sortedStrengthSessions(context, lastPlanDate(data));

    let reachable = false;
    for (const { session: strength } of strengthSessions) {
      if (!isHeavyLegStrength(strength)) {
        continue;
      }
      const conflict = qualitySessions.find(({ session: quality }) => {
        const differenceDays = daysBetween(strength.date, quality.date);
        return differenceDays > 0 && differenceDays <= 2;
      });
      if (conflict === undefined) {
        continue;
      }
      const followUps = followUpsForStrengthSession(context, strength);
      const latest = followUps.length > 0 ? followUps[followUps.length - 1] : null;
      if (latest === null || latest.legSoreness >= RULE_THRESHOLDS.sorenessWarnMin) {
        reachable = true;
        break;
      }
    }

    expect(reachable, 'expected heavy leg strength within 48 h before a quality session').toBe(
      true,
    );
  });
});

describe('R11 / R12 — readiness check and easy trend', () => {
  it('has a race/test activity and easy runs in both 14-day trend windows', () => {
    const data = reviewDataset();
    const context = fullContext(data);
    const lastDate = lastPlanDate(data);
    const entries = plannedSessionEntries(context);
    const activities = sortedActivities(context, lastDate);

    const raceOrTest = activities.filter(({ activity }) => {
      const matched = matchSessionForActivity(activity, entries);
      return (
        (matched !== null && isRaceOrTestSession(matched)) || hasRaceOrTestMarker(activity, matched)
      );
    });
    expect(raceOrTest.length, 'R11 race/test activity').toBeGreaterThanOrEqual(1);

    const easy = activities.filter(
      ({ activity }) => classifyActivity(activity, entries) === 'easy',
    );
    const window = RULE_THRESHOLDS.easyTrendWindowDays;
    const candidateDates = [
      ...planDates(data),
      ...Array.from({ length: 28 }, (_, index) => addDays(lastDate, index + 1)),
    ];
    let trendReachable = false;
    for (const nowDate of candidateDates) {
      const ages = easy.map(({ activity }) => daysBetween(activity.localDate, nowDate));
      const recent = ages.some((age) => age >= 0 && age < window);
      const prior = ages.some((age) => age >= window && age < window * 2);
      if (recent && prior) {
        trendReachable = true;
        break;
      }
    }
    expect(trendReachable, 'R12 easy runs in both 14-day windows').toBe(true);
  });
});

describe('R13 / R14 — back-to-back pair and stale-fitness date span', () => {
  it('has a slow Saturday quality before a Sunday long and a profile result older than 8 weeks', () => {
    const data = reviewDataset();
    const context = fullContext(data);
    const lastDate = lastPlanDate(data);
    const entries = plannedSessionEntries(context);
    const activities = sortedActivities(context, lastDate);

    let backToBack = false;
    for (const { activity } of activities) {
      if (weekdayOf(activity.localDate) !== 'sat') {
        continue;
      }
      const matched = matchSessionForActivity(activity, entries);
      if (matched === null || !isQualitySession(matched)) {
        continue;
      }
      const pace = activityPaceSecPerKm(activity);
      const target = fastestTargetPace(matched);
      if (pace === null || target === null) {
        continue;
      }
      if (!(pace - target > RULE_THRESHOLDS.backToBackMarginSecondsPerKm + 1e-9)) {
        continue;
      }
      const sunday = addDays(activity.localDate, 1);
      if (entries.some(({ session }) => session.date === sunday && isLongSession(session))) {
        backToBack = true;
        break;
      }
    }
    expect(backToBack, 'R13 slow Saturday quality before a Sunday long').toBe(true);

    const resultDates = data.profile.results.map((result) => result.date).sort();
    expect(resultDates).toContain('2026-08-23');
    const latestResultDate = resultDates[resultDates.length - 1];
    expect(
      daysBetween(latestResultDate, lastDate),
      'R14 latest profile result must be older than 8 weeks by the end of the plan',
    ).toBeGreaterThan(RULE_THRESHOLDS.staleFitnessDays);
  });
});
