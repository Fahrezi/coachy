/**
 * Actual training summaries and expected race times (rework Phase 14, old rework plan Tasks 9-11).
 *
 * Pure and deterministic: no clock, no I/O, no randomness. Every VDOT and equivalent time is
 * computed through the existing fitness model (`vdotFromResult`, `equivalentTime`, `FITNESS_CONFIG`);
 * this module only aggregates actual activity data and applies the frozen insights config.
 * Display-only: nothing here mutates a plan or recommendation.
 */
import { FITNESS_CONFIG } from './config';
import { equivalentTime } from './equivalent-time';
import { vdotFromResult } from './vdot';

/** One frozen thresholds/weights object for actual summaries and expected times. */
export interface InsightsConfig {
  readonly rollingWindowDays: number;
  readonly raceAnchorWindowDays: number;
  readonly onTargetToleranceSecPerKm: number;
  readonly kindWeights: {
    readonly quality: number;
    readonly long: number;
    readonly easy: number;
    readonly other: number;
  };
  readonly fatigueRpeThreshold: number;
  readonly fatigueFeltStrengthThreshold: number;
  readonly fatigueDampingFactor: number;
  readonly strengthFatigueRpeThreshold: number;
  readonly strengthFatigueFeelThreshold: number;
  readonly maxSessionAdjustment: number;
  readonly maxTotalAdjustment: number;
  readonly mediumConfidenceSessions: number;
  readonly highConfidenceSessions: number;
}

export const INSIGHTS_CONFIG: InsightsConfig = Object.freeze<InsightsConfig>({
  rollingWindowDays: 42,
  raceAnchorWindowDays: 56,
  onTargetToleranceSecPerKm: 5,
  kindWeights: Object.freeze({
    quality: 1,
    long: 0.85,
    easy: 0.65,
    other: 0.5,
  }),
  fatigueRpeThreshold: 8,
  fatigueFeltStrengthThreshold: 2,
  fatigueDampingFactor: 0.35,
  strengthFatigueRpeThreshold: 8,
  strengthFatigueFeelThreshold: 2,
  maxSessionAdjustment: 2.5,
  maxTotalAdjustment: 2.5,
  mediumConfidenceSessions: 3,
  highConfidenceSessions: 6,
});

/* Structural inputs: real shared records satisfy these without a cast. */

export interface InsightPlannedTarget {
  readonly label: string;
  readonly paceSecPerKm: number | null;
}

export interface InsightPlannedSession {
  readonly id: string;
  readonly weekNo: number;
  readonly date: string;
  readonly slot: string;
  readonly kind: string;
  readonly title: string;
  readonly plannedDistanceM: number;
  readonly targets: readonly InsightPlannedTarget[];
}

export interface InsightPlanWeek {
  readonly weekNo: number;
  readonly startDate: string;
  readonly sessions: readonly InsightPlannedSession[];
}

export interface InsightPlan {
  readonly weeks: readonly InsightPlanWeek[];
}

export interface InsightActivity {
  readonly id: string;
  readonly localDate: string;
  readonly distanceM: number;
  readonly movingTimeS: number;
  readonly plannedSessionId: string | null;
  readonly deletedAt?: string | null;
}

export interface InsightRunReview {
  readonly plannedSessionId: string | null;
  readonly sessionDate: string;
  readonly rpe: number | null;
  readonly feltStrength: number | null;
  readonly deletedAt?: string | null;
}

export interface InsightStrengthReview {
  readonly date: string;
  readonly rpe: number;
  readonly strengthFeel: number;
  readonly deletedAt?: string | null;
}

export interface InsightRaceResult {
  readonly distance_m: number;
  readonly time_s: number;
  readonly date: string;
  readonly allOut: boolean;
}

export type ComparisonStatus = 'faster' | 'slower' | 'on_target' | 'unknown';

export interface SessionActual {
  readonly sessionId: string;
  readonly weekNo: number;
  readonly date: string;
  readonly title: string;
  readonly kind: string;
  readonly plannedDistanceM: number;
  readonly actualDistanceM: number;
  readonly actualDurationS: number;
  readonly actualPaceSecPerKm: number;
  readonly plannedPaceSecPerKm: number | null;
  readonly paceDeltaSecPerKm: number | null;
  readonly distanceDeltaM: number;
  readonly status: ComparisonStatus;
}

