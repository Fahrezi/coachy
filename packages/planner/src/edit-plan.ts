/**
 * Manual future-session editing (backlog Phase 15, adopted in UI/UX Phase B3).
 *
 * Pure operations over a validated `Plan`: update, move, add and delete sessions. Past sessions
 * (date before `todayLocalDate`) are frozen and rejected. Every result carries `version + 1`,
 * the updated date, the `editedSessionIds` marker and a `diffPlans` diff. No I/O, clock or
 * randomness; inputs are never mutated.
 */
import { isValidLocalDate, planSchema } from '@coach/shared';
import type { Plan, PlannedSession, PlannedTarget, PlanWeek } from '@coach/shared';

import { diffPlans, type PlanDiff } from './diff';

const PLAN_INSTANT_SUFFIX = 'T00:00:00.000Z';
const WEEKDAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
type WeekdayKey = (typeof WEEKDAY_KEYS)[number];

const DAY_MS = 86_400_000;

function addDays(localDate: string, days: number): string {
  const ms = Date.UTC(
    Number(localDate.slice(0, 4)),
    Number(localDate.slice(5, 7)) - 1,
    Number(localDate.slice(8, 10)) + days,
  );
  const date = new Date(ms);
  return [
    String(date.getUTCFullYear()).padStart(4, '0'),
    String(date.getUTCMonth() + 1).padStart(2, '0'),
    String(date.getUTCDate()).padStart(2, '0'),
  ].join('-');
}

function weekdayOf(localDate: string): WeekdayKey {
  const utcDay = new Date(
    Date.UTC(
      Number(localDate.slice(0, 4)),
      Number(localDate.slice(5, 7)) - 1,
      Number(localDate.slice(8, 10)),
    ),
  ).getUTCDay();
  return WEEKDAY_KEYS[(utcDay + 6) % 7] ?? 'mon';
}

function assertDate(name: string, value: string): void {
  if (!isValidLocalDate(value)) {
    throw new RangeError(`Expected ${name} to be a local date as YYYY-MM-DD, received ${JSON.stringify(value)}`);
  }
}

function validatePlan(plan: Plan): Plan {
  const parsed = planSchema.safeParse(plan);
  if (!parsed.success) {
    throw new RangeError('Expected plan to be a valid Plan record');
  }
  return parsed.data;
}

function weekEndDate(week: PlanWeek): string {
  return addDays(week.startDate, 6);
}

function weekContains(week: PlanWeek, date: string): boolean {
  return date >= week.startDate && date <= weekEndDate(week);
}

function assertEditable(session: PlannedSession, todayLocalDate: string): void {
  if (session.date < todayLocalDate) {
    throw new RangeError('Past sessions cannot be edited');
  }
}

function editedIds(plan: Plan, addId?: string, removeId?: string): readonly string[] {
  const ids = new Set(plan.editedSessionIds ?? []);
  if (addId !== undefined) ids.add(addId);
  if (removeId !== undefined) ids.delete(removeId);
  return [...ids].sort();
}

function finalize(
  plan: Plan,
  weeks: readonly PlanWeek[],
  todayLocalDate: string,
  edited: readonly string[],
): { readonly plan: Plan; readonly diff: PlanDiff } {
  const nextVersion = plan.version + 1;
  if (!Number.isSafeInteger(nextVersion)) {
    throw new RangeError('Expected plan.version to leave room for one increment');
  }
  const parsed = planSchema.safeParse({
    ...plan,
    version: nextVersion,
    updatedAt: `${todayLocalDate}${PLAN_INSTANT_SUFFIX}`,
    weeks,
    editedSessionIds: edited,
  });
  if (!parsed.success) {
    throw new RangeError('The edited plan did not pass validation');
  }
  return { plan: parsed.data, diff: diffPlans(plan, parsed.data) };
}

/** True when the session date is today or later. */
export function canEditSession(
  session: Pick<PlannedSession, 'date'>,
  todayLocalDate: string,
): boolean {
  return isValidLocalDate(todayLocalDate) && session.date >= todayLocalDate;
}

export type PlannedSessionPatch = Partial<
  Pick<
    PlannedSession,
    'date' | 'slot' | 'kind' | 'title' | 'plannedDistanceM' | 'targets' | 'strengthTemplate' | 'templateSessionId'
  >
>;

