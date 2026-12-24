import {
  computeReadiness,
  type AdjustmentContext,
  type EvaluateContext,
  type PastAdvice,
  type StrengthContext,
} from '@coach/coach-engine';
import { selectBaselineVdot, trainingPaces } from '@coach/fitness';
import {
  activitySchema,
  nextDayFollowUpSchema,
  planSchema,
  runReviewSchema,
  strengthReviewSchema,
  strengthSessionSchema,
  toLocalDate,
  type Activity,
  type Adjustment,
  type Advice,
  type FitnessProfile,
  type Goal,
  type NextDayFollowUp,
  type Plan,
  type RunReview,
  type StrengthReview,
  type StrengthSession,
  type Template,
} from '@coach/shared';

import type { AppServices } from '../app/services';
import { loadBuiltinTemplate } from '../onboarding/builtinTemplates';
import { localToday } from '../onboarding/dates';
import { PLANS_COLLECTION, loadWizardRecords } from '../onboarding/store';
import { listAdjustmentRecords, listAdviceRecords } from './store';

/**
 * The one `EvaluateContext` builder for Home, the Advice tab and the adjustment pipeline
 * (REQ-F03-1, REQ-F03-4, DR-110 C).
 *
 * Everything comes from local records only: the newest `FitnessProfile` and `Goal` (`profile`),
 * the newest `Plan` (`plans`), all valid activities, strength sessions/reviews/follow-ups and run
 * reviews. The windows are applied here, not in the rules: activities and run reviews of the last
 * 12 weeks, strength of the last 4 weeks, `recentAdvice` from the most recent stored advice
 * records. `fitness` is `selectBaselineVdot(profile.results, today)` + `trainingPaces(vdot)` —
 * nothing is recomputed in the UI. `now` and the local date come from `AppServices`.
 *
 * The `template` handed to the adjustment pipeline is the built-in template when
 * `plan.templateId` names it and `null` otherwise (recorded assumption: no template is stored,
 * DR-110 B). No partial context is ever built: missing profile/goal/plan or no usable race
 * result is reported as an `EngineContextError` (or `engineContextStatus`), never papered over.
 */
export const ACTIVITY_WINDOW_DAYS = 84;
export const RUN_REVIEW_WINDOW_DAYS = 84;
export const STRENGTH_WINDOW_DAYS = 28;
export const MAX_RECENT_ADVICE = 50;

const DAY_MS = 86_400_000;

/** Every validated local record the advice screens and the engine read. */
export interface LoadedRecords {
  readonly profile: FitnessProfile | null;
  readonly goal: Goal | null;
  readonly plan: Plan | null;
  /** Every valid stored activity (windowed to 12 weeks when the context is built). */
  readonly activities: readonly Activity[];
  /** Every valid stored strength session, review and next-day follow-up (4-week window). */
  readonly strength: StrengthContext;
  /** Every valid stored run review (windowed to 12 weeks when the context is built). */
  readonly runReviews: readonly RunReview[];
  /** Every valid stored advice record, newest first. */
  readonly advice: readonly Advice[];
  /** Every valid stored adjustment record, newest first. */
  readonly adjustments: readonly Adjustment[];
}

/** The records a context can be built from: a profile, a goal and a plan all present. */
export interface EngineRecords extends LoadedRecords {
  readonly profile: FitnessProfile;
  readonly goal: Goal;
  readonly plan: Plan;
}

/** Why no engine context can be built from the stored records. */
export type EngineContextReason = 'missing_inputs' | 'no_baseline';

/** Thrown when `buildEvaluateContext` is handed records that cannot form a full context. */
export class EngineContextError extends Error {
  readonly reason: EngineContextReason;

  constructor(reason: EngineContextReason) {
    super(
      reason === 'no_baseline'
        ? 'A usable race result is required for the fitness baseline'
        : 'A fitness profile, goal and plan are required before the engine can run',
    );
    this.name = 'EngineContextError';
    this.reason = reason;
  }
}

