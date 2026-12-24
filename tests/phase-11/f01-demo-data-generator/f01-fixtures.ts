/**
 * Phase 11 F01 — shared fixtures and pure helpers for the demo-data generator
 * acceptance suite (F01 card REQ-F01-1..REQ-F01-12; DR-130, DR-131, DR-133).
 *
 * Deterministic: one fixed seed, one fixed Monday start date, civil UTC date
 * arithmetic only (no host timezone, no clock, no unseeded randomness). The
 * generator is called through the public `@coach/shared` barrel so the tests
 * exercise the contractor surface, not a deep import.
 *
 * `START_DATE` (2026-10-05) is a Monday and sits after the Appendix A result
 * (2026-08-23), so the R14 stale-fitness date span (8 weeks) is reachable by the
 * end of the 12-week plan (2026-12-27, 126 days later).
 */
import { selectBaselineVdot, trainingPaces } from '@coach/fitness';
import { DEMO_SEED, generateDemoData } from '@coach/shared';
import type {
  Activity,
  DemoData,
  NextDayFollowUp,
  PlanWeek,
  PlannedSession,
  RunReview,
  StrengthReview,
  StrengthSession,
} from '@coach/shared';

import type { EvaluateContext } from '../../../packages/coach-engine/src/index';

/** The first Monday of week 1 for every QA fixture call (never a host clock). */
export const START_DATE = '2026-10-05';

/** The default demo seed exported by the generator and one distinct seed. */
export const SEED = DEMO_SEED;
export const OTHER_SEED = DEMO_SEED + 1;

/** A second valid Monday, used to prove the start date is honoured. */
export const OTHER_MONDAY = '2026-11-02';

export const WEEKS_REVIEW = 12;
export const WEEKS_TWO_YEAR = 104;

/** The exact eleven DemoData keys (REQ-F01-5; DR-131 C). */
export const DEMO_DATA_KEYS = [
  'activities',
  'followUps',
  'goal',
  'laps',
  'plan',
  'profile',
  'runReviews',
  'settings',
  'strengthReviews',
  'strengthSessions',
  'weeklyReviews',
] as const;

/** The exact eight demoDatasetCounts keys (REQ-F01-11). */
export const DEMO_COUNT_KEYS = [
  'activities',
  'followUps',
  'laps',
  'planWeeks',
  'runReviews',
  'strengthReviews',
  'strengthSessions',
  'weeklyReviews',
] as const;

let cachedReview: DemoData | undefined;
let cachedTwoYear: DemoData | undefined;

/** The cached 12-week review dataset for the fixture seed and start date. */
export function reviewDataset(): DemoData {
  cachedReview ??= generateDemoData({
    seed: SEED,
    startDate: START_DATE,
    weeks: WEEKS_REVIEW,
  });
  return cachedReview;
}

/** The cached 104-week (2-year) dataset for the fixture seed and start date. */
export function twoYearDataset(): DemoData {
  cachedTwoYear ??= generateDemoData({
    seed: SEED,
    startDate: START_DATE,
    weeks: WEEKS_TWO_YEAR,
  });
  return cachedTwoYear;
}

const DAY_MS = 86_400_000;
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

