import {
  activitySchema,
  fitnessProfileSchema,
  goalSchema,
  nextDayFollowUpSchema,
  planSchema,
  runReviewSchema,
  strengthReviewSchema,
  strengthSessionSchema,
  weeklyReviewSchema,
  type Activity,
  type FitnessProfile,
  type Goal,
  type NextDayFollowUp,
  type Plan,
  type RunReview,
  type StrengthReview,
  type StrengthSession,
  type WeeklyReview,
} from '@coach/shared';

import type { CollectionName } from '@coach/storage';

import type { AppServices } from '../app/services';
import { pickNewest } from '../onboarding/store';

/**
 * Validated local-record loading for the F04 read screens (REQ-F04-11).
 *
 * Every row is parsed with its shared zod schema; a malformed row is skipped and counted in
 * `skipped`, so a screen can show the honest "Some records could not be read." line without
 * inventing data or echoing the storage error. An adapter read rejection is never swallowed:
 * the screen's error line with Retry handles it. Nothing here writes, logs or reads the clock.
 */
interface SchemaLike<T> {
  safeParse(value: unknown): { success: true; data: T } | { success: false };
}

interface ParsedCollection<T> {
  readonly rows: readonly T[];
  readonly skipped: number;
}

async function readValidated<T>(
  services: AppServices,
  collection: CollectionName,
  schema: SchemaLike<T>,
): Promise<ParsedCollection<T>> {
  const raw = await services.adapter.list(collection);
  const rows: T[] = [];
  let skipped = 0;

  for (const record of raw) {
    const parsed = schema.safeParse(record);

    if (parsed.success) {
      rows.push(parsed.data);
    } else {
      skipped += 1;
    }
  }

  return { rows, skipped };
}

/** Every validated record the F04 screens read, newest plan included. */
export interface DashboardRecords {
  readonly plan: Plan | null;
  readonly plans: readonly Plan[];
  readonly activities: readonly Activity[];
  readonly runReviews: readonly RunReview[];
  readonly strengthReviews: readonly StrengthReview[];
  readonly strengthSessions: readonly StrengthSession[];
  readonly followUps: readonly NextDayFollowUp[];
  readonly profile: FitnessProfile | null;
  readonly goal: Goal | null;
  readonly weeklyReviews: readonly WeeklyReview[];
  /** Number of stored rows that failed their schema and were skipped. */
  readonly skipped: number;
}

function parseProfileCollection(raw: readonly unknown[]): {
  profile: FitnessProfile | null;
  goal: Goal | null;
  skipped: number;
} {
  const profiles: FitnessProfile[] = [];
  const goals: Goal[] = [];
  let skipped = 0;

  for (const record of raw) {
    const profile = fitnessProfileSchema.safeParse(record);

    if (profile.success) {
      profiles.push(profile.data);
      continue;
    }

    const goal = goalSchema.safeParse(record);

    if (goal.success) {
      goals.push(goal.data);
      continue;
    }

    skipped += 1;
  }

  return { profile: pickNewest(profiles), goal: pickNewest(goals), skipped };
}

/** Read and validate every local record the F04 screens need, in parallel. */
export async function loadDashboardRecords(services: AppServices): Promise<DashboardRecords> {
  const [
    planRows,
    activityRows,
    runReviewRows,
    strengthReviewRows,
    strengthRows,
    followUpRows,
    profileRaw,
    weeklyRows,
  ] = await Promise.all([
    readValidated(services, 'plans', planSchema),
    readValidated(services, 'activities', activitySchema),
    readValidated(services, 'runReviews', runReviewSchema),
    readValidated(services, 'strengthReviews', strengthReviewSchema),
    readValidated(services, 'strength', strengthSessionSchema),
    readValidated(services, 'followUps', nextDayFollowUpSchema),
    services.adapter.list('profile'),
    readValidated(services, 'weeklyReviews', weeklyReviewSchema),
  ]);

  const profile = parseProfileCollection(profileRaw);

  return {
    plan: pickNewest(planRows.rows),
    plans: planRows.rows,
    activities: activityRows.rows,
    runReviews: runReviewRows.rows,
    strengthReviews: strengthReviewRows.rows,
    strengthSessions: strengthRows.rows,
    followUps: followUpRows.rows,
    profile: profile.profile,
    goal: profile.goal,
    weeklyReviews: weeklyRows.rows,
    skipped:
      planRows.skipped +
      activityRows.skipped +
      runReviewRows.skipped +
      strengthReviewRows.skipped +
      strengthRows.skipped +
      followUpRows.skipped +
      profile.skipped +
      weeklyRows.skipped,
  };
}

