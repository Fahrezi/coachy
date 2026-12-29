/**
 * Plan-update future-week regeneration (rework v3, Phase 17).
 *
 * Keeps every week that started on or before `today` byte-identical (past and in-progress weeks
 * are frozen history) and regenerates only the weeks that start after today from the new template,
 * profile, goal and VDOT. `generatePlan` produces the future schedule; its week numbers are then
 * remapped to continue after the last frozen week. The returned plan carries `version + 1` and the
 * diff against the existing plan, so the wizard can preview future-week changes before applying
 * and the caller can persist the new plan as a new record while keeping the old version for undo.
 *
 * Pure: the clock is the `today` argument, no I/O, no randomness, no ambient timezone read; the
 * inputs are never mutated and the result is validated with `planSchema`.
 */
import { isValidLocalDate, mondayOfWeek, planSchema } from '@coach/shared';
import type { Plan, PlannedSession, PlanWeek, Template } from '@coach/shared';

import { diffPlans } from './diff';
import type { PlanDiff } from './diff';
import { generatePlan } from './generate-plan';
import type { FitnessProfileLike, GoalLike, VdotInfo } from './generate-plan';

const DAYS_PER_WEEK = 7;
const PLAN_INSTANT_SUFFIX = 'T00:00:00.000Z';

export interface RegenerateFutureInput {
  readonly existingPlan: Plan;
  readonly template: Template;
  readonly profile: FitnessProfileLike;
  readonly goal: GoalLike;
  readonly vdotInfo: VdotInfo;
  /** Local calendar date `YYYY-MM-DD`; weeks with `startDate <= today` stay frozen. */
  readonly today: string;
}

export interface RegenerateFutureResult {
  readonly plan: Plan;
  readonly diff: PlanDiff;
}

function addDays(localDate: string, days: number): string {
  const year = Number(localDate.slice(0, 4));
  const month = Number(localDate.slice(5, 7));
  const day = Number(localDate.slice(8, 10));
  const shifted = new Date(Date.UTC(year, month - 1, day + days));

  return [
    String(shifted.getUTCFullYear()).padStart(4, '0'),
    String(shifted.getUTCMonth() + 1).padStart(2, '0'),
    String(shifted.getUTCDate()).padStart(2, '0'),
  ].join('-');
}

function weekdayIndexMondayFirst(localDate: string): number {
  const year = Number(localDate.slice(0, 4));
  const month = Number(localDate.slice(5, 7));
  const day = Number(localDate.slice(8, 10));
  const utcDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay();

  return (utcDay + 6) % 7;
}

/**
 * The Monday of the first plan week that starts strictly after `today`.
 *
 * Matches `generatePlan`'s first-Monday rule when called with tomorrow as its `now` argument.
 *
 * @throws {RangeError} when `today` is not a real `YYYY-MM-DD` date.
 */
export function nextPlanWeekStart(today: string): string {
  if (!isValidLocalDate(today)) {
    throw new RangeError(
      `Expected today to be a local calendar date as YYYY-MM-DD, received ${JSON.stringify(today)}`,
    );
  }

  const tomorrow = addDays(today, 1);
  const monday = mondayOfWeek(tomorrow);

  return weekdayIndexMondayFirst(tomorrow) === 0 ? tomorrow : addDays(monday, DAYS_PER_WEEK);
}

function renumberWeek(week: PlanWeek, weekNo: number): PlanWeek {
  return {
    weekNo,
    phase: week.phase,
    startDate: week.startDate,
    plannedKm: week.plannedKm,
    isRecovery: week.isRecovery,
    sessions: week.sessions.map((session): PlannedSession => ({
      id: session.id,
      weekNo,
      day: session.day,
      date: session.date,
      slot: session.slot,
      kind: session.kind,
      title: session.title,
      plannedDistanceM: session.plannedDistanceM,
      targets: session.targets.map((target) => ({
        label: target.label,
        paceSecPerKm: target.paceSecPerKm,
      })),
      strengthTemplate: session.strengthTemplate,
      templateSessionId: session.templateSessionId,
    })),
  };
}

function isValidDateString(value: string): boolean {
  return isValidLocalDate(value);
}

function weekContains(week: PlanWeek, date: string): boolean {
  return date >= week.startDate && date <= addDays(week.startDate, 6);
}

/**
 * Carry manually edited future sessions (`editedSessionIds`) into the regenerated weeks.
 *
 * An edited session keeps its id, date and edited fields and joins the regenerated week that
 * contains its date; edits whose date falls outside the regenerated range are dropped because
 * the new race date no longer covers them. Weeks stay ordered and within the 14-session cap.
 */