function parseRows<T>(rows: readonly unknown[], parse: (record: unknown) => T | null): T[] {
  const parsed: T[] = [];

  for (const row of rows) {
    const value = parse(row);

    if (value !== null) {
      parsed.push(value);
    }
  }

  return parsed;
}

function schemaParser<T>(schema: {
  safeParse: (value: unknown) => { success: true; data: T } | { success: false };
}): (record: unknown) => T | null {
  return (record) => {
    const result = schema.safeParse(record);

    return result.success ? result.data : null;
  };
}

/**
 * Read every local record the engine can use. Reads are parallel; a malformed stored row is
 * ignored (never a crash, never a partial record inside a rule context).
 */
export async function loadEngineRecords(services: AppServices): Promise<LoadedRecords> {
  const { adapter } = services;
  const [
    wizard,
    activityRows,
    runReviewRows,
    strengthRows,
    strengthReviewRows,
    followUpRows,
    advice,
    adjustments,
  ] = await Promise.all([
    loadWizardRecords(services),
    adapter.list('activities'),
    adapter.list('runReviews'),
    adapter.list('strength'),
    adapter.list('strengthReviews'),
    adapter.list('followUps'),
    listAdviceRecords(adapter),
    listAdjustmentRecords(adapter),
  ]);

  return {
    profile: wizard.profile,
    goal: wizard.goal,
    plan: wizard.plan,
    activities: parseRows<Activity>(activityRows, schemaParser(activitySchema)),
    strength: {
      sessions: parseRows<StrengthSession>(strengthRows, schemaParser(strengthSessionSchema)),
      reviews: parseRows<StrengthReview>(strengthReviewRows, schemaParser(strengthReviewSchema)),
      followUps: parseRows<NextDayFollowUp>(followUpRows, schemaParser(nextDayFollowUpSchema)),
    },
    runReviews: parseRows<RunReview>(runReviewRows, schemaParser(runReviewSchema)),
    advice,
    adjustments,
  };
}

/** Every valid stored plan row, newest version first (the previous row is kept on accept). */
export async function loadPlanRows(services: AppServices): Promise<Plan[]> {
  const rows = await services.adapter.list(PLANS_COLLECTION);
  const plans = parseRows<Plan>(rows, schemaParser(planSchema));

  return plans.sort(
    (left, right) =>
      right.version - left.version ||
      compareText(right.createdAt, left.createdAt) ||
      compareText(right.id, left.id),
  );
}

function compareText(left: string, right: string): number {
  if (left === right) {
    return 0;
  }
  return left < right ? -1 : 1;
}

/** Whole days from `localDate` to `today`; `null` when either date is not a real local date. */
export function daysBetweenLocalDates(localDate: string, today: string): number | null {
  const from = Date.parse(`${localDate}T00:00:00.000Z`);
  const to = Date.parse(`${today}T00:00:00.000Z`);

  if (!Number.isFinite(from) || !Number.isFinite(to)) {
    return null;
  }

  return Math.round((to - from) / DAY_MS);
}

/** True when `localDate` falls inside the trailing `days`-day window that ends at `today`. */
export function withinTrailingDays(localDate: string, today: string, days: number): boolean {
  const difference = daysBetweenLocalDates(localDate, today);

  return difference !== null && difference >= 0 && difference <= days;
}

/** True only when a profile, a goal and a plan all exist (no partial engine context). */
export function hasEngineInputs(loaded: LoadedRecords): loaded is EngineRecords {
  return loaded.profile !== null && loaded.goal !== null && loaded.plan !== null;
}

/**
 * Whether the engine can run for these records: `'ready'`, `'missing_inputs'` (finish onboarding
 * first) or `'no_baseline'` (no usable race result for a VDOT).
 */