export interface UpdatePlannedSessionInput {
  readonly plan: Plan;
  readonly weekNo: number;
  readonly sessionId: string;
  readonly patch: PlannedSessionPatch;
  readonly todayLocalDate: string;
}

export interface MovePlannedSessionInput {
  readonly plan: Plan;
  readonly weekNo: number;
  readonly sessionId: string;
  readonly toWeekNo?: number;
  readonly toDate?: string;
  readonly todayLocalDate: string;
}

export interface NewPlannedSession {
  readonly id: PlannedSession['id'];
  readonly date: string;
  readonly slot: PlannedSession['slot'];
  readonly kind: string;
  readonly title: string;
  readonly plannedDistanceM: number;
  readonly targets: readonly PlannedTarget[];
  readonly strengthTemplate: PlannedSession['strengthTemplate'];
  readonly templateSessionId: PlannedSession['templateSessionId'];
}

export interface AddPlannedSessionInput {
  readonly plan: Plan;
  readonly weekNo: number;
  readonly session: NewPlannedSession;
  readonly todayLocalDate: string;
}

export interface DeletePlannedSessionInput {
  readonly plan: Plan;
  readonly weekNo: number;
  readonly sessionId: string;
  readonly todayLocalDate: string;
}

function findSession(
  plan: Plan,
  weekNo: number,
  sessionId: string,
): { readonly weekIndex: number; readonly sessionIndex: number; readonly week: PlanWeek; readonly session: PlannedSession } {
  const weekIndex = plan.weeks.findIndex((week) => week.weekNo === weekNo);
  if (weekIndex < 0) throw new RangeError(`Week ${weekNo} is not in the plan`);
  const week = plan.weeks[weekIndex]!;
  const sessionIndex = week.sessions.findIndex((session) => session.id === sessionId);
  if (sessionIndex < 0) throw new RangeError(`Session ${sessionId} is not in week ${weekNo}`);
  return { weekIndex, sessionIndex, week, session: week.sessions[sessionIndex]! };
}

export function updatePlannedSession(
  input: UpdatePlannedSessionInput,
): { readonly plan: Plan; readonly diff: PlanDiff } {
  const plan = validatePlan(input.plan);
  assertDate('todayLocalDate', input.todayLocalDate);
  const found = findSession(plan, input.weekNo, input.sessionId);
  assertEditable(found.session, input.todayLocalDate);

  const patch = input.patch;
  const date = patch.date ?? found.session.date;
  assertDate('date', date);
  if (!weekContains(found.week, date)) {
    throw new RangeError('Use movePlannedSession to move a session into another week');
  }
  const nextSession: PlannedSession = {
    ...found.session,
    ...(patch.slot === undefined ? {} : { slot: patch.slot }),
    ...(patch.kind === undefined ? {} : { kind: patch.kind }),
    ...(patch.title === undefined ? {} : { title: patch.title }),
    ...(patch.plannedDistanceM === undefined ? {} : { plannedDistanceM: patch.plannedDistanceM }),
    ...(patch.targets === undefined ? {} : { targets: patch.targets }),
    ...(patch.strengthTemplate === undefined ? {} : { strengthTemplate: patch.strengthTemplate }),
    ...(patch.templateSessionId === undefined ? {} : { templateSessionId: patch.templateSessionId }),
    date,
    day: weekdayOf(date),
  };
  const weeks = plan.weeks.map((week, index) =>
    index === found.weekIndex
      ? { ...week, sessions: week.sessions.map((session) => (session.id === found.session.id ? nextSession : session)) }
      : week,
  );
  return finalize(plan, weeks, input.todayLocalDate, editedIds(plan, found.session.id));
}

