/**
 * Phase 08 F04 — independent reference guardrail checks for the seeded property suite
 * (REQ-F04-6, AC-F04-4, AC-F04-5, AC-F04-6; DR-97, DR-100 A).
 *
 * These helpers re-derive the guardrail invariants from the F04 card without calling the
 * implementation's validation result as the source of truth after an adjustment has been
 * accepted: weekly volume cap, race date immutability, frozen past/out-of-horizon sessions,
 * pace allowance, the strength peak/taper + red + pain gates and undo restoration.
 *
 * `repeat_week` copies are an **accepted exemption** from the pace-allowance/intensity
 * comparison (DR-100 A / B-08-04); every other guardrail is still asserted for them.
 */
import { derivePainLevel } from '@coach/shared';
import type { Adjustment, PlannedSession, PlannedTarget } from '@coach/shared';

import {
  AdjustmentValidationError,
  ENGINE_CONFIG,
  applyAdjustment,
  undoAdjustment,
} from '../../../packages/coach-engine/src/index';
import type {
  AdjustmentContext,
  AdjustmentDraft,
  AppliedAdjustment,
  EvaluateContext,
} from '../../../packages/coach-engine/src/index';
import {
  ENVELOPE,
  HORIZON,
  NOW,
  RACE_DATE,
  TODAY,
  check,
  daysBetweenDates,
  deepEqual,
  fid,
  snapshotJson,
} from './f04-fixtures';

function isLive(record: { deletedAt?: string | null }): boolean {
  return record.deletedAt === null || record.deletedAt === undefined;
}

/** The DR-97 pain alert: derived `pain` in any live review of the last 7 local days. */
export function referencePainAlert(context: EvaluateContext): boolean {
  const nowDate = context.now.slice(0, 10);
  const windowDays = ENGINE_CONFIG.painAlertWindowDays;
  const inWindow = (date: string): boolean => {
    const difference = daysBetweenDates(date, nowDate);
    return difference >= 0 && difference <= windowDays;
  };

  for (const review of context.runReviews ?? []) {
    if (!isLive(review) || !inWindow(review.sessionDate)) {
      continue;
    }
    const derived = derivePainLevel(Array.isArray(review.pain) ? review.pain : []);
    if (review.painLevel === 'pain' || derived === 'pain') {
      return true;
    }
  }

  for (const review of context.strength?.reviews ?? []) {
    if (!isLive(review) || !inWindow(review.date)) {
      continue;
    }
    const derived = derivePainLevel(Array.isArray(review.pain) ? review.pain : []);
    if (review.painLevel === 'pain' || derived === 'pain') {
      return true;
    }
  }

  return false;
}

/** True when a params key names the race date (mirrors the immutable race-date guardrail). */
export function hasRaceParam(params: Record<string, unknown>): boolean {
  return Object.keys(params).some((key) =>
    key
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .includes('racedate'),
  );
}

/** `max(goalPaceSecPerKm, paces.threshold)` — the DR-97 pace allowance. */
export function referenceAllowance(context: EvaluateContext): number {
  const goalPace = context.goal.time_s / (context.goal.distance_m / 1000);
  return Math.max(goalPace, context.fitness.paces.threshold);
}

/** The planned week a strength draft targets (mirrors `resolveStrengthTarget` / `strengthTargetFor`). */
export function draftTargetWeek(
  plan: EvaluateContext['plan'],
  draft: AdjustmentDraft,
  nowDate = TODAY,
): EvaluateContext['plan']['weeks'][number] | null {
  if (draft.targetSessionId !== null) {
    const found = plan.weeks.find((week) =>
      week.sessions.some((session) => session.id === draft.targetSessionId),
    );
    if (found !== undefined) {
      return found;
    }
  }
  if (draft.targetWeekNo !== null) {
    return plan.weeks.find((week) => week.weekNo === draft.targetWeekNo) ?? null;
  }
  const sorted = [...plan.weeks].sort((left, right) => left.weekNo - right.weekNo);
  return (
    sorted.find((week) =>
      week.sessions.some(
        (session) =>
          session.slot === 'strength' && session.date > nowDate && session.date <= HORIZON,
      ),
    ) ??
    sorted.find((week) => week.startDate > nowDate) ??
    sorted[sorted.length - 1] ??
    null
  );
}

