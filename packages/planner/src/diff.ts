/**
 * Plan comparison (F06, `COACH_APP_BUILD_PLAN_V2.md` §4.2 item 6 / §4.3, DR-50 A9).
 *
 * `diffPlans(a, b)` is the diff the runner sees before a re-baseline is applied: it compares two
 * `Plan` records week by week and, inside a week, session by session, and reports exactly what
 * changed, with a deep copy of the state on each side so the caller can render `before` / `after`
 * without touching either plan.
 *
 * Identity and order (REQ-F06-1, REQ-F06-2): weeks are matched by `weekNo` and reported in
 * ascending `weekNo` order; sessions are matched by `(day, slot, id)` and reported sorted by the
 * same three fields (compared as their string values, then the id), so two runs over the same pair
 * always produce the same `PlanDiff`. A session on one side only is `added` / `removed`, so a
 * session that moved to another day is a removal plus an addition — `day` is part of the identity
 * and never a `changedFields` entry.
 *
 * Field order inside `changedFields` follows the closed vocabularies of REQ-F06-2: week level
 * `phase`, `startDate`, `plannedKm`, `isRecovery`; session level `date`, `kind`, `title`,
 * `plannedDistanceM`, `targets`, `strengthTemplate`. `targets` is compared as a whole array
 * (label and pace value, in order), so a re-priced target is one `targets` entry.
 *
 * Purity (AGENTS.md, REQ-F06-10): the module imports nothing but the shared types — no fitness
 * call, no clock, no randomness, no I/O, no logging, no dynamic evaluation. Neither input is
 * mutated, and `before` / `after` are rebuilt field by field, so mutating the result never reaches
 * an input (REQ-F06-2 / AC-F06-2).
 */
import type { Plan, PlannedSession, PlannedTarget, PlanWeek } from '@coach/shared';

/**
 * One session's comparison. `changedFields` is `[]` for `added` / `removed` (there is no second
 * side to compare against); `before` is `null` for `added` and `after` is `null` for `removed`.
 */
export interface SessionDiff {
  sessionId: string;
  day: string;
  change: 'added' | 'removed' | 'changed';
  changedFields: readonly string[];
  before: PlannedSession | null;
  after: PlannedSession | null;
}

/**
 * One week's comparison. `changedFields` holds only the week-level fields that differ (a week whose
 * sessions changed but whose own fields did not carries `[]`); `sessions` lists only the sessions
 * that changed and is empty for a week reported `unchanged` — an `unchanged` week is never listed
 * in `PlanDiff.changedWeeks` at all.
 */
export interface WeekDiff {
  weekNo: number;
  startDate: string;
  change: 'changed' | 'added' | 'removed';
  changedFields: readonly string[];
  before: PlanWeek | null;
  after: PlanWeek | null;
  sessions: readonly SessionDiff[];
}

/** The comparison of two whole plans: `identical` iff every week and every session is unchanged. */
export interface PlanDiff {
  identical: boolean;
  changedWeeks: readonly WeekDiff[];
}

/** The week-level fields a diff reports, in the canonical order of REQ-F06-2. */
const WEEK_COMPARATORS: ReadonlyArray<
  readonly [string, (left: PlanWeek, right: PlanWeek) => boolean]
> = [
  ['phase', (left, right) => left.phase === right.phase],
  ['startDate', (left, right) => left.startDate === right.startDate],
  ['plannedKm', (left, right) => left.plannedKm === right.plannedKm],
  ['isRecovery', (left, right) => left.isRecovery === right.isRecovery],
];

/** The session-level fields a diff reports, in the canonical order of REQ-F06-2. */
const SESSION_COMPARATORS: ReadonlyArray<
  readonly [string, (left: PlannedSession, right: PlannedSession) => boolean]
> = [
  ['date', (left, right) => left.date === right.date],
  ['kind', (left, right) => left.kind === right.kind],
  ['title', (left, right) => left.title === right.title],
  ['plannedDistanceM', (left, right) => left.plannedDistanceM === right.plannedDistanceM],
  ['targets', (left, right) => sameTargets(left.targets, right.targets)],
  ['strengthTemplate', (left, right) => left.strengthTemplate === right.strengthTemplate],
];

/**
 * Compares two plans field by field (REQ-F06-1, REQ-F06-2).
 *
 * @throws {RangeError} naming the argument and the received value when `a` or `b` is not a `Plan`
 * shape (a `typeof` check first, so a hostile cast can never surface as a `TypeError` — `B-03-06`);
 * the deep validation of a stored plan belongs to the caller (`rebaselinePlan`, REQ-F06-9).
 */