export interface WeekActual {
  readonly weekNo: number;
  readonly startDate: string;
  readonly sessionCount: number;
  readonly plannedDistanceM: number;
  readonly actualDistanceM: number;
  readonly distanceDeltaM: number;
  readonly avgDistanceDeltaM: number;
  readonly actualDurationS: number;
  readonly actualAvgPaceSecPerKm: number | null;
  readonly plannedAvgPaceSecPerKm: number | null;
  readonly paceDeltaSecPerKm: number | null;
  readonly status: ComparisonStatus;
}

export interface PlanActual {
  readonly sessionCount: number;
  readonly plannedDistanceM: number;
  readonly actualDistanceM: number;
  readonly distanceDeltaM: number;
  readonly avgDistanceDeltaM: number;
  readonly actualDurationS: number;
  readonly actualAvgPaceSecPerKm: number | null;
  readonly plannedAvgPaceSecPerKm: number | null;
  readonly paceDeltaSecPerKm: number | null;
  readonly status: ComparisonStatus;
}

export interface ActualSummary {
  readonly sessions: readonly SessionActual[];
  readonly weeks: readonly WeekActual[];
  readonly planAvg: PlanActual | null;
}

export interface SummarizeActualsInput {
  readonly plan: InsightPlan | null;
  readonly activities: readonly InsightActivity[];
  readonly runReviews: readonly InsightRunReview[];
  readonly nowLocalDate: string;
}

export type InsightReasonCode =
  | 'recent_race_anchor'
  | 'faster_sessions'
  | 'slower_sessions'
  | 'steady_sessions'
  | 'fatigue_damped'
  | 'strength_fatigue_damped'
  | 'no_sessions'
  | 'limited_history';

export type RaceDistanceM = 5000 | 10000 | 21097.5 | 42195;

export interface RaceTimePrediction {
  readonly distanceM: RaceDistanceM;
  readonly timeS: number;
}

export interface RaceTimeEstimate {
  readonly vdotEstimate: number;
  readonly confidence: 'low' | 'medium' | 'high';
  readonly reasons: readonly InsightReasonCode[];
  readonly times: readonly RaceTimePrediction[];
}

export interface EstimateRaceTimesInput {
  readonly currentVdot: number;
  readonly baselineVdot?: number;
  readonly results: readonly InsightRaceResult[];
  readonly actualSummaries: ActualSummary;
  readonly runReviews: readonly InsightRunReview[];
  readonly strengthReviews: readonly InsightStrengthReview[];
  /** Local date used for rolling-window decay and race-anchor recency. */
  readonly nowLocalDate?: string;
}

const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 86_400_000;

function dayNumber(value: string): number | null {
  const match = DAY_RE.exec(value);

  if (match === null) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ms = Date.UTC(year, month - 1, day);
  const check = new Date(ms);

  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  return Math.floor(ms / DAY_MS);
}

function comparisonStatus(delta: number | null, tolerance: number): ComparisonStatus {
  if (delta === null || !Number.isFinite(delta)) {
    return 'unknown';
  }
  if (delta <= -tolerance) {
    return 'faster';
  }
  if (delta >= tolerance) {
    return 'slower';
  }
  return 'on_target';
}

/** True when a session/activity date is today or earlier. */
function notAfter(date: string, today: string): boolean {
  const dateDay = dayNumber(date);
  const todayDay = dayNumber(today);

  return dateDay !== null && todayDay !== null && dateDay <= todayDay;
}

function plannedPaceOf(session: InsightPlannedSession): number | null {
  const withPace = session.targets.find(
    (target) => target.paceSecPerKm !== null && Number.isFinite(target.paceSecPerKm),
  );

  return withPace?.paceSecPerKm ?? null;
}