/** The records of one plan screen: plan, activities, reviews and the skipped count. */
export interface PlanRecords {
  readonly plan: Plan | null;
  readonly activities: readonly Activity[];
  readonly runReviews: readonly RunReview[];
  readonly strengthReviews: readonly StrengthReview[];
  readonly skipped: number;
}

export async function loadPlanRecords(services: AppServices): Promise<PlanRecords> {
  const [planRows, activityRows, runReviewRows, strengthReviewRows] = await Promise.all([
    readValidated(services, 'plans', planSchema),
    readValidated(services, 'activities', activitySchema),
    readValidated(services, 'runReviews', runReviewSchema),
    readValidated(services, 'strengthReviews', strengthReviewSchema),
  ]);

  return {
    plan: pickNewest(planRows.rows),
    activities: activityRows.rows,
    runReviews: runReviewRows.rows,
    strengthReviews: strengthReviewRows.rows,
    skipped:
      planRows.skipped + activityRows.skipped + runReviewRows.skipped + strengthReviewRows.skipped,
  };
}

export type ActivityLookup =
  | { readonly status: 'found'; readonly activity: Activity; readonly skipped: number }
  | { readonly status: 'malformed'; readonly skipped: number }
  | { readonly status: 'unknown'; readonly skipped: number };

/** Locate one activity by id and say honestly whether its stored row is malformed. */
export async function loadActivityById(
  services: AppServices,
  activityId: string,
): Promise<ActivityLookup> {
  const raw = await services.adapter.list('activities');
  let found: Activity | null = null;
  let rawMatch = false;
  let skipped = 0;

  for (const row of raw) {
    const parsed = activitySchema.safeParse(row);
    const rowId =
      typeof row === 'object' && row !== null && 'id' in row
        ? (row as { id?: unknown }).id
        : undefined;

    if (parsed.success) {
      if (parsed.data.id === activityId) {
        found = parsed.data;
      }
      continue;
    }

    if (rowId === activityId) {
      rawMatch = true;
    }
    skipped += 1;
  }

  if (found !== null) {
    return { status: 'found', activity: found, skipped };
  }

  return rawMatch ? { status: 'malformed', skipped } : { status: 'unknown', skipped };
}

/** Every valid stored run review plus the number of malformed rows skipped. */
export async function loadRunReviews(
  services: AppServices,
): Promise<{ readonly rows: readonly RunReview[]; readonly skipped: number }> {
  return readValidated(services, 'runReviews', runReviewSchema);
}

/** The linked run review of an activity: by `activityId`, else by the session id + date. */
export function reviewForActivity(
  activity: Activity,
  runReviews: readonly RunReview[],
): RunReview | null {
  const live = runReviews.filter((review) => review.deletedAt === null);
  const byActivity = live.filter((review) => review.activityId === activity.id);

  if (byActivity.length > 0) {
    return newestRunReview(byActivity);
  }

  if (activity.plannedSessionId === null) {
    return null;
  }

  return newestRunReview(
    live.filter(
      (review) =>
        review.plannedSessionId === activity.plannedSessionId &&
        review.sessionDate === activity.localDate,
    ),
  );
}

/** The newest live run review by session date, then `reviewedAt`, then id. */
export function newestRunReview(reviews: readonly RunReview[]): RunReview | null {
  return reviews.reduce<RunReview | null>((latest, candidate) => {
    if (latest === null) {
      return candidate;
    }

    if (candidate.sessionDate !== latest.sessionDate) {
      return candidate.sessionDate > latest.sessionDate ? candidate : latest;
    }

    if (candidate.reviewedAt !== latest.reviewedAt) {
      return candidate.reviewedAt > latest.reviewedAt ? candidate : latest;
    }

    return candidate.id > latest.id ? candidate : latest;
  }, null);
}