export function diffPlans(a: Plan, b: Plan): PlanDiff {
  assertPlanShape('a', a);
  assertPlanShape('b', b);

  const before = indexWeeks(a);
  const after = indexWeeks(b);

  const weekNumbers = [...new Set([...before.keys(), ...after.keys()])].sort(
    (left, right) => left - right,
  );
  const changedWeeks: WeekDiff[] = [];

  for (const weekNo of weekNumbers) {
    const left = before.get(weekNo) ?? null;
    const right = after.get(weekNo) ?? null;
    const sessions = diffSessions(left?.sessions ?? [], right?.sessions ?? []);

    if (left === null && right !== null) {
      changedWeeks.push({
        weekNo,
        startDate: right.startDate,
        change: 'added',
        changedFields: [],
        before: null,
        after: copyWeek(right),
        sessions,
      });
      continue;
    }

    if (left !== null && right === null) {
      changedWeeks.push({
        weekNo,
        startDate: left.startDate,
        change: 'removed',
        changedFields: [],
        before: copyWeek(left),
        after: null,
        sessions,
      });
      continue;
    }

    if (left === null || right === null) {
      continue;
    }

    const changedFields = changedWeekFields(left, right);
    if (changedFields.length === 0 && sessions.length === 0) {
      continue;
    }

    changedWeeks.push({
      weekNo,
      startDate: right.startDate,
      change: 'changed',
      changedFields,
      before: copyWeek(left),
      after: copyWeek(right),
      sessions,
    });
  }

  return { identical: changedWeeks.length === 0, changedWeeks };
}

/* ---------------------------------------------------------------------------------------------
 * Week and session matching
 * ------------------------------------------------------------------------------------------- */

/** The weeks of a plan by `weekNo`; a duplicate week number keeps the first occurrence. */
function indexWeeks(plan: Plan): Map<number, PlanWeek> {
  const weeks = new Map<number, PlanWeek>();
  for (const week of plan.weeks) {
    if (!weeks.has(week.weekNo)) {
      weeks.set(week.weekNo, week);
    }
  }
  return weeks;
}

function changedWeekFields(before: PlanWeek, after: PlanWeek): string[] {
  return WEEK_COMPARATORS.filter(([, isSame]) => !isSame(before, after)).map(([field]) => field);
}

function changedSessionFields(before: PlannedSession, after: PlannedSession): string[] {
  return SESSION_COMPARATORS.filter(([, isSame]) => !isSame(before, after)).map(([field]) => field);
}

/**
 * The `(day, slot, id)` identity of a session (REQ-F06-1).
 *
 * An `id` is Crockford base32 (digits and `A`-`Z` without `I`, `L`, `O`, `U`) and a slot / weekday id
 * comes from a closed vocabulary, so `|` cannot appear in a component and the key is unambiguous.
 */
function sessionKey(session: PlannedSession): string {
  return `${session.day}|${session.slot}|${session.id}`;
}

/**
 * The changed sessions of one week, sorted by `(day, slot, id)`.
 *
 * Matching walks `before` in order and pairs each session with the first still-unconsumed `after`
 * session of the same identity, so a duplicate identity (impossible in a schema-valid plan, but not
 * worth a `TypeError` in a diff) still pairs one-to-one instead of collapsing.
 */
function diffSessions(
  before: readonly PlannedSession[],
  after: readonly PlannedSession[],
): SessionDiff[] {
  const consumed = new Set<number>();
  const entries: SessionDiff[] = [];

  for (const session of before) {
    const matchIndex = after.findIndex(
      (candidate, index) => !consumed.has(index) && sessionKey(candidate) === sessionKey(session),
    );

    if (matchIndex === -1) {
      entries.push({
        sessionId: session.id,
        day: session.day,
        change: 'removed',
        changedFields: [],
        before: copySession(session),
        after: null,
      });
      continue;
    }

    consumed.add(matchIndex);
    const counterpart = after[matchIndex];
    if (counterpart === undefined) {
      continue;
    }

    const changedFields = changedSessionFields(session, counterpart);
    if (changedFields.length === 0) {
      continue;
    }

    entries.push({
      sessionId: counterpart.id,
      day: counterpart.day,
      change: 'changed',
      changedFields,
      before: copySession(session),
      after: copySession(counterpart),
    });
  }

  after.forEach((session, index) => {
    if (consumed.has(index)) {
      return;
    }
    entries.push({
      sessionId: session.id,
      day: session.day,
      change: 'added',
      changedFields: [],
      before: null,
      after: copySession(session),
    });
  });

  return entries.sort(compareSessionDiffs);
}

