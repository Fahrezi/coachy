import type { AdjustmentDiff, ValidationViolation } from '@coach/coach-engine';
import {
  toLocalDate,
  type Activity,
  type Adjustment,
  type Advice,
  type FitnessProfile,
  type Goal,
  type Plan,
  type PlannedSession,
  type RunReview,
  type StrengthReview,
} from '@coach/shared';

import { diffPlans } from '../../../../packages/planner/src/index';
import type { AppServices } from '../app/services';
import { engineContextStatus, loadEngineRecords, loadPlanRows } from '../advice/context';
import { adjustmentDiffFromPlanDiff } from '../advice/diff';
import { appliedDiffFor, previewAdjustment, runEngine } from '../advice/engine';
import { mostRecentAccepted } from '../advice/store';
import { formatDistanceKm } from '../ui/formatters';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';

/**
 * Everything the Home dashboard and the Advice tab read, loaded in one place (REQ-F03-3).
 *
 * `loadDashboardSnapshot` runs the engine once (`runEngine(services, null)`), then reads the
 * stored records and derives the read-only view data: today's sessions for the local date, the
 * last activity with its review, the stored advice and adjustments, the diff of every proposed
 * adjustment (a pure `applyAdjustment` simulation) and of the latest accepted one, and the
 * validation violations that disable Accept (REQ-F03-10).
 *
 * An `evaluate` throw (or a malformed result) is caught here and reported as `engineFailed`:
 * nothing was written, the roll calls render their error line, and the stored records still show.
 * A failing adapter read is not caught — the screen's error line with Retry takes over.
 */
const TEXT = UI_TRANSLATION_EN;

export interface DashboardSnapshot {
  /** The local calendar date of `AppServices.now()` in `AppServices.timeZone`. */
  readonly today: string;
  readonly plan: Plan | null;
  readonly todaySessions: readonly PlannedSession[];
  /** Every valid stored activity, for the Home completion/actual summaries (Phase 13). */
  readonly activities: readonly Activity[];
  /** Every valid stored run review, for the Home completion/actual summaries (Phase 13). */
  readonly runReviews: readonly RunReview[];
  /** The newest valid profile, goal and strength reviews for the expected-times card. */
  readonly profile: FitnessProfile | null;
  readonly goal: Goal | null;
  readonly strengthReviews: readonly StrengthReview[];
  readonly lastActivity: Activity | null;
  readonly lastActivityReview: RunReview | null;
  /** Every stored advice record, newest first. */
  readonly advice: readonly Advice[];
  /** Every stored adjustment record, newest first. */
  readonly adjustments: readonly Adjustment[];
  /** The diff of the latest accepted adjustment and of every valid proposed one. */
  readonly diffs: ReadonlyMap<string, AdjustmentDiff>;
  /** The violations that block Accept for a proposed adjustment. */
  readonly violations: ReadonlyMap<string, readonly ValidationViolation[]>;
  /** The most recent accepted adjustment (Undo is offered for this one only), or null. */
  readonly undoableAdjustmentId: string | null;
  /** True when the engine has a complete context (profile, goal, plan, baseline VDOT). */
  readonly engineReady: boolean;
  /** True when the engine run threw or returned malformed data (nothing was written). */
  readonly engineFailed: boolean;
  /** Plan session id → title, for the advice links. */
  readonly sessionTitles: ReadonlyMap<string, string>;
  /** Activity id → plain-text label, for the advice links. */
  readonly activityLabels: ReadonlyMap<string, string>;
}

function localDateOrEmpty(instant: string, timeZone: string): string {
  try {
    return toLocalDate(instant, timeZone);
  } catch {
    return '';
  }
}

function pickLastActivity(activities: readonly Activity[]): Activity | null {
  if (activities.length === 0) {
    return null;
  }

  return [...activities].sort((left, right) => {
    if (left.startTime !== right.startTime) {
      return left.startTime < right.startTime ? 1 : -1;
    }
    return left.id === right.id ? 0 : left.id < right.id ? 1 : -1;
  })[0] as Activity;
}