function targetsBecameFaster(
  before: readonly PlannedTarget[],
  after: readonly PlannedTarget[],
): boolean {
  const beforeByLabel = new Map<string, number | null>();
  for (const target of before) {
    beforeByLabel.set(target.label, target.paceSecPerKm);
  }
  for (const target of after) {
    const previous = beforeByLabel.get(target.label);
    if (
      target.paceSecPerKm !== null &&
      previous !== undefined &&
      previous !== null &&
      target.paceSecPerKm < previous
    ) {
      return true;
    }
  }
  return false;
}

function fastestTarget(targets: readonly PlannedTarget[]): number {
  let fastest = Number.POSITIVE_INFINITY;
  for (const target of targets) {
    if (target.paceSecPerKm !== null && target.paceSecPerKm < fastest) {
      fastest = target.paceSecPerKm;
    }
  }
  return fastest;
}

function sessionsById(plan: EvaluateContext['plan']): Map<string, PlannedSession> {
  const sessions = new Map<string, PlannedSession>();
  for (const week of plan.weeks) {
    for (const session of week.sessions) {
      sessions.set(session.id, session);
    }
  }
  return sessions;
}

/**
 * Assert every guardrail an accepted adjustment must preserve. The caller passes the plan
 * snapshot taken before `applyAdjustment`, so input non-mutation, past freeze and undo are
 * all checked against the untouched baseline.
 */