function compareSessionDiffs(left: SessionDiff, right: SessionDiff): number {
  return (
    compareText(left.day, right.day) ||
    compareText(sessionSlotOf(left), sessionSlotOf(right)) ||
    compareText(left.sessionId, right.sessionId)
  );
}

/** The slot of whichever side of a `SessionDiff` exists (a diff always has at least one side). */
function sessionSlotOf(entry: SessionDiff): string {
  const session = entry.before ?? entry.after;
  return session === null ? '' : session.slot;
}

function compareText(left: string, right: string): number {
  if (left === right) {
    return 0;
  }
  return left < right ? -1 : 1;
}

/* ---------------------------------------------------------------------------------------------
 * Comparison and deep copies
 * ------------------------------------------------------------------------------------------- */

function sameTargets(before: readonly PlannedTarget[], after: readonly PlannedTarget[]): boolean {
  if (before.length !== after.length) {
    return false;
  }
  return before.every((target, index) => {
    const counterpart = after[index];
    return (
      counterpart !== undefined &&
      target.label === counterpart.label &&
      target.paceSecPerKm === counterpart.paceSecPerKm
    );
  });
}

function copyTarget(target: PlannedTarget): PlannedTarget {
  return { label: target.label, paceSecPerKm: target.paceSecPerKm };
}

function copySession(session: PlannedSession): PlannedSession {
  return {
    id: session.id,
    weekNo: session.weekNo,
    day: session.day,
    date: session.date,
    slot: session.slot,
    kind: session.kind,
    title: session.title,
    plannedDistanceM: session.plannedDistanceM,
    targets: session.targets.map(copyTarget),
    strengthTemplate: session.strengthTemplate,
    templateSessionId: session.templateSessionId,
  };
}

function copyWeek(week: PlanWeek): PlanWeek {
  return {
    weekNo: week.weekNo,
    phase: week.phase,
    startDate: week.startDate,
    plannedKm: week.plannedKm,
    isRecovery: week.isRecovery,
    sessions: week.sessions.map(copySession),
  };
}

/* ---------------------------------------------------------------------------------------------
 * Argument guards (`typeof` first — B-03-06)
 * ------------------------------------------------------------------------------------------- */

function assertPlanShape(name: string, value: Plan): void {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new RangeError(`Expected ${name} to be a Plan object, received ${describeValue(value)}`);
  }

  if (!Array.isArray(value.weeks)) {
    throw new RangeError(
      `Expected ${name}.weeks to be an array of plan weeks, ` +
        `received ${describeValue(value.weeks)}`,
    );
  }

  for (const week of value.weeks) {
    if (typeof week !== 'object' || week === null || !Array.isArray(week.sessions)) {
      throw new RangeError(
        `Expected every ${name}.weeks entry to be a plan week with sessions, ` +
          `received ${describeValue(week)}`,
      );
    }
  }
}

/** The runtime value of a hostile cast, rendered without echoing unbounded user text. */
function describeValue(value: unknown): string {
  if (value === null) {
    return 'null';
  }
  const type = typeof value;
  if (type === 'symbol') {
    return 'a symbol';
  }
  if (type === 'string') {
    return `a string "${truncateText(value as string)}"`;
  }
  if (type === 'number') {
    return `the number ${String(value)}`;
  }
  if (type === 'boolean') {
    return `the boolean ${String(value)}`;
  }
  if (type === 'undefined') {
    return 'undefined';
  }
  if (type === 'function') {
    return 'a function';
  }
  if (type === 'bigint') {
    return 'a bigint';
  }
  return Array.isArray(value) ? 'an array' : 'an object';
}

/** Truncate to 120 characters, control characters masked (never echo unbounded user text). */
function truncateText(text: string, limit = 120): string {
  let cleaned = '';
  for (const character of text) {
    const code = character.codePointAt(0);
    cleaned += code === undefined || code < 0x20 || code === 0x7f ? '?' : character;
    if (cleaned.length >= limit) {
      break;
    }
  }
  return cleaned;
}