export function movePlannedSession(
  input: MovePlannedSessionInput,
): { readonly plan: Plan; readonly diff: PlanDiff } {
  const plan = validatePlan(input.plan);
  assertDate('todayLocalDate', input.todayLocalDate);
  const found = findSession(plan, input.weekNo, input.sessionId);
  assertEditable(found.session, input.todayLocalDate);
  if (input.toDate === undefined && input.toWeekNo === undefined) {
    throw new RangeError('A move needs toDate or toWeekNo');
  }

  let targetWeekIndex: number;
  let targetDate: string;
  if (input.toDate !== undefined) {
    assertDate('toDate', input.toDate);
    targetWeekIndex = plan.weeks.findIndex((week) => weekContains(week, input.toDate!));
    if (targetWeekIndex < 0) throw new RangeError('The target date is outside the plan');
    targetDate = input.toDate;
  } else {
    targetWeekIndex = plan.weeks.findIndex((week) => week.weekNo === input.toWeekNo);
    if (targetWeekIndex < 0) throw new RangeError(`Week ${String(input.toWeekNo)} is not in the plan`);
    const offset = Math.round(
      (Date.parse(`${found.session.date}T00:00:00.000Z`) - Date.parse(`${found.week.startDate}T00:00:00.000Z`)) / DAY_MS,
    );
    const targetWeek = plan.weeks[targetWeekIndex]!;
    targetDate = addDays(targetWeek.startDate, Math.min(6, Math.max(0, offset)));
  }

  if (targetWeekIndex === found.weekIndex) {
    const moved = {
      ...found.session,
      date: targetDate,
      day: weekdayOf(targetDate),
    };
    const weeks = plan.weeks.map((week, index) =>
      index === found.weekIndex
        ? { ...week, sessions: week.sessions.map((session) => (session.id === found.session.id ? moved : session)) }
        : week,
    );
    return finalize(plan, weeks, input.todayLocalDate, editedIds(plan, found.session.id));
  }

  if (found.week.sessions.length <= 1) {
    throw new RangeError('Cannot move the last session out of a week');
  }

  const moved: PlannedSession = {
    ...found.session,
    weekNo: plan.weeks[targetWeekIndex]!.weekNo,
    date: targetDate,
    day: weekdayOf(targetDate),
  };
  const weeks = plan.weeks.map((week, index) => {
    if (index === found.weekIndex) {
      return { ...week, sessions: week.sessions.filter((session) => session.id !== found.session.id) };
    }
    if (index === targetWeekIndex) {
      return {
        ...week,
        sessions: [...week.sessions, moved].sort((left, right) => left.date.localeCompare(right.date) || left.id.localeCompare(right.id)),
      };
    }
    return week;
  });
  return finalize(plan, weeks, input.todayLocalDate, editedIds(plan, found.session.id));
}

export function addPlannedSession(
  input: AddPlannedSessionInput,
): { readonly plan: Plan; readonly diff: PlanDiff } {
  const plan = validatePlan(input.plan);
  assertDate('todayLocalDate', input.todayLocalDate);
  const weekIndex = plan.weeks.findIndex((week) => week.weekNo === input.weekNo);
  if (weekIndex < 0) throw new RangeError(`Week ${input.weekNo} is not in the plan`);
  const week = plan.weeks[weekIndex]!;
  if (week.sessions.length >= 14) throw new RangeError('A week cannot hold more than 14 sessions');
  if (plan.weeks.some((candidate) => candidate.sessions.some((session) => session.id === input.session.id))) {
    throw new RangeError('A session with this id already exists');
  }
  assertDate('session.date', input.session.date);
  if (!weekContains(week, input.session.date)) {
    throw new RangeError('The new session date must fall inside the selected week');
  }
  const session: PlannedSession = {
    ...input.session,
    weekNo: week.weekNo,
    day: weekdayOf(input.session.date),
    targets: input.session.targets.map((target) => ({ ...target })),
  };
  const weeks = plan.weeks.map((candidate, index) =>
    index === weekIndex
      ? { ...candidate, sessions: [...candidate.sessions, session].sort((left, right) => left.date.localeCompare(right.date) || left.id.localeCompare(right.id)) }
      : candidate,
  );
  return finalize(plan, weeks, input.todayLocalDate, editedIds(plan, session.id));
}

export function deletePlannedSession(
  input: DeletePlannedSessionInput,
): { readonly plan: Plan; readonly diff: PlanDiff } {
  const plan = validatePlan(input.plan);
  assertDate('todayLocalDate', input.todayLocalDate);
  const found = findSession(plan, input.weekNo, input.sessionId);
  assertEditable(found.session, input.todayLocalDate);
  if (found.week.sessions.length <= 1) {
    throw new RangeError('Cannot delete the last session of a week');
  }
  const weeks = plan.weeks.map((week, index) =>
    index === found.weekIndex
      ? { ...week, sessions: week.sessions.filter((session) => session.id !== found.session.id) }
      : week,
  );
  return finalize(plan, weeks, input.todayLocalDate, editedIds(plan, undefined, found.session.id));
}