function aggregate(
  sessions: readonly SessionActual[],
  tolerance: number,
): {
  readonly plannedDistanceM: number;
  readonly actualDistanceM: number;
  readonly distanceDeltaM: number;
  readonly actualDurationS: number;
  readonly actualAvgPaceSecPerKm: number | null;
  readonly plannedAvgPaceSecPerKm: number | null;
  readonly paceDeltaSecPerKm: number | null;
  readonly status: ComparisonStatus;
} {
  let plannedDistanceM = 0;
  let actualDistanceM = 0;
  let actualDurationS = 0;
  let comparedDistanceM = 0;
  let comparedDurationS = 0;
  let plannedPaceDistanceWeighted = 0;
  let plannedPaceWeightM = 0;

  for (const session of sessions) {
    plannedDistanceM += session.plannedDistanceM;
    actualDistanceM += session.actualDistanceM;
    actualDurationS += session.actualDurationS;
    if (session.plannedPaceSecPerKm !== null) {
      // Pace delta compares the same targeted sessions on both sides, weighted by actual
      // distance so sessions without a pace target do not skew the comparison.
      comparedDistanceM += session.actualDistanceM;
      comparedDurationS += session.actualDurationS;
      plannedPaceDistanceWeighted += session.plannedPaceSecPerKm * session.actualDistanceM;
      plannedPaceWeightM += session.actualDistanceM;
    }
  }

  const actualAvgPaceSecPerKm =
    actualDistanceM > 0 ? actualDurationS / (actualDistanceM / 1000) : null;
  const plannedAvgPaceSecPerKm =
    plannedPaceWeightM > 0 ? plannedPaceDistanceWeighted / plannedPaceWeightM : null;
  const comparedActualPace =
    comparedDistanceM > 0 ? comparedDurationS / (comparedDistanceM / 1000) : null;
  const paceDeltaSecPerKm =
    comparedActualPace !== null && plannedAvgPaceSecPerKm !== null
      ? comparedActualPace - plannedAvgPaceSecPerKm
      : null;

  return {
    plannedDistanceM,
    actualDistanceM,
    distanceDeltaM: actualDistanceM - plannedDistanceM,
    actualDurationS,
    actualAvgPaceSecPerKm,
    plannedAvgPaceSecPerKm,
    paceDeltaSecPerKm,
    status: comparisonStatus(paceDeltaSecPerKm, tolerance),
  };
}

/**
 * Summarize completed planned run sessions: per-session actual vs planned pace, per-week averages
 * and the plan-wide average. Uncompleted, unmatched, strength, future and deleted records are
 * ignored; every number is deterministic from the inputs.
 *
 * @throws {RangeError} when `nowLocalDate` is not a real `YYYY-MM-DD` date.
 */