function findReviewForActivity(
  reviews: readonly RunReview[],
  activity: Activity,
): RunReview | null {
  const ordered = [...reviews].sort((left, right) => {
    if (left.sessionDate !== right.sessionDate) {
      return left.sessionDate < right.sessionDate ? 1 : -1;
    }
    return left.id === right.id ? 0 : left.id < right.id ? 1 : -1;
  });

  return (
    ordered.find((review) => review.activityId === activity.id) ??
    ordered.find((review) => review.sessionDate === activity.localDate) ??
    null
  );
}

async function latestAcceptedDiff(
  services: AppServices,
  adjustmentId: string,
): Promise<AdjustmentDiff | null> {
  const inMemory = appliedDiffFor(adjustmentId);
  if (inMemory !== null) {
    return inMemory;
  }

  try {
    const rows = await loadPlanRows(services);
    const current = rows[0];
    if (current === undefined) {
      return null;
    }
    const previous = rows.find((plan) => plan.version < current.version);
    if (previous === undefined) {
      return null;
    }

    return adjustmentDiffFromPlanDiff(diffPlans(previous, current));
  } catch {
    return null;
  }
}

/** Load the Home / Advice snapshot: one engine run, then the read-only view data. */
export async function loadDashboardSnapshot(services: AppServices): Promise<DashboardSnapshot> {
  let engineFailed = false;
  try {
    await runEngine(services, null);
  } catch {
    engineFailed = true;
  }

  const loaded = await loadEngineRecords(services);
  const now = services.now();
  const today = localDateOrEmpty(now, services.timeZone);
  const plan = loaded.plan;
  const allSessions = plan === null ? [] : plan.weeks.flatMap((week) => week.sessions);
  const todaySessions = today === '' ? [] : allSessions.filter((session) => session.date === today);

  const sessionTitles = new Map<string, string>(
    allSessions.map((session) => [session.id, session.title] as const),
  );
  const activityLabels = new Map<string, string>(
    loaded.activities.map(
      (activity) =>
        [
          activity.id,
          formatUiText(TEXT.advice.activityLabel, {
            distance: formatDistanceKm(activity.distanceM, services.units ?? 'metric'),
            date: activity.localDate,
          }),
        ] as const,
    ),
  );

  const lastActivity = pickLastActivity(loaded.activities);
  const lastActivityReview =
    lastActivity === null ? null : findReviewForActivity(loaded.runReviews, lastActivity);

  let engineReady = false;
  try {
    engineReady = engineContextStatus(services, loaded) === 'ready';
  } catch {
    engineReady = false;
  }

  const undoable = mostRecentAccepted(loaded.adjustments);
  const diffs = new Map<string, AdjustmentDiff>();
  const violations = new Map<string, readonly ValidationViolation[]>();

  for (const adjustment of loaded.adjustments) {
    if (adjustment.status === 'proposed') {
      const preview = previewAdjustment(services, loaded, adjustment);
      if (!preview.validation.ok) {
        violations.set(adjustment.id, preview.validation.violations);
      } else if (preview.diff !== null) {
        diffs.set(adjustment.id, preview.diff);
      }
      continue;
    }

    if (adjustment.status === 'accepted' && undoable !== null && adjustment.id === undoable.id) {
      const diff = await latestAcceptedDiff(services, adjustment.id);
      if (diff !== null) {
        diffs.set(adjustment.id, diff);
      }
    }
  }

  return {
    today,
    plan,
    todaySessions,
    activities: loaded.activities,
    runReviews: loaded.runReviews,
    profile: loaded.profile,
    goal: loaded.goal,
    strengthReviews: loaded.strength.reviews,
    lastActivity,
    lastActivityReview,
    advice: loaded.advice,
    adjustments: loaded.adjustments,
    diffs,
    violations,
    undoableAdjustmentId: undoable === null ? null : undoable.id,
    engineReady,
    engineFailed,
    sessionTitles,
    activityLabels,
  };
}