function carryEditedSessions(
  futureEdited: readonly PlannedSession[],
  weeks: readonly PlanWeek[],
): readonly PlanWeek[] {
  if (futureEdited.length === 0) {
    return weeks;
  }

  const orderedEdits = [...futureEdited].sort((left, right) =>
    left.date === right.date
      ? left.id.localeCompare(right.id)
      : left.date.localeCompare(right.date),
  );
  const nextWeeks = weeks.map((week) => ({ ...week, sessions: [...week.sessions] }));

  for (const edit of orderedEdits) {
    const target = nextWeeks.find((week) => weekContains(week, edit.date));

    if (target === undefined) {
      continue;
    }

    if (target.sessions.some((session) => session.id === edit.id)) {
      continue;
    }

    if (target.sessions.length >= 14) {
      throw new RangeError('Edited sessions exceed the week session limit');
    }

    target.sessions.push({
      ...edit,
      weekNo: target.weekNo,
      targets: edit.targets.map((item) => ({ label: item.label, paceSecPerKm: item.paceSecPerKm })),
    });
    target.sessions.sort((left, right) =>
      left.date === right.date
        ? left.id.localeCompare(right.id)
        : left.date.localeCompare(right.date),
    );
  }

  return nextWeeks.map((week) => ({
    ...week,
    sessions: week.sessions.map((session) => ({ ...session, weekNo: week.weekNo })),
  }));
}

/**
 * Regenerate the weeks after `today` and keep the earlier weeks frozen.
 *
 * When the new race date falls before the next future Monday, existing future weeks are removed
 * and only the frozen history remains (the caller's goal validation normally prevents this); if
 * there is no frozen week either, a `RangeError` is thrown. Invalid `today`, an invalid existing
 * plan, a version increment overflow, or a planner/model `RangeError` fail closed.
 */
export function regenerateFutureWeeks(input: RegenerateFutureInput): RegenerateFutureResult {
  const { existingPlan, template, profile, goal, vdotInfo, today } = input;

  if (!isValidLocalDate(today)) {
    throw new RangeError(
      `Expected today to be a local calendar date as YYYY-MM-DD, received ${JSON.stringify(today)}`,
    );
  }

  const parsedExisting = planSchema.safeParse(existingPlan);
  if (!parsedExisting.success) {
    throw new RangeError('Expected existingPlan to be a valid Plan record');
  }
  const validPlan = parsedExisting.data;

  if (!isValidDateString(goal.raceDate)) {
    throw new RangeError(
      `Expected goal.raceDate to be a local calendar date as YYYY-MM-DD, received ${JSON.stringify(goal.raceDate)}`,
    );
  }

  const nextVersion = validPlan.version + 1;
  if (!Number.isSafeInteger(nextVersion)) {
    throw new RangeError(
      `Expected plan.version to leave room for one increment, received ${String(validPlan.version)}`,
    );
  }

  const futureStart = nextPlanWeekStart(today);
  const frozenWeeks = validPlan.weeks.filter((week) => week.startDate <= today);
  const generatedWeeks =
    goal.raceDate >= futureStart
      ? generatePlan(template, profile, goal, vdotInfo, futureStart).plan.weeks
      : [];

  if (frozenWeeks.length === 0 && generatedWeeks.length === 0) {
    throw new RangeError(
      `Expected the goal race date to fall in or after the next plan week ${futureStart}`,
    );
  }

  const lastFrozenWeekNo = frozenWeeks.reduce((highest, week) => Math.max(highest, week.weekNo), 0);
  const renumbered = generatedWeeks.map((week, index) =>
    renumberWeek(week, lastFrozenWeekNo + index + 1),
  );

  const editedIds = new Set(validPlan.editedSessionIds ?? []);
  const futureEdited = validPlan.weeks
    .filter((week) => week.startDate > today)
    .flatMap((week) => week.sessions)
    .filter((session) => editedIds.has(session.id));
  const weeks = carryEditedSessions(futureEdited, [...frozenWeeks, ...renumbered]);

  const keptEditedIds = [...editedIds]
    .filter((id) => weeks.some((week) => week.sessions.some((session) => session.id === id)))
    .sort();

  const parsedNext = planSchema.safeParse({
    ...validPlan,
    version: nextVersion,
    updatedAt: `${today}${PLAN_INSTANT_SUFFIX}`,
    weeks,
    ...(validPlan.editedSessionIds === undefined ? {} : { editedSessionIds: keptEditedIds }),
  });

  if (!parsedNext.success) {
    throw new RangeError('The regenerated plan did not pass validation');
  }

  return { plan: parsedNext.data, diff: diffPlans(validPlan, parsedNext.data) };
}