export function summarizeActuals(
  input: SummarizeActualsInput,
  config: InsightsConfig = INSIGHTS_CONFIG,
): ActualSummary {
  const { plan, activities, nowLocalDate } = input;

  if (dayNumber(nowLocalDate) === null) {
    throw new RangeError(
      `Expected nowLocalDate to be a local date as YYYY-MM-DD, received ${JSON.stringify(nowLocalDate)}`,
    );
  }

  if (plan === null) {
    return { sessions: [], weeks: [], planAvg: null };
  }

  const liveActivities = activities.filter(
    (activity) =>
      (activity.deletedAt === undefined || activity.deletedAt === null) &&
      Number.isFinite(activity.distanceM) &&
      activity.distanceM > 0 &&
      Number.isFinite(activity.movingTimeS) &&
      activity.movingTimeS > 0 &&
      notAfter(activity.localDate, nowLocalDate),
  );

  const linked = new Map<string, InsightActivity[]>();
  const unlinkedByDate = new Map<string, InsightActivity[]>();

  for (const activity of liveActivities) {
    if (activity.plannedSessionId !== null) {
      const bucket = linked.get(activity.plannedSessionId) ?? [];
      bucket.push(activity);
      linked.set(activity.plannedSessionId, bucket);
    } else {
      const bucket = unlinkedByDate.get(activity.localDate) ?? [];
      bucket.push(activity);
      unlinkedByDate.set(activity.localDate, bucket);
    }
  }

  const weeks = plan.weeks.slice().sort((left, right) => left.weekNo - right.weekNo);
  const sessionRows: SessionActual[] = [];

  for (const week of weeks) {
    const sessions = week.sessions
      .slice()
      .sort((left, right) =>
        left.date === right.date ? left.id.localeCompare(right.id) : left.date.localeCompare(right.date),
      );

    for (const session of sessions) {
      if (session.slot === 'strength' || !notAfter(session.date, nowLocalDate)) {
        continue;
      }

      const matched = linked.get(session.id) ?? unlinkedByDate.get(session.date) ?? [];

      if (matched.length === 0) {
        continue;
      }

      let actualDistanceM = 0;
      let actualDurationS = 0;

      for (const activity of matched) {
        actualDistanceM += activity.distanceM;
        actualDurationS += activity.movingTimeS;
      }

      if (actualDistanceM <= 0 || actualDurationS <= 0) {
        continue;
      }

      const actualPaceSecPerKm = actualDurationS / (actualDistanceM / 1000);
      const plannedPaceSecPerKm = plannedPaceOf(session);

      if (!Number.isFinite(actualPaceSecPerKm) || actualPaceSecPerKm <= 0) {
        continue;
      }

      const paceDeltaSecPerKm =
        plannedPaceSecPerKm === null ? null : actualPaceSecPerKm - plannedPaceSecPerKm;

      sessionRows.push({
        sessionId: session.id,
        weekNo: week.weekNo,
        date: session.date,
        title: session.title,
        kind: session.kind,
        plannedDistanceM: session.plannedDistanceM,
        actualDistanceM,
        actualDurationS,
        actualPaceSecPerKm,
        plannedPaceSecPerKm,
        paceDeltaSecPerKm,
        distanceDeltaM: actualDistanceM - session.plannedDistanceM,
        status: comparisonStatus(paceDeltaSecPerKm, config.onTargetToleranceSecPerKm),
      });
    }
  }

  const sessions = sessionRows.sort((left, right) => {
    if (left.weekNo !== right.weekNo) return left.weekNo - right.weekNo;
    if (left.date !== right.date) return left.date.localeCompare(right.date);
    return left.sessionId.localeCompare(right.sessionId);
  });

  const weekNumbers = [...new Set(sessions.map((session) => session.weekNo))].sort(
    (left, right) => left - right,
  );
  const weekRows: WeekActual[] = [];

  for (const weekNo of weekNumbers) {
    const weekSessions = sessions.filter((session) => session.weekNo === weekNo);
    const totals = aggregate(weekSessions, config.onTargetToleranceSecPerKm);
    const startDate = weeks.find((week) => week.weekNo === weekNo)?.startDate ?? weekSessions[0]?.date ?? '';

    weekRows.push({
      weekNo,
      startDate,
      sessionCount: weekSessions.length,
      plannedDistanceM: totals.plannedDistanceM,
      actualDistanceM: totals.actualDistanceM,
      distanceDeltaM: totals.distanceDeltaM,
      avgDistanceDeltaM: totals.distanceDeltaM / weekSessions.length,
      actualDurationS: totals.actualDurationS,
      actualAvgPaceSecPerKm: totals.actualAvgPaceSecPerKm,
      plannedAvgPaceSecPerKm: totals.plannedAvgPaceSecPerKm,
      paceDeltaSecPerKm: totals.paceDeltaSecPerKm,
      status: totals.status,
    });
  }

  const planAvg: PlanActual | null =
    sessions.length === 0
      ? null
      : (() => {
          const totals = aggregate(sessions, config.onTargetToleranceSecPerKm);
          return {
            sessionCount: sessions.length,
            plannedDistanceM: totals.plannedDistanceM,
            actualDistanceM: totals.actualDistanceM,
            distanceDeltaM: totals.distanceDeltaM,
            avgDistanceDeltaM: totals.distanceDeltaM / sessions.length,
            actualDurationS: totals.actualDurationS,
            actualAvgPaceSecPerKm: totals.actualAvgPaceSecPerKm,
            plannedAvgPaceSecPerKm: totals.plannedAvgPaceSecPerKm,
            paceDeltaSecPerKm: totals.paceDeltaSecPerKm,
            status: totals.status,
          };
        })();

  return { sessions, weeks: weekRows, planAvg };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function assertPositiveFinite(name: string, value: number): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`Expected ${name} to be a positive finite number, received ${value}`);
  }
}