function dateToMs(localDate: string): number {
  const [year, month, day] = localDate.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

/** Civil-calendar add (UTC arithmetic only, never the host timezone). */
export function addDays(localDate: string, days: number): string {
  return new Date(dateToMs(localDate) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Whole days from `start` to `end` (positive when `end` is later). */
export function daysBetween(start: string, end: string): number {
  return Math.round((dateToMs(end) - dateToMs(start)) / DAY_MS);
}

/** Three-letter weekday id of a local date, Monday-first ids as shared uses. */
export function weekdayOf(localDate: string): (typeof WEEKDAYS)[number] {
  return WEEKDAYS[new Date(dateToMs(localDate)).getUTCDay()];
}

/** ISO instant on the end of a local date's UTC day (injected `now` for helpers). */
export function endOfDayIso(localDate: string): string {
  return `${localDate}T23:59:59.000Z`;
}

/** The last calendar date the plan covers (Sunday of the last week). */
export function lastPlanDate(data: DemoData): string {
  const starts = data.plan.weeks.map((week) => week.startDate).sort();
  return addDays(starts[starts.length - 1], 6);
}

/** Plan weeks in ascending weekNo order (never mutates the input). */
export function weeksInOrder(data: DemoData): PlanWeek[] {
  return [...data.plan.weeks].sort((left, right) => left.weekNo - right.weekNo);
}

/** Week number of a local date relative to the plan's week 1 start. */
export function weekNoOf(data: DemoData, localDate: string): number {
  const starts = data.plan.weeks.map((week) => week.startDate).sort();
  return Math.floor(daysBetween(starts[0], localDate) / 7) + 1;
}

/** The plan week containing a local date, if any. */
export function weekOf(data: DemoData, localDate: string): PlanWeek | undefined {
  return data.plan.weeks.find(
    (week) => week.startDate <= localDate && localDate <= addDays(week.startDate, 6),
  );
}

/** Activities ordered like the rule helpers: localDate, startTime, id. */
export function activitiesInOrder(data: DemoData): Activity[] {
  return [...data.activities].sort(
    (left, right) =>
      left.localDate.localeCompare(right.localDate) ||
      left.startTime.localeCompare(right.startTime) ||
      left.id.localeCompare(right.id),
  );
}

/** Run reviews ordered like the rule helpers: sessionDate, reviewedAt, id. */
export function runReviewsInOrder(data: DemoData): RunReview[] {
  return [...data.runReviews].sort(
    (left, right) =>
      left.sessionDate.localeCompare(right.sessionDate) ||
      left.reviewedAt.localeCompare(right.reviewedAt) ||
      left.id.localeCompare(right.id),
  );
}

/** The activity matched to a planned session (explicit id first, then same local date). */
export function activityForSession(data: DemoData, session: PlannedSession): Activity | undefined {
  const explicit = data.activities.find((activity) => activity.plannedSessionId === session.id);
  if (explicit !== undefined) {
    return explicit;
  }
  return data.activities.find(
    (activity) => activity.plannedSessionId === null && activity.localDate === session.date,
  );
}

/** The run review matched to a planned session (explicit id first, then same session date). */
export function reviewForSession(data: DemoData, session: PlannedSession): RunReview | undefined {
  const explicit = data.runReviews.find((review) => review.plannedSessionId === session.id);
  if (explicit !== undefined) {
    return explicit;
  }
  return data.runReviews.find(
    (review) => review.plannedSessionId === null && review.sessionDate === session.date,
  );
}

/** The logged strength session matched to a planned strength session. */
export function strengthSessionForSession(
  data: DemoData,
  session: PlannedSession,
): StrengthSession | undefined {
  return data.strengthSessions.find(
    (logged) =>
      logged.plannedSessionId === session.id ||
      (logged.plannedSessionId === null &&
        logged.date === session.date &&
        logged.template === session.strengthTemplate),
  );
}

/** The strength reviews linked to a logged strength session (DR-101 link a/b). */
export function strengthReviewsForSession(
  data: DemoData,
  session: StrengthSession,
): StrengthReview[] {
  return data.strengthReviews.filter(
    (review) =>
      (session.plannedSessionId !== null && review.plannedSessionId === session.plannedSessionId) ||
      (review.plannedSessionId === null &&
        review.date === session.date &&
        review.template === session.template),
  );
}

/** The next-day follow-ups linked to one strength review. */
export function followUpsForReview(data: DemoData, review: StrengthReview): NextDayFollowUp[] {
  return data.followUps.filter((followUp) => followUp.strengthReviewId === review.id);
}

/** An `EvaluateContext` for the dataset at the injected `now` (no clock, no I/O). */
export function makeContext(data: DemoData, nowIso: string): EvaluateContext {
  const nowDate = nowIso.slice(0, 10);
  const baseline = selectBaselineVdot(data.profile.results, nowDate);
  if (baseline === null) {
    throw new Error(`fixture: no baseline result at or before ${nowDate}`);
  }
  const paces = trainingPaces(baseline.vdot);
  return {
    profile: data.profile,
    goal: data.goal,
    fitness: { baseline, paces },
    plan: data.plan,
    activities: data.activities,
    strength: {
      sessions: data.strengthSessions,
      reviews: data.strengthReviews,
      followUps: data.followUps,
    },
    runReviews: data.runReviews,
    now: nowIso,
  };
}

/** The full-history context evaluated at the end of the last plan week. */
export function fullContext(data: DemoData): EvaluateContext {
  return makeContext(data, endOfDayIso(lastPlanDate(data)));
}

/** Every local date from the plan's week 1 start through the last plan date. */
export function planDates(data: DemoData): string[] {
  const starts = data.plan.weeks.map((week) => week.startDate).sort();
  const total = daysBetween(starts[0], lastPlanDate(data));
  return Array.from({ length: total + 1 }, (_, index) => addDays(starts[0], index));
}