export function engineContextStatus(
  services: AppServices,
  loaded: LoadedRecords,
): EngineContextReason | 'ready' {
  if (!hasEngineInputs(loaded)) {
    return 'missing_inputs';
  }

  const today = localToday(services);
  const baseline = selectBaselineVdot(loaded.profile.results, today);

  return baseline === null ? 'no_baseline' : 'ready';
}

function recentPastAdvice(advice: readonly Advice[]): PastAdvice[] {
  const recent: PastAdvice[] = [];

  for (const record of advice) {
    if (record.ruleId === null) {
      continue;
    }

    recent.push({ ruleId: record.ruleId, date: record.date, key: null });

    if (recent.length >= MAX_RECENT_ADVICE) {
      break;
    }
  }

  return recent;
}

/**
 * Build the exact `EvaluateContext` (REQ-F03-1) from local records.
 *
 * @throws {EngineContextError} when a profile, goal or plan is missing, or when no usable race
 *   result yields a baseline VDOT — no partial context is ever returned.
 */
export function buildEvaluateContext(
  services: AppServices,
  loaded: LoadedRecords,
): EvaluateContext {
  if (!hasEngineInputs(loaded)) {
    throw new EngineContextError('missing_inputs');
  }

  const now = services.now();
  const today = toLocalDate(now, services.timeZone);
  const baseline = selectBaselineVdot(loaded.profile.results, today);

  if (baseline === null) {
    throw new EngineContextError('no_baseline');
  }

  return {
    profile: loaded.profile,
    goal: loaded.goal,
    fitness: { baseline, paces: trainingPaces(baseline.vdot) },
    plan: loaded.plan,
    activities: loaded.activities.filter((activity) =>
      withinTrailingDays(activity.localDate, today, ACTIVITY_WINDOW_DAYS),
    ),
    strength: {
      sessions: loaded.strength.sessions.filter((session) =>
        withinTrailingDays(session.date, today, STRENGTH_WINDOW_DAYS),
      ),
      reviews: loaded.strength.reviews.filter((review) =>
        withinTrailingDays(review.date, today, STRENGTH_WINDOW_DAYS),
      ),
      followUps: loaded.strength.followUps.filter((followUp) =>
        withinTrailingDays(followUp.date, today, STRENGTH_WINDOW_DAYS),
      ),
    },
    runReviews: loaded.runReviews.filter((review) =>
      withinTrailingDays(review.sessionDate, today, RUN_REVIEW_WINDOW_DAYS),
    ),
    recentAdvice: recentPastAdvice(loaded.advice),
    now,
  };
}

/**
 * The built-in template when the plan was generated from it, `null` otherwise (no template is
 * stored, DR-110 B). A template that fails to load leaves the context on its documented default.
 */
export function templateForPlan(plan: Plan): Template | null {
  try {
    const template = loadBuiltinTemplate();

    return template.id === plan.templateId ? template : null;
  } catch {
    return null;
  }
}

/**
 * The adjustment context: the evaluate context plus the computed readiness, the stored
 * adjustments (`existingAdjustments`) and the template.
 *
 * `existingAdjustments` holds the **applied** adjustments — the stored rows with
 * `status: 'accepted'`, minus the adjustment being applied — because only an applied change
 * counts against the engine's guardrails (`weekly_limit`, `strength_progression_weekly_limit`).
 * A sibling proposal or a rejected one changed no plan, and the engine never lets a proposal
 * block itself: with every stored row passed in, one engine run that emits two proposals (R01
 * and R02 can both fire on the same day) could never accept either of them.
 */
export function buildAdjustmentContext(
  services: AppServices,
  loaded: LoadedRecords,
  excludeAdjustmentId: string | null = null,
): AdjustmentContext {
  const context = buildEvaluateContext(services, loaded);

  return {
    ...context,
    readiness: computeReadiness(context),
    existingAdjustments: loaded.adjustments.filter(
      (adjustment) => adjustment.status === 'accepted' && adjustment.id !== excludeAdjustmentId,
    ),
    template: templateForPlan(context.plan),
  };
}