function kindWeight(kind: string, config: InsightsConfig): number {
  const normal = kind.trim().toLowerCase();

  if (normal.includes('quality') || normal.includes('tempo') || normal.includes('threshold') || normal.includes('interval') || normal.includes('rep')) {
    return config.kindWeights.quality;
  }
  if (normal.includes('long')) {
    return config.kindWeights.long;
  }
  if (normal.includes('easy') || normal.includes('recovery')) {
    return config.kindWeights.easy;
  }

  return config.kindWeights.other;
}

function reviewForSession(
  session: SessionActual,
  runReviews: readonly InsightRunReview[],
): InsightRunReview | null {
  const live = runReviews.filter((review) => review.deletedAt === undefined || review.deletedAt === null);
  const byId = live.filter((review) => review.plannedSessionId === session.sessionId);

  if (byId.length > 0) {
    return byId[0] ?? null;
  }

  const byDate = live.filter((review) => review.sessionDate === session.date);

  return byDate[0] ?? null;
}

function referenceDay(
  nowLocalDate: string | undefined,
  sessions: readonly SessionActual[],
  results: readonly InsightRaceResult[],
): number | null {
  if (nowLocalDate !== undefined) {
    const day = dayNumber(nowLocalDate);

    if (day === null) {
      throw new RangeError(
        `Expected nowLocalDate to be a local date as YYYY-MM-DD, received ${JSON.stringify(nowLocalDate)}`,
      );
    }

    return day;
  }

  let latest: number | null = null;

  for (const date of [
    ...sessions.map((session) => session.date),
    ...results.map((result) => result.date),
  ]) {
    const day = dayNumber(date);

    if (day !== null && (latest === null || day > latest)) {
      latest = day;
    }
  }

  return latest;
}

function predictionsFor(vdot: number): readonly RaceTimePrediction[] {
  return FITNESS_CONFIG.predictionDistancesM.map((distance) => ({
    distanceM: distance as RaceDistanceM,
    timeS: equivalentTime(vdot, distance),
  }));
}

function recentRaceAnchor(
  results: readonly InsightRaceResult[],
  refDay: number | null,
  config: InsightsConfig,
): number | null {
  let best: { day: number; vdot: number } | null = null;

  for (const result of results) {
    if (!result.allOut) {
      continue;
    }

    const day = dayNumber(result.date);

    if (day === null) {
      continue;
    }

    if (refDay !== null) {
      const age = refDay - day;
      if (age < 0 || age > config.raceAnchorWindowDays) {
        continue;
      }
    }

    let vdot: number;

    try {
      vdot = vdotFromResult(result.distance_m, result.time_s);
    } catch {
      continue;
    }

    if (!Number.isFinite(vdot) || vdot <= 0) {
      continue;
    }

    if (
      best === null ||
      day > best.day ||
      (day === best.day && vdot > best.vdot)
    ) {
      best = { day, vdot };
    }
  }

  return best?.vdot ?? null;
}

/**
 * Estimate expected race times from a current VDOT baseline plus completed session results.
 *
 * A recent all-out race/time trial inside `raceAnchorWindowDays` overrides the rolling estimate.
 * Otherwise session actuals inside `rollingWindowDays` contribute a weighted VDOT adjustment
 * (recency-decayed, kind-weighted, capped, and damped when reviews show high effort / low felt
 * strength). The estimate is display-only and drives `equivalentTime` predictions for 5K, 10K,
 * half marathon and marathon.
 *
 * @throws {RangeError} for a non-positive/non-finite VDOT or an invalid `nowLocalDate`.
 */