export function checkAcceptedAdjustment(
  originalPlan: EvaluateContext['plan'],
  originalSnapshot: string,
  applied: AppliedAdjustment,
  context: AdjustmentContext,
  draft: AdjustmentDraft,
): void {
  const label = `accepted ${draft.type}`;
  check(
    snapshotJson(originalPlan) === originalSnapshot,
    `${label}: applyAdjustment mutated the input plan`,
  );
  check(deepEqual(applied.previous, originalPlan), `${label}: previous is not the input plan`);
  const undone = undoAdjustment(applied);
  check(deepEqual(undone, originalPlan), `${label}: undoAdjustment did not restore the input plan`);
  check(applied.adjustment.type === draft.type, `${label}: applied draft type changed`);

  // Race date is immutable; the plan carries no race-date field and no accepted param names it.
  check(context.goal.raceDate === RACE_DATE, `${label}: context race date changed`);
  check(!hasRaceParam(applied.adjustment.params), `${label}: accepted params name the race date`);
  check(
    !Object.prototype.hasOwnProperty.call(applied.plan, 'raceDate'),
    `${label}: plan carries a raceDate field`,
  );

  const beforeById = sessionsById(originalPlan);
  const afterById = sessionsById(applied.plan);

  // Past sessions and sessions beyond the 14-day horizon stay byte-identical.
  for (const [id, before] of beforeById) {
    const after = afterById.get(id);
    if (before.date <= TODAY || before.date > HORIZON) {
      check(after !== undefined, `${label}: frozen session ${id} was removed`);
      check(
        after !== undefined && deepEqual(before, after),
        `${label}: frozen session ${id} changed`,
      );
      continue;
    }
    if (after !== undefined && after.date !== before.date) {
      check(
        after.date > TODAY && after.date <= HORIZON,
        `${label}: session ${id} moved outside the mutable window (${after.date})`,
      );
    }
  }
  for (const [id, after] of afterById) {
    if (!beforeById.has(id)) {
      check(
        after.date > TODAY && after.date <= HORIZON,
        `${label}: new session ${id} is outside the mutable window (${after.date})`,
      );
    }
  }

  // Weekly volume cap for every changed week (+10% / template max + 0.11 km floor, DR-58).
  const templatePct =
    context.template == null
      ? ENGINE_CONFIG.maxWeeklyIncreasePctDefault
      : context.template.constraints.maxWeeklyIncreasePct;
  const originalWeeks = new Map(originalPlan.weeks.map((week) => [week.weekNo, week]));
  const sortedUpdated = [...applied.plan.weeks].sort((left, right) => left.weekNo - right.weekNo);
  for (const week of sortedUpdated) {
    const before = originalWeeks.get(week.weekNo);
    if (before === undefined || before.plannedKm === week.plannedKm) {
      continue;
    }
    const previousNonRecovery = sortedUpdated
      .filter((candidate) => candidate.weekNo < week.weekNo && !candidate.isRecovery)
      .at(-1);
    if (previousNonRecovery === undefined) {
      continue;
    }
    const cap =
      previousNonRecovery.plannedKm * (1 + templatePct / 100) + ENGINE_CONFIG.weeklyIncreaseFloorKm;
    check(
      week.plannedKm <= cap + 1e-9,
      `${label}: week ${week.weekNo} plannedKm ${week.plannedKm} exceeds ${cap.toFixed(2)}`,
    );
  }

  const type = applied.adjustment.type;
  const painActive = context.readiness.status === 'red' || referencePainAlert(context);

  // Strength increases are never accepted in peak/taper, while red or after a pain alert.
  if (type === 'strength_increase_weight' || type === 'strength_add_set') {
    const targetWeek = draftTargetWeek(originalPlan, applied.adjustment, TODAY);
    check(!painActive, `${label}: strength increase accepted while red or pain alert active`);
    check(
      targetWeek === null || (targetWeek.phase !== 'peak' && targetWeek.phase !== 'taper'),
      `${label}: strength increase accepted in phase ${targetWeek === null ? 'unknown' : targetWeek.phase}`,
    );
  }

  // The last heavy strength session stays at least 10 days before the race.
  for (const week of applied.plan.weeks) {
    for (const session of week.sessions) {
      if (session.slot !== 'strength') {
        continue;
      }
      const daysUntilRace = daysBetweenDates(session.date, RACE_DATE);
      check(
        daysUntilRace >= ENGINE_CONFIG.lastHeavySessionDaysBeforeRace,
        `${label}: strength session ${session.id} is ${daysUntilRace} days before the race`,
      );
    }
  }

  // Pace allowance and slower-only pace rules; `repeat_week` copies are the accepted
  // exemption from the pace/intensity comparison (DR-100 A / B-08-04).
  if (type !== 'repeat_week') {
    const allowance = referenceAllowance(context);
    for (const [id, after] of afterById) {
      const before = beforeById.get(id);
      if (before === undefined || deepEqual(before.targets, after.targets)) {
        continue;
      }
      const becameFaster = targetsBecameFaster(before.targets, after.targets);
      if (painActive) {
        check(!becameFaster, `${label}: a target became faster during red readiness/pain alert`);
      }
      if (type === 'adjust_pace') {
        check(!becameFaster, `${label}: adjust_pace made a target faster`);
      }
      if (becameFaster || type === 'swap_quality_for_easy') {
        const fastest = fastestTarget(after.targets);
        check(
          fastest >= allowance - 1e-9,
          `${label}: target ${fastest} s/km is faster than the allowance ${allowance.toFixed(1)}`,
        );
      }
    }
  }
}

/** Assert that `applyAdjustment` refuses an invalid adjustment with the typed error. */
export function checkApplyRejects(
  plan: EvaluateContext['plan'],
  draft: AdjustmentDraft,
  context: AdjustmentContext,
): void {
  let caught: unknown;
  try {
    applyAdjustment(plan, draft, context);
  } catch (error) {
    caught = error;
  }
  check(
    caught instanceof AdjustmentValidationError,
    `expected applyAdjustment to throw AdjustmentValidationError for ${draft.type}`,
  );
  const typed = caught as AdjustmentValidationError;
  check(typed.name === 'AdjustmentValidationError', 'AdjustmentValidationError.name must match');
  check(
    Array.isArray(typed.violations) && typed.violations.length > 0,
    'violations must be listed',
  );
}

/** An accepted adjustment record anchored at `createdAt` for the rolling weekly-limit check. */
export function recordForDraft(draft: AdjustmentDraft, createdAt = NOW): Adjustment {
  return {
    ...ENVELOPE,
    id: fid(95),
    type: draft.type,
    params: draft.params,
    reason: draft.reason,
    source: 'engine',
    ruleId: draft.ruleId ?? 'R09',
    status: 'accepted',
    targetWeekNo: draft.targetWeekNo,
    targetSessionId: draft.targetSessionId,
    appliedAt: null,
    createdAt,
    updatedAt: createdAt,
  };
}