export function estimateRaceTimes(
  input: EstimateRaceTimesInput,
  config: InsightsConfig = INSIGHTS_CONFIG,
): RaceTimeEstimate {
  assertPositiveFinite('currentVdot', input.currentVdot);

  if (input.baselineVdot !== undefined) {
    assertPositiveFinite('baselineVdot', input.baselineVdot);
  }

  const baseVdot = input.baselineVdot ?? input.currentVdot;
  const sessions = input.actualSummaries.sessions;
  const refDay = referenceDay(input.nowLocalDate, sessions, input.results);
  const anchorVdot = recentRaceAnchor(input.results, refDay, config);

  if (anchorVdot !== null) {
    return {
      vdotEstimate: anchorVdot,
      confidence: 'high',
      reasons: ['recent_race_anchor'],
      times: predictionsFor(anchorVdot),
    };
  }

  if (sessions.length === 0) {
    return {
      vdotEstimate: baseVdot,
      confidence: 'low',
      reasons: ['no_sessions'],
      times: predictionsFor(baseVdot),
    };
  }

  let weightedSum = 0;
  let weightSum = 0;
  let counted = 0;
  let runFatigueDamped = false;

  for (const session of sessions) {
    const day = dayNumber(session.date);
    if (day === null) {
      continue;
    }

    let age = 0;

    if (refDay !== null) {
      age = refDay - day;
      if (age < 0 || age > config.rollingWindowDays) {
        continue;
      }
    }

    if (
      !Number.isFinite(session.actualDistanceM) ||
      session.actualDistanceM <= 0 ||
      !Number.isFinite(session.actualDurationS) ||
      session.actualDurationS <= 0
    ) {
      continue;
    }

    let performanceVdot: number;

    try {
      performanceVdot = vdotFromResult(session.actualDistanceM, session.actualDurationS);
    } catch {
      continue;
    }

    if (!Number.isFinite(performanceVdot) || performanceVdot <= 0) {
      continue;
    }

    let delta = clamp(
      performanceVdot - baseVdot,
      -config.maxSessionAdjustment,
      config.maxSessionAdjustment,
    );
    const review = reviewForSession(session, input.runReviews);
    const fatigued =
      review !== null &&
      ((review.rpe !== null && review.rpe >= config.fatigueRpeThreshold) ||
        (review.feltStrength !== null &&
          review.feltStrength <= config.fatigueFeltStrengthThreshold));

    if (fatigued && delta > 0) {
      delta *= config.fatigueDampingFactor;
      runFatigueDamped = true;
    }

    const recency =
      refDay === null
        ? 1
        : Math.max(0, 1 - age / (config.rollingWindowDays + 1));
    const weight = kindWeight(session.kind, config) * recency;

    if (!Number.isFinite(weight) || weight <= 0) {
      continue;
    }

    weightedSum += delta * weight;
    weightSum += weight;
    counted += 1;
  }

  if (counted === 0 || weightSum <= 0) {
    return {
      vdotEstimate: baseVdot,
      confidence: 'low',
      reasons: ['no_sessions'],
      times: predictionsFor(baseVdot),
    };
  }

  let adjustment = clamp(weightedSum / weightSum, -config.maxTotalAdjustment, config.maxTotalAdjustment);

  const strengthFatigued = input.strengthReviews.some((review) => {
    if (review.deletedAt !== undefined && review.deletedAt !== null) {
      return false;
    }
    const day = dayNumber(review.date);
    if (day === null) return false;
    if (refDay !== null) {
      const age = refDay - day;
      if (age < 0 || age > config.rollingWindowDays) return false;
    }
    return (
      review.rpe >= config.strengthFatigueRpeThreshold ||
      review.strengthFeel <= config.strengthFatigueFeelThreshold
    );
  });

  if (strengthFatigued && adjustment > 0) {
    adjustment *= config.fatigueDampingFactor;
  }

  const vdotEstimate = Math.max(1, baseVdot + adjustment);
  const confidence: RaceTimeEstimate['confidence'] =
    counted >= config.highConfidenceSessions
      ? 'high'
      : counted >= config.mediumConfidenceSessions
        ? 'medium'
        : 'low';
  const reasons: InsightReasonCode[] = [];

  if (runFatigueDamped) reasons.push('fatigue_damped');
  if (strengthFatigued && adjustment > 0) reasons.push('strength_fatigue_damped');
  if (adjustment > 0.05) reasons.push('faster_sessions');
  else if (adjustment < -0.05) reasons.push('slower_sessions');
  else reasons.push('steady_sessions');
  if (counted < config.mediumConfidenceSessions) reasons.push('limited_history');

  return {
    vdotEstimate,
    confidence,
    reasons,
    times: predictionsFor(vdotEstimate),
  };
}
